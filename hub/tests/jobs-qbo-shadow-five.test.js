import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createQboJobInvoker,qboSourcePaths} from '../src/jobs/qbo-invoker.mjs';
import {createJobs} from '../src/jobs/integration.mjs';
import {legacyPaths} from '../src/jobs/qbo-legacy/index.mjs';
import {sourceEvidencePaths} from '../src/jobs/qbo-legacy/host.mjs';
import {CASH_SOURCE} from '../src/jobs/qbo-legacy/cash.mjs';
import {replayQboSources} from '../src/jobs/qbo-source-capture.mjs';
import {OWNERS} from '../src/profiles.js';
import {shared,reader,now} from './fixtures/qbo-legacy28.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');

async function harness(){
 const files=await shared();
 // Build a SYNTHETIC old exporter reference. No actual network/client is used.
 const seed=await createJobs({shared:files,qbo:{withSession:async callback=>callback(reader())},qboClock:()=>now}).find(j=>j.id==='qbo-finance').build({now});
 for(const output of seed.outputs.filter(o=>qboSourcePaths.includes(o.path)))files.files.set(output.path,{bytes:Buffer.from('\ufeff'+JSON.stringify(output.value,null,2)+'\n'),meta:{eTag:'synthetic-old',lastModifiedDateTime:'2026-12-16T19:00:00.120Z'}});
 const data=new Map(),blobs=new Map(),audits=[],batches=[];let sessions=0;
 const actor=[...OWNERS][0],source=reader();
 const adapters={sleep:async()=>{},lease:{runExclusive:async(key,callback)=>callback({guard:()=>{}})},state:{get:async key=>data.get(key),put:async(key,value)=>data.set(key,value)},health:{record:async()=>{}},
 publisher:{stage:async batch=>{
  batches.push(batch);const artifacts=batch.outputs.map((o,i)=>{const key='fixture/'+i;blobs.set(key,Buffer.from(o.data));return {path:o.path,blobKey:key,sha256:o.sha256,bytes:o.data.length};});
  return {manifestKey:'fixture-manifest',artifacts,readBackVerified:true};
 }}};
 const runtime={persistence:{operation:async(id,who)=>who===actor?{status:'prepared',digest:hash('job-run|qbo-finance'),who,actor,path:'job:qbo-finance'}:null,audit:async(...args)=>audits.push(args)}};
 const cfg={staging:true,manualJobs:['qbo-finance'],qboPCOverlapApproved:true,serviceIndexShadowProofApproved:true,qboPCIdleApprovedAt:'2026-12-16T19:59:00Z',qboPCIdleUntil:'2026-12-16T20:20:00Z'};
 const container={containerName:'synthetic-private',getBlockBlobClient:key=>({downloadToBuffer:async()=>Buffer.from(blobs.get(key)),
  async uploadData(bytes,options){assert.equal(options.conditions.ifNoneMatch,'*');if(blobs.has(key))throw Object.assign(Error('exists'),{statusCode:412});blobs.set(key,Buffer.from(bytes));}})};
 const invoke=createQboJobInvoker(cfg,runtime,{now:()=>new Date(now),adapters,container,shared:files,readers:{qbo:{withSession:async callback=>{sessions++;return callback(source);}}}});
 return {files,data,blobs,audits,batches,invoke,source,container,get sessions(){return sessions;}};
}

