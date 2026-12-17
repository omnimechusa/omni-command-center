// Private immutable source evidence only: no board publisher, auth or QBO calls.
import {createHash} from 'node:crypto';
import {JobBlocked} from './errors.mjs';
import {allQboOutputPaths} from './qbo-legacy/publication.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=value=>Buffer.from(JSON.stringify(value));
export const captureNames=Object.freeze([...allQboOutputPaths.map((_,i)=>'pc-reference-'+i+'.json'),'ap-approval-source.xlsx','raw-qbo-reports.json','source-context.json']);
export async function captureQboSources({container,operationId,references,sources,snapshot}){
 try{
  if(typeof container?.getBlockBlobClient!=='function'||!/^[-a-zA-Z0-9_]{1,80}$/.test(operationId)||references?.length!==5)throw Error();
  if(references.some((r,i)=>r.path!==allQboOutputPaths[i]||!Buffer.isBuffer(r.bytes))||!Buffer.isBuffer(sources.workbookBytes)||!snapshot.sourceReportEvidence?.entities)throw Error();
  const packet=snapshot.legacyPacket;
  const files=[...references.map((r,i)=>({name:captureNames[i],sourcePath:r.path,data:r.bytes})),
   {name:'ap-approval-source.xlsx',data:sources.workbookBytes},
   {name:'raw-qbo-reports.json',data:json(snapshot.sourceReportEvidence)},
   {name:'source-context.json',data:json({schemaVersion:1,today:packet.today,capturedAt:packet.capturedAt,updatedAt:packet.updatedAt,
    periodAsOf:packet.periodAsOf,provenance:sources.evidence})}];
  const prefix='jobs-source-captures/qbo-finance/'+sha(Buffer.from(operationId)),artifacts=[];
  async function immutable(key,data){
   const blob=container.getBlockBlobClient(key);
   try{await blob.uploadData(data,{conditions:{ifNoneMatch:'*'}});}catch(error){if(![409,412].includes(error.statusCode))throw error;}
   const actual=await blob.downloadToBuffer();if(!Buffer.isBuffer(actual)||!actual.equals(data))throw new JobBlocked('qbo_source_capture_conflict_or_readback');
  }
  for(const file of files){
   const digest=sha(file.data),blobKey=prefix+'/'+file.name;
   await immutable(blobKey,file.data);artifacts.push({name:file.name,sourcePath:file.sourcePath??null,blobKey,sha256:digest,bytes:file.data.length});
  }
  const manifest={schemaVersion:1,kind:'qbo-private-source-capture',operationId,containsCredentials:false,containsHTTPHeaders:false,
   productionWrites:false,sourceReadComplete:true,artifacts};
  const data=json(manifest),manifestKey=prefix+'/manifest.json';await immutable(manifestKey,data);
  return {containerName:container.containerName??null,manifestKey,manifestSHA256:sha(data),artifactCount:artifacts.length,readBackVerified:true,sourceReadComplete:true};
 }catch(error){if(error instanceof JobBlocked)throw error;throw new JobBlocked('qbo_source_capture_failed');}
}

// Caller supplies local bytes downloaded through existing authorized Blob reads.
// Every byte is checked before it is parsed; this function cannot reach QBO.
export async function replayQboSources(manifest,files){
 if(manifest?.schemaVersion!==1||manifest.kind!=='qbo-private-source-capture'||manifest.sourceReadComplete!==true||manifest.artifacts?.length!==captureNames.length
  ||new Set(manifest.artifacts.map(a=>a.name)).size!==captureNames.length||captureNames.some(n=>!manifest.artifacts.some(a=>a.name===n)))throw new JobBlocked('qbo_replay_inventory');
 const byName=new Map();
 for(const item of manifest.artifacts){const bytes=files.get(item.name);if(!Buffer.isBuffer(bytes)||sha(bytes)!==item.sha256||bytes.length!==item.bytes)throw new JobBlocked('qbo_replay_digest');byName.set(item.name,bytes);}
 const parse=name=>JSON.parse(byName.get(name).toString('utf8').replace(/^\uFEFF/,''));
 const context=parse('source-context.json'),raw=parse('raw-qbo-reports.json');
 const {readCashWorkbook}=await import('./qbo-workbook.mjs');
 const {qboSnapshot}=await import('./qbo.mjs');
 const {completeLegacyOutputs}=await import('./qbo-legacy/host.mjs');
 const {legacyPaths}=await import('./qbo-legacy/index.mjs');
 const key=(name,params)=>JSON.stringify([name,Object.entries(params).sort(([a],[b])=>a.localeCompare(b))]);
 const reports=new Map(raw.reports.map(r=>[key(r.name,r.params),r.value]));
 const reader={async getReport(name,params){const value=reports.get(key(name,params));if(!value)throw new JobBlocked('qbo_replay_report_missing');return structuredClone(value);},
  async query(name,where){const expected={Invoice:"Balance > '0'",Payment:null,CreditMemo:"Balance > '0'",Account:null};if(!Object.hasOwn(expected,name)||expected[name]!==where||!Array.isArray(raw.entities?.[name]))throw new JobBlocked('qbo_replay_entity_missing');return structuredClone(raw.entities[name]);}};
 const cash=await readCashWorkbook(byName.get('ap-approval-source.xlsx'));
 const previous={ar:parse('pc-reference-'+allQboOutputPaths.indexOf(legacyPaths.ar)+'.json'),plClass:parse('pc-reference-'+allQboOutputPaths.indexOf(legacyPaths.plClass)+'.json')};
 const snapshot=await qboSnapshot(reader,{today:context.today,now:context.updatedAt,clock:()=>context.capturedAt,legacySources:{previous,cashRows:cash.rows}});
 const existing={outputs:[snapshot.live,snapshot.departmentMargins,snapshot.bankMetadata].map((value,i)=>({path:allQboOutputPaths[i],value,validate:()=>{}}))};
 try{const result=completeLegacyOutputs(existing,snapshot.legacyPacket);return {complete:true,result,sourceReadComplete:true,networkCalls:0};}
 catch(error){if(!(error instanceof JobBlocked))throw error;return {complete:false,error:error.code,legacyDiagnostics:error.qboLegacyDiagnostics??null,sourceReadComplete:true,networkCalls:0};}
}
