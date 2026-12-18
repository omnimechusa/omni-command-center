import feedPolicy from './policy/feeds22.cjs';
import {validateFeed} from './contracts.js';
import {createAlertDispatcher} from './alerts.js';

// Runs without an open browser or a signed-in Windows session. It reads only the
// server-owned source registry and writes only health/audit records, never feeds.
export async function scanHealth(runtime,{now=()=>new Date(),parallelism=4,dispatch}={}){
 const {health,store,persistence,cfg}=runtime;
 const unique=new Map();
 for(const [id,definition] of Object.entries(health.sources)){
  if(definition.path&&!unique.has(definition.path))unique.set(definition.path,{id,...definition});
 }
 const pending=[...unique.values()];let cursor=0,checked=0,failed=0,optionalMissing=0;
 const worker=async()=>{
  while(cursor<pending.length){
   const source=pending[cursor++];
   try{
    const result=await store.read(source.path);let value=null;
    if(/\.json$/i.test(source.path)){
     try{value=JSON.parse(result.bytes.toString('utf8').replace(/^\uFEFF/,''));}
     catch{throw Object.assign(Error('The published source is not valid JSON.'),{code:'invalid_source'});}
     validateFeed(source.path,value);
    }
    const freshness=feedPolicy.describe(source.path,value,result.meta.lastModifiedDateTime,now().getTime());
    const rows=Array.isArray(value)?value.length:Array.isArray(value?.items)?value.items.length:Array.isArray(value?.jobs)?value.jobs.length:value?.docs&&typeof value.docs==='object'?Object.keys(value.docs).length:0;
    const future=freshness.asOf&&Date.parse(freshness.asOf)>now().getTime()+60000;
    const stale=freshness.stale||future;
    const why=future?'The source timestamp is in the future; its writer must correct it.':!freshness.asOf?'The source does not supply an as-of date and has no usable file timestamp.':
     'No new publish has arrived within the registered cadence. '+freshness.writer+'; last source date '+freshness.asOf+'.';
    await health.observe(source.id,source.path,{ok:!stale,sourceAsOf:freshness.asOf,rows,error:stale?why:'',readable:true});
    checked++;if(stale)failed++;
   }catch(error){
    if(source.optional===true&&error.status===404){optionalMissing++;continue;}
    failed++;checked++;
    await health.observe(source.id,source.path,{ok:false,error:error.code==='invalid_source'?error.message:'The registered source could not be read ('+(error.code||'unavailable')+'). Retry Health; check its named writer if it remains unavailable.'});
   }
  }
 };
 await Promise.all(Array.from({length:Math.max(1,Math.min(8,parallelism))},worker));
 // This internal overview is not a user identity or a token-validation bypass.
 if(typeof health.overviewSystem!=='function')throw Error('Internal health overview is not configured.');
 const overview=await health.overviewSystem();
 const alert=dispatch||createAlertDispatcher(cfg,{persistence,now});
 const results=[];
 for(const source of overview.sources.filter(s=>s.status==='red')){
  try{results.push({source:source.id,...await alert(source)});}
  catch{results.push({source:source.id,status:'delivery_unavailable'});}
 }
 return {checked,failed,optionalMissing,red:overview.red,alerts:results};
}

export function registerHealthTimer(app,getRuntime,env=process.env){
 if(env.HUB_HEALTH_TIMER_ENABLED!=='1')return false;
 app.timer('omniHubHealth',{schedule:'0 */5 * * * *',runOnStartup:false,useMonitor:true,
  handler:async(_timer,context)=>{
   const result=await scanHealth(getRuntime());
   context.log('Omni Hub health',JSON.stringify({checked:result.checked,red:result.red,alertsSent:result.alerts.filter(a=>a.status==='sent').length}));
  }});
 return true;
}
