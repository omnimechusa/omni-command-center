/* R24 team boards: each person's Microsoft data; shared operations are read-only. */
'use strict';
(() => {
 const team=()=>!!CCProfiles.profile&&!CCProfiles.owner(),ready=new Map();
 window.CCEnsurePersonal24=async path=>{
  if(!team()||path===C.paths.boards+'/maint/skips.json'&&CCProfiles.allowedTab('service','todo'))return;
  const root=C.paths.boards+'/'+(CCProfiles.profile.dataRoot||'people/'+CCProfiles.email);
  if(!path.startsWith(root+'/'))throw Error('Only your personal board can be created.');
  const epoch=CCProfiles.epoch,parts=path.slice(root.length+1).split('/');parts.pop();
  let current=root;
  for(const part of ['',...parts]){
   if(part)current+='/'+part;
   const key=CCProfiles.cacheKey+':'+current;
   if(ready.has(key)){await ready.get(key);continue;}
   const target=current;
   const pending=(async()=>{
    try{await g(spItem(target)+'?$select=id,folder');}
    catch(error){
     if(!/404|itemNotFound/.test(error.message))throw error;
     const parent=target.slice(0,target.lastIndexOf('/')),name=target.slice(target.lastIndexOf('/')+1);
     CCProfiles.stable(epoch);
     await gw(spItem(parent)+'/children',{method:'POST',body:{name,folder:{},'@microsoft.graph.conflictBehavior':'fail'}},WRITE_SCOPES,'Creating your personal board').catch(e=>{if(!/409/.test(e.message))throw e;});
     CCProfiles.stable(epoch);await g(spItem(target)+'?$select=id,folder');
    }
   })();ready.set(key,pending);
   try{await pending;}catch(error){ready.delete(key);throw error;}
  }
 };
 const folderLoad=loadFolders;
 loadFolders=async function(){
  if(!team())return folderLoad();if(RQ.folders)return RQ.folders;
  const epoch=CCProfiles.epoch,folders=[],seen=new Set();
  async function walk(url,prefix=''){
   const result=await CCLayout21.allPages(url,g);
   for(const row of result.value||[]){
    if(seen.has(row.id))continue;seen.add(row.id);
    const path=prefix+row.displayName;
    if(!SKIP_FOLDERS.test(path))folders.push({id:row.id,name:row.displayName,path});
    if(row.childFolderCount)await walk('/me/mailFolders/'+encodeURIComponent(row.id)+'/childFolders?$top=100&includeHiddenFolders=true&$select=id,displayName,childFolderCount',path+'/');
   }
  }
  await walk('/me/mailFolders?$top=100&includeHiddenFolders=true&$select=id,displayName,childFolderCount');
  CCProfiles.stable(epoch);RQ.folders=folders.sort((a,b)=>a.path.localeCompare(b.path));return RQ.folders;
 };
 window.CCTeamData24={
  async signature(){
   const saved=await dbLoad('cc','sig',30).catch(()=>({}));
   if(saved.html||saved.signature)return sanitize(saved.html||saved.signature);
   const sent=await g('/me/mailFolders/sentitems/messages?$top=1&$orderby=sentDateTime desc&$select=body').catch(()=>null);
   const block=CCSignature.block(sent?.value?.[0]?.body?.content||'');
   return sanitize(block||'<p>'+esc(CCProfiles.profile.name)+'<br>'+esc(CCProfiles.email)+'</p>');
  }
 };
 const ownerList=mainList;
 mainList=async function(){
  if(!team())return ownerList();
  const lists=(await L.lists()).value||[],settings=await dbLoad('cc','settings',2);
  return CCTeams21.selectTodoList(lists,CCProfiles.profile.todoList,settings.docs?.todoList?.listId);
 };
 const oldPick=OMNI.pickList;
 OMNI.pickList=async(key,id)=>{
  if(!team()||key!=='todoList')return oldPick(key,id);
  const list=((await L.lists()).value||[]).find(l=>l.id===id);if(!list)throw Error('Choose one of your own To Do lists.');
  await dbUpdate('cc','settings','todoList',{listId:id,name:list.displayName});await render();
 };
 const ownTodo=V.command_todo;
 const ownerToday=V.command_today;
 V.command_today=async()=>{
  if(!team())return ownerToday();
  const results=await Promise.allSettled([L.inboxFull(),mainList().then(async list=>list?(await L.tasks(list.id)).value||[]:[]),L.calendar()]);
  const [mail,tasks,calendar]=results.map(r=>r.status==='fulfilled'?r.value:null),now=todayYMD();
  const due=(tasks||[]).filter(t=>CCCommand24.open(t)&&CCCommand24.due(t,now));
  BADGE.command_today=due.length;BADGE.command_todo=due.length;
  const box=(title,body,route)=>'<section class="dashboard-box24"><details open><summary>'+title+'</summary><div class="dashboard-scroll24">'+body+'</div><button class="btn" data-x="go" data-tab="command" data-s="'+route+'">Open '+title+'</button></details></section>';
  return '<div class="dashboard24">'+box('On my plate',due.map(t=>'<article class="card"><div class="t">'+esc(t.title)+'</div><button class="btn" data-x="go" data-tab="command" data-s="todo">Open task</button></article>').join('')||'<p>No tasks due today.</p>','todo')+box('Email',(mail?.value||[]).slice(0,4).map(m=>'<button class="btn" data-x="mail" data-id="'+esc(m.id)+'">'+esc(m.subject)+'</button>').join('')||'<p>No Inbox items.</p>','email')+box('Calendar',(calendar?.value||[]).map(e=>'<a class="btn" target="_blank" rel="noopener" href="'+esc(e.webLink||'https://outlook.office.com/calendar/')+'">'+esc(e.subject)+'</a>').join('')||'<p>No events today.</p>','calendar')+'</div>'+results.filter(r=>r.status==='rejected').map(r=>err(r.reason)).join('');
 };
 V.command_calendar=async()=>{const result=await L.calendar();return '<h2>Calendar today</h2>'+(result.value||[]).map(e=>'<article class="card"><div class="t">'+esc(e.subject)+'</div><div>'+esc(e.start?.dateTime||'')+'</div><a class="btn" target="_blank" rel="noopener" href="'+esc(e.webLink||'https://outlook.office.com/calendar/')+'">Open event</a></article>').join('');};
 V.command_todo=async()=>{
  if(!team())return ownTodo();
  const lists=(await L.lists()).value||[],list=await mainList();
  if(!list)return '<article class="card"><h2>Choose your To Do list</h2><p>Microsoft returned no default list. Open To Do to create one, then refresh.</p><a class="btn" href="https://to-do.office.com/tasks/" target="_blank" rel="noopener">Open Microsoft To Do</a></article>';
  const tasks=((await L.tasks(list.id)).value||[]).filter(CCCommand24.open),now=todayYMD(),urgent=tasks.filter(t=>CCCommand24.due(t,now));
  BADGE.command_todo=urgent.length;
  const one=t=>{const due=t.dueDateTime?.dateTime?.slice(0,10)||'';return `<article class="card todo${due&&due<now?' bad':''}"><button class="check" aria-label="Done" onclick="OMNI.done(this,'${esc(list.id)}','${esc(t.id)}')"></button><div class="grow"><div class="t">${esc(t.title)}</div><div class="acts"><input type="date" data-td="${esc(t.id)}" value="${esc(due)}"><button class="btn" data-x="tdate" data-list="${esc(list.id)}" data-id="${esc(t.id)}">Set date</button><button class="btn" data-x="tpush" data-list="${esc(list.id)}" data-id="${esc(t.id)}" data-n="1">+1 day</button><button class="btn" data-x="tpush" data-list="${esc(list.id)}" data-id="${esc(t.id)}" data-n="7">+1 week</button></div></div></article>`;};
  return '<label>Your list <select id="team-todo-list24">'+lists.map(l=>'<option value="'+esc(l.id)+'"'+(l.id===list.id?' selected':'')+'>'+esc(l.displayName)+'</option>').join('')+'</select></label><div class="card addrow"><input id="newTask" placeholder="Add a task"><input id="newDue" type="date" value="'+noWeekend(now)+'"><button class="btn pri" data-x="tadd" data-list="'+esc(list.id)+'">Add</button></div><details class="r24-list" open><summary>Due today / late ('+urgent.length+')</summary>'+urgent.map(one).join('')+'</details><details class="r24-list" open><summary>Upcoming</summary>'+tasks.filter(t=>!urgent.includes(t)).map(one).join('')+'</details>';
 };
 document.addEventListener('change',e=>{if(e.target.id==='team-todo-list24')OMNI.pickList('todoList',e.target.value).catch(error=>sheet(err(error)));});
 const ownWork=V.command_work,oldDraft=X.rqdraft,oldRefresh=X.refreshChats;
 V.command_work=async()=>team()?'<article class="card"><h2>Chat sources unavailable</h2><p>Your per-person Claude chat exporter is not connected. This board cannot show Tom’s chats.</p><a class="btn" href="https://claude.ai/" target="_blank" rel="noopener">Open your Claude account</a></article>':ownWork();
 X.refreshChats=async()=>team()?sheet(await V.command_work()):oldRefresh();
 X.rqdraft=async(d,b)=>{
  if(!team())return oldDraft(d,b);const card=RQ.cards[d.c];if(!card)return;
  await dbUpdate('cc','draft-requests','email-'+sunkKey(card.imid||card.gid),{kind:'email',subject:card.subject,messageId:card.gid,status:'waiting-for-personal-connection'});
  toast('Saved on your board. A per-person Claude connection is needed to draft this reply.');
 };
 const wrap=L.wrap;L.wrap=()=>team()?data('wrap',()=>spText(C.paths.boards+'/operations/wrapup-team.html'),30):wrap();
 const week=V.construction_week;
 V.construction_week=async()=>{const html=await week();if(!team())return html;const doc=new DOMParser().parseFromString(html,'text/html');doc.querySelectorAll('a[href*="wrapup/wrapup.html"]').forEach(n=>n.remove());return doc.body.innerHTML;};
 const serviceJobs24=V.service_jobs;V.service_jobs=async()=>{const html=await serviceJobs24();if(!team())return html;const doc=new DOMParser().parseFromString(html,'text/html');for(const slot of doc.querySelectorAll('.ccview[data-view="jobboard"][data-tab="service"]'))(slot.closest('details')||slot).remove();return doc.body.innerHTML;};
 const openIdea24=X.parkChat18;X.parkChat18=async d=>team()?sheet(await V.command_work()):openIdea24(d);
 const oldIdea=X.idea18;
 X.idea18=async()=>{if(!team())return oldIdea();const text=prompt('New idea');if(!text?.trim())return;await dbUpdate('cc','parking','idea-'+crypto.randomUUID(),{title:text.split('\n')[0],text,kind:store.get('parkingKind18','business'),lane:'idea',createdAt:new Date().toISOString(),by:CCProfiles.email});render();};
 window.CCTeamConfigure24=()=>{
  if(!team())return;
  TABS.command=[['today','Today'],['email','Email'],['todo','To Do'],['calendar','Calendar']];
  for(const area of ['construction','service']){
   TABS[area]=TABS[area].filter(([k])=>!(area==='construction'?['reports','reports18']:['reports18','reports','maintenance']).includes(k));
   if(area==='service'){const after=TABS.service.findIndex(([key])=>key==='callbacks')+1;TABS.service.splice(after,0,['reports','Job/Visit Reports'],['maintenance','Maintenance Reports']);}
   if(!TABS[area].some(([k])=>k==='review'))TABS[area].push(['review','Review']);
   if(!TABS[area].some(([k])=>k==='leadtime'))TABS[area].push(['leadtime','Lead Times']);
  }
 };
 const routeHome=home18;
 home18=function(tab,key){if(team()&&tab==='command'&&['parking','calendar'].includes(key))return [tab,key];return routeHome(tab,key);};CCHomes18.resolve=home18;
 const oldSeat24=refreshSeat;refreshSeat=async function(){if(!team())return oldSeat24();SEAT={primary:CCProfiles.email};const chip=document.getElementById('seatbadge');if(chip){chip.textContent=CCProfiles.email;chip.onclick=null;}return SEAT;};
 const changed=window.CCProfileChanged;
 window.CCProfileChanged=()=>{ready.clear();changed?.();};
 const renderTeam24=render;render=async function(){await renderTeam24();if(team()){sourceTop18.replaceChildren();view.querySelectorAll('.cc-route-asof,.cc-route-source,.cc-source-status,.account-source22,.feed-schedule21').forEach(n=>n.remove());for(const d of view.querySelectorAll('details.list18'))d.open=store.get('fold24.'+(d.dataset.list18||''),!CCLayout21.secondary(d.dataset.list18||''));}};
 CCTeamConfigure24();paintNav();
})();
