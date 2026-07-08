const CACHE_NAME = "kasirria-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./css/app.css",
  "./app.js",
  "./core/auth.js",
  "./core/defaultData.js",
  "./core/helpers.js",
  "./core/store.js",
  "./features/cashier.js",
  "./features/dashboard.js",
  "./features/analytics.js",
  "./features/finance.js",
  "./features/help.js",
  "./features/products.js",
  "./features/reports.js",
  "./features/settings.js",
  "./features/stock.js",
  "./features/users.js",
  "./ui/layout.js",
  "./ui/productVisual.js",
  "./manifest.webmanifest",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => console.log('ServiceWorker: cache kasirria installed'))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => console.log('ServiceWorker: activated and old caches cleared'))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const isAppAsset = /\.(css|js|png|svg|json|webmanifest)$/i.test(event.request.url);
  const isNavigation = event.request.mode === "navigate";

  event.respondWith(
    (isNavigation || isAppAsset ? fetch(event.request).then((response) => {
      const clone = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
      return response;
    }).catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html"))) : caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
      const clone = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
      return response;
    }).catch(() => caches.match("./index.html")))
    )
  );
});
