// RLR · 100030 · service worker: la tienda abre al instante y sigue viéndose sin señal
const V = "c30-v5", BASE = ["/", "/app.css?v=4", "/app.js?v=5", "/catalogo.json?v=1", "/tienda.json?v=3", "/icono-192.png"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => c.addAll(BASE)).catch(() => {})); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  // Red primero (siempre lo más nuevo); si no hay red, lo guardado
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(V).then((x) => x.put(e.request.mode === "navigate" ? "/" : e.request, c)); } return r; })
    .catch(() => caches.match(e.request.mode === "navigate" ? "/" : e.request).then((r) => r || caches.match("/"))));
});
