// Private stdin -> private stdout. Actual Chromium DOM, no auth/network/actions.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const {createRequire}=require('node:module');
const requireLocal=createRequire('C:/AI/codex-1/package.json');
const {chromium}=requireLocal('playwright');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
function between(s,start,end){const a=s.indexOf(start),b=s.indexOf(end,a+start.length);if(a<0||b<0)throw Error('Actual UI boundary changed: '+start);return s.slice(a,b);}
function scripts(root,revision){const files={};for(const name of ['app2.js','app18.js','app24.js','lib/command24.js'])files[name]=revision?cp.execFileSync('git',['show',revision+':'+name],{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024}):fs.readFileSync(path.join(root,name),'utf8');return {files,hashes:Object.fromEntries(Object.entries(files).map(([k,s])=>[k,sha(s)])),base:between(files['app2.js'],'function rqTpl(','V.command_email ='),r18:between(files['app18.js'],'const rqCard18=rqCard;','// A distinct waiting list;'),r24:between(files['app24.js'],' const baseCard=rqCard;',' const reply19=X.rqreply;'),core:files['lib/command24.js']};}
async function replay(browser,input,source,width,version){
 const context=await browser.newContext({viewport:{width,height:844},hasTouch:width===390,isMobile:width===390});
 const page=await context.newPage();await page.route('**/*',r=>r.abort());
 try{return await page.evaluate(({input,source,width,version})=>{
  const hostile={id:'synthetic-wrong-history',name:'Wrong prior project',path:'Inbox/GCs/Wrong prior project'};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let predictorCalls=0;const ctx={RQ:{opt:{},ans:{},edit:{},fe:{},cards:{},groups:{}},normSubj:s=>String(s||''),
   esc,dts:()=>'',dfmt:()=>'',sinkBtn:()=>'',owner:()=>true,mem:{},CCFeeds22:{stamp:()=>null},
   button:(label,action,attrs='')=>`<button data-x="${action}" ${attrs}>${label}</button>`,sanitize:s=>String(s||''),
   signature24:input.signature,folderHistory:{},senderLearn:[],filingMap18:{mapping:{}},FOLDERS_NOW:()=>[hostile],
   originalPredictor:()=>{predictorCalls++;return {folder:hostile,why:'Synthetic hostile predictor',alts:[hostile]};},
   fpPredict:()=>{predictorCalls++;return {folder:hostile,why:'Synthetic hostile fallback',alts:[hostile]};}};
  // Use the unchanged source functions, including the real DOMParser card edits.
  const api=Function('ctx',`with(ctx){${source.core}\n${source.base}\n${source.r18}\nconst r18Card=rqCard;const core=window.CCCommand24;${source.r24}\nreturn {base:rqCard18,r18:r18Card,r24:rqCard,fill:rqFill,core};}`)(ctx);
  const errors=[],proof=[];let states=0,coreCases=0;
  for(const row of input.cards){
   const original={...row,imid:row.packetId,draftedBy:'pc-codex/gpt-6-luna',status:'open',from:'private@example.test',body:'Full source retained privately'};
   ctx.folderHistory[row.conversationId||row.subject]=[hostile];ctx.senderLearn=[{sender:original.from,folderId:hostile.id,folderName:hostile.name}];
   ctx.filingMap18.mapping['sender:'+original.from]={folderId:hostile.id,folderName:hostile.name};
   const choices=api.core.folderSuggestions({folders:[hostile],subject:row.subject||'',sender:original.from,history:[hostile],draft:row.folder,draftedBy:original.draftedBy,model:ctx.filingMap18,predictor:{folder:hostile,alts:[hostile]},learn:ctx.senderLearn});coreCases++;
   if(choices.length!==(row.folder?1:0)||row.folder&&choices[0]?.id!==row.folder.id)errors.push({packetId:row.packetId,path:'core',reason:'core_repredicted_authoritative_folder'});
   for(const cardPath of ['base','r18','r24'])for(const mode of ['unanswered','filled','idk']){
    const card=structuredClone(original),beforeCalls=predictorCalls;ctx.RQ.ans[card.imid]=Object.fromEntries(card.questions.map(q=>[q.id,mode==='filled'?{v:'Confirmed facts supplied by Tom'}:mode==='idk'?{idk:true}:{}]));
    const html=api[cardPath](card,'fixture',[]),doc=new DOMParser().parseFromString(html,'text/html'),text=doc.querySelector('textarea')?.value||'',buttons=[...doc.querySelectorAll('[data-x="rqfile"],[data-x="rqpick"]')];
    const expected=row.folder?.id||null,actual=card.folder?.id||null;states++;
    if(actual!==expected||buttons.length!==(expected?1:0))errors.push({packetId:row.packetId,path:cardPath,mode,reason:'render_changed_authoritative_folder',expected,actual,buttons:buttons.length});
    if(!doc.querySelector('[data-x="rqelse"]'))errors.push({packetId:row.packetId,path:cardPath,mode,reason:'manual_folder_action_missing'});
    if(version==='patched-v62'&&predictorCalls!==beforeCalls)errors.push({packetId:row.packetId,path:cardPath,mode,reason:'PC_row_called_heuristic_predictor'});
    const greetings=text.match(/\b(?:Hi|Hey|Hello)\s+[^,\n!?]{1,36}[,!]/gi)||[];
    if(greetings.length>1)errors.push({packetId:row.packetId,path:cardPath,mode,reason:'duplicate_greeting'});
    if(row.questions.length&&mode==='filled'&&(!text.includes('Confirmed facts supplied by Tom')||/let me check|need to confirm|I need to check/i.test(text)))errors.push({packetId:row.packetId,path:cardPath,mode,reason:'filled_reply_kept_unknown_fallback'});
    if(row.questions.length&&mode!=='filled'&&text!==row.draft)errors.push({packetId:row.packetId,path:cardPath,mode,reason:'fallback_reply_changed'});
    if(cardPath==='r24'&&row.draft){const signature=doc.querySelector('.signature24');if(!signature||signature.innerHTML!==new DOMParser().parseFromString('<div>'+input.signature+'</div>','text/html').body.firstElementChild.innerHTML)errors.push({packetId:row.packetId,path:cardPath,mode,reason:'signature_source_changed'});}
    proof.push({packetId:row.packetId,path:cardPath,mode,expectedFolder:expected,actualFolder:actual,fileButtons:buttons.length,greetings:greetings.length,text});
   }
  }
  return {version,width,hasTouch:width===390,records:input.cards.length,states,coreCases,errors,proof,predictorCalls};
 },{input,source,width,version});}finally{await context.close();}
}
async function main(){let raw='';for await(const chunk of process.stdin)raw+=chunk;const input=JSON.parse(raw),root=path.resolve(__dirname,'../..');
 const current=scripts(root),baseline=scripts(root,'69dd11781dfb94ad55961979ac4e8245a8823da0');
 const browser=await chromium.launch({headless:true});try{const results=[];
 for(const width of [390,1440])results.push(await replay(browser,input,current,width,'patched-v62'));
 results.push(await replay(browser,input,baseline,390,'production-v61-immutable-baseline'));
 const after=scripts(root);if(JSON.stringify(after.hashes)!==JSON.stringify(current.hashes))throw Error('UI source changed during replay; rerun on stable files');
 process.stdout.write(JSON.stringify({kind:'Actual Chromium DOM render/Fill/IDK; hostile synthetic heuristic inputs; no auth, network, writes or real iOS acceptance',sourceHashes:current.hashes,v61BaselineCommit:'69dd11781dfb94ad55961979ac4e8245a8823da0',v61SourceHashes:baseline.hashes,results}));
 }finally{await browser.close();}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
