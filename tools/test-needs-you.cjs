// Fake Needs You comparison. Pass a previous checkout for the before pictures.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const before=!!process.argv[2],root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const output=path.resolve(__dirname,'../docs/needs-you');
fs.mkdirSync(output,{recursive:true});
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'').replace(/\r/g,'');
const take=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j);};
const sales=read('app31-sales.js'),app=read('app24.js'),command=read('app34.js'),rail=read('app35.js');
const calls=take(sales,' function callCard(row){',' function emailCard(');
const daily=take(sales,' function dailyHtml(state){',' async function panel(');
const needs=take(command,'/* Command aggregates','/* Dispatch and warranty');
const sources=before?"window.CCSourceFailures60=()=>'';":take(app,' function sourceFailures60(',' window.CCError24=function(error)');
const jumps=take(rail,"(() => {\n  const nav=document.getElementById('sub');\n  const rail=document.createElement('aside');",'  const renderPage=render;')+'window.__buildJump60=buildNav;})();';
const results=take(read('app31-results.js'),' function section(title,list,done){',' function paint(){');
const paintResults=take(read('app31-results.js'),' function paint(){',' async function poll(){');
(async()=>{
 const browser=await chromium.launch();let count=0;
 try{for(const width of [1440,1024,390]){
  const page=await browser.newPage({viewport:{width,height:990},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://board.example')return route.abort();
   if(url.pathname.startsWith('/fonts/'))return route.fulfill({contentType:'font/woff2',body:fs.readFileSync(path.join(root,url.pathname.slice(1)))});
   return route.fulfill({contentType:'text/html',body:'<!doctype html><html data-theme="dark"><body class="cc-design" data-frame39="command" data-cc-section="command"><header id="top"></header><nav id="sub"></nav><main id="view"></main><aside id="sheet" hidden></aside></body></html>'});
  });
  await page.goto('https://board.example/');
  for(const [,f] of read('index.html').matchAll(/<link rel="stylesheet" href="([^"?]+\.css)/g)) await page.addStyleTag({content:read(f)});
  await page.evaluate(()=>{
   window.esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
   window.view=document.getElementById('view');window.nav=document.getElementById('sub');window.X={};window.cur={tab:'command'};window.sub=()=> 'today';
   window.CCBoard35={frozen:()=>false};window.todayYMD=window.commandDay=()=> '2026-12-28';window.commandMD=v=>CCUI.shortDate(v);window.dts=v=>v;
   window.CCProfiles={epoch:1,cacheKey:'fake',owner:()=>true,allowedTab:()=>true,stable:()=>{}};
   window.store={get:(_,fallback)=>fallback};window.CCCommandCounts=(_,n)=>window.__count=n;
   window.main18=['command','construction','service','sales','finance','marketing','permits','hr','bonus'];
   window.names18=Object.fromEntries(main18.map(x=>[x,x[0].toUpperCase()+x.slice(1)]));window.subsOf=()=>[['act','Review']];
   window.dbLoad=async()=>({docs:{}});window.opsRead21=async()=>null;window.spJSON=async()=>null;window.boardRead18=async()=>null;window.board=p=>p;window.L={mgmt:async()=>[]};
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
  await page.evaluate(()=>{window.V={command_today:async()=>'<div class="stats38"><div class="tile38"><strong>10</strong><small>Calls today</small></div><div class="tile38"><strong>6</strong><small>Other decisions</small></div></div><div class="dashboard24" data-tasks="[]">'+CCSourceFailures60(__failures)+'</div>'};});
  await page.addScriptTag({content:needs+jumps});
  {
   await page.evaluate(async()=>{
    CCUI.suspendFrames(view,true);view.replaceChildren();
    const n=3;
    CCNeeds57.sources=Array.from({length:n},(_,i)=>Array.from({length:i%3+1},(_,j)=>({sec:main18[i+1],sub:'act',ref:i+'-'+j,t:'Project review '+i+' '+j,why:'Review or reply to Alex River',due:'2026-12-28'}))).flat();
    CCNeeds57.sources.push({sec:'bonus',sub:'act',ref:'also',t:'Fake reference',why:'New report needs review'});
    __state={epoch:1,model:{calls:Array.from({length:10},(_,i)=>({id:'call-'+i,person:['Avery Reed, then Kim','Ellis Carter','Morgan Hale','Jordan Green','Drew Lake','Robin West'][i]||'Taylor Fox',company:['Aspen','Bluebird','Cove','Delta','Evergreen','Fir'][i]||'Grove',phone:'2065550100 / 2065550101',covers:[{kind:'job',job:'Library renovation',note:'Confirm the start date'}],invoices:[],ask:'Is Tuesday still a good day to start?',opener:'Hi, I’m checking in on the library project.',status:'open'})),emails:[],counts:{emails:0},nextSteps:{near:'Make all calls',short:'Check next dates'}}};
    view.innerHTML=await V.command_today();
    window.__resultVisible={waiting:[{id:'result',title:'Check the schedule',message:'Review the fake result',at:'2026-12-28'}],done:[]};
    __paintResults60();__paintResults60();
    // cc-ui/board.js marks homogeneous card groups grid38 before shared sizing.
    for(const grid of view.querySelectorAll('.needs-areas60,.daily-calls52,.daily-emails52'))grid.classList.add('grid38');CCUI.suspendFrames(view,false);CCUI.frameCards(view,'needs');__buildJump60();
   });
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));

   if(process.env.CC_CAPTURE && width!==1024)await page.screenshot({path:path.join(output,(before?'before':'after')+'-'+width+'.png')});
   if(!before){
    const layout=await page.evaluate(()=>{
     const rect=n=>n.getBoundingClientRect(),grid=view.querySelector('.daily-calls52');
     const areas=[...view.querySelectorAll('.needs-area60')];
     const first=areas[0].querySelector('.needs-item57');
     return {
      columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      full:Math.abs(rect(view.querySelector('.needs-board34')).width-rect(view.querySelector('[data-call-today55]')).width)<2,
      order:areas.map(a=>a.dataset.sectionName60),due:[...first.querySelectorAll('.fact44')].filter(n=>/^Due /.test(n.textContent)).map(n=>n.textContent),
      overflow:document.documentElement.scrollWidth>innerWidth,
      current:document.querySelector('[aria-current=location] span')?.textContent
     };
    });
    assert.deepEqual(layout,{columns:width===1440?3:width===1024?2:1,full:true,order:['Sales','Service','Construction'],due:['Due Mon 12/28'],overflow:false,current:'Call today'});

    assert.equal(await page.locator('[data-jump-item35]').count(),4);
    assert.equal(await page.locator('[aria-current="location"]').count(),1);
    const icon=await page.locator('.needs-item57 .card-icon55').first().boundingBox();
    assert.equal(icon.width,icon.height,'Square action icon at '+width);
    assert.equal(await page.locator('.daily-call52:visible').count(),6);
    assert.equal(await page.locator('.calls-all60 summary').innerText(),'Show all 10');
    assert.equal(await page.locator('.call-person-rest60').first().evaluate(n=>getComputedStyle(n).borderTopStyle),'solid');
    await page.locator('.calls-all60 summary').click();
    assert.equal(await page.locator('.daily-call52:visible').count(),10);
    await page.addScriptTag({content:take(read('app.js'),'async function data(key,','/* ---------------- loaders')+take(app,' const errorAction27=X.error24;',' // R18 used to discard')});
    await page.locator('.needs-area60').first().evaluate(n=>n.scrollIntoView());
    await page.waitForFunction(()=>document.querySelector('[aria-current=location] span')?.textContent==='Sales',null,{timeout:3000});
    const result=await page.evaluate(async()=>{
     window.activeReads1204=new Set();window.sourceInflight27=new Map();
     window.when=()=> 'Earlier';CCProfiles.stable=(_,v)=>v;
     const at=new Date(2026,11,28,15,15).getTime();
     await data('bid',async()=>({saved:true}));
     const saved=await data('bid',async()=>{throw Object.assign(Error('offline'),{status:0});},0);
     mem.bid.failedRead60.failedAt60=at;
     const failures=['Wrap-up','To Do','Calendar','Email'].map((name,i)=>{
      mem[name]={};return {name,error:{sourceKey27:name,status:i===2?403:0,failedAt60:at+(i===3?60000:100)}};
     });
     mem.healthy={};routeReads1204.set('command_today',['healthy']);
     const board=view.querySelector('.needs-board34');
     board.insertAdjacentHTML('beforeend',CCSourceFailures60([...failures,failures[0]]));
     for(const fold of board.querySelectorAll('.band24-source-errors,[data-source-details60]'))fold.open=true;
     CCUI.frameCards(view);
     const cards=[...board.querySelectorAll('.source-batch60')];
     const retry=cards[0].querySelector('[data-action=retry]');
     await X.error24(retry.dataset,retry);
     const single=Object.keys(mem).filter(k=>mem[k].forceRefresh27);
     await X.retrySources60(cards[0].querySelector('[data-x=retrySources60]').dataset);
     const batch=Object.keys(mem).filter(k=>mem[k].forceRefresh27).sort();
     await data('bid',async()=>({saved:false}));
     const boxes=cards.map(n=>n.getBoundingClientRect());
     return {saved:saved.saved,single,batch,cleared:CCSourceFailures60([])==='',sizes:cards.map(c=>c.querySelectorAll('li').length),
      time:cards[0].innerText.includes('3 sources didn\'t refresh at 3:15 PM'),label:cards[0].innerText.includes('Bid board'),
      fit:boxes.every((r,i)=>!i||r.top>=boxes[i-1].bottom-1)&&document.documentElement.scrollWidth<=innerWidth};
    });
    assert.deepEqual(result,{saved:true,single:['Wrap-up'],batch:['To Do','Wrap-up','bid'],cleared:true,sizes:[3,1,1],time:true,label:true,fit:true});
    if(process.env.CC_PREVIEW){
     for(const [part,selector] of [['areas','.needs-areas60'],['sources','.band24-source-errors']]){
      await page.locator(selector).screenshot({path:path.join(process.env.CC_PREVIEW,part+width+'.png')});
     }
    }
    assert.equal(await page.evaluate(()=>{
     const cards=[...view.querySelectorAll('article')].filter(n=>n.offsetWidth);
     return cards.some((a,i)=>cards.slice(i+1).some(b=>{
      if(a.contains(b)||b.contains(a))return false;
      const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
      return x.bottom>y.top+1&&y.bottom>x.top+1&&x.right>y.left+1&&y.right>x.left+1;
     }));
    }),false,'Expanded cards overlap at '+width);
    const labels=await page.evaluate(()=>{
     cur.tab='service';
     view.innerHTML='<section><h2>Current <small>0</small></h2><article></article></section><section><h2>Visits</h2><article class="card"><article></article></article><details><summary>Show all</summary><article></article></details></section><section><h2>Done</h2><article></article></section>';
     __buildJump60();
     return CCJumpTargets60().map(({label,count})=>[label,count]);
    });
    assert.deepEqual(labels,[['Visits',1]]);
   }
   assert.deepEqual(errors,[]);
   count++;
  }
  await page.close();
 }
 }finally{await browser.close();}
 console.log(count+' comparisons');
})().catch(e=>{console.error(e);process.exitCode=1;});
