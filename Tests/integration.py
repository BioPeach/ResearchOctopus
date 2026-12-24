"""Two isolated installations with a conditional WebDAV store, no external traffic."""
import json, sys, tempfile, copy, hashlib
from pathlib import Path
from urllib.error import HTTPError
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'app'))
import store as S, links, merge, upgrade
temp=ROOT/'Build'/'test';temp.mkdir(exist_ok=True,parents=True)
base=Path(tempfile.mkdtemp(dir=temp))
a,b=base/'A',base/'B'
pid=S.uid()
n=S.node_record('demo',0,0)
n['refs']=[dict(code='文献大王 #72',title='Test',role='背景')]
doc=dict(format=1,id=pid,name='demo',nodes=[n],records=[],edges=[],layouts=[])
for root in [a,b]:
    S.configure(root);S.init()
    with S.db(True) as c:S.commit(c,doc,0,'init')
store=None
tag=None
def remote(url,method='GET',data=None,headers=None):
    global tag,store
    if method=='GET':
        if store is None:raise HTTPError(url,404,'missing',{},None)
        return store,tag
    if store is None:assert headers['If-None-Match']=='*'
    else:assert headers['If-Match']==tag
    store=data;tag='"'+hashlib.sha256(data).hexdigest()+'"'
    return b'',tag
def sync(root):
    S.configure(root)
    req=dict(url='https://example.invalid/dav',id=pid,rev=S.summary()['projects'][0]['rev'],user='test',dir='merge')
    req['pass']=''
    return merge.sync(req,remote)
def edit(root,**props):
    S.configure(root)
    with S.db(True) as c:
        r=S.read(c,pid)
        r['doc']['nodes'][0].update(props)
        S.commit(c,r['doc'],r['rev'],'test')
def fails(fn):
    try:fn()
    except ValueError:return
    raise AssertionError('must stop')
sync(a);sync(b)
edit(a,idea='one',events=[dict(title='A')])
edit(b,result='two',events=[dict(title='B')])
sync(a);sync(b);sync(a)
for root in [a,b]:
    S.configure(root)
    with S.db() as c:v=S.read(c,pid)['doc']['nodes'][0]
    assert v['idea']=='one' and v['result']=='two' and len(v['events'])==2
edit(a,result='A');edit(b,result='B');sync(a)
before=store
fails(lambda:sync(b));assert before==store
with S.db() as c:assert S.read(c,pid)['doc']['nodes'][0]['result']=='B'
fails(lambda:merge.join(doc,dict(doc,nodes=[dict(n,deleted=True)]),dict(doc,nodes=[dict(n,name='x')])))
print('PASS WebDAV two-device convergence, append, conflicts and deletion')
reader=base/'Reader';ui=reader/'_runtime'/'ui.html'
(ui.parent/'assets243').mkdir(parents=True)
(reader/'我是文献大王.exe').touch()
ui.write_text('<html>function selectPaper( function renderDetails251(</html>','utf8')
original=ui.read_bytes()
srv=type('Server',(),{'server_port':45678})()
links.dispatch(dict(op='pair',root=reader,on=True),srv)
assert links.ticket and links.mark in ui.read_text('utf8')
old=links.os.startfile
try:
    launches=[]
    links.os.startfile=launches.append
    links.dispatch(dict(op='jump',id=pid,node=n['id'],index=0),srv)
    assert not launches and links.callback(dict(op='poll'))['paper']==72
    assert not links.callback(dict(op='links',paper=71))
    hit,=links.callback(dict(op='links',paper=72))
    links.callback(dict(op='back',paper=72,**hit))
    assert links.dispatch(dict(op='readerCheck'),srv)['node']==n['id']
    assert not links.dispatch(dict(op='readerCheck'),srv)
finally:
    links.os.startfile=old
    links.dispatch(dict(op='pair',on=False),srv)
assert original==ui.read_bytes() and not links.ticket
print('PASS reversible reader pairing and bidirectional ID routing')
upgrade.receive=lambda *_:b'bad archive'
fails(lambda:upgrade.prepare(dict(newer=True,tag='v9.9.9',sha='0'*64,name='test.zip')))
print('PASS reject bad release digest')
