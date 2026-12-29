/* Round 57: synthetic actual-owner contracts. Host executes this file.
 * No private fixtures, service access, screenshots or real financial values. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r/g,'');
const take=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert(start>=0&&end>start,a);return s.slice(start,end);};
const app=read('app24.js'),command=read('app34.js'),finance=read('cc-ui/finance.js');
const needSources=take(app,' const needsCache57=new Map();','\n async function salesActions24');
const work=take(app,' const workOwner56=',' let latestGoodRefresh26');
const homes=take(app,' home18=function(tab,key){',';CCHomes18.resolve=home18;')+';';
const needs=take(command,'/* Command aggregates','/* Dispatch and warranty');
const registry=take(app,' window.CCNeeds57=','\n let configured');
const pl=take(finance,'  const plAmount56=','  document.addEventListener(\'change\'');
const cash=take(finance,'  V.finance_cash = async () => {','  for (const route of [');
const vans=take(finance,'  async function hrRender56(key){','  function hrAdd56(');
const commissions=take(finance,'  const commissionLines56=','  function bonusEligibility56(');
const manager=take(finance,'  function personCard(','  function timingTile(');
const marketing=take(command,'(() => {\n  const ideas=V.marketing_ideas,','\n(() => {\n X.marketingSystem56');
const content=take(read('app35.js'),'(() => {\n  const content=V.marketing_content;','/* Keep the Tool Accounts');
const namedLayout=take(read('cc-ui/design39.js'),' function namedLayouts57(){',' new MutationObserver(records=>');
const context={};vm.runInNewContext(read('lib/layout21.js'),context);const policy=context.CCLayout21;
assert.deepEqual([0,59,60,84,85,100].map(policy.usageTone),['good','good','amber','amber','bad','bad']);
assert.equal(policy.workerState({reason:'weekly limit'}).label,'Locked out');
assert.equal(policy.workerState({status:'cooldown'}).tone,'bad');
assert(!policy.workerState({reason:'Qualified'}).reason.includes('Qualified'));
assert.equal(policy.usageWindows([]).length,0);
assert.equal(policy.stalePC('2026-12-24T00:00:00Z',Date.parse('2026-12-24T00:21:00Z')),true);
const pkg=JSON.parse(read('package.json'));assert.equal(pkg.version,'0.0.186');
assert(pkg.scripts['test:locked'].includes(' && node tools/locked/round57.cjs'));
assert.equal(pkg.scripts['test:locked'].split('node tools/locked/round57.cjs').length,2);
assert.equal(JSON.parse(read('version.json')).version,186);
assert(app.includes("admin:[['feeds','Feeds'],['boards','Boards']]"));
assert(command.includes(".filter(g=>g.rows.length||g.also.length)"));
assert(finance.includes("['Van','Driver','Plate last 4','Registration expires','Insurance expires','Setup done','Notes']"));
assert(finance.includes('commission-missing57'));
for(const f of ['app24.js','app34.js'])assert(!/' \? '| \? as of | jobs \? /.test(read(f)),f+' separator');
(async()=>{
 const browser=await chromium.launch();let cases=0;
 try{for(const width of [1440,390])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:1000},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://board.example/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html data-theme="'+theme+'"><head><style>'+read('cc-ui/core.css')+read('cc-ui/design39.css')+'</style></head><body class="cc-design" data-frame39="command"><main id="view"></main><aside id="sheet"></aside></body></html>'}));
  await page.goto('https://board.example/');
  await page.addScriptTag({content:read('lib/layout21.js')});
  await page.addScriptTag({content:read('lib/teams21.js')});
  await page.evaluate(()=>{
   window.esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
   const NativeDate=Date;window.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:['2026-12-24T10:00:00Z']));}static now(){return +new NativeDate('2026-12-24T10:00:00Z');}};
   window.__owner=true;window.__section='status';window.__reads=[];window.__timers=[];window.__clears=0;
   window.__nativeTimeout=setTimeout;window.__nativeClear=clearTimeout;
   window.setTimeout=(fn,ms)=>{__timers.push({fn,ms});return __timers.length;};window.clearTimeout=()=>{__clears++;};
   window.view=document.getElementById('view');window.X={};window.V={};window.ROOT='private-root';
   window.CCProfiles={email:'owner@example.invalid',epoch:1,profile:{role:'owner'},owner:()=>__owner,allowedTab:()=>true,stable:e=>{if(e!==CCProfiles.epoch)throw Error('Epoch changed');}};
   window.CCOwner22={tom:'owner@example.invalid',boardIdentity:()=>CCProfiles.email};window.owner=()=>__owner;
   window.cur={tab:'command'};window.sub=()=>__section;window.render=async()=>{};window.oldHome=(a,b)=>[a,b];window.home18=oldHome;
   window.core={wrapHome:()=>['command','today']};window.CCHomes18={};
   window.CCUI={bubbles:rows=>'<div class="facts44">'+rows.filter(r=>r.text).map(r=>'<span class="fact44" data-tone="'+(r.tone||'plain')+'">'+esc(r.text)+'</span>').join('')+'</div>',shortDate:v=>String(v).slice(0,10),dueFact:d=>({text:d}),};
   window.__files={
    'workers.json':{updatedAt:'2026-12-24T09:00:00Z',workers:[{id:'one',name:'Worker one',status:'on'},{id:'two',name:'Worker two',status:'resting',reason:'Taking a break',opensAt:'2026-12-24T11:00:00Z'},{id:'three',name:'Worker three',reason:'weekly limit',opensAt:'2026-12-25T11:00:00Z'},{id:'four',name:'Worker four',on:false}]},
    'usage.json':{workers:{two:{windows:[{label:'weekly',resetsAt:'2026-12-25'}]},one:{windows:[{label:'monthly',usedPercent:85,resetsAt:'2026-12-31',seenAt:'2026-12-24T00:00:00Z'},{label:'5 hour',usedPercent:20,resetsAt:'2026-12-24T12:00:00Z'},{label:'weekly',usedPercent:84,resetsAt:'2026-12-25'},{label:'daily',usedPercent:60,resetsAt:'2026-12-25'}]}}},
    'usage-daily.json':{workers:{four:{jobs:2,minutes:12}}},
    'priority.json':{front:['wait-two'],version:1},
    'running/run.json':{id:'run',title:'Working fixture',worker:'one',startedAt:'2026-12-24T09:30:00Z'},
    'inbox/wait-one.job':{id:'wait-one',title:'Waiting first',createdAt:'2026-12-23'},
    'inbox/wait-two.job':{id:'wait-two',title:'Waiting front',createdAt:'2026-12-24'},
    'done/end.json':{id:'end',worker:'one',minutes:8,status:'done',finishedAt:'2026-12-24T09:00:00Z',summary:'First line\nSecond line\nFolded third line'},
    'done/end.job':{title:'Title from matching job'}
   };
   window.spItem=p=>p;
   window.spJSON=async p=>{__reads.push(p);const k=p.split('/dispatch/')[1];if(!Object.hasOwn(__files,k)){const e=Error('404');e.status=404;throw e;}return structuredClone(__files[k]);};
   window.g=async()=>({eTag:'fixture-version'});window.gw=async()=>{throw Error('Unexpected write');};
   window.pageItems1204=async p=>{__reads.push(p);const folder=p.split('/dispatch/')[1].split('/')[0];return Object.keys(__files).filter(k=>k.startsWith(folder+'/')).map(k=>({name:k.split('/').pop(),file:{}}));};
  });
  await page.addScriptTag({content:work});await page.addScriptTag({content:homes});
  await page.evaluate(async()=>view.innerHTML=await V.command_status());
  assert.deepEqual(await page.locator('.status-page57 > h3').allTextContents(),['Workers','Working now','Waiting in order','Last 10 finished']);
  assert.equal(await page.locator('.worker-card57').count(),4);
  assert.deepEqual(await page.locator('.worker-card57 > .facts44 .fact44').allTextContents(),['On','Resting','Locked out','Off']);
  assert.deepEqual(await page.locator('.worker-card57 > .facts44 .fact44').evaluateAll(ns=>ns.map(n=>n.dataset.tone)),['good','amber','bad','plain']);
  assert.equal(await page.locator('.worker-card57').nth(2).locator('[data-tone="bad"]').innerText(),'Locked out');
  assert.match(await page.locator('.worker-card57').nth(2).innerText(),/Opens back up: (?!Not reported)/);
  assert.deepEqual(await page.locator('.worker-card57').first().locator('.worker-window57 > b').allTextContents(),['5 hour','daily','weekly','monthly']);
  assert.deepEqual(await page.locator('[data-usage-tone]').evaluateAll(ns=>ns.map(n=>n.dataset.usageTone)),['good','amber','amber','bad']);
  assert.match(await page.locator('.worker-card57').nth(1).innerText(),/Percent not reported/);
  assert.equal(await page.locator('.worker-card57').nth(1).locator('[role="progressbar"]').count(),0);
  assert.match(await page.locator('.worker-card57').nth(3).innerText(),/Usage limits not reported yet.*2 jobs.*12 min/s);
  assert.match(await page.locator('.worker-card57').first().innerText(),/as of/);
  assert.equal(await page.locator('.status-stale57').count(),1);
  assert.match(await page.locator('#view').innerText(),/Title from matching job/);
  assert.equal(await page.locator('details').count(),1);assert(!(await page.locator('details').evaluate(n=>n.open)));
  assert.match(await page.locator('.finished-summary57').last().innerText(),/^First line\nSecond line$/);
  assert.deepEqual(await page.evaluate(()=>__timers.map(t=>t.ms)),[30000]);
  const columns=await page.locator('.workers-grid57').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length);assert.equal(columns,width===390?1:4);
  assert((await page.locator('.worker-card57').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().height))).every((h,_,all)=>Math.abs(h-all[0])<2));
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});__timers=[];});
  await page.evaluate(()=>V.command_status());assert.equal(await page.evaluate(()=>__timers.length),0);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});cur.tab='finance';__timers=[];});await page.evaluate(()=>V.command_status());assert.equal(await page.evaluate(()=>__timers.length),0);
  assert.deepEqual(await page.evaluate(async()=>{
   const result=[];for(const profile of Object.values(CCTeams21.people)){
    __owner=false;CCProfiles.profile=profile;CCProfiles.email=profile.email;const before=__reads.length;
    result.push([CCProfiles.allowedTab('command','status'),CCProfiles.allowedTab('admin','work'),await V.command_status(),home18('command','status'),home18('admin','work'),__reads.length-before]);
   }return result;
  }),Array.from({length:4},()=>[false,false,'',['command','today'],['command','today'],0]));
  await page.evaluate(()=>{__owner=true;CCProfiles.email=CCOwner22.tom;CCProfiles.profile={role:'owner'};cur.tab='command';__section='today';window.setTimeout=__nativeTimeout;window.clearTimeout=__nativeClear;
   window.main18=['command','construction','service','sales','permits','finance','marketing','hr','bonus','ideas','tools'];window.names18=Object.fromEntries(main18.map(t=>[t,t]));
   window.CCProfiles.allowedTab=()=>true;window.subsOf=()=>[['fixture','Fixture sub tab'],['other','Other sub tab']];window.__salesPage='preserved';window.home18=(t,s)=>{if(t==='sales')__salesPage=s;return [t,s];};
   window.__docs={'command-cleared':{docs:Object.fromEntries(main18.map(t=>[t+'|quiet',{until:'2099-01-01'}]))},'ui-decisions24':{docs:{}}};
   window.dbLoad=async(_,key)=>structuredClone(__docs[key]||{docs:{}});window.dbUpdate=async(_,key,id,value)=>{__docs[key]||={docs:{}};__docs[key].docs[id]=value;};
   window.L={mgmt:async()=>[]};window.opsRead21=async()=>null;window.boardRead18=async()=>null;window.spJSON=async()=>null;window.board=p=>p;
   window.store={get:(_,f)=>f};window.sunkKey=v=>v;window.commandDay=()=> '2026-12-24';window.commandMD=v=>v;window.CCCommandCounts=()=>{};
   window.V.command_today=async()=>'<div class="dashboard24" data-tasks="[]"></div>';window.CCProfiles.allowedTab=()=>true;
  });
  await page.addScriptTag({content:registry});await page.addScriptTag({content:needs});
  await page.evaluate(()=>{CCNeeds57.sources=main18.flatMap(sec=>['one','two','quiet'].map(ref=>({sec,sub:'fixture',ref,t:sec+' '+ref,why:'Needs a decision'})).concat([{sec,sub:'other',ref:'one',t:sec+' one',why:'Duplicate'}]));window.render=async()=>{view.innerHTML=await V.command_today();};return render();});
  await page.evaluate(()=>{window.CCBadges27={counts:new Map()};window.BADGE={};window.boardNavigation={};window.CCSalesPolicy31={canEdit:()=>true};window.CCBadgeHomes31={merged:()=>({}),value:(d,k)=>d[k]||0};window.paintNav=()=>boardNavigation.cache?.();window.CCResults31={records:new Map()};});
  await page.addScriptTag({content:read('app31-badges.js')});
  assert.deepEqual(await page.evaluate(()=>{boardNavigation.cache();return main18.filter(t=>!['ideas','tools'].includes(t)).map(tab=>{const section=document.getElementById('needs34-'+tab);return [boardNavigation.total(tab),Number(section.dataset.needsCount57),section.querySelectorAll('article').length];});}),Array.from({length:9},(_,i)=>[i===0?18:2,2,2]));
  assert.equal(await page.locator('#needs34-ideas,#needs34-tools').count(),0);assert.equal(await page.evaluate(()=>__salesPage),'preserved');
  await page.evaluate(()=>X.commandClear({key:'finance|one',title:'finance one'}));
  assert.deepEqual(await page.evaluate(()=>[CCNeeds57.total('finance'),document.querySelectorAll('#needs34-finance article').length]),[1,1]);
  await page.evaluate(()=>X.commandSnooze57({key:'finance|two',title:'finance two'}));assert.equal(await page.locator('#needs34-finance').count(),0);
  await page.evaluate(()=>{CCNeeds57.sources=[{sec:'sales',sub:'due',ref:'bid-fixture',t:'Bid fixture',why:'Needs approval'},{sec:'service',sub:'quotes',ref:'quote-fixture',t:'Quote fixture',why:'Needs approval'}];return render();});
  assert.deepEqual(await page.locator('#needs34-sales [data-x="openItem24"]').evaluateAll(ns=>ns.map(n=>[n.dataset.tab,n.dataset.s,n.dataset.ref])),[['sales','due','bid-fixture'],['service','quotes','quote-fixture']]);
  assert.deepEqual(await page.evaluate(()=>[CCNeeds57.count('sales','construction'),CCNeeds57.count('sales','service'),CCNeeds57.count('sales','due'),CCNeeds57.count('service','quotes')]),[1,1,1,1]);
  await page.evaluate(()=>{CCNeeds57.sources[0].status='done';return render();});assert.equal(await page.locator('#needs34-sales article').count(),1);
  await page.evaluate(()=>{CCNeeds57.sources=Array.from({length:12},(_,i)=>({sec:'hr',sub:'fixture',ref:'long-'+i,t:'Urgent item '+i,why:'Needs a decision'}));return render();});
  assert.equal(await page.locator('#needs34-hr .dashboard-scroll24 > article').count(),10);assert.equal(await page.locator('.needs-all57 article').count(),2);assert.equal(await page.locator('.needs-all57').evaluate(n=>getComputedStyle(n.querySelector('summary')).display+' '+(n.querySelector('article').getBoundingClientRect().height>0)),'none true');
  // R57-B4: only work waiting on the owner is counted. The rest sits in a closed, uncounted fold.
  await page.evaluate(()=>{CCNeeds57.sources=[{sec:'hr',sub:'fixture',ref:'mine',t:'Mine fixture',why:'Needs a decision'},{sec:'hr',sub:'fixture',ref:'other',t:'Waiting elsewhere fixture',why:'Parts need ordering'},{sec:'finance',sub:'fixture',ref:'listed',t:'Listed fixture',why:'Parts need ordering'}];return render();});
  assert.deepEqual(await page.evaluate(()=>[CCNeeds57.total('hr'),CCNeeds57.total('finance'),CCNeeds57.total('command'),CCNeeds57.rows.map(r=>r.ref),BADGE.hr_fixture,BADGE.finance_fixture]),[1,0,1,['mine'],1,0]);
  assert.deepEqual(await page.locator('#needs34-hr').evaluate(n=>{const fold=n.querySelector('.needs-also57');return [n.dataset.needsCount57,n.querySelectorAll('.dashboard-scroll24 > article').length,fold.open,fold.querySelector('summary').textContent,fold.querySelectorAll('article').length];}),['1',1,false,'Also open, not waiting on you (1)',1]);
  /* R60-1: an area with nothing waiting is one line in the closed Nothing waiting fold, never a box. */
  assert.equal(await page.locator('#needs34-finance').count(),0);assert.deepEqual(await page.locator('.needs-nothing60').evaluate(n=>[n.open,/finance\W*1\W*also open/i.test(n.textContent)]),[false,true]);
  // Counts refresh in the background: the page render settles first and never awaits the refresh.
  assert.deepEqual(await page.evaluate(async()=>{
   const command=V.command_today,native=window.setTimeout,queued=[];let reads=0;
   V.command_today=()=>++reads===1?Promise.resolve(''):new Promise(()=>{});
   window.setTimeout=(fn,ms)=>{if(ms===3000){queued.push(fn);return 0;}return native(fn,ms);};
   cur.tab='finance';await render();const painted=[reads,queued.length];
   queued[0]();const background=reads;
   V.command_today=async()=>'';await render();
   window.setTimeout=native;V.command_today=command;cur.tab='command';
   return [...painted,background,queued.length];
  }),[1,1,2,1]);
  await page.evaluate(()=>{CCNeeds57.sources=[];return render();});assert.equal(await page.locator('[data-needs-count57]').count(),0);assert.equal(await page.evaluate(()=>CCNeeds57.total('command')),0);
  await page.evaluate(()=>{window.privateOwner=()=>true;window.todayYMD=()=> '2026-12-24';window.Grid=s=>'<div>'+s+'</div>';window.pct=n=>String(n)+'%';window.usd=()=> 'Unavailable';window.completeTotal=()=>null;
   window.DataTable=(heads,rows)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
   window.__period='qtd';store.get=(key,f)=>key==='plPeriod56'?__period:f;
   window.__primary={periods:{mtd:{rows:[{section:'Income',name:'Primary month',amounts:{Total:null}}]}}};
   window.__secondary={periods:{mtd:{rows:[{section:'Income',name:'Rejected replacement',amounts:{Total:null}}]},qtd:{rows:[{section:'Income',name:'Second-file quarter',amounts:{Total:null}}]}}};
   L.pl=async()=>structuredClone(__primary);spJSON=async()=>structuredClone(__secondary);
  });
  await page.addScriptTag({content:pl});await page.evaluate(async()=>view.innerHTML=await V.finance_pl());
  assert.match(await page.locator('#view').innerText(),/Second-file quarter/);assert.equal(await page.locator('.fact44').filter({hasText:'Total only, not split by department'}).count(),1);
  await page.evaluate(async()=>{__period='mtd';view.innerHTML=await V.finance_pl();});assert.match(await page.locator('#view').innerText(),/Primary month/);assert.doesNotMatch(await page.locator('#view').innerText(),/Rejected replacement/);
  await page.evaluate(async()=>{__period='lq';spJSON=async()=>{const e=Error('404');e.status=404;throw e;};view.innerHTML=await V.finance_pl();});assert.match(await page.locator('#view').innerText(),/QuickBooks P&L export missing or empty/);
  await page.evaluate(()=>{window.mean=ns=>ns.reduce((a,b)=>a+b,0)/ns.length;window.grade=()=> 'good';window.fold=(_,s)=>s;});
  await page.addScriptTag({content:manager});await page.evaluate(()=>view.innerHTML=personCard({name:'Fixture role',markers:[{title:'Measure',n:1,d:2,score:50}]},{}));
  assert.deepEqual(await page.locator('th').allTextContents(),['What is measured','This week']);assert.match(await page.locator('#view').innerText(),/Targets not set yet/);
  await page.evaluate(()=>{V.marketing_ideas=async()=>'';window.docsOf=f=>Object.values(f.docs||{});window.source1204=(u,t)=>'<a href="'+esc(u)+'">'+esc(t)+'</a>';window.fact18=(k,v)=>v?'<p>'+esc(k)+' '+esc(v)+'</p>':'';
   window.boardRead18=async()=>({ideas:[{id:'research-fixture',title:'A title with enough words to span several lines on a phone',source:'https://example.invalid/research'}]});
   window.dbLoad=async(_,k)=>k==='findings'?{docs:Object.fromEntries(['done','fixed','closed','resolved','dismissed','skipped','completed','pending'].map(status=>[status,{id:status,title:'Website '+status,area:'website',status,why:'A broken link',foundAt:'2026-12-23',fix:'Repair the link'}]))}:{docs:{}};
  });
  await page.addScriptTag({content:marketing});await page.evaluate(async()=>view.innerHTML=await V.marketing_systems());assert.equal(await page.locator('.card').count(),1);assert.equal(await page.locator('.card button').count(),1);assert.doesNotMatch(await page.locator('#view').innerText(),/Completed in the source/);
  await page.evaluate(async()=>view.innerHTML=await V.marketing_ideas());assert(await page.locator('.idea-research57').evaluate(n=>!!n.previousElementSibling?.matches('.acts')));
  await page.addScriptTag({content:namedLayout});await page.evaluate(()=>namedLayouts57());
  assert.equal(await page.locator('.marketing-ideas57 .card-grid31').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),width===390?1:3);
  await page.evaluate(()=>{V.marketing_content=async()=>'<article class="card content-post56"><h3>Fixture</h3><div class="post-words56">Keep missing facts in these full words.</div><p>Drafted on site</p><p>Missing post photos</p><div class="photo-box53"><span>Fixture photo</span></div></article>';boardRead18=async()=>null;});
  await page.addScriptTag({content:content});await page.evaluate(async()=>view.innerHTML=await V.marketing_content());assert.equal(await page.locator('.content-post56 .fact44').count(),2);assert.equal(await page.locator('.post-words56 .fact44').count(),0);
  await page.addScriptTag({content:read('cc-ui/core.js')});await page.evaluate(()=>CCUI.frameCards(view));
  const geometry=await page.locator('.content-post56').evaluate(card=>{const a=card.querySelector('.card-notes53').getBoundingClientRect(),b=card.querySelector('.card-photos53').getBoundingClientRect();return {beside:b.x>a.x+10,under:b.y>=a.bottom-1};});assert(width===390?geometry.under:geometry.beside);
  await page.evaluate(()=>{
   document.body.dataset.frame39='finance';window.parse=s=>new DOMParser().parseFromString(s,'text/html').body;
   window.currentAP=async()=>({cash:{reportDate:'2026-12-24',through:'2026-12-31',notes:[]}});window.ownerData=async()=>null;
   window.reconcile=c=>c;window.arSource=async()=>null;window.previousCash=async()=>'';window.financeFrames=()=>'';window.Stats=s=>'<div class="stats38">'+s+'</div>';
   window.weeklyCards=()=>'<div class="stats38">'+['one','two','three'].map(k=>'<section class="tile38" data-pay46="'+k+'"><b>Payroll fixture '+k+'</b></section>').join('')+'</div>';
   window.summaries=async()=>'<div class="stats38"><details class="tile38"><summary>Billing fixture</summary></details><details class="tile38"><summary>Due fixture</summary></details></div>';
   window.pacific43=()=> 'Not reported';window.day=v=>String(v||'').slice(0,10);window.oldAP=()=>false;window.shortDate=v=>v;window.bridge43=()=>'';
  });
  await page.addScriptTag({content:cash});await page.evaluate(async()=>view.innerHTML=await V.finance_cash());
  assert.equal(await page.locator('.cash-grid57 > *').count(),7);assert(await page.locator('.cash-grid57 > *').evaluateAll(ns=>ns.every(n=>n.getBoundingClientRect().width<=400.5)));
  await page.evaluate(()=>{window.hrAllowed56=()=>true;window.hrPage56=()=>['vans','Vans',['van','driver','plate','registrationExpires','insuranceExpires','tools','uniform','safety','notes']];window.hrRead56=async()=>({value:{records:[{id:'van-fixture',van:'Van fixture',driver:'Assigned driver',plate:'MASK1234',registrationExpires:'2027-01-01',insuranceExpires:'2027-02-01',tools:true,uniform:true,safety:true,notes:'Synthetic note'}]}});window.hrRecords56=d=>d.records;window.hrAdd56=()=>'';});
  await page.addScriptTag({content:vans});await page.evaluate(async()=>view.innerHTML=await hrRender56('vans'));
  assert.deepEqual(await page.locator('th').allTextContents(),['Van','Driver','Plate last 4','Registration expires','Insurance expires','Setup done','Notes']);assert.equal(await page.locator('tbody td').nth(2).innerText(),'1234');
  await page.evaluate(()=>{window.paySum=ns=>ns.reduce((a,b)=>a+b,0);window.fmtPay=()=> 'Synthetic display';});
  await page.addScriptTag({content:commissions});await page.evaluate(()=>view.innerHTML=commissionCards56(['Fixture role'],[],null));
  assert.deepEqual(await page.locator('.commission-missing57').evaluate(n=>{const s=getComputedStyle(n);return [s.fontSize,s.fontWeight];}),['12px','400']);
  await page.evaluate(()=>{document.body.dataset.frame39='tools';document.body.style.setProperty('--tool-sub-height56','150px');});assert.equal(await page.locator('#view').evaluate(n=>getComputedStyle(n).paddingTop),'16px');
  await page.addScriptTag({content:read('lib/restore27.js')});
  await page.evaluate(()=>{core.unique=rows=>rows;L.site=async()=>({docs:{'site-fixture':{id:'site-fixture',title:'Website issue',needsTom:true,status:'pending'}}});});
  await page.addScriptTag({content:needSources});
  assert(await page.evaluate(async()=>(await needs24()).some(r=>r.sec==='marketing'&&r.sub==='site'&&r.ref==='site-fixture')));
  await page.evaluate(()=>{L.site=async()=>{throw Error('Synthetic source unavailable');};});
  assert(await page.evaluate(async()=>(await needs24()).some(r=>r.ref==='site-fixture')));assert(await page.evaluate(()=>CCNeeds57.failures.some(f=>f.name==='Site checks')));
  assert.deepEqual(errors,[]);cases++;await page.close();
 }}finally{await browser.close();}
 console.log('Round 57 actual-owner synthetic cases:',cases,'width/theme combinations. Host still verifies live routes and private schemas.');
})().catch(e=>{console.error(e);process.exitCode=1;});
/* v181: one unreadable receipt never blanks Status, old receipts are not read, titles come from the job file. */
(async()=>{
 const source=take(app,' const workDone58=new Map();',' async function workPriority56(){');
 const reads=[],stamp=i=>'2026-12-24T00:'+String(i).padStart(2,'0')+':00Z';
 const list=Array.from({length:30},(_,i)=>({name:'j'+i+'.json',file:{},lastModifiedDateTime:stamp(i)})).concat({name:'j29.job-abc123.json',file:{},lastModifiedDateTime:stamp(59)});
 const box={ROOT:'root',spItem:x=>x,pageItems1204:async()=>list,Map,String,Promise,
  spJSON:async p=>{reads.push(p);if(p.endsWith('/j28.json'))throw Error('timed out');return p.includes('.job-')?{title:'Real title'}:{id:p};}};
 const folder=vm.runInNewContext('(()=>{'+source+';return workFolder56;})()',box);
 const rows=await folder('done');
 assert.equal(rows.length,13);assert.equal(rows[0].title,'Real title');assert.equal(reads.some(p=>p.endsWith('/j3.json')),false);
 const before=reads.length;await folder('done');assert.equal(reads.length-before,1,'only the unreadable receipt is tried again');
 console.log('Status receipt contract passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
