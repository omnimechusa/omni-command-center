/* R59-B1/B2/B3: actual owning functions, fake records, fake auth and fake sends only.
   All browser requests are intercepted or aborted. Host runs this contract. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
/* The one-time v185 file fingerprints were the worker's scope proof; they were dropped when the host merged this round. */
const between=(s,a,b)=>{assert(s.includes(a)&&s.includes(b),a);return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));};
const reviews=between(read('app4.js'),'function revHtml(','V.marketing_act =');
const queue=between(read('app.js'),'async function queueWrite(','V.command_queue =');
const reviewDecorator=between(read('cc-ui/email.js'),'  function reviewCard(','  function collectionCard(');
const signedOut=between(read('app.js'),'function signInScreen(','async function boot(');
const hashListener=read('app.js').split('\n').find(line=>line.startsWith("window.addEventListener('hashchange'")&&line.includes('captureReviewLink59'));
const fixtures={
 r1:{customer:'Fake customer one',name:'Fake rooftop service',number:'F101',description:'Replaced a test filter',completed:'2026-12-24',email:'first@example.invalid',subject:'A fake review request',body:'Hi Pat,\n\nYour fake service is complete.\n\n{{REVIEW_LINK}}',status:'proposed'},
 r2:{customer:'Fake customer two',name:'Fake pump service',number:'F102',description:'Checked a test pump',completed:'2026-12-25',email:'second@example.invalid',subject:'Another fake review request',body:'Hi Lee,\n\nThank you for the fake visit.\n\n{{REVIEW_LINK}}',status:'proposed'},
 sent:{customer:'Fake sent customer',status:'sent'},skipped:{customer:'Fake skipped customer',status:'cancelled'}
};
function sourceContracts(){
 const pkg=read('package.json'),suffix=' && node tools/locked/round59.cjs';
 assert.equal(pkg.split(suffix).length,2,'register once');
 const rules=read('RULES.md');
 for(const id of ['R59-B1','R59-B2','R59-B3'])assert.equal(rules.split('\n').filter(l=>l.startsWith('- '+id+' |')).length,1,id);
 assert(!/X\.mrevsend=/.test(read('app18.js')),'retired draft override');
 assert(!/if\(button\.dataset\.x==='mrevsend'\)button\.textContent=/.test(read('app18.js')),'retired draft label');
 assert(read('app.js').includes('captureReviewLink59();')&&read('app.js').includes('useReviewLink59();'),'boot and render retain the link');
 assert(read('app17.js').includes("return queueAdd({kind:'buildops',title:item.title,text:item.text,project:item.project})"),'native adapter uses queueAdd');
 assert(read('lib/auth23.js').includes('foregroundSend=false'),'send scopes require the explicit foreground transport');
 // Content grouping and version owners are not in this round's edit list.
}
async function authCases(){
 const auth=require('../../lib/auth23.js'),requested=[],pca={acquireTokenSilent:async item=>{requested.push(item.scopes);return {accessToken:'fake-token'};}},account={username:'owner@example.invalid'},storage={getItem:()=>null,setItem:()=>{}};
 await assert.rejects(auth.acquire(pca,account,['Mail.Send'],storage,''),error=>error.unsupportedScope27);
 await assert.rejects(auth.acquire(pca,account,['Mail.ReadWrite','Mail.Send'],storage,''),error=>error.unsupportedScope27);
 for(const pair of [['Mail.ReadWrite','Mail.Send'],['Mail.ReadWrite.Shared','Mail.Send.Shared']])assert.equal(await auth.acquire(pca,account,pair,storage,'',true),'fake-token');
 assert.deepEqual(requested,[['Mail.ReadWrite','Mail.Send'],['Mail.ReadWrite.Shared','Mail.Send.Shared']]);
}
async function setup(page,width){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.href==='https://board.example/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body class="cc-design" data-frame39="marketing"><main id="view"></main><div id="sheet" hidden></div><div id="native-tool"></div><div id="toolstat"></div></body>'});
  if(url.origin==='https://board.example'&&/^\/fonts\/lexend-(500|600)\.woff2$/.test(url.pathname))return route.fulfill({contentType:'font/woff2',body:fs.readFileSync(path.join(root,url.pathname.slice(1)))});
  if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'});
  return route.abort();
 });
 await page.goto('https://board.example/');
 await page.evaluate(({fixtures,width})=>{
  document.body.classList.toggle('cc-phone',width===390);
  window.esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));window.view=document.getElementById('view');
  window.rows=structuredClone(fixtures);window.account={username:'owner@example.invalid'};window.owner=true;window.boardOwner=true;window.epoch=1;
  window.CCProfiles={get profile(){return owner?{}:null;},get epoch(){return epoch;},get email(){return account?.username;},owner:()=>owner,stable:e=>{if(e!==epoch)throw Error('Account changed.');},allowedTab:()=>true,assertRead:()=>{}};
  window.CCOwner22={boardIdentity:()=>boardOwner?'owner@example.invalid':'team@example.invalid',backup:()=>false,graphPath:p=>p};
  window.CCSignature={mailbox:'owner@example.invalid',cleanBody:s=>String(s||''),preview:s=>s,current:()=>'<p>Fake signature</p>'};
  window.tomSignature={load:async()=>'<p>Fake signature</p>',current:()=>'<p>Fake signature</p>'};window.isTomMailbox=()=>!!account&&owner&&boardOwner;
  window.MK={typed:{}};window.X={};window.V={};window.W={};window.BADGE={};window.mem={};window.DEMO=false;
  window.cur={tab:'command',sub:{command:'today',marketing:'reviews'}};window.sub=()=>cur.sub[cur.tab];window.todayYMD=()=>'2026-12-28';window.dayS=v=>v;
  window.docsOf=j=>Object.entries(j.docs||{}).map(([id,r])=>({...r,id}));window.dbLoad=async(_k,col)=>col==='reviews'?{docs:structuredClone(rows)}:{docs:{main:{reviewLink:'https://reviews.example.invalid/fake'}}};
  window.failSave=false;window.dbUpdate=async(_k,_c,id,patch)=>{if(failSave)throw Error('Fake board save failed');Object.assign(rows[id],patch);};
  window.loadSunk=async()=>{};window.isSunk=()=>false;window.sinkBtn=()=>'';window.lanes=items=>items.map(i=>i.h).join('');window.toast=m=>{window.lastToast=m;};
  window.mailBodyStyle='font-family:Aptos';window.htmlBody=s=>'<p>'+esc(s)+'</p>';window.MAIL_SCOPES=['Mail.ReadWrite'];
  window.created=[];window.sent=[];window.sendMode='confirm';window.pca={};window.authRedirectUri=()=>'';window.CCAuth23={acquire:async()=> 'fake-token'};
  window.gw=async(p,opt)=>{if(p!=='/me/messages')throw Error('Unexpected fake operation '+p);created.push(opt.body);return {id:'fake-draft-'+created.length};};
  window.GRAPH='https://graph.example.invalid';window.fetch=async(url,opt)=>{
   const p=url.slice(GRAPH.length);if(!CCUserSend26.authorize(p,opt))throw Error('Missing one-use permit');sent.push(p);
   if(sendMode==='hold')await new Promise(resolve=>{window.confirmSend=resolve;});
   if(sendMode==='fail')return {ok:false,status:503};return {ok:true,status:202};
  };
  window.requestFailure23=(_method,_path,status,message)=>Object.assign(Error(message+' ('+status+')'),{status});
  window.subsOf=()=>[];window.sheet=()=>{};window.RQ={cards:{}};window.$=q=>document.querySelector(q);window.CCSignIn=()=>{};window.signInError=e=>e;window.captureLeadLink=()=>{};window.useLeadLink=()=>false;
  window.revSigHtml=()=>tomSignature.current();window.markup=s=>new DOMParser().parseFromString(s,'text/html');window.escape=esc;
  // Use the real shared EmailCard replacement shape without any mailbox.
  window.field=(label,node)=>'<label>'+esc(label)+node.outerHTML+'</label>';
  window.replace=(node,data)=>{const card=document.createElement('article');card.className='card cc-email-card';for(const a of node.attributes)if(a.name.startsWith('data-'))card.setAttribute(a.name,a.value);card.innerHTML='<h3>'+esc(data.title)+'</h3>'+data.context+'<div class="cc-email-fields">'+data.fields+'</div><div class="acts">'+data.actions+'</div>';node.replaceWith(card);};
  document.addEventListener('click',event=>{const b=event.target.closest('[data-x]');if(!b)return;event.preventDefault();Promise.resolve(X[b.dataset.x]?.(b.dataset,b)).catch(e=>{window.lastToast=e.message;});});
 },{fixtures,width});
 for(const [,file] of read('index.html').matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"?]+)\?/g))await page.addStyleTag({content:read(file)});
 await page.addScriptTag({content:read('cc-ui/core.js')});await page.addScriptTag({content:reviews});await page.addScriptTag({content:reviewDecorator});
 await page.addScriptTag({content:read('lib/user-send26.js')});await page.addScriptTag({content:signedOut});
 await page.evaluate(()=>{
  window.render=async()=>{useReviewLink59();if(!account)return signInScreen();view.innerHTML=await V.marketing_reviews();for(const card of [...view.querySelectorAll('[data-review59]')])reviewCard(card);CCUI.toneButtons(view);};
 });
 await page.addScriptTag({content:hashListener});
 return errors;
}
async function open(page,id,skip=false){
 await page.evaluate(async({id,skip})=>{history.replaceState(null,'','#review='+encodeURIComponent(id)+(skip?'&skip=1':''));captureReviewLink59();useReviewLink59();await render();},{id,skip});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no review sideways scroll');
}
async function reviewCases(page){
 await open(page,'r2');assert.equal(await page.locator('[data-review59]').count(),1);assert.match(await page.locator('#view').innerText(),/Fake customer two/);
 assert(!(await page.locator('#view').innerText()).includes('Fake customer one'));assert.deepEqual(await page.evaluate(()=>[created.length,sent.length]),[0,0]);
 assert.match(await page.evaluate(async()=>{try{await CCUserSend26.submitDraft('fake','arbitrary',()=>{});return '';}catch(e){return e.message;}}),/foreground approval click/,'the shared transport cannot be called without a trusted click');
 await page.locator('[data-x="mrevsend"]').evaluate(n=>n.click());assert.deepEqual(await page.evaluate(()=>[created.length,sent.length]),[0,0],'a scripted click cannot prepare or send mail');
 for(const word of ['Fake pump service','Checked a test pump','2 left'])assert((await page.locator('#view').innerText()).includes(word),word);
 assert.match(await page.locator('#view').innerText(),/2026-12-25|12\/25/);
 await page.locator('[data-x="mrevedit59"]').click();assert(await page.locator('textarea').evaluate(n=>n===document.activeElement));
 await page.locator('textarea').fill('Edited fake words');await page.evaluate(()=>{sendMode='hold';});
 const approve=page.locator('[data-x="mrevsend"]');await approve.dblclick({force:true});
 await page.waitForFunction(()=>sent.length===1&&typeof confirmSend==='function');
 assert.equal(await page.evaluate(()=>rows.r2.status),'proposed','no early sent status');
 await page.evaluate(()=>{confirmSend();});await page.waitForFunction(()=>rows.r2.status==='sent');
 await page.waitForFunction(()=>document.querySelector('[data-review59]')?.dataset.review59==='r1');
 assert.match(await page.locator('#view').innerText(),/1 left/);assert.equal(await page.evaluate(()=>sent.length),1);
 const payload=await page.evaluate(()=>created[0]);assert.match(payload.body.content,/Edited fake words/);assert.match(payload.body.content,/Fake signature/);assert.match(payload.body.content,/https:\/\/reviews.example.invalid\/fake/);
 await open(page,'r1',true);assert.equal(await page.locator('[data-review59] .acts button:visible').first().innerText(),'Skip this one');
 await page.locator('[data-x="mrevcancel"]').click();await page.waitForFunction(()=>rows.r1.status==='cancelled');assert.match(await page.locator('#view').innerText(),/0 left/);assert.equal(await page.evaluate(()=>sent.length),1);
 for(const [id,message] of [['sent','already sent'],['skipped','already skipped'],['missing','missing']]){await open(page,id);assert.match(await page.locator('#view').innerText(),new RegExp(message));assert.equal(await page.locator('[data-x="mrevall59"]').count(),1);assert.equal(await page.locator('[data-x="mrevsend"]').count(),0);}
 await page.evaluate(()=>{location.hash='#review=sent';});await page.waitForFunction(()=>document.querySelector('#view').textContent.includes('already sent'));
 await page.locator('[data-x="mrevall59"]').click();await page.waitForFunction(()=>!location.hash);assert.equal(await page.evaluate(()=>review59.id),null,'Show all clears the addressed review');
 await page.evaluate(()=>{rows.r1.status='proposed';sendMode='fail';});await open(page,'r1');await page.locator('[data-x="mrevsend"]').click();await page.waitForFunction(()=>document.querySelector('[data-review-status59]')?.textContent.includes('503'));
 assert.equal(await page.evaluate(()=>rows.r1.status),'proposed');assert.equal(await page.evaluate(()=>sent.length),2,'one failed fake submission only');
 await page.evaluate(()=>{account=null;epoch++;});await open(page,'r1');assert.match(await page.locator('#view').innerText(),/Sign in first/);assert.equal(await page.evaluate(()=>sent.length),2);
 await page.evaluate(()=>{account={username:'owner@example.invalid'};epoch++;review59.routed=null;});await page.evaluate(()=>render());assert.equal(await page.locator('[data-review59]').getAttribute('data-review59'),'r1','same review after sign-in');
 await page.evaluate(()=>{owner=false;boardOwner=false;cur.tab='command';cur.sub.command='today';history.replaceState(null,'','#review=r2');captureReviewLink59();useReviewLink59();});
 assert.equal(await page.evaluate(()=>cur.tab),'command','team ignores review links');assert.equal(await page.evaluate(()=>review59.id),null);
 await page.evaluate(()=>{owner=true;boardOwner=false;captureReviewLink59();useReviewLink59();});assert.equal(await page.evaluate(()=>cur.tab),'command','different owner board ignores link');
 await page.evaluate(()=>{owner=true;boardOwner=true;});
}
async function queueCases(page){
 await page.addScriptTag({content:read('lib/queue.js')});await page.addScriptTag({content:queue});await page.addScriptTag({content:read('lib/native-tools.js')});
 await page.evaluate(async()=>{
  window.CCToolShell21='';window.C={driveId:'fake'};window.WRITE_SCOPES=['Fake.Write'];window.SEAT={primary:'fake'};window.board=p=>p;window.spItem=p=>'/fake-item';window.writeToken=async()=> 'fake';
  window.queueDoc={docs:{}};window.pendingDoc=null;window.confirmQueue=false;window.queueFailure=false;window.queueCalls=[];
  window.g=async()=>({id:'fake',eTag:'fake-version'});window.spJSON=async()=>{if(pendingDoc){if(queueFailure)throw Error('Fake SharePoint refused confirmation');if(!confirmQueue)await new Promise(resolve=>{window.releaseQueue=resolve;});queueDoc=pendingDoc;pendingDoc=null;}return structuredClone(queueDoc);};
  window.fetch=async(url,opt)=>{if(url.endsWith('createUploadSession'))return {ok:true,status:200,json:async()=>({uploadUrl:'https://upload.example.invalid/fake'})};if(url==='https://upload.example.invalid/fake'){pendingDoc=JSON.parse(new TextDecoder().decode(opt.body));return {ok:true,status:201};}throw Error('No network allowed');};
  window.canQueue=true;window.toolIO={canQueueTask:()=>canQueue,queueTask:async item=>{queueCalls.push(item);return queueAdd({kind:'buildops',title:item.title,text:item.text,project:item.project});},read:async p=>p.endsWith('.json')?'{"docs":{}}':'<html><body><script>window.tool59=SPDB;<\/script></body></html>',write:async()=>{throw Error('Unexpected direct write');}};
  await CCNativeTool.mount('fake',document.getElementById('native-tool'),toolIO);
  window.queueSettled=false;window.queuePromise=tool59.queueTask({title:'T'.repeat(200),text:'X'.repeat(13000),project:'Fake project',kind:'email',path:'not passed',secret:'not passed'}).then(id=>{queueSettled=true;return id;});
 });
 await page.waitForFunction(()=>typeof releaseQueue==='function');assert.equal(await page.evaluate(()=>queueSettled),false,'await SharePoint confirmation');
 await page.evaluate(()=>{confirmQueue=true;releaseQueue();});const saved=await page.evaluate(async()=>{const id=await queuePromise;return queueDoc.docs[id];});
 assert.equal(saved.kind,'buildops');assert.equal(saved.title.length,160);assert.equal(saved.text.length,12000);assert.equal(saved.project,'Fake project');assert(!('secret'in saved));assert(!('path'in saved));
 assert.deepEqual(await page.evaluate(()=>Object.keys(queueCalls[0]).sort()),['project','text','title']);
 const failure=await page.evaluate(async()=>{queueFailure=true;try{await tool59.queueTask({title:'Fake failure',text:'fake',project:'Fake'});return '';}catch(e){return e.message;}});assert.match(failure,/Fake SharePoint refused confirmation/);
 assert.match(await page.evaluate(async()=>{try{await tool59.open('cc').transport.write('boards/cc/inbox.json','{}');return '';}catch(e){return e.message;}}),/queueTask/);
 assert.match(await page.evaluate(async()=>{try{await tool59.open('cc').transport.write('boards/cc/other/../inbox.json','{}');return '';}catch(e){return e.message;}}),/queueTask/);
 await page.evaluate(()=>{canQueue=false;});assert.equal(await page.evaluate(()=>typeof tool59.queueTask),'undefined','revoked on account change');
 await page.evaluate(async()=>{const host=document.createElement('div');document.body.append(host);canQueue=true;await CCNativeTool.mount('team-fake',host,{...toolIO,userRoot:'people/team-fake'});});
 assert.equal(await page.evaluate(()=>typeof tool59.queueTask),'undefined','undefined on team boards');
}
async function iconCases(page){
 await page.evaluate(()=>{cur.tab='marketing';cur.sub.marketing='site';view.innerHTML=['Site health','Content queue','Shared page'].map(title=>'<article class="card"><h3>'+title+'</h3><p>A fake fact.</p><div class="acts">'+[['fix','Ask Claude'],['dismiss','Dismiss'],['snooze','Snooze'],['source','Open source']].map(([action,label])=>'<button class="btn" data-x="cardContext24" data-action="'+action+'">'+label+'</button>').join('')+'</div></article>').join('');CCUI.frameCards(view);CCUI.frameCards(view);});
 const names=await page.locator('[data-x="cardContext24"]').evaluateAll(nodes=>nodes.map(n=>[n.title,n.getAttribute('aria-label')]));assert.equal(names.length,12);for(const [title,label] of names){assert(title&&/[a-z]/i.test(title));assert.equal(title,label);}
 // Exercise the other existing icon converter twice on the same row.
 const footer=between(read('cc-ui/design39.js'),' function footer(',' function cards(');await page.addScriptTag({content:footer});
 await page.evaluate(()=>{const row=document.createElement('div');row.className='acts';row.innerHTML='<button>Primary action</button><button>Ask Claude</button><button>Dismiss</button><button>Snooze</button><button>Open source</button>';view.append(row);footer(row);footer(row);});
 for(const label of ['Ask Claude','Dismiss','Snooze','Open source'])assert.equal(await page.locator('.acts > button[aria-label="'+label+'"]').last().getAttribute('title'),label);
}
(async()=>{
 sourceContracts();await authCases();const browser=await chromium.launch();let cases=0;
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1000},serviceWorkers:'block'}),errors=await setup(page,width);
  await reviewCases(page);await queueCases(page);await iconCases(page);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll at '+width);assert.deepEqual(errors,[],'console/page errors at '+width);
  await page.close();cases++;
 }}finally{await browser.close();}
 console.log('Round 59 fake review, queue confirmation and icon checks:',cases,'widths.');
})().catch(error=>{console.error(error);process.exitCode=1;});
