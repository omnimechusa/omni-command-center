// Synthetic failed sources in a browser; no live identity or business writes.
process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-27';process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();const proof=[];
 const own=new Map(),folders=new Set();
 async function io(r){
  if(r.op==='own-root')return {id:'isolated-own-root'};
  if(r.relative?.startsWith('Apps')){const key=r.relative;if(r.op==='write'){let body;try{body=JSON.parse(r.content);}catch{}if(body?.folder)folders.add(key+'/'+body.name);else own.set(key,r.content);return {id:key};}if(r.op==='read'){if(own.has(key))return own.get(key);throw Object.assign(Error('404 isolated own file'),{status:404});}if(r.op==='stat'){if(own.has(key)||folders.has(key))return {id:key,eTag:'isolated'};throw Object.assign(Error('404 isolated own folder'),{status:404});}if(r.op==='list')return [];}
  return h.io('team24',r);
 }
 async function seat(page,person){await page.evaluate(person=>{DEMO=false;const p=person==='owner'?CCTeams21.ownerProfile('tcm@omnimechusa.com'):CCTeams21.profile(person);account={username:p.email};token=async()=> 'software-fixture';scopedToken=token;writeToken=token;CCProfiles.set(p,p.email);},person);}
 async function broken(page,action){await page.evaluate(async action=>{cur.tab='command';cur.sub.command='today';V.command_today=async()=>{throw Object.assign(Error('Persistent source probe '+action),{status:403,requestPath:GRAPH+spItem(board('dispatch/week.json'))+'/content'});};await render();},action);}
 try{for(const person of ['owner','lucas']){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  await page.exposeFunction('__localIO',io);await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCBadges27);
  await seat(page,person);
  for(const status of [403,404,0]){
   await page.evaluate(async status=>{
    window.__retryProbe27={calls:0,repaired:false};cur.tab='command';cur.sub.command='today';
    V.command_today=async()=>{const row=await data('retry-probe27',async()=>{__retryProbe27.calls++;if(!__retryProbe27.repaired)throw requestFailure23('GET','/drives/fixture/root:/boards/source-probe.json:/content',status,status===0?'Network offline':'Source denied or absent');return {title:'Source refreshed successfully'};});return '<article class="card"><h2>'+row.title+'</h2></article>';};
    delete mem['retry-probe27'];sourceBackoff27.clear();await render();
   },status);
   assert.equal(await page.locator('.actionable-error24 details').evaluate(n=>n.open),false);
   const error=page.locator('.source-failure27');await error.waitFor();assert.match(await error.innerText(),/boards\/source-probe\.json/);assert.match(await error.innerText(),/Last good: not available/);assert.match(await error.innerText(),/Reason:/);
   if(status===403)await page.screenshot({path:path.join(h.report,'addon27-source-denied-'+person+'-390.png')});
   if(status)await page.evaluate(async()=>{try{await data('retry-probe27',()=>{throw Error('Must respect backoff');});}catch{};});
   await page.evaluate(()=>{__retryProbe27.repaired=true;});await page.locator('[data-action="retry"]').tap();await page.waitForFunction(()=>view.textContent.includes('Source refreshed successfully'));
   assert.equal(await page.evaluate(()=>__retryProbe27.calls),2);assert.equal(await page.locator('#refresh').evaluate(n=>n.classList.contains('spin')),false);assert.equal(await page.locator('.actionable-error24').count(),0);
   proof.push({person,status,sourceVisible:true,reasonVisible:true,retryTaps:1,actualFetchCalls:2,recovered:true,spinnerStopped:true});
  }
  const stale=await page.evaluate(async()=>{const t=Date.parse('2026-12-15T18:00:00Z');mem['last-good27']={v:{title:'Last good value'},t,maxAgeMin:5};let calls=0;const load=()=>{calls++;throw Object.assign(Error('Source no longer readable'),{status:403,requestPath:'/drives/fixture/root:/boards/stale.json:/content'});};await data('last-good27',load);mem['last-good27'].forceRefresh27=true;sourceBackoff27.delete(CCProfiles.cacheKey+'|last-good27');const value=await data('last-good27',load);return {calls,date:value.__sourceFailure.date,value:value.title,t:mem['last-good27'].t};});assert.equal(stale.calls,2);assert.equal(stale.date,'2026-12-15T18:00:00.000Z');assert.equal(stale.value,'Last good value');proof.push({person,lastGoodRetained:true,retryRetainsOriginalDate:true});
  await page.evaluate(()=>{window.__openedSource27=[];window.open=url=>__openedSource27.push(url);view.innerHTML=CCError24(Object.assign(Error('Injected source error'),{status:403,requestPath:GRAPH+spItem(board('dispatch/week.json'))+'/content'}));});
  await page.locator('[data-action="open"]').tap();const opened=await page.evaluate(()=>__openedSource27);assert.equal(opened.length,1);assert.match(opened[0],/^https:\/\/omnimechusa\.sharepoint\.com\/sites\/OmniMech\/Shared%20Documents\//);assert(opened[0].endsWith('/boards/dispatch/week.json'));proof.push({person,openSourceUsesSharePoint:true,bareGraphUrl:false});
  await page.evaluate(()=>{window.__savedDbWrite27=dbWrite;dbWrite=async()=>{throw Object.assign(Error('Injected denied decision write'),{status:403,requestPath:'/drives/fixture/root:/ui-decisions24.json:/content'});};});
  await page.locator('[data-action="dismiss"]').tap();await page.locator('.write-result27').waitFor();assert.match(await page.locator('.write-result27').innerText(),/refused current access/);assert.equal(await page.locator('.actionable-error24').count(),1,'Failed Dismiss must not falsely remove the card');proof.push({person,deniedDismissKeepsCard:true,plainEnglishWriteFailure:true});await page.evaluate(()=>dbWrite=window.__savedDbWrite27);
  for(const action of ['dismiss','snooze']){
   await broken(page,action);await page.locator('[data-action="'+action+'"]').tap();await page.waitForFunction(()=>!!view.querySelector('.source-muted27'));assert.equal(await page.locator('.source-muted27').evaluate(n=>n.open),false);assert.equal(await page.locator('.write-result27').count(),0);
   await page.reload();await page.waitForFunction(()=>window.CCBadges27);await seat(page,person);await broken(page,action);assert.equal(await page.locator('.source-muted27').evaluate(n=>n.open),false,'The whole source card stays muted after reload');assert.equal(await page.locator('.source-muted27 .actionable-error24').count(),1,'Source details and Retry remain available inside Done/reference');proof.push({person,action,reloadPersists:true,wholeCardCollapsed:true,sourceAndRetryRetained:true});
  }
  await page.screenshot({path:path.join(h.report,'addon27-retry-'+person+'-390.png')});await page.close();
 }
 await fs.writeFile(path.join(h.report,'addon27-retry.json'),JSON.stringify({at:new Date().toISOString(),kind:'Chromium touch contexts; fake identities/injected source failures, no Microsoft sign-in or live writes',proof},null,2));console.log('PASS '+proof.length+' source-failure/retry/last-good cases; Retry uses taps, no stale backoff loop.');
 }finally{await browser.close();h.server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;h.server.close();});
