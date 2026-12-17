import {sha256} from './runtime.mjs';
import {JobBlocked} from './errors.mjs';
// Uses existing staging/health storage passed by main. Does not create containers/tables.
export function azureJobAdapters({container,healthStore}){
  if(!container||!healthStore?.heartbeat)throw new JobBlocked('job_storage_missing');
  const blob=key=>container.getBlockBlobClient('jobs-state/'+sha256(Buffer.from(key))+'.json');
  async function read(key){try{return JSON.parse((await blob(key).downloadToBuffer()).toString('utf8'));}catch(error){if(error.statusCode===404)return null;throw error;}}
  const state={get:read,async put(key,value){const data=Buffer.from(JSON.stringify(value));await blob(key).uploadData(data,{blobHTTPHeaders:{blobContentType:'application/json'}});}};
  const lease={async runExclusive(key,callback){
    const lock=container.getBlockBlobClient('jobs-lock/'+sha256(Buffer.from(key))+'.lock');
    try{await lock.upload('',0,{conditions:{ifNoneMatch:'*'}});}catch(error){if(![409,412].includes(error.statusCode))throw error;}
    const client=lock.getBlobLeaseClient();let acquired;
    try{acquired=await client.acquireLease(60);}catch{throw new JobBlocked('job_already_running_or_lease_unavailable');}
    let lost=false,pending=Promise.resolve();const interval=setInterval(()=>{pending=pending.then(()=>client.renewLease()).catch(()=>{lost=true;});},20000);
    // A cancelled lease aborts reads/publication only if the callback checks its fenced state.
    const guard=()=>{if(lost)throw new JobBlocked('job_lease_lost');};
    try{const result=await callback({guard,leaseId:acquired.leaseId});guard();return result;}finally{clearInterval(interval);await pending;try{await client.releaseLease();}catch{/* expires naturally */}}
  }};
  const publisher={async stage({job,occurrence,runKey,outputs}){
    const artifacts=[];
    for(const output of outputs){const key='jobs-runs/'+job+'/'+runKey+'/'+sha256(Buffer.from(output.path));const target=container.getBlockBlobClient(key);try{await target.uploadData(output.data,{conditions:{ifNoneMatch:'*'},metadata:{sha256:output.sha256,path:Buffer.from(output.path).toString('base64url')}});}catch(error){if(![409,412].includes(error.statusCode))throw error;const existing=await target.getProperties();if(existing.metadata?.sha256!==output.sha256)throw new JobBlocked('job_stage_idempotency_conflict');}
      const verified=await target.downloadToBuffer();if(sha256(verified)!==output.sha256)throw new JobBlocked('job_artifact_readback_failed');artifacts.push({path:output.path,blobKey:key,sha256:output.sha256,bytes:verified.length});}
    const manifest=Buffer.from(JSON.stringify({job,occurrence,runKey,outputs:outputs.map(({path,sha256})=>({path,sha256}))}));const target=container.getBlockBlobClient('jobs-runs/'+job+'/'+runKey+'/manifest.json');
    try{await target.uploadData(manifest,{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'application/json'}});}catch(error){if(![409,412].includes(error.statusCode))throw error;const existing=await target.downloadToBuffer();if(!existing.equals(manifest))throw new JobBlocked('job_stage_manifest_conflict');}
    const verifiedManifest=await target.downloadToBuffer();if(!verifiedManifest.equals(manifest))throw new JobBlocked('job_manifest_readback_failed');
    return {manifestKey:'jobs-runs/'+job+'/'+runKey+'/manifest.json',artifacts,readBackVerified:true};
  }};
  return {state,lease,publisher,health:{record:(id,row)=>healthStore.heartbeat(id,{lastRun:row.lastRun,lastGood:row.lastGood||'',rows:row.rows??0,error:row.error||'',mode:'shadow',attempts:row.attempts})}};
}
