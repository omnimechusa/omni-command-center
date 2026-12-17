import {createHash} from 'node:crypto';
import {HubError} from '../errors.js';
import {isOwner,OWNERS} from '../profiles.js';
import {azureJobAdapters} from './azure-state.mjs';
import {externalReaders,managedSecrets} from './external-readers.mjs';
import {createJobs,paths} from './integration.mjs';
import {createRunner,sha256} from './runtime.mjs';
import {validateServiceIndex} from './contracts.mjs';
import {compareLegacy} from './comparison.mjs';
const CORE_RESERVED=Symbol('verified-core-owner-audit');
const PRODUCER_REF='jobs-evidence/service-index/pc-producer-reference.json';
const REF='jobs-evidence/service-index/pc-reference.json',DIFF='jobs-evidence/service-index/all-fields-diff.json';
function requireThat(value,status,code,message){if(!value)throw new HubError(status,code,message);}
export function createJobInvoker(cfg,runtime,options={}){
  let initialized;
  async function initialize(){
    if(initialized)return initialized;
    initialized=(async()=>{
      const persistence=runtime.persistence,shared=options.shared||runtime.store.graph;
      const storage=options.adapters||azureJobAdapters({container:options.container||persistence.overlayBlobs,healthStore:persistence});
      const readers=options.readers||externalReaders({secrets:await managedSecrets(cfg),lease:storage.lease});
      const service=createJobs({...readers,shared}).find(job=>job.id==='service-index');
      const run=createRunner({...storage,...(options.now?{now:options.now}:{})});
      return {shared,storage,service,run};
    })().catch(error=>{initialized=null;throw error;});return initialized;
  }
  async function invoke(jobId,occurrence,context={}){
    // Core's existing handler calls invoker({job,operationId}) AFTER owner authentication,
    // allowlist/staging checks and an actor-bound prepared audit. Verify that durable proof.
    if(jobId&&typeof jobId==='object'){
      const input=jobId;
      requireThat(Object.keys(input).every(k=>['job','operationId','pcReference'].includes(k))&&input.job==='service-index'&&/^[A-Za-z0-9_-]{1,80}$/.test(input.operationId||''),400,'job_envelope_invalid','Only the configured service-index job and operationId are accepted.');
      requireThat(cfg.staging===true&&Array.isArray(cfg.manualJobs)&&cfg.manualJobs.includes(input.job),403,'job_not_enabled','This manual shadow job is not configured.');
      const expected=createHash('sha256').update('job-run|'+input.job+(input.pcReference?'|'+(input.pcReference.sha256||''):'')).digest('hex'),prepared=[];
      for(const email of OWNERS){const row=await runtime.persistence.operation(input.operationId,email);if(row&&row.status==='prepared'&&row.digest===expected&&row.who===email&&row.actor===email&&row.path==='job:'+input.job)prepared.push(row);}
      requireThat(prepared.length===1,403,'job_owner_audit_missing','A unique authenticated owner prepared audit is required.');
      return invoke(input.job,'manual-'+input.operationId,{profile:{role:'owner',finance:true,email:prepared[0].who},operationId:input.operationId,pcReference:input.pcReference,[CORE_RESERVED]:true});
    }
    const {profile,operationId}=context;
    let producer;
    if(context.pcReference!==undefined){
      const ref=context.pcReference;
      requireThat(ref&&typeof ref==='object'&&Object.keys(ref).every(k=>['contentBase64','sha256','capturedAt','writerTask','writerSourceSHA256'].includes(k))&&ref.writerTask==='Omni Maintenance Pull'&&ref.writerSourceSHA256==='97cc0f543f1592730753d10f199a6b1d1dfaccb062a96f3d430c39eb835906d3',400,'pc_reference_provenance_invalid','The fixed actual PC producer provenance is required.');
      requireThat(typeof ref.contentBase64==='string'&&ref.contentBase64.length<=940000&&/^[A-Za-z0-9+/]*={0,2}$/.test(ref.contentBase64)&&/^[0-9a-f]{64}$/.test(ref.sha256||''),400,'pc_reference_invalid','A bounded exact PC file snapshot and SHA256 are required.');
      const raw=Buffer.from(ref.contentBase64,'base64');requireThat(raw.toString('base64')===ref.contentBase64&&sha256(raw)===ref.sha256,400,'pc_reference_hash_invalid','PC file bytes do not match their receipt.');
      let document;try{document=validateServiceIndex(JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,'')));}catch{throw new HubError(400,'pc_reference_schema_invalid','PC snapshot is not the legacy service-index contract.');}
      const checked=Date.parse(ref.capturedAt),at=options.now?options.now().getTime():Date.now(),source=Date.parse(document.updatedAt);
      requireThat(Number.isFinite(checked)&&checked<=at+60000&&at-checked<=300000&&Number.isFinite(source)&&source<=checked+60000&&checked-source<=7200000,400,'pc_reference_stale','A recent capture of an actual PC writer output is required.');
      producer={raw,document,sha256:ref.sha256,capturedAt:ref.capturedAt,writerTask:ref.writerTask,writerSourceSHA256:ref.writerSourceSHA256};
    }
    requireThat(isOwner(profile||{}),403,'job_owner_required','Only an authenticated owner can run a migration job.');
    requireThat(cfg.staging===true,409,'job_shadow_only','Manual jobs currently run only in shadow mode.');
    requireThat(jobId==='service-index',400,'job_not_allowlisted','Only service-index is currently enabled for manual shadow proof.');
    requireThat(typeof occurrence==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:+-]{0,95}$/.test(occurrence),400,'job_occurrence_invalid','A bounded explicit occurrence is required.');
    requireThat(typeof operationId==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(operationId),400,'job_operation_required','A unique bounded operationId is required.');
    const persistence=runtime.persistence,digest=createHash('sha256').update(JSON.stringify(['job-run',jobId,occurrence,producer?.sha256??null])).digest('hex');
    const reservation=context[CORE_RESERVED]?{fresh:true}:await persistence.reserve(operationId,profile.email,digest);
    if(!reservation.fresh){if(reservation.status==='completed')return reservation.result;throw new HubError(409,'job_invocation_pending','This invocation was already recorded; inspect it before retrying.');}
    await persistence.audit(operationId,profile.email,{status:'prepared',type:'job-run',path:paths.service,when:new Date().toISOString(),who:profile.email,jobId,occurrence,mode:'shadow'});
    try{
      const {shared,storage,service,run}=await initialize();let comparison;
      const candidate={...service,paths:[...service.paths,REF,DIFF,...(producer?[PRODUCER_REF]:[])],async build(clock){
        const baseline=await shared.read(paths.service),pc=validateServiceIndex(JSON.parse(baseline.bytes.toString('utf8').replace(/^\uFEFF/,'')));
        const built=await service.build(clock),actual=built.outputs[0].value;
        const after=await shared.read(paths.service),stable=sha256(baseline.bytes)===sha256(after.bytes);
        comparison={...compareLegacy(producer?.document??pc,actual),referenceType:producer?'actual-owner-captured-PC-producer-file':'selected-site-published-PC-file',pcStableDuringRun:producer?null:stable,cloudReferenceStableDuringRun:stable,producerSnapshotImmutable:!!producer,pcOutputPath:paths.service,pcRawSHA256:producer?.sha256??sha256(baseline.bytes),sourceCheckedAt:clock.now,referenceETag:baseline.meta?.eTag??null,referenceLastModified:baseline.meta?.lastModifiedDateTime??null,producerProvenance:producer?{sha256:producer.sha256,capturedAt:producer.capturedAt,writerTask:producer.writerTask,writerSourceSHA256:producer.writerSourceSHA256,attestation:'Authenticated owner upload; fixed collector reads actual local producer bytes; schema/hash/freshness verified. No remote process-execution attestation is claimed.'}:null,legacyCloudComparison:producer?{...compareLegacy(pc,actual),cloudReferenceRawSHA256:sha256(baseline.bytes)}:null,policy:'Raw candidate keeps its own actual updatedAt. Both current producer and stale SharePoint differences are retained when a producer capture is supplied. No records are removed/sorted/excluded to create a match.'};
        return {...built,outputs:[...built.outputs,{path:REF,value:pc,validate:validateServiceIndex},...(producer?[{path:PRODUCER_REF,value:producer.raw,validate:raw=>validateServiceIndex(JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,'')))}]:[]),{path:DIFF,value:comparison,validate:value=>{if(!Array.isArray(value.differences))throw Error('comparison invalid');}}]};
      }};
      const result=await run(candidate,occurrence);
      requireThat(result.status==='staged'||result.status==='duplicate',503,'job_run_failed','Service-index shadow run failed; inspect source health.');
      const checkpoint=await storage.state.get('jobs/service-index'),publication=result.publication||checkpoint?.publication;
      requireThat(publication?.readBackVerified,503,'job_publication_unverified','Published artifacts did not pass read-back verification.');
      if(!comparison){
        const container=options.container||persistence.overlayBlobs,artifact=publication.artifacts.find(a=>a.path===DIFF);
        requireThat(artifact,503,'job_comparison_missing','The persisted run lacks comparison evidence.');
        const raw=await container.getBlockBlobClient(artifact.blobKey).downloadToBuffer();requireThat(sha256(raw)===artifact.sha256,503,'job_comparison_integrity','Comparison artifact hash mismatch.');comparison=JSON.parse(raw.toString('utf8'));
      }
      if(producer)requireThat(comparison.producerProvenance?.sha256===producer.sha256,409,'job_occurrence_reference_changed','This occurrence belongs to a different immutable PC capture.');
      const summary={...result,published:true,mode:'shadow',operationId,jobId,occurrence,publication,comparison:{referenceType:comparison.referenceType,producerProvenance:comparison.producerProvenance,legacyCloudSummary:comparison.legacyCloudComparison?{exactMatch:comparison.legacyCloudComparison.exactMatch,businessFieldsMatch:comparison.legacyCloudComparison.businessFieldsMatch,allFieldDifferenceCount:comparison.legacyCloudComparison.allFieldDifferenceCount,businessFieldDifferenceCount:comparison.legacyCloudComparison.businessFieldDifferenceCount}:null,exactMatch:comparison.exactMatch,businessFieldsMatch:comparison.businessFieldsMatch,pcStableDuringRun:comparison.pcStableDuringRun,cloudReferenceStableDuringRun:comparison.cloudReferenceStableDuringRun,producerSnapshotImmutable:comparison.producerSnapshotImmutable,allFieldDifferenceCount:comparison.allFieldDifferenceCount,businessFieldDifferenceCount:comparison.businessFieldDifferenceCount,differences:comparison.differences.slice(0,40),fullDiffArtifact:publication.artifacts.find(a=>a.path===DIFF),pcUpdatedAt:comparison.pcUpdatedAt,candidateUpdatedAt:comparison.candidateUpdatedAt,pcRawSHA256:comparison.pcRawSHA256},cutoverPermitted:false};
      await persistence.audit(operationId,profile.email,{status:'completed',result:summary,after:{manifestKey:publication.manifestKey,outputs:publication.artifacts.map(a=>({path:a.path,sha256:a.sha256})),comparison:summary.comparison}});
      return summary;
    }catch(error){
      await persistence.audit(operationId,profile.email,{status:'failed',reason:error instanceof HubError?error.code:'job_invocation_failed'});
      if(error instanceof HubError)throw error;throw new HubError(503,'job_invocation_failed','Manual shadow job could not finish; inspect its health and audit record.');
    }
  }
  invoke.action=async(profile,input)=>{
    requireThat(input&&typeof input==='object'&&!Array.isArray(input)&&Object.keys(input).every(k=>['jobId','occurrence','operationId','pcReference'].includes(k)),400,'job_envelope_invalid','Only jobId, occurrence and operationId are accepted.');
    return invoke(input.jobId,input.occurrence,{profile,operationId:input.operationId,pcReference:input.pcReference});
  };
  return invoke;
}
