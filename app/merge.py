"""Fieldwise three-way reconciliation. Conflict means no remote or local overwrite."""
import json, base64, threading
from urllib.error import HTTPError
from urllib.parse import urlsplit
import store as S

gate=threading.Lock()
MISSING=object()
def join(base,left,right,trail='项目'):
    if left==right:return left
    if base==left:return right
    if base==right:return left
    if all(isinstance(x,dict) for x in (base,left,right)):
        if trail.startswith('项目.nodes[') and (left.get('deleted')!=base.get('deleted') or right.get('deleted')!=base.get('deleted')):
            raise ValueError('删除与编辑冲突 · '+trail)
        out={}
        for key in dict.fromkeys([*left,*right,*base]):
            val=join(base.get(key,MISSING),left.get(key,MISSING),right.get(key,MISSING),trail+'.'+key)
            if val is not MISSING:out[key]=val
        return out
    if all(isinstance(x,list) for x in (base,left,right)):
        if all(isinstance(a,dict) and a.get('id') for a in base+left+right):
            def index(arr):
                m={item['id']:item for item in arr}
                if len(m)!=len(arr):raise ValueError('同步中存在重复编号')
                return m
            b,l,r=map(index,(base,left,right));out=[]
            for i in dict.fromkeys([*l,*r,*b]):
                row=join(b.get(i,MISSING),l.get(i,MISSING),r.get(i,MISSING),trail+'['+i[:8]+']')
                if row is not MISSING:out.append(row)
            return out
        # History and relation lists are append-only when merging without IDs.
        def superset(a,b):
            for v in b:
                if a.count(v)<b.count(v):return False
            return True
        if superset(left,base) and superset(right,base):
            out=left.copy()
            for item in right:
                if out.count(item)<right.count(item):out.append(item)
            return out
    raise ValueError('同一字段冲突 · '+trail+'。双方原件均保留，请先导出本地版本，再手动核对。')

def sync(x,remote):
    with gate:return transfer(x,remote)
def transfer(x,remote):
    endpoint=x['url'].rstrip('/')
    u=urlsplit(endpoint)
    if u.query or u.fragment:raise ValueError('服务地址不应带参数')
    url=endpoint+'/octopus-'+x['id']+'.json'
    h={'Authorization':'Basic '+base64.b64encode((x['user']+':'+x['pass']).encode()).decode()}
    with S.db() as c:entry=S.read(c,x['id'])
    local=entry['doc']
    if x.get('rev')!=entry['rev']:raise ValueError('项目已变化，请先重载')
    key='base2:'+url
    prev=S.getpref(key,{})
    try:
        v,tag=remote(url,headers=h);doc=json.loads(v);S.validate(doc)
        if doc['id']!=x['id']:raise ValueError('远端项目编号不匹配')
        if not tag or tag.startswith('W/'):raise ValueError('服务器未返回强 ETag，已停止自动写入')
    except HTTPError as e:
        if e.code!=404:raise
        doc=None;tag=None
    mode=x['dir']
    if mode=='pull':
        if not doc:raise ValueError('远端无项目')
        if not x.get('confirm'):return dict(preview=doc['name'],nodes=len(doc['nodes']),etag=tag)
        if tag!=x['etag']:raise ValueError('远端已变化，请重新检查')
        merged=doc
    elif mode=='merge':
        if doc is None:
            if prev:raise ValueError('远端记录已删除，请决定是否重新上传')
            merged=local
        elif doc==local:merged=local
        elif not prev:raise ValueError('无共同基线。请先导出本地副本，再检查并拉取远端记录。')
        else:merged=join(prev['doc'],local,doc)
    elif mode=='push':
        if doc and doc!=local and doc!=prev.get('doc'):raise ValueError('远端也有改动，先使用自动合并。')
        merged=local
    else:raise ValueError('未知方向')
    S.validate(merged)
    if merged!=local:S.backup()
    with S.db(True) as c:
        if S.read(c,x['id'])['rev']!=entry['rev']:raise ValueError('本地有新修改，请重试')
        if merged!=doc:
            h.update({'If-Match':tag} if doc else {'If-None-Match':'*'})
            h['Content-Type']='application/json'
            _,tag=remote(url,'PUT',S.dump(merged).encode(),h)
        if merged!=local:S.commit(c,merged,entry['rev'],'WebDAV 自动合并' if mode=='merge' else 'WebDAV 拉取')
        c.execute('insert or replace into pref values(?,?)',(key,S.dump(dict(doc=merged,tag=tag))))
    return True
