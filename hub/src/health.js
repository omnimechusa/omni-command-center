import {createHash,timingSafeEqual} from 'node:crypto';
import {SecretClient} from '@azure/keyvault-secrets';
import {managedCredential} from './graph.js';
import {FEEDS,FEED_CATALOG,catalogPath} from './feeds.js';
import {isOwner,authorizeRead} from './profiles.js';
import {HubError,requireThat,safeReason} from './errors.js';
import feedPolicy from './policy/feeds22.cjs';
export const sourcePolicy=path=>{const catalog=FEED_CATALOG.find(row=>catalogPath(row.path)===path),policy=feedPolicy.policy(path),known=!policy.writer.startsWith('Producer unverified');if(!known&&catalog)return {cadenceSeconds:catalog.hours===null?null:catalog.hours*3600,writer:catalog.writer,cadenceVerified:true,policySource:'tools/pc23/feed-catalog23.json'};return {cadenceSeconds:known&&Number.isFinite(policy.hours)?policy.hours*3600:null,writer:policy.writer,cadenceVerified:known,policySource:'lib/feeds22.js',...(catalog&&catalog.hours!==(Number.isFinite(policy.hours)?policy.hours:null)?{catalogCadenceConflict:true}:{})};};
const optionalState=path=>/\/boards\/(?:cc|lucas|josh|jack|tim)\/(?:settings|sunk|rlearn|ui-decisions24|dispatch-state27|field-decisions27|callback-decisions27|checkin-decisions27|chat-refresh)\.json$/.test(path)||/\/boards\/(?:construction|service)\/todo-state\.json$/.test(path)||/\/tool-runs\//.test(path);
export class Health {
 constructor({persistence,now=()=>new Date(),sources={}}){this.persistence=persistence;this.now=now;const seen=new Set();this.sources={...Object.fromEntries(Object.values(FEEDS).filter(f=>{if(seen.has(f.path))return false;seen.add(f.path);return true;}).map(f=>[f.id,{path:f.path,...sourcePolicy(f.path),optional:optionalState(f.path)}]))};
  for(const [id,definition] of Object.entries(sources)){
   requireThat(/^[a-zA-Z0-9_.-]{1,100}$/.test(id)&&definition&&Object.keys(definition).every(k=>['path','cadenceSeconds','writer','cadenceVerified','optional','observerCadenceSeconds','executionDeadlineSeconds','observerSourceId'].includes(k))&&(definition.cadenceSeconds===null||Number.isFinite(definition.cadenceSeconds)&&definition.cadenceSeconds>0)&&typeof definition.writer==='string'&&definition.writer.length<=500&&(!definition.path||typeof definition.path==='string'),503,'source_config','Source definitions require exact IDs, known/null cadence and writer metadata.');
   if(definition.observerSourceId!==undefined)requireThat(/^[a-zA-Z0-9_.-]{1,100}$/.test(definition.observerSourceId)&&definition.observerSourceId!==id,503,'source_config','Observer must name a distinct registered source.');
   for(const key of ['observerCadenceSeconds','executionDeadlineSeconds'])requireThat(definition[key]===undefined||definition[key]===null||Number.isFinite(definition[key])&&definition[key]>0,503,'source_config','Observer cadence and execution deadline must be explicit positive seconds or unknown/null.');
   this.sources[id]={...definition,cadenceVerified:definition.cadenceVerified!==false,policySource:'HUB_SOURCE_DEFINITIONS'};
  }
  for(const definition of Object.values(this.sources))if(definition.observerSourceId){const observer=this.sources[definition.observerSourceId];requireThat(observer&&!observer.path&&!observer.observerSourceId&&observer.cadenceVerified===true&&observer.cadenceSeconds>0,503,'source_config','Observer requires a registered independent source with verified cadence.');}
 }
 async record(sourceId,{ok,rows=null,error='',at,lastWriterRun,lastWriterGood,sourceTask}={}){
  requireThat(/^[a-zA-Z0-9_.-]{1,100}$/.test(sourceId||'')&&Object.hasOwn(this.sources,sourceId),400,'unknown_source','Heartbeat source is not registered.');
  requireThat(typeof ok==='boolean'&&(rows===null||Number.isInteger(rows)&&rows>=0&&rows<=100000000),400,'invalid_heartbeat','Heartbeat status and row count are invalid.');
  const time=this.now(),stamp=at||time.toISOString();requireThat(Number.isFinite(Date.parse(stamp))&&Date.parse(stamp)<=time.getTime()+60000&&Date.parse(stamp)>=time.getTime()-7*86400000,400,'invalid_heartbeat','Heartbeat time is outside the accepted range.');
  const old=(this.persistence.healthRecord?await this.persistence.healthRecord(sourceId):(await this.persistence.health()).find(r=>r.id===sourceId))||{};
  requireThat(!old.lastHeartbeat||Date.parse(old.lastHeartbeat)<=Date.parse(stamp),409,'stale_heartbeat','A newer heartbeat is already recorded.');
  const validWriterTime=value=>value===null||typeof value==='string'&&Number.isFinite(Date.parse(value))&&Date.parse(value)<=time.getTime()+60000;
  if(lastWriterRun!==undefined)requireThat(validWriterTime(lastWriterRun),400,'invalid_heartbeat','Invalid actual writer run time.');
  if(lastWriterGood!==undefined)requireThat(validWriterTime(lastWriterGood)&&(!lastWriterGood||lastWriterRun===undefined||lastWriterRun&&Date.parse(lastWriterGood)<=Date.parse(lastWriterRun)),400,'invalid_heartbeat','Invalid actual last-good writer time.');
  if(sourceTask!==undefined)requireThat(sourceTask&&Object.keys(sourceTask).every(k=>['taskName','result','state'].includes(k))&&typeof sourceTask.taskName==='string'&&sourceTask.taskName.length<=200&&Number.isInteger(sourceTask.result)&&['Ready','Running','Disabled','Queued','Unknown'].includes(sourceTask.state),400,'invalid_heartbeat','Task provenance must contain bounded name, numeric result and state only.');
  const run=lastWriterRun===undefined?stamp:lastWriterRun||'',good=lastWriterGood===undefined?(ok?run:old.lastGood||''):lastWriterGood||old.lastGood||'';
  requireThat(!old.lastRun||!run||Date.parse(old.lastRun)<=Date.parse(run),409,'stale_writer','A newer writer run is already recorded.');
  const previousHeartbeat=old.lastHeartbeat&&Date.parse(stamp)>Date.parse(old.lastHeartbeat)?old.lastHeartbeat:old.previousHeartbeat||'';
  await this.persistence.heartbeat(sourceId,{lastHeartbeat:stamp,previousHeartbeat,lastRun:run,lastGood:good,lastRead:old.lastRead||'',lastReadGood:old.lastReadGood||'',sourceAsOf:old.sourceAsOf||'',firstRedAt:ok?'':old.firstRedAt||stamp,rows,error:ok?'':safeReason(error||'Writer reported a failure.'),sourceTask:sourceTask?JSON.stringify(sourceTask):old.sourceTask||'',cadenceSeconds:this.sources[sourceId].cadenceSeconds??0,path:this.sources[sourceId].path||'',writer:this.sources[sourceId].writer||'Registered writer; cadence unverified'});
  return {ok:true,sourceId};
 }
 async overview(profile){return this.#overview(definition=>{if(isOwner(profile))return true;try{requireThat(definition.path,403,'forbidden','Internal source.');authorizeRead(profile,definition.path);return true;}catch{return false;}});}
 async overviewSystem(){return this.#overview(()=>true);}
 async #overview(canRead){
  const records=await this.persistence.health(),sources=[];
  for(const row of records)if(!this.sources[row.id]&&row.path)this.sources[row.id]={path:row.path,...sourcePolicy(row.path),optional:optionalState(row.path)};
  const seenPaths=new Set();
  for(const [id,definition] of Object.entries(this.sources)){
   if(!canRead(definition))continue;
   const configured=definition.policySource==='HUB_SOURCE_DEFINITIONS';
   if(definition.path&&!configured&&Object.values(this.sources).some(d=>d.path===definition.path&&d.policySource==='HUB_SOURCE_DEFINITIONS'))continue;
   if(definition.path&&seenPaths.has(definition.path)&&!configured)continue;if(definition.path)seenPaths.add(definition.path);
   const grouped=records.filter(r=>r.id===id||definition.path&&r.path===definition.path),ordered=grouped.sort((a,b)=>Math.max(Date.parse(b.lastRead)||0,Date.parse(b.lastHeartbeat)||0)-Math.max(Date.parse(a.lastRead)||0,Date.parse(a.lastHeartbeat)||0));
   const row={...(ordered[0]||{})};for(const key of ['lastRun','lastGood','lastSourceGood','lastRead','lastReadGood','lastHeartbeat'])row[key]=grouped.map(r=>r[key]).filter(Boolean).sort((a,b)=>Date.parse(b)-Date.parse(a))[0]||'';
   const cadenceSeconds=definition.cadenceSeconds??null,lastRun=row.lastRun||null,writerLastGood=row.lastGood||null,lastGood=writerLastGood||row.lastSourceGood||row.lastReadGood||null;
   const overdue=!!(cadenceSeconds&&writerLastGood&&this.now().getTime()-Date.parse(writerLastGood)>cadenceSeconds*1000);
   const sourceStale=!!(cadenceSeconds&&row.sourceAsOf&&this.now().getTime()-Date.parse(row.sourceAsOf)>cadenceSeconds*1000);
   const sourceFuture=!!(row.sourceAsOf&&Date.parse(row.sourceAsOf)>this.now().getTime()+60000);
   const notCreated=definition.optional===true&&!row.lastRun&&!row.lastReadGood&&!row.lastSourceGood&&(!row.lastRead||row.readMissing===true);
   const error=notCreated?null:row.error||row.readError||(sourceFuture?'The source timestamp is in the future.':null);let status=notCreated?'not-created':error||overdue||sourceStale?'red':lastRun||row.sourceAsOf&&definition.cadenceVerified?'green':'unknown';
   let sourceTask=null;try{const task=JSON.parse(row.sourceTask||'null');if(task&&typeof task.taskName==='string'&&Number.isInteger(task.result)&&['Ready','Running','Disabled','Queued','Unknown'].includes(task.state))sourceTask={taskName:task.taskName,result:task.result,state:task.state};}catch{}
   let observation=null;
   if(sourceTask&&!definition.path){
    const clock=this.now().getTime(),observed=Date.parse(row.lastHeartbeat)||0,due=cadenceSeconds&&writerLastGood?Date.parse(writerLastGood)+cadenceSeconds*1000:null;
    const observerCadenceSeconds=definition.observerCadenceSeconds??null,executionDeadlineSeconds=definition.executionDeadlineSeconds??null;
    const deadline=executionDeadlineSeconds&&lastRun?Date.parse(lastRun)+executionDeadlineSeconds*1000:null;
    const observerDefinition=this.sources[definition.observerSourceId],observerRecord=records.find(r=>r.id===definition.observerSourceId),observerGood=observerRecord?.lastGood||null;
    const observerStatus=!observerDefinition?null:observerRecord?.error||observerGood&&clock-Date.parse(observerGood)>observerDefinition.cadenceSeconds*1000?'red':observerGood?'green':'unknown';
    observation={lastObservedAt:row.lastHeartbeat||null,previousObservedAt:row.previousHeartbeat||null,observedIntervalSeconds:row.previousHeartbeat?(observed-Date.parse(row.previousHeartbeat))/1000:null,observerCadenceSeconds,observerSourceId:definition.observerSourceId||null,observerStatus,observerLastGood:observerGood,completionDueAt:due?new Date(due).toISOString():null,observedAfterDue:!!(due&&observed>=due),executionDeadlineSeconds,executionDeadlineAt:deadline?new Date(deadline).toISOString():null,processHealthy:null,reason:null};
    if(!notCreated&&!error){
     if(sourceTask.state==='Disabled'){status='disabled';observation.reason='Task is disabled; historical completion times are retained.';}
     else if(sourceTask.state==='Running'){
      if(deadline&&clock>deadline&&observed>=deadline){status='red';observation.processHealthy=false;observation.reason='An actual observation confirms the registered execution deadline was exceeded.';}
      else if(deadline&&clock<=deadline&&observerCadenceSeconds&&clock-observed<=observerCadenceSeconds*1000){status='running';observation.processHealthy=true;observation.reason='Recently observed running within its registered deadline; this does not establish feed freshness.';}
      else {status='running-unverified';observation.reason='Task was observed running; a verified deadline and current observer evidence are required to establish process health.';}
     }else if(overdue&&due&&observed<due){status='awaiting-observation';observation.reason='Completion became due after the last actual Scheduler observation; a missed completion is not yet established.';}
     if(observerStatus==='red'){observation.processHealthy=null;if(status==='running')status='running-unverified';observation.reason=(observation.reason||'')+' The registered Scheduler observer is unavailable or overdue; check '+definition.observerSourceId+'. Task completion times have not been restamped.';}
    }
   }
   sources.push({id,sourceTask,path:definition.path||null,lastHeartbeat:row.lastHeartbeat||null,lastRun,lastGood,writerLastGood,lastRead:row.lastRead||null,lastReadGood:row.lastReadGood||null,sourceAsOf:row.sourceAsOf||null,firstRedAt:row.firstRedAt||null,rows:row.rows??null,error,cadenceSeconds,cadenceVerified:definition.cadenceVerified??false,catalogCadenceConflict:definition.catalogCadenceConflict||false,policySource:definition.policySource||null,writer:definition.writer||null,status,overdue:overdue||sourceStale,...(observation?{observation}:{})});
  }
  return {apiVersion:1,at:this.now().toISOString(),red:new Set(sources.filter(s=>s.status==='red').map(s=>s.path||s.id)).size,missing:sources.filter(s=>!s.lastRun&&s.status!=='not-created').length,sources};
 }
 async observe(id,path,{ok,sourceAsOf,rows,error,readable=false,missing=false}={}){
  id=Object.entries(this.sources).find(([,definition])=>definition.path===path)?.[0]||id;
  this.sources[id]={path,...sourcePolicy(path),optional:optionalState(path),...this.sources[id]};const old=(this.persistence.healthRecord?await this.persistence.healthRecord(id):(await this.persistence.health()).find(r=>r.id===id))||{};
  const validSource=sourceAsOf&&Number.isFinite(Date.parse(sourceAsOf))&&Date.parse(sourceAsOf)<=this.now().getTime()+60000;
  const lastSourceGood=validSource&&(ok||readable)?sourceAsOf:old.lastSourceGood||'';
  const future=sourceAsOf&&Date.parse(sourceAsOf)>this.now().getTime()+60000,stale=!!(validSource&&this.sources[id].cadenceSeconds&&this.now().getTime()-Date.parse(sourceAsOf)>this.sources[id].cadenceSeconds*1000),good=(ok||readable&&validSource&&this.sources[id].cadenceSeconds===null)&&!stale&&!future;
  await this.persistence.heartbeat(id,{lastHeartbeat:old.lastHeartbeat||'',lastRun:old.lastRun||'',lastGood:old.lastGood||'',lastSourceGood,sourceTask:old.sourceTask||'',error:old.error||'',lastRead:this.now().toISOString(),lastReadGood:ok||readable?this.now().toISOString():old.lastReadGood||'',firstRedAt:good&&!old.error?'':old.firstRedAt||this.now().toISOString(),sourceAsOf:sourceAsOf||old.sourceAsOf||'',rows:rows===undefined?old.rows??null:rows,readMissing:missing,readError:good?'':safeReason(error||(future?'The source timestamp is in the future.':stale?'The source is older than its registered publication cadence.':'Source read failed.')),path,cadenceSeconds:this.sources[id].cadenceSeconds??0,writer:this.sources[id].writer});return old.lastGood||old.lastSourceGood||old.lastReadGood||null;
 }
}
export function machineAuthenticator(cfg,{secretClient}={}){
 let secrets=secretClient;const cache=new Map();
 return async(headers,sourceId)=>{
  const machine=headers.get('x-omni-machine'),provided=headers.get('x-omni-machine-key');const enrollment=cfg.machines[machine];
  requireThat(machine&&provided&&provided.length<=1000&&enrollment&&Array.isArray(enrollment.sources),401,'invalid_machine','Machine heartbeat enrollment is required.');
  requireThat(enrollment.sources.includes(sourceId),400,'unknown_source','This machine is not enrolled for the heartbeat source.');
  requireThat(/^[a-zA-Z0-9-]{1,127}$/.test(enrollment.secretName||'')&&cfg.keyVaultUrl,503,'machine_config','Machine heartbeat secret is not configured.');
  secrets||=new SecretClient(cfg.keyVaultUrl,managedCredential(cfg));let saved=cache.get(machine);
  if(!saved||saved.until<Date.now()){
   try{const secret=await secrets.getSecret(enrollment.secretName);requireThat(secret.value,503,'machine_config','Machine secret is empty.');saved={value:secret.value,until:Date.now()+300000};cache.set(machine,saved);}catch{throw new HubError(503,'machine_config','Machine heartbeat enrollment is unavailable.');}
  }
  const hash=s=>createHash('sha256').update(s).digest();requireThat(timingSafeEqual(hash(provided),hash(saved.value)),401,'invalid_machine','Machine heartbeat identity is invalid.');return {machine};
 };
}
