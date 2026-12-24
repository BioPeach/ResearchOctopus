
const {chromium}=require('playwright');
const fs=require('fs'),cp=require('child_process'),path=require('path'),assert=require('assert');
const root=process.cwd(),run='run'+Date.now(),dir=path.join(root,'Build/test',run);
let mock,b,proc,pg,errors=[];
const start=()=>new Promise((resolve,reject)=>{
 proc=cp.spawn(path.join(root,'Runtime','OctopusCore.exe'),['--test',run,'--headless'],{windowsHide:true});
 proc.stdout.once('data',data=>resolve(String(data).trim()));proc.stderr.on('data',data=>console.log(String(data)));
 proc.on('exit',code=>reject(new Error('backend '+code)));proc.on('error',reject)
});
(async()=>{
try{
 let url=await start();
 b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 pg=await b.newPage({viewport:{width:1430,height:900}});
 pg.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)});
 pg.on('dialog',d=>d.accept());pg.setDefaultTimeout(4000);
 await pg.goto(url);const q=s=>pg.locator(s).first(),c=s=>q('[data-cmd="'+s+'"]').click(),prefix=s=>q('[data-cmd^="'+s+'"]').click(),fill=(n,v)=>q('dialog [name="'+n+'"]').fill(v),submit=async()=>{await q('dialog [type="submit"]').click();await pg.waitForSelector('dialog',{state:'hidden'})};
 const shot=async name=>pg.screenshot({path:'Build/'+name+'.png'});
 const wait=()=>pg.waitForTimeout(140);
 await wait();await shot('welcome');

 await c('page:guide');await c('example');await wait();await shot('guide');
 await c('preview');await q('dialog details').first().waitFor();await shot('check');await submit();await wait();
 const stats=await pg.evaluate(()=>[doc.nodes.length,doc.edges.length,doc.nodes.flatMap(n=>n.plans).length]);
 console.log('DEMO',stats);assert(stats[0]>=30&&stats[1]>45);
 await pg.evaluate(()=>jump(doc.nodes.find(n=>n.importKey==='C1').id));await wait();await shot('research');
 await c('view:conclusions');await wait();await shot('evidence');
 await c('page:guide');await c('gtab:3');await c('model');
 const http=require('http');let calls=[];
 mock=http.createServer((req,res)=>{
 let payload='';req.on('data',ch=>payload+=ch);req.on('end',()=>{
 const input=JSON.parse(payload);calls.push(input);res.writeHead(200,{'Content-Type':'application/json'});
 res.end(JSON.stringify({choices:[{message:{content:calls.length===1?'OK':'# 核对\n## 复算\n> 计划：留一验证'}}]}))
 })});
 await new Promise(resolve=>mock.listen(0,'127.0.0.1',resolve));
 await fill('url','http://127.0.0.1:'+mock.address().port+'/v1');await fill('model','local');
 await c('probe');await pg.waitForFunction(()=>document.querySelector('#err')?.textContent.includes('连接成功'));await submit();
 await q('[name=outline]').fill('独立测试材料');await c('generate');await pg.waitForFunction(()=>document.querySelector('[name=outline]').value.includes('复算'));
 assert.equal(calls.length,2);assert(!JSON.stringify(calls).includes('湿地'));assert(calls[1].messages[1].content.includes('独立测试材料'));
 await q('[name=dest]').selectOption('append');await c('preview');await submit();await wait();assert.equal(await pg.evaluate(()=>doc.nodes.length),stats[0]+2);
 console.log('PASS Markdown import, graph links, in-app local API, append');


 const reader=path.join(dir,'Reader'),ui=path.join(reader,'_runtime'),assets=path.join(ui,'assets243');
 fs.mkdirSync(assets,{recursive:true});fs.writeFileSync(path.join(reader,'我是文献大王.exe'),'');
 const original=`<html><body><section></section><script>
 let current=null,reading=false,side=document.querySelector('section');
 function renderDetails251(){}
 async function api(op,{id}){return {id,title:'Demo reference'}}
 async function listing(id){current=null}
 async function selectPaper(id){current={id};side.innerText='Paper #'+id}
 </script></body></html>`;
 fs.writeFileSync(path.join(ui,'ui.html'),original);
 const site=require('http').createServer((req,res)=>{
 const file=req.url==='/'?'ui.html':req.url.slice(1);
 if(!['ui.html','assets243/roLink.js','assets243/roSession.js'].includes(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':'text/html');res.end(fs.readFileSync(path.join(ui,file)))
 });
 await new Promise(resolve=>site.listen(0,'127.0.0.1',resolve));
 try{
 await c('page:settings');await c('pair');await fill('root',reader);await submit();
 await c('page:graph');await c('tab:2');await c('ref');await fill('title','Demo reference');await fill('code','文献大王 #72');await submit();
 const target=await pg.evaluate(()=>focusId);
 const other=await b.newPage();await other.goto('http://127.0.0.1:'+site.address().port);
 await c('jump:0');await other.locator('[data-ro="72"] button').waitFor({timeout:9000});
 await pg.evaluate(()=>jump(doc.nodes[0].id));assert.notEqual(target,await pg.evaluate(()=>focusId));
 await other.locator('[data-ro] button').first().click();
 await pg.waitForFunction(id=>focusId===id&&tab===2,target,{timeout:7500});
 await other.close();await c('page:settings');await c('pair');await submit();
 assert.equal(fs.readFileSync(path.join(ui,'ui.html'),'utf8'),original);
 console.log('PASS cross-origin reader navigation, return and removal')
 }finally{site.close()}

 await c('page:jev');await q('[name="subject"]').fill('桌面软件方案');await q('[name=choice]').fill('测试决策');await c('keepReview');await q('[data-cmd="decision:0"]').waitFor();await c('new');await fill('name','QA 项目');await fill('root','科学问题');await submit();
 await c('branch');await fill('name','子任务');await submit();await c('plan');await fill('name','步骤 A');await submit();await prefix('start:');await wait();await prefix('finish:');await fill('result','实际完成测试');await submit();assert((await q('.inspector').innerText()).includes('实际完成测试'));
 await c('note');await fill('text','导师新意见');await submit();await c('tab:2');
 let text=path.join(dir,'example.txt');fs.writeFileSync(text,'line one\nline two\n');
 await c('file');await fill('path',text);await submit();await prefix('asset:');await fill('message','第一次');await q('dialog [type=submit]').click();
 await q('[data-cmd="take:1"]').waitFor();
 fs.writeFileSync(text,'line one\nline three\n');
 await fill('message','第二次');await fill('branch','experiment');await q('dialog [type=submit]').click();await q('[data-cmd="take:2"]').waitFor();await c('diff');await wait();assert((await q('#diff').innerText()).includes('+line three'));
 await c('revert:1');await pg.waitForFunction(()=>document.getElementById('err').textContent.includes('未变化'));await c('close');
 await q('#attach').setInputFiles(path.join(root,'app/web/assets/octo.ico'));await wait();
 await pg.locator('[data-cmd^="asset:"]').last().click();await fill('message','图标初版');await q('dialog [type=submit]').click();await c('assetLock:lock');await c('assetLock:unlock');await c('close');
 await c('history');await c('version:1');await c('close');
 for(let v of ['settings','books','assets','cal','prize','papers','ai','jev','home','log','graph']){await c('page:'+v);await wait()}
 await c('page:settings');await c('fullbackup');await q('dialog').waitFor();await c('close');
 await c('new');await c('close');
 await pg.reload();await q('.space .node').waitFor();assert.equal(await pg.locator('.node').count(),2);
 await pg.evaluate(()=>api('exit'));await pg.waitForTimeout(200);url=await start();await pg.goto(url);await q('.space .node').waitFor();assert.equal(await pg.locator('.node').count(),2);
 await q('#top [data-cmd="new"]').waitFor();
 await pg.evaluate(()=>cmd('demo'));await wait();await shot('desktop');await c('tab:2');await c('page:jev');await q('#assist').waitFor();await shot('jev');
 await pg.setViewportSize({width:1100,height:760});await c('page:graph');await wait();await shot('small');
 await c('tab:0');await c('fold');assert.equal(await pg.locator('.node').count(),6);await c('fold');await c('page:ai');
await q('[name=output]').fill(JSON.stringify([{kind:'计划',text:'计划生成测试'},{kind:'分支',text:'分支生成测试'},{kind:'批注',text:'批注生成测试'}]));await c('batch');await submit();await wait();assert.equal(await pg.locator('.node').count(),8);
await c('page:settings');await q('select[name=theme]').selectOption('dark');await q('#prefs button[type=submit],#prefs button:not([type])').click();await wait();
await c('page:graph');await wait();await shot('dark');
assert.deepEqual(errors,[]);
 console.log('PASS UI, plans, notes, branch, diff, lock, backup, JEV, restart',run)
} catch(e){console.log('FAIL',String(e).slice(0,650));if(pg){console.log(await pg.locator('body').innerText().then(s=>s.slice(-500)));await pg.screenshot({path:'Build/error.png'})}process.exitCode=1}
finally{if(mock)mock.close();if(b)await b.close();if(proc)proc.kill()}
})()
