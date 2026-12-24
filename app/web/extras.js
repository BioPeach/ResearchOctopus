
let activeFile,archiveInfo,decisions=[],modelCache={},aiBuffer={},libraryHits=[],davCache=null;
async function assetCall(action,data={}){return api('asset',{action,id:doc.id,fid:activeFile,...data})}
async function showAsset(id){
 activeFile=id;
 archiveInfo=await assetCall('list');
 const {meta:m,rows}=archiveInfo,f=live().flatMap(n=>n.files).find(f=>f.id===id);
 const frozen=!!m.owner;
 const v=rows.map(r=>[r.rev,'r'+r.rev+' · '+r.branch+' · '+short(r.message,28)]);
 let h=`<div class="subtle">${esc(f?.path||m.name)}${hint(m.kind==='text'?'文本版本 · 同一分支自动接续最新提交。输入新分支名，可选择任意已有版本作为起点。':m.kind==='binary'?'二进制资产 · 冻结后停止归档，当前 Windows 用户可解冻。原文件仍可编辑。':'自动识别文本。图表、大文件和静态资源按二进制保存。')}</div>`;
 if(m.kind==='binary')h+=btn('assetLock:'+(frozen?'unlock':'lock'),frozen?'解冻 · '+m.owner:'锁定并冻结归档','paper');
 if(!frozen){
 h+=field('提交说明','message','','text',true);
 if(!m.kind)h+=sel('管理方式','kind',[['auto','自动判断'],['text','文本文件'],['binary','二进制资产']]);
 if(m.kind!=='binary')h+=`<div class="cols">${field('分支名称','branch','main')}${v.length?sel('新分支起点','base',v):''}</div>`;
 h+=field('本次来源（留空使用节点关联的文件）','source')+btn('choose:source','选择另一个文件','paper','folder')
 }
 if(m.kind==='text'&&rows.length){
 h+=`<div class="cols">${sel('比较基准','from',[[0,'空文档'],...v],rows[0].parent)}${sel('目标版本','to',v)}</div>${btn('diff','查看逐行差异','tint')}<div id="diff"></div>`
 }
 h+=`<h3 class="sep">历史提交 · ${rows.length}</h3>`+rows.map(r=>`<div class="block">${pair(title('r'+r.rev+' · '+r.message),`<span class="tag">${esc(r.branch)} ← r${r.parent}</span>`)}${hint(`${fmt(r.at)} · ${r.author} · ${r.bytes.toLocaleString()} 字节 · ${r.blob.slice(0,12)}`)}${btn('take:'+r.rev,'取回副本','paper')}${!frozen?btn('revert:'+r.rev,'恢复为新版本','link'):''}</div>`).join('');
 modal('版本库 · '+(f?.label||m.name),h,frozen?null:async d=>{
 const r=await assetCall('commit',{message:d.message,source:d.source,branch:d.branch,base:d.base,kind:d.kind,latest:rows.length});await showAsset(id);$('#err').textContent='已提交 r'+r
 },'提交新版本',true)
}
function prefsModel(key){
 const m=opts[key]||{};
 return field('API 基础地址（含路径，如 https://服务地址/v1）','url',m.url||'','url',true)+field('模型名称','model',m.model||'','text',true)+field('本次会话密钥（本地免密服务可留空）','key','','password')+hint('兼容 Chat Completions 接口。只在本机保存基础地址和模型名，密钥仅在本次会话内使用。')
}
function aiPage(){
 let j=page==='jev',m=opts[page],d=aiBuffer[page]||{};
 let conf=btn('model','配置 API','paper','gear');
 let b=hint(m?m.model+' · '+m.url:'未配置 API，仍可手动整理并保存。');
 if(j)b+=`<div class="memo"><b>独立开发评审</b>只发送下方填写的开发问题和方案。不读取科研项目、历史对话或本地代码，不自动修改软件。</div>`;
 const options=j?field('要决定的开发问题','subject',d.subject||'','text',true)+area('候选方案、约束和验收标准','text',d.text||'',6):sel('工作目标','kind',['拆解为多步更新','整理本次进展','生成科研周报','提取待办事项','综合研究结论','记录新想法'],d.kind)+area('输入材料（以下内容会发送给所选 API）','text',d.text||'',6)+`<div class="row">${btn('fill:node','插入当前节点','paper')}${btn('fill:week','近 7 天进展','paper')}${btn('fill:all','项目结论','paper')}</div>`;
 b+=`<form id="assist">${options}<div class="row"><button class="primary">${j?'请 JEV 评审':'发送给 API'}</button><span id="wait" class="mini"></span></div>${area(j?'独立评审意见（可编辑）':'整理结果（核对后再写入）','output',d.output||'',7)}`;
 if(j)b+=area('我的决定与理由','choice',d.choice||'',2)+btn('keepReview','保存决策记录','tint','check');
 else b+=sel('写入节点','target',live().map(n=>[n.id,n.name]),focusId)+`<div class="row">${btn('batch','逐项核对并更新图谱','primary')}${btn('apply:log','补记进展','tint')}${btn('apply:plan','转为计划','paper')}${btn('apply:idea','创建分支','paper')}${btn('apply:note','添加批注','paper')}</div>`;
 b+='</form>';
 if(j)b+=`<h3 class="sep">本地决策记录</h3>`+decisions.map((r,i)=>`<div class="item">${pair(title(r.subject),btn('decision:'+i,'查看','link'))}${hint(fmt(r.at)+' · '+r.model)}${esc(r.choice)}</div>`).join('');
 return sect(j?'JEV · 软件开发决策':'AI 科研助手',b,conf)
}
function assistData(){return Object.fromEntries(new FormData($('#assist')))}
async function requestAI(){
 let role=page,j=role==='jev',d=assistData(),m=opts[role];
 if(!m)throw Error('请先配置 API');if(!d.text.trim())throw Error('请先填写材料');
 const roleText=d.kind==='拆解为多步更新'?'把下列描述拆成独立操作，严格返回 JSON 数组，不要 Markdown。每项是 {"kind":"进展或计划或批注或分支或结论中的一种","text":"内容","due":"仅已明确的计划截止日期 YYYY-MM-DD，否则留空","author":"仅原文明确的批注来源"}。已完成的工作写进展，未来待办写计划，明确新方向写分支，原话写批注，没有确认结论时不编造。今天为 '+date():d.kind;
 const text=(j?'开发问题：'+d.subject:roleText)+'\n'+d.text;
 if(!confirm(`将当前输入的 ${text.length} 个字符发送至 ${new URL(m.url).host} 的 ${m.model}，是否继续？`))return;
 const wait=$('#wait');wait.textContent='正在请求…';
 try{
 const result=await api('ai',{...m,key:modelCache[role]||'',text,jev:j});
 aiBuffer[role]={...d,output:result};
 if($('#wait')===wait)$('#assist').elements.output.value=result;
 }finally{wait.textContent=''}
}
async function extra(op,k,j){
 if(op==='batch')return structuredPreview();
 if(op==='asset')return showAsset(k);
 if(op==='assetLock'){await assetCall(k);return showAsset(activeFile)}
 if(op==='take'){
 const p=await assetCall('take',{rev:+k});$('#err').textContent='已取回至 '+p;await api('open',{path:p,reveal:true});return
 }
 if(op==='diff'){
 const f=$('#editForm').elements,src=await assetCall('diff',{base:+f.from.value,rev:+f.to.value});
 $('#diff').innerHTML='<div class="diff">'+src.split('\n').map(s=>`<div class="${s.startsWith('+')?'add':s.startsWith('-')?'minus':''}">${esc(s)}</div>`).join('')+'</div>';return
 }
 if(op==='revert'){
 if(!confirm('将 r'+k+' 的内容作为新提交保存在原分支？磁盘原件不变。'))return;
 await assetCall('commit',{restore:+k,branch:archiveInfo.rows.find(r=>r.rev==k).branch,message:'恢复 r'+k,latest:archiveInfo.rows.length});return showAsset(activeFile)
 }
 if(op==='model'){
 const role=page;
 if($('#assist'))aiBuffer[role]=assistData();
 return modal(role==='jev'?'JEV 独立 API':'科研助手 API',prefsModel(role)+btn('probe','测试连接','tint')+(role!=='ai'&&opts.ai?btn('reuse','使用科研助手的 API','paper'):''),async d=>{
 if(!d.url||!d.model)throw Error('请填写基础地址和模型');
 const url=new URL(d.url);
 if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('请使用不含密钥和参数的 HTTPS 或本机地址');
 opts[role]={url:d.url,model:d.model};modelCache[role]=d.key;
 await api('pref',{settings:opts});render()
 })
 }
 if(op==='reuse'){const f=$('#editForm').elements;f.url.value=opts.ai.url;f.model.value=opts.ai.model;f.key.value=modelCache.ai||'';return}
 if(op==='fill'){
 const f=$('#assist').elements;
 const text=k==='node'?[get().name,get().idea,get().result,...allEvents(get()).map(e=>fmt(e.at)+' '+e.title+' '+e.text)].join('\n'):live().map(n=>k==='all'?n.name+' · '+(n.summary||n.result||''):allEvents(n).filter(e=>e.at>=date(-6)).map(e=>[n.name,fmt(e.at),e.title,e.text].join(' ')).join('\n')).join('\n');
 f.text.value+='\n'+text;return
 }
 if(op==='keepReview'){
 const d=assistData();if(!d.subject.trim()||!(d.output||d.choice).trim())throw Error('请填写开发问题和评审意见或决定');
 decisions=await api('decision',{entry:{...d,model:opts.jev?.model||'手动记录',at:now()}});aiBuffer.jev={};render();msg('决策已保存到本机');return
 }
 if(op==='decision'){const d=decisions[k];return modal(d.subject,fieldRow('备选方案',d.text)+fieldRow('评审意见',d.output)+fieldRow('决定与理由',d.choice))}
 if(op==='apply'){
 const d=assistData(),text=(d.output||d.text).trim();if(!text)throw Error('请填写记录内容');
 focusId=d.target;let n=get();
 if(k==='log')event(n,'进展记录',text);
 if(k==='plan')addPlan(n,{name:short(text,60),desc:text,start:date(),due:''});
 if(k==='note')n.notes.unshift({text,who:'本人',at:now()});
 if(k==='idea')addBranch(short(text,35),text,'想法');
 aiBuffer.ai={};page='graph';view='all';tab=0;camera=null;await save('采纳整理结果');return
 }
 if(op==='backup'||op==='fullbackup'){msg('正在备份，请稍候');let path=await api(op);return modal('备份完成',fieldRow('本地文件',path)+btn('backups','打开备份目录','paper'))}
 if(op==='backups'||op==='manifest')return api('open',{path:meta.home+(op==='backups'?'/Backups':'/Docs/LiteratureKing.json'),reveal:true});
 if(op==='grant')return modal('授权 · '+doc.name,field('授权名称','name',k==='mcp'?(page==='guide'?['Codex','Work','DeepSeek Harness'][guideTab]:'Codex'):'本地插件','text',true)+hint(k==='mcp'?'允许查询本项目并追加计划、批注、分支和研究进展。':'允许读取当前项目图谱、节点信息及关联路径。'),async d=>{
 let key=await api('grant',{id:doc.id,kind:k,name:d.name});
 let text=k==='mcp'?`[mcp_servers.octopus_${doc.id.slice(0,8)}]\ncommand = ${JSON.stringify(meta.exe)}\nargs = ["--mcp"]\nenv = { OCTOPUS_PROJECT_KEY = "${key}" }`:`${meta.exe} --plugin\n${JSON.stringify({method:'project',key,params:{}})}`;
 if(k==='mcp'&&page==='guide'&&guideTab>0)text=JSON.stringify({mcpServers:{['octopus_'+doc.id.slice(0,8)]:{command:meta.exe,args:['--mcp'],env:{OCTOPUS_PROJECT_KEY:key}}}},null,2);
 await info();render();modal('本次授权信息',hint('密钥仅显示一次。请保存在可信任的本地配置中，勿提交到 Git。')+area('本地配置','cfg',text,6)+btn('copycfg','复制','primary'))
 },'确认授权');
 if(op==='copycfg'){await navigator.clipboard.writeText($('#editForm').elements.cfg.value);$('#err').textContent='已复制';return}
 if(op==='revoke'&&confirm('撤销后对应密钥立即失效，继续？')){await api('revoke',{grant:k});await info();render();return}
 if(op==='dav')return modal('项目记录同步',hint('请使用专用 WebDAV 目录。将传输项目记录，包括注释和路径，不包含附件实体或 API 密钥。')+field('目录地址','url','','url',true)+field('用户','user')+field('应用密码','pass','','password')+sel('方向','dir',[['merge','自动合并（推荐）'],['push','上传本地记录'],['pull','检查并拉取远端记录']]),async d=>{
 const req={...d,id:doc.id,rev},r=await api('dav',req);
 if(r.preview){if(!confirm(`远端项目「${r.preview}」有 ${r.nodes} 个节点。先备份再替换本地项目记录？`))return false;await api('dav',{...req,confirm:true,etag:r.etag});await openDoc(doc.id)}
 if(d.dir==='merge'){await info();await openDoc(doc.id,focusId)}
 msg('同步完成')
 },'连接并执行');
 if(op==='king')return api('king');
 if(op==='kingsearch')return modal('文献大王 · 已授权项目',hint('先在文献大王的插件中心安装本软件 Docs 目录中的 LiteratureKing.json，授予项目检索权限。')+btn('manifest','定位插件清单','link')+field('插件密钥','key','','password',true)+field('题名关键词','query','','text',true),async d=>{
 libraryHits=await api('literature',d);modal('检索结果',libraryHits.map((r,i)=>`<div class="block">${esc(r.title)}${hint([r.zh_title,r.year,r.doi].join(' · '))}${btn('hit:'+i,'添加关联','tint')}</div>`).join('')||empty('授权项目内没有匹配记录'))
 },'检索');
 if(op==='ref'||op==='hit'){
 const hit=libraryHits[k],r=op==='hit'?{title:hit.title,code:'文献大王 #'+hit.id+' '+hit.doi}:get().refs[k]||{};
 return modal('文献关系',field('文献标题','title',r.title,'text',true)+field('文献编号 / DOI','code',r.code)+field('作用','role',r.role||'关键背景')+area('关联理由与页码','why',r.why),async d=>{if(op==='ref'&&k!=null)get().refs[k]=d;else get().refs.push(d);await save('文献关联')})
 }
}


