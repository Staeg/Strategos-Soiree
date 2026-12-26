// Files named by their content never change, so once fetched they are kept for good.
// GitHub Pages alone would have the browser ask again after ten minutes.
const FILES = new Set(__FILES__);
const CACHE = 'soiree';
const mine = (url) => { const u = new URL(url); return u.origin === location.origin && FILES.has(u.pathname.split('/').pop()) && u.pathname.includes('/assets/'); };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  for (const r of await c.keys()) if (r.url.includes('/assets/') && !mine(r.url)) await c.delete(r);
  await self.clients.claim();
})()));
// Whatever the page fetched before this worker took over.
self.addEventListener('message', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  for (const url of new Set(e.data)) if (mine(url) && !(await c.match(url))) await c.add(new Request(url, { cache: 'force-cache' })).catch(() => {});
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (mine(e.request.url)) e.respondWith((async () => {
    const c = await caches.open(CACHE); const hit = await c.match(e.request.url); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request.url, r.clone())); return r;
  })());
  else if (e.request.mode === 'navigate') e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put('page', r.clone())); return r; } catch (err) { const hit = await c.match('page'); if (hit) return hit; throw err; }
  })());
});
