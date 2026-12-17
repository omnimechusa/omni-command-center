import test from 'node:test';
import assert from 'node:assert/strict';
import {BOARDS,config} from '../src/config.js';
import {contractManifest,safeObject} from '../src/contracts.js';
import {createLegacyPlanroomPolicy,planroomSecretName} from '../src/legacy-planroom-credentials28.js';
import {FileStore,MemoryPersistence} from '../src/store.js';
import {createApp} from '../src/app.js';
import {HubError} from '../src/errors.js';
const FAKE_SECRET='FAKE-planroom-password-never-a-real-credential-28';
function fixture(kind,{staging=true,available=true,secretValue=FAKE_SECRET}={}){
 const path=BOARDS+'/proposal/'+kind+'.json',rule=contractManifest.feeds.find(f=>f.path===path),source=structuredClone(rule.fixture),id=Object.keys(source.docs)[0];
 source.docs[id].links=[{url:'https://example.invalid/FAKE_PLANROOM',from:'FAKE sender',folder:'FAKE folder',note:'FAKE link',password:secretValue}];
 const original=Buffer.from('\uFEFF'+JSON.stringify(source)),kv=new Map([[planroomSecretName(path,id,0,source.docs[id].links[0].url),secretValue]]),writes=[];
 const policy=createLegacyPlanroomPolicy({getSecret:async name=>available?kv.get(name):undefined});
 const graph={async read(p){if(p!==path)throw new HubError(404,'not_found','FAKE missing source.');return {bytes:original,meta:{path,name:kind+'.json',eTag:'"baseline"',file:{},size:original.length}};},async meta(p){return (await this.read(p)).meta;},async put(p,bytes,version){writes.push({path:p,bytes:Buffer.from(bytes),version});return {path:p,eTag:'"new"'};}};
 const persistence=new MemoryPersistence(),store=new FileStore({graph,persistence,staging});
 // The fake Graph branch tests final-buffer behavior; local configuration stays
 // staging and its prohibition on enabling production is never bypassed.
 const cfg=config({NODE_ENV:'test',HUB_LOCAL_TEST:'1',HUB_STORAGE_MODE:'memory'});
 const app=createApp({cfg,store,persistence,legacyPlanroomPolicy:policy,authenticate:async()=>({upn:'tcm@omnimechusa.com'})});
 async function request(url,body){return app.handle(new Request('http://localhost'+url,{method:body?'POST':'GET',headers:body?{'content-type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})}));}
 return {path,id,source,original,kv,writes,policy,store,persistence,request};
}
for(const kind of ['bids','filing']){
 test(kind+' GET json/text/bytes replaces only known legacy password with KV ref; original SP stays unchanged',async()=>{
  const f=fixture(kind),before=Buffer.from(f.original);
  for(const op of ['json','text','bytes']){
   const result=await f.request('/v1/feeds/file?'+new URLSearchParams({path:f.path,op}));assert.equal(result.status,200,JSON.stringify(result.jsonBody));
   const text=result.jsonBody?JSON.stringify(result.jsonBody):Buffer.isBuffer(result.body)?result.body.toString():result.body;
   assert(!text.includes(FAKE_SECRET));const doc=JSON.parse(text.replace(/^\uFEFF/,'')),link=doc.docs[f.id].links[0];assert.equal(link.password,undefined);assert.equal(f.kv.get(link.credentialRef28.secretName),FAKE_SECRET);safeObject(doc);
  }
  assert.deepEqual(f.original,before);assert.equal(f.writes.length,0);
 });
 test(kind+' source credential unavailable in KV fails closed without echoing values',async()=>{
  const f=fixture(kind,{available:false}),result=await f.request('/v1/feeds/file?'+new URLSearchParams({path:f.path,op:'bytes'}));assert.equal(result.status,503);assert(!JSON.stringify(result).includes(FAKE_SECRET));
 });
 test(kind+' final production buffer restores only unchanged server fields under CAS; staging keeps refs',async()=>{
  const f=fixture(kind,{staging:false}),projected=await f.store.json(f.path),wire=Buffer.from(JSON.stringify(projected));
  await f.store.write(f.path,wire,'"baseline"');assert.equal(f.writes.length,1);assert.deepEqual(JSON.parse(f.writes[0].bytes),f.source);assert.equal(f.writes[0].version,'"baseline"');assert(!f.writes[0].bytes.includes(Buffer.from('credentialRef28')));
  await assert.rejects(()=>f.store.write(f.path,wire,'"stale"'),e=>e.code==='version_conflict');assert.equal(f.writes.length,1);
  const staged=fixture(kind),safe=await staged.store.json(staged.path);await staged.store.write(staged.path,Buffer.from(JSON.stringify(safe)),'"baseline"');assert(!(await staged.persistence.overlay(staged.path)).bytes.includes(Buffer.from(FAKE_SECRET)));
 });
 test(kind+' refuses client credentials, moved/removed/rebound/forged references and preserves source',async()=>{
  const f=fixture(kind),good=await f.store.json(f.path),before=Buffer.from(f.original);
  const bads=[doc=>doc.docs[f.id].links[0].password=FAKE_SECRET,doc=>doc.docs[f.id].note=FAKE_SECRET,doc=>delete doc.docs[f.id].links,doc=>doc.docs[f.id].links[0].url='https://example.invalid/FOREIGN',doc=>doc.docs[f.id].links[0].credentialRef28.secretName='forged',doc=>doc.docs[f.id].links.push({...doc.docs[f.id].links[0]})];
  for(const change of bads){const bad=structuredClone(good);change(bad);await assert.rejects(()=>f.store.write(f.path,Buffer.from(JSON.stringify(bad)),'"baseline"'));}
  assert.deepEqual(f.original,before);assert.equal(await f.persistence.overlay(f.path),null);assert.equal(f.writes.length,0);
 });
}
test('normal owner bid edit audits refs only, preserves carrier through reload and refuses plaintext submission',async()=>{
 const f=fixture('bids'),doc=await f.store.json(f.path);doc.docs[f.id].lostNote='FAKE nonsecret business update';
 const body={path:f.path,content:JSON.stringify(doc),ifMatch:'"baseline"',operationId:'FAKE-legacy-bid-edit28'};
 const saved=await f.request('/v1/actions/file',body);assert.equal(saved.status,200,JSON.stringify(saved.jsonBody));
 assert(!(await f.persistence.overlay(f.path)).bytes.includes(Buffer.from(FAKE_SECRET)));assert(!JSON.stringify([...f.persistence.operations.values()]).includes(FAKE_SECRET));
 const read=await f.store.json(f.path);assert(read.docs[f.id].links[0].credentialRef28);assert.equal(read.docs[f.id].lostNote,'FAKE nonsecret business update');
 const forged=structuredClone(read);forged.docs[f.id].links[0].password=FAKE_SECRET;
 const denied=await f.request('/v1/actions/file',{path:f.path,content:forged,ifMatch:saved.jsonBody.eTag});assert.equal(denied.status,400);assert(!JSON.stringify(denied).includes(FAKE_SECRET));
});
test('ordinary safeObject still rejects all credential properties and no other source path is projected',async()=>{
 const f=fixture('bids');assert.throws(()=>safeObject(f.source),e=>e.code==='credential_field_forbidden');
 const wire={bytes:Buffer.from('{"password":"FAKE"}'),meta:{}};assert.equal(await f.policy.projectRead(BOARDS+'/cc/settings.json',wire),wire);
});
test('escaped and Unicode credentials cannot be smuggled into nonsecret document text',async()=>{
 const secretValue='FAKE-"quoted\\value-Δ-28',f=fixture('bids',{secretValue}),doc=await f.store.json(f.path);
 doc.docs[f.id].note='FAKE surrounding text '+secretValue;
 await assert.rejects(()=>f.store.write(f.path,Buffer.from(JSON.stringify(doc)),'"baseline"'),e=>e.code==='legacy_plaintext_forbidden');
 assert.equal(await f.persistence.overlay(f.path),null);
});
