const CACHE_NAME = "valour-hub-v20";
const APP_SHELL = [
  "./",
  "./index.html",
  "./config.js?v=20260728b",
  "./styles-hub.latest.css?v=20260728b",
  "./login-bridge.js?v=20260728b",
  "./vendor/supabase-2.110.8.min.js",
  "./app-hub.latest.js?v=20260728b",
  "./offline.html",
  "./manifest.webmanifest?v=20260728b",
  "./assets/logo/valour-icon.png",
  "./assets/logo/valour-logo.webp"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok && url.origin === self.location.origin) {
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, response.clone()));
        }
        return response;
      })
      .catch(async () => (await caches.match(event.request)) || (await caches.match("./offline.html")))
  );
});

self.addEventListener("push", event => {
  let payload = { title: "Valour HUB", body: "You have a new update.", url: "./" };
  try { payload = { ...payload, ...(event.data ? event.data.json() : {}) }; }
  catch { payload.body = event.data ? event.data.text() : payload.body; }
  event.waitUntil(self.registration.showNotification(payload.title, {
    body: payload.body,
    icon: "./assets/logo/valour-icon.png",
    badge: "./assets/logo/valour-icon.png",
    tag: payload.taskId || "valour-hub-update",
    renotify: true,
    data: { url: payload.url || "./", taskId: payload.taskId || "" }
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || "./", self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(windows => {
    const existing = windows.find(client => client.url.startsWith(self.location.origin));
    if (existing) {
      existing.focus();
      existing.postMessage({ type: "OPEN_TASK", taskId: event.notification.data?.taskId || "" });
      return;
    }
    return self.clients.openWindow(targetUrl);
  }));
});
