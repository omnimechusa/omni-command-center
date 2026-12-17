import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Actions,fileWriteRules} from '../src/actions.js';
import {PersonalMigration} from '../src/personal.js';
import {MemoryPersistence,FileStore} from '../src/store.js';
import {PEOPLE,ownDataRoot} from '../src/profiles.js';
import {BOARDS} from '../src/config.js';
import {HubError} from '../src/errors.js';
import {contractManifest} from '../src/contracts.js';
const names=['work','chatnames','chats-meta','chats','lastreplies','field-actions','incidents-decisions','replyq'];
const profiles=[...Object.entries(PEOPLE).map(([dataRoot,p])=>({...p,dataRoot,hub:'off'})),{email:'new.person+board@omnimechusa.com',role:'service',tabs:{service:['act']},hub:'off'}];
const original=name=>structuredClone(contractManifest.patterns.find(c=>new RegExp(c.pattern).test(BOARDS+'/lucas/'+name+'.json')).fixture);
function fixture(){const persistence=new MemoryPersistence(),graph={async read(){throw new HubError(404,'missing','Fixture missing');},async meta(){throw new HubError(404,'missing','Fixture missing');},async put(){throw Error('Production mutation forbidden');}},store=new FileStore({graph,persistence,staging:true});return {persistence,store,actions:new Actions({store,persistence}),migration:new PersonalMigration({store,persistence})};}
for(const profile of profiles)test('all eight actual legacy shapes import/update only own root: '+profile.email,async()=>{
 const f=fixture(),root=BOARDS+'/'+ownDataRoot(profile),files=names.map((name,i)=>({relative:(i%2?'Files/':'')+name+'.json',content:(i===0?'\uFEFF':'')+JSON.stringify(original(name))})),before=JSON.stringify(files);
 const result=await f.migration.import(profile,{files,deviceSettings:null,legacyConfirmedEmpty:false,operationId:'eight-native-shapes'});
 assert.equal(result.status,'complete');assert.equal(result.fileCount,8);assert.equal(JSON.stringify(files),before);
 for(let i=0;i<names.length;i++){
  const path=root+'/'+names[i]+'.json',saved=await f.store.read(path);assert.equal(saved.bytes.toString('utf8'),files[i].content);
  const next=original(names[i]);await f.actions.perform({...profile,hub:true},'file',{path,content:JSON.stringify(next),ifMatch:saved.meta.eTag,operationId:'native-'+names[i]});
  assert.deepEqual(await f.store.json(path),next,'No invented updatedAt or array-to-object conversion');
 }
 for(const other of profiles.filter(p=>p.email!==profile.email))await assert.rejects(f.actions.perform(profile,'file',{path:BOARDS+'/'+ownDataRoot(other)+'/work.json',content:JSON.stringify(original('work')),operationId:'cross-actor'}),e=>e.status===403);
 await assert.rejects(f.actions.perform(profile,'file',{path:root+'/unknown.json',content:'{}',operationId:'unknown'}),e=>e.status===403);
 await assert.rejects(f.actions.perform(profile,'file',{path:root+'/work.json',content:'[]',operationId:'wrong-array'}),e=>e.status===400);
});
test('owner exports and existing cc field restrictions are preserved',async()=>{
 const owner={email:'tcm@omnimechusa.com',role:'owner',finance:true};assert.deepEqual(fileWriteRules(owner),JSON.parse(readFileSync(new URL('../../docs/frontend28-owner-write-rules-before.json',import.meta.url),'utf8')));
 const f=fixture();await assert.rejects(f.actions.perform(owner,'file',{path:BOARDS+'/cc/work.json',content:{docs:{x:{s:'open',unapproved:'no'}}},operationId:'owner-not-widened'}),e=>e.status===400);
});
test('unknown import preflights every file before copying and retains originals',async()=>{
 const f=fixture(),files=[{relative:'work.json',content:JSON.stringify(original('work'))},{relative:'unknown.json',content:'{}'}],before=JSON.stringify(files);
 await assert.rejects(f.migration.import(profiles[0],{files,deviceSettings:null,legacyConfirmedEmpty:false,operationId:'all-or-preflight'}),e=>e.code==='migration_path_unsupported');assert.equal(f.persistence.overlays.size,0);assert.equal(JSON.stringify(files),before);
});
