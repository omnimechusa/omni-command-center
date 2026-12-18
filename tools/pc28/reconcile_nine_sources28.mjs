// Nine reviewed CODE sources only, plus the explicitly requested append-only mirror log.
import {readFileSync,writeFileSync,mkdirSync,statSync,appendFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {SelectedSiteGraph,graphTokenProvider} from '../../hub/src/graph.js';
import {config} from '../../hub/src/config.js';
const require=createRequire(new URL('../../hub/package.json',import.meta.url)),{AzureCliCredential}=require('@azure/identity');
const BASE='C:/OmniAgent/raw27-fix/legacy-phone28/mirror',OUT=BASE+'/reconcile-nine28';mkdirSync(OUT,{recursive:true});
const PY='C:/Users/Tom Mitchell/AppData/Local/Programs/Python/Python312/python.exe',CHECK=new URL('./code_mirror_checks28.py',import.meta.url);
const MEMBERS=new Set(['photo_pull.py','runner.py','tools/audit.py','tools/crew.py','tools/pool.py','tools/quarterly_kpi.py','tools/service.py','tools/svc_reports.py','tools/visit_reports.py']);
const hash=b=>createHash('sha256').update(b).digest('hex'),save=(name,data)=>writeFileSync(OUT+'/'+name,JSON.stringify(data,null,2)+'\n'),samePath=(a,b)=>a.replaceAll('\\','/').toLowerCase()===b.replaceAll('\\','/').toLowerCase();
function check(mode,value){const r=spawnSync(PY,['-B','-X','utf8',CHECK.pathname.replace(/^\/([A-Z]:)/i,'$1'),mode],{input:value?JSON.stringify(value):'',encoding:'utf8',windowsHide:true});let data;try{data=JSON.parse(r.stdout);}catch{throw Error('Code-only check did not return bounded metadata');}if(r.status!==0){save('last-check-failure.json',data);throw Error('Code-only safety check refused');}return data;}
function quiet(label){const q=check('quiescence');save('quiescence-'+label+'.json',q);if(!q.quiescent)throw Error('Active or unverified runner/photo consumer; promotion held without stopping it');return q;}
const fileInfo=path=>{const s=statSync(path,{bigint:true});return {path,sha256:hash(readFileSync(path)),mtimeNs:String(s.mtimeNs),atimeNs:String(s.atimeNs)};};
function validateRows(rows){if(rows.length!==9||new Set(rows.map(r=>r.member)).size!==9||rows.some(r=>!MEMBERS.has(r.member)||r.remotePath!==(r.member==='photo_pull.py'?'Marketing/Social Media/BuildOps Photos/_script/photo_pull.py':'Accounting/Tom/JobBoard Runner/'+r.member)))throw Error('Unreviewed source path set');}
let journal;
try{
 let input='';for await(const b of process.stdin)input+=b;const settings=JSON.parse(input),cfg=config({...settings,HUB_WRITE_MODE:'production'}),graph=new SelectedSiteGraph(cfg,{token:graphTokenProvider(cfg,{credential:new AzureCliCredential()})});
 const mode=process.argv[2];if(!['--prepare','--apply'].includes(mode))throw Error('Unsupported maintenance phase');
 const candidates=JSON.parse(readFileSync(BASE+'/source-continuity.json','utf8')).conditionalPromotionCandidates;validateRows(candidates);
 if(!cfg.driveId||await graph.drive()!==cfg.driveId)throw Error('Selected drive mismatch');
 if(mode==='--prepare'){
  if(existsSync(OUT+'/prepared.json'))throw Error('Prepared snapshot already preserved; do not overwrite prior backups');quiet('prepare');const rows=[];
  for(const c of candidates){
   const installed=fileInfo(c.installedPath),source=fileInfo(c.localSyncedSource);
   if(installed.sha256!==c.expectedInstalledSHA256||![c.localSyncedBeforeSHA256,c.expectedInstalledSHA256].includes(source.sha256))throw Error('Installed/local source drift before preparation');
   const remote=await graph.read(c.remotePath),before=hash(remote.bytes);if(![c.remoteBeforeSHA256,c.expectedInstalledSHA256].includes(before))throw Error('Concurrent remote content edit; preserve and review before any PUT');
   const remoteBackup=OUT+'/remote-old/'+c.member,localBackup=OUT+'/local-source-old/'+c.member,reviewedCopy=OUT+'/reviewed-installed/'+c.member;
   for(const p of [remoteBackup,localBackup,reviewedCopy])mkdirSync(p.slice(0,p.lastIndexOf('/')),{recursive:true});
   writeFileSync(remoteBackup,remote.bytes,{flag:'wx'});writeFileSync(localBackup,readFileSync(c.localSyncedSource),{flag:'wx'});writeFileSync(reviewedCopy,readFileSync(c.installedPath),{flag:'wx'});
   rows.push({...c,preparedRemoteSHA256:before,preparedRemoteETag:remote.meta.eTag,remoteBeforeMetadata:remote.meta,installedBefore:installed,localSourceBefore:source,remoteBackup,localBackup,reviewedCopy});
  }
  save('prepared.json',{at:new Date().toISOString(),selectedDriveVerified:true,rows,remoteOldBytesAndETagsPreserved:true,writes:0});console.log(JSON.stringify({phase:'prepared',files:rows.length,writes:0,backupFolder:OUT}));
 }else{
  const prepared=JSON.parse(readFileSync(OUT+'/prepared.json','utf8'));validateRows(prepared.rows);const scan=JSON.parse(readFileSync(OUT+'/credential-shape-scan.json','utf8'));if(scan.findings!==0||scan.codeFilesScanned!==18)throw Error('Required code-only credential scan missing/not clean');
  journal=existsSync(OUT+'/journal.json')?JSON.parse(readFileSync(OUT+'/journal.json','utf8')):{startedAt:new Date().toISOString(),phase:'promoting',rows:[],businessFeedsWritten:false,cloudSettingsChanged:false,taskDefinitionsChanged:false,writersInvokedOrRestarted:false,authContentsLogged:false};
  for(const row of prepared.rows){
   const id=row.member.replaceAll('/','-');quiet(id);const payload=readFileSync(row.reviewedCopy);
   if(hash(payload)!==row.expectedInstalledSHA256||fileInfo(row.installedPath).sha256!==row.expectedInstalledSHA256)throw Error('Reviewed/installed code changed');
   const scanned=scan.files.find(f=>samePath(f.file,row.reviewedCopy)&&f.sha256===row.expectedInstalledSHA256);if(!scanned)throw Error('Payload differs from credential-scanned code');
   const remote=await graph.read(row.remotePath),currentHash=hash(remote.bytes);let put=false;
   const already=journal.rows.find(r=>r.member===row.member);
   if(currentHash!==row.expectedInstalledSHA256){
    if(already||currentHash!==row.preparedRemoteSHA256||remote.meta.eTag!==row.preparedRemoteETag)throw Error('Concurrent remote edit/eTag change; stopped without overwrite');
    save('fresh-before-'+id+'.json',{at:new Date().toISOString(),path:row.remotePath,sha256:currentHash,eTag:remote.meta.eTag});
    await graph.put(row.remotePath,payload,remote.meta.eTag);put=true;
   }
   const after=await graph.read(row.remotePath);if(!after.bytes.equals(payload))throw Error('Post-PUT readback bytes differ');
   const response=await graph.call('/drives/'+encodeURIComponent(await graph.drive())+'/items/'+encodeURIComponent(after.meta.id)+'?$select=id,eTag,lastModifiedDateTime,fileSystemInfo');const metadata=await response.json();if(metadata.eTag!==after.meta.eTag)throw Error('Concurrent post-readback metadata version change');
   const serverTimestamp=metadata.fileSystemInfo?.lastModifiedDateTime||metadata.lastModifiedDateTime,serverTimestampSource=metadata.fileSystemInfo?.lastModifiedDateTime?'Graph fileSystemInfo.lastModifiedDateTime':'Graph lastModifiedDateTime';
   const alignment=check('align',{remotePath:row.remotePath,expectedSHA256:row.expectedInstalledSHA256,serverTimestamp,serverTimestampSource});
   const entry={member:row.member,remotePath:row.remotePath,remoteBeforeSHA256:row.preparedRemoteSHA256,remoteBeforeETag:row.preparedRemoteETag,conditionalPut:put||already?.conditionalPut||false,remoteAfterSHA256:hash(after.bytes),remoteAfterETag:after.meta.eTag,remoteMetadata:metadata,exactReadback:true,alignment,verifiedAt:new Date().toISOString()};
   journal.rows=journal.rows.filter(r=>r.member!==row.member);journal.rows.push(entry);save('journal.json',journal);
  }
  quiet('after-all');
  const logPath='Open Construction Projects/Claude outputs/MIRROR-LOG.md',logRows=journal.rows.map(r=>({marker:'R28-CODE-MIRROR28:'+r.member+':'+r.remoteAfterSHA256,text:'| 2026-12-17 | R28 guard source continuity '+r.member+' | '+r.remotePath+'; SHA256 '+r.remoteAfterSHA256+' | '+OUT+'/journal.json | PASS: conditional PUT/readback, actual server mtime; no job run [R28-CODE-MIRROR28:'+r.member+':'+r.remoteAfterSHA256+'] |'}));
  writeFileSync(OUT+'/mirror-log-rows.md',logRows.map(r=>r.text).join('\n')+'\n');let logged=false;
  for(let attempt=0;attempt<3&&!logged;attempt++){
   const before=await graph.read(logPath);if(attempt===0){writeFileSync(OUT+'/mirror-log-remote-before.md',before.bytes);save('mirror-log-remote-before.json',before.meta);}
   const text=before.bytes.toString('utf8'),missing=logRows.filter(r=>!text.includes(r.marker));if(!missing.length){logged=true;break;}
   const bytes=Buffer.concat([before.bytes,Buffer.from((text.endsWith('\n')?'':'\n')+missing.map(r=>r.text).join('\n')+'\n')]);
   try{await graph.put(logPath,bytes,before.meta.eTag);}catch(error){if(error.code==='version_conflict')continue;throw error;}
   const after=await graph.read(logPath);if(!logRows.every(r=>after.bytes.toString('utf8').includes(r.marker)))throw Error('Mirror log readback missing rows');journal.mirrorLog={path:logPath,source:'append-only CAS',remoteAfterSHA256:hash(after.bytes),remoteAfterETag:after.meta.eTag,rows:logRows.length};logged=true;
  }
  if(!logged)throw Error('Mirror log concurrently edited; source promotions preserved, log append pending');
  const readerPlan=JSON.parse(readFileSync(new URL('./legacy-phone-plan.json',import.meta.url),'utf8')),localLog=readerPlan.managedConsumer.replace(/[\\/]assistant[\\/]tools[\\/]assistant_tools\.py$/,'/MIRROR-LOG.md');
  const localBefore=readFileSync(localLog);writeFileSync(OUT+'/mirror-log-local-before.md',localBefore);const missing=logRows.filter(r=>!localBefore.toString('utf8').includes(r.marker));if(missing.length)appendFileSync(localLog,(localBefore.toString('utf8').endsWith('\n')?'':'\n')+missing.map(r=>r.text).join('\n')+'\n');
  journal.localMirrorLog={path:localLog,appendOnly:true,rowsAdded:missing.length,beforeSHA256:hash(localBefore),afterSHA256:hash(readFileSync(localLog))};journal.phase='complete';journal.completedAt=new Date().toISOString();journal.codeCredentialScan={files:18,findings:0,authEnvFilesRead:false};save('journal.json',journal);
  console.log(JSON.stringify({phase:journal.phase,codeFiles:journal.rows.length,conditionalPuts:journal.rows.filter(r=>r.conditionalPut).length,allExactReadback:journal.rows.every(r=>r.exactReadback),sameCodeWouldRestart:journal.rows.filter(r=>r.alignment.updaterWouldRestartForThisIdenticalCode).length,mirrorLogRows:logRows.length,receipt:OUT+'/journal.json',businessFeedsWritten:false,writersInvokedOrRestarted:false}));
 }
}catch(error){if(journal){journal.phase='stopped';journal.stopCode=error.code||error.name;journal.stopAt=new Date().toISOString();save('journal.json',journal);}console.error(JSON.stringify({status:'stopped_without_force',code:error.code||error.name,metadata:OUT,authContentsLogged:false}));process.exitCode=1;}
