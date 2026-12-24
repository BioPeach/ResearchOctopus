"""Release packages come only from this project's stable GitHub release."""
import sys, os, json, re, subprocess, hashlib, shutil, zipfile, threading
import urllib.request as http
from urllib.parse import urlsplit
import store as S

REPO='BioPeach/ResearchOctopus'
GATE=threading.Lock()
def receive(url,limit):
    req=http.Request(url,headers={'User-Agent':'ResearchOctopus/'+S.VERSION})
    with http.urlopen(req,timeout=85) as response:
        final=urlsplit(response.geturl())
        if final.scheme!='https' or final.hostname not in ('api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'):raise ValueError('非官方发布来源')
        data=response.read(limit+1)
        if len(data)>limit:raise ValueError('超出安装包大小限制')
        return data
def latest():
    data=json.loads(receive('https://api.github.com/repos/'+REPO+'/releases/latest',2000000))
    tag=data['tag_name']
    if not re.fullmatch(r'v\d+\.\d+\.\d+',tag) or data['draft'] or data['prerelease']:raise ValueError('只支持正式发布版本')
    name='ResearchOctopus-'+tag+'-Windows-x64.zip'
    match=next((it for it in data['assets'] if it['name']==name),{})
    digest=match.get('digest') or ''
    return dict(tag=tag,name=name,url='https://github.com/'+REPO+'/releases/tag/'+tag,sha=digest.removeprefix('sha256:'),newer=tuple(map(int,tag[1:].split('.')))>tuple(map(int,S.VERSION.split('.'))))
def prepare(r):
    if not r['newer'] or not re.fullmatch('[a-f0-9]{64}',r['sha']):raise ValueError('没有可验证的新安装包')
    stage=S.HOME/'Build'/'Updates'/S.uid()
    stage.mkdir(parents=True)
    payload=receive('https://github.com/'+REPO+'/releases/download/'+r['tag']+'/'+r['name'],200*1024**2)
    if hashlib.sha256(payload).hexdigest()!=r['sha']:raise ValueError('发布包校验失败，未安装')
    package=stage/'update.zip';package.write_bytes(payload)
    with zipfile.ZipFile(package) as z:
        if sum(f.file_size for f in z.infolist())>600*1024**2 or z.testzip():raise ValueError('发布包无法解压')
        names=set(z.namelist())
        if not {'Runtime/OctopusCore.exe','Runtime/Install.exe','app/web/guide.js','科研八爪鱼.exe'}.issubset(names):raise ValueError('缺少必要文件')
    return stage
def handle(x):
    with GATE:
        r=latest()
        if x['op']=='release':return r
        if x.get('tag')!=r['tag']:raise ValueError('发布版本已变化，请重新检查')
        stage=prepare(r)
        if x['op']=='installUpdate':
            if S.HOME!=S.ROOT or not getattr(sys,'frozen',False):raise ValueError('请在正式安装目录中更新')
            S.perform({'op':'fullbackup'})
            shutil.copy2(S.ROOT/'Runtime'/'Install.exe',stage/'Install.exe')
            subprocess.Popen([str(stage/'Install.exe'),str(os.getpid()),r['sha']],cwd=stage,creationflags=subprocess.CREATE_NO_WINDOW)
        return r
