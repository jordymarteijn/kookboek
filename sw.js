// Ons Kookboek: minimale service worker, nodig om de app te kunnen installeren
// (en zo in het deelmenu van Android te verschijnen). Alles gaat gewoon via het netwerk.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => new Response('<h1>Geen verbinding</h1><p>Ons Kookboek heeft internet nodig.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
