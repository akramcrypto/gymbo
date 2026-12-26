/* gymbo — service worker */
const CACHE = "gymbo-v2";
const CORE = [
  "./", "index.html", "css/style.css", "js/data.js", "js/app.js", "js/body3d.js", "js/body3d-legacy.js", "assets/model/structures.json",
  "js/firebase-config.js", "assets/vendor/three.min.js", "assets/fonts/fonts.css",
  "assets/fonts/cairo-0.woff2", "assets/fonts/cairo-2.woff2", "assets/fonts/grotesk-5.woff2",
  "assets/img/hero.jpg", "manifest.webmanifest", "data/catalog.json", "data/recipes.json"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const networkFirst = req.mode === "navigate" || /\.(?:html|js|css|json|webmanifest)$/.test(url.pathname);
  if (networkFirst) {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match("index.html"))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
    return res;
  }).catch(() => hit)));
});
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "gymbo", {
    body: d.body || "عندك حصة دابا.",
    icon: "assets/img/icon-192.png",
    badge: "assets/img/icon-192.png",
    dir: "rtl",
    lang: "ar",
    tag: d.tag || "gymbo-session",
    renotify: true,
    data: { url: d.url || "./#schedule" }
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window" }).then((list) => {
    const target = (e.notification.data && e.notification.data.url) || "./#schedule";
    for (const c of list) if (c.url.indexOf(location.origin) === 0 && "focus" in c) return c.focus();
    if (clients.openWindow) return clients.openWindow(target);
  }));
});
