// Opt-in integration proof: candidate UI -> real synced SharePoint queue -> live flow -> Graph GET.
// All other writes use TEMP fixtures. Requires Tom's existing self-email; never creates/sends a message.
process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-19';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
const outputs=path.join(require('node:os').homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs');
function read(op){const p=spawnSync('python',['-X','utf8',path.join(__dirname,'live-reply-read19.py'),op],{encoding:'utf8'});if(p.status)throw Error('Live Graph read failed: '+op);return JSON.parse(p.stdout);}
async function main(){
 const message=read('find').message;assert(message,'No received self-email with subject CC draft test exists; no queue action was written.');const signature=read('signature').html,sent=read('sent');
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();let request;
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});await page.exposeFunction('__localIO',r=>h.io('live-reply19',r));await page.addInitScript(h.bootstrap);
  await page.exposeFunction('__readDrafts19',()=>read('drafts'));
  await page.exposeFunction('__queueDraft19',async a=>{assert(/^assistant\/mail-actions\/reply-\d+-[a-f0-9-]+\.json$/.test(a.path));const value=JSON.parse(a.content);assert.equal(value.action,'reply-draft');assert.equal(value.messageId,message.id);assert.equal(value.mailbox,'tcm@omnimechusa.com');assert(value.bodyHtml.includes('Round 19 draft proof.'));const target=path.join(outputs,a.path);await fs.writeFile(target,a.content,{flag:'wx'});request=value;});
  await page.route('**/*',r=>r.request().url().startsWith(origin)||/^(data:|blob:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);
  await page.evaluate(async({message,signature})=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=scopedToken=writeToken=async()=> 'local-test';L.inboxFull=async()=>({value:[message]});L.inbox=async()=>({value:[message]});L.drafts=()=>__readDrafts19();tomSignature.load=async()=>signature;const original=rpcOp;rpcOp=(op,a)=>op==='write'&&a.path.startsWith('assistant/mail-actions/')?__queueDraft19(a):original(op,a);cur.tab='command';cur.sub.command='email';await render();}, {message,signature});
  await page.locator('[data-rqt]').first().fill('Round 19 draft proof. Nothing is sent.');await page.locator('[data-x="rqreply"][data-kind="reply"]').first().click();assert(request,'The actual app button did not queue a request');
  let draft;
  for(let i=0;i<60;i++){draft=read('drafts').value.find(m=>m.isDraft&&m.body?.content?.includes('Round 19 draft proof.'));if(draft)break;await page.waitForTimeout(5000);}
  assert(draft,'No matching draft after the polling window; inspect Mail actions run history.');assert(/Tom Mitchell/i.test(draft.body.content),'Draft must contain Tom signature');assert.deepEqual(read('sent'),sent,'Sent Items changed during the test');
  await page.evaluate(async()=>{delete mem.drafts;await render();const fold=view.querySelector('[data-list18="drafts18"]');if(fold)fold.open=true;});assert((await page.locator('[data-list18="drafts18"]').textContent()).includes('Round 19 draft proof.'));await page.locator('[data-list18="drafts18"]').screenshot({path:path.join(h.report,'reply-draft-live19.png')});
  const proof={at:new Date().toISOString(),requestId:request.requestId,subject:message.subject,draftCreated:true,signature:true,sentItemsUnchanged:true,appDraftsVisible:true,transport:'candidate UI; real synced SharePoint queue; live Mail actions; delegated Graph GET; all other writes in TEMP'};await fs.writeFile(path.join(h.report,'reply-proof19.json'),JSON.stringify(proof,null,2));console.log(JSON.stringify(proof));
 }finally{await browser.close();h.server.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;h.server.close();});
