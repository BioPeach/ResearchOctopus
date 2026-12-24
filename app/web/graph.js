
let folded=new Set();
function visibleNodes(){
 const list=live(),hidden=new Set(),parents=new Map(),children=new Map(),pending=[...folded];
 for(const e of doc.edges)if(['衍生','汇合','依赖'].includes(e.type)&&!get(e.a)?.deleted&&!get(e.b)?.deleted){
 if(!parents.has(e.b))parents.set(e.b,[]);parents.get(e.b).push(e.a);
 if(!children.has(e.a))children.set(e.a,[]);children.get(e.a).push(e.b)
 }
 while(pending.length){
 const id=pending.pop();
 for(const child of children.get(id)||[]){
 if(child===focusId||hidden.has(child))continue;
 if(parents.get(child).every(x=>folded.has(x)||hidden.has(x))){hidden.add(child);pending.push(child)}
 }
 }
 return list.filter(n=>!hidden.has(n.id))
}


let camera=null,focusSet=new Set(),gesture=null,ignoreClick=false;
const tasks=n=>n.plans,done=n=>tasks(n).filter(p=>p.done).length,latest=n=>n.notes.find(a=>!a.resolved)||null;
function width(n){return +n.width||[190,220,246,272][Math.max(0,Math.min((n.work||2)-1,3))]}
function label(n){
 let t=latest(n),l=tasks(n).length,caption=folded.has(n.id)?"下游已折叠":n.summary||n.result||n.idea||n.source||"点开记录研究目标";
 const c=/^#[0-9a-f]{6}$/i.test(n.color)?n.color:colors[['科学问题','数据','分析','想法','结论'].indexOf(n.type)]||colors[0];
 return `<button data-cmd="select:${n.id}" class="node" data-node="${n.id}" aria-pressed="${focusId===n.id||focusSet.has(n.id)}" style="width:${width(n)}px;left:${n.x}px;top:${n.y}px;--tone:${c};--tint:${Math.min(19,4+n.events.length+n.files.length+n.notes.length)}%;--nf:${n.work>2?17:15}px"><span class="nt">${icon(n.pinned?'pin':n.locked?'clock':n.type==='科学问题'?'idea':'branch')}${number(n)} · ${esc(n.type)}　${esc(n.status)}${focusSet.has(n.id)?' ✓':''}</span><strong>${esc(n.name)}</strong><span class="caption">${esc(caption)}</span>${n.status==='暂停'?`<span class="flag"><span class="clip">暂停 · ${esc(n.stop||'待回顾')}</span></span>`:t?`<span class="flag">${icon('pin')}<span class="clip">${esc(t.who)} · ${esc(t.text)}</span></span>`:''}${l?`<div class="bar"><div style="width:${done(n)/l*100}%"></div></div><small>${done(n)} / ${l} 步</small>`:''}</button>`
}
const viewBar=()=>`<div class="row tool">${[['all','全景'],['conclusions','主要结论'],['old','旧分支'],['layouts','画布']].map(([k,t])=>btn('view:'+k,t,'','',view===k)).join('')}</div>`;
function draw(){
 map.innerHTML=`<div class="stage"><div class="space"><svg class="lines"></svg><div id="labels"></div>${visibleNodes().map(label).join('')}</div></div><div class="tools">${viewBar()}<div class="row tool">${btn('edge','连线')}${btn('branch','新分支','tint','plus')}${btn('panel',closePanel?'详情':'收起')}</div></div><div class="tools corner"><div class="row tool">${btn('zoomout','−')}<small id="pct"></small>${btn('zoomin','＋')}${btn('fit','适应')}${btn('layout','整理')}</div><div class="row tool"><span class="mini"> ${folded.size?visibleNodes().length+" / ":""}${live().length} 节点</span>${btn('compare','比较'+(focusSet.size?' '+focusSet.size:''),'link')}${btn('root','加起点')}</div></div>`;
 if(!camera)fit();else transform();wires()
}
function transform(){
 if(!$('.space')||!camera)return;
 $('.space').style.transform=`translate(${camera.x}px,${camera.y}px) scale(${camera.z})`;$('#pct').textContent=Math.round(camera.z*100)+'%'
}
function fit(){
 const ns=visibleNodes();if(!$('.space')||!ns.length)return;
 const x=Math.min(...ns.map(n=>n.x)),y=Math.min(...ns.map(n=>n.y)),r=Math.max(...ns.map(n=>n.x+width(n))),b=Math.max(...ns.map(n=>n.y+height(n)));
 const w=map.clientWidth,h=map.clientHeight,z=Math.max(.06,Math.min(1.3,(w-75)/(r-x),(h-174)/(b-y)));
 camera={x:(w-(r+x)*z)/2,y:(h-(b+y)*z)/2+6,z};transform()
}
function center(n){
 let z=Math.max(.82,camera?.z||1);camera={x:map.clientWidth/2-z*(n.x+width(n)/2),y:map.clientHeight/2-z*(n.y+height(n)/2),z};transform()
}
function height(n){return $('[data-node="'+n.id+'"]')?.offsetHeight||135}
function wires(){
 if(!$('.lines'))return;
 let html='<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--wire)"/></marker></defs>',labels='';
 const visible=visibleNodes(),byId=new Map(visible.map(n=>[n.id,n])),sizes=new Map(visible.map(n=>[n.id,height(n)]));
 doc.edges.forEach((e,i)=>{
 let a=byId.get(e.a),b=byId.get(e.b);if(!a||!b)return;
 let x=a.x+width(a)/2,y=a.y+sizes.get(a.id)/2,u=b.x+width(b)/2,v=b.y+sizes.get(b.id)/2;
 let horizontal=Math.abs(y-v)<Math.min(sizes.get(a.id),sizes.get(b.id))*.85;
 if(horizontal){let s=Math.sign(u-x);x+=s*width(a)/2;u-=s*width(b)/2}
 else {let s=Math.sign(v-y);y+=s*sizes.get(a.id)/2;v-=s*sizes.get(b.id)/2}
 let cx=(x+u)/2,cy=(y+v)/2;
 const path=horizontal?`M${x} ${y}C${cx} ${y},${cx} ${v},${u} ${v}`:`M${x} ${y}C${x} ${cy},${u} ${cy},${u} ${v}`;
 html+=`<path d="${path}" fill="none" stroke="${e.type==='矛盾'?'#d14848':[a.id,b.id].includes(focusId)?'var(--ink)':'var(--wire)'}" stroke-width="2" ${e.type==='比较'?'stroke-dasharray="5 5"':'marker-end="url(#arr)"'}/>`;
 if(e.type!=='衍生')labels+=`<button class="edge" style="left:${cx}px;top:${cy}px" data-cmd="relation:${i}">${esc(short(e.type,8))}</button>`
 });
 $('.lines').innerHTML=html;$('#labels').innerHTML=labels
}
function zoom(k,x=map.clientWidth/2,y=map.clientHeight/2){
 const z=Math.min(2.8,Math.max(.04,camera.z*k)),r=z/camera.z;
 camera={x:x+(camera.x-x)*r,y:y+(camera.y-y)*r,z};transform()
}
map.addEventListener('wheel',e=>{if(!e.target.closest('.stage'))return;e.preventDefault();const b=map.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0013),e.clientX-b.left,e.clientY-b.top)},{passive:false});
map.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.target.closest('.stage')||e.target.closest('.edge')||saving)return;
 const box=e.target.closest('[data-node]'),n=box?get(box.dataset.node):null;
 if(n?.locked)return;
 gesture={x:e.clientX,y:e.clientY,id:e.pointerId,box,n,cx:n?n.x:camera.x,cy:n?n.y:camera.y};
});
map.addEventListener('pointermove',e=>{
 const g=gesture;if(!g||g.id!==e.pointerId)return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(!g.moved&&Math.hypot(dx,dy)<4)return;
 if(!g.moved)map.setPointerCapture(e.pointerId);g.moved=true;
 if(g.n){
 g.n.x=Math.round(g.cx+dx/camera.z);g.n.y=Math.round(g.cy+dy/camera.z);
 g.box.style.left=g.n.x+'px';g.box.style.top=g.n.y+'px';wires()
 }else{camera.x=g.cx+dx;camera.y=g.cy+dy;transform()}
});
function endPointer(){
 const g=gesture;gesture=null;if(!g?.moved)return;ignoreClick=true;setTimeout(()=>ignoreClick=false,100);
 if(g.n)save('调整位置 · '+g.n.name,true).catch(error)
}
window.addEventListener('pointerup',endPointer);window.addEventListener('pointercancel',endPointer);
new ResizeObserver(()=>{if($('.stage')){fit();wires()}}).observe(map);
function addBranch(name,idea,type,root=false){
 if(!name)throw Error('请输入节点名称');
 const parent=get(),n=newNode(name,parent.x+(root?330:0),parent.y+(root?0:210),type);n.idea=idea;
 while(live().some(z=>Math.abs(z.x-n.x)<Math.max(width(n),width(z))+24&&Math.abs(z.y-n.y)<180))n.x+=310;
 doc.nodes.push(n);if(!root)doc.edges.push({a:parent.id,b:n.id,type:'衍生',at:now()});
 folded.clear();focusId=n.id;view='all';page='graph';tab=0;camera=null;closePanel=false;return n
}
function arrangement(){
 const ns=live(),level=new Map(),rows=new Map();
 function depth(id,path=new Set()){
 if(path.has(id))return 0;if(level.has(id))return level.get(id);
 path.add(id);let parents=doc.edges.filter(e=>e.b===id&&e.type==='衍生'&&!get(e.a)?.deleted);
 let v=parents.length?Math.max(...parents.map(e=>depth(e.a,path)))+1:0;
 path.delete(id);level.set(id,v);return v
 }
 ns.forEach(n=>{let l=depth(n.id);if(!rows.has(l))rows.set(l,[]);rows.get(l).push(n)});
 const placed=ns.filter(n=>n.locked);
 rows.forEach((nodes,j)=>nodes.forEach((n,i)=>{if(n.locked)return;n.x=(i-(nodes.length-1)/2)*350;n.y=j*242;
 while(placed.some(a=>Math.abs(a.x-n.x)<345&&Math.abs(a.y-n.y)<218))n.x+=350;placed.push(n)}));camera=null
}
function comparison(ids){
 const list=ids.map(i=>get(i)).filter(Boolean);if(list.length<2)throw Error('至少选择两个节点');
 let body=`<table class="compare"><tr><th>比较项目</th>${list.map(n=>`<th>${esc(n.name)}</th>`).join('')}</tr>`+
 [['目标','idea'],['数据','source'],['预期','expected'],['结果','result'],['结论','summary'],['批注','notes'],['步骤','plans']].map(([l,k])=>'<tr><td>'+l+'</td>'+list.map(n=>`<td>${esc(k==='notes'?n.notes.map(t=>t.text).join(' / '):k==='plans'?n.plans.map(p=>p.name+(p.done?' ✓':'')).join(' / '):n[k]||'—')}</td>`).join('')+'</tr>').join('')+'</table>';
 modal('横向比较',body+field('汇合节点名称','name','对照分析')+area('综合结论','result'),async d=>{
 focusId=list[0].id;const n=addBranch(d.name,'','结论');n.summary=n.result=d.result;doc.edges.pop();for(const a of list)doc.edges.push({a:a.id,b:n.id,type:'汇合',at:now()});
 focusSet.clear();await save('保存比较结论')
 },'保存为汇合节点',true)
}
