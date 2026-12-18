// Owner chat controls hotfix 2026-12-17; v61 transport retained.
// Versioned Pages shell. SharePoint data always uses the network.
const SHELL = 'omni-cc-v64';
const VERSION = 64;
const FILES = [
 'lib/sales31.js?v=64','app31-sales.js?v=64','lib/sales-send31.js?v=64',
 'lib/action-results31.js?v=64','app31-shell.js?v=64','app31-results.js?v=64','shell31.css?v=64','round31.css?v=64',
 'lib/chat-controls28.js?v=64',
 'lib/owner-requests27.js?v=64','lib/team-drive27.js?v=64','app27.js?v=64','lib/restore27.js?v=64','round27.css?v=64',
  'lib/team-finish26.js?v=64', 'lib/bank26.js?v=64',
 'lib/compose26.js?v=64',
  'lib/user-send26.js?v=64',
  'lib/update25.js?v=64','app25.js?v=64',
  'lib/ops-todo24.js?v=64','ops24.js?v=64','sidebar24.js?v=64',
  'lib/command24.js?v=64','app24.js?v=64','team24.js?v=64','round24.css?v=64',
  'lib/storage23.js?v=64','lib/auth23.js?v=64','app23.js?v=64','round23.css?v=64',
  'shared21/boards/cc/tools/rebates/index.html.txt?v=64','shared21/boards/cc/tools/loadcalc/index.html.txt?v=64','shared21/boards/cc/tools/loadcalc/core.js.txt?v=64',
  'lib/sales-restore22.js?v=64','lib/feeds22.js?v=64','lib/owner22.js?v=64','app22.js?v=64','round22.css?v=64',
  'lib/operations21.js?v=64','app21c.js?v=64',
  'lib/cadence21.js?v=64',
  'lib/schedule21.js?v=64',
  'lib/incentives21.js?v=64','lib/teams21.js?v=64',
  'app21.js?v=64','round21.css?v=64','lib/layout21.js?v=64','lib/tool-shell21.js?v=64',
  'app19.js?v=64',
  'app18.js?v=64','round18.css?v=64','lib/profiles18.js?v=64','lib/maint.js?v=64',
  'lib/native-tools.js?v=64', 'app17.js?v=64',
  'lib/spend-core.js?v=64', 'spend.js?v=64',
  'index.html', 'round11.css?v=64', 'styles.css?v=64', 'round6.css?v=64', 'round9.css?v=64', 'config.js?v=64',
  'app.js?v=64', 'app2.js?v=64', 'app3.js?v=64', 'app4.js?v=64', 'app5.js?v=64', 'app7.js?v=64', 'app8.js?v=64', 'lib/lightbox.js?v=64',  'lib/tool-catalog.js?v=64', 'lib/signature.js?v=64', 'lib/presentation.js?v=64', 'lib/round9.js?v=64',
  'lib/freshness.js?v=64', 'lib/leadtime.js?v=64', 'lib/badge-inventory.js?v=64', 'lib/msal-browser.min.js',
  'lib/queue.js?v=64', 'manifest.webmanifest?v=64', 'round10.css?v=64', 'app6.js?v=64', 'cc/lib/dash.js?v=64', 'cc/lib/ccv.js?v=64', 'lib/ccv-host.js?v=64',
  ...['qbo', 'content'].flatMap(name => ['html', 'css', 'js'].map(ext => 'cc/' + name + '/view.' + ext + '?v=64')),
  ...[48,72,96,128,144,180,192,256,384,512].map(size => 'icons/icon-' + size + '.png?v=64'),
  'icons/icon-maskable-512.png?v=64', 'icons/icon-32.png?v=64', 'icons/brand/omni-mark-hd.png',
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
