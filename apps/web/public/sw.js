const version = "__AARIKA_VERSION__";
const cacheName = "aarika-app-" + version;
const staticFiles = ["__AARIKA_ASSETS__"];
const entries = new Set(staticFiles);
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(staticFiles))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("aarika-app-") && key !== cacheName)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.search ||
    url.pathname.startsWith("/api/")
  )
    return;
  if (event.request.mode === "navigate") {
    if (!["/", "/history", "/settings"].includes(url.pathname)) return;
    event.respondWith(
      fetch(event.request).catch(
        async () =>
          (await (await caches.open(cacheName)).match("/")) ?? Response.error(),
      ),
    );
  } else if (entries.has(url.pathname)) {
    event.respondWith(
      caches
        .open(cacheName)
        .then(
          async (cache) =>
            (await cache.match(url.pathname)) ?? fetch(event.request),
        ),
    );
  }
});
