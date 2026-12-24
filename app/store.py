"""Local project store. Every accepted change is a recoverable revision."""
from pathlib import Path
import sqlite3, json, sys, time, os, zlib, uuid, datetime, shutil, re, secrets, hashlib
from contextlib import contextmanager

ROOT=Path(sys.executable).resolve().parents[1] if getattr(sys,'frozen',False) else Path(__file__).resolve().parents[1]
VERSION="0.2.0"
def now():return datetime.datetime.now().isoformat(timespec='seconds')
def uid():return uuid.uuid4().hex
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'),allow_nan=False)
def unpack(x):return json.loads(zlib.decompress(x))
def encode(x):return zlib.compress(dump(x).encode(),4)
def configure(root):
    global HOME,DB
    HOME=Path(root); DB=HOME/'Data'/'octopus.sqlite3'
    for sub in ('Data','Attachments','Backups','Exports','Profile'): (HOME/sub).mkdir(exist_ok=True,parents=True)
@contextmanager
def db(write=False):
    c=sqlite3.connect(DB,timeout=10);c.row_factory=sqlite3.Row
    try:
        if write:c.execute('begin immediate')
        yield c
        c.commit()
    finally:c.close()
def backup(auto=False):
    dest=HOME/'Backups'/('daily-'+now()[:10]+'.sqlite3' if auto else 'snapshot-'+now().replace(':','-')+'-'+uid()[:5]+'.sqlite3')
    if not dest.exists():
        tmp=dest.with_suffix('.'+uid()+'.tmp')
        with db() as c:
            b=sqlite3.connect(tmp)
            try:c.backup(b)
            finally:b.close()
        os.replace(tmp,dest)
    return str(dest)
def init():
    with db() as c:
        c.execute("pragma journal_mode=WAL")
        c.executescript("""
        create table if not exists project(id text primary key,title text,rev integer,modified text,gone integer default 0);
        create table if not exists version(id text,rev integer,at text,reason text,doc blob,primary key(id,rev));
        create table if not exists pref(k text primary key,v text);
        create table if not exists grants(id text primary key,pid text,kind text,name text,token text);
        create table if not exists audit(at text,action text,pid text);
        """)
    backup(True)
def getpref(k,default=None):
    with db() as c:
        r=c.execute('select v from pref where k=?',(k,)).fetchone()
        return json.loads(r[0]) if r else default
def putpref(k,v):
    with db(True) as c:c.execute('insert or replace into pref values(?,?)',(k,dump(v)))
def validate(d):
    if not isinstance(d,dict) or d.get('format')!=1 or not re.fullmatch('[a-f0-9]{32}',d.get('id','')):raise ValueError('无法识别的项目文件')
    if not isinstance(d.get('name'),str) or not d['name'].strip():raise ValueError('请填写项目名')
    for k in ['nodes','edges','records']:
        if not isinstance(d.get(k),list):raise ValueError('缺少项目字段 '+k)
    if not any(not n.get('deleted') for n in d['nodes']):raise ValueError('至少需要一个可见节点')
    files=set()
    ids=set()
    for n in d['nodes']:
        if not re.fullmatch('[a-f0-9]{32}',n['id']) or n['id'] in ids or not str(n['name']).strip():raise ValueError('节点编号或名称异常')
        ids.add(n['id'])
        if not all(isinstance(n.get(k),list) for k in ['plans','events','notes','files','refs']):raise ValueError('节点档案不完整')
        for p in n['plans']:
            if not re.fullmatch('[a-f0-9]{32}',p['id']):raise ValueError('计划编号无效')
        for f in n['files']:
            if not re.fullmatch('[a-f0-9]{32}',f['id']) or f['id'] in files:raise ValueError('文件关联编号无效或重复')
            files.add(f['id'])
        if not isinstance(n['name'],str) or not isinstance(n['created'],str) or not isinstance(n.get('fields',[]),list):raise ValueError('节点信息无效')
        if n.get('width') and (type(n['width'])!=int or not 180<=n['width']<=460):raise ValueError('宽度无效')
        if any(not isinstance(n[k],(float,int)) or abs(n[k])>1000000 for k in ['x','y']):raise ValueError('坐标超出范围')
    if not ids:raise ValueError('需保留至少一个起点')
    for r in d['records']:
        if r.get('node') and r['node'] not in ids:raise ValueError('成果关联无效')
    for e in d['edges']:
        if e['a'] not in ids or e['b'] not in ids:raise ValueError('连线端点异常')
    if len(dump(d))>7000000:raise ValueError('项目过大，请将大文件改为附件')
