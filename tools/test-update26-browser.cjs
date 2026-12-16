// Actual temporary Edge PWA installation. No Microsoft identity or user profile.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const app=path.resolve(__dirname,'..'),out=path.join(os.homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/cc-fixes-1204/shots-26');
(async()=>{
 let version=59;const requests=[],oldWorker=execFileSync('git',['show','3e26e4f:sw.js'],{cwd:app,encoding:'utf8'});
 assert(oldWorker.includes('omni-cc-v59'),'Rebase onto v59 main before testing the legacy upgrade');
 const server=http.createServer(async(req,res)=>{try{
  const u=new URL(req.url,'http://localhost'),rel=u.pathname.replace(/^\/app\//,'');requests.push({path:u.pathname,version,cache:req.headers['cache-control']||''});
  res.setHeader('Cache-Control',rel==='version.json'||rel==='sw.js'?'no-store':'public,max-age=31536000');
  if(rel==='version.json')return res.setHeader('Content-Type','application/json'),res.end(JSON.stringify({version,shell:'omni-cc-v'+version}));
  if(rel==='sw.js')return res.setHeader('Content-Type','text/javascript'),res.end(version===59?oldWorker:(await fs.readFile(path.join(app,'sw.js'),'utf8')).replaceAll('v60','v'+version).replaceAll('v=60','v='+version).replace('const VERSION = 60;','const VERSION = '+version+';'));
  if(rel==='manifest.webmanifest')return res.setHeader('Content-Type','application/manifest+json'),res.end(JSON.stringify({id:'/app/',name:'R26 isolated update proof',short_name:'R26 Proof',start_url:'/app/',scope:'/app/',display:'standalone',icons:[{src:'/app/icons/icon-192.png',sizes:'192x192',type:'image/png'},{src:'/app/icons/icon-512.png',sizes:'512x512',type:'image/png'}]}));
  if(rel==='lib/update25.js'){const source=await fs.readFile(path.join(app,rel),'utf8');return res.setHeader('Content-Type','text/javascript'),res.end(source.replace('const BUILD=60','const BUILD='+version));}
  if(!rel||rel==='index.html')return res.setHeader('Content-Type','text/html'),res.end('<!doctype html><html><head><meta charset="utf-8"><link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#075b38">'+((version>=60)?'<script defer src="lib/update25.js?v='+version+'"></script>':'')+'</head><body style="background:#102d21;color:white;font:24px system-ui;padding:50px"><h1>Command Center v'+version+'</h1><p>Isolated local update proof — no customer data</p><p id="mode"></p><script>document.querySelector("#mode").textContent="Display mode: "+(matchMedia("(display-mode: standalone)").matches?"standalone":"browser");navigator.serviceWorker.register("sw.js",{updateViaCache:"none"});</script></body></html>');
  const file=path.resolve(app,rel);if(!file.startsWith(app+path.sep))return res.writeHead(404).end();res.setHeader('Content-Type',/\.js$/.test(rel)?'text/javascript':/\.png$/.test(rel)?'image/png':'text/plain');res.end(await fs.readFile(file));
 }catch{res.writeHead(404).end();}});
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,manifestId=origin+'/app/',profile=await fs.mkdtemp(path.join(os.tmpdir(),'cc-r26-pwa-'));
 const context=await chromium.launchPersistentContext(profile,{channel:'msedge',headless:false,viewport:{width:1440,height:900}}),browser=context.browser(),cdp=await browser.newBrowserCDPSession();let installed=false;
 try{
  const setup=context.pages()[0]||await context.newPage();await setup.goto(manifestId);await setup.evaluate(()=>navigator.serviceWorker.ready);
  console.log('Installing isolated local Edge PWA');await cdp.send('PWA.install',{manifestId,installUrlOrBundleUrl:manifestId});installed=true;
  await cdp.send('PWA.changeAppUserSettings',{manifestId,displayMode:'standalone'});console.log('Launching installed local Edge PWA');await cdp.send('PWA.launch',{manifestId});
  let page;for(let n=0;n<30;n++){page=context.pages().find(p=>p!==setup&&p.url().startsWith(manifestId));if(page)break;await new Promise(r=>setTimeout(r,100));}assert(page,'Installed PWA launch created a page');
  page.on('console',msg=>console.log('App console:',msg.type(),msg.text()));page.on('pageerror',e=>console.log('App page error:',e.message));await page.waitForLoadState();assert(await page.evaluate(()=>matchMedia('(display-mode: standalone)').matches),'Real installed-mode window');
  await page.screenshot({path:path.join(out,'update26-installed-v59.png')});
  const cachesBefore=await page.evaluate(()=>caches.keys());assert(cachesBefore.includes('omni-cc-v59'));
  version=60;
  // Reopening/loading the existing v59 PWA invokes its original SW registration.
  // No DevTools cache clearing, storage deletion or test-side SW update call.
  await page.reload();await page.waitForFunction(()=>document.querySelector('h1')?.textContent==='Command Center v60',null,{timeout:30000});
  await page.waitForSelector('#update-notice25');await page.screenshot({path:path.join(out,'update26-installed-v60.png')});await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>matchMedia('(display-mode: standalone)').matches));await page.screenshot({path:path.join(out,'update26-installed-v60-390.png')});await page.setViewportSize({width:1440,height:900});
  const result=await page.evaluate(async()=>({standalone:matchMedia('(display-mode: standalone)').matches,notice:document.querySelector('#update-notice25')?.textContent,caches:await caches.keys(),version:window.CCUpdate25?.version}));
  assert.equal(result.version,60);assert.equal(result.notice,'Updated to v60');assert.deepEqual(result.caches,['omni-cc-v60']);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForLoadState('domcontentloaded');assert.equal(await page.locator('#update-notice25').count(),0,'Notice only once');
  const before=requests.filter(r=>r.path.endsWith('/version.json')).length;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.waitForTimeout(400);assert(requests.filter(r=>r.path.endsWith('/version.json')).length>before,'Version checked on focus');
  // A second synthetic deployment exercises focus-only upgrades with the new
  // updater. This fixture is v61; the shipped application remains v60.
  await setup.bringToFront();version=61;await page.bringToFront();
  await page.waitForFunction(()=>document.querySelector('h1')?.textContent==='Command Center v61',null,{timeout:30000});
  await page.waitForFunction(()=>document.querySelector('#update-notice25')?.textContent==='Updated to v61');
  assert.deepEqual(await page.evaluate(()=>caches.keys()),['omni-cc-v61']);
  const cacheFiles=await page.evaluate(async()=>Promise.all((await caches.keys()).map(async key=>(await (await caches.open(key)).keys()).map(r=>r.url))));assert(!cacheFiles.flat().some(url=>/version\.json|graph|sharepoint|restore-22/.test(url)));
  await fs.writeFile(path.join(out,'update26-proof.json'),JSON.stringify({kind:'actual temporary Edge PWA, real v59 SW → v60, normal load then focus; no manual cache clear',...result,cachesBefore,noticeOnce:true,focusCheck:true,focusOnlyUpgrade:{from:60,to:61,fixtureOnly:true},noDataCached:true},null,2));console.log('PASS real installed Edge PWA v59 → v60 on normal load, notice once, old caches purged and focus-only next-version upgrade; metadata stays network-only.');
 }catch(error){console.log('Local PWA test failed:',error.message);throw error;}finally{if(installed)await cdp.send('PWA.uninstall',{manifestId}).catch(()=>{});await context.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
