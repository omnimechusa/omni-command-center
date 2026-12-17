import {createHash,randomUUID} from 'node:crypto';
import {BOARDS} from './config.js';
import {isOwner,allowedTab,authorizeRead,PEOPLE,ownDataRoot,validateProfileWrite} from './profiles.js';
import {normalizePath} from './paths.js';
import {HubError,requireThat} from './errors.js';
import {safeObject,validateEnvelope,validateWrite} from './contracts.js';
import leadModel from './policy/leadtime.cjs';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const actor=p=>p.dataRoot||p.email.split('@')[0];
const regexEscape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const familyRules={
 'leadtime/items.json':{type:'leadtime',fields:['item','job','jobId','po','poRefs','poStatus','qty','vendor','owner','detail','neededBy','lead','leadDays','leadDaysDefault','shipBuffer','orderBy','orderByManual','s','stage','status','orderedAt','confirmedAt','eta','etaConfirmed','etaHistory','deliverTo','receivingTech','deliveredAt','receivedAt','receivedBy','receiptSource','followUp','notes','snoozeUntil','etaAskedAt','etaAskedBy','etaAskedDay','manualStatus','manualStatusAt','cancelledAt','board','addedAt','source','candidateFingerprint','dismissedFingerprint','needsJobNumber']},
 'maint/callback-links27.json':{type:'callback-link',fields:['originalNumber','originalJobId','relationship','linkedAt']},
 'parking/items.json':{type:'ideas',fields:['title','text','body','kind','lane','createdAt','source','sourceId','sourceDate','sourceLink','status','keptAt','project','projectId','sources','why','weekStart']},
 'parking/from-others27.json':{type:'ideas',fields:['status','reviewedBy','reviewedAt']},
 'parking/suggested27.json':{type:'ideas',fields:['status','reviewedBy']},
 'marketing/settings.json':{type:'settings',fields:['reviewLink','updatedAt']},
 'marketing/reviews.json':{type:'file',fields:['status','draftId','draftedAt','delayUntil','cancelledAt','sentAt','sentTo','subject','body','sentFrom']},
 'content/posts.json':{type:'file',fields:['status','body','editedByTom','date','time','photos','photo','photoUrl','reviewedAt','metaStatus','metaReason','scheduleNote','tomNote','scheduledAt','caption','approvedAt']},
 'content/ideas.json':{type:'ideas',fields:['status','updatedAt','tomNote','answer']},
 'content/questions.json':{type:'file',fields:['answer','status','answeredAt']},
 'proposal/bids.json':{type:'file',fields:['soldAt','lostAt','lostReason','lostNote','crm','status','section','not_bidding','not_bidding_at','might_bid','mightBid','bidding_at','disposition','notBiddingAt','notBiddingReason','_archived','archivedAt']},
 'proposal/crm.json':{type:'file',fields:['status','decided_at','decided_by','updated_at']},
 'proposal/followups.json':{type:'file',fields:['status','due','next_date','note','notes','updated_at','last_contact','doneAt','draft','remindAt','step','custom_next','skipped_steps','snooze_until','picks','relationship','won_at','lost']},
 'jobboard/updateRequests.json':{type:'file',fields:['scope','key','at','status']},
 'cc/replyq.json':{type:'file',fields:['draftId','draftedAt','mailActionStatus','draft','options','reviewedAt','status']},
 'cc/work.json':{type:'file',fields:['s','n','p','chat']},
 'cc/field-actions.json':{type:'file',fields:['title','status']},
 'cc/incidents-decisions.json':{type:'file',fields:['choice','decidedAt']}
};
const decisionNames=['ui-decisions24','dispatch-state27','field-decisions27','callback-decisions27','checkin-decisions27'];
const toolBoards='(?:pipe|plumb|duct|elec|electrical|hpwh|credits|rebates|loadcalc|heatwise|codes|qr|permits)';
const personalCollections=['active','sunk','rlearn'];
const legacyTeamCollections=['work','chatnames','chats-meta','chats','lastreplies','field-actions','incidents-decisions','replyq'];
const requestKinds=profile=>isOwner(profile)?['exception-requests','exception-decisions']:[...(allowedTab(profile,'construction')||allowedTab(profile,'service')?['ops-requests','exception-requests','leadtime-requests']:[]),...(allowedTab(profile,'service')?['callback-link-requests']:[]),...(allowedTab(profile,'hr','uniforms')?['uniform-requests']:[])];
export function fileWriteRules(profile){
 const owner=isOwner(profile),root=owner?'cc':ownDataRoot(profile);
 const exact=[...writeCapabilities(profile).legacyFiles,...writeCapabilities(profile).ownFiles,...['construction','service'].filter(area=>allowedTab(profile,area)).map(area=>BOARDS+'/'+area+'/todo-state.json'),...personalCollections.map(n=>BOARDS+'/'+root+'/'+n+'.json'),...(owner?[BOARDS+'/cc/chat-refresh.json',BOARDS+'/maint/refresh.json',...Object.values(PEOPLE).map(p=>BOARDS+'/people/'+p.email+'.json'),BOARDS+'/jobboard/exclusions.json',BOARDS+'/jobboard/excluded.json',BOARDS+'/jobboard/exception-decisions.json']:[])];
 if(!owner)exact.push(...legacyTeamCollections.map(name=>BOARDS+'/'+root+'/'+name+'.json'));
 const base=BOARDS.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 return {paths:[...new Set(exact)],patterns:[...(owner?['^'+base+'/people/[a-z0-9][a-z0-9._+\\-]{0,63}@omnimechusa\\.com\\.json$','^'+base+'/cc/exception-(?:requests|decisions)/[a-fA-F0-9-]{36}\\.json$','^'+base+'/'+toolBoards+'/(?:config|runs|quotes|settings)\\.json$']:['^'+base+'/'+regexEscape(root)+'/(?:'+(requestKinds(profile).join('|')||'(?!)')+')/[a-fA-F0-9-]{36}\\.json$','^'+base+'/'+regexEscape(root)+'/tools/'+toolBoards+'/(?:config|runs|quotes|settings)\\.json$']),'^'+base+'/'+regexEscape(root)+'/incentives/requests/[a-fA-F0-9-]{36}\\.json$','^'+base+'/'+regexEscape(root)+'/tool-runs/[a-z0-9_-]+/[a-zA-Z0-9_.-]+\\.json$'],textPatterns:['^'+base+'/'+regexEscape(root)+'/tool-runs(?:/[a-zA-Z0-9 _.-]{1,100}){1,5}\\.(?:txt|csv|json)$'],folderPatterns:['^'+base+'/'+regexEscape(root)+'/incentives(?:/requests)?$','^'+base+'/'+regexEscape(root)+'/tool-runs(?:/[a-zA-Z0-9 _.-]{1,100}){0,4}$',...(!owner?['^'+base+'/'+regexEscape(root)+'$','^'+base+'/'+regexEscape(root)+'/tools(?:/'+toolBoards+')?$']:[])],copyPatterns:['^'+base+'/'+regexEscape(root)+'/tool-runs(?:/[a-zA-Z0-9 _.-]{1,100}){1,5}\\.(?:txt|csv|json)$']};
}
export function writeCapabilities(profile){const root=isOwner(profile)?'cc':ownDataRoot(profile);return {legacyFiles:isOwner(profile)?[...Object.keys(familyRules),'uniform/lines.json','mgmt/todos.json','spend/decisions.json','spend/overhead-vendors.json'].map(p=>BOARDS+'/'+p):[...((allowedTab(profile,'service')||allowedTab(profile,'construction'))?['leadtime/items.json']:[]),...(allowedTab(profile,'service')?['maint/callback-links27.json']:[]),...(allowedTab(profile,'hr','uniforms')?['uniform/lines.json']:[])].map(p=>BOARDS+'/'+p),ownFiles:[root+'/settings.json',root+'/inbox.json',...decisionNames.map(n=>root+'/'+n+'.json')].map(p=>BOARDS+'/'+p),toolRoot:BOARDS+'/'+root+'/tool-runs',requestKinds:requestKinds(profile),operatingAreas:['construction','service'].filter(area=>allowedTab(profile,area)),genericGraph:false};}
function ruleFor(profile,path){
 const relative=path.slice(BOARDS.length+1),owner=isOwner(profile);
 if(!path.startsWith(BOARDS+'/'))throw new HubError(403,'write_forbidden','Only explicitly supported board JSON files can be saved.',path);
 const exported=fileWriteRules(profile);requireThat(exported.paths.includes(path)||exported.patterns.some(pattern=>new RegExp(pattern).test(path)),403,'write_forbidden','This path is outside the authenticated profile write rules.');
 if(/^(construction|service)\/todo-state\.json$/.test(relative))return {type:'operating',special:'operating'};
 if(relative==='uniform/lines.json')return {type:'file',special:'uniform'};
 if(owner&&relative==='mgmt/todos.json')return {type:'file',special:'management'};
 if(owner&&familyRules[relative])return familyRules[relative];
 if(owner&&relative==='spend/decisions.json')return {type:'spend',special:'spend'};
 if(owner&&relative==='spend/overhead-vendors.json')return {type:'spend',special:'overhead'};
 if(owner&&/^jobboard\/(?:exception-decisions|exclusions|excluded)\.json$/.test(relative))return {type:'exception',fields:['job','emp','phase','status','decided_by','decided_at','reason','note','excluded','until','updatedAt']};
 if(owner&&/^cc\/exception-decisions\/[a-f0-9-]{36}\.json$/i.test(relative))return {type:'exception',special:'exception-decision'};
 if(owner&&/^cc\/exception-requests\/[a-f0-9-]{36}\.json$/i.test(relative))return {type:'exception',special:'exception-request'};
 if(new RegExp('^'+regexEscape(owner?'cc':ownDataRoot(profile))+'/incentives/requests/([a-f0-9-]{36})\\.json$','i').test(relative))return {type:'file',special:'incentive-request'};
 if(relative=== (owner?'cc':ownDataRoot(profile))+'/inbox.json')return {type:'file',fields:['kind','ref','title','text','project','projectId','seat','when','status','requestedAt','deferUntilDesk','chatContext','source','createdAt','priority','from','proj','chat','was']};
 const root=owner?'cc':ownDataRoot(profile);
 if(!owner){const collection=legacyTeamCollections.find(name=>relative===root+'/'+name+'.json');if(collection)return {type:'settings',special:'legacy-personal',collection};}
 if(personalCollections.some(n=>relative===root+'/'+n+'.json'))return {type:'settings',special:'settings'};
 if(owner&&['cc/chat-refresh.json','maint/refresh.json'].includes(relative))return {type:'file',special:'refresh'};
 if(owner&&/^people\/[a-z0-9][a-z0-9._+\-]{0,63}@omnimechusa\.com\.json$/.test(relative))return {type:'settings',special:'profile'};
 if(owner&&new RegExp('^'+toolBoards+'/(config|runs|quotes|settings)\\.json$').test(relative)||!owner&&new RegExp('^'+regexEscape(root)+'/tools/'+toolBoards+'/(config|runs|quotes|settings)\\.json$').test(relative))return {type:'settings',special:'tool'};
 if(relative===root+'/settings.json')return {type:'settings',special:'settings'};
 if(decisionNames.some(name=>relative===root+'/'+name+'.json'))return {type:'file',fields:['action','until','actor','status','at']};
 if(new RegExp('^'+regexEscape(root)+'/tool-runs/[a-z0-9_-]+/[a-zA-Z0-9_.-]+\\.json$').test(relative))return {type:'settings',special:'tool'};
 if(!owner){
  if(relative==='leadtime/items.json')return familyRules[relative];
  if(relative==='maint/callback-links27.json')return familyRules[relative];
  const request=relative.match(new RegExp('^'+regexEscape(ownDataRoot(profile))+'/(ops-requests|exception-requests|leadtime-requests|callback-link-requests|uniform-requests)/([a-f0-9-]{36})\\.json$','i'));
  if(request)return {type:'file',special:'request',kind:request[1],id:request[2]};
 }
 throw new HubError(403,'write_forbidden','This profile cannot save this file.',path);
}
function changedRows(before,after){
 requireThat(object(after.docs),400,'invalid_document','An existing docs map is required.');
 requireThat(Object.keys(before.docs||{}).every(id=>Object.hasOwn(after.docs,id)),400,'deletion_forbidden','Existing records must be retained.');
 return Object.entries(after.docs).filter(([id,row])=>!equal(row,before.docs?.[id]));
}
function requireFields(previous,row,fields){
 requireThat(object(row),400,'invalid_document','A record must be an object.');
 for(const key of new Set([...Object.keys(previous||{}),...Object.keys(row)])){
  if(equal(previous?.[key],row[key]))continue;
  requireThat([...fields,'_at','_by','by','who','actor','updatedAt','id'].includes(key),400,'invalid_change','This action cannot change record field: '+key+'.');
 }
}
function validateActor(value,profile){requireThat(value===profile.email||isOwner(profile)&&['Tom','tcm@omnimechusa.com'].includes(value),403,'actor_mismatch','Changed actor metadata must identify the signed-in person.');}
function validateStamp(value){requireThat(typeof value==='string'&&Number.isFinite(Date.parse(value))&&Date.parse(value)<=Date.now()+60000,400,'invalid_date','Changed action timestamps must be valid and not in the future.');return value;}
function stampRow(row,profile,at,previous={}){
 const next={...row,_at:row._at||at,_by:row._by||profile.email};
 validateStamp(next._at);
 for(const key of ['_by','by','who','reviewedBy','decided_by','etaAskedBy','requested_by','linkedBy'])if(Object.hasOwn(next,key)&&next[key]!==previous?.[key])validateActor(next[key],profile);
 if(Object.hasOwn(next,'actor')&&next.actor!==previous?.actor)requireThat([actor(profile),profile.email].includes(next.actor),403,'actor_mismatch','Changed actor metadata must identify this board actor.');
 return next;
}
function statusChecks(path,row){
 if(path.endsWith('/from-others27.json'))requireThat(['New','Doing','Done','No'].includes(row.status),400,'invalid_status','Invalid request status.');
 if(path.endsWith('/suggested27.json'))requireThat(['kept','dismissed'].includes(row.status),400,'invalid_status','Invalid suggestion status.');
 if(path.endsWith('/items.json')&&path.includes('/parking/'))requireThat(['business','personal'].includes(row.kind)&&['idea','parked'].includes(row.lane),400,'invalid_idea','Idea kind and lane must retain their legacy values.');
 if(Object.hasOwn(row,'action'))requireThat(['dismiss','snooze','done','read','ok','not_ok','snooze14d'].includes(row.action),400,'invalid_action','Unsupported decision action.');
 if(row.until)requireThat(Number.isFinite(Date.parse(row.until)),400,'invalid_date','Invalid snooze time.');
}
export class Actions {
 constructor({store,persistence,now=()=>new Date()}){Object.assign(this,{store,persistence,now});}
 async perform(profile,type,input){
  validateEnvelope(input);const path=normalizePath(input.path);const rule=ruleFor(profile,path);
  requireThat(type==='file'||type===rule.type,400,'action_mismatch','Action type does not match this file.');
  let document=input.content;if(typeof document==='string'){try{document=JSON.parse(document);}catch{throw new HubError(400,'invalid_json','Only JSON document writes are supported.');}}
  requireThat(object(document)||rule.special==='legacy-personal'&&rule.collection==='chats'&&Array.isArray(document),400,'invalid_document','The exact collection JSON shape is required.');safeObject(document);
  requireThat(Buffer.byteLength(JSON.stringify(document))<=1024*1024,413,'action_too_large','Action exceeds the bounded JSON write size.');
  const operationDigest=createHash('sha256').update(JSON.stringify([path,document,input.ifMatch||null])).digest('hex');
  const prior=await this.prior(profile,input.operationId,operationDigest);if(prior)return prior;
  input={...input,operationDigest};
  if(rule.special==='request')return this.request(profile,rule,document,input);
  const snapshot=await this.snapshot(path);let next=structuredClone(document);const before=snapshot.document,at=this.now().toISOString();
  if(rule.special==='incentive-request'){
   const id=path.split('/').at(-1).slice(0,-5);requireThat(!snapshot.version,409,'immutable_request','Existing incentive requests cannot be overwritten.');
   requireThat(Object.keys(next).every(k=>['request_id','address','requested_at'].includes(k))&&uuid.test(id)&&next.request_id===id&&typeof next.address==='string'&&next.address.trim()===next.address&&next.address.length>0&&next.address.length<=240&&!/[\r\n\x00]/.test(next.address),400,'invalid_incentive_request','Submit the existing one-address incentive request shape for this request ID.');validateStamp(next.requested_at);
   return this.commit(profile,path,before,next,snapshot.version,input);
  }else if(rule.special==='refresh'){
   requireThat(Object.keys(next).every(k=>['requestedAt','account','by'].includes(k))&&typeof next.requestedAt==='string',400,'invalid_refresh','Only the existing refresh request fields are supported.');validateStamp(next.requestedAt);if(next.account)validateActor(next.account,profile);if(next.by)validateActor(next.by,profile);
  }else if(rule.special==='profile'){
   validateProfileWrite(path.slice((BOARDS+'/people/').length,-5),next);
   if(next.by)validateActor(next.by,profile);
  }else if(rule.special==='operating'){
   const rows=changedRows(before,next);requireThat(rows.length===1&&next.changedId===rows[0][0],400,'invalid_change','One changed operating record is required.');
   const [id,row]=rows[0];requireFields(before.docs?.[id],row,['status','due','assignee','revision']);
   requireThat((!next.by||next.by===profile.email)&&(!next.actor||next.actor===actor(profile))&&(!row.by||row.by===profile.email)&&(!row.actor||row.actor===actor(profile)),403,'actor_mismatch','Operating action cannot impersonate another actor.');
   const patch=Object.fromEntries(['status','due','assignee'].filter(k=>Object.hasOwn(row,k)&&!equal(row[k],before.docs?.[id]?.[k])).map(k=>[k,row[k]]));
   return this.operating(profile,{area:path.slice(BOARDS.length+1).split('/')[0],itemId:id,patch,ifMatch:input.ifMatch,operationId:input.operationId},operationDigest);
  }else if(rule.special==='uniform'||rule.special==='management'){
   const rows=changedRows(before,next);requireThat(rows.length>0&&(isOwner(profile)||rows.length===1),400,'invalid_change','Submit an attributed list record change.');
   for(const [id,row] of rows){
    const previous=before.docs?.[id];
    if(rule.special==='uniform'){
     if(!isOwner(profile))requireThat(!previous,403,'uniform_append_only','Team uniform actions append a new order only.');
     requireFields(previous,row,['Title','EmployeeName','Department','GarmentType','GarmentLabel','Color','Size','Length','Quantity','OrderDate','_new','_q','addedBy']);
     uniformFields(row._q?{...row,...row._q}:row);
     if(row._q)requireThat(Object.keys(row._q).every(k=>uniformKeys.includes(k)),400,'invalid_uniform','Only garment fields can be queued.');
    }else{
     const fields=row._q||row;requireThat(Object.keys(fields).every(k=>['Title','Priority','Status','Description','DueDate','AssignedEmail','AssignedTo'].includes(k)||(!row._q&&['_new','addedBy','_at','_by'].includes(k))),400,'invalid_management','Only existing Management To Do fields can be queued.');
     requireThat(!fields.Status||['New','In progress','Blocked','Completed'].includes(fields.Status),400,'invalid_management','Invalid Management status.');
     if(previous)requireFields(previous,row,['_q']);else requireThat(typeof row.Title==='string'&&row.Title.trim()&&row.Title.length<=500,400,'invalid_management','A bounded title is required.');
    }
    next.docs[id]=stampRow({...row,...(!previous?{_new:true,addedBy:profile.email}:{})},profile,at,previous);
   }
  }else if(rule.special==='settings'||rule.special==='tool'||rule.special==='legacy-personal'){
   requireThat(!/"(?:access[_-]?token|refresh[_-]?token|client[_-]?secret|password|sessionKey|api[_-]?key|private[_-]?key)"\s*:/i.test(JSON.stringify(next)),400,'invalid_settings','Credentials do not belong in board settings.');
   if(before.docs&&next.docs)changedRows(before,next);
  }else if(rule.special==='spend'){
   for(const field of Object.keys(next))requireThat(['keys','docs','recommendations','updatedAt','version'].includes(field),400,'invalid_spend','Unsupported Spend field.');
   for(const field of ['keys','docs'])for(const [key,row] of Object.entries(next[field]||{})){
    if(equal(row,before[field]?.[key]))continue;
    requireThat(object(row)&&Object.keys(row).every(k=>['status','category','at','who'].includes(k))&&['ok','not_ok','snooze14d','history-ok'].includes(row.status),400,'invalid_spend','Invalid Spend decision.');if(row.who)validateActor(row.who,profile);else row.who=profile.email;row.at=row.at?validateStamp(row.at):at;
   }
   for(const map of ['keys','docs','recommendations'])requireThat(Object.keys(before[map]||{}).every(k=>Object.hasOwn(next[map]||{},k)),400,'deletion_forbidden','Existing Spend decisions must be retained.');
   for(const action of Object.values(next.recommendations||{}))requireThat(['approve','dismiss','done','ok','not_ok','snooze14d'].includes(action),400,'invalid_spend','Invalid recommendation decision.');
  }else if(rule.special==='overhead'){
   requireThat(Object.keys(next).every(k=>['confirmed','newSinceConfirmation','updatedAt','source','version'].includes(k))&&Array.isArray(next.confirmed)&&next.confirmed.every(v=>typeof v==='string'&&v.length<300)&&(before.confirmed||[]).every(v=>next.confirmed.includes(v)),400,'invalid_overhead','Invalid overhead vendor confirmation.');
  }else if(rule.special==='exception-request'||rule.special==='exception-decision'){
   requireThat(isOwner(profile),403,'forbidden','Owner approval is required.');
   if(rule.special==='exception-request')this.validateException(profile,next);
   else{requireThat(uuid.test(next.id||'')&&['approved','denied'].includes(next.status)&&Object.keys(next).every(k=>['id','status','decided_by','decided_at','note'].includes(k)),400,'invalid_exception','Invalid exception decision.');next.decided_by=profile.email;next.decided_at=at;}
  }else{
   const rows=changedRows(before,next);
   requireThat(rows.length>0,400,'no_changes','No supported record changes were submitted.');
   const topAllowed=new Set([...Object.keys(before),'docs','updatedAt','version','changedId','by','actor']);
   for(const key of Object.keys(next))requireThat(topAllowed.has(key)&& (['docs','updatedAt','version','changedId','by','actor'].includes(key)||equal(next[key],before[key])),400,'invalid_document','Source metadata must remain unchanged.');
   if(!isOwner(profile))requireThat(rows.length===1,400,'invalid_change','One attributed company record can be changed per action.');
   for(const [id,row] of rows){
    requireThat(id.length<=250&&!['__proto__','prototype','constructor'].includes(id),400,'invalid_id','Invalid record ID.');
    const previous=before.docs?.[id];requireFields(previous,row,rule.fields);statusChecks(path,row);
    if(path.endsWith('/jobboard/updateRequests.json')){requireThat(!previous&&['job','all'].includes(row.scope)&&row.status==='pending'&&(row.scope==='job'?/^[a-z0-9_-]{1,100}$/i.test(String(row.key)):row.key===null),400,'invalid_job_refresh','Only new bounded job/all read-only refresh requests are accepted.');validateStamp(row.at);}
    if(/\/jobboard\/(?:exclusions|excluded)\.json$/.test(path))requireThat(typeof row.job==='string'&&row.job.length<=120&&typeof row.emp==='string'&&row.emp.length<=200&&typeof row.excluded==='boolean'&&typeof row.reason==='string'&&row.reason.length<=4000,400,'invalid_exclusion','Exclusions require the exact job, employee, flag and bounded reason.');
    if(path.endsWith('/inbox.json'))requireThat(!/send|delete|credential/i.test(row.kind||'')&&['newchat','ask','fix','done','archive','task','note','email'].includes(row.kind||''),400,'invalid_queue','Unsupported queue action.');
    if(rule.type==='leadtime'){
     row.who=profile.email;if(row.receivedBy!==previous?.receivedBy&&Object.hasOwn(row,'receivedBy'))row.receivedBy=profile.email;
     requireThat(previous||isOwner(profile),403,'new_lead_forbidden','Team actions must name an existing lead.');
     if(!previous||row.stage!==previous.stage)requireThat(['requested','ordered','hold','delivered','cancelled'].includes(row.stage),400,'invalid_lead_stage','Invalid Lead Times stage.');
     if(!previous||row.status!==previous.status)requireThat(['NEEDS REVIEW','NEEDS QUOTE','PRICING','WAITING ON SUBMITTAL','READY TO ORDER','NOT ORDERED','ON HOLD','NOT RECEIVED','ORDERED - NO CONFIRMATION','NEEDS DATE','CONFIRMED','IN TRANSIT','WILL CALL READY','PARTIAL','BACKORDERED','DELIVERED','CANCELLED'].includes(row.status),400,'invalid_lead_status','Invalid Lead Times status.');
     for(const key of ['eta','neededBy','orderBy'])if(row[key]&&row[key]!==previous?.[key])requireThat(/^\d{4}-\d{2}-\d{2}$/.test(row[key])&&Number.isFinite(Date.parse(row[key]))&&new Date(row[key]).toISOString().slice(0,10)===row[key],400,'invalid_date','Lead Times dates must be real calendar dates.');
     for(const [key,max] of [['leadDays',1000],['shipBuffer',100]])if(row[key]!==null&&row[key]!==undefined&&row[key]!==previous?.[key])requireThat(Number.isInteger(row[key])&&row[key]>=0&&row[key]<=max,400,'invalid_lead_duration','Invalid Lead Times day count.');
     if(!equal(previous?.notes,row.notes)&&Array.isArray(previous?.notes))requireThat(Array.isArray(row.notes)&&previous.notes.every((note,n)=>equal(note,row.notes[n])),400,'deletion_forbidden','Existing Lead Times notes must be retained.');
     if(!isOwner(profile)){
      requireThat(allowedTab(profile,previous.board||'construction'),403,'forbidden','Lead is outside this operating area.');
      const teamFields=['eta','etaConfirmed','etaHistory','etaAskedAt','etaAskedBy','etaAskedDay','notes','stage','status','s','deliveredAt','receivedAt','receivedBy','manualStatus','manualStatusAt','cancelledAt'];
      requireFields(leadModel.normalize(previous),row,teamFields);row.actor=actor(profile);
     }
    }
    if(rule.type==='callback-link'){
     const index=await this.store.json(BOARDS+'/service/jobs-index.json');const matches=(index.jobs||[]).filter(j=>String(j.jobNumber)===String(row.originalNumber));requireThat(matches.length===1,400,'ambiguous_original','Choose one exact original job number.');
     const callbacks=await this.store.json(BOARDS+'/maint/callbacks.json');requireThat(callbacks.docs?.[id],400,'unknown_callback','Callback record does not exist.');
     row.originalJobId=matches[0].jobId;row.relationship='Manually linked by '+profile.email;row.linkedAt=at;
    }
    next.docs[id]=path.endsWith('/jobboard/updateRequests.json')?row:stampRow(row,profile,at,previous);
   }
   if(Object.hasOwn(next,'by')&&next.by!==before.by)validateActor(next.by,profile);if(Object.hasOwn(next,'actor')&&next.actor!==before.actor)requireThat(next.actor===actor(profile),403,'actor_mismatch','Operating actor does not match this profile.');
  }
  if(rule.special!=='legacy-personal')next.updatedAt=next.updatedAt?validateStamp(next.updatedAt):at;return this.commit(profile,path,before,next,snapshot.version,input);
 }
 async snapshot(path){try{const {bytes,meta}=await this.store.read(path);return {document:JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,'')),version:meta.eTag};}catch(error){if(error.status===404)return {document:{docs:{}},version:null};throw error;}}
 async commit(profile,path,before,after,version,input={},options={}){
  if(!options.folder&&!options.auditedRestore)validateWrite(path,after);
  requireThat(!version||input.ifMatch===version,409,'version_required','Refresh and submit the current file ETag before saving.');
  const operationId=input.operationId||randomUUID(),digest=input.operationDigest||createHash('sha256').update(JSON.stringify([path,after,input.ifMatch])).digest('hex');
  const contextual=async promise=>{try{return await promise;}catch(error){if(error instanceof HubError&&error.source==='hub')error.source=path;throw error;}};
  const reservation=await contextual(this.persistence.reserve(operationId,profile.email,digest));
  if(!reservation.fresh){if(reservation.status==='completed')return reservation.result;throw new HubError(409,'operation_pending','This operation is already recorded; refresh before retrying.');}
  await contextual(this.persistence.audit(operationId,profile.email,{status:'prepared',path,when:this.now().toISOString(),who:profile.acceptancePrincipal||profile.email,actor:actor(profile),...(options.rolloutReason?{rolloutReason:options.rolloutReason}:{}),...(profile.acceptancePrincipal?{effectiveProfile:profile.email,acceptanceOnly:true}:{}),before,after,...(options.auditedRestore?{restoreOf:input.restoreOf,contractMode:'exact-audited-pretest-baseline'}:{})}));
  try{
   const meta=await this.store.write(path,options.text?Buffer.from(after):Buffer.from(JSON.stringify(after)),version,options);const result={ok:true,path,id:meta.id,eTag:meta.eTag,operationId,staging:this.store.staging,...(options.folder?{name:path.split('/').at(-1),folder:{}}:{})};
   await this.persistence.audit(operationId,profile.email,{status:'completed',result});return result;
  }catch(error){await contextual(this.persistence.audit(operationId,profile.email,{status:'failed',reason:error instanceof HubError?error.code:'save_unavailable'}));if(error instanceof HubError&&error.source==='hub')error.source=path;throw error;}
 }
 async prior(profile,id,digest){if(!id)return null;requireThat(/^[A-Za-z0-9_-]{1,80}$/.test(id),400,'invalid_operation','Invalid operation ID.');const old=await this.persistence.operation(id,profile.email);if(!old)return null;requireThat(old.digest===digest,409,'operation_conflict','Operation ID belongs to a different action.');if(old.status==='completed')return old.result;throw new HubError(409,'operation_pending','This operation is already recorded; refresh before retrying.');}
 async operating(profile,input,providedDigest){
  requireThat(object(input)&&Object.keys(input).every(k=>['area','itemId','patch','ifMatch','operationId'].includes(k)),400,'invalid_action','Invalid operating action envelope.');
  requireThat(['construction','service'].includes(input.area)&&allowedTab(profile,input.area)&&/^[-\w]{1,80}$/.test(input.itemId||''),400,'invalid_action','Invalid operating area or record.');
  requireThat(object(input.patch)&&Object.keys(input.patch).length>0&&Object.keys(input.patch).every(k=>['status','due','assignee'].includes(k)),400,'invalid_change','Only operating status, due date and assignee can change.');
  const operationDigest=providedDigest||createHash('sha256').update(JSON.stringify([input.area,input.itemId,input.patch])).digest('hex');const prior=await this.prior(profile,input.operationId,operationDigest);if(prior)return prior;
  if(input.patch.status)requireThat(['open','done'].includes(input.patch.status),400,'invalid_status','Invalid operating status.');
  if(Object.hasOwn(input.patch,'due'))requireThat(input.patch.due===''||/^\d{4}-\d{2}-\d{2}$/.test(input.patch.due)&&Number.isFinite(Date.parse(input.patch.due))&&new Date(input.patch.due).toISOString().slice(0,10)===input.patch.due,400,'invalid_date','Invalid due date.');
  if(input.patch.assignee)requireThat(['Tom','Lucas','Josh','Jack','Tim','Crew'].includes(input.patch.assignee),400,'invalid_assignee','Invalid operating assignee.');
  const path=BOARDS+'/'+input.area+'/todo-state.json',snapshot=await this.snapshot(path),at=this.now().toISOString(),revision=input.operationId||randomUUID();
  const next={docs:{...(snapshot.document.docs||{})},updatedAt:at,by:profile.email,actor:actor(profile),changedId:input.itemId};
  next.docs[input.itemId]={status:'open',...(next.docs[input.itemId]||{}),...input.patch,id:input.itemId,by:profile.email,actor:actor(profile),_at:at,revision};
  return this.commit(profile,path,snapshot.document,next,snapshot.version,{...input,operationDigest,operationId:revision,ifMatch:input.ifMatch||snapshot.version});
 }
 validateException(profile,value){
  requireThat(object(value)&&uuid.test(value.id||'')&&value.status==='pending'&&['Construction','Service'].includes(value.review_area)&&typeof value.job==='string'&&value.job.length>0&&value.job.length<=120&&typeof value.note==='string'&&value.note.length<=4000&&Object.keys(value).every(k=>['id','job','employee','phase','review_area','requested_by','requested_at','note','status'].includes(k)),400,'invalid_exception','Invalid pending exception request.');
  requireThat(!value.requested_by||value.requested_by===profile.email,403,'actor_mismatch','The request must name the authenticated actor.');
 }
 async request(profile,rule,value,input){
  requireThat(requestKinds(profile).includes(rule.kind),403,'forbidden','This profile cannot submit this company request kind.');
  if(rule.kind==='exception-requests')requireThat(allowedTab(profile,String(value.review_area||'').toLowerCase()),403,'forbidden','This profile cannot request review in that operating area.');
  requireThat(value.id===rule.id&&uuid.test(value.id)&&value.status==='pending'&&(value.by||value.requested_by)===profile.email&&(!value.actor||value.actor===actor(profile)),403,'actor_mismatch','Company request identity must match the signed-in actor.');
  if(rule.kind==='ops-requests')return this.operating(profile,{area:value.area,itemId:value.itemId,patch:value.patch,operationId:value.id},input.operationDigest);
  if(rule.kind==='leadtime-requests'){
   requireThat(allowedTab(profile,value.area),403,'forbidden','This profile cannot act in that operating area.');
   requireThat(['construction','service'].includes(value.area)&&/^[-\w]{1,100}$/.test(value.itemId||'')&&object(value.change)&&Object.keys(value.change).every(k=>['action','value'].includes(k))&&['asked','eta','received','complete','cancelled','push','note'].includes(value.change.action),400,'invalid_lead_action','Invalid Lead Times action.');
   if(value.change.action==='push')requireThat([1,7,14,30].includes(Number(value.change.value)),400,'invalid_lead_action','Invalid date push.');
   if(value.change.action==='eta')requireThat(/^\d{4}-\d{2}-\d{2}$/.test(value.change.value)&&Number.isFinite(Date.parse(value.change.value)),400,'invalid_date','Invalid ETA date.');
   if(value.change.action==='note')requireThat(typeof value.change.value==='string'&&value.change.value.trim().length>0&&value.change.value.length<=1500,400,'invalid_note','A bounded note is required.');
   const path=BOARDS+'/leadtime/items.json',snapshot=await this.snapshot(path),old=snapshot.document.docs?.[value.itemId];requireThat(old&&!old._deleted&&(old.board||'construction')===value.area,403,'unknown_lead','Lead is not in the specified operating area.');
   const at=this.now().toISOString(),day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(this.now());
   const next=structuredClone(snapshot.document);next.docs[value.itemId]={...leadModel.change(old,value.change,profile.email,at,day),actor:actor(profile)};next.updatedAt=at;
   return this.commit(profile,path,snapshot.document,next,snapshot.version,{...input,operationId:value.id,ifMatch:snapshot.version});
  }
  if(rule.kind==='callback-link-requests'){
   requireThat(allowedTab(profile,'service'),403,'forbidden','This profile cannot link service callbacks.');
   requireThat(value.area==='service'&&/^[-\w]{1,100}$/.test(value.itemId||'')&&object(value.change)&&Object.keys(value.change).length===1&&typeof value.change.originalNumber==='string',400,'invalid_callback','Invalid original-job link.');
   const index=await this.store.json(BOARDS+'/service/jobs-index.json'),callbacks=await this.store.json(BOARDS+'/maint/callbacks.json');const matches=(index.jobs||[]).filter(j=>String(j.jobNumber)===value.change.originalNumber);requireThat(matches.length===1&&callbacks.docs?.[value.itemId],400,'invalid_callback','Choose a published original job and existing callback.');
   const path=BOARDS+'/maint/callback-links27.json',snapshot=await this.snapshot(path),at=this.now().toISOString(),next=structuredClone(snapshot.document);next.docs||={};next.docs[value.itemId]={originalNumber:value.change.originalNumber,originalJobId:matches[0].jobId,relationship:'Manually linked by '+profile.email,linkedAt:at};next.updatedAt=at;
   return this.commit(profile,path,snapshot.document,next,snapshot.version,{...input,operationId:value.id,ifMatch:snapshot.version});
  }
  if(rule.kind==='uniform-requests'){
   requireThat(object(value.fields)&&Object.keys(value.fields).every(k=>uniformKeys.includes(k)),400,'invalid_uniform','Only garment fields can be submitted.');
   uniformFields(value.fields);const path=BOARDS+'/uniform/lines.json',snapshot=await this.snapshot(path),at=this.now().toISOString(),next=structuredClone(snapshot.document);next.docs||={};requireThat(!next.docs[value.id],409,'immutable_request','Uniform request already exists.');next.docs[value.id]={...value.fields,_new:true,addedBy:profile.email,_by:profile.email,_at:at};next.updatedAt=at;
   return this.commit(profile,path,snapshot.document,next,snapshot.version,{...input,operationId:value.id,ifMatch:snapshot.version});
  }
  const requestPath=normalizePath(input.path),snapshot=await this.snapshot(requestPath);requireThat(!snapshot.version,409,'immutable_request','The request already exists.');
  if(rule.kind==='exception-requests')this.validateException(profile,value);
  else if(rule.kind==='uniform-requests'){
   const fields=value.fields,allowed=['Title','EmployeeName','Department','GarmentType','GarmentLabel','Color','Size','Length','Quantity','OrderDate'];requireThat(object(fields)&&Object.keys(fields).every(k=>allowed.includes(k))&&Number.isInteger(fields.Quantity)&&fields.Quantity>=1&&fields.Quantity<=2&&typeof fields.EmployeeName==='string'&&typeof fields.GarmentType==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(fields.OrderDate),400,'invalid_uniform','Invalid uniform garment fields.');
  }else{
   requireThat(['construction','service'].includes(value.area)&&/^[-\w]{1,100}$/.test(value.itemId||'')&&object(value.change),400,'invalid_request','Invalid company request.');
   if(rule.kind==='leadtime-requests')requireThat(Object.keys(value.change).every(k=>['action','value'].includes(k))&&['asked','eta','received','complete','cancelled','push','note'].includes(value.change.action),400,'invalid_lead_action','Invalid Lead Times request.');
   else requireThat(value.area==='service'&&Object.keys(value.change).length===1&&typeof value.change.originalNumber==='string',400,'invalid_callback','Invalid original-job request.');
  }
  // Preserve immutable legacy requests for unchanged PC collectors; operating requests above apply directly.
  const next={...value,...(rule.kind==='exception-requests'?{requested_by:profile.email,requested_at:this.now().toISOString()}:{by:profile.email,actor:actor(profile),requestedAt:this.now().toISOString()})};
  return this.commit(profile,requestPath,snapshot.document,next,null,{...input,operationId:value.id});
 }
 async profileRollout(profile,input){
  requireThat(isOwner(profile),403,'forbidden','Only an owner can release existing boards.');
  requireThat(object(input)&&Object.keys(input).every(k=>['email','hub','operationId'].includes(k))&&/^[a-z0-9][a-z0-9._+\-]{0,63}@omnimechusa\.com$/.test(input.email||'')&&['on','off'].includes(input.hub),400,'invalid_rollout','Name an existing company profile and its Hub flag only.');
  const path=BOARDS+'/people/'+input.email+'.json',snapshot=await this.snapshot(path);requireThat(snapshot.version&&(!Object.hasOwn(snapshot.document,'email')||snapshot.document.email?.toLowerCase()===input.email),409,'rollout_profile_unavailable','An existing matching profile is required; no new board was created.');
  return {...await this.commit(profile,path,snapshot.document,{...snapshot.document,hub:input.hub},snapshot.version,{operationId:input.operationId||randomUUID(),ifMatch:snapshot.version}),profile:input.email,hub:input.hub};
 }
 async profileRollback(profile,input){
  requireThat(object(input)&&Object.keys(input).every(k=>['reason','operationId'].includes(k))&&['migration-unavailable','board-load-failed'].includes(input.reason),400,'invalid_rollback','Only your own profile can return to the previous transport.');
  const path=BOARDS+'/people/'+profile.email+'.json',snapshot=await this.snapshot(path);requireThat(snapshot.version&&(!Object.hasOwn(snapshot.document,'email')||snapshot.document.email?.toLowerCase()===profile.email),409,'rollback_profile_unavailable','Your existing profile must be readable before its transport flag can change.');
  const next={...snapshot.document,hub:'off'};return {...await this.commit(profile,path,snapshot.document,next,snapshot.version,{operationId:input.operationId||randomUUID(),ifMatch:snapshot.version},{rolloutReason:input.reason}),hub:'off',profile:profile.email,reason:input.reason};
 }
 async restore(profile,input){
  const teamAcceptance=this.store.staging===true&&['tcm@omnimechusa.com','engineering@omnimechusa.com'].includes(profile.acceptancePrincipal);
  requireThat(isOwner(profile)||teamAcceptance,403,'forbidden','Only an owner or owner-operated staging acceptance can restore its audited action.');
  requireThat(object(input)&&Object.keys(input).every(k=>['restoreOf','ifMatch','operationId'].includes(k))&&/^[A-Za-z0-9_-]{1,80}$/.test(input.restoreOf||''),400,'invalid_restore','Name the recorded operation to restore.');
  const original=await this.persistence.auditSnapshot(input.restoreOf,profile.email);
  requireThat(original?.status==='completed'&&original.path&&original.before&&original.after,409,'restore_unavailable','The completed original action snapshot is unavailable.');
  const rule=ruleFor(profile,original.path);requireThat(['spend','leadtime'].includes(rule.type)||teamAcceptance&&['operating','settings'].includes(rule.type),403,'restore_forbidden','Exact acceptance undo is limited to Spend and Lead Times actions.');
  const operationDigest=createHash('sha256').update(JSON.stringify(['restore',input.restoreOf,input.ifMatch])).digest('hex'),prior=await this.prior(profile,input.operationId,operationDigest);if(prior)return prior;
  const snapshot=await this.snapshot(original.path);requireThat(equal(snapshot.document,original.after),409,'restore_conflict','Another action changed the source; the exact original cannot be restored safely.');
  return this.commit(profile,original.path,snapshot.document,original.before,snapshot.version,{...input,operationDigest},{auditedRestore:true});
 }
 toolPath(profile,path,{folder=false}={}){
  const relative=path.slice(BOARDS.length+1),root=isOwner(profile)?'cc':ownDataRoot(profile);
  requireThat(fileWriteRules(profile)[folder?'folderPatterns':'textPatterns'].some(pattern=>new RegExp(pattern).test(path)),403,'tool_path_forbidden','Tool path is outside the exported actor-scoped rules.');
  if(folder){authorizeRead(profile,path);return path;}
  requireThat(path.startsWith(BOARDS+'/')&&relative.startsWith(root+'/tool-runs')&&new RegExp('^'+regexEscape(root)+'/tool-runs(?:/[a-zA-Z0-9 _.-]{1,100}){'+(folder?'0,4':'1,5')+'}$').test(relative),403,'tool_path_forbidden','Tool saves must stay in the authenticated actor tool-runs folder.');
  if(!folder)requireThat(/\.(?:txt|csv|json)$/i.test(path),400,'tool_format','Only saved tool text, CSV and JSON are supported.');
  authorizeRead(profile,path);return path;
 }
 async text(profile,input){
  validateEnvelope(input);const path=this.toolPath(profile,normalizePath(input.path));requireThat(typeof input.content==='string'&&Buffer.byteLength(input.content)<=1024*1024,400,'invalid_text','A bounded tool text file is required.');
  let snapshot={bytes:Buffer.from(''),meta:{eTag:null}};try{snapshot=await this.store.read(path);}catch(error){if(error.status!==404)throw error;}
  const digest=createHash('sha256').update(JSON.stringify([path,input.content,input.ifMatch||null])).digest('hex'),prior=await this.prior(profile,input.operationId,digest);if(prior)return prior;
  return this.commit(profile,path,snapshot.bytes.toString(),input.content,snapshot.meta.eTag,{...input,operationDigest:digest},{text:true});
 }
 async folder(profile,input){
  requireThat(object(input)&&Object.keys(input).every(k=>['path','operationId'].includes(k)),400,'invalid_folder','Invalid folder action.');
  const path=this.toolPath(profile,normalizePath(input.path),{folder:true});
  try{const meta=await this.store.meta(path);requireThat(meta.folder,409,'not_folder','The existing source is not a folder.');return {ok:true,path,id:meta.id,name:meta.name,folder:{},eTag:meta.eTag,existing:true,staging:this.store.staging};}catch(error){if(error.status!==404)throw error;}
  return this.commit(profile,path,null,{folder:true},null,input,{folder:true});
 }
 async copy(profile,input){
  requireThat(object(input)&&Object.keys(input).every(k=>['sourcePath','path','itemId','parentId','name','ifMatch','operationId'].includes(k)),400,'invalid_copy','Invalid tool copy action.');
  if(input.itemId||input.parentId){
   requireThat(input.itemId&&input.parentId&&!input.path&&!input.sourcePath&&typeof input.name==='string'&&input.name.length<=100&&!/[\\/]/.test(input.name),400,'invalid_copy','Selected-drive source/parent IDs and one filename are required.');
   const source=await this.store.resolveItem(input.itemId),parent=await this.store.resolveItem(input.parentId);authorizeRead(profile,source.path);authorizeRead(profile,parent.path);requireThat(parent.folder,400,'not_folder','The selected copy parent must be a folder.');
   input={sourcePath:source.path,path:normalizePath(parent.path+'/'+input.name),ifMatch:input.ifMatch,operationId:input.operationId};
  }
  const source=authorizeRead(profile,normalizePath(input.sourcePath)),destination=this.toolPath(profile,normalizePath(input.path));requireThat(source!==destination,400,'invalid_copy','Choose a different destination.');
  const value=await this.store.read(source);requireThat(Buffer.from(value.bytes.toString()).equals(value.bytes),400,'binary_copy_forbidden','Only UTF-8 saved tool content can be copied.');return this.text(profile,{path:destination,content:value.bytes.toString(),ifMatch:input.ifMatch,operationId:input.operationId});
 }
}
const uniformKeys=['Title','EmployeeName','Department','GarmentType','GarmentLabel','Color','Size','Length','Quantity','OrderDate'];
function uniformFields(fields){
 requireThat(object(fields)&&Number.isInteger(Number(fields.Quantity))&&Number(fields.Quantity)>=1&&Number(fields.Quantity)<=2&&typeof fields.EmployeeName==='string'&&fields.EmployeeName.trim()&&typeof fields.GarmentType==='string'&&fields.GarmentType.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(fields.OrderDate||'')&&Number.isFinite(Date.parse(fields.OrderDate)),400,'invalid_uniform','Garment, employee, quantity 1–2 and a valid date are required.');
 for(const key of uniformKeys.filter(k=>k!=='Quantity'))if(fields[key]!==undefined)requireThat(typeof fields[key]==='string'&&fields[key].length<=250,400,'invalid_uniform','Uniform fields must be bounded text.');
}
