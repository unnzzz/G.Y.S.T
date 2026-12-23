// Offline: the app opens instantly and works without a connection. Today's quests already live on
// the device (localStorage), so only the app's own files need caching.
// - Pages: network first (so updates show up), cached copy when offline.
// - Built assets (hashed names) and images: cache first.
// - /api/* is never cached here.
// Also receives shares from other apps (POST /receive) and hands the text to the app.
const CACHE = "gyst-v1";
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/clover.svg", "/pearl.webp", "/loop.webp", "/twist.webp"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
});
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener("fetch", (event) => {
  const r = event.request;
  const url = new URL(r.url);
  if (r.method === "POST" && url.pathname === "/receive") {
    event.respondWith(
      (async () => {
        const form = await r.formData();
        const value = [...new Set(["title", "text", "url"].map((k) => form.get(k)).filter(Boolean))].join("\n").slice(0, 4000);
        return Response.redirect(new URL("/#receive=" + encodeURIComponent(value), self.location.origin).href, 303);
      })(),
    );
    return;
  }
  if (r.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (r.mode === "navigate") {
    event.respondWith(
      fetch(r)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("/index.html", copy));
          return res;
        })
        .catch(() => caches.match("/index.html").then((x) => x || caches.match("/"))),
    );
    return;
  }
  if (/\/assets\/|\.(webp|png|svg|woff2?|css|js)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(r).then(
        (hit) =>
          hit ||
          fetch(r).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(r, copy));
            }
            return res;
          }),
      ),
    );
  }
});