test('shadow job publishes fourteen fixed private artifacts with five exact comparisons and ORIGINAL reference bytes',async()=>{
 const h=await harness(),original=new Map(qboSourcePaths.map(path=>[path,Buffer.from(h.files.files.get(path).bytes)]));
 const result=await h.invoke({job:'qbo-finance',operationId:'five'});
 assert.equal(result.published,true);assert.equal(result.mode,'shadow');assert.equal(result.productionWrites,false);assert.equal(result.automaticCutoverAllowed,false);
 assert.equal(result.comparisons.length,5);assert.deepEqual(result.comparisons.map(v=>v.path),qboSourcePaths);
 assert(result.comparisons.every(v=>v.exactMatch&&v.referenceStableDuringRun));assert.equal(h.sessions,1);
 assert.equal(result.publication.artifacts.length,14);
 for(const [i,path] of qboSourcePaths.entries()){
  const artifact=result.publication.artifacts.find(a=>a.path==='jobs-evidence/qbo-finance/pc-reference-'+i+'.json');
  assert(h.blobs.get(artifact.blobKey).equals(original.get(path)),'Reference whitespace/BOM/bytes must remain original');
 }
 const wb=result.publication.artifacts.find(a=>a.path===sourceEvidencePaths.workbook);
 assert(h.blobs.get(wb.blobKey).equals(h.files.files.get(CASH_SOURCE).bytes));
 assert.equal(h.audits.at(-1)[2].after.outputs.length,14);
});
test('duplicate restores five-way diff/readback inventory without another source session or staging batch',async()=>{
 const h=await harness();await h.invoke({job:'qbo-finance',operationId:'duplicate'});
 const reads=h.files.reads.length,result=await h.invoke({job:'qbo-finance',operationId:'duplicate'});
 assert.equal(result.status,'duplicate');assert.equal(result.comparisons.length,5);assert.equal(h.sessions,1);
 assert.equal(h.batches.length,1);assert.equal(h.files.reads.length,reads);
});
test('legacy amounts and raw datetime spelling are retained as differences, never normalized into PASS',async()=>{
 const h=await harness();
 const ar=h.files.files.get(legacyPaths.ar),value=JSON.parse(ar.bytes.toString('utf8').replace(/^\ufeff/,''));value.detail.net=125;ar.bytes=Buffer.from(JSON.stringify(value));
 const pl=h.files.files.get(legacyPaths.plClass),p=JSON.parse(pl.bytes.toString('utf8').replace(/^\ufeff/,''));p.periods.mtd.asOf='2026-12-16T20:00:00.123Z';pl.bytes=Buffer.from(JSON.stringify(p));
 const result=await h.invoke({job:'qbo-finance',operationId:'raw-differences'});
 assert(result.comparisons.find(c=>c.path===legacyPaths.ar).first30BusinessDiffPaths.includes('$.detail.net'));
 assert(result.comparisons.find(c=>c.path===legacyPaths.plClass).first30BusinessDiffPaths.includes('$.periods.mtd.asOf'));
 const artifact=result.publication.artifacts.find(a=>a.path.endsWith('/all-fields-diff.json'));
 const full=JSON.parse(h.blobs.get(artifact.blobKey));assert.equal(full.comparisons.length,5);
 assert.equal(result.automaticCutoverAllowed,false);
});
test('workbook source change prevents staging and lastGood, without repeating the QBO session',async()=>{
 const h=await harness(),read=h.files.read.bind(h.files);let workbookReads=0;
 h.files.read=async path=>{const file=await read(path);if(path===CASH_SOURCE&&++workbookReads===2)return {...file,bytes:Buffer.concat([file.bytes,Buffer.from('changed')])};return file;};
 await assert.rejects(h.invoke({job:'qbo-finance',operationId:'changed-workbook'}),e=>e.code==='qbo_shadow_run_failed');
 assert.equal(h.batches.length,0);assert.equal(h.sessions,1);
 assert.equal(h.data.get('jobs/qbo-finance').error,'qbo_workbook_changed_during_run');assert(!h.data.get('jobs/qbo-finance').lastGood);
});
test('duplicate cannot claim five-way completion with a missing source artifact',async()=>{
 const h=await harness();await h.invoke({job:'qbo-finance',operationId:'bad-restore'});
 const state=h.data.get('jobs/qbo-finance');state.publication.artifacts=state.publication.artifacts.filter(a=>a.path!==sourceEvidencePaths.workbook);
 await assert.rejects(h.invoke({job:'qbo-finance',operationId:'bad-restore'}),e=>e.code==='qbo_artifact_inventory');assert.equal(h.sessions,1);
});
test('duplicate rejects tampered raw comparison bytes before trusting their labels',async()=>{
 const h=await harness(),first=await h.invoke({job:'qbo-finance',operationId:'bad-hash'});
 const diff=first.publication.artifacts.find(a=>a.path.endsWith('/all-fields-diff.json'));
 h.blobs.set(diff.blobKey,Buffer.from(JSON.stringify({comparisons:[],automaticCutoverAllowed:false})));
 await assert.rejects(h.invoke({job:'qbo-finance',operationId:'bad-hash'}),e=>e.code==='qbo_diff_integrity');assert.equal(h.sessions,1);
});


