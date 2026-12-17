import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {contractManifest,validateFeed,validateArtifactBytes,safeObject} from '../src/contracts.js';
import {createArtifactRegistry} from '../src/artifact-contracts.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
const rule=id=>contractManifest.artifactContracts.find(r=>r.id===id);
const fixture=(id,n=0)=>{const f=rule(id).wireFixtures[n];return {path:f.samplePath,bytes:readFileSync(new URL('../fixtures/'+f.fixtureFile,import.meta.url))};};
test('artifact schemas consume independently derived facts and never rewrite wire bytes',()=>{
 for(const r of contractManifest.artifactContracts)for(const f of r.wireFixtures){const bytes=readFileSync(new URL('../fixtures/'+f.fixtureFile,import.meta.url)),before=hash(bytes),facts=validateArtifactBytes(f.samplePath,bytes);assert.strictEqual(validateFeed(f.samplePath,bytes),bytes);assert.equal(hash(bytes),before);assert.equal(facts.sha256,before);assert.equal(facts.byteLength,bytes.length);assert.equal(facts.syntaxValid,true);}
});
test('JPEG and PNG are really decoded and wrong media, truncation and PNG tampering fail',()=>{
 for(let i=0;i<2;i++){const f=fixture('photo-file',i),facts=validateArtifactBytes(f.path,f.bytes);assert.deepEqual([facts.width,facts.height,facts.pixelCount,facts.decoded],[2,3,6,true]);assert.throws(()=>validateFeed(f.path,f.bytes.subarray(0,-1)));assert.throws(()=>validateFeed(f.path,Buffer.from('<html><body>FAKE_HTML_28</body></html>')));assert.throws(()=>validateFeed(f.path,{...facts}));}
 const jpeg=fixture('photo-file'),png=fixture('photo-file',1);assert.throws(()=>validateFeed(jpeg.path,png.bytes));const damaged=Buffer.from(png.bytes);damaged[damaged.length-16]^=1;assert.throws(()=>validateFeed(png.path,damaged));
});
test('PNG dimension bombs and declared size limits reject before publication',()=>{
 const f=fixture('photo-file',1),bomb=Buffer.from(f.bytes);bomb.writeUInt32BE(0x7fffffff,16);assert.throws(()=>validateFeed(f.path,bomb));
 const text=fixture('tool-run',2);assert.throws(()=>validateFeed(text.path,Buffer.alloc(rule('tool-run').maxWireBytes+1,65)));
});
test('static HTML, inline JavaScript, handlers, styles and standalone JS/CSS are parsed, never executed',()=>{
 delete globalThis.FAKE_ARTIFACT_28;
 const html=fixture('tool-asset'),js=fixture('tool-asset',1),css=fixture('tool-asset',2);const facts=validateArtifactBytes(html.path,html.bytes);assert(facts.elementCount>0&&facts.scriptCount===1&&facts.styleCount===1);validateFeed(js.path,js.bytes);validateFeed(css.path,css.bytes);assert.equal(globalThis.FAKE_ARTIFACT_28,undefined);
 for(const bad of ['<div><script>globalThis.FAKE_ARTIFACT_28 =','<div onclick="function ("></div>','<style>.FAKE_28 {</style>'])assert.throws(()=>validateFeed(html.path,Buffer.from(bad)));
 assert.throws(()=>validateFeed(js.path,Buffer.from('function FAKE_28( {')));assert.throws(()=>validateFeed(css.path,Buffer.from('.FAKE_28 { color:')));
 assert.doesNotThrow(()=>validateFeed(css.path,Buffer.from('.fake {color:blue} /*# sourceMappingURL=https://example.invalid/FAKE_NEVER_FETCH_28.map */')));
});
test('generic JSON exports keep real format freedom while enforcing safeObject and strict JSON',()=>{
 const {path}=fixture('tool-run');for(const value of [null,12,true,'FAKE_28',[],{},[{FAKE_VALUE_28:1}]]){const wire=Buffer.from(JSON.stringify(value));assert.strictEqual(validateFeed(path,wire),wire);}
 for(const raw of ['{"FAKE_28":','{"FAKE_28":1,"FAKE_28":2}','{"__proto__":{}}','{"password":"FAKE_NEVER_A_SECRET_28"}'])assert.throws(()=>validateFeed(path,Buffer.from(raw)));
 let deep={};for(let i=0;i<42;i++)deep={next:deep};assert.throws(()=>validateFeed(path,Buffer.from(JSON.stringify(deep))));
});
test('generic CSV and UTF8 exports reject bad structure and encoding without invented business columns',()=>{
 const csv=fixture('tool-run',1),text=fixture('tool-run',2);validateFeed(csv.path,Buffer.from('A,B\r\n"FAKE,multiline\nvalue",2\r\n'));for(const raw of ['A,A\n1,2\n','A,B\n1\n','A,B\n"unclosed,2'])assert.throws(()=>validateFeed(csv.path,Buffer.from(raw)));assert.throws(()=>validateFeed(text.path,Buffer.from([0xff,0xfe])));assert.equal(validateArtifactBytes(text.path,Buffer.alloc(0)).byteLength,0);
});
test('facts digest constraints detect changed valid payloads and callers cannot submit a facts object as an image',()=>{
 const f=fixture('tool-run',2),r=structuredClone(rule('tool-run'));delete r.schemaFile;r.schema={type:'object',required:['sha256'],properties:{sha256:{const:hash(f.bytes)}}};const registry=createArtifactRegistry({artifactContracts:[r]},fileURLToPath(new URL('../schemas/',import.meta.url)),safeObject);registry.validate(f.path,f.bytes);assert.throws(()=>registry.validate(f.path,Buffer.concat([f.bytes,Buffer.from('FAKE_TAMPER_28')])));
 const image=fixture('photo-file');assert.throws(()=>validateFeed(image.path,{kind:'image',syntaxValid:true,decoded:true,sha256:hash(image.bytes),byteLength:image.bytes.length,width:2,height:3}));
});
