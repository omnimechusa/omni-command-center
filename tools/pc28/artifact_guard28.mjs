// One raw-wire validator for Hub and explicit PC-job guards. No network or writes.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {createArtifactRegistry} from '../../hub/src/artifact-contracts.js';
import {safeObject} from '../../hub/src/contracts.js';
const input=readFileSync(0),cut=input.indexOf(10);
try{
 if(cut<0||cut>64*1024)throw Error('invalid_artifact_frame');
 const header=JSON.parse(input.subarray(0,cut).toString('utf8'));
 const manifest=JSON.parse(readFileSync(header.manifest,'utf8'));
 const registry=createArtifactRegistry(manifest,dirname(resolve(header.manifest)),safeObject);
 const facts=registry.validate(header.path,input.subarray(cut+1));
 process.stdout.write(JSON.stringify({ok:true,facts,node:process.versions.node}));
}catch(error){process.stdout.write(JSON.stringify({ok:false,code:error.artifactCode||'artifact_contract_failed'}));process.exitCode=1;}