test('actual aging no-basis shape builds all five candidates without changing source headers',async()=>{
 const h=await harness(),get=h.source.getReport.bind(h.source),raw=[];
 h.source.getReport=async(name,params)=>{const report=await get(name,params);if(['AgedReceivables','AgedReceivableDetail','AgedPayables'].includes(name)){
  delete report.Header.ReportBasis;report.Header.Option=[{Name:'report_date',Value:params.report_date},{Name:'NoReportData',Value:'false'}];raw.push(report);
 }return report;};
 const result=await h.invoke({job:'qbo-finance',operationId:'no-basis-actual-shape'});
 assert.equal(result.published,true);assert.equal(result.comparisons.length,5);assert.equal(result.publication.artifacts.length,14);assert.equal(h.sessions,1);
 assert(raw.every(r=>!Object.hasOwn(r.Header,'ReportBasis')));
});

test('blocked strict report validation persists bounded headers before publication, single attempt',async()=>{
 const h=await harness(),get=h.source.getReport.bind(h.source);
 h.source.getReport=async(name,params)=>{const report=await get(name,params);if(name==='AgedReceivableDetail'){
  report.Header.ReportBasis='Cash';report.Header.Customer='PRIVATE_SENTINEL';report.Header.Option=[{Name:'report_date',Value:params.report_date},{Name:'credential',Value:'PRIVATE_SENTINEL'}];
 }return report;};
 await assert.rejects(h.invoke({job:'qbo-finance',operationId:'bad-basis-headers'}),e=>e.code==='qbo_shadow_run_failed');
 const state=h.data.get('jobs/qbo-finance');assert.equal(state.error,'qbo_legacy_report_name_date_or_basis');assert.equal(state.attempts,1);assert.equal(h.sessions,1);assert.equal(h.batches.length,0);assert.equal(state.lastGood,undefined);
 const diagnostic=state.qboReportHeaderDiagnostics;assert.equal(diagnostic.capturedBeforeValidation,true);assert.equal(diagnostic.operationId,'bad-basis-headers');assert(diagnostic.headers.length>0&&diagnostic.headers.length<=16);
 const detail=diagnostic.headers.find(h=>h.requestedReport==='AgedReceivableDetail');assert.equal(detail.reportName.value,'AgedReceivableDetail');assert.equal(detail.reportBasis.value,'Cash');assert.equal(detail.endPeriod.value,'2026-12-16');assert.equal(JSON.stringify(diagnostic).includes('PRIVATE_SENTINEL'),false);
});


