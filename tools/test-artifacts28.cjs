// Synthetic wire fixtures are format tests, never actual-source evidence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function invalidWire(kind){
 if(kind==='image')return Buffer.from('<html><body>FAKE_NOT_AN_IMAGE_28</body></html>');
 if(kind==='html')return Buffer.from('<main><script>const FAKE_28 = ');
 if(kind==='javascript')return Buffer.from('function FAKE_28( {');
 if(kind==='css')return Buffer.from('.FAKE_28 { color:');
 if(kind==='json-export')return Buffer.from('{"FAKE_28":');
 if(kind==='csv-export')return Buffer.from('FAKE_A_28,FAKE_B_28\nonly_one_field\n');
 return Buffer.from([255,254,0,128]);
}
async function qualifyArtifacts(manifest,core,root=path.resolve(__dirname,'..')){
 const rows=[];
 for(const rule of manifest.artifactContracts||[]){
  const row={id:rule.id,status:'PASS',fixtures:0,negativeCases:0,proofKind:'explicitly FAKE raw wire fixtures through actual Hub validator; not live evidence'};
  try{
   assert.equal(rule.schemaInput,'derived-artifact-facts-v1');assert(rule.wireFixtures?.length,'Missing explicit wire fixtures');
   for(const fixture of rule.wireFixtures){
    assert(fixture.fixtureKind?.includes('FAKE'));const f=path.resolve(root,'hub/fixtures',fixture.fixtureFile);assert(f.startsWith(path.resolve(root,'hub/fixtures')+path.sep));const raw=fs.readFileSync(f),before=hash(raw),target=fixture.samplePath;
    const facts=core.validateArtifactBytes(target,raw);assert.equal(facts.sha256,before);assert.equal(facts.byteLength,raw.length);assert.equal(facts.syntaxValid,true);assert.equal(core.contractStatus(target).id,rule.id);
    assert.strictEqual(core.validateFeed(target,raw),raw);assert.equal(hash(raw),before);row.fixtures++;
    assert.throws(()=>core.validateFeed(target,invalidWire(facts.kind)));row.negativeCases++;
    if(facts.kind==='image'){
     assert(facts.width>0&&facts.height>0&&facts.decoded===true);assert.throws(()=>core.validateFeed(target,raw.subarray(0,-1)));row.negativeCases++;
     assert.throws(()=>core.validateFeed(target,{...facts}));row.negativeCases++;
    }
    if(facts.kind==='json-export'){assert.throws(()=>core.validateFeed(target,Buffer.from('{"password":"FAKE_NEVER_A_SECRET_28"}')));assert.throws(()=>core.validateFeed(target,Buffer.from('{"FAKE_28":1,"FAKE_28":2}')));row.negativeCases+=2;}
    if(facts.kind==='csv-export'){assert.throws(()=>core.validateFeed(target,Buffer.from('FAKE_28,FAKE_28\n1,2\n')));row.negativeCases++;}
   }
  }catch(error){row.status='FAIL';row.reason=error.code||error.artifactCode||'artifact_contract_assertion';}
  rows.push(row);
 }
 return {summary:{contracts:rows.length,pass:rows.filter(r=>r.status==='PASS').length,failed:rows.filter(r=>r.status!=='PASS').length,wireFixtures:rows.reduce((n,r)=>n+r.fixtures,0),negativeCasesRefused:rows.reduce((n,r)=>n+r.negativeCases,0),syntheticIsNotLiveEvidence:true},rows};
}
module.exports={qualifyArtifacts,invalidWire};
if(require.main===module)(async()=>{const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'hub/schemas/manifest.v1.json'),'utf8')),core=await import(require('node:url').pathToFileURL(path.join(root,'hub/src/contracts.js')).href),report=await qualifyArtifacts(manifest,core,root);const out=process.env.CC_EVIDENCE28;if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'artifacts28.json'),JSON.stringify(report,null,2));}console.log(JSON.stringify(report.summary));if(report.summary.failed||!report.summary.contracts)process.exitCode=1;})().catch(()=>{console.error('Artifact qualification failed');process.exitCode=1;});
