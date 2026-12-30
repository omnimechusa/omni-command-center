'use strict';
// R67-1. Synthetic actual owners only. Host executes; no real records, remote reads or pictures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
assert(read('RULES.md').includes('- R67-1 |'));
const ledger=fs.readFileSync(path.join(root,'RULES.md'));
const ledgerStart=ledger.indexOf(Buffer.from('- R67-1 |'));
const priorLedger=ledger.subarray(0,ledgerStart),priorHash=crypto.createHash('sha256').update(priorLedger).digest('hex');
assert(ledgerStart>=0&&['2dff332ee0706dfcfad909744bf0417369a4586586e558e280e71d6f17f469a6','401d1e55129998c906edeb1fdaf7a5b3a7d1618b5af05f6e659498bda8a33c91'].includes(priorHash),'all pre-R67 ledger bytes preserved in LF/CRLF checkouts');

const lockedCommand=JSON.parse(read('package.json')).scripts['test:locked'];
assert(lockedCommand.split(' && ').includes('node tools/locked/round67.cjs'));
assert.equal(lockedCommand.split('node tools/locked/round67.cjs').length,2);

assert.equal(crypto.createHash('sha256').update(read('cc/jobboard/view.js').replace(/\r\n/g,'\n')).digest('hex'),'bc8c33b79c6fd7eb1d476b5090373ea87f710364c9c2ab8594aa098c384c3023','quarterly Review scoring owner preserved');
const financeSource=read('cc-ui/finance.js'),bonusSource=financeSource.slice(financeSource.indexOf('  function bonusEligibility56('),financeSource.indexOf('  async function bonusHistory56('));
assert.equal(crypto.createHash('sha256').update(bonusSource).digest('hex'),'b99b0ee09c423adddcdae6640e96eff2ea00a00e4994abeedd436c4e27f61cf6','quarter-end eligibility and pool allocation owner preserved');

