/* Shared operating state only. Does not write Outlook, personal To Do or business systems. */
'use strict';
(() => {
 const folder=area=>C.paths.boards+'/'+area,path=area=>folder(area)+'/todo-state.json';
 const actor=()=>CCProfiles.profile.dataRoot||CCProfiles.email.split('@')[0];
 async function read(area,fresh=false){return data('opsTodo24.'+area,()=>spJSON(path(area),'no-store').catch(e=>{if(missing(e))return {docs:{}};throw e;}),fresh?0:.25);}
 async function save(area,id,patch){
  if(!['construction','service'].includes(area)||!CCProfiles.allowedTab(area))throw Error('Operating To Do access denied.');
  const epoch=CCProfiles.epoch,identity={email:CCProfiles.email,actor:actor()};
  if(!CCProfiles.owner()){
   const at=new Date().toISOString(),requestId=crypto.randomUUID();
   const checked=CCOpsTodo24.change({docs:{}},id,patch,{...identity,at,revision:requestId});
   const request={id:requestId,area,itemId:id,patch,by:identity.email,actor:identity.actor,requestedAt:at,status:'pending'};
   await rpcOp('write',{path:'boards/'+identity.actor+'/ops-requests/'+requestId+'.json',content:JSON.stringify(request)});
   CCProfiles.stable(epoch);delete mem['opsTodo24.'+area];return {...checked.docs[id],pending:true};
  }
  for(let attempt=0;attempt<3;attempt++){
   let meta=null,doc={docs:{}};
   try{meta=await g(spItem(path(area))+'?$select=id,eTag',{cache:'no-store'});doc=await spJSON(path(area),'no-store');}catch(e){if(!missing(e))throw e;}
   if(meta&&!meta.eTag)throw Error('SharePoint did not provide the current operating list version. Nothing was written.');
   const at=new Date().toISOString(),revision=crypto.randomUUID(),next=CCOpsTodo24.change(doc,id,patch,{...identity,at,revision});
   try{
    if(!meta){try{await g(spItem(folder(area))+'?$select=id,folder');}catch(e){if(!missing(e))throw e;await gw(spItem(C.paths.boards)+'/children',{method:'POST',body:{name:area,folder:{},'@microsoft.graph.conflictBehavior':'fail'}},WRITE_SCOPES,'Creating the operating To Do state folder').catch(err=>{if(!/409/.test(err.message))throw err;});}}
    CCProfiles.stable(epoch);
    await gw(spItem(path(area))+'/content',{method:'PUT',headers:meta?{'If-Match':meta.eTag}:{'If-None-Match':'*'},body:next},WRITE_SCOPES,'Saving the shared operating To Do');
   }catch(e){if(/\b409\b|\b412\b/.test(e.message))continue;throw e;}
   CCProfiles.stable(epoch);const confirmed=await spJSON(path(area),'no-store');
   if(confirmed.docs?.[id]?.revision!==revision||confirmed.docs[id].actor!==identity.actor)throw Error('The operating To Do write was not confirmed. Refresh before retrying.');
   delete mem['opsTodo24.'+area];return confirmed.docs[id];
  }
  throw Error('Another person changed this list. Refresh and try again.');
 }
 const originalModel=wrapModel;
 wrapModel=async()=>{const model=await originalModel();if(!model)return model;const state=await read(cur.tab==='service'?'service':'construction');return {...model,actions:CCOpsTodo24.apply(model.actions,CCOpsTodo24.reconcile(model,state)).filter(a=>a.opsState24?.status!=='done')};};
 const originalTodo=V.construction_todo;
 V.construction_todo=async()=>{
  await loadSunk();return decorate(await originalTodo(),await wrapModel());
 };
 function decorate(html,model){
  const doc=new DOMParser().parseFromString(html,'text/html');
  const dropped=doc.createElement('details');dropped.className='r24-list';dropped.innerHTML='<summary>Dropped to bottom</summary>';
  for(const card of doc.querySelectorAll('.card')){
   const done=card.querySelector('[data-x="wdone"]');if(!done)continue;
   const item=model?.actions.find(a=>done.dataset.id?String(a.id)===done.dataset.id:a.text===done.dataset.t);if(!item)continue;
   card.dataset.opsTodoArea24='construction';card.dataset.opsTodoId24=CCOpsTodo24.key(item);
   for(const b of card.querySelectorAll('[data-x="wdone"],[data-x="wdate"],[data-x="wassign"]')){b.dataset.area='construction';b.dataset.opsKey=CCOpsTodo24.key(item);}
   if(isSunk(wKey(item)))dropped.append(card);
   if(item.opsState24)card.insertAdjacentHTML('beforeend','<small>Updated by '+esc(item.opsState24.actor)+' Â· '+esc(dts(item.opsState24._at))+'</small>');
  }
  return '<div class="ops-open24">'+doc.body.innerHTML+'</div>'+(dropped.children.length>1?dropped.outerHTML:'');
 }
 async function act(d,patch){
  const area=d.area||(['construction','service'].includes(cur.tab)?cur.tab:'construction');
  const model=await originalModel(),item=model?.actions.find(a=>d.opsKey?CCOpsTodo24.key(a)===d.opsKey:d.id?String(a.id)===d.id:a.text===d.t);
  if(!item)throw Error('This operating item is no longer in the published list. Refresh first.');
  const result=await save(area,CCOpsTodo24.key(item),patch);toast(result.pending?'Change queued for the shared writer. It is not applied yet.':'Saved by '+result.actor);await render();return 'handled';
 }
 X.wdone=d=>act(d,{status:'done'});
 X.wdate=async d=>{let date;if(d.next){const value=new Date(todayYMD()+'T12:00:00Z');value.setUTCDate(value.getUTCDate()+((8-value.getUTCDay())%7||7));date=value.toISOString().slice(0,10);}else date=document.querySelector('[data-wd="'+CSS.escape(d.k||d.id)+'"]')?.value;if(!date)return toast('Pick a date first');return act(d,{due:noWeekend(date)});};
 X.wassign=d=>act(d,{assignee:d.p});
 window.CCOperatingTodo24={read,save,decorate,rawModel:originalModel};
})();
