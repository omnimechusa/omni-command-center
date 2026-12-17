// Versioned Pages shell. SharePoint data always uses the network.
const SHELL = 'omni-cc-v62';
const VERSION = 62;
const FILES = [
 'legacy61/shared21/boards/cc/tools/rebates/index.html.txt?v=61','legacy61/shared21/boards/cc/tools/loadcalc/index.html.txt?v=61','legacy61/shared21/boards/cc/tools/loadcalc/core.js.txt?v=61',
 // Offline-safe, source-pinned v61 fallback shell; no business data.
 'legacy61/app.js?v=61','legacy61/app17.js?v=61','legacy61/app18.js?v=61','legacy61/app19.js?v=61','legacy61/app2.js?v=61','legacy61/app21.js?v=61','legacy61/app21c.js?v=61','legacy61/app22.js?v=61','legacy61/app23.js?v=61','legacy61/app24.js?v=61','legacy61/app25.js?v=61','legacy61/app27.js?v=61','legacy61/app3.js?v=61','legacy61/app4.js?v=61','legacy61/app5.js?v=61','legacy61/app6.js?v=61','legacy61/app7.js?v=61','legacy61/app8.js?v=61','legacy61/cc/content/view.css?v=61','legacy61/cc/content/view.html','legacy61/cc/content/view.js?v=61','legacy61/cc/jobboard/view.css?v=61','legacy61/cc/jobboard/view.html','legacy61/cc/jobboard/view.js?v=61','legacy61/cc/lib/ccv.js?v=61','legacy61/cc/lib/dash.js?v=61','legacy61/cc/paymix/view.css?v=61','legacy61/cc/paymix/view.html','legacy61/cc/paymix/view.js?v=61','legacy61/cc/qbo/view.css?v=61','legacy61/cc/qbo/view.html','legacy61/cc/qbo/view.js?v=61','legacy61/cc/scorecard/view.css?v=61','legacy61/cc/scorecard/view.html','legacy61/cc/scorecard/view.js?v=61','legacy61/config.js?v=61','legacy61/icons/brand/omni-lockup@1x.png','legacy61/icons/brand/omni-lockup@2x.png','legacy61/icons/brand/omni-lockup@3x.png','legacy61/icons/brand/omni-mark-hd.png','legacy61/icons/brand/omni-mark@1x.png','legacy61/icons/brand/omni-mark@2x.png','legacy61/icons/brand/omni-mark@3x.png','legacy61/icons/icon-128.png','legacy61/icons/icon-144.png','legacy61/icons/icon-180.png','legacy61/icons/icon-192.png','legacy61/icons/icon-256.png','legacy61/icons/icon-32.png','legacy61/icons/icon-384.png','legacy61/icons/icon-48.png','legacy61/icons/icon-512.png','legacy61/icons/icon-72.png','legacy61/icons/icon-96.png','legacy61/icons/icon-maskable-512.png','legacy61/icons/og-card.png','legacy61/index.html','legacy61/lib/auth23.js?v=61','legacy61/lib/badge-inventory.js?v=61','legacy61/lib/bank26.js?v=61','legacy61/lib/cadence21.js?v=61','legacy61/lib/ccv-host.js?v=61','legacy61/lib/chat-controls28.js?v=61','legacy61/lib/command24.js?v=61','legacy61/lib/compose26.js?v=61','legacy61/lib/feeds22.js?v=61','legacy61/lib/freshness.js?v=61','legacy61/lib/incentives21.js?v=61','legacy61/lib/layout21.js?v=61','legacy61/lib/leadtime-desktop.js?v=61','legacy61/lib/leadtime.js?v=61','legacy61/lib/lightbox.js?v=61','legacy61/lib/maint.js?v=61','legacy61/lib/msal-browser.min.js','legacy61/lib/native-tools.js?v=61','legacy61/lib/operations21.js?v=61','legacy61/lib/ops-todo24.js?v=61','legacy61/lib/owner-requests27.js?v=61','legacy61/lib/owner22.js?v=61','legacy61/lib/presentation.js?v=61','legacy61/lib/profiles18.js?v=61','legacy61/lib/queue.js?v=61','legacy61/lib/restore27.js?v=61','legacy61/lib/round9.js?v=61','legacy61/lib/sales-restore22.js?v=61','legacy61/lib/schedule21.js?v=61','legacy61/lib/signature.js?v=61','legacy61/lib/spend-core.js?v=61','legacy61/lib/storage23.js?v=61','legacy61/lib/team-drive27.js?v=61','legacy61/lib/team-finish26.js?v=61','legacy61/lib/teams21.js?v=61','legacy61/lib/tool-catalog.js?v=61','legacy61/lib/tool-shell21.js?v=61','legacy61/lib/update25.js?v=61','legacy61/lib/user-send26.js?v=61','legacy61/lib/xlsx.mini.min.js?v=61','legacy61/manifest.webmanifest','legacy61/ops24.js?v=61','legacy61/round10.css?v=61','legacy61/round11.css?v=61','legacy61/round18.css?v=61','legacy61/round21.css?v=61','legacy61/round22.css?v=61','legacy61/round23.css?v=61','legacy61/round24.css?v=61','legacy61/round27.css?v=61','legacy61/round6.css?v=61','legacy61/round9.css?v=61','legacy61/sidebar24.js?v=61','legacy61/spend.js?v=61','legacy61/styles.css?v=61','legacy61/sw.js?v=61','legacy61/team24.js?v=61',
 'lib/hub28.js?v=62','lib/chat-controls28.js?v=62',
 'lib/owner-requests27.js?v=62','lib/team-drive27.js?v=62','app27.js?v=62','lib/restore27.js?v=62','round27.css?v=62',
  'lib/team-finish26.js?v=62', 'lib/bank26.js?v=62',
 'lib/compose26.js?v=62',
  'lib/user-send26.js?v=62',
  'lib/update25.js?v=62','app25.js?v=62',
  'lib/ops-todo24.js?v=62','ops24.js?v=62','sidebar24.js?v=62',
  'lib/command24.js?v=62','app24.js?v=62','team24.js?v=62','round24.css?v=62',
  'lib/storage23.js?v=62','lib/auth23.js?v=62','app23.js?v=62','round23.css?v=62',
  'shared21/boards/cc/tools/rebates/index.html.txt?v=62','shared21/boards/cc/tools/loadcalc/index.html.txt?v=62','shared21/boards/cc/tools/loadcalc/core.js.txt?v=62',
  'lib/sales-restore22.js?v=62','lib/feeds22.js?v=62','lib/owner22.js?v=62','app22.js?v=62','round22.css?v=62',
  'lib/operations21.js?v=62','app21c.js?v=62',
  'lib/cadence21.js?v=62',
  'lib/schedule21.js?v=62',
  'lib/incentives21.js?v=62','lib/teams21.js?v=62',
  'app21.js?v=62','round21.css?v=62','lib/layout21.js?v=62','lib/tool-shell21.js?v=62',
  'app19.js?v=62',
  'app18.js?v=62','round18.css?v=62','lib/profiles18.js?v=62','lib/maint.js?v=62',
  'lib/native-tools.js?v=62', 'app17.js?v=62',
  'lib/spend-core.js?v=62', 'spend.js?v=62',
  'index.html', 'round11.css?v=62', 'styles.css?v=62', 'round6.css?v=62', 'round9.css?v=62', 'config.js?v=62',
  'app.js?v=62', 'app2.js?v=62', 'app3.js?v=62', 'app4.js?v=62', 'app5.js?v=62', 'app7.js?v=62', 'app8.js?v=62', 'lib/lightbox.js?v=62',  'lib/tool-catalog.js?v=62', 'lib/signature.js?v=62', 'lib/presentation.js?v=62', 'lib/round9.js?v=62',
  'lib/freshness.js?v=62', 'lib/leadtime.js?v=62', 'lib/badge-inventory.js?v=62', 'lib/msal-browser.min.js',
  'lib/queue.js?v=62', 'manifest.webmanifest?v=62', 'round10.css?v=62', 'app6.js?v=62', 'cc/lib/dash.js?v=62', 'cc/lib/ccv.js?v=62', 'lib/ccv-host.js?v=62',
  ...['qbo', 'content'].flatMap(name => ['html', 'css', 'js'].map(ext => 'cc/' + name + '/view.' + ext + '?v=62')),
  ...[48,72,96,128,144,180,192,256,384,512].map(size => 'icons/icon-' + size + '.png?v=62'),
  'icons/icon-maskable-512.png?v=62', 'icons/icon-32.png?v=62', 'icons/brand/omni-mark-hd.png',
  ...['mark','lockup'].flatMap(kind => [1,2,3].map(scale => 'icons/brand/omni-' + kind + '@' + scale + 'x.png')),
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
  event.waitUntil((async()=>{await removeOld();try{const cache=await caches.open(SHELL);for(const request of await cache.keys())if(!shellUrls.has(request.url))await cache.delete(request);}catch{/* Optional shell cache. */}await self.clients.claim();await upgradeClients();})());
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
    else if(latest.version===VERSION&&clientId)await upgradeClients(clientId);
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
    let saved;try{saved=await (await caches.open(SHELL)).match(key);}catch{/* Network remains available when disk is full. */}
    if (!navigation) return saved || fetch(request);
    try {
      const freshURL=new URL(request.url);freshURL.searchParams.set('v',String(VERSION));freshURL.searchParams.set('ccShell',String(Date.now()));
      const result = await fetch(freshURL,{cache:'no-store',credentials:'same-origin'});
      if (result.ok) return result;
    } catch (_) { /* Use this version's shell during an offline launch. */ }
    return saved || Response.error();
  })());
});
