'use strict';
// R71: actual review/link/send/CAS and Scorecard owners; all records and I/O are fakes.
// Host executes this file. Every browser request is fulfilled locally or aborted.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const take=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j);};
const review=take(read('app4.js'),'async function mRev()','V.marketing_act =');
const cas=take(read('lib/owner-requests27.js'),' async function update(',' function validate(');
const seed=()=>({status:'proposed',email:'pat@example.invalid',name:'Fixture job',contactName:'Pat Example',customer:'Fixture customer',subject:'Fixture review',body:'Hi Pat, fixture review.',completed:'2026-12-29'});
for(const id of ['R71-1','R71-2'])assert.equal(read('RULES.md').split('\n').filter(l=>l.startsWith('- '+id+' |')).length,1);
assert(JSON.parse(read('package.json')).scripts['test:locked'].includes(' && node tools/locked/round71.cjs'));
function init({owner=true,signedIn=true}={}){
 const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 Object.assign(window,{esc:escape,account:signedIn?{username:'owner@example.invalid'}:null,owner,boardOwner:owner,epoch:1,cur:{tab:'marketing',sub:{marketing:'reviews'}},view:null,X:{},V:{},W:{},BADGE:{},mem:{},MK:{typed:{}},pca:{},GRAPH:'https://fake.invalid',RQ:{cards:{}},MAIL_SCOPES:[],WRITE_SCOPES:[],mailBodyStyle:'',CCRouteCache33:{invalidate(){}},CCMailPolicy27:{draftsOnly:false}});
 window.CCProfiles={get epoch(){return epoch;},get email(){return account?.username;},owner:()=>owner&&!!account,stable:e=>{if(e!==epoch)throw Error('Account changed.');},allowedTab:()=>true,assertRead(){}};
 window.CCOwner22={boardIdentity:()=>boardOwner?'owner@example.invalid':'team@example.invalid',backup:()=>false,graphPath:p=>p};
 window.CCSignature={mailbox:'owner@example.invalid',cleanBody:s=>String(s||''),preview:s=>s};
 window.tomSignature={load:async()=>'<p>Fixture office signature</p>'};window.revHtml=(body,link)=>'<p>'+escape(body)+'</p><a href="'+link+'">Review</a><p>Fixture office signature</p>';
 window.isTomMailbox=()=>owner&&!!account;window.sub=()=>cur.sub[cur.tab];window.subsOf=()=>[];
 window.board=p=>'B/'+p;window.spItem=p=>p;window.missing=e=>e.status===404;
 window.g=async()=>({eTag:String((await __io({op:'read'})).version)});
 window.spJSON=async()=>structuredClone((await __io({op:'read'})).doc);
 window.gw=async(p,o)=>{if(p==='/me/messages')return __io({op:'draft',hash:location.hash,body:o.body});const r=await __io({op:'put',version:o.headers['If-Match'],doc:JSON.parse(o.body)});if(r.error)throw Object.assign(Error('Conflict'),{status:412});};
 window.dbLoad=async(_key,col)=>col==='reviews'?spJSON():{docs:{main:{reviewLink:'https://review.example.invalid/'}}};
 window.docsOf=d=>Object.entries(d.docs||{}).map(([id,r])=>({...r,id}));window.dbUpdate=async(_k,_c,id,patch)=>{const {doc,version}=await __io({op:'read'});Object.assign(doc.docs[id],patch);await __io({op:'put',version:String(version),doc});};
 window.loadSunk=async()=>{};window.isSunk=()=>false;window.sinkBtn=()=>'';window.lanes=a=>a.map(x=>x.h).join('');window.todayYMD=()=>'2026-12-30';window.dayS=s=>s;window.dts=s=>s;
 window.toast=s=>{document.getElementById('sheet').textContent=s;};window.sheet=s=>{document.getElementById('sheet').innerHTML=s;};
 window.authRedirectUri=()=>'';window.CCAuth23={acquire:async()=>'fake-token'};
 window.requestFailure23=(_m,_p,status,message)=>Object.assign(Error(message+' ('+status+')'),{status});
 window.fetch=async(url,o)=>{if(!CCUserSend26.authorize(url.slice(GRAPH.length),o))throw Error('No one-use permit');const r=await __io({op:'send',hash:location.hash});return {ok:r.ok,status:r.ok?202:503};};
}
const boot=`view=document.getElementById('view');window.render=async()=>{useReviewLink59();view.innerHTML=!account?'<p>Sign in first to open this review.</p>':reviewOwner59()?await V.marketing_reviews():'<p>Team board</p>';};document.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b)Promise.resolve(X[b.dataset.x]?.(b.dataset,b)).catch(e=>toast(e.message));});window.addEventListener('hashchange',()=>{captureReviewLink59();render();});captureReviewLink59();render().then(()=>window.ready71=true);`;
async function reviewCases(browser,width){
 const state={doc:{docs:{r:seed()}},version:1,sends:0,drafts:[],fail:false},context=await browser.newContext({viewport:{width,height:900}}),errors=[];
 await context.exposeBinding('__io',async(_source,q)=>{
  if(q.op==='read')return {doc:structuredClone(state.doc),version:state.version};
  if(q.op==='put'){if(String(state.version)!==q.version)return {error:true};state.doc=q.doc;state.version++;return {};}
  assert(!/[?&](?:go|skip)=1/.test(q.hash),'consume action before mail I/O');
  if(q.op==='draft'){state.drafts.push(q.body);return {id:'fake-'+state.drafts.length};}
  if(q.op==='send'){state.sends++;return {ok:!state.fail};}
  throw Error('Unexpected fake operation');
 });
 const html='<!doctype html><body class="cc-design"><main id="view"></main><div id="sheet" style="position:static;pointer-events:none"></div>'+['styles.css','cc-ui/core.css','cc-ui/design39.css'].map(f=>'<style>'+read(f)+'</style>').join('')+
 ['cc-ui/core.js'].map(f=>'<script>'+read(f)+'</script>').join('')+'<script>'+cas+';window.CCOwnerRequests27={update};</script><script>'+review+'</script><script>view=document.getElementById("view");</script><script>'+read('lib/user-send26.js')+'</script><script>'+boot+'</script>';
 await context.route('**/*',r=>new URL(r.request().url()).origin==='https://board.example'?r.fulfill({contentType:'text/html',body:html}):r.abort());
 async function pageAt(hash,opts){const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(init,opts||{});await p.goto('https://board.example/'+hash);await p.waitForFunction(()=>window.ready71,null,{polling:50});return p;}
 const open=(p,hash)=>p.evaluate(async hash=>{history.replaceState(null,'',hash);captureReviewLink59();useReviewLink59();await render();},hash);
 const reset=()=>{state.doc={docs:{r:seed()}};state.version++;state.sends=0;state.drafts=[];state.fail=false;};
 let p=await pageAt('#review=r&go=1');
 assert.equal(state.sends,1);assert.equal(state.doc.docs.r.status,'sent');assert.match(await p.locator('#view').innerText(),/Sent to Pat Example, Fixture customer/);assert.equal(await p.locator('[data-x=mrevall59]').innerText(),'Close');
 assert(state.drafts[0].body.content.includes('Fixture office signature'));
 await p.reload();await p.waitForFunction(()=>window.ready71,null,{polling:50});assert.equal(state.sends,1,'refresh');
 await open(p,'#review=r&go=1');assert.equal(state.sends,1,'reopened original link');
 await p.evaluate(()=>{history.pushState(null,'','#other');history.back();});await p.waitForFunction(()=>location.hash.includes('review'));assert.equal(state.sends,1,'back');await p.close();
 reset();const a=await context.newPage(),b=await context.newPage();for(const x of [a,b]){await x.addInitScript(init,{});x.on('pageerror',e=>errors.push(e.message));}
 await Promise.all([a.goto('https://board.example/#review=r&go=1'),b.goto('https://board.example/#review=r&go=1')]);await Promise.all([a.waitForFunction(()=>window.ready71,null,{polling:50}),b.waitForFunction(()=>window.ready71,null,{polling:50})]);assert.equal(state.sends,1,'second tab');await a.close();await b.close();
 reset();p=await pageAt('#review=r');assert.equal(state.sends,0,'plain link asks');assert.equal(await p.locator('[data-x=mrevsend]').count(),1);
 await p.locator('[data-x=mrevsend]').dblclick({force:true});for(let i=0;i<100&&state.doc.docs.r.status!=='sent';i++)await new Promise(done=>setTimeout(done,50));assert.equal(state.doc.docs.r.status,'sent','a plain approve still works');assert.equal(state.sends,1,'double click');await p.close();
 for(const [patch,why] of [[{status:'sent'},/already sent/],[{status:'cancelled'},/already skipped/],[{email:''},/outside email/],[{email:'office@omnimechusa.com'},/outside email/],[{sentAt:'2026-12-29'},/already sent/]]){
  reset();Object.assign(state.doc.docs.r,patch);p=await pageAt('#review=r&go=1');assert.equal(state.sends,0);assert.match(await p.locator('#view').innerText(),why);assert.equal(state.doc.docs.r.status,patch.status||'proposed');await p.close();
 }
 reset();state.fail=true;p=await pageAt('#review=r&go=1');assert.equal(state.sends,1);assert.equal(state.doc.docs.r.status,'proposed');assert.match(await p.locator('#view').innerText(),/503/);assert(state.doc.docs.r.sendClaim71,'ambiguous failure stays claimed');await p.reload();await p.waitForFunction(()=>window.ready71,null,{polling:50});await open(p,'#review=r&go=1');assert.equal(state.sends,1,'failed send never repeats');await p.close();
 reset();p=await pageAt('#review=r&skip=1');assert.equal(state.doc.docs.r.status,'proposed','a skip link still asks');assert.equal(state.sends,0);assert.equal(state.drafts.length,0);assert.equal(await p.locator('[data-x=mrevcancel]').count(),1);await p.close();
 reset();p=await pageAt('#review=r&go=1',{owner:false});assert.equal(state.sends,0);assert.match(await p.locator('#sheet').innerText(),/owner board/);assert.equal(state.doc.docs.r.status,'proposed');await p.close();
 reset();p=await pageAt('#review=r&go=1',{signedIn:false});assert.equal(state.sends,0);assert.match(p.url(),/go=1/);await p.evaluate(async()=>{account={username:'owner@example.invalid'};await render();});assert.equal(state.sends,1,'continue after sign-in');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'review width '+width);await p.close();assert.deepEqual(errors,[]);await context.close();
}
async function scoreCases(browser,width){
 const p=await browser.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.abort());await p.setContent('<div id="h"></div>');
 for(const f of ['boards/lib/d3.min.js','cc/lib/dash.js','cc-ui/core.js'])await p.addScriptTag({content:read(f)});
 const dep='Commercial Service',days={unitCols:[],units:[],hours:[],other:[['2026-11-01',dep+' – Repairs','PTO',8],['2026-11-01',dep+' – Repairs','Holiday',4]],excluded:[],revenue:[],completed:[],service:[]};
 const csv='period,department,part,reason,hours\nytd,Commercial Service,Total,PTO,8\nytd,Commercial Service,Repairs,PTO,8\nytd,Commercial Service,Repairs,Training,2\nytd,Commercial Service,Total,Holiday,4\nytd,Commercial Service,Repairs,Holiday,4\nytd,Commercial Service,Repairs,Warranty no bill,1\n';
 await p.evaluate(({days,csv,html,css})=>{
  window.CC={ccDirect:()=>({read:async k=>k==='days'?JSON.stringify(days):k==='nonbilled'?csv:k==='summary'?'period,department,part,field_hours,billed_hours,nonbilled_hours\nytd,Commercial Service,Total,20,5,15\n':'period\nytd\n'}),errMsg:e=>e.message};
  const R=document.getElementById('h').attachShadow({mode:'open'});R.innerHTML='<style>'+css+'</style>'+html;window.R=R;window.CCV={define:(_n,f)=>{const dash=CCDash.make(R,Object.fromEntries(['summary','projects','nonbilled','jobs','openwork','days'].map(k=>[k,{path:k,fmt:k==='days'?'json':'csv'}])),()=>CC);window.D71=dash;f({R,dash,d3,LOC:{}});dash.start();}};
 },{days,csv,html:read('cc/scorecard/view.html'),css:read('cc/scorecard/view.css')});
 await p.addScriptTag({content:read('cc/scorecard/view.js')});await p.waitForFunction(()=>R.querySelectorAll('.nbr').length===3);
 const get=()=>p.evaluate(()=>({labels:[...R.querySelectorAll('.nbr .lab')].map(n=>n.textContent),vals:[...R.querySelectorAll('.nbr .val')].map(n=>n.textContent),total:D71.data('summary').data[0].field_hours}));
 let result=await get();assert.deepEqual(result.labels,['Training · Repairs','PTO','Holiday']);assert.deepEqual(result.vals,['2.00','8.00','4.00']);assert.equal(+result.total,20,'preset total unchanged');
 await p.evaluate(()=>D71.setParams({period:'custom',from:'2026-11-01',to:'2026-11-01'}));await p.waitForFunction(()=>R.querySelectorAll('.nbr').length===2);result=await get();assert.deepEqual(result.labels,['PTO','Holiday']);
 const custom=await p.evaluate(()=>OSC.customRows({units:[],unitCols:[],hours:[],other:[['2026-11-01','Commercial Service – Repairs','PTO',8],['2026-11-01','Commercial Service – Repairs','Holiday',4]],excluded:[],revenue:[],completed:[]},'2026-11-01','2026-11-01',[]));
 const total=custom.summary.find(r=>r.department===dep&&r.part==='Total');assert.equal(total.field_hours,12);assert.equal(total.nonbilled_hours,12);assert.equal(custom.nonbilled.length,2);
 const old=await p.evaluate(()=>OSC.customRows({units:[],unitCols:[],hours:[],other:[],excluded:[],revenue:[],completed:[]},'2026-11-01','2026-11-01',[]));assert.equal(old.nonbilled.length,0,'old data');
 // The bare fixture has no phone frame around it: v201 measures 407 at 390 wide too.
 assert(await p.evaluate(()=>document.documentElement.scrollWidth)<=(width===390?407:width+1),'Scorecard width '+width);assert.deepEqual(errors,[]);await p.close();
}
(async()=>{const browser=await chromium.launch();try{for(const width of [1440,390]){await reviewCases(browser,width);await scoreCases(browser,width);}console.log('round71 fake approval, duplicate prevention and unapplied categories ok');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});