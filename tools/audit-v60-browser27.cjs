// v60 code + current parity bootstrap + read-only current synced files. No auth.
process.env.CC_APP_ROOT=require('node:path').join(require('node:os').tmpdir(),'round27-compat-base60');
process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
const out=path.resolve(__dirname,'../docs/evidence-27/'+(process.env.CC_COMPAT_RECHECK?'compatibility-browser-v60-recheck.json':'compatibility-browser-v60.json'));
(async()=>{
 await new Promise(r=>h.server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[],reads=[],pageErrors=[];
 try{for(const person of ['owner','lucas']){
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:900}});
  let active='boot';
  page.on('pageerror',e=>pageErrors.push({person,route:active,reason:e.message,stack:e.stack}));
  await page.exposeFunction('__localIO',async request=>{
   const row={person,route:active,op:request.op,path:request.relative||request.args?.store||request.args?.p||'',method:request.args?.method||'GET'};reads.push(row);
   if(request.op==='write'||request.args?.method&&request.args.method!=='GET'||['own-invite','own-root'].includes(request.op)){row.reason='Nonlive mutation blocked';throw Error(row.reason);}
   if(['mail','calendar','todo'].includes(request.op))return {value:[]};
   try{return await h.io('compat-v60-'+person,request);}catch(e){row.reason=e.message;throw e;}
  });
  await page.addInitScript(h.bootstrap);
  await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCTeamRoutes25);
  await page.waitForTimeout(1800); // Finish demo boot reads before changing profile epoch.
  await page.evaluate(person=>{
   DEMO=false;const p=person==='owner'?CCTeams21.ownerProfile('tcm@omnimechusa.com'):CCTeams21.profile(person);account={username:p.email};token=async()=>'offline';scopedToken=token;writeToken=token;CCProfiles.set(p,p.email);
   window.__compatErrors=[];
   const prior=window.CCError24;window.CCError24=function(e){window.__compatErrors.push({reason:e?.message||String(e),stack:e?.stack,source:e?.requestPath});return prior(e);};
  },person);
  await page.evaluate(async()=>{cur.tab='command';cur.sub.command='today';await render();});
  await page.waitForTimeout(800);
  const routes=process.env.CC_COMPAT_RECHECK?[{tab:'command',sub:'today'},{tab:'command',sub:'email'}]:await page.evaluate(()=>Object.keys(TABS).flatMap(tab=>subsOf(tab).map(([sub])=>({tab,sub}))));
  for(const route of routes){active=route.tab+'/'+route.sub;const begin=reads.length;
   try{
    await page.evaluate(async r=>{window.__compatErrors=[];cur.tab=r.tab;cur.sub[r.tab]=r.sub;await render();},route);
    await page.waitForTimeout(150);
    const state=await page.evaluate(()=>({actual:cur.tab+'/'+sub(),errors:window.__compatErrors,panels:[...view.querySelectorAll('.actionable-error24')].map(n=>n.innerText),couldNotRefresh:/Could not refresh/i.test(view.innerText),characters:view.innerText.length}));
    results.push({person,route:active,...state,reads:reads.slice(begin)});
   }catch(e){results.push({person,route:active,runnerError:e.message,reads:reads.slice(begin)});}
   console.log(person,active,results.at(-1).couldNotRefresh?'COULD_NOT_REFRESH':results.at(-1).runnerError?'RUNNER_ERROR':'rendered');
  }
  await page.close();
 }}finally{
  await browser.close();h.server.close();await fs.writeFile(out,JSON.stringify({baseline:'5edb09b',appRoot:process.env.CC_APP_ROOT,bootstrap:'current tools/parity-local.cjs',limitations:'Local browser only. Empty synthetic personal mail/calendar/tasks. All mutations blocked. Static optional asset failures are not causal unless a route errors. Feed reads are cached by parity bootstrap on first access; not an atomic feed snapshot.',results,pageErrors,reads},null,2));
 }
 console.log('OUTPUT '+out);
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
