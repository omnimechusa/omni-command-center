// Actual Key Vault remote signing + selected-site SDK smoke; no data bodies/tokens logged.
import {AzureCliCredential} from '@azure/identity';
import {config} from '../src/config.js';
import {SelectedSiteGraph,graphTokenProvider} from '../src/graph.js';
const cfg=config(process.env);
const graph=new SelectedSiteGraph(cfg,{token:graphTokenProvider(cfg,{credential:new AzureCliCredential()})});
try{
 const drive=await graph.drive();
 const path='Open Construction Projects/Claude outputs/boards/people/tcm@omnimechusa.com.json';
 const file=await graph.read(path);
 const profile=JSON.parse(file.bytes.toString('utf8').replace(/^\uFEFF/,''));
 console.log(JSON.stringify({keyVaultRemoteSigning:'passed',selectedDrive:drive===cfg.driveId,ownerProfileRead:profile.email==='tcm@omnimechusa.com',bytes:file.bytes.length}));
}catch(error){console.error(JSON.stringify({error:error.code||error.name,message:error.code?error.message:'SDK probe failed; sensitive diagnostics suppressed'}));process.exitCode=1;}
