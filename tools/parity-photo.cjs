const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
const root='Open Construction Projects/Claude outputs/';
async function main(){await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[];
try{for(const width of [390,1440]){const ns='photo-'+width,page=await browser.newPage({viewport:{width,height:1000}});await page.exposeFunction('__localIO',req=>h.io(ns,req));await page.addInitScript(h.bootstrap);
 await page.context().route('https://parity.local.invalid/photo/*',async r=>{try{const value=await h.io(ns,{op:'photo',relative:new URL(r.request().url()).pathname.split('/').pop()});await r.fulfill({contentType:'image/jpeg',body:Buffer.from(value.base64,'base64')});}catch{await r.fulfill({status:404,body:''});}});
 await page.context().route('**/*',r=>r.request().url().startsWith('https://parity.local.invalid/')?r.fallback():r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);await page.evaluate(async()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=async()=> 'local-test';writeToken=async()=> 'local-test';cur.tab='marketing';cur.sub.marketing='content';await render();});await page.locator('[data-x="contentLayout11"][data-mode="artifact"]').click();
 await page.locator('[data-phpick]').first().waitFor();await page.waitForTimeout(600);
 const postsBefore=await h.io(ns,{op:'read',relative:root+'boards/content/posts.json'}),traceBefore=JSON.parse(await h.io(ns,{op:'read',relative:root+'boards/content/phototrace.json'}));
 const keys=await page.locator('[data-phpick]').evaluateAll(nodes=>[...new Set(nodes.map(n=>n.dataset.phpick))]);let pick;
 const sources=JSON.parse(await h.io(ns,{op:'read',relative:root+'boards/cc/apptools/round11/content-photosrc.json'})).keys||{};
 for(const key of keys.filter(k=>sources[k]?.job&&sources[k]?.date)){await page.locator('[data-phpick="'+key+'"]').first().click();await page.waitForTimeout(1000);if(await page.locator('[data-phset="'+key+'"]').count()){pick=page.locator('[data-phset="'+key+'"]').first();break;}await page.locator('[data-phpick="'+key+'"]').first().click();}
 if(!pick){await fs.writeFile(path.join(h.report,'photo-picker-state.txt'),await page.locator('body').innerText());throw Error('No source photo available for real queue');}const selected=await pick.evaluate(n=>({...n.dataset}));await pick.click();await page.waitForTimeout(1000);
 const after=JSON.parse(await h.io(ns,{op:'read',relative:root+'boards/content/phototrace.json'})),saved=after.files[selected.phset];
 if(saved.item!==selected.item||saved.name!==selected.name||saved.dir!==selected.dir)throw Error('Photo picker saved a different source');
 if(postsBefore!==await h.io(ns,{op:'read',relative:root+'boards/content/posts.json'}))throw Error('Photo selection rewrote approved copy');
 for(const key of Object.keys(traceBefore.files))if(key!==selected.phset&&JSON.stringify(traceBefore.files[key])!==JSON.stringify(after.files[key]))throw Error('Unrelated photo trace changed');
 await page.locator('#week').selectOption('2026-W50');await page.waitForTimeout(300);const upcoming=await page.locator('[data-id="w50-blog-cs-3"]').count();if(!upcoming)throw Error('Upcoming posts hidden by brief scalar');
 await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(h.report,'app-'+width+'-content-week50-fixed.png')});results.push({width,photoSavedExactSource:true,postCopyUntouched:true,otherPhotoPicksUntouched:true,week50BriefWorks:true});await page.close();
}}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'photo-contract.json'),JSON.stringify(results,null,2));}console.log(JSON.stringify(results));}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
