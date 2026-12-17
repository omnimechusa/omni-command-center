// Explicit maintenance authorization: this ONE managed script, selected site only.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {SelectedSiteGraph,graphTokenProvider} from '../../hub/src/graph.js';
import {config} from '../../hub/src/config.js';
const require=createRequire(new URL('../../hub/package.json',import.meta.url));
const {AzureCliCredential}=require('@azure/identity');
const folder='C:/OmniAgent/raw27-fix/legacy-phone28/mirror';mkdirSync(folder,{recursive:true});
const path='Open Construction Projects/Claude outputs/assistant/tools/assistant_tools.py';
const plan=JSON.parse(readFileSync(new URL('./legacy-phone-plan.json',import.meta.url),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
try{
 let input='';for await(const block of process.stdin)input+=block;
 const settings=JSON.parse(input);
 if(Object.keys(settings).some(k=>!['HUB_KEY_VAULT_URL','HUB_GRAPH_KEY_ID','HUB_GRAPH_CERT_SHA256','HUB_DRIVE_ID'].includes(k)))throw Error('Unexpected configuration fields');
 // Local maintenance client only; this changes no Hub/Azure setting or rollout flag.
 const cfg=config({...settings,HUB_WRITE_MODE:'production'});
 const graph=new SelectedSiteGraph(cfg,{token:graphTokenProvider(cfg,{credential:new AzureCliCredential()})});
 const local=readFileSync(plan.managedConsumer),expected=hash(local);
 if(expected!==plan.afterSHA256||hash(readFileSync(plan.preparedConsumer))!==expected)throw Error('Deployed/review source drift');
 const remote=await graph.read(path),before=hash(remote.bytes);writeFileSync(folder+'/remote-before.py',remote.bytes);
 const receipt={at:new Date().toISOString(),path,localPath:plan.managedConsumer,localSHA256:expected,remoteBeforeSHA256:before,remoteBytes:remote.bytes.length,remoteETagBefore:remote.meta.eTag,selectedSiteDriveVerified:!!cfg.driveId&&await graph.drive()===cfg.driveId,conditionalPut:false,sourceOnly:true,businessFeedsWritten:false,cloudSettingsChanged:false,authContentsLogged:false};
 writeFileSync(folder+'/inspect.json',JSON.stringify(receipt,null,2)+'\n');
 if(process.argv.includes('--mirror')&&before!==expected){
  const approvalPath=folder+'/remote-review.json';let approved=false;
  if(before===plan.beforeSHA256)approved=true;
  else {try{const approval=JSON.parse(readFileSync(approvalPath,'utf8'));approved=approval.remoteSHA256===before&&approval.localSHA256===expected&&approval.safeExactSourceReplacement===true;}catch{}}
  if(!approved)throw Error('Remote is not known baseline; saved code requires additive compatibility review before replacement');
  if(hash(readFileSync(plan.managedConsumer))!==expected)throw Error('Concurrent deployed source change');
  await graph.put(path,local,remote.meta.eTag);receipt.conditionalPut=true;
 }
 const after=await graph.read(path);receipt.remoteAfterSHA256=hash(after.bytes);receipt.remoteETagAfter=after.meta.eTag;receipt.exactBytesMatch=after.bytes.equals(local);receipt.localStillMatches=hash(readFileSync(plan.managedConsumer))===expected;receipt.mode=process.argv.includes('--mirror')?'mirror':'inspect';
 writeFileSync(folder+'/result.json',JSON.stringify(receipt,null,2)+'\n');
 console.log(JSON.stringify(receipt));
 if(process.argv.includes('--mirror')&&(!receipt.exactBytesMatch||!receipt.localStillMatches))process.exitCode=1;
}catch(error){console.error(JSON.stringify({status:'mirror_not_proven',code:error.code||error.name,reason:error.code?'Selected-site operation failed; see safe code':'Source/configuration review or operation failed; diagnostics suppressed',authContentsLogged:false}));process.exitCode=1;}
