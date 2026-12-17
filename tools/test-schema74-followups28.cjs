const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const manifest=JSON.parse(fs.readFileSync(path.resolve('hub/schemas/manifest.v1.json'),'utf8'));
 const f=manifest.feeds.find(f=>f.id==='catalog-boards-proposal-followups');
 const {validateFeed}=await import(pathToFileURL(path.resolve('hub/src/contracts.js')).href);
 const value=(draft,relationship)=>({docs:{FAKE_FOLLOWUP_28:{status:'lost',amount:null,draft,relationship}}});
 const valid=[value({state:'pending'},{state:'pending'}),value({state:'skipped'},{state:'done'}),value({state:'open',body:'FAKE_BODY_28'},{id:'FAKE_DRAFT_28',body:'FAKE_BODY_28'}),{...value({state:'pending'},{state:'done'}),futureAdditiveField:'FAKE_ADDITIVE_28'}];
 for(const v of valid)assert.equal(validateFeed(f.path,v),v);
 const invalid=[value({state:12},{state:'pending'}),value({state:'pending',body:[]},{state:'done'}),value({state:'pending'},{state:true}),value({state:'pending'},{id:12,body:'FAKE_BODY_28'}),value({},{state:'pending'}),{docs:{FAKE_FOLLOWUP_28:{status:12,amount:null}}},{docs:{FAKE_FOLLOWUP_28:{status:'open',amount:[]}}}];
 for(const v of invalid)assert.throws(()=>validateFeed(f.path,v));
 console.log(JSON.stringify({actualWriterStateShapesAccepted:valid.length,wrongTypedBusinessShapesRefused:invalid.length,sourceBusinessValuesUsed:false}));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
