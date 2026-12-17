const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
async function emailCardProof(page,width){
 return page.evaluate(width=>{
  if(!CCProfiles.owner())throw Error('Email card qualification requires the actual owner route.');
  const current=rqCard,source=Function.prototype.toString.call(current);
  if(current===rqCard18||!source.includes('email24-')||!source.includes('sourceReviewed'))throw Error('Current global rqCard is not the loaded app24 wrapper.');
  if(!window.__rq28NativePredictorAvailable)throw Error('Actual app18 predictor capture was unavailable.');
  const wrong={id:'fixture-wrong-billing',name:'Fixture wrong billing history'},selected={id:'fixture-reviewed-28',name:'Reviewed Billing 28'};
  const subject='R28 synthetic billing invoice 1000',oldSuggestions=CCCommand24.folderSuggestions;
  let helperCalls=0;const cases=[];
  CCOriginalPredictor24([],subject,'billing@fixture.invalid');
  if(window.__rq28PredictorCalls!==1)throw Error('Synthetic predictor positive control failed.');
  window.__rq28PredictorCalls=0;
  CCCommand24.folderSuggestions=function(options){
   if(options.subject===subject){helperCalls++;return oldSuggestions({...options,history:[wrong],
    predictor:{folder:wrong,why:'Synthetic conflicting predictor',alts:[wrong]},
    model:{mapping:{'sender:billing@fixture.invalid':{folderId:wrong.id,folderName:wrong.name}}},
    learn:[{sender:'billing@fixture.invalid',folderId:wrong.id,folderName:wrong.name}]});}
   return oldSuggestions(options);
  };
  try{
   for(const [label,folder] of [['undefined',undefined],['null',null],['empty-object',{}],['selected',selected]]){
    const row={gid:'fixture-rq28-'+label,imid:'fixture-rq28-'+label,subject,from:'billing@fixture.invalid',
     fromName:'Synthetic Billing',received:'2026-12-17T00:00:00Z',draftedBy:'pc-codex/gpt-5.6-luna',
     folder,folderWhy:'Synthetic source-reviewed decision',alts:[wrong],draft:'Synthetic draft. Do not send.',
     body:'Synthetic billing body; no real mailbox record.',status:'open',options:[]};
    const before=window.__rq28PredictorCalls;
    const html=current(row,'fixture-'+label,[]),doc=new DOMParser().parseFromString(html,'text/html');
    const file=doc.querySelector('[data-x="rqfile"]'),elsewhere=doc.querySelector('[data-x="rqelse"]');
    const suggested=/Suggested folder:/i.test(doc.body.textContent),alternates=doc.querySelectorAll('[data-x="rqpick"]').length;
    if(!doc.getElementById('email24-fixture-'+label))throw Error('app24 DOM marker missing.');
    if(!elsewhere||elsewhere.textContent.trim()!=='File elsewhere')throw Error('File elsewhere was lost.');
    if(label==='selected'){
     if(!file||!file.textContent.includes(selected.name)||row.folder?.id!==selected.id)throw Error('Reviewed folder was not retained.');
    }else if(file||suggested||alternates||row.folder?.id)throw Error('Blank PC folder was re-predicted.');
    if(window.__rq28PredictorCalls!==before)throw Error('PC card called the captured predictor.');
    cases.push({label,status:'PASS',fileButton:!!file,fileElsewhere:true,suggestedFolder:suggested,
      selectedFolderId:row.folder?.id||null,predictorCalls:window.__rq28PredictorCalls-before});
   }
  }finally{CCCommand24.folderSuggestions=oldSuggestions;}
  return {width,status:'PASS',actualGlobal:'rqCard',loadedWrapper:'app24.js',
   actualScriptLoaded:[...document.scripts].some(s=>new URL(s.src||location.href).pathname==='/app24.js'),
   syntheticBilling:true,conflictingHistoryPredictorModelAndLearn:true,helperCalls,cases,
   clicks:0,mailWrites:0};
 },width);
}

const replyPredictorPrelude=`(()=>{const prior=window.CCOriginalPredictor24;window.__rq28NativePredictorAvailable=typeof prior==='function';window.__rq28PredictorCalls=0;window.CCOriginalPredictor24=function(...args){if(String(args[1]||'').startsWith('R28 synthetic billing ')){window.__rq28PredictorCalls++;return {folder:{id:'fixture-wrong-billing',name:'Fixture wrong billing prediction'},why:'Synthetic conflicting predictor',alts:[]};}return prior?.apply(this,args);};})();`;
function observeReplyAssets(page,appRoot){
 const files=['app2.js','app18.js','app24.js','lib/command24.js'],assets=new Map(),pending=[];
 const approval=JSON.parse(fs.readFileSync('C:/OmniAgent/runner/proofs/main-reply-wire-hashes28.json','utf8'));
 const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
 page.on('response',response=>{const file=files.find(f=>new URL(response.url()).pathname==='/'+f);if(!file)return;pending.push((async()=>{const source=fs.readFileSync(path.join(appRoot,file)),served=await response.body(),expected=approval.assets.find(x=>x.file===file);if(!expected||hash(source)!==expected.workingTreeSHA256)throw Error('Frozen QA source hash changed: '+file);const originalPresentAtEnd=served.subarray(Math.max(0,served.length-source.length)).equals(source);if(!originalPresentAtEnd)throw Error('Boot did not contain the exact frozen source: '+file);assets.set(file,{file,sourceSHA256:hash(source),approvedWorkingTreeSHA256:expected.workingTreeSHA256,servedSHA256:hash(served),originalPresentAtEnd,servedBytesExactlySource:served.equals(source),testOnlyPredictorPrelude:file==='app24.js'&&!served.equals(source)});})());});
 return {reset(){assets.clear();pending.length=0;},async snapshot(width,identity){await Promise.all(pending);if(assets.size!==4)throw Error('All four frozen Reply scripts did not boot');return {width,identity,status:'PASS',kind:'Actual four frozen source files loaded by booted local app; synthetic predictor prelude explicitly identified',assets:[...assets.values()]};}};
}
module.exports={emailCardProof,replyPredictorPrelude,observeReplyAssets};