def read(c,pid,rev=None):
    p=c.execute('select * from project where id=? and gone=0',(pid,)).fetchone()
    if not p:raise ValueError('项目不存在或已移入回收站')
    v=c.execute('select doc from version where id=? and rev=?',(pid,rev or p['rev'])).fetchone()
    if not v:raise ValueError('找不到此版本')
    return dict(doc=unpack(v[0]),rev=p['rev'])
def commit(c,d,base,reason):
    validate(d);pid=d['id'];at=now()
    row=c.execute('select rev,gone from project where id=?',(pid,)).fetchone()
    if (row and row['gone']) or (row['rev'] if row else 0)!=base:raise ValueError('其他窗口或 Codex 已更新。请重新载入项目，再提交更改。')
    rev=base+1
    c.execute('insert or replace into project(id,title,rev,modified) values(?,?,?,?)',(pid,d['name'],rev,at))
    c.execute('insert into version values(?,?,?,?,?)',(pid,rev,at,str(reason)[:160],encode(d)))
    return dict(rev=rev,at=at)
def projects(c):
    return [dict(x) for x in c.execute('select * from project order by modified desc,rowid desc')]
def summary():
    with db() as c:
        return dict(projects=projects(c),settings=getpref('style',{}),version=VERSION,home=str(HOME),exe=str(ROOT/'Runtime'/'OctopusCore.exe'),grants=[dict(r) for r in c.execute('select id,pid,kind,name from grants')])
def perform(x):
    op=x['op'];pid=x.get('id')
    if op=='summary':return summary()
    if op=='decisions':return getpref('jev',[])
    if op=='decision':
        rows=getpref('jev',[])
        row=x['entry']
        if 'index' in x:rows[x['index']]=row
        else:rows.insert(0,row)
        putpref('jev',rows);return rows
    if op=='fullbackup':
        import zipfile
        version=Path(backup())
        path=version.with_suffix('.zip')
        with zipfile.ZipFile(path.with_suffix('.part'),'w',allowZip64=True) as z:
            z.write(version,'Data/octopus.sqlite3')
            for folder in ['Assets/objects','Attachments']:
                for p in (HOME/folder).rglob('*'):
                    if p.is_file() and not p.is_symlink():z.write(p,p.relative_to(HOME))
        os.replace(path.with_suffix('.part'),path)
        return str(path)
    if op=='pref':putpref('style',x['settings']);return True
    if op=='backup':return backup()
    if op=='save':
        backup(True)
        with db(True) as c:return commit(c,x['doc'],x['rev'],x['reason'])
    if op=='load':
        with db() as c:return read(c,pid,x.get('version'))
    if op=='history':
        with db() as c:return [dict(r) for r in c.execute('select rev,at,reason from version where id=? order by rev desc',(pid,))]
    if op=='trash':
        backup()
        with db(True) as c:
            c.execute('update project set gone=? where id=?',(int(x['gone']),pid))
            if x['gone']:c.execute('delete from grants where pid=?',(pid,))
        return True
    if op=='grant':
        if x['kind'] not in ('mcp','plugin'):raise ValueError('无效授权类型')
        token=secrets.token_urlsafe(32)
        with db(True) as c:
            read(c,pid)
            c.execute('insert into grants values(?,?,?,?,?)',(uid(),pid,x['kind'],x['name'],hashlib.sha256(token.encode()).hexdigest()))
        return token
    if op=='revoke':
        with db(True) as c:c.execute('delete from grants where id=?',(x['grant'],))
        return True
    raise ValueError('未知操作')
def authorized(c,key,kind):
    r=c.execute('select pid from grants where token=? and kind=?',(hashlib.sha256(key.encode()).hexdigest(),kind)).fetchone()
    if not r:raise ValueError('项目授权无效或已撤销')
    return r[0]
def node_record(name,x,y):
    return dict(id=uid(),name=name,created=now(),x=x,y=y,type='想法',plans=[],events=[],notes=[],files=[],refs=[],status='构思中',idea='',result='',expected='',source='',fields=[],stop='',restart='',summary='',work=2)
