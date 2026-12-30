/* Round 60: fake actual-owner contracts. Host runs this; no live services. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'').replace(/\r/g,'');
const take=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j);};
const sales=read('app31-sales.js'),app=read('app24.js'),command=read('app34.js'),rail=read('app35.js');
const calls=take(sales,' function callCard(row){',' function emailCard(');
const daily=take(sales,' function dailyHtml(state){',' async function panel(');
const needs=take(command,'/* Command aggregates','/* Dispatch and warranty');
const sources=take(app,' function sourceFailures60(',' window.CCError24=function(error)');
const jumps=take(rail,"(() => {\n  const nav=document.getElementById('sub');\n  const rail=document.createElement('aside');",'  const renderPage=render;')+'window.__buildJump60=buildNav;})();';
const results=take(read('app31-results.js'),' function section(title,list,done){',' function paint(){');
const paintResults=take(read('app31-results.js'),' function paint(){',' async function poll(){');
const pkg=JSON.parse(read('package.json'));
assert.equal(pkg.version,'0.0.199','Round 60 does not change version');
assert(pkg.scripts['test:locked'].split(' && ').includes('node tools/locked/round60.cjs'));
assert.equal(pkg.scripts['test:locked'].split('node tools/locked/round60.cjs').length,2);
for(const id of [1,2,3,4])assert(read('RULES.md').includes('- R60-'+id+' |'));
(async()=>{
 const browser=await chromium.launch();let count=0;
 try{for(const width of [1440,1024,390])for(const theme of ['dark','light']){
  const page=await browser.newPage({viewport:{width,height:768},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://board.example')return route.abort();
   if(url.pathname.startsWith('/fonts/'))return route.fulfill({contentType:'font/woff2',body:fs.readFileSync(path.join(root,url.pathname.slice(1)))});
   return route.fulfill({contentType:'text/html',body:'<!doctype html><html data-theme="'+theme+'"><body class="cc-design" data-frame39="command" data-cc-section="command"><header id="top"></header><nav id="sub"></nav><main id="view"></main><aside id="sheet" hidden></aside></body></html>'});
  });
  await page.goto('https://board.example/');
  for(const f of ['styles.css','round24.css','round31.css','round34.css','round35.css','round37.css','cc-ui/core.css','cc-ui/design39.css'])await page.addStyleTag({content:read(f)});
  await page.evaluate(()=>{
   window.esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
   window.view=document.getElementById('view');window.nav=document.getElementById('sub');window.X={};window.cur={tab:'command'};window.sub=()=> 'today';
   window.CCBoard35={frozen:()=>false};window.todayYMD=window.commandDay=()=> '2026-12-28';window.commandMD=v=>CCUI.shortDate(v);window.dts=v=>v;
   window.CCProfiles={epoch:1,cacheKey:'fake',owner:()=>true,allowedTab:()=>true,stable:()=>{}};
   window.store={get:(_,fallback)=>fallback};window.CCCommandCounts=(_,n)=>window.__count=n;
   window.main18=['command','construction','service','sales','finance','marketing','permits','hr','bonus'];
   window.names18=Object.fromEntries(main18.map(x=>[x,x[0].toUpperCase()+x.slice(1)]));window.subsOf=()=>[['act','Review']];
   window.dbLoad=async(_,col)=>({docs:col==='command-cleared'&&window.__scenario==='all'?{history:{title:'Fake completed item',reason:'Cleared'}}:{}});window.opsRead21=async()=>null;window.spJSON=async()=>null;window.boardRead18=async()=>null;window.board=p=>p;window.L={mgmt:async()=>[]};
   window.sunkKey=x=>x;window.days1204=x=>x;window.render=async()=>{window.__retried=(window.__retried||0)+1;};
   window.mem={};window.errorId=0;window.errors=new Map();window.routeReads1204=new Map();window.sourceBackoff27=new Map();window.dfmt=v=>String(v);
   window.button=(label,x,extra)=>'<button class="btn" data-x="'+x+'" '+extra+'>'+esc(label)+'</button>';
   window.CCNeeds57={sources:[],commit:r=>window.__mine=r};
   window.CCDailySales52={callBoard:()=>true,covered:()=>new Set(),load:async()=>window.__state,panel:async state=>window.__daily(state)};
   window.P={phone:s=>{const n=String(s||'').replace(/\D/g,'');return /^\d{10}$/.test(n)?n:'';},callDone:r=>r.status==='done'};
   window.CCSalesPolicy31=P;window.canEdit=()=>true;window.dailyFollowups=new Map();window.dailyBids=new Map();window.money=()=> 'Synthetic value';window.callBoard=()=>true;window.tomBoard=()=>true;
   window.dailyButton=(x,id,label,extra='')=>'<button class="btn" data-x="'+x+'" data-id="'+id+'" '+extra+'>'+label+'</button>';
   window.emailCard=()=>'';window.__failures=[];window.can=()=>true;window.who=()=> 'fake';window.records=new Map();window.Core={visible:()=>window.__resultVisible};
  });
  await page.addScriptTag({content:read('lib/layout21.js')});
  await page.addScriptTag({content:read('cc-ui/core.js')});
  await page.addScriptTag({content:sources+calls+daily+'window.__daily=dailyHtml;'+results+paintResults+'window.__resultSection=section;window.__paintResults60=paint;'});
  await page.evaluate(()=>{window.V={command_today:async()=>'<div class="stats38"><div class="tile38"><strong>0</strong><small>Fake total</small></div><div class="tile38"><strong>0</strong><small>Fake longer tile caption</small></div></div><div class="dashboard24" data-tasks="[]">'+CCSourceFailures60(__failures)+'</div>'};});
  await page.addScriptTag({content:needs+jumps});
  for(const scenario of ['nothing','one','all','ten calls','one source','15 sources','long names']){
   await page.evaluate(async scenario=>{
    window.__scenario=scenario;CCUI.suspendFrames(view,true);view.replaceChildren();
    const n=scenario==='nothing'?0:scenario==='one'?1:scenario==='all'?7:3;
    CCNeeds57.sources=Array.from({length:n},(_,i)=>Array.from({length:i%3+1},(_,j)=>({sec:main18[i+1],sub:'act',ref:i+'-'+j,t:'Fake review '+i+' '+j,why:'Review or reply to Fake Person',due:'2026-12-28'}))).flat();
    CCNeeds57.sources.push({sec:'bonus',sub:'act',ref:'also',t:'Fake reference',why:'New report needs review'});
    const fail=scenario==='one source'?1:scenario==='15 sources'?15:0;
    __failures=Array.from({length:fail},(_,i)=>({name:['Wrap-up','To Do','Bid board'][i%3]+' '+i,error:{status:0,sourceKey27:'source-'+i,requestPath:'https://fake.invalid/source-'+i,lastGoodAt27:'2026-12-28T14:00:00Z'}}));
    __state={epoch:1,model:{calls:Array.from({length:scenario==='ten calls'||scenario==='long names'?10:0},(_,i)=>({id:'call-'+i,person:scenario==='long names'?'Alexandra Extremely Long Family Name, then Another Person (office)':'Fake Person',company:'Synthetic Company',phone:'206-555-0100 (cell) / 206-555-0101 (Another Person)',covers:[{kind:'job',job:'Fake project',note:'Ask about the next step'}],invoices:[],ask:'Ask what is coming.',opener:'Hello. These spoken words stay together.',status:'open'})),emails:[],counts:{emails:0},nextSteps:{near:'Make all calls',short:'Check next dates'}}};
    view.innerHTML=await V.command_today();
    if(__resultSection('Done',[],true)!=='')throw Error('Empty Done fold');
    window.__resultVisible={waiting:[{id:'result',title:'Fake result',message:'Review the fake result',at:'2026-12-28'}],done:scenario==='all'?[{id:'done',title:'Fake done result',message:'Fake completion',at:'2026-12-28'}]:[]};
    __paintResults60();__paintResults60();
    // cc-ui/board.js marks homogeneous card groups grid38 before shared sizing.
    for(const grid of view.querySelectorAll('.needs-areas60,.daily-calls52,.daily-emails52'))grid.classList.add('grid38');CCUI.suspendFrames(view,false);CCUI.frameCards(view,'needs');__buildJump60();
   },scenario);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const state=await page.evaluate(()=>{
    const rect=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom,right:r.right};};
    const visible=n=>!!n.getClientRects().length&&!n.closest('details:not([open])');
    const areas=[...view.querySelectorAll('.needs-area60')];
    const cards=[...view.querySelectorAll('article')].filter(visible);
    const overlap=[];for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){if(cards[i].contains(cards[j])||cards[j].contains(cards[i])||cards[i].closest('.dashboard-scroll24')!==cards[j].closest('.dashboard-scroll24'))continue;const a=rect(cards[i]),b=rect(cards[j]);if(a.x<b.right-1&&b.x<a.right-1&&a.y<b.b-1&&b.y<a.b-1)overlap.push([i,j]);}
    const call=view.querySelector('[data-call-today55]'),steps=view.querySelector('[data-next-steps56]'),grid=call.querySelector('.daily-calls52');
    return {overlap,sideways:document.documentElement.scrollWidth>innerWidth+1,areas:areas.map(n=>({count:+n.dataset.needsCount57,...rect(n)})),calls:[...grid.children].filter(n=>n.tagName==='ARTICLE').length,columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,
     squeezed:(()=>{const box=view.querySelector('.needs-area60>.dashboard-scroll24');if(!box)return[];box.classList.add('grid38');CCUI.balanceCards(view);return getComputedStyle(box).display==='flex'?[...view.querySelectorAll('.needs-area60 .needs-item57')]:[box,box];})().filter(n=>n.matches('.dashboard-scroll24')||n.scrollHeight>n.clientHeight+3).length,boxes:[...view.querySelectorAll('.needs-area60,.calls-panel55')].map(n=>rect(n).h),showAll:[...view.querySelectorAll('.needs-board34 summary')].filter(n=>n.getClientRects().length&&/^Show all/.test(n.textContent)).length,areaColumns:view.querySelector('.needs-areas60')?getComputedStyle(view.querySelector('.needs-areas60')).gridTemplateColumns.split(' ').length:0,
     tileHeights:[...view.querySelectorAll('.stats38>.tile38')].map(n=>rect(n).h),spoken:[...view.querySelectorAll('.call-spoken60')].every(n=>!n.querySelector('.facts44,.note54')),full:Math.abs(rect(call).w-rect(view.querySelector('.needs-board34')).w)<2,stepsBefore:rect(steps).b<=rect(call).y,
     scroll:getComputedStyle(call.querySelector('.dashboard-scroll24')).overflowY,sourceCards:view.querySelectorAll('.source-batch60').length,sourceClosed:[...view.querySelectorAll('.band24-source-errors,[data-source-details60]')].every(n=>!n.open),
     idleClosed:!view.querySelector('.needs-nothing60')?.open,title:view.querySelector('.daily-call52 h3')?.textContent,phones:view.querySelectorAll('.daily-call52:first-child a[href^="tel:"]').length,
     urlsOutsideDetails:[...view.querySelectorAll('.source-batch60 *')].filter(n=>!n.closest('[data-source-details60]')&&!n.querySelector('[data-source-details60]')).some(n=>/https?:/.test(n.textContent)),sourceRows:view.querySelectorAll('[data-source-details60] li').length,count:__count,expected:__mine.length,rail:[...document.querySelectorAll('[data-jump-item35]')].map(n=>({label:n.firstElementChild.textContent,badge:n.querySelector('.jump-count60')?.textContent})),
     railScroll:document.querySelector('.jump-list35')?.scrollHeight>document.querySelector('.jump-list35')?.clientHeight+1,
     doneFolds:view.querySelectorAll('.done-results31,.needs-done60').length,phoneNames:[...view.querySelectorAll('.daily-call52:first-child a[href^="tel:"]')].map(n=>n.textContent),plain:[...view.querySelectorAll('.needs-item57 p')].filter(n=>!n.matches('.note54')&&!n.querySelector('.fact44')).length};
   });
   const label=[width,theme,scenario].join(' ');
   assert.deepEqual(state.overlap,[],label+' cards overlap');assert(!state.sideways,label+' sideways scroll');
   assert(state.tileHeights.every(h=>Math.abs(h-state.tileHeights[0])<2),label+' equal number tiles');assert(state.spoken,label+' spoken words stay in one box');assert(state.full&&state.stepsBefore,label+' R60-1 full calls and slim steps order');assert.equal(state.scroll,'auto',label+' R60-6 long lists scroll inside the box');assert(state.boxes.every(h=>Math.abs(h-state.boxes[0])<2),label+' R60-6 every box is the same height');assert.equal(state.squeezed,0,label+' no card squeezed over the next one');assert.equal(state.showAll,0,label+' R60-6 no Show all fold');
   assert(state.areas.every(a=>a.count>0),label+' no empty area card');assert.deepEqual(state.areas.map(a=>a.count),state.areas.map(a=>a.count).sort((a,b)=>b-a),label+' waiting first');
   if(state.areas.length){assert.equal(state.areaColumns,width>=1200?3:width>760?2:1,label+' R60-6 three, two or one box across');assert(state.areas.every(a=>Math.abs(a.w-state.areas[0].w)<2),label+' R60-6 no box stretched to fill a row');}
   if(scenario==='ten calls'||scenario==='long names'){assert.equal(state.calls,10,label+' every call in the box');assert.equal(state.columns,width>=1440?3:width>=900?2:1,label+' 3/2/1 calls');assert(state.phones>=2,label+' named tap phone bubbles');assert.match(state.phoneNames[1],/^Another Person /,label+' R60-7 a number keeps its own name');}
   if(scenario==='long names')assert.equal(state.title,'Alexandra Extremely Long Family Name · Synthetic Company',label+' R60-2 one person title');
   assert.equal(state.doneFolds,scenario==='all'?1:0,label+' one nonempty Done fold');assert.equal(state.plain,0,label+' R60-2 shared bubbles');assert(state.idleClosed,label+' Nothing waiting closed');
   assert(!state.railScroll,label+' R60-3 no second scroll');assert(state.rail.every(r=>r.badge&&!/Show all|Also open|Done|Nothing waiting/.test(r.label)),label+' section-only counted rail');
   assert.equal(state.sourceCards,/source/.test(scenario)?1:0,label+' R60-4 one warning');assert(state.sourceClosed,label+' closed source folds');assert(!state.urlsOutsideDetails,label+' source URLs stay in Details');assert.equal(state.sourceRows,scenario==='one source'?1:scenario==='15 sources'?15:0,label+' every source listed');assert.equal(state.count,state.expected,label+' failures do not count');
   await page.evaluate(()=>{for(const fold of view.querySelectorAll('.calls-all60,.band24-source-errors,[data-source-details60],.results-box31'))fold.open=true;CCUI.frameCards(view);});
   const overflow=await page.evaluate(()=>[...view.querySelectorAll('.card-frame53')].filter(n=>n.getClientRects().length).some(n=>n.scrollHeight>n.clientHeight+3));assert(!overflow,label+' opened cards grow for content');
   count++;
  }
  // A successful refresh removes the warning; retry clears the failed source's backoff.
  await page.evaluate(async()=>{mem.fixture={};routeReads1204.set('command_today',['fixture']);sourceBackoff27.set('fake|fixture',1);await X.retrySources60();if(!mem.fixture.forceRefresh27||sourceBackoff27.has('fake|fixture'))throw Error('Retry all did not reset the source');if(CCSourceFailures60([])!=='')throw Error('Recovered sources retained warning');});
  assert.deepEqual(errors,[],width+' '+theme+' console errors');await page.close();
 }
 }finally{await browser.close();}
 console.log('Round 60: '+count+' fake actual-owner cases passed (R60-1 through R60-4).');
})().catch(e=>{console.error(e);process.exitCode=1;});
