/* R22: restore v49 entry points over the retained R18/R21 data and actions. */
'use strict';
main18.splice(0,main18.length,'command','wrap','construction','service','bonus','sales','finance','marketing','tools','permits','hr');
names18.wrap='Wrap-Up';icons21.wrap='☰';
TABS.wrap=[['myweek','My week'],['full','Full wrap-up']];
VD.wrap=dynamic18.wrap;
DYN.wrap=()=>{
 const m=WR.model;if(!m)return TABS.wrap;
 return [['myweek','My week'],...((m.sections.find(s=>/ACTION LISTS/.test(s.name))?.subs)||[]).map(g=>[wGrpKey(g.name),WTITLE(g.name)+"'s To Do"]),...m.sections.filter(s=>!/ACTION LISTS/.test(s.name)).map(s=>[s.key,WTITLE(s.name)]),['full','Full wrap-up']];
};
const restored22={command:[['queue','Queue / Ask Claude'],['timecards','Timecard Exceptions'],['daily','Daily Check-ins'],['dash','Dashboards'],['seats','Seats']],construction:[['reports','Job KPI reports'],['jobs','Job Board'],['thursday','Thursday Reports']],sales:[['crm','CRM queue'],['jobs','Open jobs'],['filing','Filing log']],finance:[['cf','Cash flow'],['ap','A/P'],['plan','2027 Plan']],marketing:[['standout','How We Stand Out']]};
for(const [area,entries] of Object.entries(restored22))for(const [key,label] of entries){
 if(!TABS[area].some(([s])=>s===key))TABS[area].push([key,label]);
 delete redirects18[area]?.[key];
 if(old18[area+'_'+key])V[area+'_'+key]=old18[area+'_'+key];
 if(wire18[area+'_'+key])W[area+'_'+key]=wire18[area+'_'+key];
}
// The R18 wrap blanket redirect discarded My week and all dynamic section routes.
const homeBefore22=home18;
home18=function(area,key){return area==='wrap'?[area,key]:homeBefore22(area,key);};
CCHomes18.resolve=home18;
// Retain v49's detailed cross-business action rows behind the R18 Today rollup.
const todayBefore22=V.command_today;
V.command_today=async()=>await todayBefore22()+(CCProfiles.owner()?fold18('today-detail-reference22','Detailed action rows',await safe18('command_today'),false):'');
for(const area of ['construction','service']){
 const bonusView=V['bonus_'+area];
 V['bonus_'+area]=async()=>await bonusView()+(CCProfiles.owner()?fold18('bonus-summary-reference22','Bonus summary and scoring',(await metricSections18()).bonus+await wrap18(/TEAM SCORE|HOW WE.RE SCORED/),false):'');
}
// These are explicit navigation entries; native R21 calculators retain their shell.
const toolsBefore22=DYN.tools;
DYN.tools=()=>[...toolsBefore22(),['permits','Permit Desk'],['dash','Dashboards']].filter((entry,i,rows)=>rows.findIndex(r=>r[0]===entry[0])===i);
redirects18.tools.permits=['permits','portals'];delete redirects18.tools.dash;
V.tools_dash=old18.command_dash;
// Queue is the original request/reply history, alongside R18 Work conversations.
// Inbox keeps R21's complete pagination; Drafts remains the Email button.
for(const key of ['email','todo']){
 const renderView=V['command_'+key];
 V['command_'+key]=async()=>{
  const html=await renderView(),identity=CCOwner22.mailbox();
  const list=key==='todo'?await mainList().catch(()=>null):null;
  return '<p class="account-source22" role="status">'+esc(key==='email'?'Mailbox: '+identity:'Microsoft To Do: '+identity+' · '+(list?.displayName||'No list returned for this account'))+'</p>'+(key==='email'?'<button class="btn" data-x="drafts22">Drafts</button>':'')+html;
 };
}
X.drafts22=()=>{const fold=view.querySelector('[data-list18="drafts18"]');if(fold){fold.open=true;fold.scrollIntoView({block:'start'});}};
const draftsGraphBefore22=g;
g=async function(path,opt={}){
 const first=await draftsGraphBefore22(path,opt);
 if(CCProfiles.owner()&&(!opt.method||opt.method==='GET')&&/\/mailFolders\/drafts\/messages(?:\?|$)/.test(path)&&first?.['@odata.nextLink'])return CCLayout21.allPages(path,next=>next===path?Promise.resolve(first):draftsGraphBefore22(next,opt));
 return first;
};
const todoListsBefore22=V.command_todo;
V.command_todo=async()=>{
 const html=await todoListsBefore22();if(!CCProfiles.owner())return html;
 const lists=(await L.lists()).value||[];
 return html+fold18('other-todo-lists-reference22','Other To Do lists',lists.map(list=>'<button class="btn" data-x="todoList22" data-id="'+esc(list.id)+'">'+esc(list.displayName)+'</button>').join(''),false);
};
X.todoList22=async d=>{const lists=(await L.lists()).value||[],list=lists.find(l=>l.id===d.id);if(!list)throw Error('This list was not returned by Tom’s Microsoft To Do source.');sheet('<h2>'+esc(list.displayName)+'</h2>'+await todoView(list,lists,null));};
async function salesAlerts22(){
 const meta=(await dbLoad('proposal','meta',5)).docs?.status||{},person=meta.tom||{},rows=(person.alerts||[]).map(CCSalesRestore22.parse);
 return '<section class="sales-alerts22"><h2>Tom: '+rows.length+' need you</h2><p class="s">Last check '+esc(person.last_run||meta.last_run||'timestamp not supplied')+'</p>'+[['new','New invites - bid or pass?'],['do','Needs your call'],['bad','Broke - Claude is on it unless it says otherwise']].map(([kind,label])=>{
  const list=rows.filter(r=>r.kind===kind);return list.length?'<h3>'+label+' ('+list.length+')</h3>'+list.map(r=>'<article class="card"><div class="t">'+esc(r.title)+'</div>'+fact18('When',r.when)+fact18('What happened',r.what)+fact18('Dates',r.dates.join(' · '))+fact18('What you do',r.doit)+'</article>').join(''):'';
 }).join('')+fold18('sales-run-reference22','What the last runs did',fact18('Last check of email and folders',person.refresh_summary)+fact18('Checked at',person.last_run)+fact18('Last BuildOps / filing run',person.builder_summary)+fact18('Run at',person.builder_last_run),false)+'</section>';
}
const salesNeedsBefore22=V.sales_act;
V.sales_act=async()=>CCProfiles.owner()?await salesAlerts22()+await salesNeedsBefore22():salesNeedsBefore22();
const filingBefore22=V.sales_filing;
V.sales_filing=async()=>{
 const html=await filingBefore22();if(!CCProfiles.owner())return html;
 const rows=docsOf(await dbLoad('proposal','filing',15));
 return '<div class="kpis">'+kpi(rows.length,'All filing records')+'</div>'+html;
};
TABS.sales.push(['catalog','Proposal catalog']);
TABS.sales.push(['sources','Bid source dates']);
V.sales_sources=async()=>{
 const value=await L.bids(),all=docsOf(value),who=store.get('sourceEstimator22','Tom'),rows=all.filter(b=>who==='All'||b.estimator===who).sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999'))),sources=[['sharepoint','SP'],['outlook','Outlook'],['todo','To Do']],fmt=d=>d?new Date(String(d).slice(0,10)+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';
 const active=all.filter(b=>b.section==='active'),mismatch=active.filter(b=>new Set(sources.map(([k])=>b.dates?.[k]).filter(Boolean)).size>1);
 return '<h2>Bid source dates</h2><div class="seg">'+['All',...new Set(all.map(b=>b.estimator).filter(Boolean))].map(name=>'<button class="btn" data-x="set" data-k="sourceEstimator22" data-v="'+esc(name)+'">'+esc(name)+'</button>').join('')+'</div><div class="kpis">'+kpi(mismatch.length,'Date mismatches')+kpi(rows.length,'Saved bid records')+'</div>'+rows.map(b=>{
  const values=sources.map(([k])=>b.dates?.[k]).filter(Boolean),conflict=new Set(values).size>1;
  const days=daysUntil(b.due),timing=days==null?'':days<0?Math.abs(days)+(days===-1?' day':' days')+' past':days===0?'due today':days===1?'tomorrow':'in '+days+' days';
  return '<article class="card"><div class="t">'+esc(b.title||bName(b))+'</div>'+fact18('Estimator',b.estimator)+fact18('Section',b.section)+fact18('Due',fmt(b.due))+fact18('Timing',timing)+'<div>'+sources.filter(([k])=>b.dates?.[k]).map(([k,label])=>'<span class="pill">'+label+' '+esc(fmt(b.dates[k]))+'</span>').join(' ')+(conflict?'<b>Dates don’t match</b>':'')+'</div>'+fact18('City',b.city)+fact18('GC',b.gc)+fact18('Notes',b.note)+(b.proposal?.found?fact18('Proposal found',(b.proposal.amount?'$'+Number(b.proposal.amount).toLocaleString():'')+(b.proposal.date?' · '+fmt(b.proposal.date):'')):'')+Object.entries(b.crm||{}).map(([key,value])=>fact18('CRM '+key,value)).join('')+'<div class="acts">'+source1204(b.sp_url,'Folder')+source1204(b.crm?.url,'BuildOps')+source1204(b.proposal?.url,'Proposal')+'</div></article>';
 }).join('');
};
V.sales_catalog=async()=>{
 const value=await dbLoad('proposal','catalog',15),rows=docsOf(value);
 return '<h2>Proposal catalog</h2><p class="s">Saved source records · as of '+esc(value.updatedAt||'timestamp not supplied')+'</p>'+rows.map(r=>'<article class="card"><div class="t">'+esc(r.title||r.name||r.id)+'</div>'+Object.entries(r).filter(([k])=>!/^_|^id$/.test(k)).map(([k,v])=>fact18(k,v)).join('')+'</article>').join('');
};
// The old reader walked every job folder before showing On Hold / Might Bid.
// Find the two parent folders, then read their direct children with full paging.
const liveBidFoldersBefore22=liveBidFolders12;
liveBidFolders12=async function(){
 if(!CCProfiles.owner())return liveBidFoldersBefore22();
 const folders=await data('owner22.bidfolders',async()=>{
  const rows=(await pageItems1204('/me/mailFolders?$top=100&includeHiddenFolders=true&$select=id,displayName,parentFolderId,childFolderCount')).map(f=>({...f,path:f.displayName,depth:0}));
  const expanded=new Set(),parents=()=>rows.filter(f=>/^(?:on hold|might bid)$/i.test(f.displayName));
  for(let i=0;i<rows.length&&parents().length<2;i++){
   const parent=rows[i];if(parent.depth>=3||!parent.childFolderCount||expanded.has(parent.id))continue;
   const children=await pageItems1204('/me/mailFolders/'+encodeURIComponent(parent.id)+'/childFolders?$top=100&includeHiddenFolders=true&$select=id,displayName,parentFolderId,childFolderCount');expanded.add(parent.id);
   rows.push(...children.map(f=>({...f,path:parent.path+'/'+f.displayName,depth:parent.depth+1})));
  }
  for(const parent of parents())if(!expanded.has(parent.id)){
   const children=await pageItems1204('/me/mailFolders/'+encodeURIComponent(parent.id)+'/childFolders?$top=100&includeHiddenFolders=true&$select=id,displayName,parentFolderId,childFolderCount');rows.push(...children.map(f=>({...f,path:parent.path+'/'+f.displayName,depth:parent.depth+1})));
  }
  return rows;
 },5);
 const source=await sData(),onHold=folders.find(f=>/^on hold$/i.test(f.displayName)),might=folders.find(f=>/^might bid$/i.test(f.displayName));
 const parentIds=new Set([onHold?.id,might?.id].filter(Boolean));
 const folderFor=b=>{const names=[b.sp_name,b.title,bName(b)].map(normBidFolder12).filter(Boolean);return folders.find(f=>parentIds.has(f.parentFolderId)&&names.includes(normBidFolder12(f.displayName)));};
 return {folders,bids:source.bids,chatFor:source.chatFor,onHold,might,folderFor,hold:onHold?source.bids.filter(b=>bOpen(b)&&folderFor(b)?.parentFolderId===onHold.id):[],maybe:source.bids.filter(b=>bOpen(b)&&(b.might_bid===true||b.mightBid===true||b.section==='might_bid'||(might&&folderFor(b)?.parentFolderId===might.id)))};
};
// Source details belong to the current view, leaving the compact header one row.
document.getElementById('source-top18')?.remove();
const sourceMoveBefore22=moveSources18;
moveSources18=function(){sourceMoveBefore22();if(sourceTop18.childNodes.length)view.prepend(sourceTop18);};
const navBefore22=paintNav;
paintNav=function(){navBefore22();const admin=document.getElementById('boards-admin18');if(admin)admin.title='Manage board profiles';if(CCProfiles.owner()){const nav=document.getElementById('sub'),selected=nav.querySelector('.on');if(selected)nav.scrollLeft=Math.max(0,selected.offsetLeft-nav.clientWidth/2+selected.offsetWidth/2);}};
paintNav();

