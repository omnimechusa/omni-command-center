// Collection-specific namespace checks use synthetic values, never live private data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
async function main(){
 const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'hub/schemas/manifest.v1.json'),'utf8'));
 const core=await import(pathToFileURL(path.join(root,'hub/src/contracts.js')).href);
 const rows=[];
 for(const rule of manifest.patterns){
  const sample=rule.pathPattern.replace('{date}','2099-01-01').replace('{project}','FAKE_PROJECT_28').replace('{profileRoot}','people/schema74-fake@omnimechusa.com');
  const matches=manifest.patterns.filter(p=>new RegExp(p.pattern).test(sample));
  assert.equal(matches.length,1,'Namespace ambiguity: '+rule.id);assert.equal(matches[0].id,rule.id);
  assert.equal(core.contractStatus(sample).id,rule.id);
  assert.equal(core.validateFeed(sample,rule.fixture),rule.fixture,'Valid fixture must retain identity');
  let rejected=0;
  for(const bad of [null,{__invalid28:true},42]){assert.throws(()=>core.validateFeed(sample,bad));rejected++;}
  assert(!new RegExp(rule.pattern).test(sample+'/unexpected.json'),'Namespace suffix is unbounded');
  rows.push({id:rule.id,status:'PASS',rejected,proofKind:'synthetic namespace matching and actual Hub writer validation; not private live-source evidence'});
 }
 const out=process.env.CC_EVIDENCE28;if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'namespace-contracts28.json'),JSON.stringify({patterns:rows.length,pass:rows.length,rows},null,2));}
 console.log(JSON.stringify({namespaceContracts:rows.length,pass:rows.length,malformedRefused:rows.reduce((n,r)=>n+r.rejected,0),liveSourceClaim:false}));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
