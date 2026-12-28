/* Round 58: Site health is one grid of cards, button colors say what a button does, website drafts can be approved. Synthetic data. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const day=(date,clicks,extra)=>({date,ranAt:date+'T23:35:02.000Z',title:'Site check',summary:'Do not print this sentence',kpis:{gscClicks28:clicks,gscImpr28:13000+clicks,gscPos28:26,ga4Sessions28:700+clicks,keyEvents28:9,aiReferrals28:15,speedHomeMob:94},...extra});
const latest=day('2026-12-24',73,{scorecard:[{area:'Crawl',status:'ok',note:'63/63 pages clean (PC crawl 15:00, 398 s)'},{area:'Links & images',status:'ok',note:'346 links checked, 0 broken internal, 2 outside dead, 5 bot-blocked'},{area:'Google search 28d',status:'ok',note:'73 clicks, 13,462 impr, pos 26.0, CTR 0.54% (2026-11-24 to 2026-12-21)'},{area:'GA4 28d',status:'ok',note:'707 sessions, 644 users, 9 key events; AI assistants 15'},{area:'Speed',status:'fix',note:'/ mobile 94 (LCP 3.1 s); / desktop 100 (LCP 0.7 s); /commercial-hvac-service/ mobile 93 (LCP 3.2 s)'},{area:'Bing 27d',status:'ok',note:'6 clicks, 174 impressions'},{area:'New area',status:'ok',note:'Kept as its own card'}]});
const data={site:{docs:{a:latest,b:day('2026-12-23',72),c:day('2026-12-22',74)}},posts:{docs:{
 wait:{id:'wait',channel:'Site update',title:'Waiting words',body:'Question and answer',status:'pending',link:'https://example.invalid/a'},
 draft:{id:'draft',channel:'Site update',title:'Draft words',body:'Draft answer',status:'drafted on site',scheduledIn:'wordpress:1',date:'2026-12-07',link:'https://example.invalid/b'},
 held:{id:'held',channel:'Site update',title:'Held words',body:'Old answer',status:'drafted on site',scheduledIn:'wordpress:2',date:'2026-12-07',holdReason:'The rule changed',link:'https://example.invalid/c'},
 ready:{id:'ready',channel:'Site update',title:'Approved words',body:'Approved answer',status:'approved',scheduledIn:'wordpress:3',date:'2026-12-07',link:'https://example.invalid/d'}}}};
(async()=>{
 const browser=await chromium.launch();let cases=0;
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1000},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const url=new URL(route.request().url());return url.origin==='https://board.example'&&url.pathname==='/'?route.fulfill({contentType:'text/html',body:'<!doctype html><body class="cc-design" data-frame39="marketing"><main id="view"></main><div id="sheet"></div></body>'}):route.abort();});
  await page.goto('https://board.example/');
  await page.evaluate(data=>{
   window.esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));window.todayYMD=()=>'2026-12-24';window.view=document.getElementById('view');
   window.account={username:'owner@example.invalid'};window.CCProfiles={owner:()=>true};window.V={permits_permits:async()=>'',marketing_systems:async()=>'',command_incidents:async()=>'',
    marketing_site:async()=>'<div class="card"><div class="t">Site check</div><div class="p">Do not print this sentence</div></div><div class="muted">example</div><h2>Issues</h2><div class="card flag"><div class="t">A real issue stays</div></div><h2>Scorecard</h2><div class="card">Repeated score</div><h2>Trend</h2><table><tr><td>Old trend table</td></tr></table><details data-list18="reference"><summary>Positioning details</summary><p>Reference</p></details>'};
   window.X={};window.TABS={};window.cur={tab:'marketing'};window.sub=()=>'site';window.render=async()=>{};window.L={site:async()=>data.site};window.CCService31={freshness:()=>''};window.CCPermits56={};window.phStrip=()=>'';window.phView=()=>{};
   window.dbWrite=()=>{};window.dbLoad=async(a,name)=>name==='posts'?data.posts:{docs:{}};window.docsOf=v=>Object.entries(v.docs||{}).map(([id,r])=>({id,...r}));window.board=p=>p;window.spItem=p=>p;window.spJSON=async()=>({});window.dts=v=>v||'';
   window.postCard=p=>'<article class="card"><h3>'+esc(p.title)+'</h3>'+phStrip(p)+'<div class="acts">'+(p.status==='pending'?'<button class="btn pri" data-a="approve">\u2713 Approve</button>':'')+'<button class="btn">Edit</button><button class="btn">Ask for changes</button><button class="btn no">\u2715 Reject</button><a class="btn" href="https://example.invalid">Open</a></div></article>';
  },data);
  await page.addStyleTag({content:read('cc-ui/core.css')});await page.addStyleTag({content:read('cc-ui/design39.css')});
  for(const f of ['cc-ui/core.js','lib/pages31.js','app31-pages.js','lib/content33.js'])await page.addScriptTag({content:read(f)});
  await page.evaluate(async()=>{view.innerHTML=await V.marketing_site();});await page.waitForTimeout(200);
  const text=await page.locator('#view').innerText(),titles=await page.locator('.health-card56 h3').allTextContents();
  assert.deepEqual(titles,['Pages clean','Links checked','Google clicks','Times seen on Google','Average Google position','Site visits','Phone speed','Bing clicks','New area']);
  for(const gone of ['Do not print this sentence','Repeated score','Old trend table','Site report and trend','impr,'])assert(!text.includes(gone),gone);
  for(const kept of ['63/63','346','0.54% of views got a click','A real issue stays','Positioning details','Kept as its own card','Up 1 since'])assert(text.includes(kept),kept);
  assert.equal(await page.locator('.health-past58').first().locator('li').count(),3);assert.equal(await page.locator('.health-card56 [data-x="siteFix56"]').count(),1);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll at '+width);
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/site-'+width+'.png',fullPage:true});
  await page.addScriptTag({content:read('app33-content.js')});await page.evaluate(async()=>{cur.tab='marketing';view.innerHTML=await V.marketing_content();});await page.waitForTimeout(200);
  const post=id=>page.locator('[data-post31="'+id+'"]');
  assert.equal(await post('draft').locator('[data-x="mpost"][data-a="approve"]').count(),1,'a website draft can be approved');
  assert.equal(await post('held').getByText('Approve').count(),0,'a held draft can not');assert.match(await post('held').innerText(),/Held, do not publish: The rule changed/);
  assert.equal(await page.locator('.photo-box53,.photo-empty53').count(),0,'words-only posts ask for no photos');
  assert.deepEqual(await page.locator('.content-group57 > h3').allTextContents(),['Waiting on your OK (2)','On hold, being fixed (1)','Coming up (1)'],'one place to approve, posts and website words together');
  assert(!(await page.locator('#view').innerText()).includes('Did not go out'),'an approved website draft has no missed date');
  const look=await post('draft').locator('[data-btn58="approve"]').evaluate(n=>{const s=getComputedStyle(n);return [s.backgroundColor,s.color];});
  assert.deepEqual(look,['rgb(57, 255, 106)','rgb(255, 255, 255)']);
  assert.deepEqual(await post('wait').locator('[data-btn58]').evaluateAll(n=>[...new Set(n.map(b=>b.dataset.btn58))].sort()),['approve','change','look','no']);
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/content-'+width+'.png',fullPage:true});
  assert.deepEqual(errors,[]);cases++;await page.close();
 }}finally{await browser.close();}
 console.log('Round 58 site health, button color and website draft cases:',cases,'widths.');
})().catch(e=>{console.error(e);process.exitCode=1;});
