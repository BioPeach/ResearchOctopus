"""Opt-in local LiteratureKing view adapter, no database writes."""
import os, secrets, subprocess, re, json, time, threading, shutil
from pathlib import Path
import store as S

lock=threading.Lock()
ticket={}
def path():
    root=S.getpref('reader',None)
    return Path(root) if root else S.ROOT.parent/'我是文献大王'
def folder(root):
    for sub in ['_runtime','app']:
        f=root/sub/'ui.html'
        if f.is_file() and (f.parent/'assets243').is_dir():
            ui=f.read_text('utf8')
            if all(v in ui for v in ['function selectPaper(','function renderDetails251(','</html>']):return f
    raise ValueError('未找到兼容的文献大王 2.5.x 界面')
mark='<script src="assets243/roLink.js"></script>'
def write(f,data):
    p=f.with_suffix('.'+S.uid()+'.tmp');p.write_text(data,encoding='utf8',newline='');os.replace(p,f)
def install(root,enable=True):
    global ticket
    root=Path(root).resolve()
    if not (root/'我是文献大王.exe').is_file():raise ValueError('请选择含有我是文献大王.exe 的安装目录')
    f=folder(root);ui=f.read_bytes().decode('utf8');assets=f.parent/'assets243'
    dest=assets/'roLink.js';session=assets/'roSession.js'
    if enable:
        if dest.exists() and 'ResearchOctopus integration' not in dest.read_text('utf8'):raise ValueError('联动文件同名冲突')
        if mark not in ui:
            destbak=S.HOME/'Backups'/('LiteratureKing-view-'+S.uid()+'.html')
            shutil.copyfile(f,destbak)
        write(dest,(S.ROOT/'app/reader-addon.js').read_text('utf8'))
        if mark not in ui:write(f,ui.replace('</html>',mark+'</html>',1))
        S.putpref('reader',str(root))
    else:
        if mark in ui:write(f,ui.replace(mark,''))
        if dest.is_file() and 'ResearchOctopus integration' in dest.read_text('utf8'):dest.unlink()
        if session.exists() and 'octopusPort' in session.read_text('utf8'):session.unlink()
        S.putpref('reader',None);ticket.clear()
def activate(srv):
    global ticket
    if not S.getpref('reader'):return
    f=folder(path())
    if mark not in f.read_text('utf8'):return
    ticket={'octopusPort':srv.server_port,'key':secrets.token_urlsafe(32)}
    write(f.parent/'assets243'/'roSession.js',S.dump(ticket))
def retire():
    if not ticket:return
    try:
        f=folder(path()).parent/'assets243'/'roSession.js'
        if json.loads(f.read_text('utf8'))==ticket:write(f,'{}')
    except (OSError,ValueError):pass
    ticket.clear()
def check(handler):
    origin=handler.headers.get('Origin','')
    if not re.fullmatch(r'http://127\.0\.0\.1:\d{1,5}',origin):return False
    if handler.command!='OPTIONS' and (not ticket or not secrets.compare_digest(handler.headers.get('X-RO-Link',''),ticket.get('key','-'))):return False
    return True
def code(r):
    m=re.fullmatch(r'\s*(?:文献大王\s*)?#?(\d+)(?:\s+.*)?',str(r.get('code','')))
    return int(m[1]) if m else None
queue=None
back=None
def callback(x):
    global queue,back
    with lock:
        if x.get('op')=='poll':
            if queue and queue['expires']>time.time():
                r=queue;queue=None;return {'paper':r['paper'],'title':r['title']}
            return {}
        pid=int(x['paper'])
        found=[]
        with S.db() as c:
            for p in S.projects(c):
                if p['gone']:continue
                for n in S.read(c,p['id'])['doc']['nodes']:
                    if n.get('deleted'):continue
                    for ref in n['refs']:
                        if code(ref)==pid:
                            found.append(dict(project=p['title'],name=n['name'],id=p['id'],node=n['id'],role=ref.get('role','关键背景')))
        if x['op']=='back':
            hit=next((v for v in found if v['id']==x.get('id') and v['node']==x.get('node')),None)
            if not hit:raise ValueError('关联已失效')
            back=hit
            return True
        return found
def dispatch(x,srv):
    global queue,back
    op=x['op']
    if op=='pair':
        if x['on']:install(x['root']);activate(srv)
        else:install(path(),False)
    if op=='readerState':return dict(root=str(path()),active=bool(ticket))
    if op=='jump':
        if not ticket:raise ValueError('请先在设置中启用文献大王双向联动')
        with S.db() as c:
            doc=S.read(c,x['id'])['doc'];n=next(n for n in doc['nodes'] if n['id']==x['node'])
            r=n['refs'][int(x['index'])];paper=code(r)
        if not paper:raise ValueError('请在关联编号栏填写文献大王 #编号，或通过授权检索关联')
        with lock:queue=dict(paper=paper,title=r['title'],expires=time.time()+65)
        if S.HOME==S.ROOT:os.startfile(path()/'我是文献大王.exe')
    if op=='readerCheck':
        with lock:r=back;back=None;return r
    return True
