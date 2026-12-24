"""Local content-addressed asset repository. No source file is changed."""
import hashlib, difflib, os, shutil, re, tempfile, getpass
from pathlib import Path
import store as S

def init():
    (S.HOME/'Assets'/'objects').mkdir(parents=True,exist_ok=True)
    with S.db() as c:
        c.executescript("""
        create table if not exists asset(pid text,fid text,kind text,name text,owner text,primary key(pid,fid));
        create table if not exists changes(pid text,fid text,rev integer,parent integer,branch text,at text,author text,message text,blob text,bytes integer,primary key(pid,fid,rev));
        create table if not exists assetlog(pid text,fid text,at text,author text,action text);
        """)
def obj(digest):
    return S.HOME/'Assets'/'objects'/digest[:2]/digest
def archive(p):
    base=S.HOME/'Assets'
    h=hashlib.sha256()
    s=p.stat()
    if shutil.disk_usage(base).free<s.st_size+10000000:raise ValueError('磁盘空间不足，未写入版本')
    with tempfile.NamedTemporaryFile(dir=base,delete=False) as tmp:
        temp=Path(tmp.name)
        try:
            with p.open('rb') as src:
                for b in iter(lambda:src.read(1024*1024),b''):
                    tmp.write(b);h.update(b)
            tmp.flush();os.fsync(tmp.fileno());tmp.close()
            if p.stat().st_mtime_ns!=s.st_mtime_ns or temp.stat().st_size!=s.st_size:raise ValueError('文件在归档期间发生变化，请重新提交')
            digest=h.hexdigest();f=obj(digest);f.parent.mkdir(exist_ok=True)
            if not f.exists():os.replace(temp,f)
            return digest,s.st_size
        finally:tmp.close();temp.unlink(missing_ok=True)
def decode(f):
    if f.stat().st_size>8*1024*1024:return None
    data=f.read_bytes()
    if data.startswith((b'\xff\xfe',b'\xfe\xff')):return data.decode('utf-16',errors='replace')
    if b'\0' in data:return None
    for encoding in ['utf-8-sig','gb18030']:
        try:return data.decode(encoding)
        except UnicodeError:pass
    return None
def fileat(c,pid,fid):
    d=S.read(c,pid)['doc']
    f=next((f for n in d['nodes'] for f in n['files'] if f['id']==fid),None)
    if not f and c.execute('select 1 from asset where pid=? and fid=?',(pid,fid)).fetchone():return {'path':''}
    if not f:raise ValueError('找不到对应的文件关联')
    return f
