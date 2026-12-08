const fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require('playwright'),h=require('./parity-local.cjs');
const root='Open Construction Projects/Claude outputs/';
function clean(value){if(Array.isArray(value))return value.map(clean);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>!['ts','by','_at','_by','_byName','_checked'].includes(k)).map(k=>[k,clean(value[k])]));return value;}
async function main(){await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[];
try{for(const surface of ['artifact','app']){
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),namespace='pipe-contract-'+surface;
 await page.exposeFunction('__localIO',request=>h.io(namespace,request));await page.addInitScript(h.bootstrap);
 await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 if(surface==='artifact')await page.goto(origin+'/artifact/boards/pipe/index.html');else{
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);
  await page.evaluate(async()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=async()=> 'local-test';writeToken=async()=> 'local-test';cur.tab='tools';cur.sub.tools='pipe';await render();});
 }
 await page.waitForTimeout(1000);let frame=surface==='artifact'?page.mainFrame():await (await page.locator('#view #toolframe').elementHandle()).contentFrame();
 await frame.waitForFunction(()=>typeof CFG!=='undefined'&&CFG&&typeof RUNS!=='undefined'&&RUNS.length>=2);
 const before=JSON.parse(await h.io(namespace,{op:'read',relative:root+'boards/pipe/runs.json'}));const existing=Object.keys(before.docs)[0];
 await frame.locator('#lbl').fill('PARITY TEST ONLY');await frame.locator('#save').click();await page.waitForTimeout(500);
 const saved=JSON.parse(await h.io(namespace,{op:'read',relative:root+'boards/pipe/runs.json'}));const added=Object.keys(saved.docs).find(k=>!before.docs[k]);if(!added)throw Error(surface+': Save run did not write');
 if(surface==='artifact')await frame.locator('[data-tab="log"]').click();else await page.locator('#tooltabs button').filter({hasText:'Run log'}).click();await page.waitForTimeout(200);
 await frame.locator('input[data-act]').evaluateAll((nodes,id)=>{const n=nodes.find(n=>n.dataset.act===id);n.value='123.45';n.dispatchEvent(new Event('input',{bubbles:true}));},existing);
 await frame.locator('[data-saveact]').evaluateAll((nodes,id)=>nodes.find(n=>n.dataset.saveact===id).click(),existing);await page.waitForTimeout(500);
 const after=JSON.parse(await h.io(namespace,{op:'read',relative:root+'boards/pipe/runs.json'}));if(after.docs[existing].actMat!==123.45)throw Error(surface+': actual cost did not save');
 results.push({surface,savedRun:clean(saved.docs[added]),existingId:existing,actualUpdate:clean(after.docs[existing])});await page.close();
}
}finally{await browser.close();h.server.close();}
const same=JSON.stringify(results[0].savedRun)===JSON.stringify(results[1].savedRun)&&JSON.stringify(results[0].actualUpdate)===JSON.stringify(results[1].actualUpdate);
await fs.writeFile(path.join(h.report,'pipe-record-contract.json'),JSON.stringify({same,results},null,2));console.log(JSON.stringify({pipeSavedRunAndActualsSame:same}));if(!same)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
