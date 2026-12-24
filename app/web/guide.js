
const demoLabel='示例 · 暴雨与湿地缓冲效应';
const outlineExample=`# [root] 研究问题
> 目标：明确主要指标和对照组
## [data] 数据质量
> 来源：填写数据版本
> 文件：数据清单｜示例目录/data.csv
## [model] 两种分析方法
- [a] 基准分析
  - [check] 交叉验证
- [b] 替代分析
> 关联：比较｜a
> 计划：核对同一批样本
> 批注：导师｜保留未匹配样本的去向`;
const instruction=`你是科研八爪鱼的项目记录员。读取我提供的材料，先分清科学问题、数据来源、历次尝试、计划、结果与结论。按真实研究问题拆分多级路线，保留失败、暂停原因、重启条件、共同依赖、反例和多路径汇合。相同数据只建一个节点；文件以路径关联，不把每个文件拆成一个节点。不能虚构数字、文件、完成时间和文献，待办不算结果。
只输出 UTF-8 Markdown。# 为项目起点，## 到 ###### 表示下游层次，或用每级两空格缩进的短横线列表。节点行如 ## [qa] 样本质控。每个节点用唯一、固定的英文数字短编号。属性逐行写为 > 属性：内容，支持类型、目标、来源、预期、方法、结果、结论、记录、状态、停因、重启、计划、批注、文件、字段、文献、关联。多个值各写一行。> 计划：名称｜计划开始日｜截止日，可省略日期。已完成步骤写 > 完成：名称｜计划开始日｜截止日｜实际完成日｜结果。日期用 YYYY-MM-DD。状态取构思中、已计划、进行中、待复核、已完成、暂停、已否定。跨线写在下游节点，例如 > 关联：依赖｜qa 表示从 qa 指向本节点。批注写作 > 批注：导师｜原话。文件写作 > 文件：用途｜本地路径。字段写作 > 字段：名称｜值。文献写作 > 文献：编号或DOI｜题名｜作用。不要在代码围栏外加解释。`;
let guideTab=0,guideDraft='',guidePrompt='',guideName='',guideMode='',guideOrigin='',guidePlan;
function guideText(){
 const name=doc?.name||'填写项目名',node=get()?.name||'填写节点';
 if(guideTab===3)return instruction;
 return `请在${['Codex','ChatGPT Work','DeepSeek Harness'][guideTab]}中整理我提供的项目记录。项目「${name}」，当前方向「${node}」。
若已连接科研八爪鱼的本机 MCP，先调用 project 核对授权项目和最新 revision，查看相似节点及上游关系，再用 node 查目标节点。结合旧尝试判断应续写、衍生还是只添加批注。先列出拟写入的步骤、材料、方法、实际结果、待办和老师原话，等我确认。
确认后用 append 逐条写入，action 取 log / note / plan / complete / branch，传 node_id、最新 revision、text 和每条独立的 request_id；成功后更新 revision。完成计划须使用查到的 plan_id。重试复用请求编号，不重复生成节点。最后重读核对，列出未写入项。缺少 MCP、项目不匹配或需要批量建图时，不要声称已写入，改为交付可导入的 Markdown：
${instruction}`
}
function guidePage(){
 const active=guideTab<3,heads=['Codex','ChatGPT Work','DeepSeek Harness','Markdown / API'];
 const descriptions=['在本机可信工作区中加入项目专属 MCP 配置，重新打开会话并核对工具列表。','支持本机 stdio MCP 时沿用项目配置。云端或没有本机连接时，让 Work 返回 Markdown，粘贴到下方。','在可用的 MCP 设置中选择 stdio，填命令、参数与项目密钥环境变量。无法添加工具时用 Markdown。','直接写标题和缩进列表，或把记录交给应用内的模型转换。仅点击生成时发送文本，导入和预览均在本机完成。'];
 let items='<div class="row sep">'+heads.map((s,i)=>btn('gtab:'+i,s,'paper','',guideTab===i)).join('')+'</div>';
 items+=`<div class="subtle">${esc(descriptions[guideTab])}</div>`;
 if(active)items+=doc?`<div class="between"><b>授权范围 · ${esc(doc.name)}</b>${btn('guideGrant','生成本项目配置','tint','gear')}</div>${hint('只给可信工具授权。请求密钥与提示词分开保存，随时可在「设置」撤销。')}`:hint('先用下方入口创建图谱，再为项目生成配置。');
 items+=`<details id="promptBox"><summary>查看和修改参考提示词</summary>${area('参考提示词','prompt',guidePrompt||guideText(),9)}</details><div class="row sep">${btn('copyPrompt','复制参考提示词','primary')}${btn('example','载入复杂示例','paper')}${btn('simple','最小模板','paper')}</div>`;
 return sect('参考提示词与导入',items,btn('model','配置 API','paper','gear'))+sect('从记录到研究图谱',`<div class="cols">${sel('写入方式','dest',doc?[['new','新项目'],['append','追加到当前节点']]:[['new','新项目']],guideMode||'new')}${field('新项目名（默认首个标题）','name',guideName)}</div>`+area('粘贴研究记录或 Markdown','outline',guideDraft,8)+`<div class="row"><input type="file" id="mdFile" accept=".md,.markdown,.txt" style="max-width:245px">${btn('generate','API 整理为 Markdown','paper','ai')}${btn('preview','预览并核对','primary','map')}</div><div class="hint" id="guideHint">未配置模型也能导入 Markdown。追加时按标题提示相似节点，现有内容不覆盖。${guideOrigin?' 已保留转换前的文本。':''}</div>`+(guideOrigin?btn('undoGen','恢复原始输入','link'):''))
}
function readGuide(){
 if(!$('#promptBox'))return;
 const v=k=>map.querySelector('[name='+k+']').value;
 guidePrompt=v('prompt');guideDraft=v('outline');guideName=v('name').trim();guideMode=v('dest')
}
function parseMD(text){
 let out=[],stack=[],list=[],cur,ids=new Set(),lineNo=0,anonymous=0;
 const warn=t=>{throw Error(`第 ${lineNo} 行 · ${t}`)};
 function add(raw,parent){
 const m=raw.match(/^\[([\w.-]{1,48})\]\s+(.+)/);
 const id=m?m[1]:'@'+(++anonymous),name=(m?m[2]:raw).trim();
 if(!name||ids.has(id))warn('空标题或重复编号 '+id);
 if(out.length>=600)warn('单次最多 600 个节点，请按分支分批导入');
 if((parent?.depth||0)>40)warn('层级超过 40，请拆分');
 ids.add(id);cur={id,name,parent:parent?.id,depth:(parent?.depth||0)+1,props:[],links:[]};out.push(cur)
 }
 for(let raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
 lineNo++;if(!raw.trim()||/^\s*```(?:markdown|md)?\s*$/i.test(raw))continue;
 let m=raw.match(/^\s*(#{1,6})\s+(.+)$/);
 if(m){let lev=m[1].length;if(lev>stack.length+1)warn('标题深度跳级');stack=stack.slice(0,lev-1);add(m[2],stack.at(-1));stack.push(cur);list=[];continue}
 m=raw.replaceAll('\t','  ').match(/^(\s*)(?:[-*+]|\d+\.)\s+(.+)$/);
 if(m){const indent=m[1].length;while(list.length&&list.at(-1).indent>=indent)list.pop();add(m[2],list.at(-1)?.node||stack.at(-1));list.push({indent,node:cur});continue}
 if(!cur)warn('请从 # 标题或短横线列表开始');
 m=raw.trim().match(/^>\s*([^：:]{1,16})[：:]\s*(.+)$/);
 if(!m){cur.props.push(['记录',raw.trim()]);continue}
 const val=m[2].trim(),args=val.split(/[|｜]/).map(x=>x.trim());
 if(m[1]==='关联'){if(!args[0]||!args[1]||args[1]===cur.id)warn('关联应为 关系｜来源编号');cur.links.push({type:args[0],from:args[1]})}
 else cur.props.push([m[1].trim(),val])
 }
 if(!out.length)throw Error('请输入 Markdown 或载入示例');
 for(const z of out)for(const l of z.links)if(!ids.has(l.from))throw Error('找不到被引用的节点 '+l.from);
 return out
}
function buildMD(rows,startX=0,startY=0){
 const by=new Map(),children=new Map(),nodes=[],edges=[];let lane=0;
 const keymap={目标:'idea',预期:'expected',来源:'source',结果:'result',结论:'summary',重启:'restart',停因:'stop',类型:'type',状态:'status'};
 for(const row of rows){
 const n=newNode(row.name,0,0,row.depth===1?'科学问题':'分析');by.set(row.id,n);nodes.push(n);
 n.importKey=row.id;n.work=2;
 if(!children.has(row.parent))children.set(row.parent,[]);children.get(row.parent).push(row);
 for(const [k,v] of row.props){
 const [a,...b]=v.split(/[|｜]/).map(t=>t.trim()),value=b.join('｜');
 if(Object.hasOwn(keymap,k)){let dest=keymap[k];n[dest]=['type','status'].includes(dest)?v:[n[dest],v].filter(Boolean).join('\n')}
 else if(k==='计划'||k==='完成'){
 const state=n.status,[start='',due='',done='',result='']=b;
 for(const dt of [start,due,done])if(dt&&(!/^\d{4}-\d\d-\d\d$/.test(dt)||!Number.isFinite(Date.parse(dt))||new Date(dt).toISOString().slice(0,10)!==dt))throw Error(row.id+' 日期请使用 YYYY-MM-DD');
 if(k==='完成'&&!done)throw Error('请补充实际完成日期');
 if(done&&start&&done<start)throw Error('完成时间早于开始时间');
 const p=addPlan(n,{name:a,start,due});
 if(done){p.done=done;p.result=result;event(n,'完成步骤',a+' · '+result,done)}
 if(state!=='构思中')n.status=state
 }
 else if(k==='批注')n.notes.push({who:value?a:'本人',text:value||a,at:now()});
 else if(k==='文件')n.files.push({id:uid(),label:value?a:'资料',path:value||a});
 else if(k==='文献')n.refs.push({code:value?a:'',title:b[0]||a,role:b[1]||'关键背景',why:b.slice(2).join(' ')});
 else if(k==='字段')n.fields.push({label:a,value});
 else if(k==='方法'||k==='记录')event(n,k,v);
 else n.fields.push({label:k,value:v})
 }
 }
 function place(row,idx){
 const n=by.get(row.id),kids=children.get(row.id)||[];
 kids.forEach((z,i)=>place(z,idx));
 n.color=colors[idx%colors.length];n.x=startX+310*(row.depth-1);n.y=kids.length?Math.round((by.get(kids[0].id).y+by.get(kids.at(-1).id).y)/2):startY+lane++*205;
 }
 (children.get(undefined)||[]).forEach((row,i)=>{
 if(row.depth===1&&(children.get(row.id)||[]).length>1){let kids=children.get(row.id),root=by.get(row.id);kids.forEach((z,j)=>place(z,j+1));root.x=startX;root.y=Math.round((by.get(kids[0].id).y+by.get(kids.at(-1).id).y)/2)}
 else place(row,i)
 });
 for(const z of rows){
 let to=by.get(z.id).id;
 for(const l of [...(z.parent?[{from:z.parent,type:'衍生'}]:[]),...z.links])edges.push({a:by.get(l.from).id,b:to,type:l.type,at:now()})
 }
 return {nodes,edges}
}
async function guideAction(op,k){
 readGuide();const outline=map.querySelector('[name=outline]');
 if(op==='gtab'){guideTab=+k;guidePrompt='';render();return}
 if(op==='copyPrompt'){await navigator.clipboard.writeText(guidePrompt||guideText());msg('已复制，不含密钥');return}
 if(op==='guideGrant')return extra('grant','mcp');
 if(op==='example'||op==='simple'||op==='undoGen'){
 if(guideDraft&&op!=='undoGen'&&!confirm('替换当前输入框？不会修改项目。'))return;
 guideDraft=op==='example'?await (await fetch('/demo.md')).text():op==='simple'?outlineExample:guideOrigin;guideOrigin='';guideName=op==='example'?demoLabel:'';guideMode='new';render();return
 }
 if(op==='generate'){
 if(!guideDraft.trim())throw Error('请先输入记录');
 const cfg=opts.guide||opts.ai;if(!cfg)throw Error('请先点配置 API');
 const input=(guideTab===3?guidePrompt:instruction)+'\n\n原始材料：\n'+guideDraft;
 if(!confirm(`将提示词和输入框内容（${input.length} 字符）发送至 ${new URL(cfg.url).host}，继续？`))return;
 $('#guideHint').textContent='正在整理。导入前仍需核对。';
 try{
 const res=await api('ai',{...cfg,key:modelCache[opts.guide?'guide':'ai']||'',text:input,outline:true});
 if(outline.isConnected){guideOrigin=guideDraft;guideDraft=outline.value=res;$('#guideHint').textContent='请预览后确认。';render()}
 }finally{if($('#guideHint'))$('#guideHint').textContent='可检查并编辑 Markdown 后再预览。'}
 return
 }
 const rows=parseMD(guideDraft),append=guideMode==='append'&&doc;
 const graph=buildMD(rows,append?Math.max(...live().map(n=>n.x))+350:0,append?get().y:0);
 const repeats=append?graph.nodes.filter(a=>live().some(b=>b.name===a.name)):[];
 let dest=append?'追加至 '+get().name:'新建 '+(guideName||rows[0].name);
 let html=hint(dest)+'<div class="subtle">'+rows.length+' 个节点 · '+graph.edges.length+' 条内部联系 · '+graph.nodes.flatMap(n=>n.files).length+' 条文件路径 · '+graph.nodes.flatMap(n=>n.plans).length+' 个计划</div>';
 if(repeats.length)html+='<div class="memo">'+esc('已有同名节点，将另建分支：'+repeats.map(n=>n.name).join('、'))+'</div>';
 html+=rows.map((r,i)=>`<details class="item" style="margin-left:${Math.min(7,r.depth-1)*14}px"><summary>${esc(r.id+' · '+r.name)} <small> ${r.props.length} 条信息 · ${r.links.length} 条跨线</small></summary>${r.props.map(p=>fieldRow(p[0],p[1])).join('')}${r.links.map(l=>hint(l.type+' ← '+l.from)).join('')}</details>`).join('');
 modal('导入核对',html,async()=>{
 if(append){
 const parent=focusId;for(const row of rows.filter(z=>!z.parent))graph.edges.push({a:parent,b:graph.nodes[rows.indexOf(row)].id,type:'衍生',at:now()});
 doc.nodes.push(...graph.nodes);doc.edges.push(...graph.edges);camera=null;page='graph';view='all';folded.clear();await save('Markdown 添加 '+rows.length+' 个节点')
 }else{
 const d=make(guideName||rows[0].name,rows[0].name,'科学问题');Object.assign(d,graph);await create(d)
 }
 guideDraft='';guideOrigin='';guidePrompt='';guideName='';guideMode='';if(rows.length>15)center(get())
 },append?'确认追加':'创建项目',true)
}
app.addEventListener('change',async e=>{if(e.target.id==='mdFile'&&e.target.files[0]){const f=e.target.files[0];if(f.size>1500000)return msg('请拆分为小于 1.5 MB 的文件');map.querySelector('[name=outline]').value=await f.text();readGuide()}});
