// Offline support.
//
// App files are fetched network-first, so a new deploy shows up right away.
// Every successful response is cached under its exact (versioned) URL, and
// older versions of the same file are dropped, so offline loads get a
// consistent set: the versions from the last online visit.
//
// Every app URL carries ?v=<content hash> (scripts/bust.mjs), so the exact
// match is what we want; matching while ignoring the query is only a last
// resort.

const CACHE = 'eneri-v3';
const CORE = ['./', 'index.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function dropOlderVersions(cache, url) {
  const path = new URL(url).pathname;
  for (const req of await cache.keys()) {
    const u = new URL(req.url);
    if (u.pathname === path && req.url !== url) await cache.delete(req);
  }
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !isFont) return;

  e.respondWith(caches.open(CACHE).then(async cache => {
    if (isFont) {
      // Fonts never change at a given URL: cache first.
      const cached = await cache.match(e.request);
      if (cached) return cached;
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone());
      return res;
    }
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) {
        await cache.put(e.request, res.clone());
        e.waitUntil(dropOlderVersions(cache, e.request.url));
      }
      return res;
    } catch {
      return (await cache.match(e.request))
        || (await cache.match(e.request, { ignoreSearch: true }))
        || (e.request.mode === 'navigate' && await cache.match('index.html'))
        || Response.error();
    }
  }));
});
