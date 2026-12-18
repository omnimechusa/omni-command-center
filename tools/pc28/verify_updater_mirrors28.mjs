// Read-only selected-site code-source audit. Never invokes any updater/runner.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {SelectedSiteGraph,graphTokenProvider} from '../../hub/src/graph.js';
import {config} from '../../hub/src/config.js';
const require=createRequire(new URL('../../hub/package.json',import.meta.url));
const {AzureCliCredential}=require('@azure/identity');
const folder='C:/OmniAgent/raw27-fix/legacy-phone28/mirror',hash=b=>createHash('sha256').update(b).digest('hex');
try{
 let input='';for await(const block of process.stdin)input+=block;const settings=JSON.parse(input);
 const cfg=config({...settings,HUB_WRITE_MODE:'staging'}),graph=new SelectedSiteGraph(cfg,{token:graphTokenProvider(cfg,{credential:new AzureCliCredential()})});
 const sources=JSON.parse(readFileSync(folder+'/updater-source-map.json','utf8')),rows=[];
 for(let offset=0;offset<sources.length;offset+=4){
  const results=await Promise.allSettled(sources.slice(offset,offset+4).map(async source=>{
   const path=source.remotePath;
   if(!path.startsWith('Accounting/Tom/JobBoard Runner/')&&path!=='Marketing/Social Media/BuildOps Photos/_script/photo_pull.py')throw Error('Unexpected code-source path');
   const remote=await graph.read(path),sha=hash(remote.bytes),text=remote.bytes.toString('utf8');
   if(source.saveRemoteCodeForReview)writeFileSync(folder+'/remote-updater-'+source.updaterMember,remote.bytes);
   return {...source,remote:{status:200,sha256:sha,bytes:remote.bytes.length,eTag:remote.meta.eTag,modifiedAt:remote.meta.lastModifiedDateTime,guardMarker:text.includes('OMNI-SYNCED-IO-BOOTSTRAP-v1')||text.includes('synced_io_guard')&&text.includes('.install()')},remoteMatchesInstalled:sha===source.installed.sha256,remoteMatchesLocalSynced:sha===source.localSyncedSource.sha256};
  }));
  for(let i=0;i<results.length;i++){const result=results[i];rows.push(result.status==='fulfilled'?result.value:{...sources[offset+i],remote:{status:'unverified',error:result.reason?.code||result.reason?.name||'read_failed'}});}
 }
 const receipt={at:new Date().toISOString(),readOnly:true,sourceMembers:rows.length,selectedDriveVerified:!!cfg.driveId&&await graph.drive()===cfg.driveId,rows,writes:0,updatersExecuted:false,authContentsLogged:false};writeFileSync(folder+'/updater-remote-readback.json',JSON.stringify(receipt,null,2)+'\n');
 console.log(JSON.stringify({sourceMembers:rows.length,remoteMatchesInstalled:rows.filter(r=>r.remoteMatchesInstalled).length,remoteMatchesLocalSynced:rows.filter(r=>r.remoteMatchesLocalSynced).length,different:rows.filter(r=>!r.remoteMatchesInstalled).map(r=>({member:r.updaterMember,status:r.remote.status,remoteGuardMarker:r.remote.guardMarker,installedGuardMarker:r.installed.guardMarker,remoteModifiedAt:r.remote.modifiedAt})),writes:0}));
}catch(error){console.error(JSON.stringify({status:'source_audit_incomplete',code:error.code||error.name,authContentsLogged:false}));process.exitCode=1;}
