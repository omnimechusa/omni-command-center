import {createHash} from 'node:crypto';
import {JobBlocked,errorCode} from './errors.mjs';
export const sha256=value=>createHash('sha256').update(value).digest('hex');
export const bytes=value=>Buffer.isBuffer(value)?value:Buffer.from(typeof value==='string'?value:JSON.stringify(value));
// lease must be distributed (not an in-process mutex). state and staged artifacts are durable.
export function createRunner({lease,state,health,publisher,sleep=ms=>new Promise(r=>setTimeout(r,ms)),now=()=>new Date()}){
  if(!lease?.runExclusive||!state?.get||!state?.put||!health?.record||!publisher?.stage)throw new JobBlocked('durable_job_adapters_missing');
  return async function run(job,occurrence){
    if(!occurrence||typeof occurrence!=='string')throw new JobBlocked('scheduled_occurrence_required');
    return lease.runExclusive('jobs/'+job.id,async(fence={})=>{
      const guard=fence.guard||(()=>{});guard();
      const key='jobs/'+job.id,previous=await state.get(key)||{};
      if(previous.completedOccurrences?.includes(occurrence))return {status:'duplicate',job:job.id,occurrence,publication:previous.publication,outputs:previous.outputs};
      let failure,attempts=0,prepared;const sourceNow=now().toISOString();
      for(let attempt=0;attempt<=3;attempt++){
        attempts++;
        try{
          // Builders may GET source APIs; never publish or send themselves.
          const result=prepared?.result??await job.build({now:sourceNow,occurrence});
          if(!Array.isArray(result.outputs)||!result.outputs.length)throw new JobBlocked('job_has_no_outputs');
          const outputs=prepared?.outputs??result.outputs.map(output=>{
            if(!job.paths.includes(output.path))throw new JobBlocked('output_path_not_allowlisted');
            output.validate(output.value);const data=bytes(output.value);return {path:output.path,data,sha256:sha256(data)};
          });
          prepared={result,outputs};
          // Idempotency keys let a retry safely repeat a partially completed staging batch.
          const runKey=sha256(Buffer.from(job.id+'|'+occurrence));
          guard();const publication=await publisher.stage({job:job.id,occurrence,runKey,outputs});
          const completed=[...(previous.completedOccurrences||[]),occurrence].slice(-1000);
          const good={...previous,lastRun:now().toISOString(),lastGood:now().toISOString(),rows:result.rows??null,error:null,firstFailureAt:null,attempts,completedOccurrences:completed,outputs:outputs.map(({path,sha256})=>({path,sha256})),mode:'shadow',publication};
          guard();await state.put(key,good);try{await health.record(job.id,good);}catch{return {status:'staged',job:job.id,occurrence,outputs:good.outputs,publication,attempts,healthPending:true};}
          return {status:'staged',job:job.id,occurrence,outputs:good.outputs,publication,attempts};
        }catch(error){failure=errorCode(error);if(error instanceof JobBlocked)break;if(attempt<3)await sleep(1000*2**attempt);}
      }
      const bad={...previous,lastRun:now().toISOString(),error:failure,firstFailureAt:previous.error&&previous.firstFailureAt?previous.firstFailureAt:now().toISOString(),attempts,mode:'shadow'};
      guard();await state.put(key,bad);try{await health.record(job.id,bad);}catch{/* durable job state retains the failure for the next health reconciliation */}
      return {status:'failed',job:job.id,error:failure,attempts};
    });
  };
}
export function eligibleForCutover(proofs){
  // Merely running a fixture or comparing two copies of one snapshot is never a migration proof.
  const good=proofs.filter(p=>p.actual===true&&p.published===true&&p.match===true&&p.pcRunId&&p.hubRunId&&p.outputHashes&&p.sourceAsOf&&p.schemaValid===true);
  return new Set(good.map(p=>p.pcRunId)).size>=2&&new Set(good.map(p=>p.hubRunId)).size>=2;
}
export function healthStatus(last,cadenceMs,at=new Date()){
  if(!Number.isFinite(cadenceMs)||cadenceMs<=0||!Number.isFinite(at.getTime()))throw new JobBlocked('health_cadence_or_clock_invalid');
  const time=at.getTime(),good=Date.parse(last.lastGood),valid=Number.isFinite(good)&&good<=time,age=valid?time-good:Infinity;
  const red=!!last.error||!valid||age>cadenceMs;
  const failedAt=Date.parse(last.firstFailureAt),firstRun=Date.parse(last.firstSeenAt||last.lastRun);
  const redSince=last.error&&Number.isFinite(failedAt)?failedAt:valid?good+cadenceMs:firstRun;
  return {red,alertEligible:red&&Number.isFinite(redSince)&&redSince<=time&&time-redSince>cadenceMs*2,lastGood:last.lastGood??null,error:last.error??null};
}
