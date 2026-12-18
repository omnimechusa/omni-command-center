// Private actual-feed R27 regression replay; all writes stay in the inherited temporary overlay.
const fs0=require('node:fs'),path0=require('node:path'),os0=require('node:os'),Module=require('node:module');
if(!process.env.CC_EVIDENCE28)throw Error('CC_EVIDENCE28 must name a private local screenshot/evidence directory');
process.env.CC_EVIDENCE28=require('./pc28/local_evidence28.cjs').workingDirectory(process.env.CC_EVIDENCE28);
process.env.CC_LIVE_SYNC='1';
let s=fs0.readFileSync(path0.join(__dirname,'test-round27-browser.cjs'),'utf8');
const cut=' try{\n  if(process.env.CC_R27_BADGES_ONLY)';
s=s.replace(/\r\n/g,'\n');if(!s.includes(cut))throw Error('R27 harness changed; review adapter');s=s.slice(0,s.indexOf(cut));
s=s.replace('await fs.mkdir(h.report,{recursive:true});','h.report=process.env.CC_EVIDENCE28;await fs.mkdir(h.report,{recursive:true});');
s=s.replace("page.on('console',","if(process.env.CC_SCREENSHOT_CLOCK)await page.clock.setFixedTime(new Date(process.env.CC_SCREENSHOT_CLOCK));page.on('console',");
s=s.replace("serviceWorkers:'block',viewport","serviceWorkers:'block',timezoneId:'America/Los_Angeles',viewport");
s=s.replace('chromium.launch()','chromium.launch(process.env.CC_BROWSER_EXECUTABLE?{executablePath:process.env.CC_BROWSER_EXECUTABLE}:{})');
s=s.replaceAll("'r27-'","'r28-'");
s=s.replace("const state=await page.evaluate(()=>({tab:","await page.evaluate(async()=>{await bgBadges();await CCBadges27.refresh(true);paintNav();});const state=await page.evaluate(()=>({tab:");
const runner=new Module(__filename,module);runner.filename=__filename;runner.paths=module.paths;
runner._compile(s+String.raw`
 try{
 const watched=['app.js','app5.js','app24.js','app27.js','index.html','config.js','lib/hub28.js','round27.css','styles.css'];
 const sourceHash=async()=>Object.fromEntries(await Promise.all(watched.map(async f=>[f,await fs.readFile(path.join(h.app,f)).then(b=>require('node:crypto').createHash('sha256').update(b).digest('hex')).catch(()=>null)])));
 const beforeHashes=await sourceHash();const evidence=[];
 for(const width of [390,1440])for(const person of ['owner','lucas']){
 const page=await open(width);await seat(page,person);await page.evaluate(async()=>{await syncToolCatalog();await render();paintNav();});
 const routes=await page.evaluate(()=>{paintNav();const listed=[...document.querySelectorAll('#tabs [data-tab]')].flatMap(n=>{const tab=n.dataset.tab;return subsOf(tab).filter(([key])=>CCProfiles.allowedTab(tab,key)).map(([key])=>[tab,key]);});if(CCProfiles.owner())for(const [key] of TABS.admin||[])if(CCProfiles.allowedTab('admin',key)&&!listed.some(([t,s])=>t==='admin'&&s===key))listed.push(['admin',key]);return listed;});
 assert(routes.length>0);assert.equal(new Set(routes.map(r=>r.join('/'))).size,routes.length);
 for(const [tab,key] of routes){try{await route(page,tab,key,person,width);}catch(e){results.push({person,width,route:tab+'/'+key,status:'FAIL',fail:[e.message]});console.log('FAIL',person,width,tab+'/'+key,e.message);}}
 evidence.push({person,width,registeredRoutes:routes.length});await page.close();
 }
 const afterHashes=await sourceHash(),changedSources=watched.filter(f=>beforeHashes[f]!==afterHashes[f]);
 const summary={routes:results.length,pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length,pageErrors:errors.length};
 await fs.writeFile(path.join(h.report,'browser28-private.json'),JSON.stringify({at:new Date().toISOString(),scope:'Real synced shared feeds, existing dated owner GET exports, fake browser identities and Lucas Graph fixtures; no real MSAL acceptance. All network outside loopback blocked; source writes use temporary overlay only.',clock:process.env.CC_SCREENSHOT_CLOCK||'unfrozen',beforeHashes,afterHashes,changedSources,evidence,summary,results,inventory,errors},null,2));
 console.log(JSON.stringify(summary));if(changedSources.length||summary.fail||summary.pageErrors||summary.routes!==evidence.reduce((n,r)=>n+r.registeredRoutes,0))process.exitCode=1;
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
`,__filename);
