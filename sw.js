// Versioned Pages shell. SharePoint data always uses the network.
const SHELL = 'omni-cc-v55';
const FILES = [
  'shared21/boards/cc/tools/rebates/index.html.txt?v=55','shared21/boards/cc/tools/loadcalc/index.html.txt?v=55','shared21/boards/cc/tools/loadcalc/core.js.txt?v=55',
  'lib/sales-restore22.js?v=55','lib/feeds22.js?v=55','lib/owner22.js?v=55','app22.js?v=55','round22.css?v=55',
  'lib/operations21.js?v=55','app21c.js?v=55',
  'lib/cadence21.js?v=55',
  'lib/schedule21.js?v=55',
  'lib/incentives21.js?v=55','lib/teams21.js?v=55',
  'app21.js?v=55','round21.css?v=55','lib/layout21.js?v=55','lib/tool-shell21.js?v=55',
  'app19.js?v=55',
  'app18.js?v=55','round18.css?v=55','lib/profiles18.js?v=55','lib/maint.js?v=55','docs/ONBOARD-TEMPLATE.md',
  'lib/native-tools.js?v=55', 'app17.js?v=55',
  'lib/spend-core.js?v=55', 'spend.js?v=55',
  'index.html', 'round11.css?v=55', 'styles.css?v=55', 'round6.css?v=55', 'round9.css?v=55', 'config.js?v=55',
  'app.js?v=55', 'app2.js?v=55', 'app3.js?v=55', 'app4.js?v=55', 'app5.js?v=55', 'app7.js?v=55', 'app8.js?v=55', 'lib/lightbox.js?v=55',  'lib/tool-catalog.js?v=55', 'lib/signature.js?v=55', 'lib/presentation.js?v=55', 'lib/round9.js?v=55',
  'lib/freshness.js?v=55', 'lib/leadtime.js?v=55', 'lib/badge-inventory.js?v=55', 'lib/msal-browser.min.js',
  'lib/queue.js?v=55', 'manifest.webmanifest?v=55', 'round10.css?v=55', 'app6.js?v=55', 'cc/lib/dash.js?v=55', 'cc/lib/ccv.js?v=55', 'lib/ccv-host.js?v=55',
  ...['qbo', 'content'].flatMap(name => ['html', 'css', 'js'].map(ext => 'cc/' + name + '/view.' + ext + '?v=55')),
  ...[48,72,96,128,144,180,192,256,384,512].map(size => 'icons/icon-' + size + '.png?v=55'),
  'icons/icon-maskable-512.png?v=55', 'icons/icon-32.png?v=55', 'icons/brand/omni-mark-hd.png',
  ...['mark','lockup'].flatMap(kind => [1,2,3].map(scale => 'icons/brand/omni-' + kind + '@' + scale + 'x.png')),
];
const shellUrls = new Set(FILES.map(file => new URL(file, self.registration.scope).href));
const entry = new URL('index.html', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(
    [...shellUrls].map(url => new Request(url, {cache:'reload'}))
  )).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('omni-cc-') && key !== SHELL).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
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
    const cache = await caches.open(SHELL);
    const key = navigation ? entry : request;
    if (!navigation) return (await cache.match(key)) || fetch(request);
    try {
      const result = await fetch(request, {cache:'no-store'});
      if (result.ok) return result;
    } catch (_) { /* Use this version's shell during an offline launch. */ }
    return (await cache.match(key)) || Response.error();
  })());
});
