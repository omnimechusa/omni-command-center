import test from 'node:test';
import assert from 'node:assert/strict';
import {validateFeed} from '../src/contracts.js';
import {runFixture,seats,fallbackSeat,nativeTools,BOARDS} from '../../tools/native-run-fixture28.mjs';
import {fileWriteRules} from '../src/actions.js';
import {resolveProfile} from '../src/profiles.js';
const capture=()=>({source:'native-host',inputs:[{id:'FAKE_INPUT',name:'input',type:'text',value:'café Δ 🧰',checked:false},{id:'FAKE_SELECT',name:'select',type:'select-one',value:'Unicode Δ'}],outputs:'FAKE result café Δ 🧰',user:'fixture@example.invalid',time:'2026-01-01T00:00:00Z'});
test('pipe keeps original calculator contract and accepts only discriminated native capture shape',()=>{
 const path=BOARDS+'/pipe/runs.json',f=runFixture(seats[0]);
 validateFeed(path,f.seed);
 validateFeed(path,{docs:{FAKE_NATIVE:capture()}});
 const malformed=[r=>delete r.source,r=>r.source='other',r=>r.inputs='old calculator string',r=>delete r.outputs,r=>delete r.user,r=>r.time='2026-02-30T00:00:00Z',r=>r.inputs[0].checked='yes',r=>delete r.inputs[0].value];
 for(const alter of malformed){const row=capture();alter(row);assert.throws(()=>validateFeed(path,{docs:{FAKE_NATIVE:row}}));}
 assert.throws(()=>validateFeed(path,{docs:{FAKE_PRICE:{type:'FAKE price'}}}));
 assert.throws(()=>validateFeed(path,{docs:{FAKE_PRICE:{type:'FAKE price',total:'price'}}}));
 const disguised=capture();disguised.inputs='invalid';disguised.type='price';disguised.total=1;
 assert.throws(()=>validateFeed(path,{docs:{FAKE_NATIVE:disguised}}));
});
for(const seat of seats)test('native run Hub save/reload retains mixed records and Unicode: '+seat.id,async()=>{
 const f=runFixture(seat),doc=structuredClone(f.seed);doc.docs.FAKE_NATIVE=capture();doc.docs.FAKE_NATIVE.user=seat.email;
 const saved=await f.coreSave(f.path,JSON.stringify(doc));assert.equal(saved.status,200,JSON.stringify(saved.jsonBody));
 assert.deepEqual(await f.store.json(f.path),doc);assert.deepEqual(JSON.parse(await f.read(f.path)),doc);
 // Registered raw wire validation preserves BOM and Unicode bytes, without modifying wire payload.
 const wire=Buffer.from('\uFEFF'+JSON.stringify(doc));assert.equal(validateFeed(f.path,wire),wire);
 assert.deepEqual(wire,Buffer.from('\uFEFF'+JSON.stringify(doc)));
 const before=(await f.store.read(f.path)).bytes;
 const bad=structuredClone(doc);bad.docs.FAKE_NATIVE.inputs='wrong';
 assert.equal((await f.coreSave(f.path,bad)).status,400);assert.deepEqual((await f.store.read(f.path)).bytes,before);
 assert.equal((await f.coreSave(BOARDS+'/cc/tools/pipe/runs.json',doc)).status,403);
 if(seat.id!=='owner'){
  for(const p of [BOARDS+'/cc/tools/pipe/runs.json',BOARDS+'/pipe/runs.json',BOARDS+'/'+(seat.id==='lucas'?'josh':'lucas')+'/tools/pipe/runs.json'])assert.equal((await f.coreSave(p,doc)).status,403,p);
 }
 assert.equal(f.graph.puts,0);
});
test('all13 native names retain collection endpoints for owner, four teams and fallback with exact registered run shapes',async()=>{
 for(const seat of [...seats,fallbackSeat])for(const tool of nativeTools){
  const f=runFixture(seat,{tool}),profile=await resolveProfile({upn:seat.email},p=>f.store.json(p));
  const rules=fileWriteRules(profile),canonical=tool==='electrical'?'elec':tool;
  for(const collection of ['config','runs','quotes','settings']){
   const p=BOARDS+(seat.id==='owner'?'/':'/'+seat.id+'/tools/')+canonical+'/'+collection+'.json';
   assert((rules.paths||[]).includes(p)||(rules.patterns||[]).some(pattern=>new RegExp(pattern).test(p)),p);
  }
  const doc=structuredClone(f.seed);doc.docs.FAKE_NATIVE=capture();doc.docs.FAKE_NATIVE.user=seat.email;
  validateFeed(f.path,doc);assert.equal((await f.coreSave(f.path,doc)).status,200,f.path);
  const before=(await f.store.read(f.path)).bytes;const bad=structuredClone(doc);bad.docs.FAKE_NATIVE.inputs='wrong';
  assert.equal((await f.coreSave(f.path,bad)).status,400);assert.deepEqual((await f.store.read(f.path)).bytes,before);
  const secret=structuredClone(doc);secret.docs.FAKE_NATIVE.password='FAKE-never-valid';assert.equal((await f.coreSave(f.path,secret)).status,400);
  assert.equal((await f.coreSave(f.path.replace('/runs.json','/unknown28.json'),doc)).status,403);
 }
});
test('native repair preserves ETag conflicts and operation replay',async()=>{
 const f=runFixture(seats[0]),doc=structuredClone(f.seed);doc.docs.FAKE_NATIVE=capture();
 const body={path:f.path,content:JSON.stringify(doc),ifMatch:'"baseline"',operationId:'FAKE-native-replay28'};
 const first=await f.request('/v1/actions/file',body);assert.equal(first.status,200);
 const again=await f.request('/v1/actions/file',body);assert.equal(again.status,200);assert.deepEqual(again.jsonBody,first.jsonBody);
 const bytes=(await f.store.read(f.path)).bytes;
 doc.docs.FAKE_NATIVE.outputs='FAKE next capture';
 const stale=await f.request('/v1/actions/file',{...body,content:JSON.stringify(doc),operationId:'FAKE-native-stale28'});assert.equal(stale.status,409);assert.deepEqual((await f.store.read(f.path)).bytes,bytes);
});
