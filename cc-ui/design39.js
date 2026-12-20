(() => {
 'use strict';
 const ui=CCUI, areas=new Set(['command']);
 const all=(parent,selector)=>[...parent.querySelectorAll(selector)];
 const oldActionable=ui.actionable;
 ui.actionable=m=>oldActionable(m)&&!/(?:^|\b)(?:fyi\b|pto\b|paid time off|out of office|proposal (?:has been |was )?sent|(?:change|reset)(?: your)? password|password (?:change|reset)|newsletter|auto(?:matic)? reply|undeliverable|calendar notification)/i.test(m.subject||m.t||'');
 const priorWork=workItems;
 workItems=async function(...args){
  const rows=await priorWork.apply(this,args);
  return rows.filter(r=>{
   const at=Math.max(...[r.up,r.last?.at,r._at].map(v=>Date.parse(v)||0));
   return !r.is_archived&&!r.archived_at&&!r.archived&&!r._deleted&&!/^(?:closed|archived|done|complete)$/i.test(r.s)&&at>=Date.now()-CHAT_MAX_DAYS*86400000;
  });
 };
 ui.suggest39=m=>{
  if(!ui.actionable(m)||m.needsReply===false||m.status==='sent'||/no.?reply|notifications?@/i.test(m.from||''))return '';
  const content=[m.subject,m.preview].join(' ');
  if(!m.needsReply&&!/\?|\b(?:please|can you|could you|would you|let me know|need your|confirm|review|follow up)\b/i.test(content))return '';
  if(/schedule|available|meeting|calendar/i.test(content))return 'What time works best on your end? I?ll check my calendar and get back to you.';
  if(/quote|estimate|proposal|pricing/i.test(content))return 'Thanks for sending this over. When do you need an answer on the pricing?';
  if(/invoice|payment|balance/i.test(content))return 'Thanks for the heads-up. I?ll check with accounting and get back to you.';
  if(/attached|review|drawing|submittal/i.test(content))return 'Thanks for sending this over. I?ll take a look and get back to you with any questions.';
  return 'Thanks for checking in. I?ll look into this and get back to you.';
 };
 const priorTodo=V.command_todo;
 V.command_todo=async function(...args){
  const html=await priorTodo.apply(this,args);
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
  const query='/me/todo/lists/'+encodeURIComponent(id)+"/tasks...$filter=status%20eq%20'completed'&$top=100&$select=id,title,status,completedDateTime";
  const done=await data('completed39.'+id,()=>g(query),5).catch(()=>null);
  if(!section.isConnected||CCProfiles.epoch!==epoch)return;
  const rows=(done?.value||[]).filter(t=>t.status==='completed').sort((a,b)=>String(b.completedDateTime?.dateTime).localeCompare(String(a.completedDateTime?.dateTime)));
  const content=rows.map(t=>ui.ItemCard({title:t.title,description:dateLabel(t.completedDateTime?.dateTime),status:'Done'})).join('');
  section.lastElementChild.innerHTML=content?ui.Grid(content):done?'<p>No completed tasks returned.</p>':'<p>Completed tasks could not be loaded.</p>';
  for(const card of all(section,'.item38'))card.classList.add('frame39');
  words(section);
  if(!done)delete section.dataset.busy39;
 },true);
 const beforeDrawer=drawer18;
 drawer18=function(id,...args){
  const mark='drawer39.'+id;
  const shouldOpen=innerWidth>=1100&&store.get(mark,true);
  const doc=new DOMParser().parseFromString(beforeDrawer.call(this,id,...args),'text/html');
  const panel=doc.querySelector('.drawer-panel18'),button=doc.querySelector('.drawer-edge18');
  if(!panel||!button)return doc.body.innerHTML;
  panel.hidden=!shouldOpen;button.setAttribute('aria-expanded',String(shouldOpen));
  doc.querySelector('.drawer-shell18').classList.toggle('drawer-open18',shouldOpen);
  return doc.body.innerHTML;
 };
 const setPanel=setDrawer33;
 setDrawer33=function(host,open){
  if(host&&innerWidth>=1100)store.set('drawer39.'+host.dataset.drawer18,open);
  return setPanel(host,open);
 };
 function dateLabel(v){
  const d=new Date(v);if(!Number.isFinite(d.getTime()))return '';
  return d.toLocaleDateString('en-US',{weekday:'short'})+' '+(d.getMonth()+1)+'/'+d.getDate();
 }
 function readable(v){
  return v.replace(/\b\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)?/g,dateLabel)
   .replace(/\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/ig,'')
   .replace(/\b(?:ok[:\s]+(?:false|true)|source:|writer:|board notes|agents?\.json)\b/ig,'')
   .replace(/(?:^|\s)(?:[a-z]:\\|\/(?:mnt|Users)\/)\S+|\S+\.json\b/ig,' ')
   .replace(/^\s*(?:[>??]+|- )\s*/gm,'');
 }
 function words(root){
  const tree=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  for(let t;t=tree.nextNode();)if(t.data.trim()&&!t.parentElement.closest('script,style,textarea,select,option,.job39,.cc-email-signature-preview,[contenteditable]'))nodes.push(t);
  for(const t of nodes){
   const original=t.data,raw=t.parentElement.closest('.mailbody')?original:readable(original);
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
  const lines=readable(n.innerText||n.textContent).split(/\n+|(?<=[.!?])\s+(?=[A-Z])/).map(t=>t.trim()).filter(Boolean);
  if(!lines.length)return;
  const formatted=lines.map(l=>esc(l).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/^([^<:]{1,30}:)/,'<strong>$1</strong>'));
  n.innerHTML=formatted.length>1?'<ul>'+formatted.map(l=>'<li>'+l+'</li>').join('')+'</ul>':formatted[0];
 }
 function tiles(main){
  for(const group of all(view,'.stats38,.kpis')){
   if(!group.children.length)continue;
   group.classList.add('stats38');const count=[...group.children].filter(n=>n.lastElementChild?.textContent.trim()!=='List').length;
   group.style.setProperty('--cols39',count===6?3:count>5?4:count);
   for(const child of group.children){
    const number=child.querySelector('.v,strong,b,.num,.val')||child.firstElementChild;
    if(!number)continue;
    if(number.nextElementSibling?.textContent.trim()==='List'){child.hidden=true;continue}
    number.classList.add('value39');
    for(const label of child.children)if(label!==number)label.classList.add('label39');
   }
  }
  const summary=main.querySelector(':scope>.stats38,:scope>details>.stats38');
  if(summary&&main.firstElementChild!==summary)main.prepend(summary);
 }
 function footer(actions){
  const children=[...actions.children];
  if(!children.length||children.some(n=>!n.matches('button,a')))return;
  const rank=n=>/ask claude/i.test(n.textContent)?1:/snooze/i.test(n.textContent)?2:/dismiss/i.test(n.textContent)?3:/open/i.test(n.textContent)?4:0;
  actions.classList.add('footer39');children.sort((a,b)=>rank(a)-rank(b));
  if(rank(children[0])===0)children[0].classList.add('primary39');
  actions.append(...children);
  const icons=['M5 12h14M13 6l6 6-6 6','M4 4h16v12H9l-5 4z','M12 5v7l4 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0','M5 5l14 14M19 5L5 19','M9 4H4v16h16v-5M11 13L20 4M13 4h7v7'];
  for(const b of children.slice().reverse()){
   if(!actions.clientWidth||actions.scrollWidth<=actions.clientWidth+1)break;
   const type=rank(b);if(!type)continue;
   b.title=b.textContent.trim();b.setAttribute('aria-label',b.title);
   b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="'+icons[type]+'"/></svg>';
  }
 }
 function cards(){
  for(const card of all(view,'.item38:not(.kpi,.cc-email-card),.frame39')){
   card.dataset.priority39=card.matches('.blocked,[data-tone="red"],[data-cc-state="problem"]')?2:card.matches('.warn,.hot,.bad,.late,[data-tone="amber"]')?1:0;
   if(card.matches('.todo,.chat-card24,.dashboard-box24'))continue;
   card.classList.add('frame39');
   const buttons=card.querySelector(':scope>.acts,:scope>.actions38');
   if(buttons)footer(buttons);
   const parts=all(card,':scope>p,:scope>.desc,:scope>ul');
   if(parts.length&&parts.reduce((v,n)=>v+n.offsetHeight,0)>220){
    const body=document.createElement('div');body.className='clamp39';parts[0].before(body);body.append(...parts);
    const more=document.createElement('button');more.textContent='See more';more.className='more39';more.setAttribute('aria-expanded','false');
    more.onclick=()=>{const open=body.classList.toggle('expanded39');more.textContent=open?'Show less':'See more';more.setAttribute('aria-expanded',String(open))};body.after(more);
   }
  }
  for(const g of all(view,'.grid38:not(.stats38)')){
   if([...g.children].every(n=>n.dataset.priority39!==undefined))g.append(...[...g.children].sort((a,b)=>b.dataset.priority39-a.dataset.priority39));
  }
 }
 function command(){
  if(sub()==='today'){
   view.querySelector('.needs-summary34')?.remove();
   for(const row of all(view,'.dashboard-row24[data-s="email"]'))if(!ui.actionable({subject:row.querySelector('b')?.textContent||row.textContent}))row.remove();
   for(const img of all(view,'.dashboard24 img'))img.hidden=true;
  }
  for(const n of all(view,'.bubble24:not(:has(input,textarea,button,a))'))chatText(n);
  if(sub()==='admin')view.querySelector('.management-people35')?.setAttribute('hidden','');
  if(sub()==='todo'&&!CCProfiles.owner()){
   for(const section of all(view,'details'))if(/^(?:completed|done)\b/i.test(section.querySelector('summary')?.textContent.trim()||'')){
    for(const item of all(section,':scope>li,:scope>ul>li,:scope>div:not(.grid38)'))item.classList.add('item38');
   }
  }
  for(const chip of all(view,'.cc-email-receipt span:first-child'))chip.classList.add('tag39');
 }
 function decorate(){
  if(cur.tab==='command')command();
  for(const n of all(view,'.dashboard-row24 small,.dashboard-row24 b'))if(!n.children.length)n.textContent=readable(n.textContent).replace(/\b(?:null|undefined)\b|\bok\s*:?\s*(?:true|false)\b/ig,'').trim();
  const main=view.querySelector('.drawer-main18')||view;
  tiles(main);cards();words(view);
  for(const badge of all(view,'.item38.todo'))if(/\bblocked\b/i.test(badge.querySelector('.pill')?.textContent||''))badge.dataset.priority39=2;


  CCLayout35.buildNav();
  const rail=document.getElementById('jump-rail35');if(rail)words(rail);
  for(const img of all(document,'#tabs img.main-icon21')){
   const mark=document.createElement('span');mark.className='glyph39';mark.style.setProperty('--icon39','url("'+img.src+'")');img.replaceWith(mark);
  }
 }
 const renderBefore=render;
 render=async function(...args){
  const key=cur.tab+'/'+sub();
  document.body.toggleAttribute('data-frame39',areas.has(cur.tab));
  const result=await renderBefore.apply(this,args);
  if(key===cur.tab+'/'+sub()&&areas.has(cur.tab))decorate();
  return result;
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
 Object.assign(ui,{readable39:readable,areas39:areas,command39:command,tiles39:tiles,decorate39:decorate});
})();