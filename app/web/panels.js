
const tabs=['计划与时间线','档案','资料','外观'];
const dateInput=(t,k,v)=>field(t,k,String(v||now()).slice(0,16),'datetime-local',true);
const fieldRow=(t,v)=>`<div class="prose"><small>${esc(t)}</small>${esc(v||'待补充')}</div>`;
const byTime=(a,b)=>String(b.at).localeCompare(String(a.at));
function allEvents(n){
 return [...n.events,{at:n.created,title:'创建节点',text:n.name},...n.notes.map(a=>({at:a.at,title:a.who+'批注',text:a.text}))].sort(byTime)
}
function tl(events){return `<div class="events">${events.map(e=>`<div class="event"><span class="glyph ${e.title.includes('完成')?'done':''}">${icon(e.title.includes('完成')?'check':e.title.includes('计划')?'cal':'log')}</span><div>${pair('<b>'+esc(e.title)+'</b>','<time>'+esc(fmt(e.at))+'</time>')}<p>${esc(e.text)}</p>${e.node?link(e.node):''}</div></div>`).join('')}</div>`}
function renderSide(){
 const n=current();if(!n)return;
 const a=latest(n),p=n.plans,open=p.filter(t=>!t.done);
 let body=pair('<span class="row mini">节点 '+number(n)+' · '+esc(n.type)+badge(n)+'</span>',btn('branch','新分支','link','branch'))+
 `<h2 class="heading">${esc(n.name)}</h2><div class="tabs">${tabs.map((t,i)=>btn('tab:'+i,t,'','',i===tab)).join('')}</div>`;
 if(a&&tab===0)body+=`<div class="memo">${pair('<b>'+icon('pin')+' '+esc(a.who)+'批注</b>',btn('notes','全部 '+n.notes.length,'link'))}${esc(a.text)}</div>`;
 if(tab===0){
 if(n.status==='暂停')body+=`<div class="subtle">${fieldRow('暂停原因',n.stop)}${fieldRow('重启条件',n.restart)}${btn('resume','重新启动','tint')}</div>`;
 body+=pair(title(`步骤计划 ${done(n)} / ${p.length}`),btn('plan','创建计划','primary','plus'));
 body+=open.map(t=>`<div class="block task">${icon(t.started?'clock':'cal')}<div class="info"><b>${esc(t.name)}</b><small>${esc(t.start||'未定')} 至 ${esc(t.due||'未定')} · ${t.started?'执行中':'待开始'}</small>${t.desc?hint(t.desc):''}<div class="cluster">${!t.started?btn('start:'+t.id,'开始','paper'):''}${btn('finish:'+t.id,'标记完成','tint','check')}${btn('plan:'+t.id,'修改','link')}</div></div></div>`).join('')||hint(p.length?'全部计划已完成，可在下方重新打开步骤。':'可以直接补记已发生的工作，或创建下一步计划。');
 body+=`<div class="between sep">${title('节点时间线')}<div class="row">${btn('note','加批注','link','pin')}${btn('log','补记进展','link','edit')}</div></div>`+tl(allEvents(n));
 if(done(n))body+=`<details><summary>已完成 ${done(n)} 步</summary>${p.filter(t=>t.done).map(t=>`<div class="block">${esc(t.name)}${hint('完成于 '+fmt(t.done))}${btn('reopen:'+t.id,'重新打开','link')}</div>`).join('')}</details>`;
 }else if(tab===1){
 body+=pair(title('研究档案'),btn('profile','编辑全部','primary','edit'))+hint('创建于 '+fmt(n.created));
 body+=[['研究目标','idea'],['预期结果','expected'],['数据来源','source'],['实际结果','result'],['主要结论','summary'],['暂停原因','stop'],['重启条件','restart']].map(([l,k])=>fieldRow(l,n[k])).join('');
 body+=(n.fields||[]).map((f,i)=>fieldRow(f.label,f.value)+btn('custom:'+i,'编辑字段','link')).join('')+btn('custom','自定义字段','paper','plus');
 body+=`<div class="between sep">${title('批注 · '+n.notes.length)}${btn('notes','查看与处理','link')}</div>`;
 }else if(tab===2){
 body+=pair(title('文件与目录'),btn('file','关联路径','tint','plus'))+hint('链接保留原位置。托管副本及版本快照保存在应用目录。')+`<label class="field">导入托管副本（≤256 MB）<input type="file" id="attach" multiple></label>`;
 body+=n.files.map((f,i)=>`<div class="block"><b>${esc(f.label)}</b><div class="file">${esc(f.path)}</div><div class="cluster">${btn('openfile:'+i,'打开','paper')}${btn('asset:'+f.id,'版本管理','tint','old')}${btn('file:'+i,'编辑','link')}</div></div>`).join('');
 body+=pair(title('关键文献'),btn('ref','手动关联','link','plus'))+btn('kingsearch','从文献大王检索','tint','book');
 body+=n.refs.map((r,i)=>`<div class="block"><b>${esc(r.title)}</b>${hint([r.code,r.role,r.why].filter(Boolean).join(' · '))}${btn('ref:'+i,'编辑','link')}${btn('jump:'+i,'定位文献','link')}</div>`).join('');
 }else{
 body+=title('节点样式')+`<form id="nodeStyle"><div class="row sep">${colors.map(c=>btn('shade:'+c,'','paper').replace('</button>',`<span class="dot" style="background:${c}"></span></button>`)).join('')}</div>`+field('自定义颜色','color',n.color||colors[0],'color')+sel('预计工作量','work',[[1,'小'],[2,'中'],[3,'大'],[4,'特大']],n.work)+field('指定宽度（180–460，留空按工作量）','width',n.width||'','number')+sel('位置','locked',['允许移动','锁定位置'],n.locked?'锁定位置':'允许移动')+sel('重要性','pinned',['普通','置顶'],n.pinned?'置顶':'普通')+`<button class="primary">应用样式</button></form>`+hint('记录越丰富，卡片底色越深。手动设置的颜色独立于全局主题。');
 }
 body+=`<div class="sideactions">${pair(title('相关连接'),btn('edge','连线','link','plus'))}${doc.edges.map((e,i)=>{const id=e.a===n.id?e.b:e.b===n.id?e.a:null;return id&&!get(id).deleted?pair(link(id),btn('relation:'+i,(e.a===n.id?'→ ':'← ')+e.type,'link')):''}).join('')}</div><div class="row sideactions">${doc.edges.some(e=>e.a===n.id&&['衍生','汇合','依赖'].includes(e.type))?btn('fold',folded.has(n.id)?'展开下游':'折叠下游','tint'):''}${btn('profile','编辑节点','paper')}${btn('compare','横向比较','paper')}${btn('delete','移入回收站','warn')}</div>`;
 side.innerHTML=body
}
const collection=()=>live().flatMap(n=>n.plans.map(t=>({...t,node:n.id})));
function pageGraph(){
 let content='';
 if(view==='layouts')content=sect('我的画布',(doc.layouts||[]).map((l,i)=>`<div class="item">${pair(esc(l.name)+' · '+esc(fmt(l.at)),btn('useLayout:'+i,'应用布局','tint'))}</div>`).join('')+hint('保存位置、节点尺寸和配色。切换布局不会回退研究内容。'),btn('layoutSave','保存当前布局','primary'));
 else{
 let old=view==='old';
 const ns=live().filter(n=>old?n.status==='暂停'||n.stop||allEvents(n)[0].at.slice(0,10)<=date(-30):n.summary||n.result).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
 content=sect(old?'暂停或超过 30 天未跟进':'主要结论与证据',ns.map(n=>`<div class="item">${pair(title(n.name),badge(n))}${old?fieldRow('暂停原因 / 重新启动条件',[n.stop,n.restart].filter(Boolean).join(' · ')):fieldRow(n.summary?'结论':'阶段结果',n.summary||n.result)+hint([n.source,...n.refs.map(r=>r.title)].filter(Boolean).join(' · '))}${hint('最近进展 '+fmt(allEvents(n)[0].at))}${link(n.id,'回到节点')}</div>`).join('')||empty('还没有符合条件的节点'))
 }
 return viewBar()+'<br>'+content
}
let monthOffset=0;
function calendar(){
 const d=new Date(),m=new Date(d.getFullYear(),d.getMonth()+monthOffset,1),base=m.getFullYear()+'-'+pad(m.getMonth()+1),days=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),ts=collection();
 let b='<div class="board">'+[...'一二三四五六日'].map(s=>`<div>${s}</div>`).join('')+'<span></span>'.repeat((m.getDay()+6)%7);
 for(let j=1;j<=days;j++){
 let when=base+'-'+pad(j);
 b+=`<div class="cell ${when===date()?'active':''}">${j}${ts.filter(t=>[t.due,t.done?.slice(0,10),t.start].includes(when)).map(t=>btn('go:'+t.node,(t.done?.startsWith(when)?'✓ ':t.due===when?'截止 ':'开始 ')+t.name,'tint')).join('')}</div>`
 }
 b+='</div>';
 let rows=ts.filter(t=>t.start&&t.due&&t.start<=base+'-31'&&t.due>=base+'-01').map(t=>{
 let start=t.start.startsWith(base)?+t.start.slice(-2):1,end=t.due.startsWith(base)?+t.due.slice(-2):days;
 return `<div class="item">${pair(link(t.node,t.name),hint(`${t.start} 至 ${t.due} · ${t.done?'实际完成 '+fmt(t.done):'未完成'}`))}<div class="track"><div style="width:${(end-start+1)/days*100}%;margin-left:${(start-1)/days*100}%;background:${t.done?'var(--leaf)':'var(--ink)'}"></div></div></div>`
 }).join('');
 return sect(base+' · 项目日历',b,`<div class="cluster">${btn('month:-1','上月','paper')}${btn('month:0','今天','link')}${btn('month:1','下月','paper')}</div>`)+sect('甘特图 · 本月计划',rows||empty('暂无完整排期'))
}
function pageContent(){
 if(page==='guide')return guidePage();
 if(page==='graph')return pageGraph();
 if(page==='cal')return calendar();
 if(page==='settings')return settings();
 if(page==='ai'||page==='jev')return aiPage();
 if(page==='home'){
 let ts=collection(),pending=ts.filter(t=>!t.done&&get(t.node).status!=='暂停').sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
 const list=arr=>arr.map(t=>`<div class="item">${pair(title(t.name),btn('task:'+t.node+':'+t.id,'标记完成','tint'))}${pair(link(t.node),hint('截止 '+(t.due||'未定')))}</div>`).join('')||empty('暂无任务');
 return sect(doc.name,`<div class="row"><img src="/assets/octopus.png" alt="吉祥物" style="width:175px;max-width:43%"><div style="flex:1;min-width:160px">${title(live().length+' 个节点 · '+doc.edges.length+' 条连接')}${hint(ts.filter(t=>t.done).length+' / '+ts.length+' 步已完成')}<div class="bar"><div style="width:${100*ts.filter(t=>t.done).length/(ts.length||1)}%"></div></div><div class="row sep">${btn('page:graph','进入研究图谱','primary')}${btn('view:old','回顾旧分支','paper')}</div></div></div>`)+`<div class="cols">${sect('今日待办',list(pending.filter(t=>!t.start||t.start<=date())))}${sect('未来 7 天截止',list(pending.filter(t=>t.due&&t.due>=date()&&t.due<=date(7))))}</div>`+sect('全部项目',meta.projects.filter(p=>!p.gone).map(p=>pair(btn('project:'+p.id,p.title,'link'),hint('v'+p.rev+' · '+fmt(p.modified)))).join(''))
 }
 if(page==='log')return sect('科研日志',tl(live().flatMap(n=>allEvents(n).map(e=>({...e,node:n.id}))).sort(byTime)),btn('log','记录进展','primary','plus'));
 if(page==='books'){
 let rows=live().flatMap(n=>n.refs.map((r,i)=>`<div class="item">${title(r.title)}${hint([r.code,r.role,r.why].filter(Boolean).join(' · '))}${link(n.id)}${btn("jump:"+i+":"+n.id,"定位文献","link")}</div>`));
 return sect('文献关联',rows.join('')||empty('在节点的「资料」中添加文献，即可从这里追溯研究节点。'),btn('king','打开文献大王','primary','book'))
 }
 if(page==='assets'){
 let rows=live().flatMap(n=>n.files.map(f=>`<div class="item">${pair(title(f.label),btn('asset:'+f.id,'提交与历史','tint','old'))}<div class="file">${esc(f.path)}</div>${link(n.id)}</div>`));
 return sect('文件版本库',hint('为文本创建分支、查看逐行差异。为图表、数据、PPT 等保存快照、锁定或取回旧版。目录只链接，单个文件可以归档。')+(rows.join('')||empty('还没有关联文件。请在节点「资料」中添加。')),btn('history','项目版本','paper'))
 }
 let isPaper=page==='papers';
 return sect(isPaper?'论文管理':'科研成果',doc.records.map((r,i)=>r.page===page?`<div class="item">${pair(title(r.name),btn('record:'+i,'编辑','paper'))}${hint([r.kind,r.journal,r.version,r.when].filter(Boolean).join(' · '))}${fieldRow('记录',r.text)}${r.node?link(r.node):''}${r.path?btn('recordfile:'+i,'打开文件','link'):''}</div>`:'').join('')||empty(isPaper?'添加一篇稿件，跟踪写作、投稿与返修。':'添加论文、专利、基金或其他成果。'),btn('record',isPaper?'新稿件':'新成果','primary','plus'))
}
nav.splice(nav.length-1,0,['jev','JEV 评审','idea']);
function settings(){
 let s=opts;
 return sect('外观与主题',`<form id="prefs"><div class="cols">${sel('明暗模式','theme',[['light','浅色'],['dark','深色'],['auto','跟随系统']],s.theme)}${field('自定义主题色','accent',s.accent,'color')}${sel('画布网点','grid',['是','否'],s.grid)}${sel('界面字号','font',[12,13,14,15,16,17,18],s.font)}${sel('节点圆角','round',[0,4,8,13,16,20,26],s.round)}${sel('画布染色强度','tint',[0,2,4,6,10,15,20,25],s.tint)}</div><div class="row">${colors.map(c=>btn('theme:'+c,'','paper').replace('</button>',`<span class="dot" style="background:${c}"></span></button>`)).join('')}<button class="primary">保存外观</button>${btn('default','恢复浅色紫色','link')}</div></form>`)+
 sect('本地数据与备份',hint(meta.home+' · 本地独立保存。数据库快照不含文件。完整备份含托管附件和已提交的版本对象，外部链接文件请另外保留。')+`<div class="row">${btn('backup','数据库快照','paper')}${btn('fullbackup','完整备份','primary')}${btn('backups','打开备份目录','link')}${btn('import','导入项目','link')}${btn('trash','项目回收站','link')}</div>`)+
 (doc?sect('插件与项目授权',hint('仅授予当前项目。插件可读图谱与节点，Codex MCP 可读取并追加研究记录。密钥只显示一次。')+`<div class="row">${btn('grant:plugin','新建只读插件授权','paper')}${btn('grant:mcp','生成 Codex 配置','tint')}${btn('manifest','文献大王清单','link')}</div>`+meta.grants.filter(g=>g.pid===doc.id).map(g=>pair(esc(g.kind+' · '+g.name),btn('revoke:'+g.id,'撤销','warn'))).join(''))+
 sect('多设备同步 · WebDAV',hint('仅同步当前项目记录和文件路径，不上传托管文件、版本对象、授权或密钥。另一设备先导入同一项目 JSON。点击同步时自动合并不同字段，同一字段冲突时停止覆盖。')+btn('dav','配置本次同步','paper')):'')+
 integrationSettings()
}
