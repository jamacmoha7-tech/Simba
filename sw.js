// Offline support. Supabase (xogta) is never cached here.
const CACHE = 'simba-v1';
const CDN = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(['./', './index.html']);
    const r = await fetch('https://cdn.tailwindcss.com', { mode: 'no-cors' });
    await c.put('https://cdn.tailwindcss.com/', r);
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  const own = url.origin === location.origin;
  if (req.method !== 'GET' || (!own && !CDN.includes(url.hostname))) return;
  const save = res => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)));
    }
    return res;
  };
  // Own files: newest from internet first, saved copy when offline.
  // Libraries and fonts: saved copy first.
  e.respondWith(own
    ? fetch(req, { cache: 'no-cache' }).then(save).catch(() => caches.match(req, { ignoreSearch: true }))
    : caches.match(req).then(hit => hit || fetch(req).then(save)));
});
