// Immer zuerst die neueste Fassung aus dem Netz, ohne Netz die zuletzt geladene
const C = 'spieltisch';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(["./", "index.html", "app.js", "store.js", "tables.js", "textures.js", "dealer-rig.js", "dealer.js", "lib/three.module.min.js", "lib/bodoni.woff2", "lib/marcellus.woff2", "manifest.webmanifest", "icon-180.png"]))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./'))));
});