function structuredPreview(){
 const form=assistData();
 let rows;
 try{rows=JSON.parse((form.output||form.text).replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,'').trim())}catch{throw Error('请选择「拆解为多步更新」并发送，或将结果整理为 JSON 数组。')}
 if(!Array.isArray(rows)||!rows.length||rows.length>35||rows.some(o=>typeof o?.text!=='string'))throw Error('需提供 1 到 35 条带 text 字段的记录。');
 const targets=live().map(n=>[n.id,n.name]);
 const actions=['进展','计划','批注','分支','结论'];
 let body=hint('选择要保留的内容和目标节点。每次提交都会生成一份新项目版本。没有自动完成或删除操作。');
 rows.forEach((r,i)=>{
 const same=live().filter(n=>r.text.length>2&&(n.name.includes(r.text)||r.text.includes(n.name))).slice(0,3);
 body+=`<div class="block"><label class="row"><input name="ok${i}" type="checkbox" checked>第 ${i+1} 条</label><div class="cols">${sel('写入位置','node'+i,targets,form.target)}${sel('操作','kind'+i,actions,r.kind)}</div>${area('记录内容','text'+i,r.text,2)}<div class="cols">${field('计划截止日（仅计划）','due'+i,/^\d{4}-\d{2}-\d{2}$/.test(r.due||'')?r.due:'','date')}${field('来源（仅批注）','author'+i,r.author||'本人')}</div>${same.length?hint('可能相关的已有分支 · '+same.map(n=>n.name).join('、')):''}</div>`
 });
 modal('更新研究网络 · 逐项核对',body,async d=>{
 const selected=rows.map((r,i)=>i).filter(i=>d['ok'+i]);
 if(!selected.length||selected.some(i=>!d['text'+i]||!get(d['node'+i])))throw Error('请勾选记录并检查内容和节点。');
 for(const i of selected){
 focusId=d['node'+i];let n=get(),k=d['kind'+i],text=d['text'+i];
 if(k==='进展')event(n,'补记进展',text);
 if(k==='计划')addPlan(n,{name:short(text,55),desc:text,start:'',due:d['due'+i]});
 if(k==='批注')n.notes.unshift({text,who:d['author'+i]||'本人',at:now()});
 if(k==='分支')addBranch(short(text,40),text,'想法');
 if(k==='结论'){n.summary=[n.summary,text].filter(Boolean).join('\n');event(n,'补充结论',text)}
 }
 aiBuffer.ai={};view='all';page='graph';tab=0;closePanel=false;camera=null;await save('批量核对写入 '+selected.length+' 条');center(get())
 },'写入勾选项',true)
}
