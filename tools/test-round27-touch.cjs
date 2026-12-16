// Chromium touch emulation only. Real synced shared feeds; fake signed-in seats.
// All writes go through parity-local's TEMP overlay; no authentication UI.
process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),h=require('./parity-local.cjs');
const out=path.join(h.privateDir,'touch-artifacts'),root='Open Construction Projects/Claude outputs/';
const results=[],errors=[],blocked=[],navigation=[],gestures=[],ioFailures=[],writeProof=[];
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(process.env.CC_TOUCH_EXECUTABLE?{executablePath:process.env.CC_TOUCH_EXECUTABLE}:{});
 let page,seat,surface; const personal=new Map(),folders=new Set();
 async function route(tab,s){await page.evaluate(async({tab,s})=>{cur.tab=tab;cur.sub[tab]=s;await render();window.scrollTo(0,0);},{tab,s});}
 async function seatPage(){return page.evaluate(seat=>{DEMO=false;const p=seat==='owner'?CCTeams21.ownerProfile('tcm@omnimechusa.com'):CCTeams21.profile(seat);account={username:p.email};token=scopedToken=writeToken=async()=> 'FAKE-TOUCH-IDENTITY-NO-CREDENTIAL';CCProfiles.set(p,p.email);window.__touchPending=0;for(const name of Object.keys(X)){const f=X[name];if(typeof f==='function')X[name]=async function(...args){window.__touchPending++;try{return await f.apply(this,args);}finally{window.__touchPending--;}};}},seat);}
 async function reloadRoute(tab,sub){await page.reload();await page.waitForFunction(()=>window.CCBadges27);await seatPage();await route(tab,sub);}
 async function reveal(locator){assert.equal(await locator.count(),1);await locator.evaluate(n=>{for(let p=n.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;n.scrollIntoView({block:'center'});});assert(await locator.isVisible(),'result visible for screenshot');}
 async function noWriteFailure(){assert.deepEqual(await page.locator('.write-result27').allTextContents(),[],'inline write failure');const text=await page.locator('#view [role="status"]').allTextContents();assert(!text.some(t=>/Microsoft refused|Could not save|not saved|needs a fresh sign-in/i.test(t)),'inline save failure: '+text.join(' '));}
 function exactRequest(before,kind,itemId){const found=[...personal.entries()].filter(([k,v])=>!before.has(k)&&k.includes('/Requests/'+kind+'/')).map(([key,value])=>({key,record:JSON.parse(value)})).filter(r=>r.record.itemId===itemId);assert.equal(found.length,1,'one exact request for selected item');return found[0].record;}
 async function requestReadback(kind,record){const value=await page.evaluate(async({kind,id})=>{const v=await g(CCTeamDrive27.base()+'/Requests/'+kind+'/'+id+'.json:/content');return typeof v==='string'?JSON.parse(v):v;},{kind,id:record.id});assert.deepEqual(value,record,'same request ID and payload persist after reload');return value;}
 async function tap(selector){const n=typeof selector==='string'?page.locator(selector).first():selector;await n.scrollIntoViewIfNeeded();await n.evaluate(n=>n.scrollIntoView({block:'center',inline:'center'}));await page.waitForTimeout(80);
  assert(await n.evaluate(n=>{const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return n===hit||n.contains(hit);}), 'tap target covered');
  await n.evaluate(n=>{window.__touchProof={touch:0,click:0,trusted:true};for(const type of ['touchstart','click']){if(n.__touchListeners?.[type])n.removeEventListener(type,n.__touchListeners[type]);const listener=e=>{window.__touchProof[type==='click'?'click':'touch']++;window.__touchProof.trusted&&=e.isTrusted;};(n.__touchListeners||={})[type]=listener;n.addEventListener(type,listener);}});
  const action=await n.getAttribute('data-action');await n.tap();await page.waitForTimeout(180);if(action!=='retry')await page.waitForFunction(()=>!window.__touchPending);const p=await page.evaluate(()=>window.__touchProof);assert.deepEqual(p,{touch:1,click:1,trusted:true},'one trusted touch and compatibility click');
 }
 async function swipe(x,y,dx,dy,afterStart){const c=await page.context().newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});if(afterStart)await afterStart();for(let i=1;i<=8;i++){await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});await page.waitForTimeout(20);}await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();await page.waitForTimeout(200);}
 async function test(name,fn){if(process.env.CC_TOUCH_CASES&&!process.env.CC_TOUCH_CASES.split(',').includes(name))return;try{const outcome=await fn();if(/^(Spend-|dispatch-dismiss|lead-|suggestion-|todo-Done)/.test(name))await noWriteFailure();results.push({seat,name,status:outcome?.status||'PASS',...(outcome?.reason?{reason:outcome.reason}:{})});console.log(outcome?.status||'PASS',seat,name);}catch(e){results.push({seat,name,status:'FAIL',error:e.message});console.log('FAIL',seat,name,e.message);}finally{await page.screenshot({path:path.join(out,seat+'-'+name.replace(/[^a-z0-9]+/ig,'-')+'.png')}).catch(()=>{});await page.evaluate(()=>{document.querySelector('#sheet').hidden=true;document.querySelector('#cc-lightbox')?.setAttribute('hidden','');}).catch(()=>{});}}
 async function seed(relative,data){await h.io(surface,{op:'write',relative:root+relative,content:JSON.stringify(data)});await page.evaluate(()=>{for(const k of Object.keys(mem))delete mem[k];});}
 try{for(seat of ['owner','lucas']){
  surface='touch27-'+seat;const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});page=await context.newPage();page.setDefaultTimeout(12000);page.on('console',m=>{if(m.text().includes('[Badge source retained]'))console.log(m.text());});page.on('pageerror',e=>errors.push({seat,message:e.message}));
  await context.route('**/*',r=>{const u=r.request().url();if(u.startsWith(origin)||/^(blob:|data:)/.test(u))return r.continue();blocked.push(new URL(u).origin);return r.abort();});
  await page.exposeFunction('__localIO',async r=>{try{if(['mail','todo','calendar'].includes(r.op)){if(r.args?.method&&r.args.method!=='GET')throw Error('Personal API writes forbidden');if(r.op==='todo')return {value:r.args.p.includes('/tasks')?[{id:'touch-due',title:'Synthetic due task',status:'notStarted',dueDateTime:{dateTime:'2020-01-01T12:00:00'}},{id:'touch-complete',title:'Synthetic complete',status:'completed',dueDateTime:{dateTime:'2020-01-01T12:00:00'}}]:[{id:'touch-tasks',displayName:'Tasks',wellknownListName:'defaultList'}]};return {value:[]};}if(r.op==='own-root')return {id:'touch-own'};if(r.op==='own-invite')return {value:[{id:'FAKE-local-read-permission-no-invitation'}]};
   if(r.relative?.startsWith('Apps')){const key=seat+'|'+r.relative;if(r.op==='write'){let body;try{body=JSON.parse(r.content);}catch{}if(body?.folder)folders.add(key+'/'+body.name);personal.set(key,r.content);return {id:'TEMP-own-file'};}if(r.op==='read'){if(personal.has(key))return personal.get(key);throw Object.assign(Error('404 local own file'),{status:404});}if(r.op==='stat'){if(personal.has(key)||folders.has(key))return {id:'TEMP-own-file',eTag:'TEMP'};throw Object.assign(Error('404 local own folder'),{status:404});}if(r.op==='list')return [];}
if(r.relative?.startsWith(root)){
 const overlay=path.resolve(h.privateDir,surface,r.relative);assert(overlay.startsWith(path.resolve(h.privateDir)+path.sep),'isolated transport path');
 if(r.op==='write'){let body;try{body=typeof r.content==='string'?JSON.parse(r.content):r.content;}catch{}if(body?.folder){assert(body.name&&!/[\\/]/.test(body.name)&&!['.','..'].includes(body.name));await fs.mkdir(path.join(overlay,body.name),{recursive:true});return {id:r.relative+'/'+body.name,folder:{}};}}
 if(r.op==='stat'){try{const stat=await fs.stat(overlay);return {id:r.relative,eTag:'TEMP-overlay-version',...(stat.isDirectory()?{folder:{}}:{file:{}})};}catch(e){if(e.code!=='ENOENT')throw e;}}
}
return await h.io(surface,r);}catch(e){ioFailures.push({seat,op:r.op,relative:r.relative,message:e.message});throw e;}});
  await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCBadges27);
  await seatPage();
  await test('team-Today-background',async()=>{if(seat==='owner'){await route('construction','todo');return {status:'N/A',reason:'Team-only count; no owner badge assertion'};}await route('construction','todo');await page.evaluate(async()=>{await bgBadges();await CCBadges27.refresh(true);});const read=()=>page.evaluate(()=>({badge:BADGE.command_today,count:CCBadges27.counts.get('command_today'),team:!CCProfiles.owner()}));console.log('TODAY off',await read());assert.equal((await read()).badge,1,'off Today background count');await route('command','today');console.log('TODAY on',await read());assert.equal(await page.locator('.dashboard24 .dashboard-box24').first().locator('.card').count(),1,'Today page due cards');assert.equal((await read()).badge,1,'on Today count');await page.evaluate(async()=>{await bgBadges();await CCBadges27.refresh(true);});console.log('TODAY after',await read());assert.equal((await read()).badge,1,'second background count');});
  await test('filters-bottomtabs',async()=>{await route('construction','todo');const chips=page.locator('.todo-chips27 button');assert(await chips.count()>0);for(let i=0;i<await chips.count();i++){const label=await chips.nth(i).getAttribute('data-v');await tap(chips.nth(i));assert.equal(await page.locator('.todo-chips27 button.on').getAttribute('data-v'),label);}const tabs=await page.locator('#tabs [data-tab]:visible').evaluateAll(ns=>ns.map(n=>n.dataset.tab));for(const tab of tabs){assert(await page.evaluate(tab=>CCProfiles.allowedTab(tab),tab),'visible tab permitted');await tap('#tabs [data-tab="'+tab+'"]');assert.equal(await page.evaluate(()=>cur.tab),tab);assert((await page.locator('#view').innerText()).length>0);navigation.push({seat,tab,status:'PASS'});await page.screenshot({path:path.join(out,seat+'-bottomtab-'+tab+'.png')});}});
  await test('Retry-source-card',async()=>{await route('construction','todo');await page.evaluate(()=>{window.__retryV=V.construction_todo;V.construction_todo=async()=>{await data('touch-retry-probe',async()=>{await new Promise(r=>setTimeout(r,600));return {ok:true};},5);return '<h2>Touch Retry recovered</h2>';};mem['touch-retry-probe']={t:1,v:{old:true}};const e=Object.assign(new Error('Touch probe unavailable'),{status:403,sourceKey27:'touch-retry-probe',lastGoodAt27:1,requestPath:'https://graph.microsoft.com/v1.0/drives/b!'+('LongEncodedDriveIdentity%2F'*12)+'/root:/Open%20Construction%20Projects/Claude%20outputs/boards/touch-probe.json:/content'});sourceBackoff27.set(CCProfiles.cacheKey+'|touch-retry-probe',{until:Date.now()+300000,error:e});view.innerHTML=CCError24(e);});assert((await page.locator('.source-failure27').innerText()).includes('touch-probe.json'));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'long Graph source URL fits phone');await page.screenshot({path:path.join(out,seat+'-long-source.png')});await tap('[data-x="error24"][data-action="retry"]');assert(await page.locator('[data-x="error24"][data-action="retry"]').isDisabled());await page.waitForFunction(()=>view.textContent.includes('Touch Retry recovered'));assert(await page.evaluate(()=>mem['touch-retry-probe'].v.ok));await page.evaluate(()=>V.construction_todo=window.__retryV);});
  await test('render-error-cleanup',async()=>{
   await route('construction','todo');
   const state=await page.evaluate(async()=>{
    const v=V.construction_todo,oldErr=window.CCError24;
    V.construction_todo=async()=>{throw Object.assign(Error('Injected route failure'),{requestPath:'TEMP/touch-render-failure.json'});};
    window.CCError24=()=>{throw Error('Injected error-card failure');};
    try{await render();}finally{V.construction_todo=v;window.CCError24=oldErr;}
    return {spin:document.querySelector('#refresh').classList.contains('spin'),loading:!!view.querySelector('.loading'),text:view.innerText};
   });
   assert.equal(state.spin,false,'spinner cleaned after error-card throws');assert.equal(state.loading,false,'no stranded Loading view');assert(!/^Loading/i.test(state.text.trim()));
   const fallback=page.locator('#view .source-error-fallback27');assert(await fallback.isVisible(),'complete fallback card visible');
   assert.match(await fallback.innerText(),/This source could not refresh/);assert.match(await fallback.locator('.source-failure27').innerText(),/Source: TEMP\/touch-render-failure\.json/);assert.match(await fallback.innerText(),/Last good:/);assert.match(await fallback.innerText(),/Reason:/);assert.match(await fallback.innerText(),/saved information is kept/);
   assert.match(await fallback.locator('details').textContent(),/Injected route failure/);
   const retry=fallback.getByRole('button',{name:'Retry',exact:true});assert(await retry.isVisible());assert(await retry.isEnabled());
   await page.screenshot({path:path.join(out,seat+'-render-error-fallback.png')});
   await tap(retry);await page.waitForFunction(()=>!view.querySelector('.source-error-fallback27,.loading')&&!document.querySelector('#refresh').classList.contains('spin'));
   assert((await page.locator('#view').innerText()).length>0,'Retry renders recovered route');
  });
  await test('refresh-retry-spinner',async()=>{await route('construction','todo');await page.evaluate(()=>{window.__originalTouchRender=render;window.__touchRenders=0;render=async()=>{window.__touchRenders++;return window.__originalTouchRender();};});await tap('#refresh');await page.waitForFunction(()=>window.__touchRenders>=1);assert.equal(await page.evaluate(()=>window.__touchRenders),1);assert(!await page.locator('#refresh').evaluate(n=>n.classList.contains('spin')));await tap('#refresh');await page.waitForFunction(()=>window.__touchRenders===2);await page.evaluate(()=>render=window.__originalTouchRender);});
  await test('pull-to-refresh',async()=>{
   await route('construction','todo');await page.evaluate(()=>{
    document.activeElement?.blur();window.scrollTo(0,0);
    window.__pullOriginalRender=render;window.__pullCalls=0;window.__pullEvents=[];
    window.__pullListener=e=>window.__pullEvents.push({type:e.type,trusted:e.isTrusted});
    for(const type of ['touchstart','touchend','touchcancel'])window.addEventListener(type,window.__pullListener);
    window.__pullGate=new Promise(resolve=>window.__pullRelease=resolve);
    mem['touch-last-good']={t:123,v:{title:'Retained last good'}};
    sourceBackoff27.set(CCProfiles.cacheKey+'|touch-last-good',{until:Date.now()+300000,error:Error('Injected prior failure')});
    render=async()=>{window.__pullCalls++;await window.__pullGate;return window.__pullOriginalRender();};
   });
   try{
    assert.equal(await page.evaluate(()=>scrollY),0);assert.equal(await page.evaluate(()=>liveBusy()),false);
    await swipe(195,150,0,160);await page.waitForFunction(()=>window.__pullCalls===1);
    assert(await page.locator('#refresh').evaluate(n=>n.classList.contains('spin')),'pull spinner visible in flight');
    const retained=await page.evaluate(()=>({t:mem['touch-last-good']?.t,force:mem['touch-last-good']?.forceRefresh27,backoff:sourceBackoff27.has(CCProfiles.cacheKey+'|touch-last-good')}));
    assert.deepEqual(retained,{t:123,force:true,backoff:false},'pull retains last good and retries blocked source');
    await page.screenshot({path:path.join(out,seat+'-pull-inflight.png')});
    await page.evaluate(()=>window.__pullRelease());await page.waitForFunction(()=>!refreshing1204&&!document.querySelector('#refresh').classList.contains('spin'));
    await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>window.__pullCalls),1,'one refresh per pull');
    assert((await page.locator('#view').innerText()).length>0);
    const events=await page.evaluate(()=>window.__pullEvents);assert(events.some(e=>e.type==='touchstart')&&events.some(e=>e.type==='touchend'));assert(events.every(e=>e.trusted));assert(!events.some(e=>e.type==='touchcancel'));
    gestures.push({seat,kind:'page pull',refreshCalls:1,events,retainsLastGood:true});
   }finally{await page.evaluate(()=>{window.__pullRelease();render=window.__pullOriginalRender;for(const type of ['touchstart','touchend','touchcancel'])window.removeEventListener(type,window.__pullListener);delete mem['touch-last-good'];});}
  });
  await test('pull-touchmove-guards',async()=>{
   await route('construction','todo');
   assert.deepEqual(await page.evaluate(()=>[window,document,document.createTextNode('retargeted'),null].map(target=>pullBlocked1204(target))),[false,false,false,false],'non-Element targets do not throw');
   await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);window.__guardRender=render;window.__guardCalls=0;render=async()=>{window.__guardCalls++;return window.__guardRender();};});
   try{for(const overlay of ['sheet','photo','drawer']){
    await swipe(195,150,0,160,async()=>{
     assert(await page.evaluate(()=>down1204!==null),'page gesture armed before overlay appears');
     await page.evaluate(overlay=>{
      if(overlay==='sheet')sheet('<h2>Synthetic mid-gesture sheet guard</h2>');
      else if(overlay==='photo'){let box=document.querySelector('#cc-lightbox');if(!box){box=document.createElement('div');box.id='cc-lightbox';box.dataset.guardFixture='1';box.textContent='Synthetic mid-gesture photo guard';document.body.append(box);}box.hidden=false;}
      else {const drawer=document.createElement('aside');drawer.className='drawer-panel18';drawer.dataset.guardFixture='1';drawer.textContent='Synthetic mid-gesture drawer guard';drawer.style.cssText='position:fixed;inset:160px 10px 50px;z-index:9999;background:white';document.body.append(drawer);}
     },overlay);
    });
    assert(await page.evaluate(()=>down1204===null),'touchmove disarms page pull when overlay appears');
    assert.equal(await page.evaluate(()=>window.__guardCalls),0,overlay+' touchmove must not refresh board');
    assert(!await page.locator('#refresh').evaluate(n=>n.classList.contains('spin')));
    gestures.push({seat,kind:overlay+' appears during trusted page pull',refreshCalls:0});
    await page.screenshot({path:path.join(out,seat+'-pull-touchmove-'+overlay+'.png')});
    await page.evaluate(()=>{document.querySelector('#sheet').hidden=true;const photo=document.querySelector('#cc-lightbox');if(photo)photo.hidden=true;document.querySelectorAll('[data-guard-fixture]').forEach(n=>n.remove());});
   }}finally{await page.evaluate(()=>{render=window.__guardRender;document.querySelector('#sheet').hidden=true;document.querySelectorAll('[data-guard-fixture]').forEach(n=>n.remove());});}
  });
  await test('dispatch-sheet-touchswipe',async()=>{await route('construction','week');const b=page.locator('[data-x="visit27"]:visible').first();assert(await b.count(),'real dispatch visit required');await tap(b);assert(await page.locator('#sheet').isVisible());await tap('#sheetclose');assert(await page.locator('#sheet').isHidden());await tap(b);await page.evaluate(()=>{window.scrollTo(0,0);window.__overlayRender=render;window.__overlayCalls=0;render=async()=>{window.__overlayCalls++;return window.__overlayRender();};});const box=await page.locator('#sheetbody').boundingBox();await swipe(190,Math.max(200,box.y+60),0,150);assert(await page.locator('#sheet').isHidden(),'downward touch closes dispatch sheet');assert.equal(await page.evaluate(()=>window.__overlayCalls),0,'sheet swipe must not refresh board');gestures.push({seat,kind:'sheet close',refreshCalls:0});await page.evaluate(()=>render=window.__overlayRender);});
  await test('photo-swipe-close',async()=>{await route('construction','todo');await page.evaluate(()=>{spBuf=async()=>Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aTn8AAAAASUVORK5CYII='),c=>c.charCodeAt(0));view.insertAdjacentHTML('afterbegin','<article class="card">'+[1,2,3].map(n=>'<button data-x="fieldPhoto1204" data-path="fixture-'+n+'">Synthetic touch photo '+n+'</button>').join('')+'</article>');});await tap('[data-path="fixture-1"]');await page.waitForFunction(()=>document.querySelector('#cc-lightbox img')?.naturalWidth>0);await page.evaluate(()=>{window.scrollTo(0,0);window.__overlayRender=render;window.__overlayCalls=0;render=async()=>{window.__overlayCalls++;return window.__overlayRender();};});await swipe(290,400,-160,0);assert.equal(await page.locator('.cc-lb-count').textContent(),'2 / 3');await swipe(190,330,0,150);assert(await page.locator('#cc-lightbox').isHidden());assert.equal(await page.evaluate(()=>window.__overlayCalls),0,'photo swipes must not refresh board');gestures.push({seat,kind:'photo swipe/close',refreshCalls:0});await page.evaluate(()=>render=window.__overlayRender);});
  for(const action of ['ok','not_ok','snooze14d'])await test('Spend-'+action,async()=>{
   await seed('boards/spend/decisions.json',{keys:{},docs:{}});await route('construction','spend');
   const button=page.locator('[data-x="spendAction"][data-action="'+action+'"]:visible').first();
   if(seat==='lucas'){assert.equal(await button.count(),0,'owner-only Spend absent');return {reason:'Role access assertion only; no write control or write executed'};}
   const key=await button.getAttribute('data-key');assert(key);const decisionKey=await page.evaluate(async key=>{const f=await spendLoad();const row=[...f.flags,...f.history,...f.doubtful].find(r=>r.key===key);return row.decisionKey||key;},key);
   const before=h.events.length;await tap(button);await noWriteFailure();
   const events=h.events.slice(before).filter(e=>e.op==='write'&&e.path===root+'boards/spend/decisions.json');assert.equal(events.length,1);
   const saved=await page.evaluate(async key=>(await spJSON(spendPaths('decisions'),'no-store')).keys[key],decisionKey);assert.equal(saved.status,action);assert.equal(saved.who,'tcm@omnimechusa.com');assert(saved.at);
   await reloadRoute('construction','spend');await noWriteFailure();assert.deepEqual(await page.evaluate(async key=>(await spJSON(spendPaths('decisions'),'no-store')).keys[key],decisionKey),saved);
   assert(!await page.locator('[data-x="spendAction"][data-key="'+key+'"]:visible').count(),'resolved flag is no longer actionable');writeProof.push({seat,family:'Spend',action,key:decisionKey,reloadConfirmed:true,noInlineFailure:true});
  });
  await test('dispatch-dismiss',async()=>{
   await route('construction','week');await tap('[data-x="visit27"]:visible');const button=page.locator('#sheet [data-x="visitAction27"][data-action="dismiss"]');const id=await button.getAttribute('data-id');
   await tap(button);await noWriteFailure();assert(await page.locator('#sheet').isHidden());const saved=await page.evaluate(async id=>(await dbLoad('cc','dispatch-state27',0)).docs[id],id);assert.equal(saved.action,'dismiss');
   await reloadRoute('construction','week');await noWriteFailure();assert.deepEqual(await page.evaluate(async id=>(await dbLoad('cc','dispatch-state27',0)).docs[id],id),saved);assert(!await page.locator('[data-x="visit27"][data-id="'+id+'"]:visible').count(),'dismissed visit not active');writeProof.push({seat,family:'dispatch',id,reloadConfirmed:true,noInlineFailure:true});
  });
  for(const action of ['asked','received'])await test('lead-'+action,async()=>{
   const id='touch27-'+action;await seed('boards/leadtime/items.json',{docs:{[id]:{id,board:'construction',job:'TEMP touch fixture',vendor:'Synthetic',item:'Synthetic overlay row',po:'touch',orderedAt:'2026-12-01',stage:'ordered',status:'NOT RECEIVED',eta:'2026-12-20',notes:[]}}});await route('construction','leadtime');const before=new Set(personal.keys());
   await tap('[data-lead-row27="'+id+'"] [data-x="leadEdit27"][data-action="'+action+'"]');await tap('#lead-editor27 button');await noWriteFailure();await page.waitForFunction(()=>document.querySelector('#sheet').hidden);
   const status=await page.locator('[data-lead-row27="'+id+'"] [role="status"]').textContent();assert.match(status,seat==='owner'?/Saved and confirmed/:/Request saved in your drive/);
   await reveal(page.locator('[data-lead-row27="'+id+'"] [role="status"]'));await page.screenshot({path:path.join(out,seat+'-lead-'+action+'-confirmed.png')});
   if(seat==='lucas'){const record=exactRequest(before,'leadtime-requests',id);assert.equal(record.change.action,action);assert.equal(record.status,'pending');assert.equal(record.actor,'lucas');await reloadRoute('construction','leadtime');await noWriteFailure();await requestReadback('leadtime-requests',record);assert.equal(await page.evaluate(async id=>(await spJSON(leadPath,'no-store')).docs[id].stage,id),'ordered','queued change is not company completion');await reveal(page.locator('[data-lead-row27="'+id+'"] td').nth(8));writeProof.push({seat,family:'lead',action,id,requestId:record.id,reloadConfirmed:true,pending:true,noInlineFailure:true});}
   else{const saved=await page.evaluate(async id=>(await spJSON(leadPath,'no-store')).docs[id],id);assert(action==='asked'?saved.etaAskedAt&&saved.etaAskedBy==='tcm@omnimechusa.com':saved.stage==='delivered');await reloadRoute('construction','leadtime');await noWriteFailure();assert.deepEqual(await page.evaluate(async id=>(await spJSON(leadPath,'no-store')).docs[id],id),saved);await reveal(page.locator('[data-lead-row27="'+id+'"] td').nth(action==='asked'?7:8));writeProof.push({seat,family:'lead',action,id,reloadConfirmed:true,noInlineFailure:true});}
  });
  for(const action of ['keep','dismiss'])await test('suggestion-'+action,async()=>{
   const id='touch-suggestion';await seed('boards/parking/suggested27.json',{docs:{[id]:{id,title:'Synthetic TEMP suggestion',status:'suggested',kind:'business'}}});await route('ideas','parking');const button=page.locator('[data-x="suggestion27"][data-id="'+id+'"][data-action="'+action+'"]');if(seat==='lucas'){assert.equal(await button.count(),0,'owner-only suggestions absent');return {reason:'Role access assertion only; no write control or write executed'};}
   await tap(button);await noWriteFailure();const saved=await page.evaluate(async id=>(await dbLoad('parking','suggested27',0)).docs[id],id);assert.equal(saved.status,action==='keep'?'kept':'dismissed');
   await reloadRoute('ideas','parking');await noWriteFailure();assert.deepEqual(await page.evaluate(async id=>(await dbLoad('parking','suggested27',0)).docs[id],id),saved);if(action==='keep'){const kept=await page.evaluate(async id=>(await dbLoad('parking','items',0)).docs['suggested-'+id],id);assert.equal(kept.status,'Parked');assert.equal(kept.title,'Synthetic TEMP suggestion');}
   assert(!await page.locator('[data-x="suggestion27"][data-id="'+id+'"]:visible').count(),'suggestion no longer active');writeProof.push({seat,family:'suggestion',action,id,reloadConfirmed:true,noInlineFailure:true});
  });
  await test('todo-Done',async()=>{
   await route('construction','todo');await tap('.todo-chips27 [data-v="All"]');const button=page.locator('[data-x="wdone"]:visible').first();const item=await button.evaluate(b=>({key:b.dataset.opsKey,id:b.dataset.id,text:b.dataset.t,title:b.closest('.card').querySelector('.t')?.textContent.trim()}));assert(item.key&&item.title,'exact operating item identity');const before=new Set(personal.keys());
   await tap(button);await noWriteFailure();
   if(seat==='owner'){
    const saved=await page.evaluate(async key=>(await CCOperatingTodo24.read('construction',true)).docs[key],item.key);assert.equal(saved.status,'done');assert(saved.revision);assert.equal(saved.actor,'tcm');
    await reloadRoute('construction','todo');await noWriteFailure();assert.deepEqual(await page.evaluate(async key=>(await CCOperatingTodo24.read('construction',true)).docs[key],item.key),saved,'same exact Done revision after reload');
    const title=page.getByText(item.title,{exact:true});assert.equal(await title.count(),1,'selected card exists only in Done history');assert(await title.evaluate(n=>n.closest('details.reference27')?.querySelector('summary')?.textContent.startsWith('Done')),'selected card moved into Done');await tap(title.locator('xpath=ancestor::details[1]').locator('summary').first());await title.evaluate(n=>n.scrollIntoView({block:'center'}));
    writeProof.push({seat,family:'Done',key:item.key,revision:saved.revision,reloadConfirmed:true,cardInDone:true,noInlineFailure:true});
   }else{
    const record=exactRequest(before,'ops-requests',item.key);assert.deepEqual(record.patch,{status:'done'});assert.equal(record.actor,'lucas');assert.equal(record.status,'pending');await page.screenshot({path:path.join(out,'lucas-todo-Done-queued.png')});await reloadRoute('construction','todo');await noWriteFailure();await requestReadback('ops-requests',record);await tap('.todo-chips27 [data-v="All"]');const title=page.getByText(item.title,{exact:true});assert.equal(await title.count(),1,'queued item retained after reload');assert(!await title.evaluate(n=>n.closest('details.reference27')?.querySelector('summary')?.textContent.startsWith('Done')),'queued action is not company Done');await title.evaluate(n=>{for(let p=n.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});assert(await title.isVisible(),'queued item remains available until company writer applies it');await title.evaluate(n=>n.scrollIntoView({block:'center'}));writeProof.push({seat,family:'Done',key:item.key,requestId:record.id,reloadConfirmed:true,pending:true,noInlineFailure:true});
   }
  });
  await context.close();
 }}finally{await browser.close();h.server.close();await fs.writeFile(path.join(out,'own-overlay.json'),JSON.stringify([...personal],null,2));await fs.writeFile(path.join(out,'results.json'),JSON.stringify({engine:browser.version(),kind:'Chromium hasTouch mobile 390x844; real synced company feeds, synthetic personal Tasks, empty mail/calendar APIs, fake identities; synthetic PNG and lead/suggestion rows. No real auth UI, iOS device or installed acceptance.',overlay:h.privateDir,navigation,gestures,results,errors,ioFailures,writeProof,blockedOrigins:[...new Set(blocked)],personalOverlayFiles:[...personal.keys()],writes:h.events.filter(e=>e.op==='write').map(e=>({surface:e.surface,path:e.path}))},null,2));console.log('ARTIFACTS '+out);if(results.some(r=>r.status==='FAIL')||errors.length)process.exitCode=1;}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
