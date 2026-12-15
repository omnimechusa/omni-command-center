// Versioned Pages shell. SharePoint data always uses the network.
const SHELL = 'omni-cc-v56';
const FILES = [
  'lib/storage23.js?v=56','lib/auth23.js?v=56','app23.js?v=56','round23.css?v=56',
  'shared21/boards/cc/tools/rebates/index.html.txt?v=56','shared21/boards/cc/tools/loadcalc/index.html.txt?v=56','shared21/boards/cc/tools/loadcalc/core.js.txt?v=56',
  'lib/sales-restore22.js?v=56','lib/feeds22.js?v=56','lib/owner22.js?v=56','app22.js?v=56','round22.css?v=56',
  'lib/operations21.js?v=56','app21c.js?v=56',
  'lib/cadence21.js?v=56',
  'lib/schedule21.js?v=56',
  'lib/incentives21.js?v=56','lib/teams21.js?v=56',
  'app21.js?v=56','round21.css?v=56','lib/layout21.js?v=56','lib/tool-shell21.js?v=56',
  'app19.js?v=56',
  'app18.js?v=56','round18.css?v=56','lib/profiles18.js?v=56','lib/maint.js?v=56',
  'lib/native-tools.js?v=56', 'app17.js?v=56',
  'lib/spend-core.js?v=56', 'spend.js?v=56',
  'index.html', 'round11.css?v=56', 'styles.css?v=56', 'round6.css?v=56', 'round9.css?v=56', 'config.js?v=56',
  'app.js?v=56', 'app2.js?v=56', 'app3.js?v=56', 'app4.js?v=56', 'app5.js?v=56', 'app7.js?v=56', 'app8.js?v=56', 'lib/lightbox.js?v=56',  'lib/tool-catalog.js?v=56', 'lib/signature.js?v=56', 'lib/presentation.js?v=56', 'lib/round9.js?v=56',
  'lib/freshness.js?v=56', 'lib/leadtime.js?v=56', 'lib/badge-inventory.js?v=56', 'lib/msal-browser.min.js',
  'lib/queue.js?v=56', 'manifest.webmanifest?v=56', 'round10.css?v=56', 'app6.js?v=56', 'cc/lib/dash.js?v=56', 'cc/lib/ccv.js?v=56', 'lib/ccv-host.js?v=56',
  ...['qbo', 'content'].flatMap(name => ['html', 'css', 'js'].map(ext => 'cc/' + name + '/view.' + ext + '?v=56')),
  ...[48,72,96,128,144,180,192,256,384,512].map(size => 'icons/icon-' + size + '.png?v=56'),
  'icons/icon-maskable-512.png?v=56', 'icons/icon-32.png?v=56', 'icons/brand/omni-mark-hd.png',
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
  event.waitUntil((async()=>{await removeOld();try{const cache=await caches.open(SHELL);for(const request of await cache.keys())if(!shellUrls.has(request.url))await cache.delete(request);}catch{/* Optional shell cache. */}await self.clients.claim();})());
});
self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const base = new URL(self.registration.scope);
  if (url.origin !== base.origin) return;
  const navigation = request.mode === 'navigate' && [base.pathname, new URL(entry).pathname].includes(url.pathname);
  if (!navigation && !shellUrls.has(url.href)) return;
  event.respondWith((async () => {
    const key = navigation ? entry : request;
    let saved;try{saved=await (await caches.open(SHELL)).match(key);}catch{/* Network remains available when disk is full. */}
    if (!navigation) return saved || fetch(request);
    try {
      const result = await fetch(request, {cache:'no-store'});
      if (result.ok) return result;
    } catch (_) { /* Use this version's shell during an offline launch. */ }
    return saved || Response.error();
  })());
});
