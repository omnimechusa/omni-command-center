// Versioned Pages shell. SharePoint data always uses the network.
const SHELL = 'omni-cc-v54';
const FILES = [
  'lib/operations21.js?v=54','app21c.js?v=54',
  'lib/cadence21.js?v=54',
  'lib/schedule21.js?v=54',
  'lib/incentives21.js?v=54','lib/teams21.js?v=54',
  'app21.js?v=54','round21.css?v=54','lib/layout21.js?v=54','lib/tool-shell21.js?v=54',
  'app19.js?v=54',
  'app18.js?v=54','round18.css?v=54','lib/profiles18.js?v=54','lib/maint.js?v=54','docs/ONBOARD-TEMPLATE.md',
  'lib/native-tools.js?v=54', 'app17.js?v=54',
  'lib/spend-core.js?v=54', 'spend.js?v=54',
  'index.html', 'round11.css?v=54', 'styles.css?v=54', 'round6.css?v=54', 'round9.css?v=54', 'config.js?v=54',
  'app.js?v=54', 'app2.js?v=54', 'app3.js?v=54', 'app4.js?v=54', 'app5.js?v=54', 'app7.js?v=54', 'app8.js?v=54', 'lib/lightbox.js?v=54',  'lib/tool-catalog.js?v=54', 'lib/signature.js?v=54', 'lib/presentation.js?v=54', 'lib/round9.js?v=54',
  'lib/freshness.js?v=54', 'lib/leadtime.js?v=54', 'lib/badge-inventory.js?v=54', 'lib/msal-browser.min.js',
  'lib/queue.js?v=54', 'manifest.webmanifest?v=54', 'round10.css?v=54', 'app6.js?v=54', 'cc/lib/dash.js?v=54', 'cc/lib/ccv.js?v=54', 'lib/ccv-host.js?v=54',
  ...['qbo', 'content'].flatMap(name => ['html', 'css', 'js'].map(ext => 'cc/' + name + '/view.' + ext + '?v=54')),
  ...[48,72,96,128,144,180,192,256,384,512].map(size => 'icons/icon-' + size + '.png?v=54'),
  'icons/icon-maskable-512.png?v=54', 'icons/icon-32.png?v=54', 'icons/brand/omni-mark-hd.png',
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
