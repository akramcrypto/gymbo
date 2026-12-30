/* gymbo — service worker
   Shell is cached so the app opens instantly and works offline.
   Static files: cache first, refreshed in the background.
   Pages: cached copy shown at once, network copy fetched behind it, so a new
   deploy lands on the next open instead of leaving him on a stale build. */
const V = "gymbo-v67";
const CORE = V + "-core";
const IMG = V + "-img";
const SHELL = [
  "./", "index.html", "offline.html", "manifest.webmanifest",
  "css/style.css", "js/i18n.js", "js/data.js", "js/app.js", "js/firebase-config.js", "js/push-config.js",
  "assets/fonts/cairo-0.woff2", "assets/fonts/cairo-2.woff2", "assets/fonts/grotesk-5.woff2",
  "assets/img/icon-192.png", "assets/img/m/chest.webp", "assets/img/m/back.webp", "assets/img/m/legs.webp",
  "data/catalog.json", "data/recipes.json"
];
const IMG_MAX = 140;

self.addEventListener("install", (e) => {
  /* one bad URL must not leave the whole shell uncached */
  e.waitUntil(
    caches.open(CORE)
      .then((c) => Promise.all(SHELL.map((u) =>
        c.add(new Request(u, { cache: "reload" })).catch(() => null)
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CORE && k !== IMG).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "skipWaiting") self.skipWaiting();
});

function put(cacheName, req, res) {
  if (!res || res.status !== 200 || res.type === "opaque") return res;
  const copy = res.clone();
  caches.open(cacheName).then((c) => c.put(req, copy)).catch(() => {});
  return res;
}

async function trimImages() {
  const c = await caches.open(IMG);
  const keys = await c.keys();
  if (keys.length <= IMG_MAX) return;
  for (const k of keys.slice(0, keys.length - IMG_MAX)) await c.delete(k);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           /* Firebase, fonts CDN, Google: straight to the network */
  if (url.pathname.indexOf("/__/") === 0) return;

  /* pages */
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const cache = await caches.open(CORE);
      const hit = await cache.match("index.html", { ignoreSearch: true });
      const net = fetch(req).then((res) => {
        if (res && res.ok) cache.put("index.html", res.clone()).catch(() => {});
        return res;
      }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      const res = await net;
      if (res) return res;
      const off = await cache.match("offline.html", { ignoreSearch: true });
      return off || new Response("offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    })());
    return;
  }

  const isImg = /\.(?:webp|png|jpg|jpeg|svg|gif|ico)$/i.test(url.pathname);
  const isData = /\/data\/.+\.json$/.test(url.pathname) || /\.json$/.test(url.pathname);
  const isCode = /\.(?:js|css|webmanifest)$/.test(url.pathname) || url.pathname === "/" || /\.html$/.test(url.pathname);

  if (isImg || isData || isCode) {
    const name = isImg ? IMG : CORE;
    e.respondWith((async () => {
      const cache = await caches.open(name);
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req).then((res) => {
        put(name, req, res);
        if (isImg) e.waitUntil(trimImages());
        return res;
      }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      const res = await net;
      if (res) return res;
      return new Response("", { status: 504, statusText: "offline" });
    })());
    return;
  }

  /* everything else same-origin: network, cache as a fallback */
  e.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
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
    data: { url: d.url || "./#today" }
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const target = (e.notification.data && e.notification.data.url) || "./#today";
    for (const c of list) if (c.url.indexOf(location.origin) === 0 && "focus" in c) return c.focus();
    if (clients.openWindow) return clients.openWindow(target);
  }));
});
