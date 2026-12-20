// Offline support.
//
// The page (index.html) is fetched network-first, so a new deploy shows up
// right away.  Every other app URL carries ?v=<content hash>
// (scripts/bust.mjs): a cached copy at that exact URL is that very file,
// so it's served from the cache without asking the network (on a slow
// connection, a picture or a recording seen before shows at once).
// Every successful response is cached under its exact (versioned) URL, and
// older versions of the same file are dropped, so offline loads get a
// consistent set: the versions from the last online visit.  Matching while
// ignoring the query is only a last resort (offline).  On a connection that
// barely works, the page waits a few seconds (SLOW) for the network, then
// opens from the copy.

const CACHE = 'eneri-v3';
const CORE = ['./', 'index.html'];
const NOTE = 'eneri-note'; // js/remind.js leaves the reminder's note here
const SPEECH = 'eneri-speech'; // the speech model's archive, while it's on its way (js/listen.js)

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    // Only Eneri's own old caches: behdad.org's other apps (calendar, editor)
    // share this origin's cache store.
    .then(keys => Promise.all(keys.filter(k => k.startsWith('eneri-') && k !== CACHE && k !== NOTE && k !== SPEECH).map(k => caches.delete(k))))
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
  // The speech model (32 MB, js/listen.js): downloaded (in the background,
  // where the browser can) into its own cache, and from there to Vosk,
  // which keeps it unpacked in IndexedDB; then listen.js drops it.  Never
  // into the app's cache.
  if (url.pathname.endsWith('/speech/fa.tgz')) {
    e.respondWith(caches.open(SPEECH).then(c => c.match(e.request, { ignoreSearch: false })).then(r => r || fetch(e.request)));
    return;
  }

  e.respondWith(caches.open(CACHE).then(async cache => {
    if (isFont) {
      // Fonts never change at a given URL: cache first.
      // (An opaque copy can't answer a CORS request, as a font's is: fetch
      // it again.)
      const cached = await cache.match(e.request);
      if (cached && !(cached.type === 'opaque' && e.request.mode === 'cors')) return cached;
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone());
      return res;
    }
    if (url.searchParams.has('v')) {
      const cached = await cache.match(e.request);
      if (cached) return cached;
    }
    // The network.  Only Eneri's own answer is kept: not a redirect or
    // another site's page (an airport's Wi-Fi login answers everything
    // with its own, which would then stand in for the app's files).
    const fromNet = fetch(e.request, { cache: 'no-cache' }).then(async res => {
      if (genuine(res)) {
        await cache.put(e.request, res.clone());
        e.waitUntil(dropOlderVersions(cache, e.request.url));
      }
      return res;
    });
    e.waitUntil(fromNet.catch(() => {})); // (finishes in the background, for next time)
    const lastResort = async () => (await cache.match(e.request, { ignoreSearch: true }))
      || (e.request.mode === 'navigate' && await cache.match('index.html'))
      || Response.error();
    // The page (or an unversioned file) this device has: the network gets a
    // few seconds, then the copy (a connection that barely works, like an
    // airport's, opens the app at once; the new version is there next time).
    const copy = (await cache.match(e.request)) || (e.request.mode === 'navigate' && await cache.match('index.html'));
    if (!copy) return fromNet.catch(lastResort);
    return Promise.race([
      fromNet.then(res => genuine(res) ? res : copy, () => copy),
      new Promise(r => setTimeout(() => r(copy), SLOW)),
    ]);
  }));
});

const SLOW = 3000; // ms
const genuine = res => res.ok && res.type === 'basic' && !res.redirected;

// Reminders (js/remind.js): Chrome on Android wakes an installed app about
// once a day.  In the evening of a day nobody has played, one notification.
const dayNum = iso => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
// (A day ends at 4am, as in js/store.js.)
const isoDay = d => (d = new Date(d), d.setHours(d.getHours() - 4), `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
async function remind() {
  const c = await caches.open(NOTE), r = await c.match('note');
  const n = r && await r.json().catch(() => null);
  if (!n?.on) return;
  const now = new Date(), t = isoDay(now);
  if (n.last === t || n.notified === t || now.getHours() < 16) return;
  const gap = n.last ? dayNum(t) - dayNum(n.last) : Infinity;
  // The page leaves the texts in its language (remind.js); English if it's an older note.
  const T = {
    namedStreak: '{name}, the cat misses you! Play today to keep your 🔥 {n}-day streak.',
    named: '{name}, the cat misses you! Five minutes of Persian today?',
    streak: 'The cat misses you! Play today to keep your 🔥 {n}-day streak.',
    plain: 'The cat misses you! Five minutes of Persian today?',
    ...n.text,
  };
  const which = (n.name ? 'named' : '') + (gap === 1 && n.streak > 1 ? 'Streak' : '');
  const body = T[{ named: 'named', namedStreak: 'namedStreak', Streak: 'streak', '': 'plain' }[which]]
    .replace('{name}', n.name).replace('{n}', n.streak);
  await self.registration.showNotification('Eneri · اِنِری', { body, icon: 'icons/icon-192.png?v=0f5b8379db', tag: 'eneri-remind', data: { url: './' } });
  await c.put('note', new Response(JSON.stringify({ ...n, notified: t }), { headers: { 'content-type': 'application/json' } }));
}
// The speech model, downloaded in the background (js/listen.js): into
// its cache, for when Eneri's next open (now, or later: it carries on).
self.addEventListener('backgroundfetchsuccess', e => {
  e.waitUntil(caches.open(SPEECH).then(async c => {
    for (const r of await e.registration.matchAll()) await c.put(r.request, await r.responseReady);
  }));
});
self.addEventListener('backgroundfetchclick', e => {
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => ws.length ? ws[0].focus() : self.clients.openWindow('./')));
});

self.addEventListener('periodicsync', e => { if (e.tag === 'eneri-remind') e.waitUntil(remind()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => ws.length ? ws[0].focus() : self.clients.openWindow(e.notification.data?.url || './')));
});
