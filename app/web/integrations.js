
function integrationSettings(){
 return sect('文献大王 · 双向定位',hint('适配 2.5.x。经你确认后给阅读器安装可移除的本地按钮，按文献编号返回具体项目和节点。')+btn('pair','管理联动','paper','book'))+
 sect('软件更新 · v'+meta.version,hint('仅从 BioPeach/ResearchOctopus 的 GitHub 正式发布更新。会保留数据并备份旧程序。使用源码开发时请关闭自动安装。')+
 `<form id="repo"><div class="cols">${sel('启动时自动检查','autocheck',['否','是'],opts.autocheck||'否')}${sel('点退出时自动检查并安装新版','autoinstall',['否','是'],opts.autoinstall||'否')}</div><div class="row"><button class="paper">保存更新设置</button>${btn('release','立即检查','tint')}</div></form>`)
}
function finishInstall(){
 app.innerHTML='<div class="blank">正在切换版本，完成后将自动重启。可关闭此窗口。</div>';window.close()
}
async function updateBeforeQuit(){
 if(opts.autoinstall!=='是')return false;
 try{
 const r=await api('release');if(!r.newer)return false;
 msg('正在下载并校验安装包，请勿关闭窗口。');
 await api('installUpdate',{tag:r.tag});finishInstall();return true
 }catch(e){if(confirm('更新未启动。'+e.message+'\n直接退出？'))return false;return true}
}
async function checkRelease(manual=false){
 const r=await api('release');
 if(!r.newer){if(manual)msg('已是最新版本 v'+meta.version);return}
 if(dialog.open)return msg('发现新版 '+r.tag+'，可在设置中安装');
 modal('发现新版 '+r.tag,hint('将下载 Windows x64 程序包，核对 SHA-256 后完整备份并重启。请先关闭其他窗口和本机 MCP 进程，保存未提交的记录。程序目录 app、Runtime 和 Docs 将被替换。')+
 `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">查看 GitHub 发布说明</a>`+fieldRow('发布包摘要',r.sha),async()=>{
 $('#err').textContent='正在下载和备份，请稍候…';
 await api('installUpdate',{tag:r.tag});finishInstall()
 },'下载、安装并重启')
}
let pairedReader=false,polling=false;
async function integration(op,k,j){
 if(op==='release')return checkRelease(true);
 if(op==='jump'){await api('jump',{id:doc.id,node:j||focusId,index:+k});return msg('已请求定位，请切换至文献大王。未生效时请重启阅读器并检查配对。')}
 if(op==='probe'){
 const {url,key,model}=Object.fromEntries(new FormData($('#editForm')));
 if(!model||!url)throw Error('请填写基础地址和模型名');
 if(!confirm('仅向 '+new URL(url).host+' 发送测试消息和接口认证，不发送项目。继续？'))return;
 const status=$('#err');status.textContent='正在测试…';
 await api('ai',{url,key,model,text:'请只回复 OK',jev:page==='jev'});
 status.textContent='连接成功 · 已收到模型回复。保存后生效。';return
 }
 const r=await api('readerState');pairedReader=r.active;
 return modal('管理文献大王联动',hint(r.active?'已启用。移除后重启文献大王。':'选择含「我是文献大王.exe」的目录。安装前自动备份界面，安装后请重启文献大王。')+
 (r.active?fieldRow('已配对',r.root):field('安装目录','root',r.root,'text',true))+
 hint('两个软件同时运行时，文献大王可按编号显示关联的项目、节点名和用途。不会修改文献库。升级阅读器后可能需要重新安装。'),async d=>{
 await api('pair',{root:d.root,on:!r.active});pairedReader=!r.active;msg('联动已更改，请重启文献大王')
 },r.active?'移除联动':'备份并安装')
}
async function watchReader(){
 pairedReader=(await api('readerState')).active;
 setInterval(async()=>{
 if(!pairedReader||polling||dialog.open||saving||gesture||document.activeElement?.matches('input,textarea,select'))return;
 polling=true;
 try{
 const r=await api('readerCheck');if(!r)return;
 readGuide();if($('#assist'))aiBuffer[page]=assistData();await info();await openDoc(r.id,r.node);
 jump(r.node);tab=2;renderSide();window.focus();msg('来自文献大王 · '+r.name)
 }catch(e){error(e)}finally{polling=false}
 },1800)
}
