"""Loopback-only desktop transport, optional integrations and local files."""
import base64, json, os, re, secrets, shutil, subprocess, sys, threading, time, traceback
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from pathlib import Path
from urllib.request import Request,build_opener,HTTPRedirectHandler,ProxyHandler
from urllib.parse import urlsplit,unquote
from urllib.error import HTTPError
import store as S
import assets, links, merge, upgrade

WEB=S.ROOT/'app'/'web'
 
MIME={'.md':'text/markdown','.css':'text/css','.js':'text/javascript','.html':'text/html','.ico':'image/x-icon','.png':'image/png'}
def fileop(x):
    if x['op']=='king':
        os.startfile(links.path()/'我是文献大王.exe');return True
    if x['op']=='choose':
        r=subprocess.run([str(S.ROOT/'科研八爪鱼.exe'),'--folder' if x.get('folder') else '--file'],capture_output=True,timeout=200)
        return r.stdout.decode('utf-8-sig').strip()
    p=x['path'].strip()
    if p.startswith('Attachments/'):
        f=(S.HOME/p).resolve()
        if not f.is_relative_to(S.HOME/'Attachments'):raise ValueError('无效附件')
    else:
        if not re.match(r'^[a-zA-Z]:[\\/]',p):raise ValueError('需填写本地磁盘上的完整路径')
        f=Path(p).resolve()
    if not f.exists():raise ValueError('位置已失效，请检查路径')
    if f.is_file() and (x.get('reveal') or f.suffix.lower() not in {'.png','.jpg','.jpeg','.pptx','.pdf','.docx','.xlsx','.md','.txt','.csv','.tiff','.webp'}):
        subprocess.Popen(['explorer.exe','/select,',str(f)])
    else:os.startfile(f)
    return True
def literature(x):
    KING=links.path()
    req=dict(api=1,id='research.octopus',method='library.search',params={'query':x['query']},key=x['key'])
    cmd=[KING/'KingTools.exe','--plugin'] if (KING/'KingTools.exe').exists() else [KING/'.venv/Scripts/python.exe','-B',KING/'app/plugins250.py']
    result=subprocess.run(cmd,input=S.dump(req).encode(),cwd=KING,capture_output=True,timeout=30,creationflags=subprocess.CREATE_NO_WINDOW)
    if not result.stdout:raise ValueError('请检查文献大王插件工具是否可用')
    out=json.loads(result.stdout)
    if 'error' in out:raise ValueError('请检查插件授权和项目范围')
    return out['result']
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*a):return None
def remote(url,method='GET',data=None,headers=None):
    u=urlsplit(url)
    if not u.hostname or u.username or u.password or u.fragment or (u.scheme!='https' and not (u.scheme=='http' and u.hostname in ('localhost','127.0.0.1'))):raise ValueError('仅允许 HTTPS 或本机服务，不要把密码写进网址')
    h={'User-Agent':'ResearchOctopus/'+S.VERSION}
    if headers:h.update(headers)
    opener=build_opener(NoRedirect(),ProxyHandler({})) if u.hostname in ('localhost','127.0.0.1') else build_opener(NoRedirect())
    with opener.open(Request(url,data,headers=h,method=method),timeout=55) as r:
        v=r.read(16000001)
        if len(v)>16000000:raise ValueError('响应过大')
        return v,r.headers.get('ETag')
