// Versioned Pages shell. SharePoint data always uses the network.
const SHELL = 'omni-cc-v40';
const FILES = [
  'lib/spend-core.js?v=40', 'spend.js?v=40',
  'index.html', 'round11.css?v=40', 'styles.css?v=40', 'round6.css?v=40', 'round9.css?v=40', 'config.js?v=40',
  'app.js?v=40', 'app2.js?v=40', 'app3.js?v=40', 'app4.js?v=40', 'app5.js?v=40', 'app7.js?v=40', 'app8.js?v=40', 'lib/lightbox.js?v=40',  'lib/tool-catalog.js?v=40', 'lib/signature.js?v=40', 'lib/presentation.js?v=40', 'lib/round9.js?v=40',
  'lib/freshness.js?v=40', 'lib/leadtime.js?v=40', 'lib/badge-inventory.js?v=40', 'lib/msal-browser.min.js',
  'lib/queue.js?v=40', 'manifest.webmanifest?v=40', 'round10.css?v=40', 'app6.js?v=40', 'cc/lib/dash.js?v=40', 'cc/lib/ccv.js?v=40', 'lib/ccv-host.js?v=40',
  ...['qbo', 'content'].flatMap(name => ['html', 'css', 'js'].map(ext => 'cc/' + name + '/view.' + ext + '?v=58')),
  ...[48,72,96,128,144,180,192,256,384,512].map(size => 'icons/icon-' + size + '.png?v=40'),
  'icons/icon-maskable-512.png?v=40', 'icons/icon-32.png?v=40', 'icons/brand/omni-mark-hd.png',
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