const monthKeys=['2025-12','2026-01','2026-02','2026-03','2026-07'];
const months=Object.fromEntries(monthKeys.map((m,i)=>[m,{from:m+'-01',to:m+'-28',rows:[{section:'Income',code:'1',name:'Fixture revenue',amounts:{Service:[0.1,0.2,99.99,0.31,-0.02][i],Total:[0.1,0.2,99.99,0.31,-0.02][i]}},{section:'Expenses',code:'2',name:'Fixture expense',amounts:{Service:0.01,Total:0.01}}]}]));
const wait=page=>page.waitForTimeout(80);
async function base(browser,width){
 const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
 await page.route('**/*',r=>r.request().url()==='https://board.example/'?r.fulfill({contentType:'text/html',body:'<!doctype html><body class="cc-design" data-frame39="finance"><main id="view"></main><div id="native"></div></body>'}):r.abort());
 await page.goto('https://board.example/');
 await page.evaluate(()=>{
  window.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));window.todayYMD=()=> '2026-07-20';window.money=n=>'$'+Number(n).toFixed(2);window.pct=n=>n.toFixed(1)+'%';
  window.CCProfiles={cacheKey:'fixture-owner',epoch:1,email:'owner@example.invalid',owner:()=>true,allowedTab:()=>true,profile:{},stable(){}};
  window.CCOwner22={tom:CCProfiles.email,boardIdentity:()=>CCProfiles.email};window.subsOf=()=>[];window.home18=(a,b)=>[a,b];window.CCHomes18={};window.cur={tab:'finance'};window.sub=()=> 'pl';window.X={};
  window.V=new Proxy({},{get:(o,k)=>o[k]||async function(){return '';}});window.store={values:{plPeriod56:'custom'},get(k,f){return Object.hasOwn(this.values,k)?this.values[k]:f;},set(k,v){this.values[k]=v;}};
  window.CCRouteCache33={invalidate(){}};window.view=document.getElementById('view');window.render=async()=>{view.innerHTML=await V.finance_pl();};
 });
 for(const css of ['shell31.css','cc-ui/core.css','cc-ui/design39.css'])await page.addStyleTag({content:read(css)});
 await page.addScriptTag({content:read('cc-ui/core.js')});return page;
}
async function overflow(page){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no page overflow');}
async function pl(page){
 await page.evaluate(months=>{window.__months=months;window.L={pl:async()=>({periods:{}})};window.board=x=>x;window.spJSON=async p=>p==='finance/pl_months.json'?{months:__months}:{periods:{}};},months);
 await page.addScriptTag({content:read('cc-ui/finance.js')});
 await page.evaluate(()=>render());
 const set=async keys=>{await page.evaluate(keys=>{CCUI.monthPicker.remember('pl',keys);return render();},keys);await wait(page);};
 for(const [keys,total] of [[['2026-01','2026-02'],100.19],[['2026-01','2026-03'],0.51],[['2025-12','2026-03'],0.41],[['2026-01','2026-03','2026-07'],0.49]]){
  await set(keys);
  const got=await page.evaluate(keys=>CCFinance56.plCustom(__months,keys),keys);
  assert.equal(got.rows.find(r=>r.section==='Income').amounts.Total,total);
  assert.equal(await page.locator('[data-month-key67]:checked').count(),keys.length);
  assert((await page.locator('.pl-page56').innerText()).includes('$'+total.toFixed(2)),'rendered cents');
  assert.equal(await page.locator('.month-picker67 [role=status]').innerText(),await page.evaluate(keys=>CCUI.monthPicker.label(keys),keys));
 }
 assert.equal(await page.locator('.month-picker67 [role=status]').innerText(),'Jan, Mar, Jul 2026 (3 months)');
 const legacy=await page.evaluate(()=>CCFinance56.plCustom(__months,'2026-01','2026-03'));
 assert.deepEqual(legacy.months,['2026-01','2026-02','2026-03']);assert.equal(legacy.rows[0].amounts.Total,100.50);
 assert.equal(await page.evaluate(()=>CCFinance56.plCustom(__months,[])),null);
 // Input events, quick picks and persistence execute the same component used in native views.
 await page.click('[data-month-quick67=clear]');await wait(page);
 assert.match(await page.locator('.pl-page56').innerText(),/No months selected/);assert.equal(await page.locator('.pl-page56 table').count(),0);
 await page.evaluate(()=>render());assert.equal(await page.locator('[data-month-key67]:checked').count(),0,'empty selection persists');
 await page.check('[data-month-key67="2026-01"]');await wait(page);await page.check('[data-month-key67="2026-03"]');await wait(page);
 assert.deepEqual(await page.evaluate(()=>CCUI.monthPicker.saved('pl',Object.keys(__months),[])),['2026-01','2026-03']);
 await page.click('[data-month-quick67="half:2026:1"]');await wait(page);assert.equal(await page.locator('[data-month-key67]:checked').count(),3);
 await page.click('[data-month-quick67="half:2026:2"]');await wait(page);assert.equal(await page.locator('[data-month-key67]:checked').count(),1);
 await page.click('[data-month-quick67="year:2025"]');await wait(page);assert.equal(await page.locator('[data-month-key67]:checked').count(),1);
 await page.click('[data-month-quick67="this-quarter"]');await wait(page);assert.deepEqual(await page.locator('[data-month-key67]:checked').evaluateAll(xs=>xs.map(x=>x.dataset.monthKey67)),['2026-07']);
 assert.deepEqual(await page.evaluate(()=>CCUI.monthPicker.quick('last-quarter',['2025-10','2025-12','2026-01'],'2026-01-03')),['2025-10','2025-12']);
 assert.deepEqual(await page.evaluate(()=>CCUI.monthPicker.quick('last-quarter',Object.keys(__months))),[]);
 await page.click('[data-month-quick67="last-quarter"]');await wait(page);assert.equal(await page.locator('[data-month-key67]:checked').count(),0);
 await page.evaluate(()=>{CCUI.monthPicker.remember('pl',['2026-01']);CCProfiles.cacheKey='fixture-team';});
 assert.deepEqual(await page.evaluate(()=>CCUI.monthPicker.saved('pl',Object.keys(__months),[])),[],'preferences isolated by profile');
 await page.evaluate(()=>CCProfiles.cacheKey='fixture-owner');
 // Display selection must never enter bonus pool membership, scoring, cutoffs or payouts.
 const bonus=await page.evaluate(()=>{const rows=[{date:'2026-04-15',quarterEnd:'2026-03-31',estimate:true,pools:[101,0,0],sums:{A:51,B:50}}],people={people:[{name:'A',groups:['field']},{name:'B',groups:['field']}]},before=CCFinance56Bonus.apply(rows,people);CCUI.monthPicker.remember('pl',[]);const after=CCFinance56Bonus.apply(rows,people);return {before,after,rows};});
 assert.deepEqual(bonus.before,bonus.after);assert.deepEqual(bonus.rows[0].sums,{A:51,B:50});
 await overflow(page);
}
const department='Commercial Service';
const days={schemaVersion:1,from:'2025-12-01',to:'2026-07-31',newestHours:'2026-07-20',unitCols:['Report dept','Job/Project #','Name','Type','Status','BuildOps dept','Moved?','Why this dept','Budget hrs','Lifetime hrs','Billed $ (gross)','Materials $','Billed-hrs method'],units:[[department,'1','Fixture job','Repair','Closed',department,'','','',100,10,0,'Budget']],hours:[['2025-12-03',0,1,1],['2026-01-03',0,2,1],['2026-02-03',0,90,60],['2026-03-03',0,3,2]],other:[['2026-01-03',department,'Other',0.5]],excluded:[['2026-03-03',department,4]],revenue:[['2026-01-03',department,0.1],['2026-02-03',department,99.99],['2026-03-03',department,0.2]],completed:[['2026-03-03',department,0.2]],service:[['2026-01-03',department,'Fixture person',2,0],['2026-02-03',department,'Fixture person',90,0],['2026-03-03',department,'Fixture person',3,0]]};
async function native(page,name){
 await page.addScriptTag({content:read('boards/lib/d3.min.js')});await page.addScriptTag({content:read('cc/lib/dash.js')});
 const mixDays={from:'2025-12-01',to:'2026-07-31',departments:[department],cols:['card','payabli_ach','bank_ach','check_other','card_fees','ach_fees'],days:[['2025-12-03',0,0.1,0,0,0,0.01,0],['2026-01-03',0,0.2,0,0,0,0.01,0],['2026-02-03',0,99.99,0,0,0,1,0],['2026-03-03',0,0.31,0,0,0,0.02,0]]};
 await page.evaluate(({name,days,mixDays,html,css})=>{
  document.getElementById('view').replaceChildren();const R=document.getElementById('native').attachShadow({mode:'open'});R.innerHTML='<style>'+css+'</style>'+html;window.R67=R;
  const header='period,period_label,period_start,period_end,department,part,revenue,field_hours,billed_hours\nytd,Year,2026-01-01,2026-07-31,Commercial Service,Total,100,95,63\n';
  window.CC={ccDirect:()=>({read:async id=>id==='days'?JSON.stringify(name==='scorecard'?days:mixDays):id==='summary'?header:'period,department\nytd,Commercial Service\n'}),errMsg:e=>e.message};
  window.CCV={define:(n,fn)=>{const src=Object.fromEntries(['summary','projects','nonbilled','jobs','openwork','paymix','mix','days'].map(id=>[id,{path:id,fmt:id==='days'?'json':'csv'}]));const dash=CCDash.make(R,src,()=>CC);window.D67=dash;fn({R,dash,d3,LOC:{}});dash.start();}};
 },{name,days,mixDays,html:read('cc/'+name+'/view.html'),css:read('cc/'+name+'/view.css')});
 await page.addScriptTag({content:read('cc/'+name+'/view.js')});
 await page.waitForFunction(()=>R67.querySelector('option[value=months]'));
 await page.evaluate(name=>{const el=R67.getElementById(name==='scorecard'?'period':'period64');el.value='months';el.dispatchEvent(new Event('change'));},name);await wait(page);
 const choose=async keys=>{await page.evaluate(keys=>D67.setParams({period:'months',months:keys}),keys);await wait(page);};
 if(name==='scorecard'){
  for(const [keys,hours] of [[['2026-01','2026-02'],92.5],[['2026-01','2026-03'],5.5],[['2025-12','2026-03'],4]]){
   await choose(keys);const row=await page.evaluate(()=>D67.data('summary').data.find(r=>r.period==='months'&&r.department==='Commercial Service'&&r.part==='Total'));assert.equal(row.field_hours,hours);
  }
  await choose(['2026-01','2026-03']);
  const row=await page.evaluate(()=>D67.data('summary').data.find(r=>r.period==='months'&&r.department==='Commercial Service'&&r.part==='Total'));
  assert.equal(row.revenue,0.30);assert.equal(row.billed_hours,3);assert.equal(row.excluded_not_billed_yet_hours,4);assert.equal(row.jobs_completed,1);
  const text=await page.evaluate(()=>R67.querySelector('[data-draw=service-hours64]').innerText);assert.match(text,/5\.00 clocked/);assert(!text.includes('95.00'),'unselected February excluded from people');
  assert.equal(await page.evaluate(()=>D67.data('jobs').data.filter(r=>r.period==='months')[0]['Field hrs']),5);
  await choose([]);assert.equal(await page.evaluate(()=>D67.data('summary').data.filter(r=>r.period==='months').length),0);assert.match(await page.evaluate(()=>R67.getElementById('months67').innerText),/No months selected/);
 }else{
  for(const [keys,total] of [[['2026-01','2026-02'],100.19],[['2026-01','2026-03'],0.51],[['2025-12','2026-03'],0.41]]){await choose(keys);assert.equal(await page.evaluate(()=>D67.data('mix').data[0].collected),total);}
  await choose(['2026-01','2026-03']);assert.equal(await page.evaluate(()=>D67.data('mix').data[0].card_fees),0.03);
  assert.equal(await page.evaluate(()=>D67.data('rates').data.find(r=>r.department==='Company').collected),0.51);
  await choose([]);assert.deepEqual(await page.evaluate(()=>D67.data('mix').data),[]);assert.deepEqual(await page.evaluate(()=>D67.data('rates').data),[]);
 }
 // Shared checkbox binding also works inside shadow roots and remembers an empty pick.
 await page.evaluate(()=>{const b=R67.querySelector('[data-month-quick67=clear]');b.click();});await wait(page);
 assert.deepEqual(await page.evaluate(name=>CCUI.monthPicker.saved(name,CCUI.monthPicker.between('2025-12','2026-07'),['2026-01']),name),[]);
 await overflow(page);
}
async function uniforms(page){
 await page.evaluate(()=>{
  const row=(date,quantity)=>({OrderDate:date,Quantity:quantity,EmployeeName:'Fixture Person',GarmentLabel:'T-shirt',Size:'L'});
  window.L={uniLines:async()=>({live:[row('2025-12-03',1),row('2026-01-03',2),row('2026-02-03',9),row('2026-03-03',3)],arch:[]})};
  window.V.hr_uniforms=async()=>'';window.store.set('uniform31.period','2026 Q1');
  window.spJSON=async()=>{throw Object.assign(Error('missing fake'),{status:404});};window.missing=e=>e.status===404;window.board=x=>x;
  window.render=async()=>{view.innerHTML=await V.hr_uniforms();};
 });
 for(const file of ['lib/pages31.js','lib/uniform31.js','app31-uniforms.js'])await page.addScriptTag({content:read(file)});
 await page.evaluate(()=>{CCUI.monthPicker.remember('uniforms',['2026-01','2026-03']);return render();});
 assert.equal(await page.locator('table tbody tr td').first().innerText(),'5');
 assert.deepEqual(await page.evaluate(()=>CCUniformView31.selected().map(r=>r.Quantity)),[2,9,3],'month display does not change the operational cart');
 await page.click('[data-month-quick67=clear]');await wait(page);assert.equal(await page.locator('table').count(),0);assert.match(await page.locator('#view').innerText(),/No months selected/);
 assert.equal(await page.evaluate(()=>CCUniformView31.chosen()),'2026 Q1');
 await page.evaluate(()=>{CCUI.monthPicker.remember('uniforms',['2025-12','2026-03']);return render();});
 assert.equal(await page.locator('table tbody tr td').first().innerText(),'4');await overflow(page);
}
(async()=>{const browser=await chromium.launch();try{for(const width of [1440,390]){
 const page=await base(browser,width),errors=[];page.on('pageerror',e=>errors.push(e.message));await pl(page);assert.deepEqual(errors,[]);await page.close();
 for(const name of ['scorecard','paymix']){const p=await base(browser,width),errors=[];p.on('pageerror',e=>errors.push(e.message));await native(p,name);assert.deepEqual(errors,[]);await p.close();}
 const u=await base(browser,width),uniformErrors=[];u.on('pageerror',e=>uniformErrors.push(e.message));await uniforms(u);assert.deepEqual(uniformErrors,[]);await u.close();
}console.log('round67: fake month groups, cents, native day membership, empty picks and bonus preservation at 1440/390');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
