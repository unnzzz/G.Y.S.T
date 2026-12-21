// Keep incoming text out of HTTP request URLs. The receiving page immediately removes the fragment.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const r = event.request;
  if (r.method !== "POST" || new URL(r.url).pathname !== "/receive") return;
  event.respondWith(
    (async () => {
      const form = await r.formData();
      const value = [
        ...new Set(
          ["title", "text", "url"].map((k) => form.get(k)).filter(Boolean),
        ),
      ]
        .join("\n")
        .slice(0, 4000);
      return Response.redirect(
        new URL("/#receive=" + encodeURIComponent(value), self.location.origin)
          .href,
        303,
      );
    })(),
  );
});
