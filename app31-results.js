/* Per-person foreground action receipts. A queued request is never called completed. */
'use strict';
(() => {
 const Core=CCActionResults31,records=new Map(),pending=new Map(),wrapped=new WeakMap(),readErrors=new Set();
 let active=null,saving=false,saveTimer,loadedAt=0,loadKey='',loading=null,polling=false,actionTail=Promise.resolve();
 const who=()=>Core.key(CCProfiles.profile,CCProfiles.email),can=()=>!!CCProfiles.profile&&!!CCProfiles.email,at=()=>new Date().toISOString(),clean=s=>String(s||'').trim().slice(0,600);
 const storageKey=()=> 'omni.results31.pending.'+encodeURIComponent(who()),place=()=>({tab:cur.tab,sub:sub()});
 function local(){try{return JSON.parse(localStorage.getItem(storageKey())||'{}');}catch{return {};}}
 function keep(row){
  if(!can()||row.board!==who())return;const previousStatus=records.get(row.id)?.status;records.set(row.id,row);pending.set(row.id,row);if(previousStatus!==row.status&&['closeoutRun31','timecardApprove31'].includes(row.handler)&&['done','blocked'].includes(row.status))dispatchEvent(new CustomEvent(row.handler==='closeoutRun31'?'cc-closeout-result31':'cc-timecard-result31',{detail:{id:row.id}}));
  try{localStorage.setItem(storageKey(),JSON.stringify({...local(),[row.id]:row}));}catch{}
  clearTimeout(saveTimer);saveTimer=setTimeout(()=>void flush(),700);
 }
 async function path(){return CCProfiles.owner()?spItem(board('cc/action-results31.json')):CCTeamDrive27.path('action-results31');}
 async function read(){
  const p=await path();try{const meta=await g(p+'?$select=eTag'),value=await g(p+'/content');return {value:typeof value==='string'?safeJSON(value):value,etag:meta.eTag};}
  catch(e){if(e.status===404)return {value:{docs:{}},etag:null};throw e;}
 }
 async function flush(){
  if(saving||!can()||!pending.size)return;const epoch=CCProfiles.epoch,key=who(),changes=Object.fromEntries(pending);saving=true;
  try{
   if(!CCProfiles.owner())await CCTeamDrive27.ensure();CCProfiles.stable(epoch);
   const next=await Core.mergeCAS(read,async(value,etag)=>{CCProfiles.stable(epoch);return gw((await path())+'/content'+(etag?'':'?@microsoft.graph.conflictBehavior=fail'),{method:'PUT',headers:{'Content-Type':'application/json',...(etag?{'If-Match':etag}:{'If-None-Match':'*'})},body:JSON.stringify(value)},[CCProfiles.owner()?'Files.ReadWrite.All':'Files.ReadWrite'],'Saving your action results');},changes);
   CCProfiles.stable(epoch);if(who()!==key)return;
   for(const [id,r]of Object.entries(next.docs||{}))if(r.board===key&&!pending.has(id))records.set(id,r);
   const device=local();for(const [id,r]of Object.entries(changes))if(pending.get(id)===r){pending.delete(id);delete device[id];}
   try{localStorage.setItem(storageKey(),JSON.stringify(device));}catch{}
  }catch(e){if(epoch===CCProfiles.epoch)for(const id of Object.keys(changes)){const row=records.get(id);if(row)row.localOnly=true;}console.warn('[Action results retained on this device]',e.status||e.name);}
  finally{saving=false;paint();if(pending.size&&[...pending.values()].some(r=>!changes[r.id]))saveTimer=setTimeout(()=>void flush(),700);}
 }
 async function load(force=false){
  if(!can())return;const key=who();if(loading&&loadKey===key)return loading;if(!force&&loadKey===key&&Date.now()-loadedAt<30000)return;
  if(loadKey!==key){records.clear();pending.clear();readErrors.clear();for(const [id,r]of Object.entries(local()))if(r.board===key){records.set(id,r);pending.set(id,r);}}loadKey=key;
  const epoch=CCProfiles.epoch;loading=(async()=>{try{const current=await read();CCProfiles.stable(epoch);if(who()!==key)return;for(const [id,r]of Object.entries(current.value?.docs||{}))if(r.board===key&&!pending.has(id))records.set(id,r);loadedAt=Date.now();}catch(e){console.warn('[Action history source unavailable]',e.status||e.name);}finally{if(epoch===CCProfiles.epoch)loading=null;paint();}})();return loading;
 }
 const uiOnly=name=>/^(?:managerCutoff|go|personalIdeas|drawer18|buildCallList61|drawerClose33|contentRetry33|leadDeferredRetry33|photoRetry33|chatSide33|chatSideClose33|salesPage31|finderPick64|merchResult31|merchProof31|kpiPick6|openItem24|set|sort|filter|search|.*More.*|.*Detail.*|.*Source.*|spendPO)$/.test(name||'');
 function begin(button){
  if(!can())return null;const title=clean(button.innerText||button.getAttribute('aria-label')||button.title||'Board action'),d={...button.dataset};
  if(!d.x||uiOnly(d.x)||d.x==='error24'&&['retry','open'].includes(d.action))return null; // Navigation exposes its result immediately; it is not unfinished business work.
  const fingerprint=JSON.stringify([who(),place(),Object.entries(d).filter(([k])=>k!=='result31').sort()]);const prior=[...records.values()].find(r=>r.fingerprint===fingerprint&&r.status==='waiting'&&Date.now()-Date.parse(r.at)<10000);if(prior){button.dataset.result31=prior.id;return prior;}
  const row={fingerprint,id:crypto.randomUUID(),actor:CCProfiles.email,board:who(),title,at:at(),route:place(),status:'waiting',severity:'important',message:'Working on your request.',handler:d.x||'',data:d,uiOnly:uiOnly(d.x)};
  if(d.x==='spendAction'&&['ok','not_ok','snooze14d'].includes(d.action))row.source={id:d.key,path:'spend/decisions.json',keys:['docs',d.key],expected:{status:d.action}};
  keep(row);button.dataset.result31=row.id;return row;
 }
 function finish(row,error,detail){
  if(!row||!can()||row.board!==who())return;detail=detail&&typeof detail==='object'?detail:{};if(records.get(row.id)?.status==='done'&&!error&&!detail.status)return;
  const waiting=detail.pending===true||row.jobId||row.queueKind||/\b(?:queued|waiting|request saved|Ask Claude|Start now|Run full closeout|Build Merchology cart|Next time)\b/i.test(row.message+' '+row.title);
  const evidence=row.evidence||{},state=error?'blocked':Core.outcome({...detail,queued:!!waiting,confirmedUiChange:row.uiOnly},evidence);
  const message=clean(error?(error.status===403?'Your account could not save this change. Open the original item to check access and retry.':error.status===404?'The file for this change could not be found. Open the original item, refresh and retry.':'The change did not finish. Open the original item to retry; the technical reason is under Details.'):detail.message||row.message);
  const next={...row,status:state,severity:state==='blocked'&&[401,403].includes(error?.status||evidence.failedStatus)?'urgent':'important',message:message&&message!=='Working on your request.'?message:state==='done'?'Completed: '+row.title:state==='blocked'?'This change did not save. Open the original item to fix it.':'Waiting for confirmation from the source; this is not marked done.',...(detail.jobId?{jobId:detail.jobId}:{})};
  if(state==='done')next.completedAt=at();if(error)next.details=clean(error.requestPath||error.message);keep(next);paint();
 }
 const write=gw;gw=async function(p,opt,...args){
  const row=active,tracked=row&&!['GET','HEAD'].includes(String(opt?.method||'POST').toUpperCase())&&!String(p).includes('action-results31')&&!/\/(?:children|invite)(?:\?|$)/.test(p);
  if(tracked){let body=opt?.body;try{if(typeof body==='string')body=JSON.parse(body);}catch{}const decoded=decodeURIComponent(p);
   const match=decoded.match(/\/Requests\/([^/]+)\/([^/:]+)\.json/);if(match){row.queueKind=match[1];row.jobId=match[2];}
   const dispatch=decoded.match(/\/dispatch\/inbox\/([^/]+)\.json/);if(dispatch)row.jobId=body?.id||dispatch[1];
   if(/\/(?:cc\/(?:queue|inbox)\.json|assistant\/(?:mail-actions|todo-actions)\/)/.test(decoded)){row.queueKind=/mail-actions/.test(decoded)?'mail':/todo-actions/.test(decoded)?'todo':'claude';const request=decoded.match(/\/(?:mail-actions|todo-actions)\/([^/]+)\.json/);if(request)row.jobId=body?.requestId||request[1];}
  }
  try{const result=await write.call(this,p,opt,...args);if(tracked)row.evidence={...row.evidence,saved:true};return result;}
  // An explicitly bounded CAS retry is not a final action failure. Exhaustion
  // still throws to the foreground handler, which records the real failure.
  catch(e){if(tracked&&!(opt?.ccRetryConflict33&&[409,412].includes(Number(e.status))))row.evidence={...row.evidence,failed:true,failedStatus:e.status};throw e;}
 };
 function observeWriter(fn){return async function(...args){const row=active;try{const value=await fn.apply(this,args);if(row)row.evidence={...row.evidence,saved:true};return value;}catch(e){if(row)row.evidence={...row.evidence,failed:true,failedStatus:e.status};throw e;}};}
 if(typeof dbWrite==='function')dbWrite=observeWriter(dbWrite);
 if(typeof saveLeadTime==='function')saveLeadTime=observeWriter(saveLeadTime);
 if(typeof spendWrite==='function'){
  const priorSpend=spendWrite;spendWrite=observeWriter(async function(name,change){
   const row=active;if(name!=='decisions'||row?.handler!=='spendAction')return priorSpend(name,change);
   return priorSpend(name,function(document){const before=Object.fromEntries(Object.entries(document.docs||{}).map(([key,value])=>[key,JSON.stringify(value)]));const value=change(document);const changed=Object.keys(document.docs||{}).filter(key=>before[key]!==JSON.stringify(document.docs[key]));if(changed.length===1)row.source={id:row.data.key,path:'spend/decisions.json',keys:['docs',changed[0]],expected:{status:row.data.action}};return value;});
  });
 }
 const priorRpc=rpcOp;rpcOp=async function(op,args){
  const row=active,tracked=row&&op==='write';
  if(tracked){const p=String(args?.path||'');let body=args?.content;try{if(typeof body==='string')body=JSON.parse(body);}catch{}
   const request=p.match(/assistant\/(mail-actions|todo-actions)\/([^/]+)\.json/);if(request){row.queueKind=request[1]==='mail-actions'?'mail':'todo';row.jobId=body?.requestId||request[2];}
   if(p.includes('/dispatch/inbox/')){row.queueKind='dispatch';row.jobId=body?.id;}
  }
  try{const value=await priorRpc.apply(this,arguments);if(tracked)row.evidence={...row.evidence,saved:true};return value;}catch(e){if(tracked)row.evidence={...row.evidence,failed:true,failedStatus:e.status};throw e;}
 };
 const priorQueue=queueAdd;queueAdd=async function(...args){const row=active,id=await priorQueue.apply(this,args);if(row){row.jobId=id;row.queueKind='claude';}return id;};
 const say=toast;toast=function(message,...args){if(active)active.message=clean(message);return say(message,...args);};
 function wrap(){
  for(const [name,fn]of Object.entries(X)){if(typeof fn!=='function'||fn.__result31)continue;let replacement=wrapped.get(fn);
   if(!replacement){replacement=function(...args){const button=args[1]?.dataset?args[1]:null,row=button?(records.get(button.dataset.result31)||begin(button)):null,epoch=CCProfiles.epoch;
     const run=async()=>{const cacheGuard61=window.CCStart61&&!uiOnly(name)?window.CCStart61:null;if(cacheGuard61)cacheGuard61.validating++;try{if(!row)return await fn.apply(this,args);CCProfiles.stable(epoch);const previous=active;if(!row.uiOnly)active=row;
      try{const value=await fn.apply(this,args);finish(row,null,value?.result31||value);return value;}catch(e){finish(row,e);throw e;}finally{if(!row.uiOnly)active=previous;}
     }finally{if(cacheGuard61)cacheGuard61.validating--;}};
     if(!row||row.uiOnly)return run();const next=actionTail.then(run,run);actionTail=next.catch(()=>{});return next;
    };replacement.__result31=true;wrapped.set(fn,replacement);}X[name]=replacement;
  }
 }
 function section(title,list,done){
  if(!list.length)return '';
  return '<details class="results-box31 '+(done?'done-results31':'unfinished-results31')+'"><summary>'+title+' <small>'+list.length+'</small></summary><div class="results-scroll31">'+(list.length?list.map(r=>'<article class="card result31 '+(!done&&r.severity==='urgent'?'urgent31':'')+'"><h3>'+esc(r.title)+'</h3><small>Updated '+esc(dts(r.completedAt||r.at))+'</small><p>'+esc(window.CCUI?.readable39?.(r.message)||'Review this result')+'</p>'+(window.CCCloseout31?.outputLinks(r.outputs)||'')+(r.localOnly?'<small>Result saved on this device; the cloud log is unavailable.</small>':'')+(!done?'<button class="btn" data-result-open31="'+esc(r.id)+'">Open item / finish it</button>':'')+(r.details?'<details><summary>Details</summary>'+esc(window.CCUI?.readable39?.(r.details)||'Open the item for details')+'</details>':'')+'</article>').join(''):'<p>'+(done?'Successful results stay here for four days.':'Nothing is waiting for you here.')+'</p>')+'</div></details>';
 }
 function paint(){
  if (!can() || cur.tab!=='command' || sub()!=='today') return;
  let host=document.getElementById('action-results31');
  if (!host) {
   host=document.createElement('div');
   host.id='action-results31';
   view.append(host);
  }
  const localDone=view.querySelector('.needs-board34>.needs-done60');
  if(localDone){localDone.before(host);host.localDoneMarkup60=localDone.outerHTML;localDone.remove();}
  const all=Object.fromEntries([...records].filter(([,r])=>r.board===who()&&!r.uiOnly));
  // R67-1: month history projects retained receipts; status and polling stay unchanged.
  const MP=window.CCUI?.monthPicker,id='results',modeKey='result-month-mode67.'+CCProfiles.cacheKey;
  MP?.bind(document,id,()=>paint());
  const updated=r=>r.completedAt||r.at,available=MP?.keys(Object.values(all).map(r=>String(updated(r)||'').slice(0,7)))||[];
  const months=MP?.saved(id,available,available)||[],custom=!!MP&&store.get(modeKey,'recent')==='months';
  let visible=Core.visible(all);
  if(custom){
   const dated=Object.fromEntries(Object.entries(all).filter(([,r])=>MP.includes(months,updated(r))));
   visible=Core.visible(dated);
   // Recent keeps the four-day Done rule; explicit months show retained history.
   visible.done=Object.values(dated).filter(r=>r.id&&r.actor&&Number.isFinite(Date.parse(r.at))&&r.status==='done').sort((a,b)=>Date.parse(updated(b))-Date.parse(updated(a)));
  }
  const picker=MP?'<label>Results shown<select data-result-period67><option value="recent"'+(!custom?' selected':'')+'>Recent results</option><option value="months"'+(custom?' selected':'')+'>Custom months</option></select></label>'+(custom?'<p>By the updated date shown on each result. Only retained receipts are available.</p>'+MP.html(id,available,months)+(!months.length?'<p role="status">No months selected. Pick months to show results.</p>':''):''):'';
  const html=picker+section('Results that need finishing',visible.waiting,false)+section('Done',visible.done,true);
  const signature=html+'|'+(host.localDoneMarkup60||'');
  if (host.resultsMarkup34===signature) return;
  host.resultsMarkup34=signature;
  host.innerHTML=html;
  if(host.localDoneMarkup60&&!custom){
   const history=new DOMParser().parseFromString(host.localDoneMarkup60,'text/html').querySelector('details'),done=host.querySelector('.done-results31');
   if(done)done.append(...[...history.children].filter(n=>n.tagName!=='SUMMARY'));else host.append(history);
  }
  window.CCUI?.noteBubbles(host);
  for(const b of host.querySelectorAll('[data-result-open31]'))b.onclick=()=>{const r=records.get(b.dataset.resultOpen31);if(r&&CCProfiles.allowedTab(r.route.tab,r.route.sub))go(r.route.tab,r.route.sub);};
 }
 document.addEventListener('change',event=>{if(event.target.matches('[data-result-period67]')){store.set('result-month-mode67.'+CCProfiles.cacheKey,event.target.value);paint();}});
 async function poll(){
  if(polling||!can()||document.hidden)return;polling=true;const epoch=CCProfiles.epoch;
  try{
   const waiting=[...records.values()].filter(r=>r.status!=='done'),cache=new Map();
   async function feed(p){if(!cache.has(p))cache.set(p,spJSON(board(p),'no-store'));return cache.get(p);}
   for(const r of waiting.slice(0,100)){
    try{
     let proof=null;
     if(r.source?.path)proof=Core.sourceProof(r,await feed(r.source.path));
     if(!proof&&r.jobId){
      if(r.queueKind==='claude'){
       const result=(await feed('cc/inbox.json'))?.docs?.[r.jobId];
       if(result&&/^(done|completed)$/i.test(result.status||''))proof={jobId:r.jobId,complete:true,status:'done',board:r.board};
       else if(result&&/error|failed|needs.you/i.test(result.status||'')&&r.status!=='blocked')keep({...r,status:'blocked',message:clean(result.reply||result.error||'This request needs your input in the original item.')});
      }else if(r.queueKind==='mail'&&CCProfiles.owner()){
       const result=await feed('cc/mail-receipts/'+r.jobId+'.json');
       if(result.requestId===r.jobId&&result.status==='drafted'&&result.draftId)proof={jobId:r.jobId,complete:true,status:'done',board:r.board};
      }else if(r.queueKind==='todo'){/* Snapshot changes are reconciled by the To Do controller; never infer completion from a missing request file. */}
      else if(!CCProfiles.owner()){
       const result=(await feed('operations/results31/'+CCProfiles.profile.dataRoot+'.json'))?.docs?.[r.jobId];
       if(result?.complete===true&&result.by===r.actor){proof={jobId:r.jobId,complete:true,status:'done',actor:r.actor,board:r.board};r.workerSummary=clean(result.summary);r.outputs=result.outputs||[];}
       else if(result?.status==='rejected'&&r.status!=='blocked'){keep({...r,status:'blocked',message:result.reason?'This request needs attention: '+clean(result.reason):'Your request could not be applied. Refresh the original item and try again.',details:clean(result.reason),outputs:result.outputs||[]});}
      }else{
       const done=await spJSON(ROOT+'/dispatch/done/'+r.jobId+'.json','no-store');
       if(done.status==='done'){proof={jobId:r.jobId,complete:true,status:'done',board:r.board};r.workerSummary=clean(done.summary);r.outputs=(done.outputs||[]).filter(p=>typeof p==='string'&&p.startsWith('Open Construction Projects/Claude outputs/dispatch/artifacts/cc-closeout31-')&&!p.includes('..')&&!p.includes('\\'));}
       else if(['blocked','failed'].includes(done.status)&&r.status!=='blocked')keep({...r,status:'blocked',message:clean(done.needs_tom||done.summary),details:clean(done.status),outputs:(done.outputs||[]).filter(p=>typeof p==='string'&&p.startsWith('Open Construction Projects/Claude outputs/dispatch/artifacts/cc-closeout31-')&&!p.includes('..')&&!p.includes('\\'))});
      }
     }
     CCProfiles.stable(epoch);if(proof&&Core.resolved(r,proof))keep({...r,status:'done',completedAt:at(),message:r.workerSummary||'The source confirms this is complete.'});
    }catch(e){if(e?.status===403&&!readErrors.has(r.id)){readErrors.add(r.id);keep({...r,status:'blocked',severity:'urgent',message:'The result source could not be read. Open the original item and check access.',details:clean(e.requestPath)});}}
   }
  }finally{polling=false;paint();}
 }
 document.addEventListener('click',event=>{
  if(!event.isTrusted||!can())return;const path=event.composedPath(),button=path.find(n=>n?.tagName==='BUTTON');if(!button||button.disabled||button.closest('#action-results31'))return;
  if(button.dataset.x)return;const row=begin(button);if(!row)return;const uiState=()=>JSON.stringify({route:place(),expanded:button.getAttribute('aria-expanded'),sheet:document.getElementById('sheet')?.hidden,accountMenu:document.getElementById('account-menu23')?.hidden});const before=uiState();
  setTimeout(()=>{if(!can()||row.board!==who())return;const after=uiState(),alreadyHere=button.dataset.tab?cur.tab===button.dataset.tab:button.dataset.s?sub()===button.dataset.s:false;finish(row,null,{confirmedUiChange:before!==after||alreadyHere});},250);
 },true);
 const before=render;render=async function(...args){await before(...args);wrap();paint();void load().then(poll);};
 addEventListener('focus',()=>{void load(true).then(poll);});setInterval(()=>void poll(),60000);
 window.CCResults31={records,remember:keep,finish,paint,flush,poll,load,begin};wrap();const ready=()=>{if(can()){paintNav();void load().then(()=>{paint();void poll();});}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
