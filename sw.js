// Ons Kookboek: opent ook zonder internet en is te installeren (nodig voor het deelmenu van Android).
const APP = 'kb-app-v2', FOTOS = 'kb-fotos', MAX_FOTOS = 600;
const SHELL = ['./', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(APP).then((c) => Promise.allSettled(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' }))))));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('kb-') && k !== APP && k !== FOTOS) await caches.delete(k);
  await self.clients.claim();
})()));

// Eerst internet (dus altijd de nieuwste versie), en anders wat op het toestel staat.
async function netFirst(req, key, ms) {
  const cache = await caches.open(APP);
  const net = fetch(req).then((r) => { if (r.ok) cache.put(key, r.clone()); return r; });
  net.catch(() => {});
  const old = await cache.match(key);
  if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise((r) => setTimeout(() => r(old), ms))]);
}
// Bestanden die nooit veranderen: eerst het toestel.
async function cacheFirst(req, name, key) {
  const cache = await caches.open(name);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const r = await fetch(key, { mode: 'cors', credentials: 'omit' });
    if (r.ok) {
      await cache.put(key, r.clone()).catch(() => {});
      if (name === FOTOS) { const ks = await cache.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - MAX_FOTOS))) cache.delete(k); }
    }
    return r;
  } catch { return fetch(req); }
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (req.mode === 'navigate') return e.respondWith(netFirst(req, './', 3500));
  if (u.origin === location.origin) return e.respondWith(netFirst(req, req.url, 3500));
  if (u.pathname.includes('/storage/v1/object/public/photos/')) return e.respondWith(cacheFirst(req, FOTOS, req.url));
  if (/^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname) && ['script', 'style', 'font'].includes(req.destination))
    return e.respondWith(cacheFirst(req, APP, req.url));
});
