
function download(o,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
function jump(id){folded.clear();if(!get(id)||get(id).deleted)throw Error('节点不可用');focusId=id;page='graph';tab=0;closePanel=false;view='all';render();center(get());side.scrollTop=0}
const types=['科学问题','数据','想法','分析','实验','结论','论文'];
async function cmd(op,k,j,e){
 const n=get(),p=n?.plans.find(t=>t.id===k);
 if(page==='guide')readGuide();
 if(['gtab','copyPrompt','guideGrant','example','simple','undoGen','generate','preview'].includes(op))return guideAction(op,k);
 if(['pair','probe','jump','release'].includes(op))return integration(op,k,j);
 const change=async reason=>{dialog.close();await save(reason)};
 if(op==='close'){dialog.close();return}
 if(op==='quit'){if(confirm('确定退出？')){if(await updateBeforeQuit())return;await api('exit');window.close();app.innerHTML='<div class="blank">已退出，可关闭窗口。</div>'}return}
 if(op==='new')return modal('新建科研项目',field('项目名称','name','','text',true)+sel('起点类型','type',types)+field('起点名称','root','','text',true)+area('研究目标','idea'),d=>{let o=make(d.name,d.root,d.type);o.nodes[0].idea=d.idea;return create(o)},'创建项目');
 if(op==='demo'){let o=make('示例 · 城市绿地与夏季降温','绿地降温能延续到夜间吗？','科学问题',true);return create(o,o.nodes[3].id)}
 if(op==='page'){
 if(!doc&&!['settings','jev','guide'].includes(k)){page='graph';render();return}
 if($('#assist'))aiBuffer[page]=assistData();
 if(k==='jev')decisions=await api('decisions');
 page=k;if(k==='graph')view='all';render();map.scrollTop=0;
 if(k==='assets'){const cat=await assetCall('catalog'),ids=new Set(live().flatMap(z=>z.files.map(f=>f.id))),old=cat.filter(a=>!ids.has(a.fid));if(page===k&&old.length)$('.container').insertAdjacentHTML('beforeend',sect('未关联的历史资产',old.map(a=>pair(esc(a.name),btn('asset:'+a.fid,'查看','tint'))).join('')))}
 return
 }
 if(op==='project'||op==='reload'){await info();return openDoc(k||doc.id,focusId)}
 if(op==='import')return modal('导入项目记录',hint('编号已存在时另建副本，不导入附件实体。')+'<input type="file" name="file" accept=".json" required>',async d=>{let o=JSON.parse(await d.file.text());if(meta.projects.some(t=>t.id===o.id)){o.id=uid();o.name+=' · 副本'}await create(o)},'导入');
 if(op==='manage')return modal('项目管理',field('项目名称','name',doc.name,'text',true)+`<div class="row">${btn('export','导出 JSON','paper')}${btn('import','导入 JSON','paper')}${btn('trash','回收站','paper')}${btn('discard','移入回收站','warn')}</div>`,d=>{if(!d.name)throw Error('名称不能为空');doc.name=d.name;return save('重命名项目')},'保存名称');
 if(op==='export')return modal('导出项目记录',fieldRow('已保存到',await api('export',{id:doc.id}))+btn('exports','打开目录','paper'));
 if(op==='exports')return api('open',{path:meta.home+'/Exports'});
 if(op==='trash')return modal('回收站',title('项目')+(meta.projects.filter(d=>d.gone).map(d=>pair(esc(d.title),btn('rescue:'+d.id,'恢复','link'))).join('')||hint('暂无'))+title('本项目节点')+(doc?.nodes.filter(z=>z.deleted).map(z=>pair(esc(z.name),btn('undelete:'+z.id,'恢复','link'))).join('')||hint('暂无')));
 if(op==='discard'||op==='rescue'){
 if(op==='discard'&&!confirm('移入回收站并撤销该项目插件授权？'))return;
 await api('trash',{id:k||doc.id,gone:!k});await info();dialog.close();let id=k||meta.projects.find(t=>!t.gone)?.id;if(id)return openDoc(id);doc=null;page='graph';render();return
 }
 if(op==='history')return modal('项目历史',hint('恢复会生成新版本，不改变磁盘原件。')+(await api('history',{id:doc.id})).map(r=>pair(esc(`v${r.rev} · ${r.reason} · ${fmt(r.at)}`),r.rev===rev?'当前':btn('version:'+r.rev,'回看','link'))).join(''));
 if(op==='version'){
 const d=(await api('load',{id:doc.id,version:+k})).doc;
 return modal('回看 v'+k,btn('history','返回历史','link')+d.nodes.filter(z=>!z.deleted).map(z=>`<details class="block"><summary>${esc(z.name)} · ${esc(z.status)}</summary>${fieldRow('结论',z.summary||z.result)}${tl(allEvents(z))}</details>`).join(''),()=>restore(+k),'恢复到此版本')
 }
 if(op==='search'){
 modal('项目内查找',field('节点、资料、计划和批注','q')+'<div id="hits"></div>');
 let f=$('#editForm').elements.q;f.oninput=()=>$('#hits').innerHTML=live().filter(z=>JSON.stringify(z).toLowerCase().includes(f.value.toLowerCase())).map(z=>pair(link(z.id),badge(z))).join('')||empty('无匹配记录');f.oninput();f.focus();return
 }
 if(op==='go'){dialog.close();jump(k);return}
 if(op==='view'){if(k==='all')folded.clear();page='graph';view=k;render();map.scrollTop=0;return}
 if(op==='select'){
 if(e.ctrlKey||e.shiftKey){focusSet.add(focusId);if(focusSet.has(k)&&k!==focusId)focusSet.delete(k);else focusSet.add(k)}
 else{focusId=k;focusSet.clear();tab=0;side.scrollTop=0;closePanel=false}
 render();return
 }
 if(op==='tab'){tab=+k;renderSide();return}
 if(op==='panel'){closePanel=!closePanel;render();return}
 if(op==='fold'){if(folded.has(focusId))folded.delete(focusId);else folded.add(focusId);camera=null;render();return}
 if(op==='fit'){folded.clear();camera=null;render();return}
 if(op==='zoomin'||op==='zoomout')return zoom(op==='zoomin'?1.2:1/1.2);
 if(op==='layout'){if(confirm('按衍生关系整理，锁定节点保持原位。可通过历史恢复。')){arrangement();await save('自动整理')}return}
 if(op==='layoutSave')return modal('另存布局',field('画布名称','name','','text',true),d=>{
 doc.layouts??=[];doc.layouts.push({name:d.name,at:now(),nodes:live().map(z=>({id:z.id,x:z.x,y:z.y,color:z.color,width:z.width,work:z.work}))});return save('保存布局')});
 if(op==='useLayout'){
 for(let z of doc.layouts[k].nodes){let a=get(z.id);if(a&&!a.locked)Object.assign(a,{x:+z.x||0,y:+z.y||0,color:z.color,width:+z.width||0,work:+z.work||2})}
 camera=null;view='all';return save('应用布局')
 }
 if(['branch','root','diverge'].includes(op)){
 let text=op==='diverge'?n.notes[k].text:'';
 return modal(op==='root'?'独立起点':'从「'+short(n.name,20)+'」延伸',field('节点名称','name',short(text,35),'text',true)+sel('类型','type',types,op==='root'?'数据':'想法')+area('研究目标','idea',text),async d=>{let z=addBranch(d.name,d.idea,d.type,op==='root');if(text)event(z,'源批注',text);await save('添加节点 · '+z.name);center(z);side.scrollTop=0},'创建节点')
 }
 if(op==='profile')return modal('研究档案',field('节点名称','name',n.name,'text',true)+`<div class="cols">${field('类型','type',n.type)}${sel('状态','status',['构思中','已计划','进行中','待复核','已完成','暂停','已否定'],n.status)}${dateInput('研究实际发生时间','occurred',n.occurred||n.created)}${field('标签','tags',n.tags)}</div>`+[['研究目标','idea'],['预期结果','expected'],['数据来源','source'],['实际结果','result'],['主要结论','summary'],['暂停原因','stop'],['重启条件或下一步','restart']].map(([t,a])=>area(t,a,n[a],2)).join(''),d=>{
 if(!d.name)throw Error('名称不能为空');let old=n.status;Object.assign(n,d);event(n,'编辑档案',old!==n.status?old+' → '+n.status:n.summary||n.name);return save('修改节点档案')
 },'保存档案',true);
 if(op==='edge'||op==='relation'){
 const a=doc.edges[k]||{},list=live().map(z=>[z.id,z.name]);if(list.length<2)throw Error('请先添加另一个节点');
 return modal('节点连线',sel('来源','a',list,a.a||focusId)+sel('目标','b',list,a.b||live().find(z=>z!==n).id)+field('关系（衍生、比较、支持、验证、矛盾或自定义）','type',a.type||'比较','text',true)+area('说明','text',a.text)+(k!=null?btn('unlink:'+k,'移除连线','warn'):'')+(a.type==='比较'?btn('pair:'+a.a+':'+a.b,'比较','tint'):''),d=>{
 if(d.a===d.b)throw Error('请选择不同节点');if(k!=null)doc.edges[k]={...a,...d};else doc.edges.push({...d,at:now()});return save('编辑连线')})
 }
 if(op==='unlink'){doc.edges.splice(+k,1);return change('解除连线')}
 if(op==='pair')return comparison([k,j]);
 if(op==='compare'){
 if(focusSet.size>=2)return comparison([...focusSet]);
 return modal('选择比较节点',hint('也可按 Ctrl 在画布多选。')+live().map(z=>`<label class="row block"><input name="n${z.id}" type="checkbox" ${z===n?'checked':''}>${esc(z.name)}</label>`).join(''),d=>comparison(Object.keys(d).map(x=>x.slice(1))),'查看对照')
 }
 if(op==='delete'){
 if(live().length<=1)throw Error('至少保留一个节点');
 if(confirm('将此节点移入回收站，保留其他分支、附件和历史？')){n.deleted=true;focusId=live()[0].id;tab=0;focusSet.clear();return save('移入回收站')}return
 }
 if(op==='undelete'){get(k).deleted=false;return change('恢复节点')}
 if(op==='custom'){let a=n.fields?.[k]||{};return modal('自定义字段',field('字段名','label',a.label,'text',true)+area('内容','value',a.value),d=>{n.fields??=[];n.fields[k??n.fields.length]=d;return save('自定义字段')})}
 if(op==='resume'){n.status='进行中';event(n,'重新启动',n.restart||n.stop);return save('重启分支')}
 if(op==='note'){let a=n.notes[k]||{};return modal('节点批注',field('来源','who',a.who||'本人','text',true)+area('原文','text',a.text,5)+dateInput('批注时间','at',a.at),d=>{if(!d.text)throw Error('请填写内容');if(k==null)n.notes.unshift(d);else n.notes[k]={...a,...d};return save('更新批注')})}
 if(op==='notes')return modal('批注',btn('note','添加批注','tint')+n.notes.map((a,i)=>`<div class="block">${title(a.who+(a.resolved?' · 已解决':''))}${hint(fmt(a.at))}${esc(a.text)}<div class="row">${btn('note:'+i,'编辑','link')}${btn('resolve:'+i,a.resolved?'重开':'解决','link')}${btn('diverge:'+i,'衍生新分支','tint')}</div></div>`).join(''));
 if(op==='resolve'){n.notes[k].resolved=!n.notes[k].resolved;event(n,'批注状态变更',n.notes[k].text);return change('更新批注')}
 return more(op,k,j,n,p)
}


async function more(op,k,j,n,p){
 if(op==='log')return modal('补记研究过程',sel('节点','target',live().map(z=>[z.id,z.name]),focusId)+sel('记录类型','type',['每日工作','实验与分析','组会记录','导师修改意见','新想法'])+dateInput('实际发生时间','at')+area('工作内容 / 材料','text')+area('方法 / 代码','method','',2)+area('结果 / 下一步','result','',2),d=>{
 let z=get(d.target),text=[d.text,d.method&&'方法 · '+d.method,d.result&&'结果 · '+d.result].filter(Boolean).join('\n');if(!text)throw Error('请填写内容');event(z,d.type,text,d.at);if(d.type==='导师修改意见')z.notes.unshift({text,who:'导师',at:d.at});return save(d.type)
 });
 if(op==='plan')return modal(p?'调整计划':'创建计划',field('步骤名称','name',p?.name,'text',true)+`<div class="cols">${field('计划开始日期','start',p?.start||date(),'date')}${field('计划完成日期','due',p?.due||date(3),'date')}</div>`+area('材料、方法或计划说明','desc',p?.desc),d=>{
 if(!d.name||d.start&&d.due&&d.start>d.due)throw Error('请检查名称、开始日期和完成日期');
 if(p){event(n,'调整计划',`${p.name} · ${p.start} 至 ${p.due} → ${d.name} · ${d.start} 至 ${d.due}`);Object.assign(p,d)}else addPlan(n,d);
 return save(p?'调整计划':'创建计划')
 },p?'保存修改':'保存计划');
 if(op==='start'){p.started=now();event(n,'开始执行',p.name);n.status='进行中';return save('开始执行')}
 if(op==='task'){jump(k);return cmd('finish',j)}
 if(op==='finish')return modal('完成步骤',fieldRow('计划',p.name)+dateInput('实际完成时间','done')+area('实际方法、结果或批注','result'),d=>{
 if(d.done>now().slice(0,16)||d.done<(p.started||p.created).slice(0,16))throw Error('请选择开始后、当前时间之前的时间。早期工作可补记。');
 Object.assign(p,d);event(n,'完成步骤',p.name+(d.result?' · '+d.result:''),d.done+':'+(d.done===now().slice(0,16)?now().slice(-2):'00'));
 if(d.result)n.result=[n.result,d.result].filter(Boolean).join('\n');
 if(done(n)===n.plans.length)n.status='已完成';return save('完成步骤 · '+p.name)
 },'确认完成');
 if(op==='reopen'){p.done='';p.started='';n.status='进行中';event(n,'重新打开',p.name);return save('重开步骤')}
 if(op==='file'){
 let f=n.files[k]||{};
 return modal('链接本地资料',field('标签（代码、结果、PPT 页码等）','label',f.label||'代码','text',true)+field('本地完整路径','path',f.path,'text',true)+btn('choose:path','选择文件','paper')+btn('choose:path:folder','选择目录','paper')+(k!=null?btn('detach:'+k,'解除关联','warn'):''),d=>{
 n.files[k??n.files.length]={...d,id:f.id||uid()};event(n,'关联资料',d.label+' · '+d.path);return save('关联文件')
 })
 }
 if(op==='choose'){let path=await api('choose',{folder:!!j});if(path)$('#editForm').elements[k].value=path;return}
 if(op==='detach'&&confirm('解除关联？不会删除文件或版本历史。')){n.files.splice(+k,1);dialog.close();return save('解除关联')}
 if(op==='openfile')return api('open',{path:n.files[k].path});
 if(op==='recordfile')return api('open',{path:doc.records[k].path});
 if(op==='month'){monthOffset=+k?monthOffset+(+k):0;render();return}
 if(op==='record'){
 let r=doc.records[k]||{},paper=page==='papers';
 return modal(paper?'稿件记录':'成果记录',field('名称','name',r.name,'text',true)+sel('阶段 / 类型','kind',paper?['计划','写作','投稿','审稿','返修','接收','发表','退稿']:['论文','专利','基金','其他'],r.kind)+`<div class="cols">${field(paper?'目标期刊':'来源','journal',r.journal)}${field('版本或编号','version',r.version)}${field('日期','when',r.when||date(),'date')}${sel('关联节点','node',live().map(z=>[z.id,z.name]),r.node||focusId)}</div>`+field('本地文件','path',r.path)+btn('choose:path','选择文件','paper')+area('进度、投稿记录、审稿意见或成果说明','text',r.text),d=>{
 doc.records[k??doc.records.length]={...d,page};event(get(d.node),d.kind,d.name+' · '+d.text);return save('更新稿件或成果')})
 }
 if(op==='shade'){$('#nodeStyle').elements.color.value=k;return}
 if(op==='theme'){$('#prefs').elements.accent.value=k;previewStyle();return}
 if(op==='default'){Object.assign(opts,{theme:'light',accent:'#6941ce',grid:'是',font:14,round:13,tint:4});await api('pref',{settings:opts});render();return}
 return extra(op,k,j)
}
function previewStyle(){const original=opts;opts={...opts,...Object.fromEntries(new FormData($('#prefs')))};theme();opts=original}
app.addEventListener('input',e=>{if(e.target.closest('#prefs'))previewStyle()});
app.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target;if(f.id==='editForm'||saving||f.dataset.busy)return;
 const d=Object.fromEntries(new FormData(f));f.dataset.busy=1;
 try{
 if(f.id==='nodeStyle'){
 let w=+d.width;if(d.width&&(!Number.isInteger(w)||w<180||w>460))throw Error('宽度为 180 到 460');
 Object.assign(get(),{width:w,color:d.color,work:+d.work,locked:d.locked==='锁定位置',pinned:d.pinned==='置顶'});await save('调整节点样式')
 }else if(f.id==='prefs'||f.id==='repo'){
 Object.assign(opts,d);await api('pref',{settings:opts});theme();msg('已保存设置')
 }else if(f.id==='assist')await requestAI()
 }catch(e){error(e)}finally{delete f.dataset.busy}
});
app.addEventListener('click',async e=>{
 const el=e.target.closest('[data-cmd]');if(!el||ignoreClick||saving||el.disabled)return;
 const [op,k,j]=el.dataset.cmd.split(':');el.disabled=true;
 try{await cmd(op,k,j,e)}catch(err){error(err)}finally{el.disabled=false}
});
app.addEventListener('change',async e=>{
 try{
 if(e.target.id==='projects'){readGuide();guidePrompt='';guideMode='new';await openDoc(e.target.value)}
 if(e.target.id==='attach'){
 const n=get(),list=[...e.target.files];for(const f of list){
 let path=await api('upload',{},f);
 if(!doc.nodes.includes(n))throw Error('已切换项目，文件仅保存在 Attachments');
 n.files.push({id:uid(),label:f.name,path});event(n,'导入托管副本',f.name);await save('托管附件')}}
 }catch(e){error(e)}
});
window.addEventListener('keydown',e=>{
 if(dialog.open||/input|textarea|select/i.test(e.target.tagName)||!doc||saving)return;
 if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();cmd('search').catch(error)}
 if(e.ctrlKey&&e.key.toLowerCase()==='z'&&rev>1){e.preventDefault();if(confirm('恢复到上一个项目版本？当前版本保留在历史中。'))restore(rev-1).catch(error)}
});
async function boot(){
 await info();let first=meta.projects.find(p=>!p.gone);
 if(first)await openDoc(first.id);else render();
 watchReader();if(opts.autocheck==='是')checkRelease().catch(()=>msg('无法连接发布仓库，已继续离线工作'));
 setInterval(async()=>{
 try{
 if(!doc){await api('ping');return}
 const id=doc.id,r=await api('rev',{id});
 if(!saving&&id===doc?.id&&r>rev&&!remoteChanged){remoteChanged=true;topBar();msg('项目有新的修改，请点顶部重载')}
 }catch(e){msg('本地服务不可用，请保留当前编辑内容后重新启动')}
 },12000)
}
boot().catch(error)
