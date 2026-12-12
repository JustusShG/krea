// erst Netz, sonst Zwischenspeicher: Updates kommen sofort an, offline geht es trotzdem
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(caches.open("krea").then(async (c) => {
    try { const r = await fetch(e.request, { cache: "no-cache" }); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { return (await c.match(e.request)) || Response.error(); }
  }));
});
