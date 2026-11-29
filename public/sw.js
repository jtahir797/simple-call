// Minimal service worker so the browser treats Simple Call as an installable app.
// It deliberately caches nothing and has no fetch handler: every request goes to the network,
// so the app can never show stale content or a stale answer.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
