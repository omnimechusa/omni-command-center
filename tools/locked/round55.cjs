/* Round 55 synthetic contract. Authored by worker; executed only by the host.
 * All browser traffic is routed at https://board.example/. No live data or writes.
 * Report, Forms, daily Sales and Service Sales cases execute their source owners.
 * Other routes exercise the shared card owner and do not certify live data. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const routes={command:['today','todo','email','work','personal','incidents'],construction:['week','todo','materials','field','visits','checkins','forms','timecards','closeout','warranty','kpis','metrics','review'],service:['dispatch','todo','materials','reports','maintenance','forms','timecards','callbacks','metrics','review'],sales:['act','construction','service'],marketing:['site','content','systems','ideas','reviews','leads'],finance:['score','cash','ar','collections','pl','plan','paymix','log'],permits:['permits','insp','review'],hr:['uniforms','tools'],bonus:['commissions','bonuses','managers'],ideas:['parking','others']};
const source17=read('app17.js'),source3=read('app3.js'),source5=read('app5.js'),source34=read('app34.js');
const between=(s,a,b)=>{assert(s.includes(a)&&s.includes(b),'owner markers');return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));};
const reports=between(source17,'function reportJob17(','V.service_reports=');
const media=between(source5,'function fieldMedia1204(','const fieldImages1204=');
const fieldStart=source3.indexOf('V.construction_field = async'),field=source3.slice(fieldStart,source3.indexOf('\n};',fieldStart)+3);
const forms=between(source3,'function formList(','X.openForms=');
const serviceSales=between(source34,'/* Keep the original Sales controls','/* Finance data comes');
const command=between(source34,'/* Command aggregates','/* Dispatch and warranty'),registry=between(read('app24.js'),' window.CCNeeds57=','\n let configured');
const version=JSON.parse(read('version.json')).version;assert.equal(version,195);
for(const [file,text]of [['lib/update25.js','const BUILD='+version],['cc/lib/ccv.js','VER="'+version+'"'],['sw.js',"const SHELL = 'omni-cc-v"+version+"'"],['app17.js','?v='+version],['tools/test-round25.cjs','assert.equal(current,'+version+')']])assert(read(file).includes(text),file+' release');
assert(read('package.json').includes('node tools/locked/round55.cjs'));
assert(read('index.html').includes('name="omni-shell-version" content="'+version+'"'));
assert(!read('sw.js').includes('client.navigate('),'no mid-read navigation');
assert(read('cc-ui/board.js').includes("'field','visits','checkins','forms','timecards'"));
const policy=require('../../lib/sales31.js');
const duplicates=[{id:'a',sp_name:'Fixture - Bid',due:'2026-12-23'},{id:'b',sp_name:'fixturebid',due:'2026-12-23'},{id:'c',sp_name:'Fixture Bid',due:'2026-12-24'}];
assert.deepEqual(policy.displayBids(duplicates).map(r=>r.id),['a','c']);assert.equal(duplicates.length,3);
const markdown='# Fixture heading\n\n**Bold answer**\n\n1. First\n2. Second\n\n- Dot\n\n> Quote\n\n```\nconst fixture = 1;\n```\n\n| Column | Result |\n| --- | --- |\n| Safe | Text |\n\n[Link](https://example.invalid/)\n\n<img src=x onerror="window.__unsafe=true">\n\nThis block is not supported on your current device yet.\nThe real answer between noise stays.\ntool_result: fixture metadata';
(async()=>{
 const browser=await chromium.launch();let opened=0;
 try{
  for(const width of [1440,1024,390])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='https://board.example')return route.abort();
    if(['/fonts/lexend-500.woff2','/fonts/lexend-600.woff2'].includes(url.pathname))return route.fulfill({contentType:'font/woff2',body:fs.readFileSync(path.join(root,url.pathname.slice(1)))});
    return route.fulfill({contentType:'text/html',body:'<!doctype html><html data-theme="'+theme+'"><body class="cc-design" data-frame39="construction"><nav id="sub"></nav><main id="view"></main><div id="sheet" hidden></div></body></html>'});
   });
   await page.goto('https://board.example/');
   for(const css of ['styles.css','round24.css','cc-ui/core.css','cc-ui/design39.css','cc-ui/email.css'])await page.addStyleTag({content:read(css)});
   await page.evaluate(()=>{
    const NativeDate=Date;window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:['2026-12-23T20:00:00Z']));}static now(){return +new NativeDate('2026-12-23T20:00:00Z');}};
    const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const values=new Map();window.__section='field';window.__reads=[];window.__writes=[];
    const profile={epoch:1,email:'tcm@omnimechusa.com',profile:{name:'Tom',role:'owner',finance:true},roles:{},owner(){return this.profile.role==='owner';},allowedTab:()=>true,filter:r=>r,stable(e){if(e!==this.epoch)throw Error('Changed account');},get cacheKey(){return this.email;}};
    const generic=async()=>'<article class="card"><h3>Fixture source list</h3></article>';
    Object.assign(window,{esc:escape,view:document.getElementById('view'),cur:{tab:'construction'},sub:()=>__section,store:{get:(k,f)=>values.has(k)?values.get(k):f,set:(k,v)=>values.set(k,v)},CCProfiles:profile,
     CCOwner22:{tom:'tcm@omnimechusa.com',boardIdentity:()=>CCProfiles.email},CCHomes18:{},C:{paths:{boards:'ROOT/boards'}},ROOT:'ROOT',mem:{},BADGE:{},W:{},X:{fu:async()=>{}},TABS:{sales:[],service:[]},subsOf:()=>[],home18:(a,b)=>[a,b],paintNav:()=>{},
     V:{sales_construction:generic,sales_followups:async()=>'',sales_act:async()=>'',sales_due:generic,sales_submitted:generic,sales_mightbid:generic,sales_hold:generic,service_jobs:generic,service_agreements:generic,service_quotes:generic,command_today:async()=>'<div class="dashboard24" data-tasks="[]"></div>'},
     sBidCard:r=>'<article class="card"><h3>'+escape(r.sp_name)+'</h3></article>',bName:r=>r.sp_name,fuCard:r=>'<article class="card"><h3>'+escape(r.job)+'</h3></article>',fuLists:rows=>({all:rows,due:[],up:[]}),fLive:()=>true,fDue:()=>true,
     todayYMD:()=> '2026-12-23',dts:v=>v,dayS:v=>v,CCError24:e=>escape(e.message),CCBadges27:{setCount:()=>{}},kpi:(n,t)=>'<div class="kpi"><b>'+n+'</b><small>'+t+'</small></div>',
     source1204:(u,t)=>u?'<a class="btn" href="'+escape(u)+'">'+escape(t)+'</a>':'',formsButton:()=>'',sheet:html=>{document.getElementById('sheet').innerHTML=html;document.getElementById('sheet').hidden=false;},money:()=> 'Private value',
     dbWrite:async()=>{throw Error('Unexpected write');},dbLoad:async()=>({docs:{}}),docsOf:d=>Object.values(d?.docs||{}),boardRead18:async file=>file==='service/report-photos.json'?{visits:{},checked:[]}:{docs:{}},
     reportForms:async()=>new Map(),fieldDropPhotos1204:async()=>[],noIssues:r=>r.text==='No issues',missing:()=>false,
     days1204:(s,n)=>{const d=new Date(s+'T12:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);},
     CCMaint:{docs:x=>Array.isArray(x)?x:Object.values(x?.docs||{})},quoteDate18:r=>r.sentDate||'',fact18:(label,value)=>value?'<div class="s"><b>'+escape(label)+'</b> '+escape(value)+'</div>':'',CCService31:{noLeads:s=>s},
     leadDrawer18:(_,html)=>html,tomSignature:{load:async()=>'<p>Fixture signature</p>'},CCSignature:{preview:s=>s},CCCommandCounts:()=>{},commandDay:()=> '2026-12-23',commandMD:v=>v,commandEvent:()=>'',main18:['command','sales'],names18:{command:'Command',sales:'Sales'},
     render:async()=>{},toast:()=>{},spJSON:async p=>{__reads.push(p);return structuredClone(__files[p]);},opsRead21:async()=>null,board:p=>p,L:{followups:async()=>({docs:{}}),bids:async()=>({docs:{}}),checkins:async()=>[],mgmt:async()=>[]}});
    const rows=Array.from({length:600},(_,i)=>({id:'fixture-'+i,date:i===599?'':'2026-12-'+String(23-i%20).padStart(2,'0'),author:'Fixture person',customer:'Fixture customer',department:'Construction',jobId:'job-'+i,job_no:'fixture-'+i,jobNumber:'fixture-'+i,job:'Fixture job '+i,text:i===0?'Fixture note. '.repeat(100):'Fixture note.'}));
    window.__index={jobs:rows.map(r=>({jobId:r.jobId,jobNumber:r.jobNumber,property:r.job,customer:r.customer,department:r.department,jobType:'construction',reportIds:[r.id]})),reports:rows};
    L.followups=async()=>({docs:Object.fromEntries(rows.map(row=>[row.id,{id:row.id,job:row.job,estimator:'Tom',status:'waiting',sent_date:row.date}]))});L.field=async()=>({reports:rows,updatedAt:'2026-12-23'});L.serviceIndex17=async()=>structuredClone(__index);
    window.__formGroups=new Map(rows.map((r,i)=>[r.jobNumber,{id:r.jobId,number:r.jobNumber,label:r.job,kind:i%2?'service':'maintenance',forms:[{id:'form-'+i,date:r.date,name:'Fixture form',status:'Submitted',tech:r.author,answers:[]}],kpis:[]}]));
    window.__files={'ROOT/boards/proposal/outreach.json':{schemaVersion:1,day:'2026-12-23',byPerson:{Tom:{calls:[{id:'call-open',person:'Fixture person',company:'Fixture company',phone:'2065550100',pastDue:true,covers:[{job:'Fixture bid',followupId:'fixture'}],status:'open'},{id:'call-done',person:'Finished fixture',company:'Fixture company',covers:[],status:'done'}],emails:[]}}},'ROOT/assistant/money-list.json':{schemaVersion:1,day:'2026-12-23',calls:[{id:'call-open',open:[{kind:'invoice',ref:'Private fixture',name:'Synthetic invoice',due:'2026-10-01'}]}],emails:[]}};
   });
   for(const js of ['cc-ui/core.js','lib/chat-history.js','lib/sales31.js','lib/layout21.js','app31-sales.js'])await page.addScriptTag({content:read(js)});
   await page.addScriptTag({content:media+'\n'+reports+'\n'+field+'\n'+forms+'\n'+serviceSales+'\n'+registry+'\n'+command});
   await page.evaluate(()=>{CCUI.salesTiming=async()=>'';});
   const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   await page.evaluate(()=>{window.__long=[];new PerformanceObserver(list=>__long.push(...list.getEntries().map(e=>({start:e.startTime,ms:e.duration})))).observe({type:'longtask',buffered:true});});
   for(const [area,sections]of Object.entries(routes))for(const section of sections){
    const result=await page.evaluate(async({area,section,markdown})=>{
     history.replaceState(null,'','/?tab='+area+'&sub='+section);cur.tab=area;window.__section=section;document.body.dataset.frame39=area;CCUI.suspendFrames(view,true);view.replaceChildren();
     const start=performance.now();let actual=false;
     if(area==='construction'&&section==='field'){view.innerHTML=await V.construction_field();actual=true;}
     else if(area==='construction'&&section==='visits'||area==='service'&&['reports','maintenance'].includes(section)){
      const kind=area==='construction'?'construction':section==='maintenance'?'maintenance':'service';__index.jobs.forEach(j=>j.jobType=kind);view.innerHTML=await visitReports17(kind);actual=true;
     }else if(['construction','service'].includes(area)&&section==='forms'){
      const before=reportForms;reportForms=async()=>structuredClone(__formGroups);view.innerHTML=await formsView(area==='construction');reportForms=before;actual=true;
     }else if(area==='command'&&section==='today'){view.innerHTML=await V.command_today();actual=true;}
     else if(area==='sales'){
      // Service cases retain every list. Six submenu choices are opened below.
      boardRead18=async file=>file.includes('pipeline')?{docs:{},folders:{}}:{docs:Object.fromEntries(__index.reports.map((r,i)=>[r.id,{...r,name:r.job,status:i%4===0?'Sold':i%4===1?'Sent':i%4===2?'Lost':'Draft',sentDate:r.date}]))};
      view.innerHTML=await V['sales_'+section]();CCSales31.submenu();actual=true;
     }else {
      // Shared-owner coverage. This deliberately makes no claim about these complete route renderers.
      view.innerHTML='<div class="stats38">'+CCUI.StatTile(600,'Fixture count')+'</div><div class="grid38">'+Array.from({length:600},(_,i)=>CCUI.ItemCard({title:'Fixture job '+i,job:'fixture-'+i,date:i===599?'':'2026-12-'+String(23-i%20).padStart(2,'0'),person:'Fixture person',customer:'Fixture customer',department:area,status:i?'On track':'Failed',body:'<p>Fixture note '+i+'</p>',actions:'<button data-x="fixture-open">Open visit report</button><button>Ask Claude</button><button>Dismiss</button><button>Snooze</button><button>Open Source</button>'})).join('')+'</div>';
     }
     if(area==='command'&&['work','personal'].includes(section)){view.querySelector('.card')?.append(CCChatHistory.renderText(markdown));}
     CCUI.suspendFrames(view,false);CCUI.frameCards(view,['field','visits','reports','maintenance'].includes(section)?'report':'standard');
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const cards=[...view.querySelectorAll('.card-frame53')].filter(c=>!c.closest('details:not([open])'));
     const headers=cards.map(c=>[...c.querySelectorAll(':scope>.card-header55>.header-facts55>[data-header55]')].map(n=>n.dataset.header55));
     const end=performance.now();return {actual,ms:end-start,start,end,cards:cards.length,headers,overflow:document.documentElement.scrollWidth>innerWidth+1,
      badFoot:cards.some(c=>c.querySelectorAll(':scope>.card-footer53').length!==1||c.querySelector('.card-notes53 .acts')),
      nested:!!view.querySelector('.fact44 .fact44'),tilePhoto:!!view.querySelector('.stats38 .photo-box53'),outsidePhoto:!!view.querySelector('.card-notes53>img,.card-notes53>button>img'),
      dates:cards.map(c=>c.querySelector('[data-date55]')?.dataset.date55||c.dataset.reportDay35||'').filter(Boolean)};
    },{area,section,markdown});
    const label=width+' '+theme+' '+area+'/'+section;
    assert(!result.overflow,label+' overflow');assert(!result.badFoot,label+' one footer');assert(!result.nested,label+' nested bubbles');assert(!result.tilePhoto,label+' photo on tile');assert(!result.outsidePhoto,label+' photo in notes');
    for(const order of result.headers)assert.deepEqual(order,[...order].sort((a,b)=>['date','person','customer','department'].indexOf(a)-['date','person','customer','department'].indexOf(b)),label+' header order');
    assert.deepEqual(result.dates,[...result.dates].sort().reverse(),label+' newest first');
    assert(result.ms<1500,label+' finished paint '+result.ms+'ms');
    await page.waitForTimeout(0);
    const longest=await page.evaluate(({start,end})=>Math.max(0,...__long.filter(e=>e.start>=start&&e.start<=end).map(e=>e.ms)),result);
    assert(longest<=300,label+' long task '+longest+'ms');
    if(area==='command'&&section==='today'){
     assert.equal(await page.locator('.needs-board34>:first-child [data-call-today55]').count(),1);assert.match(await page.locator('.needs-board34>:first-child [data-next-steps56]').innerText(),/Make all calls/);
     /* R60-1 replaced the one-column card: calls run the full width, Next steps sits above them. */
     {const read=()=>page.evaluate(()=>{const c=document.querySelector('[data-call-today55]').getBoundingClientRect(),n=document.querySelector('[data-next-steps56]').getBoundingClientRect(),b=document.querySelector('.needs-board34').getBoundingClientRect();return [n.bottom-c.top,c.width-b.width];});let g=await read();for(let i=0;i<20&&!(g[0]<=1&&Math.abs(g[1])<3);i++){await page.waitForTimeout(100);g=await read();}assert(g[0]<=1&&Math.abs(g[1])<3,label+' Next steps above full-width calls '+g+' '+(await page.evaluate(()=>{const o=[];let n=document.querySelector('[data-call-today55]');while(n&&n!==document.body){const c=getComputedStyle(n),r=n.getBoundingClientRect();o.push([n.id||n.className.slice(0,40),r.x,r.width,n.scrollWidth,c.display,c.width,c.minWidth,c.maxWidth,c.transform,c.zoom].join('|'));n=n.parentElement;}return o.join(' // ');})));}
     assert.equal(await page.locator('[data-email-today55]').getAttribute('open'),null);
     assert.equal(await page.locator('.daily-calls52 [href="tel:2065550100"]').count(),1);
     assert.match(await page.locator('[data-call-today55]').innerText(),/Follow-up/);assert.match(await page.locator('[data-call-today55]').innerText(),/Collections/);
    }
    if(area==='sales'){assert.equal(await page.locator('#view [data-call-today55],#view [data-daily-summary52]').count(),0);assert.equal(await page.locator('#sub #sales-subnav55').count(),['construction','service'].includes(section)?1:0);assert.equal(await page.locator('#view .sales-pages31').count(),0);}
    if(area==='service'&&section==='forms'){assert.equal(await page.locator('.service-forms55').count(),1);assert.equal(await page.locator('.forms-columns').count(),0);}
    if(area==='command'&&['work','personal'].includes(section)){
     assert.equal(await page.locator('.text48 table thead th').count(),2);assert.equal(await page.locator('.text48 img').count(),0);assert.match(await page.locator('.text48').innerText(),/<img src=x onerror=/);assert.match(await page.locator('.text48').innerText(),/The real answer between noise stays/);assert.doesNotMatch(await page.locator('.text48').innerText(),/not supported|tool_result/);assert.equal(await page.evaluate(()=>window.__unsafe),undefined);
    }
    opened++;
   }
   // Every Service submenu retains its list and opens in the existing tab bar.
   for(const key of ['followups','active','jobs','agreements','submitted','lost']){
    await page.evaluate(async key=>{cur.tab='sales';window.__section='service';store.set('salesServicePage55',key);view.innerHTML=await V.sales_service();CCSales31.submenu();CCUI.frameCards(view);},key);
    assert.equal(await page.locator('#sub #sales-subnav55 [aria-current="page"]').getAttribute('data-page'),key);
    assert.equal(await page.locator('#view .sales-pages31').count(),0);
   }
   // Rendering a team board never projects Tom's private call panel.
   const privateRead=await page.evaluate(async()=>{const old=CCProfiles.email;CCProfiles.email='fixture-viewer@example.invalid';CCProfiles.profile={name:'Fixture viewer',role:'custom'};CCProfiles.epoch++;__reads=[];const state=await CCDailySales52.load();const html=CCDailySales52.html(state),readPrivate=__reads.some(p=>p.includes('money-list.json'));CCProfiles.email=old;CCProfiles.profile={name:'Tom',role:'owner',finance:true};CCProfiles.epoch++;return {html,readPrivate};});
   assert.equal(privateRead.html,'');assert.equal(privateRead.readPrivate,false);
   // Balanced row cases and real header coordinates, including missing fields.
   for(const count of [4,5,6]){
    await page.evaluate(count=>{view.innerHTML='<div class="grid38">'+Array.from({length:count},(_,i)=>CCUI.ItemCard({title:'Fixture '+i,date:'2026-12-23',person:i?'Fixture person':'',customer:'Fixture customer',department:'Fixture department',body:'<p>'+('Note. '.repeat(i+1))+'</p>'})).join('')+'</div>';CCUI.frameCards(view);},count);
    const positions=await page.locator('.card-frame53').evaluateAll(cards=>cards.map(c=>{const r=c.getBoundingClientRect();return {x:r.x,y:Math.round(r.y),w:r.width,h:r.height,head:[...c.querySelector('.card-header55>.header-facts55').children].map(n=>({kind:n.dataset.header55,x:n.getBoundingClientRect().x,y:n.getBoundingClientRect().y}))};}));
    const byRow=new Map();for(const r of positions){if(!byRow.has(r.y))byRow.set(r.y,[]);byRow.get(r.y).push(r);}
    const sizes=[...byRow.values()].map(r=>r.length);if(width>=900){if(count===6)assert.deepEqual(sizes,[3,3]);if(count===5)assert.deepEqual(sizes,[3,2]);if(count===4)assert([[4],[2,2]].some(a=>a.join()===sizes.join()));}assert(!(count===6&&sizes.join(',')==='4,2'),'6 cannot be 4+2');assert(!(count===4&&sizes.join(',')==='3,1'),'4 cannot be 3+1');
    for(const row of byRow.values())for(const r of row){assert(Math.abs(r.w-row[0].w)<2);if(row.length>1)assert(Math.abs(r.h-row[0].h)<2);}
    for(const r of positions)if(width===390){assert.equal(r.head[0].kind,'date');assert(r.head[0].x<=r.head.at(-1).x);}else if(new Set(r.head.map(n=>Math.round(n.y))).size===1)assert(r.head[0].x>=r.head.at(-1).x,'date far right');
   }
   // A late photo is relocated before the next animation frame.
   await page.evaluate(()=>{view.innerHTML='<article class="card"><h3>Late photo fixture</h3><p>Note</p>'+CCUI.PhotoBox('')+'</article>';CCUI.frameCards(view,'report');const img=document.createElement('img');img.alt='Late fixture';view.querySelector('.card-notes53').append(img);});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));assert.equal(await page.locator('.card-notes53 img').count(),0);assert.equal(await page.locator('.photo-box53 img').count(),1);
   // Email body owns the only scroll area. Reply inputs stay outside it.
   for(const long of [false,true]){
    await page.evaluate(long=>{view.innerHTML='<article class="card cc-email-card"><h3>Fixture email</h3><div class="cc-email"><section class="cc-email-incoming"><div class="mailbody cc-newest">'+(long?'<p>Fixture paragraph</p>'.repeat(200):'<p>One sentence.</p><p>Fixture signature</p>')+'<p data-last55>Final line.</p></div></section><div class="cc-email-fields"><textarea>Draft</textarea></div></div><div class="acts"><button>Save draft</button></div></article>';CCUI.frameCards(view);},long);
    const geometry=await page.locator('.cc-email-incoming').evaluate(n=>{n.scrollTop=n.scrollHeight;const last=n.querySelector('[data-last55]').getBoundingClientRect(),r=n.getBoundingClientRect();return {scroll:n.scrollHeight>n.clientHeight+1,last:last.bottom<=r.bottom+1,replyOutside:!n.contains(document.querySelector('textarea'))};});
    assert.equal(geometry.scroll,long);assert(geometry.last);assert(geometry.replyOutside);
   }
   await page.evaluate(()=>{view.innerHTML='<details><summary>Fixture fold</summary><article class="card"><h3>Fixture detail</h3></article></details>';CCUI.frameCards(view);});
   const before=await page.locator('summary').evaluate(n=>getComputedStyle(n,'::before').transform);await page.evaluate(()=>document.getElementById('sub').remove());await page.locator('summary').click();await page.waitForTimeout(180);const after=await page.locator('summary').evaluate(n=>getComputedStyle(n,'::before').transform);assert.notEqual(before,after);assert.equal(await page.locator('summary .fold-count55').count(),1);
   assert.deepEqual(errors,[],width+' '+theme+' browser errors');assert.equal(await page.evaluate(()=>__writes.length),0);await page.close();
  }
  console.log('Round 55 routed synthetic cases opened:',opened,'(full-route/live review remains a host responsibility).');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
