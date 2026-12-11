/* Real files read only; native run writes go to the parity harness TEMP overlay. */
process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-21';
const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,b=await chromium.launch();
 try{
  const page=await b.newPage({viewport:{width:Number(process.env.R21_WIDTH||1440),height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__localIO',async request=>{
   if(request.op==='read'&&request.relative){const rel=request.relative.slice(request.relative.indexOf('boards/')+7);if(process.env.R21_LIVE_FEEDS!=='1'&&['dispatch/week.json','metrics/departments.json','metrics/team-departments.json','timecards/people.json'].includes(rel))return fs.readFile(path.join('C:/OmniAgent/round21-proof/views',rel),'utf8');}
   if(request.op==='read'&&request.relative){const rel=request.relative.slice(request.relative.indexOf('boards/'));if(rel.startsWith('boards/cc/'))try{return await fs.readFile(path.join(process.cwd(),'shared21',rel),'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}}
   return h.io('routes21',request);
  });
  await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);
  await page.context().route('**/*',route=>route.request().url().startsWith(origin)||/^(blob:|data:)/.test(route.request().url())?route.continue():route.abort());
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK&&window.CCBadgeRoutes21);
  await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'fixture';scopedToken=token;writeToken=token;});
  let routes=await page.evaluate(()=>Object.keys(TABS).flatMap(tab=>subsOf(tab).map(([sub,label])=>({tab,sub,label}))));if(process.env.R21_ROUTES)routes=routes.filter(r=>process.env.R21_ROUTES.split(',').includes(r.tab+'/'+r.sub));
  const results=[];
  for(const route of routes){const before=errors.length;
   await page.evaluate(async r=>{cur.tab=r.tab;cur.sub[r.tab]=r.sub;await render();},route);await page.waitForTimeout(500);
   const result=await page.evaluate(()=>{const host=document.getElementById('view'),text=host.innerText+'\n'+[...host.querySelectorAll('*')].filter(n=>n.shadowRoot).map(n=>[...n.shadowRoot.children].filter(x=>x.tagName!=='STYLE').map(x=>x.innerText||'').join('\n')).join('\n');return {actual:{tab:cur.tab,sub:sub()},text,cards:host.querySelectorAll('.card').length,emptyShells:[...host.querySelectorAll('details')].filter(n=>!n.querySelector('.list-body18')?.textContent.trim()).length,dispatchCardOverflow:[...host.querySelectorAll('.dispatch-matrix21 article.card')].filter(c=>c.scrollWidth>c.clientWidth+2).length,overflow:document.documentElement.scrollWidth>innerWidth};});
   results.push({...route,...result,errors:errors.slice(before)});
   if(process.env.R21_SHOTS)await page.screenshot({path:path.join(h.report,route.tab+'-'+route.sub+'-'+(process.env.R21_WIDTH||1440)+'.png'),fullPage:false});
  }
  await fs.writeFile(path.join(h.report,process.env.R21_ROUTES?'routes-targeted-21.json':'routes-21.json'),JSON.stringify(results,null,2));
  const defects=results.filter(r=>r.errors.length||r.actual.tab!==r.tab||r.actual.sub!==r.sub||r.overflow||r.dispatchCardOverflow||/This tab is not built yet|This view hit an error|Shared tool source unavailable/.test(r.text));
  console.log(JSON.stringify({routes:results.length,defects:defects.map(r=>({tab:r.tab,sub:r.sub,actual:r.actual,overflow:r.overflow,dispatchCardOverflow:r.dispatchCardOverflow,errors:r.errors})),privateReport:path.join(h.report,process.env.R21_ROUTES?'routes-targeted-21.json':'routes-21.json')}));
  process.exitCode=defects.length?1:0;
 }finally{await b.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
