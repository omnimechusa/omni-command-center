// App shell cache only. Data always comes live from Microsoft 365.
const SHELL = 'omni-cc-v23';
const FILES = ['./', 'index.html', 'styles.css?v=23', 'config.js?v=23', 'app.js?v=23', 'app2.js?v=23', 'app3.js?v=23', 'app4.js?v=23', 'lib/tool-catalog.js?v=23',
  'app5.js?v=23', 'lib/leadtime.js?v=23', 'lib/msal-browser.min.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // network first so updates land right away; cache when offline
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(SHELL).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request)));
});
