'use strict';
// R67-1 review correction. NEW contract; existing locked checks are never edited.
// Host runs this in addition to round67.cjs. Synthetic records and routed browser only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n').replace(/\r\n/g,'\n');
const extract=(file,start,end)=>{const s=read(file),a=s.indexOf(start),b=s.indexOf(end,a);assert(a>=0&&b>a,file+' owner boundaries');return s.slice(a,b);};
const bonus=extract('cc-ui/finance.js','  async function bonusHistory56(){','  CCUI.monthPicker?.bind(document,\'bonus-history\'');
const purchases=extract('app27.js',' const input27='," for(const area of ['construction','service'])V[area+'_leadtime']");
const results=extract('app31-results.js',' function section(title,list,done){',' async function poll(){');
const allocation=extract('cc-ui/finance.js','  function bonusEligibility56(','  async function bonusHistory56(');
assert.equal(crypto.createHash('sha256').update(allocation).digest('hex'),'b99b0ee09c423adddcdae6640e96eff2ea00a00e4994abeedd436c4e27f61cf6','quarterly allocation remains byte-identical');
const picks=[['2026-01','2026-02'],['2026-01','2026-03'],['2025-12','2026-03'],[]];
async function base(browser,width){
 const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url()==='https://board.example/'?r.fulfill({contentType:'text/html',body:'<!doctype html><body class="cc-design"><main id="view"></main></body>'}):r.abort());
 await page.goto('https://board.example/');
 await page.evaluate(()=>{
  window.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  window.todayYMD=()=> '2026-03-20';window.dts=s=>s;window.view=document.getElementById('view');
  window.CCProfiles={cacheKey:'fake-owner',profile:{},epoch:1,owner:()=>true,allowedTab:()=>true};
  window.store={values:{},get(k,f){return Object.hasOwn(this.values,k)?this.values[k]:f;},set(k,v){this.values[k]=v;}};
  window.CCRouteCache33={invalidate(){}};window.render=()=>{};
 });
 for(const file of ['cc-ui/core.css','cc-ui/design39.css'])await page.addStyleTag({content:read(file)});
 await page.addScriptTag({content:read('cc-ui/core.js')});
 return {page,errors};
}
async function checkLayout(page){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no page overflow');}
async function bonusHistory(page){
 await page.evaluate(()=>{
  window.payments=['2025-12-03','2026-01-03','2026-02-03','2026-03-03'].map((datePaid,i)=>({datePaid,person:'Fixture person',amountCents:[10,20,9999,31][i],type:'Fixture',covers:'Quarter',payoutId:'fixture-'+i}));
  window.ownerData=async()=>({payments});window.paySum=xs=>xs.reduce((n,v)=>n+v,0);window.fmtPay=c=>'$'+(c/100).toFixed(2);window.DataTable=CCUI.DataTable;
 });
 await page.addScriptTag({content:bonus+'\nwindow.render=async()=>{view.innerHTML=await bonusHistory56();};CCUI.monthPicker.bind(document,"bonus-history",()=>render());'});
 const before=await page.evaluate(()=>JSON.stringify(payments));
 for(const [i,keys] of picks.entries()){
  await page.evaluate(async keys=>{CCUI.monthPicker.remember('bonus-history',keys);await render();},keys);
  const text=await page.locator('#view').innerText();
  if(keys.length){assert(text.includes('Selected payments total: $'+[100.19,0.51,0.41][i].toFixed(2)));assert.equal(await page.locator('tbody tr').count(),keys.length*2);}
  else{assert(text.includes('No months selected'));assert.equal(await page.locator('table').count(),0);}
 }
 await page.check('[data-month-key67="2026-01"]');
 await page.waitForFunction(()=>document.getElementById('view').innerText.includes('Selected payments total: $0.20'));
 await page.evaluate(()=>render());assert.equal(await page.locator('[data-month-key67]:checked').count(),1,'payment selection remembered');
 assert.equal(await page.evaluate(()=>JSON.stringify(payments)),before,'payments immutable');await checkLayout(page);
}
async function purchaseHistory(page){
 await page.evaluate(()=>{
  window.cur={tab:'construction'};window.leadSelectionArea27='';window.leadSelection=new Set();window.leadFilters={};window.leadRows=new Map();window.leadResults=new Map();window.leadDeferred33=new Map();
  window.feed={docs:Object.fromEntries(['2025-12-03','2026-01-03','2026-02-03','2026-03-03',''].map((date,i)=>['r'+i,{id:'r'+i,creationDate:date,orderedAt:date,item:'Fixture '+i,job:'100001 Fixture job',po:'100'+i,vendor:'Fixture vendor',status:'Ordered',notes:[],board:'construction'}]))};
  window.L={lead:async()=>feed};window.leadTimes={rowsFrom:f=>Object.values(f.docs),alertsFor:()=>[]};
  window.core={leadClosed:r=>r.status==='Closed',leadQuiet:()=>false};window.previousLeads={construction:async()=>'<p>Operational reference</p>',service:async()=>'<p>Operational reference</p>'};
  window.statusLine=()=>'';window.setCount=(...args)=>{window.lastCount=args;};window.source1204=()=>'';
  store.set('purchase-month-mode67.fake-owner.construction','months');
 });
 await page.addScriptTag({content:purchases+'\nwindow.render=async()=>{view.innerHTML=await leadView27("construction");const d=leadDeferred33.get("construction");view.insertAdjacentHTML("beforeend",d.old()+d.closed());};'});
 const before=await page.evaluate(()=>JSON.stringify(feed));
 for(const keys of picks){
  await page.evaluate(async keys=>{CCUI.monthPicker.remember('purchases-construction',keys);await render();},keys);
  assert.deepEqual(await page.locator('[data-lead-row27]').evaluateAll(xs=>xs.map(x=>x.dataset.leadRow27).sort()),keys.map(m=>['2025-12','2026-01','2026-02','2026-03'].indexOf(m)).map(i=>'r'+i).sort());
  assert.match(await page.locator('#view').innerText(),/1 purchases have no recorded month/);
  if(!keys.length)assert.match(await page.locator('#view').innerText(),/No months selected/);
 }
 await page.check('[data-month-key67="2026-03"]');await page.waitForFunction(()=>document.querySelector('[data-lead-row27="r3"]'));
 assert.equal(await page.locator('[data-lead-row27]').count(),1,'actual shared binding redraws Purchases');
 await page.evaluate(async()=>{feed.docs.r3.status='Closed';await render();});
 assert.equal(await page.locator('[data-lead-row27="r3"]').count(),1,'closed purchase history uses same membership');
 await page.evaluate(()=>feed.docs.r3.status='Ordered');
 assert.equal(await page.evaluate(()=>JSON.stringify(feed)),before,'purchase records immutable');
 await page.evaluate(async()=>{store.set('purchase-month-mode67.fake-owner.construction','all');await render();});
 assert.equal(await page.locator('[data-lead-row27]').count(),5,'ordinary view retains undated purchases');await checkLayout(page);
}
async function resultHistory(page){
 await page.addScriptTag({content:read('lib/action-results31.js')});
 await page.evaluate(()=>{
  window.Core=CCActionResults31;window.can=()=>true;window.who=()=> 'fixture-owner';window.cur={tab:'command'};window.sub=()=> 'today';
  window.records=new Map(['2025-12-03','2026-01-03','2026-02-03','2026-03-03'].map((day,i)=>['r'+i,{id:'r'+i,actor:'fixture@example.invalid',board:'fixture-owner',at:day+'T12:00:00Z',completedAt:day+'T13:00:00Z',status:'done',title:'Receipt '+i,message:'Fixture receipt',route:{tab:'command',sub:'today'}}]));
  records.set('waiting',{id:'waiting',actor:'fixture@example.invalid',board:'fixture-owner',at:'2026-01-04T12:00:00Z',status:'waiting',title:'January waiting',message:'Fixture pending',route:{tab:'command',sub:'today'}});
  store.set('result-month-mode67.fake-owner','months');
 });
 await page.addScriptTag({content:results+'\nwindow.render=()=>paint();'});
 const before=await page.evaluate(()=>JSON.stringify([...records]));
 for(const keys of picks){
  await page.evaluate(keys=>{CCUI.monthPicker.remember('results',keys);paint();},keys);
  assert.equal(await page.locator('.done-results31 article').count(),keys.length,'old receipts available by explicit months');
  assert.equal(await page.locator('.unfinished-results31 article').count(),keys.includes('2026-01')?1:0);
  if(!keys.length){assert.match(await page.locator('#view').innerText(),/No months selected/);assert.equal(await page.locator('article').count(),0);}
 }
 await page.check('[data-month-key67="2026-03"]');assert.equal(await page.locator('.done-results31 article').count(),1);
 assert.equal(await page.evaluate(()=>JSON.stringify([...records])),before,'no receipt status or evidence mutation');
 await page.selectOption('[data-result-period67]','recent');
 assert.equal(await page.locator('.done-results31 article').count(),0,'recent default keeps four-day retention');
 assert.equal(await page.locator('.unfinished-results31 article').count(),1,'ordinary waiting projection preserved');await checkLayout(page);
}
(async()=>{const browser=await chromium.launch();try{
 for(const width of [1440,390])for(const check of [bonusHistory,purchaseHistory,resultHistory]){
  const {page,errors}=await base(browser,width);await check(page);assert.deepEqual(errors,[]);await page.close();
 }
 console.log('round67-history: fake payment, purchase and receipt month displays at 1440/390; stored records and bonus allocation preserved');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
