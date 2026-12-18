import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {contractManifest,validateFeed,safeObject} from '../src/contracts.js';
const byId=id=>contractManifest.feeds.find(f=>f.id===id),fake=id=>structuredClone(byId(id).fixture);
test('Reply metadata accepts the existing null no-blocker result while rejecting bad types',()=>{
 const rule=byId('catalog-boards-cc-replymeta'),doc={docs:{FAKE:{complete:true,blockedSource:null}}};validateFeed(rule.path,doc);
 validateFeed(rule.path,{docs:{FAKE:{complete:false,blockedSource:'FAKE unavailable source'}}});
 for(const remaining of ['FAKE unavailable',2,['FAKE_THREAD_28']])validateFeed(rule.path,{docs:{FAKE:{complete:false,lastRun:'2026-01-01T00:00:00Z',remaining}}});
 assert.throws(()=>validateFeed(rule.path,{docs:{FAKE:{complete:true,lastRun:'FAKE',remaining:{}}}}));
 assert.throws(()=>validateFeed(rule.path,{docs:{FAKE:{complete:'true',blockedSource:null}}}));
 assert.throws(()=>validateFeed(rule.path,{docs:{FAKE:{complete:true,blockedSource:[]}}}));
});
test('Ideas coverage preserves historical complete rows and current partial accounting without inventing complete',()=>{
 const rule=byId('source-boards-parking-review27'),doc=fake(rule.id);
 doc.sourceCoverage={FAKE_OLD:{complete:false,staged:1},FAKE_CURRENT:{staged:2,examined:1,sourceStatus:{reason:null}}};
 validateFeed(rule.path,doc);assert.equal(Object.hasOwn(doc.sourceCoverage.FAKE_CURRENT,'complete'),false);
 const bad=structuredClone(doc);bad.sourceCoverage.FAKE_CURRENT.examined='1';assert.throws(()=>validateFeed(rule.path,bad));
 bad.sourceCoverage={FAKE:{sourceStatus:{}}};assert.throws(()=>validateFeed(rule.path,bad));
});
for(const id of ['parking-from-others27','parking-suggested27','todo-donecheck-queue28'])test(id+' has exact typed business envelope and meaningful negative cases',()=>{
 const rule=byId(id),doc=fake(id);validateFeed(rule.path,doc);
 assert.throws(()=>validateFeed(rule.path,{}));assert.throws(()=>validateFeed(rule.path,[]));
 if(doc.docs){const record=Object.values(doc.docs)[0];record.title=42;assert.throws(()=>validateFeed(rule.path,doc));}
 else{doc.tasks[0].taskId={};assert.throws(()=>validateFeed(rule.path,doc));}
});
test('ToDo preserves the existing null next-step marker without accepting arbitrary scalar types',()=>{
 const f=byId('todo-donecheck-queue28'),doc=fake(f.id);doc.autoClosed=[{taskId:'FAKE_TASK_28',listId:'FAKE_LIST_28',title:'FAKE prior completion',nextStepAdded:null}];validateFeed(f.path,doc);
 doc.autoClosed[0].nextStepAdded=42;assert.throws(()=>validateFeed(f.path,doc));
});
test('Ideas source HTML and assistant log validate original bytes, reject active content and malformed encodings',()=>{
 for(const id of ['ideas-source-details28','assistant-log28']){
  const rule=contractManifest.artifactContracts.find(f=>f.id===id),f=rule.wireFixtures[0],raw=readFileSync(new URL('../fixtures/'+f.fixtureFile,import.meta.url));
  assert.equal(validateFeed(f.samplePath,raw),raw);
  assert.throws(()=>validateFeed(f.samplePath,Buffer.from([255,128,0])));
  assert.throws(()=>validateFeed(f.samplePath,Buffer.from('FAKE\0log')));
  if(id==='ideas-source-details28'){
   for(const html of ['<html><body><script>void 0</script></body></html>','<html><body><p onclick="void 0">FAKE</p></body></html>','<html><body><pre>FAKE'])assert.throws(()=>validateFeed(f.samplePath,Buffer.from(html)));
  }
 }
});
test('source producer variants do not relax credential-field policy',()=>{
 assert.throws(()=>safeObject({docs:{FAKE:{links:[{url:'https://example.invalid',password:'FAKE-not-accepted'}]}}}),e=>e.code==='credential_field_forbidden');
});