async function todoMirror22(){
 return data('owner22.todo',async()=>{
  const mirror=await spJSON(ROOT+'/assistant/todo-snapshot.json','no-store');
  if(!Array.isArray(mirror.lists)||!mirror.lists.some(r=>r.list?.displayName==='Tom Current To Do'))throw Error('Tom’s To Do mirror is unavailable. Last good data is retained; writer: Power Automate Assistant - To Do snapshot (30 min).');
  return mirror;
 },2);
}
async function queueTodo22(request){
 if(!CCOwner22.backup())throw Error('Backup-seat To Do transport required');
 const id='owner22-'+Date.now()+'-'+crypto.randomUUID();
 await rpcOp('write',{path:'assistant/todo-actions/'+id+'.json',content:JSON.stringify(request)});
 toast('Queued for Tom’s To Do. Refresh after the flow applies it.');
 return {id:'queued-'+id,queued:true};
}
async function ownerTodo22(path,opt={}){
 const method=(opt.method||'GET').toUpperCase(),url=new URL(path,'https://graph.microsoft.com'),match=url.pathname.match(/^\/me\/todo\/lists(?:\/([^/]+)(?:\/tasks(?:\/([^/]+))?)?)?$/);
 if(!match)throw Error('This To Do operation is not supported by Tom’s mirror.');
 const mirror=await todoMirror22(),listId=match[1]&&decodeURIComponent(match[1]),taskId=match[2]&&decodeURIComponent(match[2]);
 if(!listId){if(method!=='GET')throw Error('Tom’s lists are maintained by the existing To Do flow.');return {value:mirror.lists.map(r=>r.list)};}
 const row=mirror.lists.find(r=>r.list.id===listId);if(!row)throw Error('This list was not returned by Tom’s To Do mirror.');
 const task=taskId&&row.tasks.find(t=>t.id===taskId);
 if(method==='GET'){
  if(taskId){if(!task)throw Error('Task not found in Tom’s mirror');return task;}
  return {value:(row.tasks||[]).filter(t=>!url.searchParams.get('$filter')?.includes('completed')||t.status!=='completed')};
 }
 const body=typeof opt.body==='string'?JSON.parse(opt.body):opt.body||{};
 if(method==='POST'&&!taskId)return queueTodo22({action:'add',listId,title:body.title,owner:'Tom',due:body.dueDateTime?.dateTime||null});
 if(method==='PATCH'&&task){await queueTodo22({action:body.status==='completed'?'complete':'update',listId,taskId,due:body.dueDateTime?.dateTime||task.dueDateTime?.dateTime||null});return {...task,queued:true};}
 throw Error('This change is not supported by the existing To Do action flow.');
}
const moveWaitingBefore22=X.moveWaiting18;
X.moveWaiting18=async d=>{
 if(!CCOwner22.backup())return moveWaitingBefore22(d);
 const main=await mainList(),waiting=await waiting18(),task=((await L.tasks(main.id)).value||[]).find(t=>t.id===d.id);
 if(!task||!waiting)throw Error('Both Tom Current To Do and Waiting on others must be present in the mirror.');
 const key='owner22.move.'+task.id,pending=store.get(key,null),mirror=await todoMirror22();
 const matches=(mirror.lists.find(r=>r.list.id===waiting.id)?.tasks||[]).filter(t=>t.title===task.title&&(t.dueDateTime?.dateTime||'').slice(0,10)===(task.dueDateTime?.dateTime||'').slice(0,10));
 if(pending&&matches.length===1&&!pending.before.includes(matches[0].id)){
  await queueTodo22({action:'complete',listId:main.id,taskId:task.id,due:task.dueDateTime?.dateTime||null});store.set(key,{...pending,completeQueued:true});return;
 }
 if(pending)return toast(pending.completeQueued?'Completion is queued. Original details remain in the completed task.':'Move queued. Refresh when the new Waiting item appears, then click Move again to complete the retained original.');
 await queueTodo22({action:'add',listId:waiting.id,title:task.title,owner:'Tom',due:task.dueDateTime?.dateTime||null});
 store.set(key,{before:matches.map(t=>t.id),at:new Date().toISOString()});
 toast('Waiting item queued. Refresh and confirm the move after it appears. Original remains open.');
};
const renderBefore22=render;
render=async function(){
 CCOwner22.denied=false;await renderBefore22();
 if(profileLoadFailure22&&CCProfiles.owner()&&!view.querySelector('.profile-error22'))view.insertAdjacentHTML('afterbegin','<article class="card flag"><b>Owner recovery profile is active</b>'+profileDiagnostic22()+'</article>');
 let tag=document.getElementById('backup-seat22');
 if(CCOwner22.backup()){
  if(!tag){tag=document.createElement('small');tag.id='backup-seat22';document.getElementById('top').after(tag);}
  tag.textContent='engineering@ (backup) — viewing Tom’s board';
  if(CCOwner22.denied&&!view.querySelector('.mailbox-grant22'))view.insertAdjacentHTML('afterbegin',CCOwner22.grantCard());
 }else tag?.remove();
};

