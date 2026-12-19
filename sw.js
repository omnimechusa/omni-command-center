// Owner chat controls hotfix 2026-12-17; v61 transport retained.
// Versioned Pages shell. SharePoint data always uses the network.
const SHELL = 'omni-cc-v103';
const VERSION = 103;
const FILES = [
  "lib/field-calcs34.js?v=103",
  "round34.css?v=103", "app34.js?v=103", "round35.css?v=103", "app35.js?v=103",
 'lib/content33.js?v=103','app33-content.js?v=103',
 'app33.js?v=103','lib/brand33.js?v=103','icons/brand/logo33.png','icons/brand/site-icon33.png',
 'lib/timecards31.js?v=103','app31-timecards.js?v=103','lib/pages31.js?v=103','app31-pages.js?v=103','cc/lib/controls32.css','lib/job-money31c.js?v=103','app31-money.js?v=103','lib/badges31.js?v=103','app31-badges.js?v=103','lib/uniform31.js?v=103','app31-uniforms.js?v=103','tools/merchology-cart31.js',
 'app31-billing.js?v=103',
 'lib/closeout31.js?v=103','app31-construction.js?v=103',
 'lib/presentation31.js?v=103',
 'app31-closeout.js?v=103',
 'lib/board31.js?v=103','app31-service.js?v=103',
 'app31-purchases.js?v=103',
 'lib/sales31.js?v=103','app31-sales.js?v=103','lib/sales-send31.js?v=103',
 'lib/action-results31.js?v=103','app31-shell.js?v=103','app31-results.js?v=103','shell31.css?v=103','round31.css?v=103',
 'lib/chat-controls28.js?v=103',
 'lib/owner-requests27.js?v=103','lib/team-drive27.js?v=103','app27.js?v=103','lib/restore27.js?v=103','round27.css?v=103',
  'lib/team-finish26.js?v=103', 'lib/bank26.js?v=103',
 'lib/compose26.js?v=103',
  'lib/user-send26.js?v=103',
  'lib/update25.js?v=103','app25.js?v=103',
  'lib/ops-todo24.js?v=103','ops24.js?v=103','sidebar24.js?v=103',
  'lib/command24.js?v=103','app24.js?v=103','team24.js?v=103','round24.css?v=103',
  'lib/storage23.js?v=103','lib/auth23.js?v=103','app23.js?v=103','round23.css?v=103',
  'shared21/boards/cc/tools/rebates/index.html.txt?v=103','shared21/boards/cc/tools/loadcalc/index.html.txt?v=103','shared21/boards/cc/tools/loadcalc/core.js.txt?v=103',
  'lib/sales-restore22.js?v=103','lib/feeds22.js?v=103','lib/owner22.js?v=103','app22.js?v=103','round22.css?v=103',
  'lib/operations21.js?v=103','app21c.js?v=103',
  'lib/cadence21.js?v=103',
  'lib/schedule21.js?v=103',
  'lib/incentives21.js?v=103','lib/teams21.js?v=103',
  'app21.js?v=103','round21.css?v=103','lib/layout21.js?v=103','lib/tool-shell21.js?v=103',
  'app19.js?v=103',
  'app18.js?v=103','round18.css?v=103','lib/profiles18.js?v=103','lib/maint.js?v=103',
  'lib/native-tools.js?v=103', 'app17.js?v=103',
  'lib/spend-core.js?v=103', 'spend.js?v=103',
  'index.html', 'round11.css?v=103', 'styles.css?v=103', 'round6.css?v=103', 'round9.css?v=103', 'config.js?v=103',
  'app.js?v=103', 'app2.js?v=103', 'app3.js?v=103', 'app4.js?v=103', 'app5.js?v=103', 'app7.js?v=103', 'app8.js?v=103', 'lib/lightbox.js?v=103',  'lib/tool-catalog.js?v=103', 'lib/signature.js?v=103', 'lib/presentation.js?v=103', 'lib/round9.js?v=103',
  'lib/freshness.js?v=103', 'lib/leadtime.js?v=103', 'lib/badge-inventory.js?v=103', 'lib/msal-browser.min.js',
  'lib/queue.js?v=103', 'manifest.webmanifest?v=103', 'round10.css?v=103', 'app6.js?v=103', 'cc/lib/dash.js?v=103', 'cc/lib/ccv.js?v=103', 'lib/ccv-host.js?v=103',
  ...['qbo', 'content'].flatMap(name => ['html', 'css', 'js'].map(ext => 'cc/' + name + '/view.' + ext + '?v=103')),

];
const shellUrls = new Set(FILES.map(file => new URL(file, self.registration.scope).href));
const entry = new URL('index.html', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    await removeOld();
    await Promise.all([...shellUrls].map(async url=>{
      try{const response=await fetch(new Request(url,{cache:'reload'}));if(response.ok)await optionalPut(url,response);}catch{/* Shell can still install and run over the network. */}
    }));
    await self.skipWaiting();
  })());
});
async function removeOld(){try{await Promise.all((await caches.keys()).filter(key=>key!==SHELL).map(key=>caches.delete(key)));}catch{/* Cache Storage is optional. */}}
let purged=false;
async function optionalPut(key,response){
  for(let attempt=0;attempt<2;attempt++)try{const cache=await caches.open(SHELL);await cache.put(key,response.clone());return;}
  catch(error){
    const quota=/QuotaExceeded|cache_quota_exceeded|quota|storage capacity/i.test([error?.name,error?.message].join(' '));
    if(attempt||!quota)return;
    if(!purged){purged=true;try{await Promise.all((await caches.keys()).map(key=>caches.delete(key)));}catch{/* Retry once, then continue without caching. */}}
  }
}
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{await removeOld();try{const cache=await caches.open(SHELL);for(const request of await cache.keys())if(!shellUrls.has(request.url))await cache.delete(request);}catch{/* Optional shell cache. */}await self.clients.claim();await removeOld();await upgradeClients();})());
});
function clientBuild(client){return new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(0);},800);channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(Number(event.data?.version)||0);};try{client.postMessage({type:'OMNI_BUILD_QUERY'},[channel.port2]);}catch{clearTimeout(timer);resolve(0);}});}
async function upgradeClients(only){
  if(!self.clients.matchAll)return;
  for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
    if(only&&client.id!==only)continue;
    const url=new URL(client.url),scope=new URL(self.registration.scope);
    if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||!/(?:\/|\/index\.html)$/.test(url.pathname)||url.searchParams.has('code')||url.searchParams.has('state')||/\b(?:code|id_token|access_token)=/.test(url.hash))continue;
    if(await clientBuild(client)>=VERSION)continue;
    if(url.searchParams.get('ccUpdated')===String(VERSION))continue;
    url.searchParams.set('v',String(VERSION));url.searchParams.set('ccUpdated',String(VERSION));
    // Do not await navigation inside activate: its fetch waits for activation
    // to finish. Waiting here deadlocks an installed app on its next load.
    try{void client.navigate(url.href).catch(()=>{});}catch{/* Closed tab. */}
  }
}
let checkingVersion=null;
function checkVersion(clientId){
  if(checkingVersion)return checkingVersion;
  checkingVersion=(async()=>{try{
    const url=new URL('version.json',self.registration.scope);url.searchParams.set('check',String(Date.now()));
    const response=await fetch(url,{cache:'no-store'});if(!response.ok)return;const latest=await response.json();
    if(!Number.isInteger(latest.version))return;
    if(latest.version>VERSION){await self.registration.update();self.registration.waiting?.postMessage({type:'SKIP_WAITING'});}
    else if(latest.version===VERSION&&clientId){await removeOld();await upgradeClients(clientId);}
  }catch{/* Keep the last good shell offline. */}})().finally(()=>checkingVersion=null);return checkingVersion;
}
self.addEventListener('message',event=>{
  if(event.data?.type==='SKIP_WAITING')event.waitUntil(self.skipWaiting());
  if(event.data?.type==='CHECK_VERSION')event.waitUntil(checkVersion(event.source?.id));
});
self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const base = new URL(self.registration.scope);
  if (url.origin !== base.origin) return;
  if(url.pathname===new URL('version.json',base).pathname){event.respondWith(fetch(request,{cache:'no-store'}));return;}
  const navigation = request.mode === 'navigate' && [base.pathname, new URL(entry).pathname].includes(url.pathname);
  if (!navigation && !shellUrls.has(url.href)) return;
  if(navigation&&event.waitUntil)event.waitUntil(checkVersion());
  event.respondWith((async () => {
    const key = navigation ? entry : request;
    let saved;try{if((await caches.keys()).includes(SHELL))saved=await (await caches.open(SHELL)).match(key);}catch{/* Network remains available when disk is full. */}
    if (!navigation) return saved || fetch(request);
    try {
      const freshURL=new URL(request.url);freshURL.searchParams.set('v',String(VERSION));freshURL.searchParams.set('ccShell',String(Date.now()));
      const result = await fetch(freshURL,{cache:'no-store',credentials:'same-origin'});
      if (result.ok) return result;
    } catch (_) { /* Use this version's shell during an offline launch. */ }
    return saved || Response.error();
  })());
});