def dispatch(x):
    pid=x['id'];fid=x['fid'];op=x['action'];user=getpass.getuser()
    if op=='catalog':
        with S.db() as c:
            S.read(c,pid)
            return [dict(r) for r in c.execute('select * from asset where pid=?',(pid,))]
    if not re.fullmatch('[a-f0-9]{32}',fid):raise ValueError('文件编号不合法')
    k=(pid,fid)
    with S.db() as c:
        f=fileat(c,*k)
        a=c.execute('select * from asset where pid=? and fid=?',k).fetchone()
        rows=[dict(r) for r in c.execute('select * from changes where pid=? and fid=? order by rev desc',k)]
    meta=dict(a) if a else {}
    if op=='list':return dict(meta=meta,rows=rows)
    if op in ('lock','unlock'):
        if not a or a['kind']!='binary':raise ValueError('仅已归档的二进制资产可锁定')
        with S.db(True) as c:
            cur=c.execute('update asset set owner=? where pid=? and fid=? and owner=?',(user if op=='lock' else '',*k,'' if op=='lock' else user))
            if not cur.rowcount:raise ValueError('锁状态已变化，或不属于当前 Windows 用户')
            c.execute('insert into assetlog values(?,?,?,?,?)',(*k,S.now(),user,op))
        return True
    def get(rev):
        r=next((r for r in rows if r['rev']==rev),None)
        if not r:raise ValueError('版本不存在')
        return r
    if op=='take':
        row=get(x['rev']);dest=S.HOME/'Exports'/('取回-r'+str(row['rev'])+'-'+S.uid()[:8]);dest.mkdir()
        p=dest/Path(a['name']).name
        with obj(row['blob']).open('rb') as src,p.open('xb') as out:
            h=hashlib.sha256()
            for b in iter(lambda:src.read(1024*1024),b''):
                h.update(b);out.write(b)
        if h.hexdigest()!=row['blob']:p.unlink();raise ValueError('文件完整性检查失败')
        return str(p)
    if op=='diff':
        def lines(rev):
            if not rev:return []
            data=decode(obj(get(rev)['blob']))
            if data is None:raise ValueError('仅支持文本版本比较')
            if len(data)>2000000:raise ValueError('超长文本请取回到外部编辑器比较')
            return data.splitlines(keepends=True)
        a1=x['base'];a2=x['rev']
        diff=difflib.unified_diff(lines(a1),lines(a2),'r'+str(a1),'r'+str(a2),lineterm='')
        return '\n'.join(s.rstrip('\r\n') for s in diff)[:120000] or '没有文本差异'
    if op!='commit':raise ValueError('未知资产操作')
    if not x.get('message','').strip():raise ValueError('请填写提交说明')
    if meta.get('owner'):raise ValueError('资产已锁定，请解锁后再提交')
    if x.get('restore'):
        old=get(x['restore']);digest,size=old['blob'],old['bytes'];kind=a['kind'];name=a['name']
        with obj(digest).open('rb') as fh:
            if hashlib.file_digest(fh,'sha256').hexdigest()!=digest:raise ValueError('快照损坏，不可恢复')
    else:
        src=x.get('source') or f['path']
        if src.startswith('Attachments/'):
            p=(S.HOME/src).resolve()
            if not p.is_relative_to(S.HOME/'Attachments'):raise ValueError('非法附件路径')
        elif re.match(r'^[a-zA-Z]:[\\/]',src):p=Path(src).resolve()
        else:raise ValueError('请选择具体文件')
        if not p.is_file():raise ValueError('请选择单个文件，文件夹只支持链接')
        digest,size=archive(p);name=p.name
        kind=meta.get('kind') or x.get('kind','auto')
        if kind=='auto':
            kind='binary' if p.suffix.lower() in {'.png','.pdf','.pptx','.jpg','.xlsx','.docx','.zip','.tiff','.mp4','.exe','.ico','.webp','.gif'} or decode(obj(digest)) is None else 'text'
        if kind=='text' and decode(obj(digest)) is None:raise ValueError('文本须为 UTF-8、UTF-16 或 GB18030 且不超过 8 MB，请改用二进制归档')
    branch=x.get('branch','main').strip() if kind=='text' else 'main'
    if not re.fullmatch(r'[\w./-]{1,64}',branch):raise ValueError('分支名称可用文字、数字、点、横杠、下划线或斜线')
    head=next((r for r in rows if r['branch']==branch),None)
    parent=head['rev'] if head else int(x.get('base') or len(rows))
    if parent:get(parent)
    if head and head['blob']==digest:raise ValueError('文件内容未变化，无需重复提交')
    with S.db(True) as c:
        fileat(c,*k)
        current=c.execute('select count(*) from changes where pid=? and fid=?',k).fetchone()[0]
        if current!=x['latest']:raise ValueError('有新版本，请重新查看历史')
        c.execute('insert or ignore into asset values(?,?,?,?,?)',(*k,kind,name,''))
        if c.execute('select owner from asset where pid=? and fid=?',k).fetchone()[0]:raise ValueError('资产正在锁定')
        c.execute('insert into changes values(?,?,?,?,?,?,?,?,?,?)',(*k,current+1,parent,branch,S.now(),user,x['message'],digest,size))
    return current+1
