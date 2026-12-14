process.env.CC_LIVE_SYNC='1';process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-23';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),vm=require('node:vm'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,b=await chromium.launch();
 try{
  const context=await b.newContext(),p=await context.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route(origin+'/seed23',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated quota fixture</title>'}));await p.goto(origin+'/seed23');
  const cdp=await context.newCDPSession(p);await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:1024*1024});
  const filled=await p.evaluate(async()=>{
   localStorage.setItem('omni.c.legacy-feed',JSON.stringify({secret:'old data'}));let localBytes=0,cacheBytes=0,localError,cacheError;
   try{for(let i=0;i<200;i++){localStorage.setItem('quota-test-only-'+i,'x'.repeat(65536));localBytes+=131072;}}catch(e){localError=e.name;}
   const cache=await caches.open('quota-fixture-old');try{for(let i=0;i<256;i++){await cache.put('/quota-old-data-'+i,new Response(new Uint8Array(262144)));cacheBytes+=262144;}}catch(e){cacheError=e.name;}
   return {localBytes,cacheBytes,localError,cacheError,before:null};
  });assert.equal(filled.localError,'QuotaExceededError');assert.equal(filled.cacheError,'QuotaExceededError');
  await p.exposeFunction('__localIO',r=>h.io('quota23',r));await p.addInitScript(h.bootstrap);await p.addInitScript(()=>window.__parityAutoExpand18=false);
  await p.goto(origin+'/app/?demo');await p.waitForFunction(()=>window.CCStorage23&&document.querySelector('#tabs [data-tab=ideas]'));
  await p.evaluate(async()=>{cur.tab='command';cur.sub.command='today';await render();await data('quota-feed-payload',async()=>({proof:'network value retained in memory'}));store.set('c.forbidden',{proof:'must remain in memory'});store.set('route',cur);});
  const state=await p.evaluate(async()=>({shell:document.querySelectorAll('#tabs [data-tab]').length,text:view.innerText.length,refresh:!!document.querySelector('#refresh'),profileError:!!view.querySelector('.profile-error22'),legacy:localStorage.getItem('omni.c.legacy-feed'),persisted:Object.keys(localStorage).filter(k=>k.startsWith('omni.')&&!CCStorage23.preference(k.slice(5))),memory:mem['quota-feed-payload']?.v.proof,estimate:await CCStorage23.measure()}));
  assert(state.shell>=12&&state.refresh&&state.text>100&&!state.profileError);assert.equal(state.legacy,null);assert.deepEqual(state.persisted,[]);assert.equal(state.memory,'network value retained in memory');assert(state.estimate.quota>0);assert.deepEqual(errors,[]);
  const shot=path.join(h.report,'v56-quota-full-shell.png');await p.screenshot({path:shot});await fs.copyFile(shot,path.resolve('docs/evidence-23/v56-quota-full-shell.png'));
  await p.evaluate(async()=>{cur.sub.command='feeds';await render();});assert.match(await p.locator('#view').innerText(),/Browser storage usage/);await p.screenshot({path:path.join(h.report,'v56-quota-feeds.png')});
  await fs.writeFile(path.join(h.report,'quota23.json'),JSON.stringify({filled,state,errors},null,2));
  // Service worker install/activate must finish even when every cache write fails.
  const handlers={},deleted=[],ctx={URL,Set,Promise,Request,Response,fetch:async()=>new Response('shell'),caches:{keys:async()=>['legacy-data','omni-cc-v55','omni-cc-v56'],delete:async k=>deleted.push(k),open:async()=>({keys:async()=>[],put:async()=>{throw new DOMException('disk full','QuotaExceededError');}})},self:{registration:{scope:origin+'/'},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}}};
  vm.runInNewContext(await fs.readFile('sw.js','utf8'),ctx);let pending;handlers.install({waitUntil:v=>pending=v});await pending;handlers.activate({waitUntil:v=>pending=v});await pending;assert(deleted.includes('legacy-data')&&deleted.includes('omni-cc-v55'));
  console.log('PASS quota: actual localStorage + Cache Storage exhaustion; full shell and synced data; memory-only feeds; usage/quota visible; all cache puts failing cannot block SW install/activation');
 }finally{await b.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
