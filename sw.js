// Owner chat controls hotfix 2026-12-17; v61 transport retained.
// Versioned Pages shell. SharePoint data always uses the network.
const SHELL = 'omni-cc-v198';
const VERSION = 181;
const FILES = [
  "lib/field-calcs34.js?v=198",
  "round34.css?v=198", "app34.js?v=198", "round35.css?v=198", "round37.css?v=198", "cc-ui/review.css?v=198","cc-ui/core.css?v=198","cc-ui/originals.js?v=198","cc-ui/design39.css?v=198","fonts/lexend-500.woff2","fonts/lexend-600.woff2","cc-ui/design39.js?v=198","cc-ui/core.js?v=198","cc-ui/finance.js?v=198","cc-ui/email.css?v=198","cc-ui/email.js?v=198","cc-ui/ops.js?v=198","cc-ui/board.js?v=198", "app35.js?v=198",
 'lib/content33.js?v=198','app33-content.js?v=198',
 'app33.js?v=198','lib/brand33.js?v=198','icons/brand/logo33.png','icons/brand/site-icon33.png',
 'lib/timecards31.js?v=198','app31-timecards.js?v=198','lib/pages31.js?v=198','app31-pages.js?v=198','cc/lib/controls32.css','lib/job-money31c.js?v=198','app31-money.js?v=198','lib/badges31.js?v=198','app31-badges.js?v=198','lib/uniform31.js?v=198','app31-uniforms.js?v=198','tools/merchology-cart31.js',
 'app31-billing.js?v=198',
 'lib/closeout31.js?v=198','app31-construction.js?v=198',
 'lib/presentation31.js?v=198',
 'app31-closeout.js?v=198',
 'lib/board31.js?v=198','app31-service.js?v=198',
 'app31-purchases.js?v=198',
 'lib/sales31.js?v=198','app31-sales.js?v=198','lib/sales-send31.js?v=198','lib/project-finder.js?v=198','lib/lead-sources.js?v=198',
 'lib/action-results31.js?v=198','app31-shell.js?v=198','app31-results.js?v=198','shell31.css?v=198','round31.css?v=198',
 'lib/chat-controls28.js?v=198',
 'lib/chat-jobs47.js?v=198',
 'lib/chat-history.js?v=198',
 'lib/owner-requests27.js?v=198','lib/team-drive27.js?v=198','app27.js?v=198','lib/restore27.js?v=198','round27.css?v=198',
  'lib/team-finish26.js?v=198', 'lib/bank26.js?v=198',
 'lib/compose26.js?v=198',
  'lib/user-send26.js?v=198',
  'lib/update25.js?v=198','app25.js?v=198',
  'lib/ops-todo24.js?v=198','ops24.js?v=198','sidebar24.js?v=198',
  'lib/command24.js?v=198','app24.js?v=198','team24.js?v=198','round24.css?v=198',
  'lib/storage23.js?v=198','lib/auth23.js?v=198','app23.js?v=198','round23.css?v=198',
  'shared21/boards/cc/tools/rebates/index.html.txt?v=198','shared21/boards/cc/tools/loadcalc/index.html.txt?v=198','shared21/boards/cc/tools/loadcalc/core.js.txt?v=198',
  'lib/sales-restore22.js?v=198','lib/feeds22.js?v=198','lib/owner22.js?v=198','app22.js?v=198','round22.css?v=198',
  'lib/operations21.js?v=198','app21c.js?v=198',
  'lib/cadence21.js?v=198',
  'lib/schedule21.js?v=198',
  'lib/incentives21.js?v=198','lib/teams21.js?v=198',
  'app21.js?v=198','round21.css?v=198','lib/layout21.js?v=198','lib/tool-shell21.js?v=198',
  'app19.js?v=198',
  'app18.js?v=198','round18.css?v=198','lib/profiles18.js?v=198','lib/maint.js?v=198',
  'lib/native-tools.js?v=198', 'app17.js?v=198',
  'lib/spend-core.js?v=198', 'spend.js?v=198',
  'index.html', 'round11.css?v=198', 'styles.css?v=198', 'round6.css?v=198', 'round9.css?v=198', 'config.js?v=198',
  'app.js?v=198', 'app2.js?v=198', 'app3.js?v=198', 'app4.js?v=198', 'app5.js?v=198', 'app7.js?v=198', 'app8.js?v=198', 'lib/lightbox.js?v=198',  'lib/tool-catalog.js?v=198', 'lib/signature.js?v=198', 'lib/presentation.js?v=198', 'lib/round9.js?v=198',
  'lib/freshness.js?v=198', 'lib/leadtime.js?v=198', 'lib/badge-inventory.js?v=198', 'lib/msal-browser.min.js',
  'lib/queue.js?v=198', 'manifest.webmanifest?v=198', 'round10.css?v=198', 'app6.js?v=198', 'cc/lib/dash.js?v=198', 'cc/lib/ccv.js?v=198', 'lib/ccv-host.js?v=198',
  ...['qbo', 'content'].flatMap(name => ['html', 'css', 'js'].map(ext => 'cc/' + name + '/view.' + ext + '?v=198')),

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
  event.waitUntil((async()=>{await removeOld();try{const cache=await caches.open(SHELL);for(const request of await cache.keys())if(!shellUrls.has(request.url))await cache.delete(request);}catch{/* Optional shell cache. */}await self.clients.claim();await removeOld();})());
});
// Active readers keep their page. A new shell is chosen on the next navigation.
let checkingVersion=null;
function checkVersion(clientId){
  if(checkingVersion)return checkingVersion;
  checkingVersion=(async()=>{try{
    const url=new URL('version.json',self.registration.scope);url.searchParams.set('check',String(Date.now()));
    const response=await fetch(url,{cache:'no-store'});if(!response.ok)return;const latest=await response.json();
    if(!Number.isInteger(latest.version))return;
    if(latest.version>VERSION){await self.registration.update();self.registration.waiting?.postMessage({type:'SKIP_WAITING'});}
    else if(latest.version===VERSION&&clientId){await removeOld();}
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
    if(saved)try{const html=await saved.clone().text();if(Number(html.match(/name="omni-shell-version" content="(\d+)"/)?.[1]||0)<VERSION)saved=undefined;}catch{saved=undefined;}
    try {
      const freshURL=new URL(request.url);freshURL.searchParams.set('v',String(VERSION));freshURL.searchParams.set('ccShell',String(Date.now()));
      const result = await fetch(freshURL,{cache:'no-store',credentials:'same-origin'});
      if (result.ok){
        const html=await result.clone().text(),version=Number(html.match(/name="omni-shell-version" content="(\d+)"/)?.[1]||0);
        if(version>=VERSION)return result;
      }
    } catch (_) { /* Use this version's shell during an offline launch. */ }
    return saved || Response.error();
  })());
});
