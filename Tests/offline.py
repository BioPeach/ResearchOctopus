"""Offline tests, scoped to Build/test. Uses a local HTTP recorder only."""
import sys, pathlib, os, subprocess, tempfile, threading, json, zipfile, hashlib, sqlite3
from http.server import HTTPServer, BaseHTTPRequestHandler
root=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'app'))
import store as s, assets, server
temp=root/'Build/test';temp.mkdir(exist_ok=True,parents=True)
home=pathlib.Path(tempfile.mkdtemp(dir=temp))
s.configure(home);s.init();assets.init()
pid=s.uid();n=s.node_record('PRIVATE-LOCAL-PROJECT',0,0);key=n['id'];fid=s.uid();src=home/'测试文件.dat'
n['files']=[dict(id=fid,path=str(src))]
doc=dict(id=pid,format=1,nodes=[n],edges=[],records=[],name='独立测试')
s.perform(dict(op='save',doc=doc,rev=0,reason='init'))
def bad(fn):
    try:fn()
    except (ValueError,OSError):return
    raise AssertionError('Expected error')
bad(lambda:s.perform(dict(op='save',doc=doc,rev=0,reason='conflict')))
def asset(a,**kw):return assets.dispatch(dict(id=pid,fid=fid,action=a,**kw))
def commit(rev,**kw):return asset('commit',latest=rev,message='test',**kw)
a=b'\0'*1048576+b'v1';src.write_bytes(a)
assert commit(0)==1
asset('lock');src.write_bytes(b'v2');bad(lambda:commit(1));asset('unlock')
assert commit(1)==2 and commit(2,restore=1)==3
assert pathlib.Path(asset('take',rev=1)).read_bytes()==a and src.read_bytes()==b'v2'
assert len(list((home/'Assets/objects').glob('*/*')))==2
print('PASS stale write rejection, asset freeze, deduplication, restore, original intact')
token=s.perform(dict(op='grant',id=pid,kind='mcp',name='test'))
def rpc(name,args,token):
    data=dict(jsonrpc='2.0',id=1,method='tools/call',params=dict(name=name,arguments=args))
    p=subprocess.run([root/'Runtime/OctopusCore.exe','--test',home.name,'--mcp'],input=(s.dump(data)+'\n').encode(),capture_output=True,env=dict(os.environ,OCTOPUS_PROJECT_KEY=token),timeout=10,check=True)
    return json.loads(p.stdout)['result']
req=dict(revision=1,request_id=s.uid(),text='新分支',action='branch',node_id=key)
assert not rpc('append',req,token).get('isError')
assert 'duplicate' in str(rpc('append',req,token))
assert len(json.loads(rpc('project',{},token)['content'][0]['text'])['nodes'])==2
s.perform(dict(op='revoke',grant=s.summary()['grants'][0]['id']))
assert rpc('project',{},token)['isError']
print('PASS packaged MCP append/idempotency/revocation')
class Local(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_POST(self):
        assert self.path=='/v1/chat/completions'
        payload=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        assert self.headers['Authorization']=='Bearer test-token'
        assert 'PRIVATE' not in str(payload) and 'test-token' not in str(payload)
        assert len(payload['messages'])==2 and payload['messages'][1]['content']=='only this input'
        seen.append(payload['messages'][0]['content'])
        self.respond(200,b'{"choices":[{"message":{"content":"ok"}}]}')
    def respond(self,status,content=b''):
        self.send_response(status);self.send_header('ETag','"test"');self.end_headers();self.wfile.write(content)
    def do_GET(self):
        if self.path in files:self.respond(200,files[self.path])
        else:self.respond(404)
    def do_PUT(self):
        files[self.path]=self.rfile.read(int(self.headers['Content-Length']));self.respond(201)
seen=[];files={}
srv=HTTPServer(('127.0.0.1',0),Local);threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_port)
for j in [True,False]:assert server.api(dict(op='ai',url=url+'/v1',key='test-token',text='only this input',model='local',jev=j))=='ok'
assert 'JEV' in seen[0] and 'JEV' not in seen[1]
dav=dict(op='dav',url=url,user='tester',id=pid,rev=2,dir='push');dav['pass']='test'
assert server.api(dav)
dav['dir']='pull';preview=server.api(dav);assert preview['nodes']==2
assert server.api(dict(dav,confirm=True,etag=preview['etag']))
srv.shutdown()
print('PASS independent API roles, WebDAV local roundtrip')
(home/'Attachments'/'example.txt').write_text('ok')
with zipfile.ZipFile(s.perform(dict(op='fullbackup'))) as z:
    assert z.testzip() is None
    assert 'Data/octopus.sqlite3' in z.namelist() and 'Attachments/example.txt' in z.namelist() and sum(n.startswith('Assets/') for n in z.namelist())==2
print('PASS full archive integrity')
assert pathlib.Path(server.api(dict(op='conflict',doc=doc))).is_relative_to(home/'Exports')

assert json.loads(pathlib.Path(server.api(dict(op='export',id=pid))).read_text('utf8'))['id']==pid
print('PASS export + conflict copy')
