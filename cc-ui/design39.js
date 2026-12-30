(() => {
 'use strict';
 const ui=CCUI, areas=new Set(['tools','permits','hr','ideas','marketing','finance','sales','command','construction','service','bonus']);
 const all=(parent,selector)=>[...parent.querySelectorAll(selector)];
 const oldActionable=ui.actionable;
 ui.actionable=m=>oldActionable(m)&&!/(?:^|\b)(?:fyi\b|pto\b|paid time off|out of office|proposal (?:has been |was )?sent|(?:change|reset)(?: your)? password|password (?:change|reset)|newsletter|auto(?:matic)? reply|undeliverable|calendar notification)/i.test(m.subject||m.t||'');
 const priorTodo=V.command_todo;
 V.command_todo=async function(...args){
  const tasks=new DOMParser().parseFromString(await priorTodo.apply(this,args),'text/html').body;
  for(const title of tasks.querySelectorAll('.grow .t')){
    const match=title.textContent.match(/\b(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{4}|\d{2}))?\b/);
    if(!match)continue;
    const today=todayYMD(),year=match[3]?match[3].padStart(4,'20'):today.slice(0,4);
    const day=[year,match[1].padStart(2,'0'),match[2].padStart(2,'0')].join('-');
    if(day<today&&Number.isFinite(Date.parse(day)))(title.parentElement.querySelector('.todo-actions37 input')||title).insertAdjacentHTML('beforebegin',ui.bubbles([{text:'Event date passed '+ui.shortDate(day),tone:'bad'}]));
  }
  const html=tasks.innerHTML;
  if(!CCProfiles.owner())return html;
  const list=await mainList();if(!list)return html;
  const root=new DOMParser().parseFromString(html,'text/html').body;
  const main=root.querySelector('.drawer-main18')||root;
  main.insertAdjacentHTML('beforeend','<details class="r24-list" data-done39="'+esc(list.id)+'"><summary>Completed</summary><div role="status">Loading completed tasks...</div></details>');
  return root.innerHTML;
 };
 document.addEventListener('toggle',async e=>{
  const section=e.target;
  if(!section.matches?.('[data-done39][open]')||section.dataset.busy39||!CCProfiles.owner())return;
  const id=section.dataset.done39,epoch=CCProfiles.epoch;
  section.dataset.busy39='1';
  const query='/me/todo/lists/'+encodeURIComponent(id)+"/tasks?$filter=status%20eq%20'completed'&$top=100&$select=id,title,status,completedDateTime";
  const done=await data('completed39.'+id,()=>g(query),5).catch(()=>null);
  if(!section.isConnected||CCProfiles.epoch!==epoch)return;
  const rows=(done?.value||[]).filter(t=>t.status==='completed').sort((a,b)=>String(b.completedDateTime?.dateTime).localeCompare(String(a.completedDateTime?.dateTime)));
  const content=rows.map(t=>ui.ItemCard({title:t.title,description:dateLabel(t.completedDateTime?.dateTime),status:'Done'})).join('');
  section.lastElementChild.innerHTML=content?ui.Grid(content):done?'<p>No completed tasks returned.</p>':'<p>Completed tasks could not be loaded.</p>';
  for(const card of all(section,'.item38'))card.classList.add('frame39');
  words(section);
  if(!done)delete section.dataset.busy39;
 },true);
 function dateLabel(v){
  const d=new Date(v);if(!Number.isFinite(d.getTime()))return '';
  return ui.shortDate(v);
 }
 function readable(v){
  return ui.displayDates(v.replace(/\b\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)?/g,dateLabel))
   .replace(/\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/ig,'')
   .replace(/\b(?:ok[:\s]+(?:false|true)|source:|writer:|board notes|agents?\.json)\b/ig,'')
   .replace(/(?:^|\s)(?:[a-z]:\\|\/(?:mnt|Users)\/)\S+|\S+\.json\b/ig,' ')
   .replace(/^\s*(?:[>\u25b8\u25b6]+|- )\s*/gm,'');
 }
 function words(root){
  const tree=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  for(let t;t=tree.nextNode();)if(t.data.trim()&&!t.parentElement.closest('script,style,textarea,select,option,.text48,.bubble24,.job39,.mailbody,.quote,.cc-email-signature-preview,[contenteditable]'))nodes.push(t);
  for(const t of nodes){
   const original=t.data;
   let raw=t.parentElement.closest('.mailbody')?original:readable(original);
   if(cur.tab==='marketing')raw=raw.replace(/^.*META_(?:PAGE_ID|IG_USER_ID|PAGE_TOKEN).*$/gim,"Instagram and Facebook posting isn't connected on the PC.").replace(/Sources:\s*and\s*\(read-only WordPress receipts\)/i,'WordPress receipts (read only)');
   if(cur.tab==='permits')raw=raw.replace(/\bEXPIRED\*+/gi,'Expired').replace(/^error$/i,"Couldn't check").replace(/^needs[_ ]login$/i,'Needs login');
   const re=/(?:#\s*|\b(?:job|project)\s*#?\s*)\d{4,8}(?:-\d+)?\b|\b(?:[A-Z]{1,2}-?)?(?:2[0-9]|9[0-9])\d{3,4}(?:-\d+)?(?=\s+[A-Z])/gi;
   if(!re.test(raw)){if(original!==raw)t.data=raw;continue;}
   const parts=[];let i=0;re.lastIndex=0;
   for(const m of raw.matchAll(re)){
    const span=document.createElement('span');span.className='job39';span.textContent=m[0];
    parts.push(raw.slice(i,m.index),span);i=m.index+m[0].length;
   }
   t.replaceWith(...parts,raw.slice(i));
  }
 }
 function chatText(n){
  if(n.dataset.markdown55)return;n.dataset.markdown55='1';
  if(n.classList.contains('assistant24'))n.replaceChildren(CCChatHistory.renderText(n.textContent));
 }
 function tone43(value,label){
  const t=String(value).trim(),l=String(label).toLowerCase();
  if(!/\d/.test(t))return 'neutral';
  if(/^(?:[-\u2212]\s*\$?|\$\s*[-\u2212]|\(\s*\$)/.test(t))return 'bad';
  if(/overdue|past due|over budget|late\b|problem|failed|shortfall|negative|blocked|at risk|overrun/.test(l))return /[1-9]/.test(t)?'bad':'good';
  if(/attention|review|due soon|due today|due this|needs |owed now|next pay|warning|unresolved|missing/.test(l))return 'watch';
  if(/receivable|a\/r|owed to us|open invoice|in process|in progress|outstanding|pending|unpaid|to deposit|in flight|pipeline|waiting/.test(l))return 'progress';
  if(/\b(paid|received|collected|income|profit|revenue|money in|good|on target|on time|covered|completed|sold|won|bank balance)\b/.test(l))return 'good';
  return 'neutral';
 }
 function tiles(main){
  for(const group of all(view,'.stats38,.kpis')){
   if(!group.children.length)continue;
   group.classList.add('stats38');const count=[...group.children].filter(n=>n.lastElementChild?.textContent.trim()!=='List').length;
   group.style.setProperty('--cols39',cur.tab==='bonus'?2:count===6?3:count>5?4:count);
   for(const child of group.children){
    const number=child.querySelector('.v,strong,b,.num,.val')||child.firstElementChild;
    if(!number)continue;
    if(number.nextElementSibling?.textContent.trim()==='List'){child.hidden=true;continue}
    number.classList.add('value39');
    number.dataset.tone43=tone43(number.textContent,[...child.children].filter(n=>n!==number).map(n=>n.textContent).join(' '));
    if(cur.tab==='bonus')number.style.setProperty('font-size','clamp(17px,4.5vw,28px)','important');
    for(const label of child.children)if(label!==number)label.classList.add('label39');
   }
  }
  const summary=main.querySelector(':scope>.stats38,:scope>details>.stats38');
  const calls=main.querySelector(':scope>[data-call-today55]');
  if(summary&&calls){if(calls.nextElementSibling!==summary)calls.after(summary);}
  else if(summary&&main.firstElementChild!==summary)main.prepend(summary);
 }
 function footer(actions){
  const children=[...actions.children];
  if(!children.length||children.some(n=>!n.matches('button,a')))return;
  const rank=n=>/ask claude/i.test(n.textContent)?1:/dismiss/i.test(n.textContent)?2:/snooze/i.test(n.textContent)?3:/^open (?:source|original)$/i.test(n.textContent.trim())?4:0;
  actions.classList.add('footer39');children.sort((a,b)=>rank(a)-rank(b));
  if(rank(children[0])===0)children[0].classList.add('primary39');
  actions.append(...children);
  const icons=['M5 12h14M13 6l6 6-6 6','M4 4h16v12H9l-5 4z','M12 5v7l4 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0','M5 5l14 14M19 5L5 19','M9 4H4v16h16v-5M11 13L20 4M13 4h7v7'];
  for(const b of children.slice().reverse()){
   if(children.length<=3&&children.reduce((count,node)=>count+node.textContent.length,0)<32)break;
   const type=rank(b);if(!type)continue;
   // Keep the action name when another shared decorator has already drawn its icon.
   b.title=b.getAttribute('aria-label')||b.title||b.textContent.trim()||['','Ask Claude','Hide','Remind me later','Open'][type];b.setAttribute('aria-label',b.title);
   b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="'+icons[type]+'"/></svg>';
  }
 }
 function cards(root=view){
  const entries=all(root,'.item38:not(.kpi,.cc-email-card),.frame39');

  for(const card of entries){
   card.dataset.priority39=card.matches('.blocked,[data-tone="red"],[data-cc-state="problem"]')?2:card.matches('.warn,.hot,.bad,.late,[data-tone="amber"]')?1:0;
   if(card.matches('.todo,.chat-card24,.dashboard-box24'))continue;
   card.classList.add('frame39');
   const buttons=card.querySelector(':scope>.acts,:scope>.actions38');
   if(buttons&&!card.matches('[data-cycle],[data-command-task],.needs-board34 article'))footer(buttons);

  }

 }
 function command(){
  if(sub()==='today'){
   view.querySelector('.needs-summary34')?.remove();
   for(const row of all(view,'.dashboard-row24[data-s="email"]'))if(!ui.actionable({subject:row.querySelector('b')?.textContent||row.textContent}))row.remove();
   for(const img of all(view,'.dashboard24 img'))img.hidden=true;
  }
  if(['work','personal'].includes(sub()))CCChatHistory.mount(view);
  for(const n of all(view,'.bubble24:not(:has(input,textarea,button,a))'))chatText(n);
  if(sub()==='admin')view.querySelector('.management-people35')?.setAttribute('hidden','');
  if(sub()==='todo'&&!CCProfiles.owner()){
   for(const section of all(view,'details'))if(/^(?:completed|done)\b/i.test(section.querySelector('summary')?.textContent.trim()||'')){
    for(const item of all(section,':scope>li,:scope>ul>li,:scope>div:not(.grid38)'))item.classList.add('item38');
   }
  }
  for(const chip of all(view,'.cc-email-receipt span:first-child'))chip.classList.add('tag39');
 }
 ui.forms39=(r,number)=>{
  const files=[...(Array.isArray(r.forms)?r.forms:[]),...(Array.isArray(r.attachments)?r.attachments.filter(f=>/form/i.test(f.kind||f.type||f.name||'')):[])];
  if(r.formUrl)files.push({url:r.formUrl});
  return files.map(f=>{const url=f.url||f.webUrl||f.downloadUrl||f.formUrl;
   return /^https:\/\//i.test(url||'')&&url!==r.url?source1204(url,'Open job form #'+number+(f.name?' - '+f.name:'')):''}).join('');
 };
 function operations(){
  if(sub()==='todo'&&cur.tab==='service'){
   const group=view.querySelector('.service-task-grid37');
   if(group){
    group.classList.add('grid38');
    for(const n of all(group,':scope>.card')){
     n.dataset.tone=n.classList.contains('bad')?'red':'amber';
    }
   }
  }
  if(['reports','maintenance','visits','field'].includes(sub())){
   for(const card of all(view,'.visit-report35,.field-report-current')){
    const links=all(card,':scope>a.btn');
    if(links.length){
     const footer=document.createElement('div');footer.className='acts';footer.append(...links);card.append(footer);
    }
    const facts=all(card,':scope>.visit-fact34');
    if(facts.length){
     const ul=document.createElement('ul');facts[0].before(ul);
     for(const f of facts){
      const label=f.querySelector('b');if(label)label.append(': ');
      const li=document.createElement('li');li.append(...f.childNodes);ul.append(li);f.remove();
     }
    }
   }
  }
  if(sub()==='kpis'){
   view.querySelector(':scope>.muted')?.remove();
   const groups=all(view,':scope>.kpi-group21');
   if(!groups.length)return;
   const controls=document.createElement('label'),filter=document.createElement('select'),grid=document.createElement('div');
   grid.className='grid39';filter.id='department39';controls.textContent='Department ';controls.append(filter);filter.add(new Option('All departments',''));
   groups[0].before(controls,grid);
   const jobs=[],summaries=[];
   for(const group of groups){
    const label=group.querySelector('summary,h2')?.textContent.trim()||'Other';
    filter.add(new Option(label,label));
    for(const card of all(group,'.grid38>.card')){
     const title=card.querySelector('h3')?.textContent||'';
     const problem=card.hasAttribute('data-over-budget')||card.matches('.warn,.bad,[data-tone=amber],[data-tone=red]')||/problem|behind|over budget|at risk|negative|losing/i.test(card.textContent);
     if(problem)card.dataset.tone='amber';
     jobs.push({card,label,no:Number(title.match(/\d{4,}/)?.[0]||Infinity),problem});
    }
    const details=group.querySelector(':scope>details');
    if(details){const title=details.querySelector('summary');if(title)title.textContent=label+' totals';details.open=false;summaries.push(details)}
   }
   if(!jobs.length){controls.remove();grid.remove();return}
   jobs.sort((a,b)=>Number(b.problem)-Number(a.problem)||a.no-b.no);
   const closed=document.createElement('details'),summary=document.createElement('summary'),archive=document.createElement('div');
   archive.className='grid39';closed.open=false;closed.append(summary,archive);
   for(const job of jobs){
    job.closed=/^(complete|completed|closed|void|cancelled|work complete)$/i.test(job.card.dataset.jobStatus||job.card.querySelector('h3 .bubble38,.pill,.fact44')?.textContent.trim()||'');
    (job.closed?archive:grid).append(job.card);
   }
   grid.after(closed,...summaries);groups.forEach(n=>n.remove());
   const select=()=>{
    for(const {card,label} of jobs)card.hidden=!!filter.value&&label!==filter.value;
    const n=jobs.filter(j=>j.closed&&!j.card.hidden).length;
    closed.hidden=!n;summary.textContent='Closed jobs ('+n+')';
   };
   select();filter.onchange=()=>{select();CCLayout35.buildNav()};
  }
  if(sub()==='week'||sub()==='dispatch'){
   for(const table of all(view,'table.dispatch-matrix21')){
    const labels=all(table,'thead th').map(n=>n.textContent);
    for(const row of all(table,'tbody tr'))[...row.cells].slice(1).forEach((c,i)=>{c.dataset.day39=labels[i+1];if(!c.textContent.trim())c.classList.add('empty39')});
   }

  }
  if(sub()==='checkins')for(const n of all(view,'.item38'))if(/issue|concern/i.test(n.querySelector('.pill')?.textContent||'')&&!/no issue/i.test(n.textContent))n.dataset.tone='amber';
  if(sub()==='materials'&&cur.tab==='service'){
   const incoming=view.querySelector('[data-service-section31="incoming"]'),order=view.querySelector('[data-service-section31="order"]');
   if(order&&incoming)order.before(incoming);
  }
  if(sub()==='review'||cur.tab==='bonus'){
   const host=view.querySelector('[data-ccview]');
   let attempts=0,watch;
   const tighten=()=>{
    if(!host?.isConnected)return;
    const r=host.shadowRoot,t=r?.querySelector('.pts-table');
    if(r)for(const n of all(r,'.dir-meta,.ccv-note,.asof,.stamp'))if(/^refreshed/i.test(n.textContent.trim()))n.style.setProperty('display','none','important');
    if(!t&&++attempts<40){setTimeout(tighten,125);return;}
    if(r&&!watch){watch=new MutationObserver(tighten);watch.observe(r,{subtree:true,childList:true})}
    if(!t||t.dataset.tighter39)return;
    t.dataset.tighter39='1';
    for(const n of all(r,'.ccv-note,.stamp,.asof,.dir-meta,small,p'))if(/^refreshed|^refresh(?:ed)?\s*[:]/i.test(n.textContent.trim())&&!n.closest('.rv-check,.card'))n.hidden=true;
    const header=t.querySelector('thead tr');if(!header||header.cells.length!==5)return;
    const h=document.createElement('th');h.textContent='Change';header.append(h);
    for(const row of t.tBodies[0].rows){
     if(row.cells.length!==5)continue;
     const [a,b]=[2,3].map(i=>row.cells[i].textContent.trim());
     const change=row.insertCell();if(a.endsWith('%')&&b.endsWith('%')&&[a,b].every(x=>Number.isFinite(parseFloat(x)))){
      const diff=parseFloat(b)-parseFloat(a);change.textContent=(diff>0?'+':'')+Number(diff.toFixed(2))+' pts';
     }
    }
   };tighten();
  }
 }
 function namedLayouts57(){
  for(const grid of view.querySelectorAll('.workers-grid57,.marketing-ideas57 .card-grid31,.cash-grid57')){
   const columns=grid.matches('.workers-grid57')?(innerWidth<=760?1:4):grid.matches('.cash-grid57')?null:(innerWidth<=760?1:3);
   if(columns){const value='repeat('+columns+', minmax(0, 1fr))';if(grid.style.getPropertyValue('grid-template-columns').replace(/\s|px/g,'')!==value.replace(/\s/g,''))grid.style.setProperty('grid-template-columns',value,'important');}
   for(const card of grid.children)if(card.style.getPropertyValue('grid-column')!=='auto')card.style.setProperty('grid-column','auto','important');
  }
 }
 new MutationObserver(records=>{if(records.some(r=>r.target.matches?.('.workers-grid57,.marketing-ideas57 .card-grid31,.workers-grid57>*,.marketing-ideas57 .card-grid31>*')))namedLayouts57();}).observe(view,{subtree:true,attributes:true,attributeFilter:['style']});
 function columns44(){
  const width=Math.min(1440,document.documentElement.clientWidth-142-Math.max(sides[0][2],shown.left||0)-Math.max(sides[1][2],shown.right||0)-36)-32;
  for(const grid of all(document,'.grid38,.grid39,.manager-grid,.results-scroll31')){
   if(grid.closest('#jump-rail35,.drawer-panel18,.chat-side26')){
    grid.style.setProperty('--columns44','1');
    continue;
   }
   if(!view.contains(grid)||innerWidth<1100)continue;
   const floor=grid.classList.contains('manager-grid')?310:340;
   const count=grid.matches('.commissions44>.grid38')?4:grid.matches('.manager-grid')?3:Math.max(1,Math.floor((width+16)/(floor+16)));
   grid.style.setProperty('--columns44',String(count));
  }
 }
 const desktop=matchMedia('(min-width:1100px)');
 const defaults=getComputedStyle(document.documentElement);
 const sides=[['left',160,parseInt(defaults.getPropertyValue('--panel-left')),560],['right',240,parseInt(defaults.getPropertyValue('--panel-right')),640]];
 const prefs={},handles={},shown={};
 let active=null,frame=0;
 const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
 // R70: sizing cards changes their own classes. Drop those records, or the page would measure itself again on every frame, forever.
 let sizeWatch=null;const sizeAll=()=>{columns44();ui.balanceCards(view);namedLayouts57();ui.sizeCards(view);sizeWatch?.takeRecords();};
 function sizePanels(){
  frame=0;
  const body=document.body,style=body.style;
  if(!desktop.matches){
   for(const [side] of sides){handles[side].remove();style.removeProperty('--panel-'+side);}
   return;
  }
  const left=body.hasAttribute('data-secondary-open35')&&!!document.querySelector('#jump-rail35:not(:empty)');
  const right=!!view.querySelector('.drawer-open18>.drawer-panel18:not([hidden])');
  const room=document.documentElement.clientWidth-142-480-(right?36:0);
  let l=left?prefs.left:document.querySelector('#jump-rail35:empty')?sides[0][2]:27;
  let r=right?prefs.right:0;
  if(l+r>room){
   if(!left&&l!==27)l=Math.min(l,Math.max(0,room-r));
   const extra=Math.max(0,room-(left?160:l)-(right?240:0));
   const share=(l-160)/Math.max(1,l-160+r-240);
   if(left)l=active==='right'?Math.max(160,room-r):active==='left'?Math.min(l,room-240):160+Math.round(extra*share);
   r=Math.min(prefs.right,room-l);
  }
  for(const [side,min,def,max] of sides){
   const handle=handles[side],visible=side==='left'?left:right;
   shown[side]=side==='left'?l:r;
   style.setProperty('--panel-'+side,(side==='left'?shown[side]:shown[side]||prefs[side])+'px');
   if(!visible){handle.remove();continue;}
   if(!handle.isConnected)body.append(handle);
   handle.setAttribute('aria-valuenow',shown[side]);
   handle.setAttribute('aria-valuemax',Math.min(max,room-(side==='left'?(right?240:0):(left?160:l))));
  }
  sizeAll();
 }
 function scheduleSize(){if(!frame)frame=requestAnimationFrame(sizePanels);}
 for(const [side,min,def,max] of sides){
  const key='panelWidth.'+side,dir=side==='left'?1:-1;
  prefs[side]=clamp(Number(store.get(key,def))||def,min,max);
  const h=handles[side]=document.createElement('div');
  h.className='panelResize '+side;h.tabIndex=0;
  h.setAttribute('role','separator');h.setAttribute('aria-orientation','vertical');
  h.setAttribute('aria-label','Resize '+side+' panel');h.setAttribute('aria-valuemin',min);
  const set=n=>{prefs[side]=clamp(n,min,max);sizePanels();};
  const save=()=>store.set(key,prefs[side]);
  h.ondblclick=()=>{set(def);save();};
  h.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();set(shown[side]+dir*(e.key==='ArrowRight'?10:-10));save();
  };
  h.onpointerdown=e=>{
   if(e.button!==0||active)return;
   const start=e.clientX,value=shown[side];
   active=side;h.setPointerCapture(e.pointerId);document.body.classList.add('panelSizing');
   h.onpointermove=m=>{if(m.pointerId===e.pointerId)set(value+dir*(m.clientX-start));};
   h.onlostpointercapture=()=>{active=null;h.onpointermove=null;document.body.classList.remove('panelSizing');save();sizePanels();};
  };
 }
 window.addEventListener('resize',scheduleSize);
 new MutationObserver(scheduleSize).observe(document.body,{attributes:true,attributeFilter:['data-secondary-open35']});
 const rail=document.getElementById('jump-rail35');
 if(rail)new MutationObserver(scheduleSize).observe(rail,{childList:true});
 // Sales batches are already decorated off document. Do not remeasure the entire page per batch.
 sizeWatch=new MutationObserver(records=>{if(records.every(r=>r.type==='childList'&&[...r.addedNodes,...r.removedNodes].every(n=>n.nodeType!==1||n.matches('[data-sales-card68],template[data-sales-list68]'))))return;scheduleSize();});sizeWatch.observe(view,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class']});
 document.addEventListener('pointerover',e=>{
  if(!desktop.matches)return;
  const n=e.target.closest('#jump-rail35 .jump-target35 span,.drawer-panel18 :is(span,b,strong,button,summary,a,.t)');
  if(n&&!n.title&&n.scrollWidth>n.clientWidth)n.title=n.textContent.trim();
 });
 scheduleSize();

 function decorate(){
  if(cur.tab==='tools'){
    const buttons=[...document.querySelectorAll('#sub button[data-s]')],columns=innerWidth<680?2:Math.max(1,Math.min(Math.ceil(buttons.length/3),Math.floor((innerWidth-(innerWidth<900?24:260))/118))),rows=Math.ceil(buttons.length/columns);
    document.body.style.setProperty('--tool-columns56',columns);
    document.body.style.setProperty('--tool-sub-height56',(rows*44+Math.max(0,rows-1)*6+12)+'px');
  }else{
    document.body.style.removeProperty('--tool-columns56');document.body.style.removeProperty('--tool-sub-height56');
  }

  requestAnimationFrame(sizeAll);
  if(cur.tab==='command')command();
  if(['construction','service','bonus'].includes(cur.tab))operations();
  for(const n of all(view,'.dashboard-row24 small,.dashboard-row24 b'))if(!n.children.length)n.textContent=readable(n.textContent).replace(/\b(?:null|undefined)\b|\bok\s*:?\s*(?:true|false)\b/ig,'').trim();
  const main=view.querySelector('.drawer-main18')||view;
  tiles(main);if(cur.tab==='sales'){const nav=main.querySelector(':scope>.sales-pages31');
if(nav)main.prepend(nav);
for(const c of all(main,'article.card,.cc-email-card,.card:has([data-x="bid"])'))c.classList.add('frame39');
for(const n of all(main,'.seg:not(.sales-pages31)'))n.classList.add('filter39');}if(cur.tab==='finance'){for(const card of all(main,'article.card,.cc-email-card,.card[data-tone35]')){
 card.classList.add('frame39');
 if(card.dataset.tone35==='red')card.dataset.ccState='problem';
}
for(const group of all(main,'.stats38')){
 const count=group.children.length;
 if(count>2)group.style.setProperty('--cols39',count%3===0?3:2);
 for(const n of all(group,'.value39'))if(n.textContent.length>7){
 n.style.setProperty('font-size',n.textContent.length>11?'clamp(15px,4vw,19px)':'clamp(17px,4.4vw,22px)','important');
 if(n.textContent.trim()==='Unavailable')n.textContent='Pending';
}
}
for(const table of all(main,'table:not(.aging-mini)')){
 if(table.closest('.commissions44'))continue;
 const heads=all(table,'thead th').map(t=>t.textContent.trim());
 if(!heads.length||!table.tBodies.length)continue;
 table.classList.add('finance39');
 for(const row of table.tBodies[0].rows)[...row.cells].forEach((cell,i)=>cell.dataset.col39=heads[i]||'');
}}if(cur.tab==='marketing'){const section=sub();
for(const n of all(main,'.card p,.card .s'))if(!n.childElementCount&&/^Meta returned HTTP/.test(n.textContent.trim()))n.textContent='Meta did not accept the scheduled post. Check the selected account and post in Business Suite before scheduling again.';
for(const n of all(view,'.board-notes35,.card img[alt*="logo" i],.card img[src*="logo" i],.card .brand-logo'))n.remove();
if(section==='site'){
 const seen=new Set();
 for(const c of all(main,'.card')){
  const key=c.querySelector(':scope>h3,:scope>.row>.t')?.textContent.trim().toLowerCase();
  if(!key)continue;
  if(seen.has(key)&&c.closest('details')?.querySelector('summary')?.textContent.includes('Full site report')){c.remove();continue}
  seen.add(key);
  for(const p of all(c,'p,.s')){
   if(p.childElementCount)continue;
   const parts=p.textContent.replace(/\(PC crawl [^)]+\)/gi,'').replace(/\(PC\)/g,'').split(/;\s+/);
   if(parts.length>1){const list=document.createElement('ul');for(const text of parts){const li=document.createElement('li');li.textContent=text.replace(/^\/ /,'Home ');list.append(li)}p.replaceWith(list)}
   else p.textContent=parts[0];
  }
 }
 for(const h of all(main,'h2'))if(h.textContent.trim()==='Scorecard'&&!h.nextElementSibling?.querySelector('.card'))h.remove();
}
for(const n of all(main,'.card-grid31'))n.classList.add('grid38');
for(const c of all(main,'.card,.cc-email-card'))c.classList.add('frame39');
if(!main.querySelector(':scope>.stats38')){
 const cards=all(main,'.card:not(.systems-resolved37 *)');
 const count=cards.filter(n=>n.matches('.bad,.flag,.warn,[data-tone35="red"],[data-tone35="amber"]')).length;
 if(cards.length){main.insertAdjacentHTML('afterbegin',ui.Stats(ui.StatTile(cards.length,'Total')+ui.StatTile(count,'Needs attention')));tiles(main)}
}}if(['permits','hr','ideas'].includes(cur.tab)){for(const n of all(view,'.board-notes35'))n.remove();
for(const c of all(view,'article.card,.item38:not(.kpi)'))c.classList.add('frame39');
if(cur.tab==='ideas'){
 const tree=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
 for(let n;n=tree.nextNode();)if(!n.parentElement.closest('script,style,textarea,input'))n.data=n.data.replace(/\b(?:input|writer|source|id):\s*[^\n]*/gi,'').replace(/\bC\d{4,}\b\s*[-:]?/g,'').replace(/\b(?:null|undefined|true|false)\b|\b[\w-]+\.json\b/gi,'').replace(/Open source/gi,'Open original').replace(/\bPARKED:\s*/g,'');
}
if(cur.tab==='hr'){
 for(const table of all(main,'table')){
  const heads=all(table,'thead th').map(n=>n.textContent.trim());
  if(!heads.length)continue;
  table.classList.add('hr39');
  for(const row of table.tBodies[0]?.rows||[])[...row.cells].forEach((c,i)=>c.dataset.hr39=heads[i]||'');
 }
}
if(!main.querySelector(':scope>.stats38')){
 const sections=all(main,'.ideas-columns34>section');
 if(sections.length){main.insertAdjacentHTML('afterbegin',ui.Stats(sections.map((n,i)=>ui.StatTile(all(n,'.card:not(.card .card)').filter(x=>!x.closest('details:not(.r24-list)')).length,['Ideas','Parked','Suggested'][i])).join('')));tiles(main)}
 else {const top=main.querySelector('.stats38');if(top)main.prepend(top)}
}}cards();words(view);
  if(cur.tab==='marketing')for(const img of all(view,'article img,.card img')){
    if(/logo33|brand\/logo|omni[-_ ]?logo/i.test(img.getAttribute('src')||''))img.remove();
  }
  if(cur.tab==='finance'&&sub()==='ar'){
   const notes={'Open invoices in aging detail':'All unpaid invoices before applying credits, across billing periods.','Unapplied payments and credits':'Payments and credits not yet matched to invoices reduce what customers owe.','Net A/R (books)':'The book balance includes credits and other ledger adjustments.','Retainage':'Payment held until contract conditions are met. Shown separately.'};
   for(const tile of all(view,'.stats38>*')){
    const label=tile.querySelector('.l,small')?.textContent.trim();
    if(notes[label]&&!tile.querySelector('[data-ar-note]'))tile.insertAdjacentHTML('beforeend','<small data-ar-note>'+notes[label]+'</small>');
   }
  }
  const tablePage=['finance','hr','permits'].includes(cur.tab)||cur.tab==='bonus'||['construction','service'].includes(cur.tab)&&['callbacks','timecards','warranty'].includes(sub());
  if(tablePage)for(const table of all(view,'table:not(.materials39)')){
    if(table.closest('[data-ccview]')||table.classList.contains('aging-mini'))continue;
    const head=table.tHead?.rows[0]||table.rows[0];
    if(!head)continue;
    const labels=all(head,'th').map(n=>n.textContent.trim());
    table.classList.add('phone39');
    if(labels.length&&!head.querySelector('button,a,select,input,[data-x],[onclick]'))head.classList.add('phoneHead39');
    for(const row of table.rows)if(row!==head||!labels.length)[...row.cells].forEach((cell,i)=>{
      const title=cell.dataset.label||cell.dataset.col39||cell.dataset.hr39||labels[i];
      if(title&&cell.colSpan===1)cell.dataset.phone39=title;
    });
  }
  for(const badge of all(view,'.item38.todo'))if(/\bblocked\b/i.test(badge.querySelector('.pill')?.textContent||''))badge.dataset.priority39=2;


  if(cur.tab!=='tools')ui.frameCards(view,['field','visits','reports','maintenance'].includes(sub())?'report':cur.tab==='command'&&sub()==='today'?'needs':'standard');
  namedLayouts57();
  CCLayout35.buildNav();
  const rail=document.getElementById('jump-rail35');if(rail)words(rail);
  for(const img of all(document,'#tabs img.main-icon21')){
   const mark=document.createElement('span');mark.className='glyph39';mark.style.setProperty('--icon39','url("'+img.src+'")');img.replaceWith(mark);
  }
 }
 window.addEventListener('resize',()=>{if(cur.tab==='tools')decorate();});
 window.CCRouteCache33?.invalidate();
 const renderBefore=render;
 render=async function(...args){
  const key=cur.tab+'/'+sub();ui.suspendFrames(view,true);
  // R70-2: a page already on screen stays on screen while it checks for news.
  if(key.replace('/','_')!==lastKey||!view.children.length||view.querySelector('.loading'))view.setAttribute('data-layout-pending55','');
  try{
   const ready=window.CCShellReady55?await window.CCShellReady55:true;if(!ready)return;
   const result=await renderBefore.apply(this,args);
   if(key===cur.tab+'/'+sub()){if(areas.has(cur.tab))decorate();else CCLayout35.buildNav();}
   return result;
  }finally{ui.suspendFrames(view,false);view.removeAttribute('data-layout-pending55');}
 };

 let busy=false;
 async function checkMail(){
  if(busy||document.hidden||cur.tab!=='command'||sub()!=='email'||Date.now()-(mem.firstInbox35?.t||0)<9*60000)return;
  busy=true;
  try{
   const prior=mem.firstInbox35?.v;const latest=await L.inboxFull();
   if(cur.tab!=='command'||sub()!=='email'||latest.value.map(x=>x.id).join()===prior?.value?.map(x=>x.id).join())return;
   if(view.querySelector('textarea:focus,input:focus')||Object.keys(RQ.edit||{}).length){
    if(!view.querySelector('.refresh39')){const b=document.createElement('button');b.className='btn refresh39';b.textContent='Inbox updated. Show new mail';b.onclick=()=>render();view.prepend(b)}
   }else await render();
  }finally{busy=false}
 }
 const refresh=()=>checkMail().catch(()=>{});
 setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);
 ui.salesPolish68=root=>{for(const card of all(root,'article.card,.cc-email-card,.card:has([data-x="bid"])'))card.classList.add('frame39');cards(root);words(root);};
 Object.assign(ui,{readable39:readable,areas39:areas,command39:command,tiles39:tiles,decorate39:decorate});
})();
