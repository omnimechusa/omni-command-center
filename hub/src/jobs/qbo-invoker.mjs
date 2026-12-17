import {createHash} from 'node:crypto';
import {HubError} from '../errors.js';
import {OWNERS} from '../profiles.js';
import {azureJobAdapters} from './azure-state.mjs';
import {createRunner,sha256} from './runtime.mjs';
import {externalReaders,managedSecrets} from './external-readers.mjs';
import {createJobs,paths} from './integration.mjs';
import {allFieldDiff} from './comparison.mjs';
import {allQboOutputPaths} from './qbo-legacy/publication.mjs';
import {sourceEvidencePaths} from './qbo-legacy/host.mjs';
import {CASH_SOURCE} from './qbo-legacy/cash.mjs';
import {JobBlocked} from './errors.mjs';
import {captureQboSources} from './qbo-source-capture.mjs';
const JOB='qbo-finance',DIFF='jobs-evidence/qbo-finance/all-fields-diff.json';
export const qboSourcePaths=Object.freeze([...allQboOutputPaths]);
const sourcePaths=qboSourcePaths;
const refs=sourcePaths.map((p,i)=>'jobs-evidence/qbo-finance/pc-reference-'+i+'.json');
function requireThat(value,status,code,message){if(!value)throw new HubError(status,code,message);}
export function compareQboReference(reference,candidate){
 const differences=allFieldDiff(reference,candidate);
 // Only known exporter/report-generation timestamps are classified as volatile metadata.
 // Period boundaries, due dates, transactions, names, balances, ordering and all other fields remain business data.
 const metadata=/^\$\.(?:asOf|departmentMargins\.asOf|(?:departmentMargins\.)?periods\.(?:mtd|qtd|ytd)\.as_of|(?:ar|ap)\.report\.Header\.Time|pnl\.(?:mtd|ytd)\.Header\.Time)$/;
 const business=differences.filter(d=>!metadata.test(d.path));
 return {exactMatch:differences.length===0,businessFieldsMatch:business.length===0,allFieldDifferenceCount:differences.length,businessFieldDifferenceCount:business.length,differences,metadataDiffPaths:differences.filter(d=>metadata.test(d.path)).map(d=>d.path),businessDiffPaths:business.map(d=>d.path)};
}
export function createQboJobInvoker(cfg,runtime,options={}){
 const clock=options.now||(()=>new Date());let initialized;
 function windowProof(){
   const enabled=cfg.qboPCOverlapApproved===true||process.env.HUB_QBO_PC_OVERLAP_APPROVED==='1';
   const serviceProof=cfg.serviceIndexShadowProofApproved===true||process.env.HUB_SERVICE_INDEX_SHADOW_PROOF_APPROVED==='1';
   const approvedAt=cfg.qboPCIdleApprovedAt||process.env.HUB_QBO_PC_IDLE_APPROVED_AT,until=cfg.qboPCIdleUntil||process.env.HUB_QBO_PC_IDLE_UNTIL;
   const at=Date.parse(approvedAt),end=Date.parse(until),now=clock().getTime();
   requireThat(enabled&&serviceProof,409,'qbo_coordination_required','Main must acknowledge the service proof and explicitly coordinate PC QBO idle execution.');
   requireThat(Number.isFinite(at)&&Number.isFinite(end)&&at<=now+60000&&end>now+120000&&end-at>0&&end-at<=25*60000,409,'qbo_idle_window_invalid','A bounded approved PC-idle window with at least two minutes remaining is required.');
   return {approvedAt,until,kind:'Main-approved bounded idle interval; not a claim that the PC honors the Hub lease'};
 }
 async function initialize(){
   if(initialized)return initialized;
   initialized=(async()=>{
    const storage=options.adapters||azureJobAdapters({container:options.container||runtime.persistence.overlayBlobs,healthStore:runtime.persistence});
    const readers=options.readers||externalReaders({secrets:await managedSecrets(cfg),lease:storage.lease,qboPCOverlapApproved:true});
    const qbo={withSession:callback=>{windowProof();return readers.qbo.withSession(callback);}};
    const shared=options.shared||runtime.store.graph;
    const job=createJobs({qbo,shared,qboClock:()=>clock().toISOString()}).find(j=>j.id===JOB);
    return {storage,job,shared};
   })().catch(error=>{initialized=null;throw error;});return initialized;
 }
 return async function invoke(input){
   requireThat(cfg.staging===true&&cfg.manualJobs?.includes(JOB),403,'qbo_shadow_job_not_enabled','QBO manual shadow execution is not configured.');
   requireThat(input&&typeof input==='object'&&Object.keys(input).every(k=>['job','operationId'].includes(k))&&input.job===JOB&&/^[A-Za-z0-9_-]{1,80}$/.test(input.operationId||''),400,'qbo_job_envelope_invalid','Only the fixed QBO job and operationId are accepted.');
   const approval=windowProof(),digest=createHash('sha256').update('job-run|'+JOB).digest('hex'),prepared=[];
   for(const email of OWNERS){const row=await runtime.persistence.operation(input.operationId,email);if(row?.status==='prepared'&&row.digest===digest&&row.who===email&&row.actor===email&&row.path==='job:'+JOB)prepared.push(row);}
   requireThat(prepared.length===1,403,'qbo_owner_audit_required','A unique actual owner prepared audit is required.');
   const actor=prepared[0].who;
   try{
    const {storage,job,shared}=await initialize();let comparisons,observedHeaders=[],legacyDiagnostics=null,sourceCapture=null;
    // Scope header-only failed-build diagnostics to this QBO invocation. Shared
    // runner/health behavior is unchanged; no candidate/artifact publication.
    const diagnosticState={get:key=>storage.state.get(key),put:(key,value)=>storage.state.put(key,key==='jobs/'+JOB?{
      ...value,qboReportHeaderDiagnostics:value.error?{schemaVersion:1,operationId:input.operationId,
       capturedBeforeValidation:true,containsBusinessValues:false,headers:observedHeaders}:null,
      qboLegacyDiagnostics:value.error?legacyDiagnostics:null,qboSourceCapture:sourceCapture}:value)};
    const run=createRunner({...storage,state:diagnosticState,now:clock});
    const candidate={...job,paths:[...job.paths,...refs,DIFF],async build(context){
      windowProof();observedHeaders=[];legacyDiagnostics=null;sourceCapture=null;const snapshots=[];for(const path of sourcePaths){const file=await shared.read(path);snapshots.push({bytes:file.bytes,value:JSON.parse(file.bytes.toString('utf8').replace(/^\uFEFF/,'')),meta:file.meta});}
      const qboLegacyFiles=new Map(sourcePaths.map((path,i)=>[path,snapshots[i]]));
      const built=await job.build({...context,qboLegacyFiles,onQboReportHeader:header=>{if(observedHeaders.length<16)observedHeaders.push(header);},
       onQboLegacyDiagnostics:diagnostic=>{legacyDiagnostics=diagnostic;},
       onQboSourceCapture:async({sources,snapshot})=>{sourceCapture=await captureQboSources({
        container:options.captureContainer||options.container||runtime.persistence.auditBlobs||runtime.persistence.overlayBlobs,
        operationId:input.operationId,references:snapshots.map((s,i)=>({path:sourcePaths[i],bytes:s.bytes})),sources,snapshot});}});comparisons=[];
      const candidates=new Map(built.outputs.map(output=>[output.path,output]));
      requireThat(sourcePaths.every(path=>candidates.has(path))&&candidates.size===built.outputs.length,503,'qbo_output_inventory','All five unique finance paths must be present.');
      for(let i=0;i<sourcePaths.length;i++){
        const after=await shared.read(sourcePaths[i]),value=candidates.get(sourcePaths[i]).value;
        comparisons.push({path:sourcePaths[i],...compareQboReference(snapshots[i].value,value),referenceStableDuringRun:sha256(snapshots[i].bytes)===sha256(after.bytes),referenceSHA256:sha256(snapshots[i].bytes),referenceAsOf:snapshots[i].value.asOf??snapshots[i].value.updatedAt??null,candidateAsOf:value.asOf??value.updatedAt??null});
      }
      const workbook=candidates.get(sourceEvidencePaths.workbook),currentWorkbook=await shared.read(CASH_SOURCE);
      if(!workbook||sha256(workbook.value)!==sha256(currentWorkbook.bytes))throw new JobBlocked('qbo_workbook_changed_during_run');
      return {...built,outputs:[...built.outputs,...snapshots.map((s,i)=>({path:refs[i],value:s.bytes,validate:value=>{if(!Buffer.isBuffer(value)||sha256(value)!==sha256(s.bytes))throw Error('QBO reference bytes invalid');}})),{path:DIFF,value:{approval,comparisons,sourceCheckedAt:context.now,workbookSourceStableDuringRun:true,automaticCutoverAllowed:false},validate:value=>{if(value.comparisons.length!==sourcePaths.length||new Set(value.comparisons.map(v=>v.path)).size!==sourcePaths.length||sourcePaths.some(path=>!value.comparisons.some(v=>v.path===path)))throw Error('QBO comparisons invalid');}}]};
    }};
    const result=await run(candidate,'manual-'+input.operationId);requireThat(['staged','duplicate'].includes(result.status),503,'qbo_shadow_run_failed','QBO shadow run failed; inspect its health/checkpoint.');
    const checkpoint=await storage.state.get('jobs/'+JOB),publication=result.publication||checkpoint?.publication;
    requireThat(publication?.readBackVerified,503,'qbo_readback_failed','QBO publication did not pass immutable artifact readback.');
    if(!comparisons){const artifact=publication.artifacts.find(a=>a.path===DIFF),container=options.container||runtime.persistence.overlayBlobs;const raw=await container.getBlockBlobClient(artifact.blobKey).downloadToBuffer();requireThat(sha256(raw)===artifact.sha256,503,'qbo_diff_integrity','QBO persisted comparison hash mismatch.');comparisons=JSON.parse(raw.toString('utf8')).comparisons;}
    requireThat(comparisons?.length===sourcePaths.length&&new Set(comparisons.map(v=>v.path)).size===sourcePaths.length&&sourcePaths.every(path=>comparisons.some(v=>v.path===path)),503,'qbo_comparison_inventory','Persisted comparison must cover all five finance paths.');
    const requiredArtifacts=[...sourcePaths,...refs,DIFF,...Object.values(sourceEvidencePaths)];
    requireThat(publication.artifacts.length===requiredArtifacts.length&&requiredArtifacts.every(path=>publication.artifacts.filter(a=>a.path===path).length===1),503,'qbo_artifact_inventory','Publication must retain all five outputs, raw references, workbook and source evidence.');
    const reply={...result,jobId:JOB,operationId:input.operationId,published:true,mode:'shadow',publication,approval,comparisons:comparisons.map(c=>({path:c.path,exactMatch:c.exactMatch,businessFieldsMatch:c.businessFieldsMatch,allFieldDifferenceCount:c.allFieldDifferenceCount,businessFieldDifferenceCount:c.businessFieldDifferenceCount,referenceStableDuringRun:c.referenceStableDuringRun,referenceAsOf:c.referenceAsOf,candidateAsOf:c.candidateAsOf,metadataDiffPaths:c.metadataDiffPaths,first30BusinessDiffPaths:c.businessDiffPaths.slice(0,30)})),automaticCutoverAllowed:false,productionWrites:false,pcCredentialsModified:false};
    await runtime.persistence.audit(input.operationId,actor,{status:'completed',result:reply,after:{job:JOB,manifestKey:publication.manifestKey,outputs:publication.artifacts.map(a=>({path:a.path,sha256:a.sha256})),approval}});return reply;
   }catch(error){await runtime.persistence.audit(input.operationId,actor,{status:'failed',reason:error instanceof HubError?error.code:'qbo_shadow_failed'});if(error instanceof HubError)throw error;throw new HubError(503,'qbo_shadow_failed','QBO shadow execution did not complete; inspect its sanitized health/checkpoint.');}
 };
}
