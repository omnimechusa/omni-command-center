/* R68-1. Synthetic browser performance and preservation contract. Host execution only.
   Optional ROUND68_BEFORE_ROOT points to the host's previous checkout for genuine before/after.
   Without it, "before" is explicitly an eager-render reference, not a previous-build measurement. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),beforeRoot=process.env.ROUND68_BEFORE_ROOT;
const read=(name,dir=root)=>fs.readFileSync(path.join(dir,name),'utf8').replace(/^\uFEFF/,'').replace(/\r/g,'');
const take=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert(start>=0&&end>start,a);return s.slice(start,end);};
assert(read('RULES.md').includes('- R68-1 |'));
assert(JSON.parse(read('package.json')).scripts['test:locked'].endsWith(' && node tools/locked/round68.cjs'));
const fake={bids:{docs:{}},followups:{docs:{}},jobs:[],mail:[],crm:{docs:{}},finder:{schemaVersion:1,sources:[],projects:[]}};
for(let i=0;i<400;i++)fake.bids.docs['b'+i]={id:'b'+i,title:'Fixture trade '+i,sp_name:'Fixture trade '+i,section:['active','submitted','on_hold'][i%3],estimator:'Tom',due:'2026-12-'+String(1+i%28).padStart(2,'0'),proposal:i%3===1?{found:true,date:'2026-12-01',amount:1}:null};
for(let i=0;i<1000;i++){const id='f'+i;fake.followups.docs[id]={id,bid_id:'b'+i%400,job:'Fixture followup '+i,estimator:'Tom',status:i<975?'due':'done',sent_date:'2026-12-'+String(1+i%28).padStart(2,'0'),next_date:'2026-12-28',company:'Fixture contractor',contact:{name:'Pat Example',email:'pat'+i+'@example.test'},draft:{body:'Hi Pat,\n\nThe fixture scope has two changes. Which should the estimator include?',threadId:'t'+i},amount:1};fake.crm.docs['c'+i]={id:'c'+i,status:'done',bid_id:'b'+i%400,fields:{}};}
for(let i=0;i<713;i++)fake.jobs.push({id:'j'+i,customIdentifier:'J'+i,jobName:'Fixture job '+i,status:'Open',customerName:'Fixture company',issueDescription:'Fixture repair',jobTypeName:'Repair',sentDate:'2026-12-01'});
for(let i=0;i<2000;i++)fake.mail.push({subject:'Proposal fixture unrelated '+i,sentDateTime:'2026-12-28T12:00:00Z',bodyPreview:'Fixture only',attachments:[{name:'proposal.pdf',contentType:'application/pdf',isInline:false}]});
for(let i=0;i<250;i++)fake.finder.projects.push({id:'p'+i,name:'Fixture project '+i,addr:'1 Example St',city:'Everett',county:['King','Pierce','Snohomish'][i%3],type:'Commercial',units:0,sf:0,value:0,desc:'Fixture filing '.repeat(30),people:[],events:[{source:'Fixture',ref:'p'+i,url:'https://example.test/permit'}],clock:{from:'2027-01-01',to:'2027-04-01',reachOut:'2026-12-01',state:'Now',why:'Fixture'},emails:[{id:'e'+i,to:'pat'+i+'@example.test',person:'Pat Example',company:'Fixture company',role:'GC',subject:'Fixture project '+i,body:'Hi Pat,\n\n'+('Full fixture email text with scope and project context. '.repeat(80))}]});
async function setup(browser,width,dir,eager){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.abort());
 await page.setContent('<!doctype html><html><body class="cc-design" data-frame39="sales"><header id="top"></header><div id="sub"></div><main id="view"></main><div id="sheet" hidden></div></body></html>');
 for(const name of ['styles.css','cc-ui/core.css','cc-ui/design39.css'])await page.addStyleTag({content:read(name,dir)});
 await page.evaluate(fake=>{
  const values=new Map([['salesPage31','followups']]),e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rows=v=>Array.isArray(v)?v:Object.entries(v?.docs||{}).filter(([k])=>!k.startsWith('_')).map(([id,r])=>({...r,id}));
  Object.assign(window,{__fake:fake,__errors:[],__reads:[],__values:values,__sub:'construction',esc:e,view:document.getElementById('view'),cur:{tab:'sales'},sub:()=>__sub,
   store:{get:(k,f)=>values.has(k)?values.get(k):f,set:(k,v)=>values.set(k,v)},BADGE:{},mem:{},C:{paths:{boards:'B'}},ROOT:'R',W:{},X:{fu:async()=>{}},V:{service_callbacks:async()=>'',command_todo:async()=>'',sales_act:async()=>'',service_agreements:async()=>'',service_quotes:async()=>''},TABS:{sales:[],service:[]},subsOf:()=>[],home18:(a,b)=>[a,b],CCHomes18:{},CCTeamConfigure24(){},
   CCProfiles:{epoch:1,email:'tcm@omnimechusa.com',cacheKey:'fixture-owner',profile:{name:'Tom',role:'owner',finance:true},roles:{},owner:()=>true,stable(){},allowedTab:()=>true,filter:r=>r},
   L:{bids:async()=>{__reads.push('bids');return fake.bids;},followups:async()=>{__reads.push('followups');return fake.followups;},chats:async()=>({chats:fake.mail.map((m,i)=>['chat'+i,m.subject])})},
   data:(k,load)=>load(),g:async url=>({value:url.includes('sentitems')?fake.mail:[]}),utc:s=>s,docsOf:rows,dbLoad:async(k,c)=>c==='followups'?fake.followups:c==='bids'?fake.bids:c==='crm'?fake.crm:{docs:{}},dbWrite:async()=>{},loadSunk:async()=>{},isSunk:k=>k==='bid_b3',sinkBtn:k=>'<button data-x="sink" data-id="'+k+'">Hide</button>',
   todayYMD:()=>'2026-12-29',daysUntil:d=>(Date.parse(d)-Date.parse('2026-12-29'))/864e5,dayS:s=>s||'',dts:s=>s||'',when:s=>s||'',m$:n=>String(n??''),kmoney:n=>String(n),money:n=>String(n),kpi:(n,t)=>'<div class="kpi"><strong>'+e(n)+'</strong><small>'+e(t)+'</small></div>',staleNote:()=>'',tbl:()=>'',lanes:(items,empty)=>items.map(x=>x.h).join('')||'<div class="empty">'+e(empty)+'</div>',
   leadDrawer18:(k,h)=>h,toast(){},sheet(){},render:async()=>{view.innerHTML=await V['sales_'+__sub]();},tomSignature:{load:async()=>'<p>Fixture signature</p>'},CCTeamData24:{signature:async()=>''},CCSignature:{company:s=>s,preview:s=>s},CCError24:e=>e.message,boardNavigation:{},
   spJSON:async name=>{__reads.push(name);if(name.endsWith('finder.json'))return fake.finder;if(name.endsWith('finder-state.json'))return {};throw Object.assign(Error('Missing fixture'),{status:404});},CCOwnerRequests27:{update:()=>{throw Error('No writes');}},
   boardRead18:async name=>name==='maint/service-jobs.json'?fake.jobs:name==='maint/quotes.json'?fake.jobs:[],CCMaint:{docs:rows},CCService31:{noLeads:h=>h},fact18:(k,v)=>v?'<div class="s"><b>'+e(k)+':</b> '+e(v)+'</div>':'',source1204:(u,t)=>u?'<a class="btn" href="'+e(u)+'">'+e(t)+'</a>':'',quoteDate18:r=>r.sentDate,
   trip18:()=>'',maint18:async()=>({trips:[]}),metricSections18:async()=>({service:''}),safe18:async()=>'',split18:(a,b)=>a+b,fold18:(id,t,h)=>'<details data-list18="'+id+'"><summary>'+t+'</summary><div class="list-body18">'+h+'</div></details>'});
  window.__long=[];new PerformanceObserver(list=>__long.push(...list.getEntries().map(x=>({start:x.startTime,duration:x.duration})))).observe({type:'longtask',buffered:true});
 },fake);
 for(const name of ['cc-ui/core.js','lib/sales31.js'])await page.addScriptTag({content:read(name,dir)});
 await page.evaluate(()=>{CCUI.salesTiming=async()=>'';});
 await page.addScriptTag({content:take(read('app4.js',dir),"'use strict';",'/* ================= FINANCE')});
 // The real repair-card owner; native embedded jobboard and metrics are faked independently.
 await page.addScriptTag({content:take(read('app18.js',dir),'V.service_jobs=async()=>{const m=','W.service_jobs=wire18')});
 await page.evaluate(()=>{
  window.liveBidFolders12=async()=>{const rows=docsOf(__fake.bids);return {hold:rows.filter(r=>r.section==='on_hold'),maybe:rows.filter(r=>r.section==='active'),chatFor:()=>''};};
  window.owner=()=>true;window.err=e=>'<p>'+e.message+'</p>';window.fold=(id,t,h)=>'<details open><summary>'+t+'</summary>'+h+'</details>';
  window.salesActions24=async()=>{const records=docsOf(__fake.bids),followRecords=docsOf(__fake.followups).filter(r=>r.status==='due');return {records,followRecords,decisions:[],rows:[...records,...followRecords]};};
 });
 await page.addScriptTag({content:read('app8.js',dir).slice(read('app8.js',dir).indexOf('function bidDispositionCard12('))});
 await page.addScriptTag({content:take(read('app24.js',dir),' V.sales_act=async()=>{',' V.command_today=')});
 await page.addScriptTag({content:read('app31-sales.js',dir)});await page.addScriptTag({content:read('lib/project-finder.js',dir)});
 // Extract through the exact next owner boundary (comments vary between releases).
 if(!await page.evaluate(()=>!!V.sales_service)){
  const service=read('app34.js',dir),start=service.indexOf('/* Keep the original Sales controls'),end=service.indexOf('\n})();',start)+6;
  await page.addScriptTag({content:service.slice(start,end)});
 }
 await page.addScriptTag({content:take(read('app35.js',dir),'/* Shared board treatment.','/* Closeout facts')});
 await page.addScriptTag({content:read('cc-ui/board.js',dir)});
 const design=read('cc-ui/design39.js',dir);
 await page.addScriptTag({content:'(()=>{const ui=CCUI,all=(p,s)=>[...p.querySelectorAll(s)];'+take(design,' function dateLabel(',' function command(){')+'ui.salesPolish68=r=>{cards(r);words(r)};})();'});
 if(eager)await page.evaluate(()=>{CCUI.salesCards68=(rows,draw,empty='')=>rows.map(draw).join('')||empty;});
 return {page,errors};
}
async function measure(page,route){
 return page.evaluate(async route=>{
  __sub=route[0];__values.set(route[0]==='service'?'salesServicePage55':'salesPage31',route[1]);__reads.length=0;
  const start=performance.now();await render();CCBoard35.polish();CCUI.frames();CCUI.salesPolish68(view);CCUI.frameCards(view);
  await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
  return {start,usable:performance.now()-start};
 },route);
}
async function finish(page){
 await page.evaluate(()=>{for(const d of view.querySelectorAll('details'))d.open=true;CCUI.resumeSales68?.();});
 await page.waitForFunction(()=>![...view.querySelectorAll('template[data-sales-list68]')].some(n=>!n.closest('details:not([open])')),{},{timeout:60000});
 // Drain the older 40-card lazy-framing mechanism for a complete census.
 for(let i=0;i<40;i++){
  const pending=await page.evaluate(()=>{const anchors=[...view.querySelectorAll('.list-more55:not([hidden])')];for(const n of anchors)n.scrollIntoView();return anchors.length;});
  if(!pending)break;await page.waitForTimeout(30);await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(30);
 }
 await page.waitForTimeout(30);
 return page.evaluate(()=>{
  const sorted=a=>a.sort(),cards=[...view.querySelectorAll('.card:not(.kpi)')];
  return {fields:sorted([...view.querySelectorAll('input,textarea,select')].map(n=>JSON.stringify([n.type,n.dataset.id||'',n.value]))),cards:cards.length,titles:sorted(cards.map(c=>c.querySelector('.card-title53,.t,h3')?.textContent.trim()||'')),actions:sorted([...view.querySelectorAll('button[data-x],a.btn')].map(b=>JSON.stringify([b.dataset.x||'',b.dataset.id||'',b.dataset.a||'',b.getAttribute('href')||'',b.dataset.kind||'']))),filters:[...view.querySelectorAll('.seg button')].map(b=>b.textContent.trim()),counts:[...view.querySelectorAll('.kpi,.tile38')].map(n=>n.textContent.trim())};
 });
}
(async()=>{const browser=await chromium.launch();try{
 for(const width of [1440,390]){
  const after=await setup(browser,width,root,false),before=await setup(browser,width,beforeRoot||root,!beforeRoot);
  for(const route of [['act',''],['construction','followups'],['construction','mightbid'],['construction','due'],['construction','submitted'],['construction','hold'],['construction','finder'],['service','followups'],['service','active'],['service','jobs'],['service','agreements'],['service','submitted'],['service','lost']]){
   const a=await measure(after.page,route),b=await measure(before.page,route);
   if(route[1]==='finder')assert.equal(await after.page.evaluate(()=>__reads.some(r=>r==='followups'||r==='bids')),false,'Finder never renders another Sales sub-page');
   const ac=await finish(after.page),bc=await finish(before.page);assert.deepEqual(ac,bc,'full census '+width+' '+route);
   const longest=await after.page.evaluate(start=>Math.max(0,...__long.filter(x=>x.start>=start).map(x=>x.duration)),a.start);
   console.log(JSON.stringify({width,route:route.join('/'),beforeKind:beforeRoot?'previous checkout':'eager reference',beforeUsableMs:Math.round(b.usable),afterUsableMs:Math.round(a.usable),afterLongestTaskMs:Math.round(longest),cards:ac.cards,actions:ac.actions.length}));
   assert(a.usable<=1500,'Sales usable within 1.5s');assert(longest<=1500,'No Sales task holds the page for long');
  }
  await measure(after.page,['construction','followups']);await measure(after.page,['construction','finder']);
  await finish(after.page);assert.equal(await after.page.locator('[data-followup31]').count(),0,'old list cannot append into new route');
  await after.page.evaluate(()=>X.finderMore64({id:'emails'}));await finish(after.page);assert.equal(await after.page.locator('[data-finder-email64]').count(),36,'Show more retains every email');
  assert.deepEqual(after.errors,[]);assert.deepEqual(before.errors,[]);await after.page.close();await before.page.close();
 }
 // Indexed signal matching retains original word boundaries, first-match preference and title fallback.
 const page=await browser.newPage();await page.evaluate(()=>{window.L={bids:async()=>({docs:{}})};window.V={};window.X={};window.data=()=>{};});
 const src=read('app4.js');await page.addScriptTag({content:take(src,'const SENT_STOP','\n{ const bids0')});
 const result=await page.evaluate(()=>{const bids=[{section:'active',title:'Alpha beta'},{section:'active',title:'alpha'},{section:'active',title:'none'}];markSent(bids,[{text:'alpha_beta'},{text:'alpha beta first'},{text:'alpha beta second'}]);return bids.map(b=>b._sent?.text||'');});
 assert.deepEqual(result,['alpha beta first','alpha beta first','']);await page.close();
 console.log('R68 fake timings and complete Sales census passed.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