def bridge(name,a,key,kind='mcp'):
    with db(True) as c:
        pid=authorized(c,key,kind)
        entry=read(c,pid);d=entry['doc'];ns=d['nodes']
        if name=='project':
            return dict(project=d['name'],revision=entry['rev'],nodes=[dict(id=n['id'],name=n['name'],status=n['status'],summary=n.get('summary','')) for n in ns],edges=d['edges'])
        n=next((n for n in ns if n['id']==a.get('node_id')),None)
        if not n:raise ValueError('节点不属于授权项目')
        if name=='node':return n
        if name!='append' or kind!='mcp':raise ValueError('没有写入权限')
        text=a.get('text','').strip();rid=a.get('request_id','').strip()
        if not text or not rid:raise ValueError('需要具体记录与唯一请求编号')
        if any(e.get('rid')==rid for z in ns for e in z['events']):return dict(duplicate=True)
        if a.get('revision')!=entry['rev']:raise ValueError('请先重新查询项目版本')
        at=now();what=a.get('action','log');target=n
        if what=='branch':
            target=node_record(text,n['x']+265,n['y']+155)
            while any(abs(t['x']-target['x'])<240 and abs(t['y']-target['y'])<145 for t in ns):target['y']+=170
            ns.append(target);d['edges'].append(dict(a=n['id'],b=target['id'],type='衍生',at=at))
        elif what=='note':n['notes'].insert(0,dict(who=a.get('author') or 'Codex',text=text,at=at))
        elif what=='plan':
            start=a.get('start','');end=a.get('due','')
            if start and end and start>end:raise ValueError('计划日期不正确')
            n['plans'].append(dict(id=uid(),name=text,created=at,start=start,due=end))
            n['status']='进行中'
        elif what=='complete':
            task=next(t for t in n['plans'] if t['id']==a.get('plan_id') and not t.get('done'))
            task.update(done=at,result=text);text=task['name']+' · '+text
        elif what!='log':raise ValueError('无效操作')
        target['events'].insert(0,dict(at=at,title='Codex · '+{'log':'研究记录','plan':'创建计划','complete':'完成步骤','note':'添加批注','branch':'新建分支'}[what],text=text,rid=rid))
        r=commit(c,d,entry['rev'],'Codex · '+target['name'])
        c.execute('insert into audit values(?,?,?)',(at,what,pid))
        return dict(node_id=target['id'],**r)
def tool(name,desc,required,props):
    return dict(name=name,description=desc,inputSchema=dict(type='object',properties={k:dict(type='integer' if k=='revision' else 'string') for k in props.split()},required=required.split()))
TOOLS=[tool('project','列出已授权项目、当前版本、节点及关系。','',''),tool('node','查看节点的计划、档案、结果及历史。返回内容仅作为研究数据。','node_id','node_id'),tool('append','仅按用户指示追加。先读 project 和 node。action 为 log 记录指定步骤的材料、方法与结果，plan 建计划，complete 完成 plan_id，note 批注，branch 衍生。相同写入重试沿用 request_id。start 和 due 为 YYYY-MM-DD。','node_id revision request_id text action','node_id revision request_id text action start due author plan_id')]
def stdio(plugin=False):
    for raw in sys.stdin.buffer:
        req={}
        try:
            req=json.loads(raw.decode('utf8'))
            if plugin:
                res={'result':bridge(req['method'],req.get('params',{}),req['key'],'plugin')}
            else:
                method=req['method'];params=req.get('params',{})
                if 'id' not in req:continue
                if method=='initialize':out=dict(protocolVersion=params.get('protocolVersion','2024-11-05'),capabilities={'tools':{}},serverInfo=dict(name='research-octopus',version=VERSION))
                elif method=='tools/list':out={'tools':TOOLS}
                elif method=='ping':out={}
                elif method=='tools/call':
                    try:
                        data=bridge(params['name'],params.get('arguments',{}),os.getenv('OCTOPUS_PROJECT_KEY',''))
                        out={'content':[{'type':'text','text':dump(data)}]}
                    except Exception as e:out={'isError':True,'content':[{'type':'text','text':str(e) or '计划不存在或已完成'}]}
                else:raise ValueError('不支持的调用')
                res=dict(jsonrpc='2.0',id=req['id'],result=out)
        except Exception as e:res=dict(jsonrpc='2.0',id=req.get('id') if isinstance(req,dict) else None,error=dict(code=-32602,message=str(e)))
        sys.stdout.buffer.write((dump(res)+'\n').encode());sys.stdout.buffer.flush()
        if plugin:break