const feedRoutes22=new Map(),feedRecords22=new Map(),textBefore22=spText;
const profileChangedBefore22=window.CCProfileChanged;
window.CCProfileChanged=()=>{feedRoutes22.clear();feedRecords22.clear();CCOwner22.denied=false;profileChangedBefore22?.();};
spText=async function(path,cache){
 path=CCOwner22.filePath(path);const identity=CCProfiles.epoch,route=cur.tab+'_'+sub(),text=await textBefore22(path,cache);
 CCProfiles.stable(identity);
 if(/\.(?:json|csv|html)$/.test(path)&&!/(?:\/tools\/|\/apptools\/|\/mail-receipts\/)/.test(path)){
  let value=null;try{value=JSON.parse(text);}catch{}
  let fallback=feedRecords22.get(path)?.asOf;
  if(!CCFeeds22.stamp(value)&&!fallback)try{fallback=(await g(spItem(path)+'?$select=lastModifiedDateTime')).lastModifiedDateTime;}catch{}
  CCProfiles.stable(identity);feedRecords22.set(path,CCFeeds22.describe(path,value,fallback));
  if(!feedRoutes22.has(route))feedRoutes22.set(route,new Set());feedRoutes22.get(route).add(path);
 }
 return text;
};
const freshBefore22=showRouteFreshness;
showRouteFreshness=function(key,reads){
 freshBefore22(key,reads);
 const records=[...(feedRoutes22.get(key)||[])].map(p=>feedRecords22.get(p)).filter(Boolean);
 if(!records.length)return;
 const details=document.createElement('details');details.className='feed-health22';
 const stale=records.filter(r=>r.stale),oldest=records.map(r=>r.asOf).filter(Boolean).sort((a,b)=>Date.parse(a)-Date.parse(b))[0];
 details.innerHTML='<summary class="'+(stale.length?'feed-stale22':'')+'">As of '+esc(oldest?dfmt(oldest,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'timestamp unavailable')+(stale.length?' · STALE ('+stale.length+' feeds)':'')+' · Sources and writers</summary>'+records.map(r=>'<p class="'+(r.stale?'feed-stale22':'')+'">'+(r.stale?'<b>STALE</b> · ':'')+esc(r.path.replace(ROOT+'/',''))+' · as of '+esc(r.asOf?dfmt(r.asOf,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'timestamp unavailable')+' · '+esc(r.writer)+(r.hours?' · expected every '+r.hours+' hours':' · updated on change')+'</p>').join('');
 sourceTop18.querySelector('.feed-health22')?.remove();sourceTop18.append(details);moveSources18();
};
window.CCRestore22={restored:restored22,feedRecords:feedRecords22,feedRoutes:feedRoutes22};
