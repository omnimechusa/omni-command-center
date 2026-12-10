process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-18';
const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
async function main(){
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[];
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.exposeFunction('__localIO',req=>h.io('round18-'+width,req));await page.addInitScript(h.bootstrap);
  await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.addInitScript(()=>window.__parityAutoExpand18=false);
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=token;writeToken=token;});
  const routes=await page.evaluate(()=>Object.keys(TABS).flatMap(tab=>subsOf(tab).map(([key,label])=>({tab,key,label}))));
  for(const route of routes.filter(r=>!process.env.CC_ROUTES||process.env.CC_ROUTES.split(',').includes(r.tab+'/'+r.key))){
   await page.evaluate(async({tab,key})=>{cur.tab=tab;cur.sub[tab]=key;await render();},route);await page.waitForTimeout(250);
   const row=await page.evaluate(()=>({route:cur.tab+'/'+sub(),overflow:document.documentElement.scrollWidth>innerWidth,errors:[...document.querySelectorAll('#view .err')].map(x=>x.textContent),headings:[...document.querySelectorAll('#view>details>summary')].map(x=>x.textContent),lists:document.querySelectorAll('[data-list18]').length,topSource:!!document.querySelector('#source-top18 .cc-route-asof')}));
   results.push({width,...route,...row,pageErrors:errors.splice(0)});
   if(route.key===routes.find(r=>r.tab===route.tab)?.key)await page.screenshot({path:path.join(h.report,route.tab+'-'+width+'-after.png'),fullPage:true});
   if(route.key==='spend'||route.key==='materials'||route.key==='jobs'||route.key==='todo'||route.key==='due')await page.screenshot({path:path.join(h.report,route.tab+'-'+route.key+'-'+width+'-after.png'),fullPage:true});
   console.log(JSON.stringify(results.at(-1)));
  }
  await page.close();
 }}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,process.env.CC_ROUTES?'ui-18-targeted.json':'ui-18.json'),JSON.stringify(results,null,2));}
 if(results.some(r=>r.overflow||r.errors.length||r.pageErrors.length))process.exitCode=1;
}
main().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
