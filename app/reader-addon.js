
// ResearchOctopus integration 1.0. Local paired navigation only.
(()=>{
 let busy=false,session,seq=0;
 const paired=async data=>{
  const res=await fetch('http://127.0.0.1:'+session.octopusPort+'/reader',{method:'POST',referrerPolicy:'no-referrer',headers:{'X-RO-Link':session.key},body:JSON.stringify(data)});
  if(!res.ok)throw Error('联动未连接');return res.json()
 };
 async function refresh(){
  if(busy)return;busy=true;
  try{
   session=await (await fetch('assets243/roSession.js',{cache:'no-store'})).json();
   if(!Number.isInteger(session.octopusPort)||!session.key)return;
   if(!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,textarea,[contenteditable=true]')&&typeof listing==='function'){
    const pendingJump=await paired({op:'poll'});
    if(pendingJump.paper){
     const data=await api('get',{id:pendingJump.paper});
     if(!data||data.trash){alert('关联的文献不存在或已放入回收站');return}
     if(pendingJump.title!==data.title&&pendingJump.title!==data.zh_title&&!confirm('该编号目前对应另一题名。仍然定位吗？'))return;
     await listing(pendingJump.paper);await selectPaper(pendingJump.paper);window.focus()
    }
   }
   if(typeof current==='undefined'||!current?.id||typeof side==='undefined'||!side||reading)return;
   const id=current.id,prior=side.querySelector('[data-ro]');
   if(prior&&prior.dataset.ro===String(id)&&++seq%8)return;
   const links=await paired({op:'links',paper:id});
   if(current?.id!==id||reading||!Array.isArray(links))return;
   prior?.remove();
   const box=document.createElement('div');box.dataset.ro=id;box.style.cssText='margin:10px 0;display:flex;gap:5px;flex-wrap:wrap';
   for(const row of links){
    const b=document.createElement('button');b.type='button';b.textContent='科研八爪鱼 · '+row.project+' / '+row.name+' · '+row.role;
    b.onclick=async()=>{try{await paired({op:'back',paper:id,id:row.id,node:row.node});b.textContent='已定位 · 请切换到科研八爪鱼'}catch{alert('请先打开已配对的科研八爪鱼')}};box.append(b)
   }
   if(!links.length)box.hidden=true;
   side.prepend(box)
  }catch{}finally{busy=false}
 }
 setTimeout(refresh,1200);setInterval(refresh,2400)
})();
