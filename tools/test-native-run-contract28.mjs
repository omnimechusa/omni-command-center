// Local source regression only: no network, business sources, persistence or token.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateWrite,contractStatus,safeObject} from '../hub/src/contracts.js';
import {fileWriteRules} from '../hub/src/actions.js';
import {PEOPLE} from '../hub/src/profiles.js';
import {BOARDS} from '../hub/src/config.js';
const tools=['pipe','plumb','duct','elec','electrical','hpwh','credits','rebates','loadcalc','heatwise','codes','qr','permits'];
const profiles=[{email:'tcm@omnimechusa.com',role:'owner',finance:true},...['lucas','josh','jack','tim'].map(dataRoot=>({...PEOPLE[dataRoot],dataRoot,tabs:{tools:['*']}})),{email:'new.person+board@omnimechusa.com',role:'team',dataRoot:'people/new.person+board@omnimechusa.com'}];
const native={inputs:[{id:'fixture-control',name:'fixture-control',type:'number',value:'1',checked:false}],outputs:'Synthetic native host output',user:'fixture@invalid.test',time:'2026-12-17T00:00:00.000Z',source:'native-host'};
const id='run21-'+createHash('sha256').update(JSON.stringify({inputs:native.inputs,outputs:native.outputs})+'|'+native.user).digest('hex');
const rows=[],paths=[];let pathChecks=0;
const fingerprint=()=>createHash('sha256').update(readFileSync(new URL('../hub/schemas/manifest.v1.json',import.meta.url))).digest('hex');
const before=fingerprint();
for(const profile of profiles){
 const owner=profile.role==='owner',rules=fileWriteRules(profile),root=owner?BOARDS:BOARDS+'/'+profile.dataRoot+'/tools';
 for(const tool of tools){
  for(const collection of ['config','runs','quotes','settings']){
   const path=root+'/'+tool+'/'+collection+'.json';
   assert(rules.paths.includes(path)||rules.patterns.some(pattern=>new RegExp(pattern).test(path)),path+' lost from capabilities');pathChecks++;paths.push(path);
  }
  const path=root+'/'+tool+'/runs.json',document={docs:{[id]:native},updatedAt:native.time};safeObject(document);
  try{validateWrite(path,document);rows.push({actor:owner?'owner':profile.dataRoot,tool,path,status:'PASS',contract:contractStatus(path)});}
  catch(e){rows.push({actor:owner?'owner':profile.dataRoot,tool,path,status:'FAIL',httpStatus:e.status||e.statusCode||null,code:e.code,contract:contractStatus(path)});}
 }
 const foreign=BOARDS+'/foreign-person/tools/pipe/runs.json';assert(!rules.paths.includes(foreign)&&!rules.patterns.some(p=>new RegExp(p).test(foreign)),'foreign root admitted');
}
assert.throws(()=>safeObject({docs:{fake:{password:'synthetic-invalid'}}}),e=>e.code==='credential_field_forbidden');
let invalidNativeRefusals=0;for(const path of [BOARDS+'/pipe/runs.json',BOARDS+'/lucas/tools/pipe/runs.json'])for(const patch of [{inputs:'wrong-type'},{outputs:7},{time:'not-a-date'},{source:'invented-producer'}]){assert.throws(()=>validateWrite(path,{docs:{[id]:{...native,...patch}},updatedAt:native.time}),e=>e.code==='contract_failed');invalidNativeRefusals++;}

assert.equal(fingerprint(),before,'Contract source changed during test; rerun after owner freeze');
const failures=rows.filter(r=>r.status==='FAIL'),report={at:new Date().toISOString(),kind:'Actual source capability/contract regression, synthetic native-host producer shape; no write/network',tools,profiles:profiles.length,pathChecks,invalidNativeRefusals,credentialRefusal:true,originalCollectionPaths:paths,rows,failures,manifestSHA256:before,productionWrites:false};
const out=process.env.CC_EVIDENCE28||'C:/OmniAgent/local/frontend/_test/native-run-contract28';mkdirSync(out,{recursive:true});writeFileSync(out+'/contract-matrix.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({pathChecks,invalidNativeRefusals,shapeChecks:rows.length,failures:failures.map(r=>({actor:r.actor,tool:r.tool,code:r.code,id:r.contract.id})),evidence:out+'/contract-matrix.json'}));
if(failures.length)process.exitCode=1;
