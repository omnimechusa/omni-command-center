import {randomUUID,createHash} from 'node:crypto';
import {ROOT} from './config.js';
import {createAuthenticator} from './auth.js';
import {resolveProfile,isOwner,authorizeRead,filterContent,PEOPLE} from './profiles.js';
import {normalizePath} from './paths.js';
import {feedPath} from './feeds.js';
import {validateFeed,contractStatus} from './contracts.js';
import {Actions,writeCapabilities,fileWriteRules} from './actions.js';
import {Health,machineAuthenticator} from './health.js';
import {HubError,requireThat,errorResponse} from './errors.js';
import {createAlertDispatcher} from './alerts.js';
import {PersonalMigration} from './personal.js';
import {createLegacyPlanroomPolicy} from './legacy-planroom-credentials28.js';
const json=(data,status=200)=>({status,jsonBody:data,headers:{'content-type':'application/json'}});
const publicMeta=meta=>Object.fromEntries(Object.entries(meta).filter(([key])=>['id','name','size','eTag','lastModifiedDateTime','file','folder','parentReference'].includes(key)));
export function createApp({cfg,store,persistence,authenticate,health,machineAuth,jobInvoker,alert,legacyPlanroomPolicy}={}){
 store.legacyPlanroomPolicy||=legacyPlanroomPolicy||createLegacyPlanroomPolicy({cfg});
 authenticate||=createAuthenticator(cfg);health||=new Health({persistence,sources:cfg.sourceDefinitions||{}});machineAuth||=machineAuthenticator(cfg);const actions=new Actions({store,persistence});
 const dispatchAlert=alert||createAlertDispatcher(cfg,{persistence}),personal=new PersonalMigration({store,persistence});
 async function body(request){
  requireThat((request.headers.get('content-type')||'').split(';')[0]==='application/json',400,'invalid_content_type','Submit an application/json request.');
  const limit=new URL(request.url).pathname==='/v1/actions/migrate-personal'?12*1024*1024:1024*1024;
  requireThat(Number(request.headers.get('content-length')||0)<=limit,413,'action_too_large','Request exceeds the JSON body limit.');
  let text;try{text=await request.text();}catch{throw new HubError(400,'invalid_json','Request JSON could not be read.');}
  requireThat(Buffer.byteLength(text)<=limit,413,'action_too_large','Request exceeds the JSON body limit.');
  try{return JSON.parse(text);}catch{throw new HubError(400,'invalid_json','Request body must be valid JSON.');}
 }
 async function handle(request){
  const url=new URL(request.url),method=request.method.toUpperCase(),requestId=randomUUID();const headers={'cache-control':'no-store','x-hub-staging':String(cfg.staging),'x-request-id':requestId};
  const origin=request.headers.get('origin');
  if(origin){if(!cfg.origins.includes(origin))return errorResponse(new HubError(403,'origin_forbidden','This browser origin is not allowed.'),requestId);headers['access-control-allow-origin']=origin;headers.vary='Origin';headers['access-control-expose-headers']='ETag,X-Hub-Staging,X-Request-ID,X-Hub-Contract-Status';}
  if(method==='OPTIONS')return {status:204,headers:{...headers,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'Authorization,Content-Type,If-Match'+(cfg.staging?',X-Omni-Acceptance-Profile':''),'access-control-max-age':'600'}};
  let sourcePath,sourceId;
  try{
   if(url.pathname==='/v1/heartbeat'&&method==='POST'&&!request.headers.has('authorization')){
    const input=await body(request);requireThat(Object.keys(input).every(k=>['sourceId','ok','rows','error','at','lastWriterRun','lastWriterGood','sourceTask'].includes(k)),400,'invalid_heartbeat','Invalid heartbeat fields.');await machineAuth(request.headers,input.sourceId);return {...json(await health.record(input.sourceId,input)),headers:{...headers,'content-type':'application/json'}};
   }
   const identity=await authenticate(request.headers);
   let profile=await resolveProfile(identity,p=>store.json(p),async(path,error)=>{
    // Exact source/code only. No upstream bodies, personal records or secrets in logs.
    if(isOwner({role:'owner',finance:true,email:identity.upn})){
     // Owner bootstrap is deliberately independent of optional owner-profile file availability.
     await health.observe('profile-bootstrap',path,{ok:false,error:'Owner profile source unavailable ('+(error.code||'read_failed')+'): '+path}).catch(()=>{});
    }
   },{ownerFallbackOn:cfg.ownerFallbackOn===true});
   const acceptance=request.headers.get('x-omni-acceptance-profile');
   if(acceptance){
    requireThat(cfg.staging===true&&store.staging===true&&isOwner(profile),403,'acceptance_forbidden','Profile acceptance requires an authenticated owner and the isolated staging overlay.');
    const upn=acceptance.toLowerCase();requireThat(Object.values(PEOPLE).some(p=>p.email===upn),400,'acceptance_profile','Only an existing assigned team profile can be exercised.');
    const operator=profile.email;profile=await resolveProfile({upn},p=>store.json(p));profile.acceptancePrincipal=operator;
    headers['x-hub-acceptance-operator']=operator;headers['x-hub-acceptance-profile']=profile.email;
   }
   let response;
   if(url.pathname==='/v1/me'&&method==='GET')response=json({apiVersion:1,profile,capabilities:{staging:cfg.staging,writeMode:cfg.staging?'staging':'production',writes:writeCapabilities(profile),fileWrites:fileWriteRules(profile),manualJobs:isOwner(profile)&&cfg.staging?cfg.manualJobs||[]:[]}});
   else if(url.pathname==='/v1/personal/migration'&&method==='GET'){
    requireThat([...url.searchParams.keys()].length===0,400,'invalid_migration','Migration status accepts no identity or path overrides.');response=json(await personal.status(profile));
   }else if(url.pathname.startsWith('/v1/lists/')&&method==='GET'){
    const id=url.pathname.slice('/v1/lists/'.length),paths={'uniform-lines':ROOT+'/boards/uniform/lines.json','uniform-archive':ROOT+'/boards/uniform/archive.json','management-todos':ROOT+'/boards/mgmt/todos.json'};
    requireThat(Object.hasOwn(paths,id)&&[...url.searchParams.keys()].length===0,404,'unknown_list','Only the existing uniform and Management mirrors are supported.');
    sourcePath=authorizeRead(profile,paths[id]);sourceId='list-'+id;const {bytes,meta}=await store.read(sourcePath);let value;try{value=JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));}catch{throw new HubError(503,'invalid_source','Existing list mirror is not valid JSON.',sourcePath);}
    requireThat(value.docs&&typeof value.docs==='object'&&!Array.isArray(value.docs),503,'invalid_source','Existing list mirror lacks its docs map.');
    response=json({value:Object.entries(value.docs).filter(([,r])=>!r._deleted).map(([key,row])=>({id:String(row.listId||key),fields:{...row,...row._q}})),sourcePath,mode:'existing-mirror',upstream:id==='management-todos'?'PC delegated Joyce-site sync; direct Hub access forbidden':'Existing Microsoft Lists sync'});
    if(meta.eTag)response.headers.etag=meta.eTag;await health.observe(sourceId,sourcePath,{ok:true,sourceAsOf:value.updatedAt,rows:Object.keys(value.docs).length}).catch(()=>{});
   }
   else if(url.pathname==='/v1/health'&&method==='GET'){
    requireThat([...url.searchParams.keys()].every(key=>key==='sourceId')&&url.searchParams.getAll('sourceId').length<=1,400,'invalid_query','Health accepts one sourceId parameter only.');
    const selected=url.searchParams.get('sourceId');if(selected!==null)requireThat(/^[A-Za-z0-9_.-]{1,100}$/.test(selected),400,'invalid_query','Invalid Health source ID.');
    let overview=await health.overview(profile);
    if(selected!==null){
     const sources=overview.sources.filter(source=>source.id===selected);requireThat(sources.length===1,404,'unknown_source','This Health source is unavailable to this profile.');
     overview={...overview,sources,red:new Set(sources.filter(source=>source.status==='red').map(source=>source.path||source.id)).size,missing:sources.filter(source=>!source.lastRun&&source.status!=='not-created').length};
    }
    if(isOwner(profile)&&cfg.alertsEnabled)for(const source of overview.sources){
     const result=await dispatchAlert(source).catch(()=>({status:'unavailable'}));
     if(selected!==null)source.alertStatus=['disabled','not_due','already_attempted','sent','delivery_unconfirmed','unavailable'].includes(result?.status)?result.status:'unavailable';
    }
    response=json(overview);
   }
   else if(url.pathname==='/v1/heartbeat'&&method==='POST'){
    requireThat(isOwner(profile),403,'forbidden','Owner or enrolled machine heartbeat identity required.');const input=await body(request);requireThat(Object.keys(input).every(k=>['sourceId','ok','rows','error','at','lastWriterRun','lastWriterGood','sourceTask'].includes(k)),400,'invalid_heartbeat','Invalid heartbeat fields.');response=json(await health.record(input.sourceId,input));
   }else if(url.pathname.startsWith('/v1/feeds/')&&method==='GET'){
    const name=url.pathname.slice('/v1/feeds/'.length);requireThat(name&&!name.includes('/'),404,'unknown_feed','Unknown feed endpoint.');
    requireThat([...url.searchParams.keys()].every(k=>['path','op','itemId','driveId'].includes(k))&&[...new Set(url.searchParams.keys())].every(k=>url.searchParams.getAll(k).length===1),400,'invalid_query','Unsupported or duplicate feed parameters.');
    let op=url.searchParams.get('op')||'json';requireThat(['text','json','bytes','stat','list'].includes(op),400,'invalid_operation','Unsupported file read operation.');
    if(url.searchParams.has('driveId'))requireThat(url.searchParams.get('driveId')===await store.graph.drive(),403,'foreign_drive','Only the selected site drive is available.');
    let path;
    if(name!=='file'){
     requireThat(!url.searchParams.has('path')&&!url.searchParams.has('itemId'),400,'invalid_query','Named feeds cannot override the server path.');path=feedPath(name,profile);
    }else{
     requireThat(url.searchParams.has('path')!==url.searchParams.has('itemId'),400,'invalid_query','Provide exactly one path or selected-drive itemId.');
     path=url.searchParams.has('itemId')?(await store.resolveItem(url.searchParams.get('itemId'))).path:normalizePath(url.searchParams.get('path'));
    }
    authorizeRead(profile,path);
    if(!url.searchParams.has('op')&&name!=='file'&&contractStatus(path).format==='text')op='text';
    sourcePath=path;sourceId=name==='file'?'file-'+createHash('sha256').update(path).digest('hex').slice(0,24):name;
    if(op==='stat')response=json(publicMeta(await store.meta(path)));
    else if(op==='list'){
     const rows=await store.list(path);response=json({value:rows.filter(row=>{try{authorizeRead(profile,normalizePath(row.path));return true;}catch{return false;}}).map(publicMeta)});
    }else{
     const result=await store.read(path),declared=contractStatus(path);if(declared.registered&&declared.sourceValidated)validateFeed(path,result.bytes,{mode:'read'});const bytes=filterContent(profile,path,result.bytes);let contentType=result.meta.file?.mimeType||'application/octet-stream';
     if(op==='json'){let data;try{data=JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));}catch{throw new HubError(503,'invalid_source','Source is not valid JSON.',path);}response=json(data);}
     else {contentType=op==='text'?'text/plain; charset=utf-8':contentType;response={status:200,body:op==='text'?bytes.toString('utf8'):bytes,headers:{'content-type':contentType}};}
     if(result.meta.eTag)response.headers={...response.headers,etag:result.meta.eTag};
     const contract=contractStatus(path);response.headers={...response.headers,'x-hub-contract-status':!contract.registered?'unregistered':contract.sourceValidated?'source-validated':'registered-unverified'};
    }
    const value=response.jsonBody;const sourceAsOf=value&&['source_updated_at','scorecard_as_of','asOf','updatedAt','updated','ranAt','checked_at','generated_at','lastModifiedDateTime'].map(k=>value[k]).find(v=>typeof v==='string'&&Number.isFinite(Date.parse(v)));
    const rows=Array.isArray(value)?value.length:value?.docs?Object.keys(value.docs).length:Array.isArray(value?.visits)?value.visits.length:Array.isArray(value?.jobs)?value.jobs.length:undefined;
    await health.observe(sourceId,path,{ok:true,sourceAsOf,rows}).catch(()=>{});
   }else if(url.pathname.startsWith('/v1/actions/')&&method==='POST'){
    const type=url.pathname.slice('/v1/actions/'.length);requireThat(['file','operating','leadtime','callback-link','ideas','spend','settings','exception','restore','text','folder','copy','job-run','migrate-personal','profile-rollback','profile-rollout'].includes(type),404,'unknown_action','Unknown action endpoint.');const input=await body(request);
    if(type==='profile-rollout')response=json(await actions.profileRollout(profile,input));
    else if(type==='profile-rollback')response=json(await actions.profileRollback(profile,input));
    else if(type==='migrate-personal')response=json(await personal.import(profile,input));
    else if(type==='job-run'){
     requireThat(isOwner(profile)&&cfg.staging===true,403,'job_run_forbidden','Only an owner may invoke an explicitly enabled shadow job on staging.');
     requireThat(input&&Object.keys(input).every(k=>['job','operationId'].includes(k))&&['service-index','qbo-finance'].includes(input.job)&&Array.isArray(cfg.manualJobs)&&cfg.manualJobs.includes(input.job)&&/^[A-Za-z0-9_-]{1,80}$/.test(input.operationId||''),403,'job_run_forbidden','This registered shadow job is not manually enabled.');
     requireThat(typeof jobInvoker==='function',503,'job_adapter_unavailable','The registered shadow job adapter is not available.');
     const digest=createHash('sha256').update('job-run|'+input.job).digest('hex'),prior=await persistence.reserve(input.operationId,profile.email,digest);
     if(!prior.fresh){requireThat(prior.status==='completed',409,'operation_pending','The shadow job is already recorded.');response=json(prior.result);}
     else{
      await persistence.audit(input.operationId,profile.email,{status:'prepared',path:'job:'+input.job,who:profile.email,actor:profile.email,when:new Date().toISOString(),before:null,after:{job:input.job,mode:'shadow'}});
      try{const result=await jobInvoker({job:input.job,operationId:input.operationId});requireThat(result&&Buffer.byteLength(JSON.stringify(result))<32768,503,'job_result_invalid','The shadow job did not return a bounded receipt.');const receipt={...result,operationId:input.operationId,staging:true};await persistence.audit(input.operationId,profile.email,{status:'completed',result:receipt});response=json(receipt);}
      catch(error){await persistence.audit(input.operationId,profile.email,{status:'failed',reason:error instanceof HubError?error.code:'shadow_job_failed'});throw error;}
     }
    }else{
     try{response=json(['operating','restore','text','folder','copy'].includes(type)?await actions[type](profile,input):await actions.perform(profile,type,input));}
     catch(error){if(error instanceof HubError&&error.source==='hub'&&typeof input.path==='string'){try{error.source=normalizePath(input.path);}catch{}}throw error;}
    }
   }else throw new HubError(404,'not_found','Unknown Hub endpoint.');
   return {...response,headers:{...headers,...response.headers}};
  }catch(error){if(!sourcePath&&error instanceof HubError&&error.code==='contract_failed'&&error.source!=='hub'){sourcePath=error.source;sourceId='file-'+createHash('sha256').update(sourcePath).digest('hex').slice(0,24);}if(sourcePath&&sourceId){if(error instanceof HubError)error.source=sourcePath;const lastGood=await health.observe(sourceId,sourcePath,{ok:false,missing:error.status===404,error:error instanceof HubError?error.message:'Source could not be read.'}).catch(()=>null);if(error instanceof HubError)error.lastGood=lastGood;}const response=errorResponse(error,requestId);return {...response,headers:{...headers,...response.headers}};}
 }
 return {handle,health,actions,alert:dispatchAlert};
}
