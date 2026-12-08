const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
async function main(){await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[];
try{for(const surface of ['artifact','app'])for(const width of [390,1440]){const page=await browser.newPage({viewport:{width,height:1000}});const ns='jobs-'+surface+'-'+width;await page.exposeFunction('__localIO',req=>h.io(ns,req));await page.addInitScript(h.bootstrap);await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 await page.goto(origin+'/'+surface+'/?demo');if(surface==='artifact'){if(await page.locator('#ccOpenAnyway').count())await page.locator('#ccOpenAnyway').click();await page.waitForTimeout(22000);}else{await page.waitForFunction(()=>window.MOCK);await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=token;writeToken=token;});}
 for(const mode of ['construction','service','review']){
 if(surface==='artifact'){await page.locator('[data-top="Construction"]').click();await page.locator('[data-sub="jb-'+mode+'"]').click();}else await page.evaluate(async mode=>{cur.tab=mode==='service'?'service':mode==='review'?'bonus':'construction';cur.sub[cur.tab]=mode==='review'?'review':'jobs';await render();},mode);
 await page.waitForTimeout(1500);const evidence=await page.evaluate(()=>{const root=document.querySelector('[data-ccview="jobboard"]')?.shadowRoot,app=root?.querySelector('#app'),text=app?.innerText||'';return {textLength:text.length,controls:root?.querySelectorAll('button,select').length||0,error:/Couldn.t|could not be loaded|Loading/.test(text),hasSource:!!window.__BOARD__,sourceRecords:Object.keys(window.__BOARD__?.jobs||{}).length};});
 if(evidence.error||!evidence.controls||evidence.textLength<300)throw Error('Job Board unavailable '+JSON.stringify({surface,width,mode,...evidence}));if(surface==='app'&&mode==='construction'){
  const before=h.events.length;await page.locator('[data-ccview="jobboard"] #updJob').click();
  for(let t=0;t<60&&!h.events.slice(before).some(e=>e.path?.endsWith('/cc/inbox.json'));t++)await page.waitForTimeout(100);
  const writes=h.events.slice(before);if(!writes.some(e=>e.path?.endsWith('/jobboard/updateRequests.json'))||!writes.some(e=>e.path?.endsWith('/cc/inbox.json')))throw Error('Job update did not preserve request and queue it');
  await page.evaluate(()=>CC.requestJobboardUpdate({scope:'all',key:null}));evidence.jobAndAllRequestsQueued=true;
 }
 results.push({surface,width,mode,...evidence});await page.screenshot({path:path.join(h.report,surface+'-'+width+'-jobboard-'+mode+'-verified.png')});
 }await page.close();
}}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'jobboard-contract.json'),JSON.stringify(results,null,2));}console.log(JSON.stringify(results));}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
