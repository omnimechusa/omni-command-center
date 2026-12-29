/* R24: Tom's actionable board. Original team renderers and guards stay in place. */
'use strict';
(() => {
 const core=CCCommand24,owner=()=>CCProfiles.owner(),baseTabs=structuredClone(TABS),baseMain=[...main18];
 const original={...V},oldHome=home18,oldRender=render;
 const routes={
  command:[['today','Today'],['email','Email'],['work','Work'],['personal','Personal'],['todo','To Do'],['admin','Mgmt To Do'],['incidents','Incidents'],['status','Status']],
  construction:[['act','Needs you'],['week','This week'],['todo','To Do'],['kpis','KPIs'],['field','Field Reports'],['visits','Job/Visit Reports'],['checkins','Daily Check-ins'],['leadtime','Lead Times'],['metrics','Metrics'],['timecards','Time Cards'],['review','Review'],['spend','Spend Watch']],
  service:[['act','Needs you'],['dispatch','Dispatch'],['jobs','Jobs'],['agreements','Agreements'],['materials','Materials'],['quotes','Quotes awaiting approval'],['callbacks','Callbacks and warranty'],['reports','Job/Visit Reports'],['maintenance','Maintenance Reports'],['leadtime','Lead Times'],['metrics','Metrics'],['timecards','Time Cards'],['review','Review'],['spend','Spend Watch']],
  sales:[['act','Needs you'],['due','Pending'],['mightbid','Might bid'],['followups','Follow-ups'],['submitted','Submitted'],['hold','On hold']],
  marketing:[['act','Needs you'],['content','Content queue'],['site','Site health'],['reviews','Review emails'],['ideas','Ideas'],['systems','Systems'],['leads','Leads']],
  admin:[['feeds','Feeds'],['boards','Boards']]
 };
 window.CCNeeds57={sources:[],rows:[],epoch:-1,commit(rows){this.rows=rows;this.epoch=CCProfiles.epoch;},count(tab,key){if(tab==='command'&&key==='today')return this.rows.length;return this.rows.filter(r=>r.tab===tab&&(r.sub===key||key==='act'||tab==='sales'&&r.sourceSub===key)||r.sourceTab===tab&&r.sourceSub===key).length;},total(tab){if(this.epoch!==CCProfiles.epoch)return null;return tab==='command'?this.rows.length:this.rows.filter(r=>r.tab===tab).length;}};
 let configured=null;const evidence=new Map(),errors=new Map(),actionCounts={},cardContexts=new Map();let errorId=0,uiDecisions24={docs:{}};
 window.CCBadgeAudit24=()=>owner()?{counts:window.CCNeeds57.epoch===CCProfiles.epoch?Object.fromEntries(Object.keys(BADGE).filter(k=>!k.startsWith('__')&&k.includes('_')).map(k=>{const i=k.indexOf('_');return [k,CCNeeds57.count(k.slice(0,i),k.slice(i+1))];})):{...actionCounts},registered:{...BADGE},criteria:{...window.CCBadgeRoutes21,command_today:'Due today / late / needs-you action union; no feeds',sales_act:'Tom due pending bids + due follow-ups + unresolved Tom decisions',command_email:'Un-sunk Inbox threads needing reply or filing'}}:{};
 const button=(label,action,attrs='',primary=false)=>`<button class="btn${primary?' pri':''}" data-x="${action}" ${attrs}>${label}</button>`;
 const routeButton=(label,tab,s)=>button(label,'go',`data-tab="${esc(tab)}" data-s="${esc(s)}"`);
 const fold=(id,title,body,open=!CCLayout21.secondary(id))=>`<details class="r24-list" data-fold24="${esc(id)}"${store.get('fold24.'+id,open)?' open':''}><summary>${title}</summary>${body}</details>`;
 function configure(){
  const mode=owner();if(configured===mode){if(!mode){window.CCTeamConfigure24?.();window.CCShell31?.arrange();}return;}configured=mode;
  for(const [key,tabs] of Object.entries(baseTabs))TABS[key]=structuredClone(tabs);
  main18.splice(0,main18.length,...baseMain.filter(t=>!mode||t!=='wrap'));
  if(mode){for(const [key,tabs] of Object.entries(routes))TABS[key]=structuredClone(tabs);names18.admin='Admin';
   const query=new URLSearchParams(location.search),tab=query.get('tab'),s=query.get('sub');
   if(tab&&TABS[tab]){const resolved=home18(tab,s||'');cur.tab=resolved[0];cur.sub[cur.tab]=resolved[1];window.__item24=query.get('item')||query.get('id')||'';}
  }
  else {delete TABS.admin;window.CCTeamConfigure24?.();window.CCShell31?.arrange();}
 }
 home18=function(tab,key){
  if((tab==='command'&&key==='status'||tab==='admin'&&key==='work')&&!workOwner56())return ['command','today'];
  if(!owner())return oldHome(tab,key);
  if(tab==='admin'&&key==='work'||tab==='command'&&key==='status')return ['command','status'];
  if(tab==='wrap')return core.wrapHome(key);
  if(tab==='command'&&['feeds','dash','seats','systems'].includes(key))return ['command','today'];
  if(tab==='command'&&key==='incidents')return ['command','incidents'];
  if(tab==='command'&&key==='queue')return ['command','work'];
  if(tab==='command'&&key==='timecards'||tab==='construction'&&['thursday','reports','reports18'].includes(key))return ['construction','timecards'];
  if(tab==='command'&&key==='daily')return ['construction','checkins'];
  if(tab==='construction'&&key==='jobs')return ['construction','kpis'];
  if(tab==='service'&&['reports','maintenance'].includes(key))return [tab,key];
  if(tab==='sales'&&['crm','filing','catalog','sources'].includes(key))return ['sales','submitted'];
  if(tab==='marketing'&&key==='standout')return ['marketing','site'];
  if(tab==='service'&&key==='leadtime'||tab==='construction'&&['reports','kpis'].includes(key)||tab==='marketing'&&key==='site')return [tab,key];
  if(tab==='tools'&&key==='dash')return ['tools','dash'];
  return oldHome(tab,key);
 };CCHomes18.resolve=home18;
 const toolsDyn=DYN.tools;DYN.tools=()=>{const list=toolsDyn();return list.some(([key])=>key==='dash')?list:[...list,['dash','Dashboards']];};
 boardNavigation.actions=()=>{
  configure();if(owner()){
   for(const tab of main18)for(const [key] of subsOf(tab)||[]){BADGE[tab+'_'+key]=actionCounts[tab+'_'+key]??0;if(!BADGE[tab+'_'+key])delete BADGE['__urgent_'+tab+'_'+key];}
   for(const [key,count] of Object.entries(actionCounts))BADGE[key]=count;
   const visits=window.CCBadges27?.counts.get('service_todo');
   if(visits!=null)BADGE.service_todo=visits;
  }};
 for(const key of ['feeds','seats','dash','systems'])V['admin_'+key]=async()=>owner()?original['command_'+key]():'';
 V.admin_boards=async()=>owner()?button('Manage board seats','boards24'):'';X.boards24=()=>{if(owner())boardsAdmin18();};
 const workOwner56=()=>CCLayout21.statusAllowed(owner(),CCProfiles.email,CCOwner22.boardIdentity(),CCOwner22.tom);
 const statusAllowedBefore57=CCProfiles.allowedTab;
 CCProfiles.allowedTab=function(tab,key){if(tab==='command'&&key==='status'||tab==='admin'&&key==='work')return workOwner56();return statusAllowedBefore57(tab,key);};
 let workTimer56=null,workRead56=null;
 const workDone58=new Map();
 const workPath56=name=>ROOT+'/dispatch/'+name;
 async function workFile56(name){return spJSON(workPath56(name),'no-store');}
 async function workFolder56(folder){
   const list=await pageItems1204(spItem(workPath56(folder))+'/children?$select=name,file,lastModifiedDateTime&$top=200');
   const done=folder==='done',isJob=/\.job(?:-[\w]+)?(?:\.json)?$/i;
   let files=list.filter(r=>r.file&&(done?/\.json$/i:/\.(?:json|job)$/i).test(r.name));
   // The done folder keeps every receipt. Read only the newest few, and let one bad file cost one card.
   if(done)files=files.filter(r=>!isJob.test(r.name)).sort((a,b)=>String(b.lastModifiedDateTime).localeCompare(String(a.lastModifiedDateTime))).slice(0,14);
   const readOnce=async file=>{
     const key=folder+'/'+file.name+'|'+file.lastModifiedDateTime;
     if(done&&workDone58.has(key))return workDone58.get(key);
     const row={...await workFile56(folder+'/'+file.name)};
     if(done&&!row.title){
       const id=file.name.replace(/\.json$/i,''),job=list.find(r=>r.file&&isJob.test(r.name)&&r.name.startsWith(id+'.job'));
       if(job)try{const source=await workFile56(folder+'/'+job.name);row.title=source.title||source.brief?.what;}catch(e){}
     }
     if(done)workDone58.set(key,row);
     return row;
   };
   const rows=await Promise.all(files.map(async file=>{
     try{return {...await readOnce(file),_file:file.name,_modified:file.lastModifiedDateTime};}
     catch(e){return done||e.status===404?null:{id:file.name.replace(/\.(?:json|job)$/i,''),title:file.name.replace(/\.(?:json|job)$/i,''),_file:file.name,_modified:file.lastModifiedDateTime};}
   }));
   return rows.filter(Boolean);
 }
 async function workPriority56(){
   try{const meta=await g(spItem(workPath56('priority.json'))+'?$select=eTag',{cache:'no-store'}),value=await workFile56('priority.json');if(!meta.eTag)throw Error('Priority file version missing.');return {value,etag:meta.eTag};}
   catch(e){if(e.status===404)return {value:{front:[],version:0},etag:null};throw e;}
 }
 function waitingOrder56(rows,priority){
   const front=priority.front||[];return [...rows].sort((a,b)=>{
     const ai=front.indexOf(a.id),bi=front.indexOf(b.id);if(ai>=0||bi>=0)return (ai<0?Infinity:ai)-(bi<0?Infinity:bi);
     return String(a.createdAt||a.at||a._file).localeCompare(String(b.createdAt||b.at||b._file));
   });
 }
 const localWork57=at=>Number.isFinite(Date.parse(at))?new Date(at).toLocaleString(undefined,{weekday:'short',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'Not reported';
 const optionalWork57=async name=>{try{return await workFile56(name);}catch(e){if(e.status===404||/itemNotFound|404/.test(e.message||''))return null;throw e;}};
 const statusOpen57=()=>cur.tab==='command'&&sub()==='status'&&!document.hidden;
 function workerCard57(w,usage,daily){
   const state=CCLayout21.workerState(w),windows=CCLayout21.usageWindows(usage?.windows),id=w.id||w.key;
   const today=new Date().toLocaleDateString('en-CA'),stats=daily?.[today]?.[id]||daily?.days?.[today]?.workers?.[id]||daily?.workers?.[id]||{};
   const limits=windows.length?windows.map(win=>'<div class="worker-window57"><b>'+esc(win.label)+'</b> '+(win.percent==null?'Percent not reported':esc(win.percent+'% used')+'<div class="usage-track57" role="progressbar" aria-label="'+esc(win.label)+' used" aria-valuenow="'+esc(win.percent)+'" aria-valuemin="0" aria-valuemax="100"><span data-usage-tone="'+CCLayout21.usageTone(win.percent)+'" style="width:'+Math.max(0,Math.min(100,win.percent))+'%"></span></div>')+'<small>Resets '+esc(localWork57(win.resetsAt))+(win.stale?' · as of '+esc(localWork57(win.seenAt)):'')+'</small></div>').join(''):'<p>Usage limits not reported yet</p>';
   const jobs=stats.jobs??stats.jobsToday,mins=stats.minutes??stats.minutesToday,did=jobs==null?'':'<small>Today: '+esc(jobs)+(jobs===1?' job':' jobs')+(mins==null?'':' · '+esc(Math.round(mins))+' min')+'</small>';
   const names={codex:'Codex',gpt:'GPT','claude-eng':'Claude (engineering@)','claude-tcm':'Claude (tcm@)',gemini:'Gemini',copilot:'Copilot',build:'Codex builds',board:'Codex board work'};
   const reason=state.reason.replace(/\bqualified\b/ig,'').trim();
   return '<article class="card worker-card57"><h3>'+esc(w.name||names[id]||id)+'</h3>'+CCUI.bubbles([{text:state.label,tone:state.tone}])+'<p>'+esc(reason)+'</p>'+(state.opensAt?'<small>Opens back up: '+esc(localWork57(state.opensAt))+'</small>':'')+limits+did+(usage?.note?'<p>'+esc(String(usage.note).replace(/\bqualified\b/ig,''))+'</p>':'')+'</article>';
 }
 V.command_status=async()=>{
   if(!workOwner56())return '';
   clearTimeout(workTimer56);const epoch=CCProfiles.epoch;
   const [running,waiting,finished,workers,priority,usage,daily]=await Promise.all([workFolder56('running'),workFolder56('inbox'),workFolder56('done'),workFile56('workers.json'),workPriority56(),optionalWork57('usage.json'),optionalWork57('usage-daily.json')]);
   CCProfiles.stable(epoch);if(!workOwner56())return '';
   const ordered=waitingOrder56(waiting,priority.value);workRead56={priority,epoch};
   const age=r=>{const at=Date.parse(r.startedAt||r.createdAt||r.at||r._modified);return Number.isFinite(at)?Math.max(0,Math.floor((Date.now()-at)/60000))+' min':'Start time missing';};
   const last=finished.sort((a,b)=>String(b.finishedAt||b.at||b._modified).localeCompare(String(a.finishedAt||a.at||a._modified))).slice(0,10);
   await Promise.all(last.filter(r=>!r.title&&!r.brief?.what).map(async r=>{
     const name=String(r.id||r._file.replace(/\.(?:json|job)$/i,''));if(!/^[\w.-]+$/.test(name))return;
     for(const folder of ['done','running','inbox']){const job=await optionalWork57(folder+'/'+name+'.job');if(job){r.title=job.title||job.brief?.what;break;}}
   }));
   CCProfiles.stable(epoch);if(!workOwner56())return '';
   const row=(r,waiting=false,finished=false)=>{
     const summary=String(r.result?.summary||r.summary||''),lines=summary.split(/\r?\n/),state=String(r.result?.status||r.status||''),result=r.needs_tom||r.result?.needs_tom||/blocked|needs.?tom/i.test(state)?'Needs Tom':/fail|error/i.test(state)||r.ok===false||r.result?.ok===false?'Failed':'Done';
     const minutes=r.minutes??r.durationMinutes??r.result?.minutes??(Number.isFinite(Date.parse(r.finishedAt))&&Number.isFinite(Date.parse(r.startedAt))?Math.max(0,Math.round((Date.parse(r.finishedAt)-Date.parse(r.startedAt))/60000)):null);
     return '<article class="card"><h3>'+esc(r.title||r.brief?.what||r.id||String(r._file||'').replace(/\.(?:json|job)$/i,'')||'Job title not reported')+'</h3>'+CCUI.bubbles([{text:r.worker?.name||r.worker?.id||(typeof r.worker==='string'?r.worker:'')||r.workerId||r.lane||'Worker not reported'},{text:finished?(minutes==null?'Minutes not reported':Math.max(1,Math.round(minutes))+' min'):age(r)},{text:finished?result:'',tone:result==='Failed'?'bad':result==='Needs Tom'?'amber':'good'}])+(waiting?'<button class="btn" data-x="workFront56" data-id="'+esc(r.id)+'">Move to front</button>':'<p class="finished-summary57">'+esc(lines.slice(0,2).join('\n'))+'</p>'+(lines.length>2?'<details><summary>Full summary</summary><p>'+esc(lines.slice(2).join('\n'))+'</p></details>':''))+'</article>';
   };
   const rawWorkers=workers.workers||workers,workerRows=Array.isArray(rawWorkers)?rawWorkers:Object.entries(rawWorkers).filter(([id,w])=>!['meta','updatedAt','schema','at'].includes(id)&&(typeof w==='boolean'||w&&typeof w==='object')).map(([id,w])=>typeof w==='object'?{...w,id}:{id,on:w});
   const html='<section class="status-page57"><h2>Status</h2><small>Updated '+esc(localWork57(new Date().toISOString()))+'</small>'+(CCLayout21.stalePC(workers.updatedAt)?'<p class="status-stale57" role="alert">The PC has not checked in since '+esc(localWork57(workers.updatedAt))+'</p>':'')+'<h3>Workers</h3><div class="workers-grid57">'+workerRows.map(w=>workerCard57(w,usage?.workers?.[w.id||w.key],daily)).join('')+'</div><h3>Working now</h3>'+(running.map(r=>row(r)).join('')||'<p>Nothing working now.</p>')+'<h3>Waiting in order</h3>'+(ordered.map(r=>row(r,true)).join('')||'<p>No waiting jobs.</p>')+'<h3>Last 10 finished</h3>'+last.map(r=>row(r,false,true)).join('')+'</section>';
   if(statusOpen57())workTimer56=setTimeout(()=>{if(workOwner56()&&statusOpen57())render();},30000);
   return html;
 };
 V.admin_work=()=>workOwner56()?V.command_status():'';
 X.workFront56=async d=>{
   if(!workOwner56()||!workRead56)throw Error('Open Status on the owner board.');
   const epoch=CCProfiles.epoch,current=await workPriority56(),waiting=await workFolder56('inbox');CCProfiles.stable(epoch);
   if(current.etag!==workRead56.priority.etag)throw Error('The waiting order changed; refresh before moving this job.');
   if(!d.id||!waiting.some(r=>r.id===d.id))throw Error('This job is no longer waiting.');
   const ids=new Set(waiting.map(r=>r.id)),front=[d.id,...(current.value.front||[]).filter(id=>id!==d.id&&ids.has(id))];
   const value={front,by:CCProfiles.email,at:new Date().toISOString(),version:(Number(current.value.version)||0)+1};
   if(!workOwner56())throw Error('Tom only.');CCProfiles.stable(epoch);
   // Graph content upload: fail if the name already exists on first creation;
   // updates instead require the actual eTag read above. Never invent an eTag.
   const headers={'Content-Type':'application/json'};
   if(current.etag)headers['If-Match']=current.etag;
   await gw(spItem(workPath56('priority.json'))+'/content'+(current.etag?'':'?@microsoft.graph.conflictBehavior=fail'),{method:'PUT',headers,body:JSON.stringify(value)},['Files.ReadWrite.All'],'Saving waiting order');
   const check=await workFile56('priority.json');CCProfiles.stable(epoch);
   if(JSON.stringify(check)!==JSON.stringify(value))throw Error('Priority save was not confirmed. Refresh.');
   await render();
 };
 const workRender56=render;render=async function(...args){clearTimeout(workTimer56);return workRender56(...args);};
 document.addEventListener('visibilitychange',()=>{clearTimeout(workTimer56);if(!document.hidden&&workOwner56()&&cur.tab==='command'&&sub()==='status')render();});
 const workChanged56=window.CCProfileChanged;window.CCProfileChanged=function(...args){clearTimeout(workTimer56);workRead56=null;return workChanged56?.apply(this,args);};
 window.CCWork56={order:waitingOrder56,workerCard:workerCard57,allowed:workOwner56};
 let latestGoodRefresh26=0;
 const previousSources=showRouteSource,previousFreshness=showRouteFreshness;
 showRouteSource=tab=>{if(!owner())previousSources(tab);};
 showRouteFreshness=function(key,reads){

  const sources=[...reads].map(k=>({key:k,value:mem[k]?.v,read:mem[k]?.t}));evidence.set(key,sources);
  const stamps=sources.map(r=>r.read).filter(t=>Number.isFinite(t)&&t>0);
  if(stamps.length)latestGoodRefresh26=Math.max(latestGoodRefresh26,Math.max(...stamps));
  const at=latestGoodRefresh26||null;
  let line=document.getElementById('freshness24');if(!line){line=document.createElement('small');line.id='freshness24';document.querySelector('.brand').append(line);}
  line.textContent=at?'Refreshed '+dfmt(at,{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'No successful refresh yet';line.dataset.refreshedAt=at?new Date(at).toISOString():'';line.title='Newest successful source fetch; older source dates and reasons appear on their own cards.';line.classList.remove('stale24');

 };
 // R60: one failed refresh batch is one notice, never an action-inventory item.
 function sourceFailures60(failures){
  const unique=new Map(),groups=new Map(),now=Date.now();
  function add(name,error){
   const path=error.requestPath||error.sourceKey27||name;
   if(unique.has(path)){
    if(error.sourceKey27)unique.get(path).keys.add(error.sourceKey27);
    return;
   }
   const at=+new Date(error.failedAt60||now)||now;
   const cause=error.needsSignIn?'signin':error.status??error.code??error.message??error.name;
   const key=JSON.stringify([cause,Math.floor(at/60000)]);
   if(!groups.has(key))groups.set(key,{at,rows:[],keys:new Set()});
   const group=groups.get(key);
   unique.set(path,group);
   if(error.sourceKey27)group.keys.add(error.sourceKey27);
   group.rows.push({name,error,path});
  }
  for(const f of failures){
   const error=f.error||f;
   add(f.name||error.sourceName||'Board information',error);
  }
  // data() can supply the saved value instead of rejecting the read.
  if(typeof activeReads1204!=='undefined')for(const key of activeReads1204||[]){
   const error=mem[key]?.failedRead60;
   if(!error)continue;
   const label=/wrap/i.test(key)?'Wrap-up':/todo|^tasks\.|^lists$/i.test(key)?'To Do':/bid/i.test(key)?'Bid board':
    ({cal:'Calendar',inbox:'Email'})[key]||error.sourceName||'Board information';
   add(label,error);
  }
  if(!unique.size)return '';
  const cards=[...groups.values()].map(({at,rows,keys})=>{
   const time=new Date(at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
   const details=rows.map(({name,error,path})=>{
    const id=String(++errorId);
    errors.set(id,{error,tab:cur.tab,sub:sub(),single60:true});
    const stamp=error.lastGoodAt27||mem[error.sourceKey27]?.t,lastGood=stamp&&Number.isFinite(+new Date(stamp))?dfmt(stamp,{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'not available in this session';
    return '<li><span>'+esc(name)+'</span> <span>Last good: '+esc(lastGood)+'</span> '+button('Retry','error24','data-id="'+id+'" data-action="retry"')+(error.requestPath?'<small>'+esc(path)+'</small>':'')+'</li>';
   }).join('');
   const message=rows.length+' source'+(rows.length===1?'':'s')+' didn\'t refresh at '+time+'. Your saved information is still showing.';
   const batch=String(++errorId);
   errors.set(batch,{tab:cur.tab,sub:sub(),keys});
   return '<article class="card source-batch60"><h3>Sources didn\'t refresh</h3>'+CCUI.bubbles([{text:message,tone:'amber'}])+'<div class="acts">'+button('Retry all','retrySources60','data-id="'+batch+'"')+'</div><details data-source-details60><summary>Details</summary><ul>'+details+'</ul></details></article>';
  }).join('');
  return '<details class="band24-source-errors"><summary>Sources that didn\'t refresh ('+unique.size+')</summary>'+cards+'</details>';
 }
 window.CCSourceFailures60=sourceFailures60;
 X.retrySources60=async(d={})=>{
  const keys=d.id?errors.get(d.id)?.keys:routeReads1204.get(cur.tab+'_'+sub());
  if(!keys)return;
  for(const key of keys){sourceBackoff27.delete(CCProfiles.cacheKey+'|'+key);if(mem[key])mem[key].forceRefresh27=true;}
  await render();
 };
 window.CCError24=function(error){
  const key=String(++errorId),record={error,tab:cur?.tab||'command',sub:cur?.sub?.[cur?.tab]||'today'};record.context=record.tab+'/'+record.sub+': '+String(error?.message||error)+'\nSource: '+(error?.requestPath||'Current board view');record.decisionKey=sunkKey(record.context);errors.set(key,record);
  const source=error?.sourceName||names18[cur?.tab]||'This view';
  const path=error?.requestPath||error?.sourceKey27||source,rawLastGood=CCFeeds22.stamp(mem[error?.sourceKey27]?.v)||error?.lastGoodAt27||mem[error?.sourceKey27]?.t,lastGood=rawLastGood&&Number.isFinite(+new Date(rawLastGood))?rawLastGood:null;
  const reason=error?.status===403?'Microsoft denied this source (403). Refresh your sign-in; if it still fails, the file or mailbox needs access.':error?.status===404?'The source file or item was not found (404). Its writer must publish it at this path.':error?.status===401||error?.needsSignIn?'Microsoft sign-in expired. Sign in again, then Retry.':error?.status===0?'The source could not be reached or the request timed out. Check the connection, then Retry.':error instanceof SyntaxError?'The source returned invalid JSON; its writer must publish valid JSON.':error instanceof TypeError?'The source data does not match this view. Its writer or reader needs repair; Details shows the exact failure.':String(error?.message||error||'The source did not respond.');
  const card=`<article class="card bad actionable-error24" data-error27="${key}"><div class="t">${esc(source)} could not refresh</div><p class="source-failure27">Source: ${esc(path)}<br>Last good: ${lastGood?esc(new Date(lastGood).toISOString()):'not available in this session'}<br>Reason: ${esc(reason)}</p><p>Your last saved information is kept. This source's actions may be unavailable until access or its writer is repaired.</p><div class="acts">${button('Retry','error24',`data-id="${key}" data-action="retry"`,true)}${error?.needsSignIn?'<button class="btn" onclick="CCSignIn()">Sign in again</button>':''}${button('Fix it','error24',`data-id="${key}" data-action="fix"`)}${button('Dismiss','error24',`data-id="${key}" data-action="dismiss"`)}${button('Snooze','error24',`data-id="${key}" data-action="snooze"`)}${button('Open source','error24',`data-id="${key}" data-action="open"`)}</div><details><summary>Details</summary><pre>${esc(error?.message||error)}${error?.requestPath?'\n'+esc(error.requestPath):''}</pre></details></article>`+(error?.mailboxGrant22?CCOwner22.grantCard():'');
  const decision=uiDecisions24.docs?.[record.decisionKey],quiet=decision&&(decision.action==='dismiss'||decision.action==='snooze'&&Date.parse(decision.until)>Date.now());
  return quiet?'<details class="reference27 source-muted27"><summary>'+esc(decision.action==='snooze'?'Snoozed source problem':'Dismissed source problem')+' - '+esc(source)+'</summary>'+card+'</details>':card;
 };
 X.error24=async(d,b)=>{const r=errors.get(d.id);if(!r)return;const context=r.tab+'/'+r.sub+': '+String(r.error?.message||r.error)+'\nSource: '+(r.error?.requestPath||'Current board view');if(d.action==='fix'){const project=owner()?core.projectFor(context,await projects()):{name:'My Command Center',id:''};await qAdd('fix','repair24-'+d.id,'Repair '+r.tab+' '+r.sub,context+'\nRead-only on BuildOps and QBO. Never send email; drafts only.',{proj:project.name,projectId:project.id});}if(d.action==='open'){if(r.error?.requestPath?.startsWith('https://'))window.open(r.error.requestPath,'_blank','noopener');else go('admin','feeds');return;}if(['dismiss','snooze'].includes(d.action)){const decision={action:d.action,until:d.action==='snooze'?new Date(Date.now()+864e5).toISOString():null};await dbUpdate('cc','ui-decisions24',r.decisionKey||sunkKey(context),decision);uiDecisions24.docs||={};uiDecisions24.docs[r.decisionKey||sunkKey(context)]=decision;await render();return;}b.closest('.card')?.remove();};
 const errorAction27=X.error24;
 X.error24=async(d,b)=>{
  if(!['retry','open'].includes(d.action))return errorAction27(d,b);
  const r=errors.get(d.id);if(!r||b?.disabled)return;
  if(d.action==='open'){
   const raw=r.error?.requestPath||'',match=raw.match(/\/drives\/([^/]+)\/root:\/(.+):\/content(?:\?|$)/);
   if(match&&decodeURIComponent(match[1])===C.driveId){const relative=decodeURIComponent(match[2]);if(!relative.split('/').includes('..'))return window.open('https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/'+enc(relative),'_blank','noopener');}
   if(/\/(?:messages|mailFolders)/.test(raw))return window.open('https://outlook.office.com/mail/','_blank','noopener');
   if(/\/(?:calendar|calendarView|events)/.test(raw))return window.open('https://outlook.office.com/calendar/','_blank','noopener');
   return sheet('<h2>Source details</h2><p>'+esc(raw||r.error?.sourceKey27||'No source URL was supplied by this view.')+'</p><p>'+esc(r.error?.message||'Use Retry on the source card, or Fix it to queue its repair.')+'</p>');
  }
  const epoch=CCProfiles.epoch;const keys=r.single60?new Set([r.error?.sourceKey27].filter(Boolean)):new Set([...(routeReads1204.get(r.tab+'_'+r.sub)||[]),r.error?.sourceKey27].filter(Boolean));for(const key of keys){sourceBackoff27.delete(CCProfiles.cacheKey+'|'+key);if(mem[key])mem[key].forceRefresh27=true;}if(b){b.disabled=true;b.textContent='Retrying…';}try{if(cur.tab===r.tab&&sub()===r.sub)await render();}finally{if(epoch===CCProfiles.epoch&&b?.isConnected){b.disabled=false;b.textContent='Retry';}}
 };
 // R18 used to discard the drafter's folder; the original predictor remains available.
 let folderHistory={},senderLearn=[];
 const teamPredictor24=fpPredict,originalPredictor=window.CCOriginalPredictor24||fpPredict;
 fpPredict=function(folders,subject,from){if(!owner())return teamPredictor24(folders,subject,from);const suggestions=core.folderSuggestions({folders:folders||[],subject,sender:from||'',model:filingMap18,predictor:originalPredictor(folders,subject,from),learn:senderLearn});return suggestions.length?{folder:suggestions[0],why:suggestions[0].why,alts:suggestions.slice(1),close:false}:null;};
 let signature24='';
 const baseCard=rqCard;
 rqCard=function(c,key,rest){
  if(!owner()&&!window.CCTeamData24)return baseCard(c,key,rest);
  const sourceReviewed=String(c.draftedBy||'').startsWith('pc-codex/');
  const candidates=core.folderSuggestions({folders:FOLDERS_NOW()||[],subject:c.subject,sender:c.from||'',history:folderHistory[c.conversationId||normSubj(c.subject)]||[],draft:c.folder,draftWhy:c.folderWhy,draftedBy:c.draftedBy,model:filingMap18,predictor:sourceReviewed?null:originalPredictor(FOLDERS_NOW(),c.subject,c.from),learn:senderLearn});
  const copy={...c,options:Array.isArray(c.options)?c.options.slice(0,3):[],status:c.status==='sent'?'open':c.status,folder:candidates[0]||c.folder,folderWhy:candidates[0]?.why||c.folderWhy,alts:candidates.slice(1)};Object.assign(c,{folder:copy.folder,folderWhy:copy.folderWhy,alts:copy.alts});
  // Use the pre-R18 card: later wrappers must not discard these ordered suggestions.
  const html=rqCard18(copy,key,rest),doc=new DOMParser().parseFromString(html,'text/html'),card=doc.querySelector('[data-card]')||doc.body.firstElementChild;
  if(!card)return html;card.id='email24-'+key;card.dataset.item24=c.gid;
  const draftStamp=c.draftedAt||c.updatedAt||c._at;
  if(c.draft&&draftStamp&&Date.now()-Date.parse(draftStamp)>12*36e5)card.insertAdjacentHTML('beforeend','<small class="source-age24" data-source24="boards/cc/replyq.json">Reply suggestion '+esc(dfmt(draftStamp,{month:'numeric',day:'numeric'}))+' - draft refresh overdue</small>');
  if(copy.folderWhy==='Sender filing history'){const learned=mem['db.cc.rlearn']?.v,stamp=CCFeeds22.stamp(learned);if(stamp&&Date.now()-Date.parse(stamp)>24*36e5)card.insertAdjacentHTML('beforeend','<small class="source-age24" data-source24="boards/cc/rlearn.json">Filing suggestion '+esc(dfmt(stamp,{month:'numeric',day:'numeric'}))+' - learner update overdue</small>');}
  const ta=card.querySelector('textarea');if(ta)ta.insertAdjacentHTML('afterend','<div class="signature24 mailbody">'+sanitize(signature24)+'</div>');
  if(c.err){const raw=card.querySelector('.p[style*="--bad"]');if(raw){const details=doc.createElement('details');details.innerHTML='<summary>Draft error details</summary><p>'+esc(c.err)+'</p>';raw.replaceWith(details);}card.insertAdjacentHTML('beforeend','<p>The last draft step did not finish. Edit the suggestion or ask Claude to repair it.</p>'+button('Fix it','rqdraft',`data-c="${key}"`));}
  const actions=card.querySelector('[data-x="rqreply"]')?.closest('.acts')||card.querySelector('[data-x="rqelse"]')?.closest('.acts');if(actions){const all=actions.querySelector('[data-kind="replyAll"]');if(all)actions.prepend(all);actions.insertAdjacentHTML('beforeend',button('Save draft','saveDraft24',`data-c="${key}"`));}
  if(!c.draft&&!(c.options||[]).length&&!card.querySelector('[data-x="rqdraft"]'))actions?.insertAdjacentHTML('beforeend',button('Have Claude draft it','rqdraft',`data-c="${key}"`));
  if(c.draftRequestId&&!c.draftId)card.insertAdjacentHTML('beforeend','<p class="draft-receipt24">Draft requested. Waiting for Outlook confirmation.</p>');
  if(c.draftId)card.insertAdjacentHTML('beforeend',`<p class="draft-receipt24">Draft saved in Outlook — <a target="_blank" rel="noopener" href="https://outlook.office.com/mail/deeplink/compose/${encodeURIComponent(c.draftId)}">Open</a></p>`);
  if(rest?.length){card.querySelector('.thr')?.remove();card.insertAdjacentHTML('beforeend','<details><summary>Prior Inbox emails ('+rest.length+')</summary>'+rest.map(m=>`<button class="trow" data-x="mail" data-id="${esc(m.gid)}">${esc(dts(m.received))} · ${esc(m.fromName||m.from)} · ${esc(m.subject)}</button>`).join('')+'</details>');}
  return doc.body.innerHTML;
 };
 const reply19=X.rqreply;
 X.rqreply=async(d,b)=>{if(!armed(b,d.kind+RQ.cards[d.c]?.imid,'Tap again to save draft'))return;await reply19(d,b);if(owner()&&RQ.cards[d.c]?.draftRequestId)startReplyPoll24();if(!liveBusy())await render();};
 X.saveDraft24=async(d,b)=>{await reply19({...d,kind:'reply'},b);if(owner()&&RQ.cards[d.c]?.draftRequestId)startReplyPoll24();if(!liveBusy())await render();};
 const draftRequest=X.rqdraft;X.rqdraft=async(d,b)=>{await draftRequest(d,b);if(owner())startReplyPoll24();};
 let replyTimer=0;
 function startReplyPoll24(){clearInterval(replyTimer);let turns=0;replyTimer=setInterval(async()=>{if(!owner()||cur.tab!=='command'||sub()!=='email'||++turns>40)return clearInterval(replyTimer);delete mem['db.cc.replyq'];if(!liveBusy()){await replyReceipts19().catch(()=>{});if(cur.tab==='command'&&sub()==='email'&&!liveBusy())await render();}},15000);}
 V.command_email=async()=>{
  if(!owner()&&!window.CCTeamData24)return original.command_email();
  const epoch = CCProfiles.epoch;
  const isOwner = owner();
  const [inbox, rq, learn] = await Promise.all([
   L.inboxFull(), isOwner ? dbLoad('cc','replyq',2) : Promise.resolve({docs:{}}),
   isOwner ? dbLoad('cc','rlearn',30).catch(()=>({docs:{}})) : Promise.resolve({docs:{}}),
   isOwner ? loadSunk() : Promise.resolve()
  ]);
  CCProfiles.stable(epoch);
  senderLearn = docsOf(learn);
  const drafts=docsOf(rq),byIm=new Map(drafts.map(r=>[r.imid,r]));folderHistory={};
  for(const r of drafts)if(r.filedTo&&r.folder?.id){const k=r.conversationId||normSubj(r.subject);(folderHistory[k]||=[]).push({...r.folder,name:r.filedTo});}
  void (isOwner ? tomSignature.load() : CCTeamData24.signature()).then(signature=>{
   if (epoch!==CCProfiles.epoch) return;
   signature24=signature;
   if (cur.tab==='command' && sub()==='email') {
    for (const node of view.querySelectorAll('.signature24')) node.innerHTML=CCSignature.preview(signature);
   }
  }).catch(()=>{});
  const groups=new Map();for(const m of inbox.value||[]){const hit=m.internetMessageId&&byIm.get(m.internetMessageId),r=hit||{},fa=m.from?.emailAddress||{},c={...r,rqid:r.id||'',imid:m.internetMessageId,gid:m.id,subject:m.subject,conversationId:m.conversationId,from:fa.address||'',fromName:fa.name||fa.address||'',received:m.receivedDateTime,isRead:m.isRead,webLink:m.webLink,preview:m.bodyPreview,uniqueBody:m.uniqueBody,body:m.body};c.status=/^(open|new|error|sent)$/.test(c.status)?c.status:(c.needsReply===false||c.draft||c.options?.length?'open':'new');c.ownSent=!!c.from&&c.from.toLowerCase()===CCProfiles.email?.toLowerCase();
  if(c.ownSent){c.needsReply=false;c.draft='';c.options=[];c.status='open';}
  const k=m.conversationId||normSubj(m.subject)||m.id;(groups.get(k)||groups.set(k,[]).get(k)).push(c);}
  RQ.cards={};RQ.groups={};let i=0;const items=[...groups.values()].flatMap(list=>{list.sort((a,b)=>String(a.received).localeCompare(String(b.received)));return list.map((mail,index)=>{if(mail.conversationId&&index+1<list.length){mail.draft='';mail.options=[];mail.needsFact='';}const gp={key:'e'+i++,k:normSubj(mail.subject)||mail.imid,top:mail,rest:list.slice(0,index)};RQ.cards[gp.key]=mail;RQ.groups[gp.key]=gp;return gp;});});
  const sort=(a,b)=>ymd(b.top.received).localeCompare(ymd(a.top.received))||String(b.top.received).localeCompare(String(a.top.received));items.sort(sort);
  const sunk=g=>{const at=SUNK[sunkKey('m_'+g.k)];return at&&at.slice(0,19)>=String(g.top.received).slice(0,19);};
  const answered=new Set(items.filter(g=>g.top.ownSent&&g.top.conversationId&&groups.get(g.top.conversationId)?.at(-1)===g.top).map(g=>g.top.conversationId));
  const cleared=g=>g.top.ownSent||answered.has(g.top.conversationId)||!core.mailNeedsAction(g.top,g.top);
  BADGE.command_email=actionCounts.command_email=new Set(items.filter(g=>!sunk(g)&&!cleared(g)&&CCUI.actionable(g.top)).map(g=>g.top.conversationId||g.top.gid)).size;
  const one=g=>{let html=rqCard(g.top,g.key,g.rest);const doc=new DOMParser().parseFromString(html,'text/html'),body=doc.querySelector('.fold .quote');if(body)body.innerHTML=sanitize(g.top.body?.content||g.top.preview||'');return doc.body.innerHTML;};
  const metaFile=owner()?await data('mailMeta34',()=>boardRead18('cc/replymeta.json'),5).catch(()=>null):null,meta=metaFile?.docs?.status||metaFile?.status||metaFile;
  let backlog='';
  if(meta&&meta.threadsChecked!=null){
   backlog='<small class="hint" data-reply-backlog26>Reply writer: '+esc(String(meta.threadsChecked))+' of '+esc(String(meta.inboxThreads??'not reported'))+' threads checked; '+esc(String(meta.drafted??'not reported'))+' drafted'+(meta.complete===false?' - backlog remains':'')+'. '+esc(String(meta.lastRun||metaFile?.updatedAt||'date not reported'))+'. Last writer receipt; current Inbox coverage may differ.</small>';
   if(meta.complete===false)backlog+='<details class="reply-backlog-details26"><summary>Draft backlog details</summary><p>'+esc(String(Array.isArray(meta.remaining)?meta.remaining.length+' remaining thread IDs':(meta.remaining??'Writer did not report the remaining count')))+'</p><p>'+esc(String(meta.blockedSource||'No blocker reported'))+'</p></details>';
  }
  const census=metaFile?.docs?.pc26;
  const stats=census?'<div class="kpis reply-stats26">'+kpi(census.received,'Received today')+kpi(census.autoCleared,'Auto-cleared today')+kpi(census.drafted,'Drafted replies')+kpi(census.waiting,'Waiting replies',census.waiting?'warn':'')+'</div><small class="hint" title="'+esc([census.receivedScope,census.autoClearedScope,census.draftedScope,census.waitingScope].join('; '))+'">Auto-cleared means no reply needed; messages stay available below. Drafted and waiting count current Inbox threads.</small>':'';
  const toolbar='<div class="seg">'+button('Drafts','drafts24')+'</div>'+stats+backlog;
  const main=withDates(items.filter(g=>!sunk(g)&&!cleared(g)),g=>g.top.received,one)||'<p class="empty">Nothing needs a reply or filing.</p>';
  const noReply=items.filter(g=>!sunk(g)&&cleared(g));
  const done=noReply.length?fold('email-done26','Done / no reply needed ('+noReply.length+')',withDates(noReply,g=>g.top.received,g=>{const doc=new DOMParser().parseFromString(one(g),'text/html'),card=doc.querySelector('[data-card]')||doc.body.firstElementChild;return '<details class="card completed-mail26" data-card="'+esc(g.key)+'"><summary>'+esc(g.top.subject||'(no subject)')+' <small>No reply needed</small></summary>'+(card?.innerHTML||'')+'</details>';})):'';
  return toolbar+fold('reply-queue24','Email',main,true)+done+fold('sunk-email','Dropped to bottom',items.filter(sunk).map(one).join(''))+fold('drafts24','Drafts · last 14 days','<div data-drafts34 role="status">Loading drafts&#8230;</div>');
 };
 const chooseFolder34 = X.rqelse;
 X.rqelse=async (d, button)=>{
  const epoch=CCProfiles.epoch, card=RQ.cards[d.c];
  await chooseFolder34(d,button);
  if (!card?.conversationId || !RQ.fe[card.imid]) return;
  const box=view.querySelector('[data-fe="'+CSS.escape(d.c)+'"]');
  if (!box || box.querySelector('.thread-folders34')) return;
  const status=document.createElement('div');
  status.className='thread-folders34';
  box.prepend(status);
  try {
   const filter=encodeURIComponent("conversationId eq '"+card.conversationId.replaceAll("'","''")+"'");
   const [history, folders, model]=await Promise.all([
    CCLayout21.allPages('/me/messages?$filter='+filter+'&$top=100&$select=parentFolderId,receivedDateTime',g),
    loadFolders(),
    owner()?data('filingModel34',()=>boardRead18('cc/filing-map.json'),30).catch(()=>null):null
   ]);
   if(epoch!==CCProfiles.epoch||!box.isConnected||RQ.cards[d.c]!==card)return;
   filingMap18=model;
   const byId=new Map(folders.map(f=>[f.id,f]));
   const previous=[...new Set(history.value.sort((a,b)=>String(b.receivedDateTime).localeCompare(String(a.receivedDateTime))).map(m=>m.parentFolderId))]
    .map(id=>byId.get(id)).filter(f=>f&&!/^inbox$/i.test(f.path||f.name||''));
   const suggestions=core.folderSuggestions({folders,subject:card.subject,sender:card.from,history:previous,draft:card.folder,model,learn:senderLearn});
   status.innerHTML=suggestions.slice(0,3).map(f=>button(esc(f.name),'rqpick','data-c="'+esc(d.c)+'" data-fid="'+esc(f.id)+'"')).join(' ');
  } catch {
   if (status.isConnected) status.textContent='Conversation suggestions could not load. Search folders below.';
  }
 };
 async function loadDraftPanel34(panel) {
  const host=panel?.querySelector('[data-drafts34]');
  if (!panel?.open || !host || host.dataset.loading) return;
  host.dataset.loading='true';
  const epoch=CCProfiles.epoch;
  const html=await drafts18().catch(err);
  if (epoch===CCProfiles.epoch && host.isConnected) host.innerHTML=html;
 }
 document.addEventListener('toggle', event=>{
  if(event.target.dataset?.fold24==='drafts24') void loadDraftPanel34(event.target);
 },true);
 X.emailFilter24=async d=>{if(d.filter==='queue')return render();const rows=(await L.inboxFull()).value||[];sheet('<h2>All inbox</h2>'+rows.map(m=>`<article class="card">${button(esc(m.subject||'(no subject)'),'mail',`data-id="${esc(m.id)}"`)}<p>${esc(m.from?.emailAddress?.name||'')}</p></article>`).join(''));};
 X.drafts24=()=>{const d=view.querySelector('[data-fold24="drafts24"]');if(d){d.open=true;void loadDraftPanel34(d);d.scrollIntoView({block:'start'});}};
 async function projects(){const exported=await boardRead18('cc/projects.json').catch(()=>null);const rows=exported?.projects||exported?.value||[];return rows.length?rows.map(r=>Array.isArray(r)?{name:r[0],id:r[1],seat:r[2]}:{name:r.name,id:r.uuid||r.id,seat:r.seat}):PROJECTS.map(([name,id])=>({name:name==='Personal Assistant'?'Personal Command':name,id}));}
 function chooseProject(rows,id,personal=false){
  const list=rows.filter(r=>!personal||/Personal Command|Personal Assistant/.test(r.name)),short=s=>String(s||'').replace('omnimechusa.com',''),current=short(SEAT.primary);
  const preferred=list.find(r=>(personal||r.name==='Org Instructions')&&short(r.seat||current)===current)||list.find(r=>personal||r.name==='Org Instructions')||list[0];
  return `<select id="${id}" aria-label="Project">${list.map(r=>`<option value="${esc(r.id||PROJ[r.name]||'')}" data-name="${esc(r.name)}" data-seat="${esc(r.seat||SEAT.primary)}" ${r===preferred?'selected':''}>${esc(r.name)} \u00b7 ${esc(r.seat||SEAT.primary)}</option>`).join('')}</select>`;
 }

 function chatNotes47(w){
  return [w.exchange?.taskStatus,w.exchange?.notSeen?'not seen in last pull':'',w.exchange?.detailFailed?'Exchange not refreshed':''].filter(Boolean).join(' · ');
 }
 function chatCard(w,ch,left,number){const exchange=w.exchange||{},replies=(exchange.assistants?.length?exchange.assistants:[exchange.assistant||w.last?.a].filter(Boolean)).map(core.chatText).filter(Boolean),human=exchange.human||w.last?.h||'';
  const seat=Object.keys(ch.meta?.seatUpdatedAt||{}).find(email=>String(w.seat).includes(email)),asOf=ch.meta?.seatUpdatedAt?.[seat]||ch.meta?.updated,state=ch.meta?.seatStatus?.[seat];
  const age=asOf?'<small class="source-age24">'+esc((state?.ok===false?'Stale ':'Source ')+dfmt(asOf,{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})+(state?.ok===false?' - '+(state.reason||'Claude session cannot refresh'):' - PC chat export'))+'</small>':'';
  const copies=w.copies.slice(1).map(c=>'<p class="s"><a href="'+CCChatJobs47.link(c.id)+'" target="_blank" rel="noopener">'+esc(CCChatJobs47.display(c.n))+'</a> · '+esc([c.seat,c.up&&dts(c.up),CCChatJobs47.status(c),chatNotes47(c)].filter(Boolean).join(' · '))+'</p>').join('');
  const label=CCChatJobs47.status(w)||(w.moving?'Moving to next step':WSTAT[w.s]?.[0]||'Open chat');
  const remaining=CCChatJobs47.remaining(w,left?.items,dts);
  return `<article class="card chat-card24" id="chat24-${esc(w.id)}" data-item24="${esc(w.id)}"><div class="row"><h3>${number}. ${esc(CCChatJobs47.display(w.n))}</h3><span class="pill">${esc(label)}</span></div><p class="s">${esc(remaining)}</p><p class="s">${esc(w.p)} · ${esc(w.seat||SEAT.primary)} · ${esc([w.up&&dts(w.up),chatNotes47(w)].filter(Boolean).join(' · '))}</p>${age}${copies}<div class="chat-bubbles24" data-history48="${esc(w.id)}" role="region" aria-label="Conversation ${number}" tabindex="0">${human?'<div class="bubble24 human24">'+esc(human)+'</div>':''}${replies.map(text=>'<div class="bubble24 assistant24">'+esc(text)+'</div>').join('')}${!replies.length?'<p class="hint">No readable assistant reply is present in the last-good export. Open Claude or use Refresh chats; no reply text has been invented.</p>':''}</div><textarea data-wt="${esc(w.id)}" rows="3" placeholder="Reply to this chat"></textarea><div class="acts">${button('Send','wsend',`data-id="${esc(w.id)}" data-title="${esc(w.n)}" data-chat="${esc(w.live||w.chat||'')}" data-proj="${esc(w.p)}"`,true)}${['approve','reject','done'].map(a=>button(a[0].toUpperCase()+a.slice(1),'wact',`data-a="${a}" data-id="${esc(w.id)}" data-title="${esc(w.n)}" data-chat="${esc(w.chat||'')}" data-proj="${esc(w.p)}"`)).join('')}${button('Archive','warch',`data-id="${esc(w.id)}" data-title="${esc(w.n)}" data-chat="${esc(w.chat||'')}" data-p="${esc(w.p)}"`)}${sinkBtn(w.id)}${w.chat?`<a class="btn" href="${CCChatJobs47.link(w.id)}" target="_blank" rel="noopener">Open in Claude</a>`:''}</div>${w.replies?.map(r=>'<small>Queue: '+esc(r.status||'new')+'</small>').join('')||''}</article>`;
 }
 async function queuedChats24(personal){const rows=docsOf(await L.queue()).filter(r=>r.kind==='newchat'&&!r.newChat&&['new','desk-pending','working','error'].includes(r.status)&&isPersonalChat(r.title,r.project||r.proj,'')===personal);return rows.length?fold('pending-chats24.'+personal,'Queued chats',rows.map(r=>`<article class="card"><div class="t">${esc(r.title)}</div><p>${esc(r.project||r.proj||'')} \u00b7 ${esc(r.seat||SEAT.primary)}</p><small>Queue: ${esc(r.status==='desk-pending'?"Next time at my desk":r.status)}</small><div class="acts">${r.status==='desk-pending'||r.status==='error'?button('Start now','queue24',`data-id="${esc(r.id)}" data-action="start"`):''}${r.status!=='working'?button('Cancel request','queue24',`data-id="${esc(r.id)}" data-action="cancel"`):''}${r.projectId?`<a class="btn" href="https://claude.ai/project/${encodeURIComponent(r.projectId)}" target="_blank" rel="noopener">Open project in Claude</a>`:''}</div>${r.error?'<details><summary>Details</summary>'+esc(r.error)+'</details>':''}</article>`).join('')):'';}
 X.queue24=async d=>{await queueWrite(docs=>{const row=docs[d.id];if(!row||!['new','desk-pending','error'].includes(row.status))throw Error('This request has already moved on. Refresh to see its status.');row.status=d.action==='start'?'new':'cancelled';row._at=new Date().toISOString();if(d.action==='start')row.deferUntilDesk=false;});await render();};
 for(const personal of [false,true])V['command_'+(personal?'personal':'work')]=async()=>{
  if(!owner())return original['command_'+(personal?'personal':'work')]();
  const [inventory,ch,ps,status,active,left,actions,archived]=await Promise.all([
   workItems(null),L.chats(),projects(),boardRead18('cc/chat-status24.json').catch(()=>null),
   boardRead18('cc/active.json').catch(()=>null),boardRead18('cc/chat-left.json').catch(()=>null),workItems(personal),boardRead18('cc/chats-archived.json').catch(()=>null)
  ]);
  const controls=CCChatControls28,key='chatControls28.'+(personal?'personal':'work'),prefs=controls.preferences(store.get(key,{sort:store.get('chatSort47.'+(personal?'personal':'work'),'updated')}));
  const rows=core.uniqueChats(inventory),jobs=CCChatJobs47.group(rows,active?.primary||SEAT.primary);
  const all=jobs.filter(w=>w.personal===personal),live=controls.select(all,prefs);
  const counts=controls.seats.map(s=>s.split('@')[0]+'@ '+rows.filter(r=>r.seat===s).length);
  const summary='<p class="s">'+rows.length+' open chats, '+jobs.length+' jobs. '+counts.join(', ')+'. '+(personal?'Personal':'Work')+' '+all.length+'.</p>';
  // The action badge retains the prior newest-per-project-and-title rule.
  const seen=new Set();
  BADGE['command_'+(personal?'personal':'work')]=actionCounts['command_'+(personal?'personal':'work')]=actions
   .sort((a,b)=>String(b.up||'').localeCompare(String(a.up||''))).filter(w=>{
    const k=[w.p,w.n].map(x=>String(x||'').trim().toLowerCase().replace(/\s+/g,' ')).join('|');
    if(seen.has(k))return false;
    seen.add(k);return core.needsChat(w);
   }).length;
  const toolbar='<div class="acts chat-controls28"><label>Seat <select data-chat-control28="seat" aria-label="Chat seat">'+[['all','All'],['tcm@omnimechusa.com','tcm@'],['engineering@omnimechusa.com','engineering@']].map(([v,n])=>'<option value="'+v+'" '+(prefs.seat===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Sort <select data-chat-control28="sort" aria-label="Chat sort">'+[['updated','Last updated (newest first)'],['created','Created (newest first)'],['name','Name'],['project','Project']].map(([v,n])=>'<option value="'+v+'" '+(prefs.sort===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Search <input type="search" data-chat-control28="query" aria-label="Search chats" value="'+esc(prefs.query)+'" placeholder="Name, project or seat"></label></div>';
  const failures=controls.failures(status?.seats?{...ch.meta,seatStatus:status.seats}:ch.meta).map(r=>'<div class="card" role="alert"><b>'+esc(r.seat)+' chats could not refresh.</b> Last-good chats are kept.'+(r.sourceAsOf?' Last good: '+esc(dts(r.sourceAsOf))+'.':'')+' Use Refresh chats to retry.<details><summary>Details</summary>'+esc(r.reason)+'</details></div>').join('');
  const groups=new Map();for(const w of live)(groups.get(w.p)||groups.set(w.p,[]).get(w.p)).push(w);
  let number=0;
  const body=[...groups].map(([name,rows])=>'<h2>'+esc(name)+'</h2>'+rows.map(w=>chatCard(w,ch,left,++number)).join('')).join('');
  const form='<textarea id="new-chat24" placeholder="New chat"></textarea>'+chooseProject(ps,'project24',personal)+'<div class="acts">'+button('Start now','newChat24','data-when="now"',true)+button("Next time I’m at my desk",'newChat24','data-when="desk"')+'</div>';
  const pending=await queuedChats24(personal);
  CCChatHistory.remember(view);
  return summary+failures+toolbar+'<div class="acts"><span class="pill">Current Claude account: '+esc(SEAT.primary)+'</span>'+button('Refresh chats','refreshChats')+'</div>'+'<div class="chat-layout26"><section class="chat-main26">'+(body||'<p class="empty">No open chats.</p>')+CCChatHistory.archive(archived,rows,personal)+'</section><aside class="chat-side26" aria-label="New chat, Queue and Ask Claude"><h2>New chat</h2>'+form+'<h2>Queue</h2>'+(pending||'<p>No queued chats.</p>')+'<h2>Ask Claude</h2><p>Choose a project and use Start now or Next time at my desk above.</p></aside></div>';
 };
 let chatControlTimer28;
 document.addEventListener('input',e=>{const el=e.target;if(!el.matches?.('[data-chat-control28="query"]'))return;clearTimeout(chatControlTimer28);chatControlTimer28=setTimeout(()=>applyChatControl28(el),200);});
 document.addEventListener('change',e=>{if(e.target.matches?.('select[data-chat-control28]'))void applyChatControl28(e.target);});
 async function applyChatControl28(el){if(!owner()||cur.tab!=='command'||!['work','personal'].includes(sub()))return;const field=el.dataset.chatControl28,key='chatControls28.'+sub(),prefs=CCChatControls28.preferences(store.get(key,{sort:store.get('chatSort47.'+sub(),'updated')})),value=el.value,start=el.selectionStart;if(field==='sort')store.set('chatSort47.'+sub(),value);store.set(key,{...prefs,[field]:value});await render();if(field==='query'){const input=document.querySelector('[data-chat-control28="query"]');input?.focus();try{input?.setSelectionRange(start,start);}catch{}}}
 X.newChat24=async d=>{const text=document.getElementById('new-chat24').value.trim(),sel=document.getElementById('project24'),p=sel.selectedOptions[0];if(!text)return;await queueAdd({kind:'newchat',title:text.split('\n')[0].slice(0,100),text,project:p.dataset.name||p.textContent,projectId:sel.value,when:d.when==='now'?'now':'desk',deferUntilDesk:d.when!=='now',seat:p.dataset.seat||SEAT.primary});toast('Queued in '+(p.dataset.name||p.textContent));render();};
 const oldRefresh=X.refreshChats;let chatPoll24=0;
 X.refreshChats=async()=>{if(!owner())return oldRefresh();const requestedAt=new Date().toISOString();await rpcOp('write',{path:'boards/cc/chat-refresh.json',content:JSON.stringify({requestedAt,account:account.username})});toast('Refresh requested from the PC exporter. No Claude run started.');clearInterval(chatPoll24);let turns=0;chatPoll24=setInterval(async()=>{if(!owner()||++turns>24)return clearInterval(chatPoll24);delete mem['r18.cc/chat-status24.json'];const status=await boardRead18('cc/chat-status24.json').catch(()=>null);if(status?.updatedAt>requestedAt){clearInterval(chatPoll24);delete mem.chats;delete mem['r18.cc/active.json'];delete mem['r18.cc/chat-left.json'];delete mem['r18.cc/chats-archived.json'];if(!liveBusy())render();}},15000);};
 const oldIdeas=V.ideas_parking;
 V.ideas_parking=async()=>{const html=await oldIdeas();if(!owner())return html;const doc=new DOMParser().parseFromString(html,'text/html');doc.querySelectorAll('[data-x="idea18"]').forEach(n=>n.remove());return '<div class="acts">'+button('New idea','idea24','data-id=""')+'</div>'+doc.body.innerHTML;};
 X.idea24=async d=>{const ps=await projects(),item=parkingRows18.find(r=>r.id===d.id);sheet('<h2>'+(d.id?'Open chat in Claude':'New idea')+'</h2><textarea id="idea-text24">'+esc(item?.text||item?.title||'')+'</textarea>'+chooseProject(ps,'idea-project24')+button('Queue for next desk session','ideaQueue24',`data-id="${esc(d.id||'')}"`,true));};
 X.idea18=X.idea24;X.parkChat18=X.idea24;
 X.ideaQueue24=async d=>{const text=document.getElementById('idea-text24').value.trim(),sel=document.getElementById('idea-project24'),p=sel.selectedOptions[0];if(!text)return;const id=d.id||crypto.randomUUID();if(!d.id)await dbUpdate('parking','items',id,{title:text.split('\n')[0].slice(0,100),text,source:'Command Center',kind:store.get('parkingKind18','business'),lane:'idea',createdAt:new Date().toISOString(),project:p.dataset.name||p.textContent,projectId:sel.value});await queueAdd({kind:'newchat',ref:id,title:text.slice(0,100),text,project:p.dataset.name||p.textContent,projectId:sel.value,when:'desk',deferUntilDesk:true,seat:p.dataset.seat||SEAT.primary});$('#sheet').hidden=true;render();};
 const cardSources24={
  command_work:['cc/chats-meta.json','chats'],command_personal:['cc/chats-meta.json','chats'],
  construction_todo:['wrapup/wrapup.html','wrap'],construction_week:['wrapup/wrapup.html','wrap'],construction_checkins:['boards/reports/items.json','db.reports.items'],construction_reports:['boards/reports/items.json','db.reports.items'],construction_leadtime:['boards/leadtime/items.json','lead'],service_leadtime:['boards/leadtime/items.json','lead'],
  service_jobs:['boards/maint/service-jobs.json','r18.maint/service-jobs.json'],service_agreements:['boards/maint/agreements.json','r18.maint/agreements.json'],service_materials:['boards/maint/parts.json','r18.maint/parts.json'],service_quotes:['boards/maint/quotes.json','r18.maint/quotes.json'],service_callbacks:['boards/maint/callbacks.json','r18.maint/callbacks.json'],
  sales_act:['boards/proposal/followups.json','followups'],sales_due:['boards/proposal/bids.json','bids'],sales_submitted:['boards/proposal/bids.json','bids'],sales_followups:['boards/proposal/followups.json','followups'],sales_jobs:['boards/proposal/jobs.json','db.proposal.jobs'],
  finance_pl:['boards/finance/pl_class.json','pl'],finance_ar:['boards/finance/ar-latest.json','ar'],finance_cash:['boards/finance/qbo/live.json','qbolive'],
  marketing_content:['boards/content/posts.json','db.content.posts'],marketing_ideas:['boards/content/ideas.json','db.content.ideas'],marketing_systems:['boards/content/findings.json','db.content.findings'],marketing_reviews:['boards/marketing/reviews.json','db.marketing.reviews'],
  permits_permits:['permits/desk-data.json','permits'],permits_insp:['permits/desk-data.json','permits'],permits_review:['permits/desk-data.json','permits'],permits_portals:['permits/desk-data.json','permits']
 };
 function sourceAge24(tab,page){
  const spec=cardSources24[tab+'_'+page];if(!spec)return '';
  let [path,key]=spec,record=mem[key],value=record?.v;
  if(key==='chats')value=value?.meta;
  let stamp=CCFeeds22.stamp(value);
  if(path==='wrapup/wrapup.html'){const match=WR.model?.date?.match(/Week of (\w+) (\d+).*?(20\d\d)/i);if(match){const time=Date.parse(match[1]+' '+match[2]+', '+match[3]);if(Number.isFinite(time))stamp=new Date(time).toISOString();}}
  if(!value&&!stamp)return '';
  const health=CCFeeds22.describe(path,value,stamp),failed=!!(value?.__stale||record?.v?.__stale);
  if(!health.stale&&!failed)return '';
  const date=health.asOf?dfmt(health.asOf,{month:'numeric',day:'numeric'}):'date unavailable';
  const reason=value?.__sourceFailure?.why||value?.__staleReason||(failed?'last refresh failed; last good data retained':'the source writer has not published within its cadence');
  return '<small class="source-age24" data-source24="'+esc(path)+'" title="'+esc(health.writer+'; '+reason+'; last-good source '+(health.asOf||'unknown'))+'">'+esc(path)+' · '+esc(date)+' · '+esc(health.writer||'Source writer')+' · '+esc(reason)+'</small>';
 }
 // Dashboard rows retain an exact item target; source counts are not action counts.
 window.CCCommandCounts=(tasks,total,email)=>{
  for(const [k,n] of Object.entries({command_today:total})){
    BADGE[k]=actionCounts[k]=n;window.CCBadges27?.counts.set(k,n);
  }
 };
 const dashboardRow=r=>`<button class="dashboard-row24${r.faded?' following18':''}" data-x="openItem24" data-due="${esc(r.due||r.dueDate||'')}" data-created="${esc(r.created||r.createdAt||r.received||r._at||r.date||'')}" data-event="${esc(r.eventText||'')}" data-tab="${esc(r.sec)}" data-s="${esc(r.sub)}" data-ref="${esc(r.ref||r.id||'')}"><b>${esc(r.t)}</b>${r.why?'<small>'+esc(r.why)+'</small>':''}${r.photos?.length&&window.CCPageViews31?CCPageViews31.photoStrip(r):''}${sourceAge24(r.sec,r.sub)}</button>`;
 const box=(id,title,rows,tab,s,extra='')=>`<details class="dashboard-box24 band24-${id}" data-fold24="today.${id}"${store.get('fold24.today.'+id,true)?' open':''}><summary>${title}</summary><div class="dashboard-scroll24">${rows.map(dashboardRow).join('')||(!extra?'<p class="hint">Nothing needs you here.</p>':'')}${extra}</div><footer>${id==='calendar'?'<a class="btn" href="https://outlook.office.com/calendar/view/day" target="_blank" rel="noopener">Open Calendar</a>':routeButton('Open '+(TABS[tab]?.find(([key])=>key===s)?.[1]||names18[tab]||tab),tab,s)}</footer></details>`;
 const systemMap24=new Map(),eventMap24=new Map();
 async function queueReview43(queue){
  const checks=(await dbLoad('cc','incidents-feed',2).catch(()=>null))?.checks43,done=new Set(checks?.resolvedQueue||[]);
  return docsOf(queue).filter(r=>['needs you','error'].includes(r.status)&&!done.has(r.id)).map(r=>({...r,checkedAt:checks?.checked}));
 }
 const approving=new Set();
 const failureTime=r=>r.failedAt||(r.source==='dayplan'?r.firstSeen:r.lastSeen);
 const incidentTime=value=>{
  const d=new Date(value);
  return Number.isFinite(+d)?d.toLocaleString('en-US',{timeZone:'America/Los_Angeles',weekday:'short',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}).replaceAll(',',''):'unavailable';
 };
 const repairFacts=r=>{
  const state=r.repair||{},record=r.incident;
  if(!record&&!r.approved)return '';
  return CCUI.bubbles([{text:record?'Failed '+incidentTime(failureTime(record)):''},{text:'Last checked '+incidentTime(state.checkedAt||record?.checkedAt||r.checkedAt)},{text:state.status==='Fixed'?'Already recovered':'Current',tone:state.status==='Fixed'?'good':'plain'},{text:state.status|| (r.approved?'Approved':''),tone:state.status==='Fixed'?'good':state.status==="Couldn't fix"?'bad':'amber'},{text:state.reason,tone:'plain'}],true);
 };
 async function approveRepair(r,b){
  if(!owner()||r.open||approving.has(r.ref))return;
  approving.add(r.ref);b.disabled=true;
  try{
   const failure=r.incident?failureTime(r.incident):r.failure||new Date().toISOString();
   await dbWrite('cc','repair-approvals',(docs,at)=>{
    const current=docs[r.ref];
    if(current?.failure===failure&&current.request!==r.repair?.request)return;
    docs[r.ref]={failure,review:!r.incident,request:crypto.randomUUID(),at,by:CCProfiles.email};
   });
   r.approved=r.open=true;r.repair=null;
   b.closest('article').querySelector('[data-repair-status]').innerHTML=repairFacts(r);
  }catch(e){b.disabled=false;throw e}finally{approving.delete(r.ref)}
 }
 let incidentTimer;
 V.command_incidents=async()=>{
  clearTimeout(incidentTimer);
  incidentTimer=setTimeout(()=>{if(owner()&&cur.tab==='command'&&sub()==='incidents')render()},20000);
  const [approvals,results]=await Promise.all(['repair-approvals','repair-results'].map(col=>dbLoad('cc',col,0).catch(e=>{if(missing(e))return {docs:{}};throw e})));

  const [incidents,findings,queue,chatStatus]=await Promise.all([L.incidents(),review1204(),L.queue(),boardRead18('cc/chat-status24.json').catch(()=>({}))]);
  const rows=[...incidents.filter(r=>r.status==='needs-tom').map(r=>({ref:r.id,t:r.subject||r.system,why:r.cause||r.proposedFix||'Review the proposed repair',incident:r})),...docsOf(findings).filter(r=>['needs-tom','proposed','pending'].includes(r.status)).map(r=>({ref:r.id,t:r.title||r.subject,why:r.summary||r.text||'',finding:r})),...(await queueReview43(queue)).map(r=>({checkedAt:r.checkedAt,ref:r.id,t:r.title,why:r.text||'',project:r.project||r.proj}))];
  for(const [seat,status] of Object.entries(chatStatus.seats||{}))if(!status.ok)rows.push({ref:seat,t:'Sign in to Claude: '+seat,why:status.action||'Renew the stored Claude sign-in',session:seat});
  for(const r of rows){
   const approval=approvals?.docs?.[r.ref],state=results?.docs?.[r.ref];
   const failure=r.failure=r.incident?failureTime(r.incident):approval?.failure||r.checkedAt;
   r.approved=approval?.failure===failure&&!!approval;
   if(state&&state.failure===failure&&(!r.approved||state.request===approval.request))r.repair=state;
   r.open=r.approved&&r.repair?.status!=="Couldn't fix";
  }
  const recovered=rows.filter(r=>r.repair?.status==='Fixed');
  const visible=rows.filter(r=>r.repair?.status!=='Fixed').filter(r=>{const d=uiDecisions24.docs?.[sunkKey(r.ref)];return !d||d.action!=='dismiss'&&!(d.action==='snooze'&&Date.parse(d.until)>Date.now());});
  const incidentKeys=new Set();
  for(let i=0;i<visible.length;i++){
    const r=visible[i];
    r.t=String(r.t||'').split(/\s+\u00b7\s+(?=\d+\/\d+|PC:)/i)[0].trim();
    const key=r.t.toLowerCase().replace(/^workbook totals did not reconcile to the dated.*$/,'workbook totals did not reconcile').replace(/\s+/g,' ').replace(/older than (\d+) business(?: days?)?.*$/,'older than $1 business days');
    if(incidentKeys.has(key))visible.splice(i--,1);else incidentKeys.add(key);
  }
  BADGE.command_incidents=actionCounts.command_incidents=visible.length;
  return '<h2>Incidents</h2>'+(visible.map(r=>systemCard24(r).replace('Fix it','Approve fix').replace('Dismiss','Not now').replace('Open source','Open chat')).join('')||'<p class="empty">Nothing needs you.</p>')+(recovered.length?'<details><summary>Already recovered</summary>'+recovered.map(r=>'<h3>'+esc(r.incident?incidentName(r.incident):'Review')+'</h3>'+repairFacts(r)).join('')+'</details>':'');
 };
 const jobNames={
  'field-knowledge-sync':'Field knowledge update','todo-done-check-judgment':'Completed task review','reply-drafts-morning':'Reply review','reply-drafts-midday':'Reply review','reply-drafts-evening':'Reply review',
  'permit-check':'Permit status check','sop-sync':'Procedure update','pe-drift':'Project changes check','payroll-refresh':'Payroll check','wrapup-mon-wed':'Wrap-up check','bid-refresh':'Bid refresh','bidboard-builder':'Bid board update','field-knowledge-delta':'Field changes check','bid-refresh-evening':'Bid refresh','lucas-filing':'Filing review','content-nightly':'Marketing update','folder-manual-watch':'Folder check','systems-review':'Systems review','ideas-judgment-r27':'Ideas review','site-check-chrome':'Website check','pricer':'Pricing update','Power Automate':'Microsoft workflow check','leadtime/status.json':'Materials refresh','finance/scorecard/status.json':'Financial report refresh'
 };
 function incidentName(r){
  const shift=r.id?.match(/^watch43-(morning|midday|evening)-/)?.[1];
  const label=jobNames[r.system]||'System check';
  return shift?shift[0].toUpperCase()+shift.slice(1)+' '+label[0].toLowerCase()+label.slice(1):label;
 }
 function systemCard24(r){
  systemMap24.set(r.ref,r);
  const record=r.incident,pc=['leadtime/status.json','finance/scorecard/status.json'].includes(record?.system);
  const name=record?incidentName(record):r.session?'Chat session expired':r.finding?'Review requested':'Task needs review';
  const missed=record?.source==='dayplan'&&/no .*receipt|never reported/i.test([record.summary,record.cause].join(' '));
  const time=record?new Date(failureTime(record)).toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'}):'';
  const flow=/mail actions/i.test([r.t,r.why,record?.summary].join(' '))&&/403/.test([r.t,r.why,record?.summary].join(' '));
  const what=flow?'Power Automate denied read access to the Assistant – Mail actions flow definition.':missed?'It was due at '+time+' and never reported back.':r.session?'Chat access expired.':name+' did not finish successfully.';
  const impact=flow?'The board cannot verify how the live flow formats messages and quoted replies.':r.session?'New chat messages may be missing.':record?.source==='dayplan'?'The last confirmed update is still in use.':'This item still needs a decision.';
  const action=r.session?'Open the recovery steps.':pc?'Approve fix checks for a newer result and runs the PC task once if needed.':'Approve fix asks the next shift to check the result and repair the failure.';
  return `<article class="card" data-item24="${esc(r.ref)}"><div class="t">${esc(name)}</div><p>${esc(what)}</p><p>${esc(impact)}</p><p>${esc(action)}</p><div data-repair-status>${repairFacts(r)}</div><details><summary>Details</summary><p>${esc([r.t,r.why,record?.summary,record?.tried].filter(Boolean).join(' · '))}</p></details><div class="acts">${['fix','dismiss','snooze','source'].map(a=>button({fix:r.session?'Re-login steps':'Fix it',dismiss:'Dismiss',snooze:'Snooze',source:'Open source'}[a],'system24',`data-ref="${esc(r.ref)}" data-action="${a}" ${a==='fix'&&r.open?'disabled':''}`,a==='fix')).join('')}</div></article>`;}
 X.system24=async(d,b)=>{const r=systemMap24.get(d.ref);if(!r)return;if(d.action==='source')return window.open(r.incident?.link||r.finding?.url||'https://claude.ai/','_blank','noopener');if(d.action==='fix'){if(r.session)return sheet('<h2>Refresh '+esc(r.session)+'</h2><ol><li>Sign in to claude.ai as '+esc(r.session)+'.</li><li>In that tab, use Developer tools > Application > Cookies > https://claude.ai to copy sessionKey and the organization UUID from an /api/organizations/ request.</li><li>Run <code>&amp; C:\OmniAgent\command-center24\save-claude-session24.ps1 -Seat '+esc(r.session)+'</code>. Paste the session only into its hidden prompt.</li><li>Use Refresh chats. No credential is saved in the repo or printed.</li></ol>');if(cur.tab==='command'&&sub()==='incidents')return approveRepair(r,b);
 await qAdd('fix',r.ref,r.t,r.why+'\nSource context:\n'+JSON.stringify(r.incident||r.finding||r)+'\nRead-only on BuildOps and QBO. Never send email; drafts only.',{proj:r.project||'Org Instructions'});}else await dbUpdate('cc','ui-decisions24',sunkKey(r.ref),{action:d.action,until:d.action==='snooze'?new Date(Date.now()+864e5).toISOString():null});window.CCRouteCache33?.invalidate();await render();};
 X.openItem24=d=>{if(eventMap24.has(d.ref))return window.open(eventMap24.get(d.ref),'_blank','noopener');if(d.ref==='jobsite-attention')window.__jobsiteAttention23=true;window.__item24=d.ref;window.__itemTitle57=d.title||'';go(d.tab,d.s);};
 const needsCache57=new Map();
 async function needs24(){
  const rows=[],today=todayYMD(),restore=CCRestore27;
  let sourceIndex=0;const problems=[];
  const record=(sec,sub,r,t,why,ref)=>({sec,sub,ref:String(ref??r.id??r.key??t),t:String(t||'Item needs review'),why,due:r.due||r.expires||r.date||'',created:r.createdAt||r.foundAt||r.date,key:sec+':'+String(ref??r.id??r.key??t)});
  const add=(...args)=>rows.push(record(...args));
  const sourceNames=['Dispatch','Operating to-dos','Field reports','Visit reports','Daily check-ins','Quote approvals','Warranty callbacks','Maintenance materials','Service jobs','Material alerts','Permits and inspections','Bid decisions','Content approvals','Site checks','Review requests','Marketing systems','Marketing ideas','Plan actions','Purchase flags','Invoice and bill aging','Book balances'];
  const run=async fn=>{const slot=sourceIndex++,list=[],epoch=CCProfiles.epoch;try{await fn((...args)=>list.push(record(...args)));needsCache57.set(slot,{epoch,rows:list});rows.push(...list);}catch(error){const saved=needsCache57.get(slot);if(saved?.epoch===epoch)rows.push(...saved.rows);if(error&&typeof error==='object')error.failedAt60??=Date.now();problems.push({name:sourceNames[slot]||'Action items',error});}};
  const active=d=>d&&(d.action==='dismiss'||d.action==='snooze'&&Date.parse(d.until)>Date.now());
  await Promise.all([
   run(async(add)=>{const [f,state]=await Promise.all([opsRead21('dispatch/week.json'),dbLoad('cc','dispatch-state27',0)]);for(const r of f.visits||[])if(!restore.closed(r)&&r.scheduled_local?.slice(0,10)===today&&!active(state.docs?.[r.id])&&(!r.people?.length||r.scheduled_end_local&&Date.parse(r.scheduled_end_local)<Date.now()&&!r.end)){
    const sec=CCOperations21.inFamily(r.department,'Construction')?'construction':CCOperations21.inFamily(r.department,'Service')?'service':null;
    if(sec)add(sec,sec==='service'?'dispatch':'week',r,restore.visitLabel(r),!r.people?.length?'Visit has no assigned worker':'Visit has passed its scheduled end without a finish');}}),
   run(async(add)=>{const m=await wrapModel();for(const r of m?.actions||[])if(restore.actionOwner(r,restore.person(CCProfiles.profile,CCProfiles.email))&&!/done/i.test(r.opsState24?.status||'')&&!isSunk(wKey(r)))add('construction','todo',r,r.text,'Operating to-do needs action',r.id||wKey(r));}),
   run(async(add)=>{const [f,state]=await Promise.all([L.field(),dbLoad('cc','field-decisions27',0)]);reportRows(f.reports||[],'construction','field',r=>r.job_no||r.job,state.docs||{},add);}),
   run(async(add)=>{const index=await L.serviceIndex17();for(const [sec,sub,kind] of [['construction','visits','construction'],['service','reports','service'],['service','maintenance','maintenance']])reportRows((index.reports||[]).filter(r=>reportJob17(r,index)?.jobType===kind),sec,sub,r=>r.jobId,{},add);}),
   run(async(add)=>{const [messages,state]=await Promise.all([L.checkins(),dbLoad('cc','field-actions',0)]),latest=new Map(),subjects=new Set();for(const m of messages.filter(m=>Date.parse(m.receivedDateTime)>Date.now()-3*864e5).sort((a,b)=>String(b.receivedDateTime).localeCompare(String(a.receivedDateTime)))){
    if(subjects.has(m.subject))continue;subjects.add(m.subject);let flagged=0;
    for(const r of parseCheckins(m)){const needs=!!(r.flags?.length||r.missing||r.needsTom),id=String(m.id||m.receivedDateTime)+'-'+flagged;if(needs)flagged++;if(!latest.has(r.title))latest.set(r.title,{r,needs,id});}}
    for(const {r,needs,id} of latest.values())if(needs&&state.docs?.[id]?.status!=='done')add('construction','checkins',r,r.title,'Daily check-in reports an issue',id);}),
   run(async(add)=>{const f=await boardRead18('maint/quotes.json');for(const r of CCMaint.docs(f).filter(CCMaint.awaitingApproval))add('service','quotes',r,r.title||r.job||r.quote_no,'Quote needs approval');}),
   run(async(add)=>{const [f,state]=await Promise.all([boardRead18('maint/callbacks.json'),dbLoad('cc','callback-decisions27',0)]);for(const r of CCMaint.docs(f))if(!restore.closed(r)&&!active(state.docs?.[r.id]))add('service','callbacks',r,r.title||r.job||r.customer,'Open warranty callback needs action');}),
   run(async(add)=>{const m=await maint18(),parts=CCMaint.parts(m.trips,m.parts,today);for(const r of parts===null?m.trips.filter(r=>r.needsOrder):parts.filter(r=>!r.annual))add('service','materials',r,r.title||r.item||r.part||r.agreement,'Parts need ordering',r.id||r.itemId||r.tripId);for(const r of m.agreements.filter(r=>r.noTripsEver))add('service','agreements',r,r.title||r.name||r.customer,'Agreement has no visits');}),
   run(async(add)=>{const f=await boardRead18('maint/service-jobs.json');for(const r of CCMaint.docs(f))if(!restore.closed(r)&&(r.needsTom||r.flags?.length))add('service','jobs',r,r.title||r.name||r.job_name,'Service job needs a decision');}),
   run(async(add)=>{const [f,alerts]=await Promise.all([L.lead(),L.leadAlerts()]);for(const sec of ['construction','service']){const list=leadTimes.rowsFrom(f,sec),byId=new Map(list.map(r=>[r.id,r]));for(const alert of leadTimes.alertsFor(list,alerts).filter(a=>['red','amber'].includes(a.severity))){const r=byId.get(alert.itemId);if(r&&!restore.leadQuiet?.(r,today))add(sec,'materials',r,[r.job,r.item].filter(Boolean).join(' · '),alert.message||alert.reason||'Material needs attention',alert.itemId);}}}),
   run(async(add)=>{const m=window.CCPermits56?await CCPermits56.model():await cPermits();for(const r of m.permits||[])if(r.open&&r.flags?.length||/review|correction|resubmi/i.test([r.portalStatus,r.stage,r.lastChangeNote].join(' ')))add('permits','permits',r,r.project||r.permitNumber,'Permit needs review or correction');for(const r of m.insp||[])if(/required|scheduled|failed/i.test(r.status||''))add('permits','insp',r,r.project||r.type,'Inspection '+r.status,r.id);}),
   run(async(add)=>{const f=await liveBidFolders12();for(const [sub,list] of [['mightbid',f.maybe],['hold',f.hold]])for(const r of list||[])if(!isSunk('bid_'+r.id))add('sales',sub,r,bName(r),sub==='hold'?'Bid is on hold and needs review':'Bid needs a bid-or-pass decision');}),
   run(async(add)=>{for(const r of contentWaitingTom12(await mPosts()))add('marketing','content',r,r.title||r.channel,'Content needs approval');}),
   run(async(add)=>{for(const r of docsOf(await L.site()).filter(r=>r.needsTom&&!CCLayout21.systemFinished(r)))add('marketing','site',r,r.title||r.summary||'Site check','Site check needs a decision');}),
   run(async(add)=>{for(const r of (await mRev()).reviews||[])if(r.status==='proposed'&&!isSunk('rev_'+r.id))add('marketing','reviews',r,r.title||r.job||r.customer,'Review request needs approval');}),
   run(async(add)=>{for(const r of docsOf(await review1204()).filter(reviewWaiting1204))if(!CCLayout21.systemFinished(r)&&/marketing|brand|website|social|content/i.test([r.area,r.title,r.source].join(' ')))add('marketing','systems',r,r.title||r.subject,'System needs a decision');}),
   run(async(add)=>{for(const r of docsOf(await dbLoad('content','ideas',0)))if((r.needsTom||r.status==='question')&&!CCLayout21.systemFinished(r))add('marketing','ideas',r,r.title||r.text,'Marketing idea needs a decision');}),
   run(async(add)=>{const f=await L.plan();for(const [i,r] of (f.getReady||[]).entries())if(/tom/i.test(r[1])&&r[2]<today)add('finance','plan',{due:r[2]},r[0],'Plan action is overdue','plan-'+i);}),
   run(async(add)=>{const f=await spendLoad();for(const sec of ['construction','service']){const d=OmniSpend.department(f,sec==='construction'?'Construction':'Service');for(const r of [...d.flags,...d.unassigned.flags])add(sec,'materials',r,r.title||r.job||r.item||'Purchase review',r.reason||r.why||'Purchase needs review',r.id||r.key||r.title);}}),
   run(async(add)=>{const q=await L.qbo();for(const r of q.ar?.customers||[])if(r.over60>0)add('finance','ar',r,r.name||r.customer,'Customer has invoices over 60 days late');for(const r of q.ap?.vendors||[])if(r.over30>0)add('finance','ar',r,r.name||r.vendor,'Vendor has bills over 30 days late','vendor-'+(r.id||r.name||r.vendor));}),
   run(async(add)=>{const f=await spJSON(board('finance/qbo/bank-accounts26.json'));for(const r of f.accounts||[])if(r.Active!==false&&Number.isFinite(r.CurrentBalance)&&r.CurrentBalance<0)add('finance','cash',r,r.Name||r.name||'Account balance','Account book balance is below zero',r.Id||r.id||r.Name);})
  ]);
  function reportRows(list,sec,sub,group,decisions={},emit=add){
   const seen=new Set(store.get('viewed27.'+encodeURIComponent(CCOwner22.boardIdentity())+'.'+sec+'.'+sub+'.ids',[])),latest=new Map();
   for(const r of [...list].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.id||'').localeCompare(String(a.id||''))))if(!latest.has(String(group(r))))latest.set(String(group(r)),r);
   for(const r of latest.values()){const id=restore.reportKey(r);if(Date.parse(r.date)>=Date.parse(today)-10*864e5&&!seen.has(id)&&!active(decisions[id]))emit(sec,sub,r,r.title||r.jobName||r.job||r.job_no||'New report','New report needs review',id);}
  }
  window.CCNeeds57.failures=problems;
  return core.unique(rows);
 }
 async function salesActions24(bids,follow){
  bids=bids||await L.bids();follow=follow||await L.followups();
  const records=core.salesNeeds(bids,todayYMD()),followRecords=fuLists(docsOf(follow),'Tom').due.filter(r=>core.open(r));
  const meta=await dbLoad('proposal','meta',5).catch(()=>({docs:{}})),raw=meta.docs?.status?.tom?.alerts||[],all=docsOf(bids);
  const decisions=raw.map((text,index)=>({...CCSalesRestore22.parse(text),sourceText:text,index})).filter(r=>{
   if(r.kind==='bad'||/\b(?:Lucas|Jack|Josh|Tim) to\b/i.test(r.sourceText)&&!/\bTom to\b/i.test(r.sourceText))return false;
   if(r.kind!=='new'&&!/\bTom\b|decide|approve|confirm|bid or pass|pick/i.test(r.sourceText))return false;
   const tokens=sentToks(r.title),matches=all.filter(b=>tokens.length&&tokens.filter(t=>sentToks(bName(b)).includes(t)).length>=Math.min(2,tokens.length)),bid=matches.find(b=>b.section!=='archived'&&b._sent)||matches.find(b=>b._sent)||matches[0];
   return !(bid?._sent&&!/revision|change|clarif|approve/i.test(r.sourceText));
  });
  const rows=[...records.map(b=>({sec:'sales',sub:'due',ref:b.id,t:bName(b),why:b.due||b.status,key:'sales:'+b.id})),...followRecords.map(r=>({sec:'sales',sub:'followups',ref:r.id,t:r.job||r.quote_no||r.id,why:'Follow-up due '+r.next_date,key:'followup:'+r.id})),...decisions.map(r=>({sec:'sales',sub:'act',ref:'meta24-'+r.index,t:r.title,why:r.doit,key:'sales-meta:'+r.title}))];
  actionCounts.sales_act=rows.length;actionCounts.sales_due=records.length;actionCounts.sales_followups=followRecords.length;
  return {records,followRecords,decisions,rows};
 }
 V.sales_act=async()=>{
  if(!owner())return original.sales_act();
  const state=await salesActions24(),ch=await L.chats().catch(()=>({chats:[]}));
  const cards=state.records.map(b=>sBidCard(b,ch.chats.find(r=>nrm(r[1])===nrm(bName(b)))?.[0]||'','Needs Tom today','pend')).join('')+state.followRecords.map(r=>fuCard(r,'Tom')).join('')+state.decisions.map(r=>systemCard24({ref:'meta24-'+r.index,t:r.title,why:r.doit,project:'Proposal Engine',finding:{title:r.title,text:r.what,sourceText:r.sourceText}})).join('');
  return leadDrawer18('construction',fold('sales-needs24','Needs you ('+state.rows.length+')',cards||'<p>No Sales decisions due today.</p>'));
 };
 V.command_today=async()=>{
  if(!owner())return original.command_today();
  const failures=[];const load=(name,fn,fallback)=>Promise.resolve().then(fn).catch(e=>{if(e&&typeof e==='object')e.failedAt60??=Date.now();failures.push({name,error:e});return fallback;});
  const [glance,needs,calendar,chats,ideas,jobsite,lead,alerts,bids,queue,todos,inbox,chatStatus,incidents,findings,wrap,follow,personal]=await Promise.all([
   load('Today actions',()=>glance6(),[]),load('Needs you',()=>needs24(),[]),load('Calendar',()=>L.calendar(),{value:[]}),load('Work chats',()=>workItems(false),[]),load('Ideas',()=>dbLoad('parking','items'),{docs:{}}),load('Job pages',()=>boardRead18('jobsite/needs.json'),{}),load('Lead times',()=>L.lead(),null),load('Lead alerts',()=>L.leadAlerts(),{}),load('Sales',()=>L.bids(),{}),load('Systems',()=>L.queue(),{docs:{}}),load('To Do',async()=>{const l=await mainList();return l?(await L.tasks(l.id)).value||[]:[];},[]),load('Email',()=>L.inboxFull(),{value:[]}),load('Chat sessions',()=>boardRead18('cc/chat-status24.json'),{}),load('Incidents',()=>L.incidents(),[]),load('Systems findings',()=>review1204(),{docs:{}}),load('Wrap-up',()=>wrapModel(),null),load('Sales follow-ups',()=>L.followups(),{docs:{}}),load('Personal chats',()=>workItems(true),[])]);
  failures.push(...(window.CCNeeds57.failures||[]));
  const sources=await taskSources(),taskItems=todos.filter(core.open).map(t=>taskInfo(t,sources));
  const taskRows=todos.filter(t=>core.open(t)&&!sources.ideas.has(t.id)).map(t=>({sec:'command',sub:'todo',ref:t.id,t:t.title,key:'todo:'+t.id,lvl:String(t.dueDateTime?.dateTime||'').slice(0,10)<todayYMD()?'late':'today'}));
  const replyState=await dbLoad('cc','replyq',2).catch(()=>({docs:{}})),replyByIm=new Map(docsOf(replyState).map(r=>[r.imid,r]));
  const byThread=new Map();for(const m of core.latestInbox(inbox.value||[]).filter(m=>CCUI.actionable(m)&&core.mailNeedsAction(m,replyByIm.get(m.internetMessageId)||{}))){const key=m.id;if(!byThread.has(key))byThread.set(key,{sec:'command',sub:'email',ref:m.id,created:m.receivedDateTime,eventText:[m.subject,m.bodyPreview].join(' '),t:m.subject||'(no subject)',why:'Review or reply to '+(m.from?.emailAddress?.name||'sender'),key:'email:'+key,lvl:'needs-you'});}
  const emailRows=[...byThread.values()];
  const wrapRows=wrap?wMine(wrap).filter(a=>!isSunk(wKey(a))).map(a=>({...a,deadline:core.wrapDue(a.due,todayYMD())})).filter(a=>a.deadline&&a.deadline<=todayYMD()||/TODAY|URGENT|OVERDUE/.test(a.due)).map(a=>({sec:'construction',sub:'todo',ref:a.id||a.text,t:a.text,key:'wrap:'+wKey(a),why:a.due,lvl:a.deadline&&a.deadline<todayYMD()?'late':a.deadline===todayYMD()?'today':'needs-you'})):[];
  const items=core.unique([...glance.filter(r=>r.sec==='finance'||r.sec==='construction'&&r.sub==='checkins').map(r=>({...r,ref:r.id||r.ref||r.t})),...needs,...taskRows,...emailRows,...wrapRows]);
  const actions=items.filter(r=>['late','today','hold'].includes(r.lvl));
  const department=needs;
  for(const area of ['construction','service','permits','finance','marketing'])actionCounts[area+'_'+(area==='permits'?'permits':'act')]=needs.filter(r=>r.sec===area).length;
  const pending=await queueReview43(queue),systems=pending.map(r=>({sec:'command',sub:'work',ref:r.ref||r.id,t:r.title||'Claude needs your decision',why:r.text||''}));
  for(const r of incidents.filter(r=>r.status==='needs-tom'))systems.push({sec:'command',sub:'today',ref:r.id,t:incidentName(r),why:'Approval needed',incident:r});
  for(const r of docsOf(findings).filter(r=>['needs-tom','proposed','pending'].includes(r.status)))systems.push({sec:'command',sub:'today',ref:r.id,t:r.title||r.subject||'System finding',why:r.summary||r.text||'',finding:r});
  for(const [seat,status] of Object.entries(chatStatus.seats||{}))if(!status.ok)systems.push({sec:'command',sub:'today',ref:seat,t:'Sign in to Claude: '+seat,why:status.action||'Refresh the stored Claude session for this seat',session:seat});
  const decisions=uiDecisions24;
  for(let i=systems.length-1;i>=0;i--){const d=decisions.docs?.[sunkKey(systems[i].ref)];if(d&&(d.action==='dismiss'||d.action==='snooze'&&Date.parse(d.until)>Date.now()))systems.splice(i,1);}
  const personalRows=personal.filter(core.needsChat).map(w=>({sec:'command',sub:'personal',ref:w.id,t:w.n,why:w.p,key:'chat:'+w.id}));
  const chatRows=chats.filter(core.needsChat).map(w=>({sec:'command',sub:'work',ref:w.id,t:w.n,why:w.p,key:'chat:'+w.id}));
  BADGE.command_today=core.unique([...actions,...department,...chatRows,...personalRows,...emailRows,...systems,...wrapRows]).length;
  actionCounts.command_today=BADGE.command_today;actionCounts.command_email=emailRows.length;actionCounts.command_work=chatRows.length;actionCounts.command_personal=personalRows.length;actionCounts.command_todo=taskRows.length;
  eventMap24.clear();for(const e of calendar.value||[])if(e.webLink)eventMap24.set(e.id,e.webLink);
  const events=(calendar.value||[]).filter(e=>evOn(e,todayYMD())).sort((a,b)=>Number(following18(a))-Number(following18(b))||String(a.start.dateTime).localeCompare(String(b.start.dateTime))).map(e=>({sec:'command',sub:'today',ref:e.id,t:e.subject,why:e.isAllDay?'All day':time(utc(e.start.dateTime)),faded:following18(e)}));
  const leadRows=[];if(lead)for(const dept of ['construction','service']){const groups=new Map(),rows=leadTimes.rowsFrom(lead,dept),byId=new Map(rows.map(r=>[r.id,r]));for(const a of leadTimes.alertsFor(rows,alerts)){if(!['red','amber'].includes(a.severity))continue;const r=byId.get(a.itemId);if(!r)continue;const job=r.job||'Unassigned',g=groups.get(job)||{sec:dept,sub:'leadtime',ref:r.id,t:job,red:false,n:0};g.red||=a.severity==='red';g.alert=a.message||a.text||a.reason||[r.item,r.status,r.orderedAt?'ordered '+r.orderedAt:''].filter(Boolean).join(' ');g.n++;groups.set(job,g);}leadRows.push(...[...groups.values()].sort((a,b)=>Number(b.red)-Number(a.red)).map(g=>({...g,why:g.alert})));}
  if(lead)for(const area of ['construction','service'])actionCounts[area+'_leadtime']=new Set(leadTimes.alertsFor(leadTimes.rowsFrom(lead,area),alerts).filter(r=>['red','amber'].includes(r.severity)).map(r=>r.itemId)).size;
  const saleState=await salesActions24(bids,follow),saleRows=saleState.rows;BADGE.sales_act=saleRows.length;
  BADGE.command_today=actionCounts.command_today=core.unique([...actions,...department,...chatRows,...personalRows,...emailRows,...systems,...wrapRows,...saleRows]).length+(Number(jobsite.count)||0);
  const bidRows=docsOf(bids).filter(b=>openBid1204(b)&&due1204(b.due)&&due1204(b.due)<=days1204(todayYMD(),7)).map(b=>({sec:'sales',sub:'due',ref:b.id,t:bName(b),due:due1204(b.due),created:b.createdAt||b._at,why:[b.estimator,b.due,due1204(b.due)<todayYMD()?'Bid past due · no proposal sent':''].filter(Boolean).filter(Boolean).join(' - ')}));
  const fieldRows=items.filter(r=>r.lvl==='hold'&&r.sec==='construction'&&r.due&&r.due>=todayYMD()&&r.due<=days1204(todayYMD(),1));
  actionCounts.command_incidents=systems.length;
  const ideaRows=docsOf(ideas).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,4).map(r=>({sec:'ideas',sub:'parking',ref:r.id,t:r.title||r.text,why:r.source}));
  window.CCNeeds57.sources=core.unique([...needs,...emailRows,...chatRows,...personalRows,...systems.map(r=>({...r,sub:'incidents'})),...wrapRows,...saleRows,...taskRows.filter(r=>{const task=taskItems.find(t=>t.id===r.ref);return task&&!task.idea&&task.due&&task.due<=todayYMD();})]);
  const selected=(sec,s)=>items.filter(r=>r.sec===sec&&(!s||r.sub===s));
  return '<div class="dashboard24" data-tasks="'+esc(JSON.stringify(taskItems))+'">'+box('plate','On my plate',core.unique([...actions.filter(r=>r.lvl==='today'||r.lvl==='late'&&r.sec==='command'&&r.sub==='todo'),...wrapRows,...personalRows,...needs.filter(r=>['construction','marketing'].includes(r.sec)&&r.lvl==='needs-you')]),'command','todo')
   +box('calendar','Calendar today',events,'command','today')+box('email','Email needing reply',emailRows,'command','email')+box('chats','Work chats waiting on Tom',chatRows,'command','work')+box('todo','To Do due / late',taskRows,'command','todo')
   +box('bids','Bids due '+bidRows.filter(r=>/\bTom\b|tcm@/i.test(r.why)).length+'/'+bidRows.filter(r=>!/\bTom\b|tcm@/i.test(r.why)).length,bidRows,'sales','due')+box('hold','Field holding things up',fieldRows,'construction','field')+box('permits','Permits and inspections',selected('permits'),'permits','insp')+box('lead','Lead time alerts',leadRows,'construction','leadtime')
   +box('construction','Construction needs you',selected('construction'),'construction','act')+box('service','Service needs you',selected('service'),'service','act')+box('sales','Sales needs you',saleRows,'sales','act')+box('marketing','Marketing needs you',selected('marketing'),'marketing','act')+box('finance','Finance needs you',selected('finance'),'finance','act')
   +box('incidents','Incidents needing OK',systems.map(r=>({...r,sec:'command',sub:'incidents'})),'command','incidents')+(jobsite.count>0?box('jobsite','Job pages waiting',[{sec:'tools',sub:'qr',t:jobsite.count+' files waiting for approval',ref:'jobsite-attention'}],'tools','qr'):'')
   +sourceFailures60(failures)+'</div>'+await L.mailStats().then(mailAvgKpis).catch(()=>'<p class="hint">Email statistics could not refresh.</p>');
 };
 async function wrapTables24(pattern){
  await wrapModel();const doc=new DOMParser().parseFromString(WR.src||'','text/html'),heads=[...doc.querySelectorAll('td')].filter(n=>/border-left:\s*8px solid #39FF14/i.test(n.getAttribute('style')||'')),tables=new Set(heads.map(n=>n.closest('table')));
  return heads.filter(n=>pattern.test(wT(n.textContent))).map(h=>{let body='',node=h.closest('table').nextElementSibling;while(node&&!tables.has(node)){const copy=node.cloneNode(true);for(const el of [copy,...copy.querySelectorAll('*')])for(const a of [...el.attributes])if(['style','width','height','align','bgcolor'].includes(a.name))el.removeAttribute(a.name);body+=copy.outerHTML;node=node.nextElementSibling;}const name=wT(h.textContent),key=name.toLowerCase().replace(/[^a-z]+/g,'-');return fold('wrap-table24.'+key,esc(WTITLE(name)),'<div class="tbl wrap-table24" data-wrap-section18="'+esc(key)+'">'+sanitize(body)+'</div>');}).join('');
 }
 V.construction_week=async()=>weekMatrix21(await opsRead21('dispatch/week.json'),'Construction')+'<h2>This week</h2>'+await wrapTables24(/NEXT WEEK|WHO IS WHERE|COMING UP|SITE READINESS|HEADS UP/)+(owner()?'<p><a class="btn" href="https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/'+enc(ROOT+'/wrapup/wrapup.html')+'" target="_blank" rel="noopener">Full wrap-up</a></p>':'');
 V.construction_leadtime=async()=>await groupedLead18('construction')+await wrapTables24(/ORDERS|EQUIPMENT|LEAD TIMES/);
 V.permits_permits=async()=>await safe18('construction_permits')+await wrapTables24(/^PERMITS$/);
 const todoViewBefore=V.command_todo;V.command_todo=async()=>{
  if(!owner())return todoViewBefore();
  const lists=(await L.lists()).value||[],list=await mainList();if(!list)return '<p>No To Do list returned.</p>';
  const tasks=(await L.tasks(list.id)).value||[],my=tasks.filter(t=>core.open(t)&&!otherAction18(t.title));
  const saved=mem['tasks.'+list.id];const htmlFor=async(rows,controls=true)=>{mem['tasks.'+list.id]={v:{value:rows},t:Date.now()};try{
    const doc=new DOMParser().parseFromString(await todoView(list,[list],null),'text/html');
    const byId=new Map(rows.map(task=>[String(task.id),task]));
    [...doc.querySelectorAll('.card.todo')].forEach(card=>{
      const id=card.querySelector('.check')?.getAttribute('onclick')?.match(/,'([^']+)'\)$/)?.[1];
      const task=byId.get(id);if(!task)return;
      card.classList.replace('bad','warn');
      const due=task.dueDateTime?.dateTime?.slice(0,10)||'';
      const actions=doc.createElement('div');actions.className='acts todo-actions37';
      const date=doc.createElement('input');date.type='date';date.setAttribute('value',due);date.dataset.td=task.id;date.setAttribute('aria-label','Due date for '+task.title);actions.append(date);
      const action=(label,name,extra={})=>{const button=doc.createElement('button');button.type='button';button.className='btn';button.textContent=label;button.dataset.x=name;button.dataset.list=list.id;button.dataset.id=task.id;for(const [key,value] of Object.entries(extra))button.dataset[key]=value;actions.append(button);};
      action('Set date','tdate');action('+1 day','tpush',{n:'1'});action('+1 week','tpush',{n:'7'});
      const details=doc.createElement('details');details.className='todo-details37';const summary=doc.createElement('summary');summary.textContent='Open task';details.append(summary);
      const title=doc.createElement('strong');title.textContent=task.title;details.append(title);
      if(task.body?.content){const body=doc.createElement('p');body.textContent=task.body.content;details.append(body);}
      if(due){const dueLine=doc.createElement('p');dueLine.textContent='Due '+dayS(due);details.append(dueLine);}
      const grow=card.querySelector('.grow')||card;
      grow.querySelectorAll(':scope>.s,:scope>.p').forEach(n=>n.remove());
      actions.insertAdjacentHTML('afterbegin',CCUI.bubbles([CCUI.dueFact(due),{text:task.importance==='high'?'High priority':'',tone:'amber'}],true));
      date.after(details);grow.append(actions);
    });
    doc.querySelectorAll('.kpis').forEach(n=>n.remove());
    if(!controls)doc.querySelectorAll('.addrow').forEach(n=>n.remove());return doc.body.innerHTML;
  }finally{if(saved)mem['tasks.'+list.id]=saved;else delete mem['tasks.'+list.id];}};
  const urgent=my.filter(t=>core.due(t,todayYMD())).sort((a,b)=>String(a.dueDateTime.dateTime).localeCompare(String(b.dueDateTime.dateTime))),upcoming=my.filter(t=>!core.due(t,todayYMD()));
  const kinds=await taskSources();
  const restored=(await dbLoad('cc','command-cleared',0).catch(()=>null))?.docs||{};
  BADGE.command_todo=actionCounts.command_todo=my.filter(t=>{
    const event=commandEvent(t.title,commandDay());
    return !kinds.ideas.has(t.id)&&(restored[t.id]?.undo||!restored[t.id]&&(!event||event>=commandDay()));
  }).length;const waiting=await waiting18(false),waitingTasks=waiting?(await L.tasks(waiting.id)).value||[]:[];
  return drawer18('waiting','Waiting on others',waitingTasks.filter(core.open).length,waiting?await todoView(waiting,lists,null):'<p>Nothing waiting.</p>',
    '<div class="kpis todo-summary37">'+kpi(urgent.filter(t=>t.dueDateTime?.dateTime?.slice(0,10)<todayYMD()).length,'Overdue','hot')+
    kpi(urgent.filter(t=>t.dueDateTime?.dateTime?.slice(0,10)===todayYMD()).length,'Due today')+
    kpi(my.length,'Open')+kpi(esc(list.displayName),'List')+'</div>'+
    fold('todo-due24','Due today / late',await htmlFor(urgent))+fold('todo-upcoming24','Upcoming',await htmlFor(upcoming,false)));
 };
 async function reportList24(kind){const rows=await savedReports9(kind);return rows.map(r=>`<details class="card"><summary>${esc(r.subject||kind)}</summary>${r.html?sanitize(r.html):r.file&&/\.xlsx$/i.test(r.file)?'<div data-report-sheet24="'+esc(r.file)+'">'+button('Show Excel table','inlineReport24',`data-path="${esc(r.file)}"`)+'</div>':'<p>'+esc(r.text||'')+'</p>'}<div class="acts">${r.mailUrl?source1204(r.mailUrl,'Open source'):''}${button('Mark reviewed','timecardReview10',`data-id="${esc(r.id)}"`)}</div></details>`).join('')||'<p>No saved '+esc(kind)+' reports.</p>';}
 X.inlineReport24=async(d,b)=>{if(!d.path?.startsWith(reportFolder9)||d.path.split('/').includes('..'))throw Error('Invalid saved report path');await loadXlsx();const book=XLSX.read(await spBuf(d.path),{type:'array'});b.parentElement.innerHTML=book.SheetNames.map(name=>'<h3>'+esc(name)+'</h3>'+sanitize(XLSX.utils.sheet_to_html(book.Sheets[name]))).join('');};
 V.construction_reports=async()=>owner()?fold('thursday24','Thursday reports',await reportList24('thursday'))+fold('timecard-exceptions24','Timecard exceptions',await reportList24('timecard')):original.construction_reports();
 const timeCards26=V.construction_timecards;V.construction_timecards=async()=>await timeCards26()+(owner()?await V.construction_reports():'');
 V.service_reports=()=>visitReports17('service');V.service_maintenance=()=>visitReports17('maintenance');
 V.service_jobs=async()=>await original.service_jobs()+(owner()?button('Job / maintenance reports','serviceReports24'):'');X.serviceReports24=async()=>sheet(await original.service_reports());
 V.service_leadtime=()=>groupedLead18('service');W.service_leadtime=()=>{wire18.service_leadtime?.();revealLead18();};
 V.marketing_site=async()=>original.marketing_site();
 V.sales_submitted=async()=>await original.sales_submitted()+(owner()?'<div class="acts">'+button('Proposal catalog','salesDetail24','data-view="catalog"')+button('Bid source dates','salesDetail24','data-view="sources"')+button('CRM queue','salesDetail24','data-view="crm"')+button('Filing log','salesDetail24','data-view="filing"')+'</div>':'');
 X.salesDetail24=async d=>sheet(await original['sales_'+d.view]());
 const marketingContent24=V.marketing_content;V.marketing_content=async()=>'<div class="acts"><a class="btn" href="https://business.facebook.com/latest/planner" target="_blank" rel="noopener">Open Meta Business Suite</a></div>'+await marketingContent24();
 V.marketing_systems=async()=>{const rows=docsOf(await dbLoad('content','findings',5)).filter(r=>!CCLayout21.systemFinished(r)&&/marketing|brand|website|social|content/i.test([r.area,r.title,r.source].join(' ')));return fold('marketing-systems24','Marketing systems',rows.map(r=>systemCard24({ref:'marketing-'+r.id,t:r.title,why:r.why||r.evidence||r.text,project:'AI Branding/Online Presence Optimization',finding:r})).join('')||'<p>No marketing systems findings.</p>');};
 const mgmtRead24=L.mgmt;L.mgmt=async()=>{const rows=await mgmtRead24();return owner()?[...rows].sort((a,b)=>String(a._who||'Unassigned').localeCompare(String(b._who||'Unassigned'))||String(a.DueDate||'9999').localeCompare(String(b.DueDate||'9999'))):rows;};
 window.CCPresent24=function(){
  if(!owner())return;
  // One line for the page. The same note on every card hid the real facts.
  const pageAge=sourceAge24(cur.tab,sub());view.querySelector('.page-age57')?.remove();
  if(pageAge){const line=document.createElement('p'),old=pageAge.match(/last-good source ([^"]+)/)?.[1],failed=/last refresh failed/.test(pageAge);line.className='page-age57';line.textContent=(failed?'Last refresh failed. Showing ':'Older than usual. Showing ')+(old&&old!=='unknown'?dfmt(old,{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'the last saved copy');view.append(line);}
  view.querySelectorAll('.cc-route-asof,.cc-route-source,.cc-source-status,.account-source22,.feed-schedule21').forEach(n=>n.remove());sourceTop18.replaceChildren();
  // A list collapses at its boundary; finished cards retain their entire body.
  const singlePage=cur.tab==='bonus'||cur.tab==='construction'&&sub()==='field';
  const headings=singlePage?[]:[...view.querySelectorAll('h2,h3')].filter(h=>!h.closest('details,.card,.dashboard24,aside'));
  for(const h of headings){const d=document.createElement('details'),s=document.createElement('summary');d.className='r24-list';d.dataset.fold24=cur.tab+'/'+sub()+'/'+h.textContent;d.open=store.get('fold24.'+d.dataset.fold24,!CCLayout21.secondary(d.dataset.fold24));s.append(...h.childNodes);d.append(s);let next=h.nextSibling;while(next&&!/^H[23]$/.test(next.nodeName)){const following=next.nextSibling;d.append(next);next=following;}h.replaceWith(d);}
  for(const d of view.querySelectorAll('details.list18'))d.open=store.get('fold24.'+(d.dataset.list18||''),!CCLayout21.secondary(d.dataset.list18||''));
  if(singlePage)for(const d of view.querySelectorAll('details.list18,details.r24-list')){const summary=d.querySelector(':scope > summary');summary?.remove();d.replaceWith(...d.childNodes);}
  for(const card of view.querySelectorAll('.card.fade,.card.done')){if(card.closest('.finished-card24'))continue;const d=document.createElement('details'),s=document.createElement('summary');d.className='finished-card24';s.textContent=card.querySelector('.t')?.textContent||'Finished item';card.before(d);d.append(s,card);}
  for(const b of view.querySelectorAll('[data-x="rqreply"]'))b.textContent=b.dataset.kind==='replyAll'?'Reply all':'Reply';
  for(const b of view.querySelectorAll('button'))if(b.dataset.x==='parkChat18'){b.dataset.x='idea24';b.dataset.id=b.dataset.id||b.dataset.key||'';}
  for(const n of view.querySelectorAll('[data-cc-freshness],.source-fragment18'))n.remove();
  for(const card of view.querySelectorAll('.card')){
   if(card.closest('.actionable-error24,.status-page57')||card.querySelector('button,a,input,textarea,select')||card.querySelector('.card'))continue;
   const title=card.querySelector('.t,h3,summary')?.textContent||card.textContent.trim().split('\n')[0],key=sunkKey(cur.tab+'/'+sub()+'/'+title);
   const decision=uiDecisions24.docs?.[key];if(decision&&(decision.action==='dismiss'||decision.action==='snooze'&&Date.parse(decision.until)>Date.now())){card.remove();continue;}
   cardContexts.set(key,{title,text:card.textContent,tab:cur.tab,sub:sub()});
   card.insertAdjacentHTML('beforeend','<div class="acts">'+button(card.matches('.bad,.flag')?'Fix it':'Ask Claude','cardContext24',`data-key="${esc(key)}" data-action="fix"`)+button('Dismiss','cardContext24',`data-key="${esc(key)}" data-action="dismiss"`)+button('Snooze','cardContext24',`data-key="${esc(key)}" data-action="snooze"`)+button('Open source','cardContext24',`data-key="${esc(key)}" data-action="source"`)+'</div>');
  }
  openTarget57();
 };
 function openTarget57(){
  const target=window.__item24;if(!target)return;
  const roots=[view,...[...view.querySelectorAll('[data-ccview]')].map(n=>n.shadowRoot).filter(Boolean)];
  const attributes=['data-item24','data-id','data-k','id','data-report-key27','data-ops-todo-id24','data-inspection56','data-post31'];
  const nodes=roots.flatMap(root=>[...root.querySelectorAll(attributes.map(a=>'['+a+']').join(','))]);
  const cards=roots.flatMap(root=>[...root.querySelectorAll('.card,.glance6,[data-job-key],.job-card')]);
  const title=window.__itemTitle57;
  const node=nodes.find(n=>attributes.some(a=>n.getAttribute(a)===target))||cards.find(n=>title&&(n.querySelector('h3,.t,.card-title53')?.textContent||'').trim()===title.trim())||cards.find(n=>n.textContent.includes(target));
  if(!node)return;
  let parent=node.closest('details');while(parent){parent.open=true;parent=parent.parentElement?.closest('details');}
  node.classList.add('selected-item24');node.scrollIntoView({block:'center'});window.__item24=null;window.__itemTitle57='';
 }
 window.CCOpenTarget57=openTarget57;
 X.cardContext24=async(d,b)=>{const c=cardContexts.get(d.key);if(!c)return;if(d.action==='source'){const source=routeSources[c.tab]?.[1];if(source)sheet('<h2>Source</h2><a class="btn" target="_blank" rel="noopener" href="https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/'+enc(source)+'">Open '+esc(c.tab)+' source</a>');else go('admin','feeds');return;}if(d.action==='fix'){const p=core.projectFor(c.title+' '+c.tab,await projects());await qAdd('fix',d.key,c.title,c.tab+'/'+c.sub+'\n'+c.text+'\nRead-only on BuildOps and QBO. Never send email; drafts only.',{proj:p.name,projectId:p.id});}else{const decision={action:d.action,until:d.action==='snooze'?new Date(Date.now()+864e5).toISOString():null};await dbUpdate('cc','ui-decisions24',d.key,decision);uiDecisions24.docs[d.key]=decision;}window.CCRouteCache33?.invalidate();await render();};
 const badgesBefore24=bgBadges;
 bgBadges=async()=>{const epoch=CCProfiles.epoch;await badgesBefore24();if(owner()&&epoch===CCProfiles.epoch){
  actionCounts.command_admin=Number.isInteger(BADGE.command_admin)?BADGE.command_admin:0;
  await V.command_today().catch(()=>{});
  const [cards,requests]=await Promise.all([opsRead21('timecards/people.json').catch(()=>null),spJSON(board('jobboard/exception-requests.json')).catch(()=>null)]);
  if(epoch!==CCProfiles.epoch)return;
  if(cards)for(const area of ['Construction','Service'])actionCounts[area.toLowerCase()+'_timecards']=CCOperations21.timecards(cards,area).filter(p=>p.cards[0]&&!store.get('timecardReviewed10',{})[p.cards[0].id]).length;
  if(requests)for(const area of ['construction','service'])actionCounts['bonus_'+area]=actionCounts[area+'_review']=(requests.requests||[]).filter(r=>r.status==='pending'&&String(r.review_area).toLowerCase()===area).length;
  paintNav();
 }};
 const toastBefore24=toast;toast=function(message){if(owner()&&/AADSTS|invalid_grant|consent_required|interaction_required|access denied|HTTP [45]\d\d|Microsoft 365: [45]\d\d/.test(String(message))){sheet(err(new Error(String(message))));return;}toastBefore24(message);};
 render=async function(){configure();if(owner())uiDecisions24=await dbLoad('cc','ui-decisions24',2).catch(()=>({docs:{}}));await oldRender();if(owner())CCPresent24();};
 document.addEventListener('toggle',e=>{const id=e.target.dataset?.fold24||e.target.dataset?.list18;if(id)store.set('fold24.'+id,e.target.open);},true);
 document.addEventListener('change',e=>{if(e.target.matches('#project24,#idea-project24'))e.target.dataset.picked24='true';});
 document.addEventListener('input',e=>{if(!e.target.matches('#new-chat24,#idea-text24')||sub()==='personal')return;const sel=document.getElementById(e.target.id==='new-chat24'?'project24':'idea-project24');if(!sel||sel.dataset.picked24)return;const list=[...sel.options].map(o=>({name:o.dataset.name||o.textContent,id:o.value})),pick=core.projectFor(e.target.value,list);if(pick)sel.value=pick.id;});
 const profileChanged24=window.CCProfileChanged;window.CCProfileChanged=()=>{latestGoodRefresh26=0;clearInterval(replyTimer);clearInterval(chatPoll24);evidence.clear();errors.clear();cardContexts.clear();systemMap24.clear();eventMap24.clear();needsCache57.clear();window.CCNeeds57.sources=[];window.CCNeeds57.rows=[];window.CCNeeds57.epoch=-1;for(const key of Object.keys(actionCounts))delete actionCounts[key];folderHistory={};senderLearn=[];signature24='';configured=null;profileChanged24?.();};
 paintNav();
})();
