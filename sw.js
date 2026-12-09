// Offline support: serve app files from cache, refresh them in the background.
const CACHE = 'eneri-v2';
const CORE = [
  './', 'index.html', 'css/app.css?v=72bae1109e', 'manifest.webmanifest', 'icons/icon.svg?v=63fb7ded09',
  'js/app.js', 'js/learn.js', 'js/content.js', 'js/persian.js', 'js/store.js',
  'js/keyboard.js', 'js/util.js', 'js/games/dots.js', 'js/games/wordle.js',
  'js/data/letters.js', 'js/data/words.js', 'js/data/sentences.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// App files: network first (so a new deploy shows up right away), falling
// back to the cache when offline.  Fonts: cache first, refreshed in the
// background.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !isFont) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    if (isFont) {
      const cached = await cache.match(e.request);
      const fresh = fetch(e.request).then(res => { cache.put(e.request, res.clone()); return res; }).catch(() => cached);
      return cached || fresh;
    }
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) || Response.error();
    }
  }));
});
