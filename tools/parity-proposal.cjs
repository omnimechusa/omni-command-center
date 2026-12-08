const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
async function main(){await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[];
try{for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:1000}});await page.exposeFunction('__localIO',req=>h.io('proposal-'+width,req));await page.addInitScript(h.bootstrap);
 await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);await page.evaluate(async()=>{cur.tab='sales';cur.sub.sales='act';await render();});
 const menu=page.locator('#tooltabs button').filter({hasText:/^Tools/});await menu.waitFor();await menu.click();await page.waitForTimeout(300);
 const title=await menu.textContent();if(!/13/.test(title))throw Error('Proposal Tools must include all 13 artifact entries');
 const frame=await (await page.locator('#view #toolframe').elementHandle()).contentFrame();await frame.locator('[data-tool="elec"],[data-tool="electrical"]').first().click();
 await page.waitForFunction(()=>cur.tab==='tools'&&sub()==='elec');await page.waitForTimeout(400);
 const calculator=await (await page.locator('#view #toolframe').elementHandle()).contentFrame();await calculator.waitForFunction(()=>window.__PX?.src==='sharepoint');
 await page.screenshot({path:path.join(h.report,'app-'+width+'-proposal-electrical-fixed.png')});
 results.push({width,tools:13,electricalInApp:true,prices:'sharepoint'});await page.close();
}}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'proposal-contract.json'),JSON.stringify(results,null,2));}
console.log(JSON.stringify(results));}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
