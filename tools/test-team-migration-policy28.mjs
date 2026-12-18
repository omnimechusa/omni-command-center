// Qualification of the APPLIED exact actor-root policy; no deployment/live mutation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {fileWriteRules,Actions} from '../hub/src/actions.js';
import {PersonalMigration} from '../hub/src/personal.js';
import {MemoryPersistence,FileStore} from '../hub/src/store.js';
import {BOARDS} from '../hub/src/config.js';
import {PEOPLE} from '../hub/src/profiles.js';
import {HubError} from '../hub/src/errors.js';
import {contractManifest} from '../hub/src/contracts.js';
const evidence='C:/OmniAgent/local/frontend/_test/team-migration-policy28';
const hash=b=>createHash('sha256').update(b).digest('hex');
fs.mkdirSync(evidence,{recursive:true});
const names=['work','chatnames','chats-meta','chats','lastreplies','field-actions','incidents-decisions','replyq'];
const owner={email:'tcm@omnimechusa.com',role:'owner',finance:true};
const ownerBefore=JSON.parse(fs.readFileSync('docs/frontend28-owner-write-rules-before.json','utf8'));
assert.deepEqual(fileWriteRules(owner),ownerBefore,'Owner cc export must remain exactly unchanged.');
const profiles=[...Object.entries(PEOPLE).map(([dataRoot,p])=>({...p,dataRoot,hub:'off'})),{email:'new.person+board@omnimechusa.com',role:'service',hub:'off',tabs:{service:['act']}}];
function fixture(){
 const persistence=new MemoryPersistence(),graph={puts:[],async meta(){throw new HubError(404,'not_found','Fixture absent');},async read(){throw new HubError(404,'not_found','Fixture absent');},async put(){this.puts.push(1);throw Error('No production graph write is permitted.');}};
 const store=new FileStore({graph,persistence,staging:true});return {store,persistence,graph,migration:new PersonalMigration({store,persistence}),actions:new Actions({store,persistence})};
}
const root=p=>BOARDS+'/'+(p.dataRoot||'people/'+p.email);
const shapes=Object.fromEntries(names.map(name=>{const p=BOARDS+'/lucas/'+name+'.json',entry=contractManifest.patterns.find(c=>new RegExp(c.pattern).test(p));assert(entry?.fixture,'Exact typed fixture required: '+name);return [name,structuredClone(entry.fixture)];}));
let imported=0,updated=0,denied=0;
for(const profile of profiles){
 const own=root(profile),f=fixture(),rules=fileWriteRules(profile);
 for(const name of names)assert(rules.paths.includes(own+'/'+name+'.json'));
 for(const pattern of rules.patterns)assert(!new RegExp(pattern).test(own+'/unknown-collection.json'),'No arbitrary-collection wildcard.');
 const files=names.map((n,i)=>({relative:(i%2?'Files/':'')+n+'.json',content:(i===0?'\uFEFF':'')+JSON.stringify(n==='work'?{...shapes[n],fixtureLanguage:'ma\u00f1ana'}:shapes[n],null,1)}));
 const original=JSON.stringify(files),result=await f.migration.import(profile,{files,deviceSettings:null,legacyConfirmedEmpty:false,operationId:'all-eight-import'});
 assert.equal(result.status,'complete');assert.equal(result.fileCount,8);assert.equal(result.originalsRetained,true);assert.equal(JSON.stringify(files),original);
 for(let i=0;i<names.length;i++){
  const target=own+'/'+names[i]+'.json',saved=await f.store.read(target);assert.equal(saved.bytes.toString('utf8'),files[i].content);imported++;
  const next=JSON.parse(files[i].content.replace(/^\uFEFF/,''));if(names[i]==='chats')next[0][1]='FAKE_UPDATED_TITLE_28';else if(names[i]==='lastreplies')next.FAKE_CHAT_28.h='FAKE_UPDATED_HUMAN_28';else next.fixtureAfterImport=true;
  await f.actions.perform({...profile,hub:'on'},'file',{path:target,content:JSON.stringify(next),ifMatch:saved.meta.eTag,operationId:'update-'+names[i]});
  const got=await f.store.json(target);assert.deepEqual(got,next);updated++;
 }
 for(const target of [own+'/unknown-collection.json',BOARDS+'/cc/work.json',BOARDS+'/somebody-else/work.json']){
  await assert.rejects(f.actions.perform(profile,'file',{path:target,content:{docs:{}},operationId:'denied-'+denied}),e=>e.status===403);denied++;
 }
 assert.equal(f.graph.puts.length,0);
 for(const relative of ['unknown.json','../cc/work.json','somebody-else/work.json']){
  const empty=fixture();await assert.rejects(empty.migration.import(profile,{files:[{relative:'work.json',content:'{"docs":{}}'},{relative,content:'{"docs":{}}'}],deviceSettings:null,legacyConfirmedEmpty:false,operationId:'reject-all-before-copy'}));
  assert.equal(empty.persistence.overlays.size,0);denied++;
 }
 const active=fixture();await assert.rejects(active.migration.import({...profile,hub:true},{files:[],deviceSettings:null,legacyConfirmedEmpty:true,operationId:'active-denied'}),e=>e.status===409);assert.equal(active.persistence.overlays.size,0);denied++;
 const conflict=fixture(),target=own+'/work.json';await conflict.store.write(target,Buffer.from(JSON.stringify({...shapes.work,existingConflict:true})),null);
 const bytes=(await conflict.store.read(target)).bytes;await assert.rejects(conflict.migration.import(profile,{files,deviceSettings:null,legacyConfirmedEmpty:false,operationId:'collision-denied'}),e=>e.status===409);assert((await conflict.store.read(target)).bytes.equals(bytes));assert.equal(conflict.persistence.overlays.size,1);denied++;
}
const report={kind:'APPLIED core source + staging memory overlay; NOT deployed/live migration',backendSourceSHA256:hash(fs.readFileSync('hub/src/actions.js')),historicalPatchSHA256:hash(fs.readFileSync('docs/frontend28-team-migration-policy.patch')),collections:names,profiles:profiles.map(p=>({email:p.email,root:root(p)})),byteExactImports:imported,hubOnSettingsUpdates:updated,guardDenials:denied,ownerRulesUnchanged:true,wildcardsUnchanged:true,policyAppliedInSource:true,testMutatesCoreSource:false,productionWrites:false,realLucas:false};
fs.writeFileSync(evidence+'/qualification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
