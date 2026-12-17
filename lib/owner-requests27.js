/* Apply validated company outboxes with Tom's already-authorized app session.
   The PC collector uses the same files when its existing Graph reader can read them.
   No mailbox, BuildOps or QBO writes. Never reads a teammate's private app state. */
'use strict';
(() => {
 const kinds=['ops-requests','exception-requests','leadtime-requests','callback-link-requests','uniform-requests'];let busy=null;
 const receiptPath=()=>C.paths.boards+'/operations/drive-requests27.json';
 async function update(path,change){
  for(let attempt=0;attempt<3;attempt++){
   let doc={docs:{}},meta;try{meta=await g(spItem(path)+'?$select=id,eTag');doc=await spJSON(path,'no-store');}catch(e){if(e.status!==404&&!missing(e))throw e;}
   if(meta&&!meta.eTag)throw Error('No source version; nothing was written.');
   const next=await change(doc);if(!next)return doc;
   try{await gw(spItem(path)+'/content',{method:'PUT',headers:meta?{'If-Match':meta.eTag,'Content-Type':'application/json'}:{'If-None-Match':'*','Content-Type':'application/json'},body:JSON.stringify(next)},WRITE_SCOPES,'Applying an attributed company action');}
   catch(e){if([409,412].includes(e.status))continue;throw e;}
   const readback=await spJSON(path,'no-store');if(JSON.stringify(readback)!==JSON.stringify(next))throw Error('Company-action readback changed; inspect the latest source before retrying');return readback;
  }throw Error('Another writer changed this file. The request remains queued.');
 }
 function validate(r,person,kind,id){
  const email=CCTeams21.people[person].email;
  if(r.id!==id||!(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))||r.status!=='pending'||(r.by||r.requested_by)!==email)throw Error('Request identity is not the source drive owner');
  const date=r.requestedAt||r.requested_at;if(!Number.isFinite(Date.parse(date))||Date.parse(date)>Date.now()+60000)throw Error('Request date is invalid');
  if(kind==='uniform-requests'){if(Object.keys(r).some(k=>!['id','by','actor','requestedAt','status','fields'].includes(k))||r.actor!==person)throw Error('Invalid uniform request identity');CCRestore27.uniformFields(r.fields);return;}
  if(kind==='exception-requests'){
   if(Object.keys(r).some(k=>!['id','job','employee','phase','review_area','requested_by','requested_at','note','status'].includes(k))||!['Construction','Service'].includes(r.review_area)||typeof r.job!=='string'||!r.job.length||r.job.length>120||typeof r.note!=='string'||r.note.length>4000)throw Error('Invalid exception request');return;
  }
  const fields=kind==='ops-requests'?['id','area','itemId','patch','by','actor','requestedAt','status']:['id','area','itemId','change','by','actor','requestedAt','status'];
  if(Object.keys(r).some(k=>!fields.includes(k))||r.actor!==person||!['construction','service'].includes(r.area)||!/^[-\w]{1,100}$/.test(r.itemId||''))throw Error('Invalid company-action fields');
  if(kind==='ops-requests')CCOpsTodo24.change({docs:{}},r.itemId,r.patch,{email,actor:person,at:r.requestedAt,revision:id});
  else if(kind==='leadtime-requests'){
   if(Object.keys(r.change||{}).some(k=>!['action','value'].includes(k))||!['asked','eta','received','complete','cancelled','push','note'].includes(r.change?.action))throw Error('Unsupported Lead Times action');
   if(r.change.action==='push'&&![1,7,14,30].includes(Number(r.change.value)))throw Error('Invalid date push');
   if(r.change.action==='eta'&&(!/^\d{4}-\d{2}-\d{2}$/.test(r.change.value)||!Number.isFinite(Date.parse(r.change.value+'T12:00:00Z'))))throw Error('Choose a valid ETA date');
   if(r.change.action==='note'&&(typeof r.change.value!=='string'||!r.change.value.trim()||r.change.value.length>1500))throw Error('Invalid Lead Times note');
  }else if(r.area!=='service'||Object.keys(r.change||{}).join(',')!=='originalNumber')throw Error('Invalid original-job link');
 }
 async function apply(r,person,kind){
  const email=CCTeams21.people[person].email;
  if(kind==='uniform-requests')return update(C.paths.boards+'/uniform/lines.json',doc=>{doc.docs||={};if(doc.docs[r.id])return null;doc.docs[r.id]={...CCRestore27.uniformFields(r.fields),_new:true,addedBy:email,_at:r.requestedAt,_by:email};doc.updatedAt=r.requestedAt;return doc;});
  if(kind==='ops-requests')return update(C.paths.boards+'/'+r.area+'/todo-state.json',doc=>{
   const previous=doc.docs?.[r.itemId];if(previous?._at&&previous._at>=r.requestedAt){if(previous.revision===r.id)return null;throw Object.assign(Error('A newer operating change exists; refresh before reapplying.'),{superseded27:true});}
   return CCOpsTodo24.change(doc,r.itemId,r.patch,{email,actor:person,at:r.requestedAt,revision:r.id});
  });
  if(kind==='exception-requests')return update(C.paths.boards+'/jobboard/exception-requests.json',doc=>{doc.requests||=[];if(doc.requests.some(x=>x.id===r.id))return null;doc.requests.push({...r,source_person:person});doc.updatedAt=new Date().toISOString();return doc;});
  if(kind==='leadtime-requests')return update(leadPath,doc=>{const old=doc.docs?.[r.itemId];if(!old||old._deleted||old.board!==r.area)throw Error('Lead row is not in the requested operating area');if(old._at&&old._at>r.requestedAt)throw Object.assign(Error('A newer Lead Times edit exists; refresh before reapplying.'),{superseded27:true});doc.docs[r.itemId]={...leadTimes.change(old,r.change,email,r.requestedAt,todayYMD()),actor:person};doc.updatedAt=r.requestedAt;return doc;});
  const index=await L.serviceIndex17(),jobs=(index.jobs||[]).filter(j=>String(j.jobNumber)===String(r.change.originalNumber));if(jobs.length!==1)throw Error('Original job number is not unique in the published index');
  return update(C.paths.boards+'/maint/callback-links27.json',doc=>{doc.docs||={};if(doc.docs[r.itemId]?.linkedAt>r.requestedAt)throw Object.assign(Error('A newer original-job link exists; refresh before reapplying.'),{superseded27:true});doc.docs[r.itemId]={originalNumber:String(r.change.originalNumber),originalJobId:jobs[0].jobId,relationship:'Manually linked by '+email,linkedAt:r.requestedAt};doc.updatedAt=r.requestedAt;return doc;});
 }
 async function run(){
  if(window.CCHub28?.enabled())return; // Hub applies attributed requests; legacy OneDrive outboxes remain for explicit migration.
  if(!CCProfiles.owner()||busy)return busy;
  const epoch=CCProfiles.epoch;
  busy=(async()=>{
   const receipts=await data('companyReceipts27',()=>spJSON(receiptPath()).catch(e=>{if(missing(e))return {docs:{}};throw e;}),1);
   for(const [person,p] of Object.entries(CCTeams21.people))for(const kind of kinds){
    CCProfiles.stable(epoch);const base='/users/'+encodeURIComponent(p.email)+'/drive/root:/Apps/Omni%20Command%20Center/'+encodeURIComponent(p.email)+'/Requests/'+kind;
    let files;try{files=await data('companyOutbox27.'+person+'.'+kind,()=>CCLayout21.allPages(base+':/children?$select=id,name,size&$top=200',g),1);}catch(e){continue;}
    for(const file of files.value||[]){const id=String(file.name||'').replace(/\.json$/,''),key=person+'/'+id;if(!file.name?.endsWith('.json')||!(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))||file.size>65536||receipts.docs?.[key])continue;
     try{
      const raw=await data('companyRequestBody27.'+person+'.'+id,()=>g(base+'/'+encodeURIComponent(file.name)+':/content'),1),r=typeof raw==='string'?safeJSON(raw):raw;validate(r,person,kind,id);CCProfiles.stable(epoch);
      await apply(r,person,kind);CCProfiles.stable(epoch);
      const record={status:'applied',kind,actor:person,at:new Date().toISOString()};await update(receiptPath(),doc=>{doc.docs||={};if(doc.docs[key])return null;doc.docs[key]=record;doc.updatedAt=record.at;doc.writer='Owner app / attributed company outbox';return doc;});receipts.docs||={};receipts.docs[key]=record;
      for(const key of Object.keys(mem))if(/opsTodo24|lead|callback|exception/.test(key))delete mem[key];
     }catch(e){if(e.superseded27){const record={status:'superseded',kind,actor:person,reason:e.message,at:new Date().toISOString()};await update(receiptPath(),doc=>{doc.docs||={};doc.docs[key]=record;doc.updatedAt=record.at;return doc;});receipts.docs||={};receipts.docs[key]=record;}else console.warn('[Company action remains queued]',person,kind,e.status||e.message);}
    }
   }
  })().catch(error=>{if(epoch===CCProfiles.epoch)console.warn('[Company action refresh paused]',error.status||error.message);}).finally(()=>{busy=null;});return busy;
 }
 window.CCOwnerRequests27={run,validate,update};
 const prior=bgBadges;bgBadges=async()=>{await prior();await run();};
})();
