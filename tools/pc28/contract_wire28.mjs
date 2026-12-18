// Read-only wire validation through the EXACT packaged Hub policy modules.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {contractStatus,validateWrite,safeObject,validateArtifactBytes} from '../../hub/src/contracts.js';
const input=readFileSync(0),cut=input.indexOf(10);
try{
 if(cut<0||cut>65536)throw Error('invalid_frame');
 const header=JSON.parse(input.subarray(0,cut).toString('utf8')),raw=input.subarray(cut+1),status=contractStatus(header.path);
 if(!status.registered){process.stdout.write(JSON.stringify({ok:false,code:'unregistered_contract',registered:false,node:process.versions.node}));process.exitCode=2;}
 else{
  let facts;
  if(status.artifact)facts=validateArtifactBytes(header.path,raw);
  else {if(status.format==='json')safeObject(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw).replace(/^\uFEFF/,'')));validateWrite(header.path,raw);}
  process.stdout.write(JSON.stringify({ok:true,registered:true,contract:status,node:process.versions.node,bytes:raw.length,sha256:createHash('sha256').update(raw).digest('hex'),...(facts?{facts}:{})}));
 }
}catch(error){process.stdout.write(JSON.stringify({ok:false,code:error.code||error.artifactCode||'wire_policy_failed',node:process.versions.node}));process.exitCode=1;}
