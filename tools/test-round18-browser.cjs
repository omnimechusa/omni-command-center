process.env.CC_PARITY_OUTPUT=process.env.CC_PARITY_OUTPUT||'cc-fixes-1204/shots-18';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
async function main(){
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[];
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.exposeFunction('__localIO',r=>h.io('r18-browser-'+width,r));await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);
  await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);
  await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=token;writeToken=token;});
  const today=await page.evaluate(async()=>{cur.tab='command';cur.sub.command='today';await render();return {lists:[...view.querySelectorAll('.today18>[data-list18]')].map(x=>x.open),nav:[...document.querySelectorAll('#tabs [data-tab]')].map(x=>x.dataset.tab),overflow:document.documentElement.scrollWidth>innerWidth};});
  assert.deepEqual(today.nav,['command','construction','service','permits','sales','finance','marketing','tools','hr','bonus']);assert(today.lists.length===6&&today.lists.every(Boolean));assert(!today.overflow);
  await page.evaluate(async()=>{cur.sub.command='todo';await render();});
  assert.equal(await page.locator('[data-list18="my-todo18"]').evaluate(d=>d.open),false);
  await page.locator('[data-x="drawer18"]').click();
  const drawer=await page.locator('[data-drawer18]').evaluate(host=>{const m=host.querySelector('.drawer-main18').getBoundingClientRect(),p=host.querySelector('aside').getBoundingClientRect();return {open:host.classList.contains('drawer-open18'),reflows:innerWidth>760?p.left>=m.right-1:p.top>=m.bottom-1,overflow:document.documentElement.scrollWidth>innerWidth};});
  assert(drawer.open&&drawer.reflows&&!drawer.overflow);
  await page.evaluate(()=>render());assert.equal(await page.locator('[data-drawer18]').evaluate(h=>h.classList.contains('drawer-open18')),true);
  await page.screenshot({path:path.join(h.report,'drawer-'+width+'-verified.png'),fullPage:true});
  await page.evaluate(async()=>{cur.tab='service';cur.sub.service='jobs';await render();});
  const split=await page.locator('.split18').evaluate(host=>{const [a,b]=[...host.children].map(x=>x.getBoundingClientRect());return {reflows:innerWidth>760?b.left>=a.right-1:b.top>=a.bottom-1,overflow:document.documentElement.scrollWidth>innerWidth};});
  assert(split.reflows&&!split.overflow);await page.screenshot({path:path.join(h.report,'split-'+width+'-verified.png'),fullPage:true});
  const card=await page.evaluate(()=>{view.insertAdjacentHTML('beforeend','<article class="card" id="finished-fixture18"><span class="pill">Done</span><div class="t">Finished card title</div><div class="p">All original body data</div></article>');present18();const d=document.getElementById('finished-fixture18');return {whole:d.tagName==='DETAILS'&&!d.open,summary:d.querySelector('summary')?.textContent,body:d.querySelector('.done-body18')?.textContent};});assert(card.whole&&card.summary==='Finished card title'&&card.body.includes('All original body data'));
  const sent=await page.evaluate(async()=>{const bids=CCMaint.docs(await L.bids()),b=bids.find(b=>b.id==='lucas-12-4-bellay-residence-bellevue-uniplex');return {signal:b?._sent?.via,pending:b&&bPend(b)};});assert.equal(sent.pending,false);assert.equal(sent.signal,'Estimator sent record');
  const attendance=await page.evaluate(()=>[following18({isOrganizer:true,responseStatus:{response:'none'}}),following18({responseStatus:{response:'none'},attendees:[{type:'required',emailAddress:{address:account.username}}]}),following18({responseStatus:{response:'none'}}),following18({responseStatus:{response:'accepted'},attendees:[{type:'optional',emailAddress:{address:account.username}}]})]);assert.deepEqual(attendance,[false,false,true,true]);
  const dates=await page.evaluate(()=>({expiry:inspectionDate18({status:'required'},{expiresDate:'2028-02-09'}),required:inspectionDate18({requiredBy:'2026-12-11'},{expiresDate:'2028-02-09'})}));assert.equal(dates.expiry.source,'permit expiry');assert.equal(dates.required.date,'2026-12-11');
  const moved=await page.evaluate(async()=>{
   const saved={g,mainList,waiting18,tasks:L.tasks,render},source={id:'source-wait18',title:'Jack to confirm with Liz',dueDateTime:{dateTime:'2026-12-11'},body:{contentType:'text',content:'Keep these details'}},target={},children={checklistItems:[{displayName:'Confirm quote',isChecked:false}],linkedResources:[{displayName:'Quote',webUrl:'https://example.invalid/quote',applicationName:'Outlook'}]},calls=[];
   try{mainList=async()=>({id:'main'});waiting18=async()=>({id:'waiting'});L.tasks=async id=>({value:id==='main'?[source]:Object.keys(target).length?[target]:[]});render=async()=>{};
    g=async(path,opt={})=>{calls.push({path,method:opt.method||'GET'});const collection=['checklistItems','linkedResources'].find(c=>path.endsWith('/'+c));if(collection){if(path.includes('/main/'))return {value:children[collection]};target[collection]||=[];if(opt.method==='POST'){target[collection].push(opt.body);return opt.body;}return {value:target[collection]};}if(opt.method==='POST'){Object.assign(target,{id:'copy18'},opt.body);return target;}if(opt.method==='PATCH'){Object.assign(source,opt.body);return source;}return target;};
    await X.moveWaiting18({id:source.id});await X.moveWaiting18({id:source.id});return {source,target,calls};
   }finally{g=saved.g;mainList=saved.mainList;waiting18=saved.waiting18;L.tasks=saved.tasks;render=saved.render;}
  });
  assert.equal(moved.source.status,'completed');assert.equal(moved.target.title,moved.source.title);assert(moved.target.body.content.includes('Keep these details'));assert.equal(moved.target.checklistItems.length,1);assert.equal(moved.target.linkedResources.length,1);assert(!moved.calls.some(x=>x.method==='DELETE'));assert.equal(moved.calls.filter(x=>x.method==='POST'&&x.path.endsWith('/tasks')).length,1);
  await page.evaluate(async()=>{cur.tab='command';cur.sub.command='email';await render();});
  const draft=await page.evaluate(async()=>{
   const old=gw,oldRpc=rpcOp,calls=[],queued=[];gw=async(p,o,s,w)=>{if(p.includes('/createReply')){calls.push({path:p,method:o?.method||'POST'});return {id:'r18-draft'};}if(p==='/me/messages/r18-draft'){calls.push({path:p,method:o.method,body:o.body});return {id:'r18-draft'};}return old(p,o,s,w);};
   rpcOp=async(op,a)=>{if(op==='write'&&a.path.startsWith('assistant/mail-actions/'))queued.push(JSON.parse(a.content));return oldRpc(op,a);};
   try{const key=Object.keys(RQ.cards)[0],card=RQ.cards[key],input=document.querySelector('[data-rqt="'+CSS.escape(key)+'"]');input.value='Round 18 reply draft test.';await X.rqreply({c:key,kind:'reply'});return {calls,queued,kind:card.subject};}finally{gw=old;rpcOp=oldRpc;}
  });
  if(draft.queued.length){assert.equal(draft.queued.length,1);assert.equal(draft.queued[0].action,'reply-draft');assert(draft.queued[0].bodyHtml.includes('Round 18 reply draft test.'));assert.equal(draft.calls.length,0);}else{assert(draft.calls.some(x=>x.path.includes('/createReply')));assert(draft.calls.some(x=>String(x.body?.body?.content||'').includes('Round 18 reply draft test.')));}assert(!draft.calls.some(x=>/\/send(?:$|\/)/i.test(x.path)));
  const guard=await page.evaluate(async()=>{
   CCProfiles.set({...CCProfiles.roles.service,role:'service',email:'jack@omnimechusa.com',dataScope:{departments:['Service','Maintenance']}},'jack@omnimechusa.com');account={username:'jack@omnimechusa.com'};
   const refused=[];for(const p of ['boards/finance/pl_class.json','assistant/todo-snapshot.json','boards/cc/chats.json','boards/spend/flags.json','boards/people/tcm@omnimechusa.com.json'])try{await spJSON(ROOT+'/'+p);refused.push(false);}catch(_){refused.push(true);}
   const own=board('cc/chats.json'),tabs=Object.keys(TABS).filter(t=>CCProfiles.allowedTab(t));CCProfiles.set(null,'unknown@omnimechusa.com');await render();return {refused,own,tabs,unset:view.textContent};
  });
  assert(guard.refused.every(Boolean));assert(guard.own.endsWith('/people/jack@omnimechusa.com/chats.json'));assert(!guard.tabs.includes('finance'));assert(guard.unset.includes('Not set up yet'));
  assert.deepEqual(errors,[]);results.push({width,drawer,split,finishedWholeCard:true,sentSignal:sent.signal,draftOnly:true,profileGuard:true,defaultCollapse:true,todayOpen:true});await page.close();
 }}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'browser-18.json'),JSON.stringify(results,null,2));}
 console.log(JSON.stringify(results));
}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
