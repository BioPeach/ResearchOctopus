
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],app=$('#octo-studio'),map=$('.map'),side=$('.inspector'),dialog=$('#dialog');
const token=location.hash.slice(1)||sessionStorage.getItem('octopus');sessionStorage.setItem('octopus',token);history.replaceState(null,'','/');
const pad=n=>(''+n).padStart(2,'0'),uid=()=>crypto.randomUUID().replaceAll('-',''),date=(n=0)=>{let d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')},now=()=>date()+'T'+new Date().toTimeString().slice(0,8),fmt=t=>String(t||'未定').replace('T',' ').slice(0,16),clone=structuredClone;
let meta={},doc=null,rev=0,focusId='',page='graph',tab=0,view='all',saving=false,opts={},snapshot,redoRev=0,modalFn,timer,remoteChanged=false,closePanel=false;
const get=id=>doc?.nodes.find(n=>n.id===(id||focusId)),current=()=>get(),live=()=>doc?.nodes.filter(n=>!n.deleted)||[],number=n=>pad(doc.nodes.indexOf(n)+1);
const colors=['#6742cb','#178466','#4372cc','#c87926','#b4448e','#64758e'];
const badge=n=>`<span class="state ${n.status==='暂停'?'idle':''}">${esc(n.status)}</span>`;
const short=(t,k=45)=>String(t??'').length<=k?t:String(t).slice(0,k)+'…';
const field=(label,key,v='',type='text',req=false)=>`<label class="field">${label}<input type="${type}" name="${key}" value="${esc(v)}" ${req?'required':''}></label>`;
const area=(label,key,v='',r=3)=>`<label class="field">${label}<textarea name="${key}" rows="${r}">${esc(v)}</textarea></label>`;
const opt=(list,v)=>list.map(q=>{let [x,t]=Array.isArray(q)?q:[q,q];return `<option value="${esc(x)}" ${x==v?'selected':''}>${esc(t)}</option>`}).join('');
const sel=(label,key,list,v)=>`<label class="field">${label}<select name="${key}">${opt(list,v)}</select></label>`;
const hint=t=>`<div class="hint">${esc(t)}</div>`,empty=t=>`<div class="empty">${esc(t)}</div>`,pair=(a,b)=>`<div class="between">${a}${b}</div>`,title=t=>`<h3>${esc(t)}</h3>`,link=(id,t)=>btn('go:'+id,short(t||get(id)?.name,36),'link','forward'),sect=(t,b='',tools='')=>`<section class="page">${pair('<h2>'+esc(t)+'</h2>',tools)}${b}</section>`;
const msg=t=>{clearTimeout(timer);const el=$('#toast');el.textContent=t;el.style.display='block';timer=setTimeout(()=>el.style.display='none',3600)};
function error(e){let t=e.message||String(e);if(dialog.open){$('#err').textContent=t;$('#err').scrollIntoView({block:'nearest'})}else msg(t)}
async function api(op,d={},file){
 const res=await fetch(file?'/upload':'/api',{method:'POST',headers:{'X-Octopus':token,...(file?{'X-Name':encodeURIComponent(file.name)}:{'Content-Type':'application/json'})},body:file||JSON.stringify({op,...d})});
 if(!res.ok)throw Error('本地服务不可用，请重新打开科研八爪鱼。');
 const r=await res.json();if(r.error)throw Error(r.error);return r.value
}
function modal(t,body,fn,submit='保存',wide=false){
 modalFn=fn;dialog.className=wide?'large':'';dialog.innerHTML=`${pair('<h2>'+esc(t)+'</h2>',btn('close','关闭','link'))}<form id="editForm">${body}<div id="err" role="alert" class="warn"></div>${fn?`<div class="row end">${btn('close','取消','paper')}<button type="submit" class="primary">${esc(submit)}</button></div>`:''}</form>`;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
dialog.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target;if(saving||!modalFn||f.dataset.busy)return;
 f.dataset.busy=1;const b=f.querySelector('[type=submit]');if(b)b.disabled=true;
 try{let d=Object.fromEntries(new FormData(f));for(let k in d)if(typeof d[k]==='string')d[k]=d[k].trim();
  let result=await modalFn(d);if(result!==false&&$('#editForm')===f)dialog.close()
 }catch(e){error(e)}finally{delete f.dataset.busy;if(b)b.disabled=false}
});
function newNode(name,x=0,y=0,type='想法'){
 return {id:uid(),name,type,created:now(),x,y,status:'构思中',idea:'',expected:'',source:'',result:'',summary:'',notes:[],plans:[],events:[],files:[],refs:[],fields:[],work:2,stop:'',restart:''}
}
function event(n,title,text,at=now()){n.events.unshift({title,text,at,entered:now()})}
function addPlan(n,d){
 if(!d.name)throw Error('请填写计划名称');
 if(d.start&&d.due&&d.start>d.due)throw Error('截止日期早于开始日期');
 const p={id:uid(),...d,created:now()};n.plans.push(p);event(n,'创建计划',p.name+' · '+(p.start||'未定')+' 至 '+(p.due||'未定')+(p.desc?' · '+p.desc:''));if(n.status!=='暂停')n.status='进行中';return p
}
function make(name,root,type,demo=false){
 let n=newNode(root,0,0,type);let d={format:1,id:uid(),name,created:now(),nodes:[n],edges:[],records:[],layouts:[]};
 if(demo){
 const data=[['白天温差估算',-188,190,'42 个公园 · 2.1 °C'],['夜间温差估算',188,190,'36 个公园 · 0.7 °C'],['昼夜配对分析',-188,396,'已匹配 34 个公园。'],['按面积分组',188,396,'缺少历史边界'],['复核配对结果',-188,608,''],['按树冠覆盖率分组',188,608,'']];
 data.forEach(([t,x,y,r],i)=>{let z=newNode(t,x,y,i<2?'数据':'分析');z.result=r;z.summary=r;z.status=i<2?'已完成':'构思中';z.color=colors[[1,2,0,3,1,4][i]];d.nodes.push(z)});
 let a=d.nodes[3];Object.assign(a,{idea:'用相同公园对比昼夜降温幅度',expected:'白天降温较大',source:'节点 02、03 的温差表',created:date(-7)+'T09:00',notes:[{who:'导师',text:'先对齐同一批公园，再比较昼夜温差。',at:date(-2)+'T14:00'}]});
 let p=addPlan(a,{name:'匹配昼夜公园编号',start:date(-6),due:date(-3)});p.created=a.events[0].at=date(-6)+'T08:00';p.done=date(-4)+'T14:30';event(a,'完成步骤',p.name,p.done);
 addPlan(a,{name:'重算 34 个公园的温差',start:date(0),due:date(3)});
 Object.assign(d.nodes[4],{status:'暂停',stop:'历史边界数据缺失',restart:'拿到往年边界后重试',created:date(-180)+'T10:20'});
 [[0,1],[0,2],[1,3],[2,3],[2,4],[3,5],[3,6],[4,6],[1,2,'比较']].forEach(([i,j,type])=>d.edges.push({a:d.nodes[i].id,b:d.nodes[j].id,type:type||'衍生',at:now()}))
 }return d
}
async function info(){meta=await api('summary');opts={theme:'light',accent:'#6941ce',grid:'是',font:14,round:13,tint:4,...meta.settings}}
async function openDoc(id,preferred,where='graph'){
 if(saving)throw Error('正在保存，请稍候');
 const r=await api('load',{id});doc=r.doc;rev=r.rev;remoteChanged=false;snapshot=clone(doc);redoRev=0;focusId=live().some(n=>n.id===preferred)?preferred:live()[0].id;view='all';tab=0;page=where;closePanel=false;camera=null;focusSet.clear();folded.clear();aiBuffer.ai={};render()
}
async function create(d,preferred){
 if(!d.name||!d.nodes[0]?.name)throw Error('请填写项目和起点');
 await api('save',{doc:d,rev:0,reason:'建立项目'});await info();await openDoc(d.id,preferred)
}
async function save(reason,stay=false){
 if(saving)throw Error('正在保存，请稍候');
 saving=true;
 try{
 const sent=clone(doc),r=await api('save',{doc:sent,rev,reason});rev=r.rev;snapshot=sent;redoRev=0;
 const item=meta.projects.find(x=>x.id===doc.id);Object.assign(item,{modified:r.at,title:doc.name,rev});remoteChanged=false
 }catch(e){try{const target=await api('conflict',{doc});e.message+=' 未提交的更改另存到 '+target}catch{modal('请复制保留未提交内容',area('当前研究记录 · JSON','data',JSON.stringify(doc),12))}doc=clone(snapshot);if(!get())focusId=live()[0].id;remoteChanged=true;throw e}
 finally{saving=false;if(!stay||remoteChanged)render();else topBar()}
}
async function restore(revision){
 const r=await api('load',{id:doc.id,version:revision});let last=rev;doc=r.doc;if(!get()||get().deleted)focusId=live()[0].id;camera=null;
 await save('从 v'+revision+' 恢复');redoRev=last;render()
}
function theme(){
 app.style.colorScheme=opts.theme==='auto'?'light dark':opts.theme;
 let c=/^#[\da-f]{6}$/i.test(opts.accent)?opts.accent:colors[0];
 for(const [k,v] of Object.entries({ink:`light-dark(color-mix(in srgb,${c} 89%,#181127),color-mix(in srgb,${c} 48%,white))`,hot:`color-mix(in srgb,${c} 85%,#1a1129)`,wash:`color-mix(in srgb,${c} 13%,var(--bg))`,curve:opts.round+'px',board:`color-mix(in srgb,${c} ${opts.tint}%,var(--bg))`}))app.style.setProperty('--'+k,v);
 app.style.fontSize=opts.font+'px';map.style.backgroundImage=opts.grid==='否'?'none':''
}
icons.gear='M12 8a4 4 0 1 0 .01 0M10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1Z';
icons.folder='M2 5h7l3 3h10v12H2Z';
const nav=[['home','工作台','home'],['graph','研究图谱','map'],['guide','参考提示词','book'],['log','科研日志','log'],['papers','论文管理','paper'],['cal','日历甘特','cal'],['prize','科研成果','prize'],['books','文献关联','book'],['assets','版本库','folder'],['ai','AI 助手','ai'],['settings','设置','gear']];
function topBar(){
 $('#top').innerHTML=`<div class="row"><select class="project" id="projects" ${doc?"":"hidden"} aria-label="切换项目">${opt(meta.projects.filter(p=>!p.gone).map(p=>[p.id,p.title]),doc?.id)}</select>${btn('new','新项目','paper','plus')}${doc?btn('manage','项目管理','link'):''}<div class="row top-actions">${doc?btn('search','查找','paper')+btn('history','历史','paper','old')+(remoteChanged?btn('reload','有更新 · 重载','tint'):`<span class="status">已保存 · v${rev}</span>`):''}${btn('quit','退出','link')}</div></div>`
}
function render(){
 theme();topBar();$('.rail').innerHTML=nav.map(([k,t,i])=>btn('page:'+k,t,'',i,k===page)).join('');
 const graph=doc&&page==='graph'&&view==='all';
 $('.area').classList.toggle('full',!graph||closePanel);map.classList.toggle('canvas',!!graph);
 if(!doc&&!['settings','jev','guide'].includes(page)){map.innerHTML=`<div class="blank"><img src="/assets/octopus.png" alt="科研八爪鱼"><h1>从一个问题，展开一张研究图谱</h1><p class="mini">用科学问题或现有数据作为起点，记录每次尝试、结果与下一步。</p><div class="row">${btn('new','创建第一个项目','primary','plus')}${btn('demo','体验示例项目','paper')}${btn('page:guide','从 Markdown 开始','tint')}</div><div class="row">${btn('import','导入项目','link')}${btn('trash','回收站','link')}${btn('page:settings','打开设置','link')}</div></div>`;return}
 if(graph){draw();renderSide()}else map.innerHTML='<div class="container">'+pageContent()+'</div>'
}

window.addEventListener('pagehide',()=>{
 fetch('/api',{method:'POST',headers:{'X-Octopus':token},body:JSON.stringify({op:'closing'}),keepalive:true}).catch(()=>{})
});