def api(x):
    op=x['op']
    if op=='asset':return assets.dispatch(x)
    if op in ('open','choose','king'):return fileop(x)
    if op=='literature':return literature(x)
    if op=='dav':return merge.sync(x,remote)
    if op=='rev':
        with S.db() as c:return c.execute('select rev from project where id=? and gone=0',(x['id'],)).fetchone()[0]
    if op in ('release','downloadUpdate','installUpdate'):return upgrade.handle(x)
    if op=='conflict':
        dest=S.HOME/'Exports'/('conflict-'+S.now().replace(':','-')+'-'+S.uid()[:6]+'.json')
        dest.write_text(S.dump(x['doc']),'utf8')
        return str(dest)
    if op=='export':
        with S.db() as c:doc=S.read(c,x['id'])['doc']
        dest=S.HOME/'Exports'/('project-'+x['id'][:7]+'-'+S.now().replace(':','-')+'-'+S.uid()[:4]+'.json')
        dest.write_text(S.dump(doc),'utf8')
        return str(dest)
    if op=='ai':
        if urlsplit(x['url']).query:raise ValueError('请不要在地址中添加密钥或参数')
        headers={'Content-Type':'application/json'}
        if x['key']:headers['Authorization']='Bearer '+x['key']
        prompts=[dict(role='system',content='仅将用户提供的研究记录转换为 Markdown 树。以 # 为首行，不编造信息，遵循用户给定的节点属性格式。' if x.get('outline') else '你是 JEV，专注软件研发的独立评审者。仅依据提供的开发资料评估，区分事实与假设，对备选方案按统一标准比较。给出建议、风险、反对理由、验证步骤与回退条件。不执行任何操作。' if x.get('jev') else '你是科研记录助手。只根据提供的材料整理，不补造事实。用简体中文区分已完成、计划和猜想。'),dict(role='user',content=x['text'])]
        data=S.dump(dict(model=x['model'],messages=prompts,stream=False)).encode()
        v=remote(x['url'].rstrip('/')+'/chat/completions','POST',data,headers)[0]
        content=json.loads(v)['choices'][0]['message']['content']
        if not isinstance(content,str) or not content.strip():raise ValueError('模型未返回有效文本')
        return content
    return S.perform(x)
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,b,typ='application/json',code=200):
        self.send_response(code)
        if self.path=='/reader':
            self.send_header('Access-Control-Allow-Origin',self.headers['Origin'])
            self.send_header('Access-Control-Allow-Headers','X-RO-Link, Content-Type')
            self.send_header('Access-Control-Allow-Methods','POST')
        self.send_header('Content-Type',typ+'; charset=utf-8')
        self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; object-src 'none'")
        self.end_headers();self.wfile.write(b)
    def do_GET(self):
        if self.headers.get('Host')!=self.server.addr:return self.send_error(403)
        path=self.path.split('?')[0]
        f=(WEB/('index.html' if path=='/' else path[1:])).resolve()
        if not f.is_relative_to(WEB) or not f.is_file() or f.suffix not in MIME:return self.send_error(404)
        self.send(f.read_bytes(),MIME[f.suffix])
    def do_OPTIONS(self):
        if self.path=='/reader' and links.check(self):return self.send(b'')
        self.send_error(403)
    def do_POST(self):
        if self.path=='/reader' and self.headers.get('Host')==self.server.addr and links.check(self):
            try:
                length=int(self.headers.get('Content-Length','0'))
                if not 0<length<4096:raise ValueError()
                return self.send(S.dump(links.callback(json.loads(self.rfile.read(length)))).encode())
            except Exception:return self.send_error(400)
        srv=self.server
        if self.headers.get('Host')!=srv.addr or self.headers.get('Origin')!='http://'+srv.addr or not secrets.compare_digest(self.headers.get('X-Octopus',''),srv.key):return self.send_error(403)
        srv.touched=time.monotonic();srv.closing=None
        try:
            size=int(self.headers.get('Content-Length','0'))
            if self.path=='/upload':
                if not 0<size<=256*1024**2:raise ValueError('托管文件限制为 256 MB，更大文件请关联原路径')
                name=Path(unquote(self.headers['X-Name'])).name
                base=S.HOME/'Attachments'/S.uid()
                base.mkdir()
                if not name or name in ['.','..'] or any(i in name for i in ':<>|"?*'):raise ValueError('名称无效')
                with (base/name).open('xb') as f:
                    while size:
                        b=self.rfile.read(min(1048576,size))
                        if not b:raise ValueError('附件传输中断')
                        size-=len(b);f.write(b)
                result='Attachments/'+base.name+'/'+name
            elif self.path=='/api' and 0<size<=24000000:
                x=json.loads(self.rfile.read(size))
                if x['op'] in ('pair','readerState','readerCheck','jump'):result=links.dispatch(x,srv)
                elif x['op']=='closing':srv.closing=time.monotonic();result=True
                elif x['op']=='ping':result=True
                elif x['op']=='exit':srv.touched=0;result=True
                else:
                    result=api(x)
                    if x['op']=='installUpdate':srv.touched=0
                    if x['op']=='summary' and '--headless' not in sys.argv:
                        (S.HOME/'Data'/'last-launch.txt').write_text(S.now()+' '+S.VERSION,'utf8')
            else:raise ValueError('请求大小或接口异常')
            data={'value':result}
        except HTTPError as e:data={'error':'远端请求失败 HTTP '+str(e.code)}
        except Exception as e:
            data={'error':str(e)[:400] or '操作失败，请检查输入'}
        self.send(S.dump(data).encode())
def main():
    test='--test' in sys.argv
    S.configure(S.ROOT/'Build'/'test'/sys.argv[sys.argv.index('--test')+1] if test else S.ROOT)
    if '--verify' in sys.argv:
        import ssl
        ssl.create_default_context()
        assert all((WEB/f).is_file() for f in ['index.html','core.js','guide.js','integrations.js','actions.js','panels.js','demo.md','assets/octo.ico'])
        return
    S.init();assets.init()
    if '--mcp' in sys.argv or '--plugin' in sys.argv:return S.stdio('--plugin' in sys.argv)
    srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    srv.timeout=1;srv.addr='127.0.0.1:'+str(srv.server_port);srv.key=secrets.token_urlsafe(32)
    url='http://'+srv.addr+'/#'+srv.key
    srv.touched=time.monotonic();srv.closing=None
    if not test:
        try:links.activate(srv)
        except (OSError,ValueError):pass
    if '--headless' in sys.argv:print(url,flush=True)
    else:
        edge=next((p for k in ['ProgramFiles(x86)','ProgramFiles','LocalAppData'] if (p:=Path(os.getenv(k,''))/'Microsoft/Edge/Application/msedge.exe').exists()),None)
        if not edge:raise RuntimeError('需要安装 Microsoft Edge')
        subprocess.Popen([str(edge),'--app='+url,'--user-data-dir='+str(S.HOME/'Profile'),'--no-first-run','--no-default-browser-check','--disable-background-mode','--disable-sync','--disable-features=msEdgeFirstRunExperience'])
    while srv.touched and (not srv.closing or time.monotonic()-srv.closing<20):srv.handle_request()
    srv.server_close();links.retire()
if __name__=='__main__':
    try:main()
    except Exception:
        (S.ROOT/'Build').mkdir(exist_ok=True)
        (S.ROOT/'Build'/'startup.log').write_text(traceback.format_exc(),'utf8')
        raise