test('exact PL blockers and complete immutable source capture survive failure for zero-network offline replay',async()=>{
 const h=await harness(),get=h.source.getReport.bind(h.source);
 h.source.getReport=async(name,params)=>{const report=await get(name,params);if(name==='ProfitAndLoss'&&params.summarize_column_by==='Classes')report.Rows.Row.at(-1).Summary.ColData[1].value='999';return report;};
 await assert.rejects(h.invoke({job:'qbo-finance',operationId:'PL-structural-replay'}),e=>e.code==='qbo_shadow_run_failed');
 const state=h.data.get('jobs/qbo-finance');assert.equal(state.attempts,1);assert.equal(h.sessions,1);assert.equal(h.batches.length,0);assert.equal(state.lastGood,undefined);
 const expected=['PL_mtd_reconciliation_failed','PL_lm_reconciliation_failed','PL_ytd_reconciliation_failed'];
 assert.deepEqual(state.qboLegacyDiagnostics.blockers,expected);assert.equal(state.qboLegacyDiagnostics.coverage.PLClass,false);assert.equal(state.qboLegacyDiagnostics.periods.mtd.checkOK,false);assert.equal(state.qboLegacyDiagnostics.periods.mtd.mismatchColumns,1);
 assert.equal(state.qboSourceCapture.readBackVerified,true);assert.equal(state.qboSourceCapture.artifactCount,8);assert.equal(state.qboSourceCapture.containerName,'synthetic-private');
 const manifestBytes=h.blobs.get(state.qboSourceCapture.manifestKey);assert.equal(hash(manifestBytes),state.qboSourceCapture.manifestSHA256);const manifest=JSON.parse(manifestBytes);
 const files=new Map(manifest.artifacts.map(a=>[a.name,h.blobs.get(a.blobKey)]));
 const raw=JSON.parse(files.get('raw-qbo-reports.json'));assert(Array.isArray(raw.accounts));assert(Array.isArray(raw.entities.Invoice));assert(raw.reports.length>=7);
 const replay=await replayQboSources(manifest,files);assert.equal(replay.complete,false);assert.equal(replay.networkCalls,0);assert.deepEqual(replay.legacyDiagnostics,state.qboLegacyDiagnostics);assert.equal(h.sessions,1);
 const mutated=new Map(files);mutated.set('raw-qbo-reports.json',Buffer.from('{}'));await assert.rejects(replayQboSources(manifest,mutated),/qbo_replay_digest/);
 const missing=structuredClone(manifest);missing.artifacts.pop();await assert.rejects(replayQboSources(missing,files),/qbo_replay_inventory/);
});

test('immutable capture cannot overwrite a previous operation payload; failure never repeats auth',async()=>{
 const h=await harness(),client=h.container.getBlockBlobClient;
 h.container.getBlockBlobClient=key=>{const blob=client(key);if(key.startsWith('jobs-source-captures/'))return {...blob,async uploadData(){throw Object.assign(Error('already exists'),{statusCode:412});},async downloadToBuffer(){return Buffer.from('immutable conflicting original');}};return blob;};
 await assert.rejects(h.invoke({job:'qbo-finance',operationId:'capture-conflict'}),e=>e.code==='qbo_shadow_run_failed');
 const state=h.data.get('jobs/qbo-finance');assert.equal(state.error,'qbo_source_capture_conflict_or_readback');assert.equal(state.attempts,1);assert.equal(h.sessions,1);assert.equal(h.batches.length,0);assert.equal(state.lastGood,undefined);
});

test('successful immutable sources replay all five native candidates without another reader session',async()=>{
 const h=await harness();await h.invoke({job:'qbo-finance',operationId:'source-success'});
 const state=h.data.get('jobs/qbo-finance'),manifest=JSON.parse(h.blobs.get(state.qboSourceCapture.manifestKey));
 const files=new Map(manifest.artifacts.map(a=>[a.name,h.blobs.get(a.blobKey)]));const replay=await replayQboSources(manifest,files);
 assert.equal(replay.complete,true);assert.equal(replay.result.outputs.length,5);assert.equal(replay.networkCalls,0);assert.equal(h.sessions,1);
 for(const artifact of manifest.artifacts)assert(artifact.blobKey.startsWith('jobs-source-captures/qbo-finance/'));
 assert.equal(manifest.containsHTTPHeaders,false);assert.equal(manifest.containsCredentials,false);
});
