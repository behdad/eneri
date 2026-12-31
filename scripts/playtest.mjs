// Plays the app in headless Chrome (muted), the way a child would move through it:
// every lesson in order (each answered right, with a wrong answer now and
// then), practice and numbers, then home.  Fails on any page error, failed
// load or stuck screen, and checks the effects along the way (5 in a row,
// the lesson-complete stats, the unlocked lesson, the letter card).
//
//   npm run playtest        (CHROME=/path/to/chrome to use another browser)
//   BROWSER=webkit npm run playtest   (in WebKit, as on an iPhone: see README)
//
// Exercises are answered through a hook the lesson runner only sets up
// when window.__eneriTest is true (see runLesson in js/learn.js); the
// buttons (Start, Continue, Home) are pressed for real.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, normalize } from 'node:path';
import { throwaway, using } from './throwaway.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

const sleep = ms => new Promise(r => setTimeout(r, ms));
const failures = [];
// TIMES=1: each line with the seconds since the one before (where the
// playtest's time goes).
let lastT = Date.now();
const took = () => { if (!process.env.TIMES) return ''; const t = Date.now(), d = (t - lastT) / 1000; lastT = t; return ` [${d.toFixed(1)}s]`; };
const fail = msg => { failures.push(msg); console.log('  ✗ ' + msg + took()); };
const ok = msg => console.log('  ✓ ' + msg + took());

// A static server for the app.
const server = createServer(async (req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(join(ROOT, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end();
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// The browser: Chrome, driven over the DevTools protocol, or with
// BROWSER=webkit, Safari's engine through Playwright (as on an iPhone; not
// a dependency: PLAYWRIGHT=/path/to/node_modules/playwright, or installed).
// Either way, all the rest goes through send() and js().
const pageErrors = [];
const ignored = text => /fonts\.g/.test(text) || /navigator\.vibrate/.test(text);
let send, js, quit;
if (process.env.BROWSER === 'webkit') {
  const { webkit, devices } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
  // Muted: with no way to the sound server (no --mute-audio here).
  const browser = await webkit.launch({ env: { ...process.env, XDG_RUNTIME_DIR: throwaway('eneri-run-'), PULSE_SERVER: 'unix:/nonexistent', PIPEWIRE_REMOTE: 'nonexistent' } });
  const page = await (await browser.newContext({ ...devices['iPhone 15'], viewport: { width: 393, height: 852 } })).newPage();
  page.on('pageerror', e => pageErrors.push(e.stack || e.message));
  page.on('console', m => { if (m.type() === 'error' && !ignored(m.text() + ' ' + (m.location()?.url || ''))) pageErrors.push('console.error: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !ignored(r.url())) pageErrors.push(`${r.status()} ${r.url()}`); });
  // (The device's scale and touch are set once, for the whole run: only the size changes.)
  send = async (method, params = {}) => ({
    'Emulation.setDeviceMetricsOverride': () => page.setViewportSize({ width: params.width, height: params.height }),
    'Page.addScriptToEvaluateOnNewDocument': () => page.addInitScript(params.source),
    'Page.navigate': () => page.goto(params.url),
    'Page.reload': () => page.reload(),
  }[method]?.());
  js = expr => page.evaluate(`(async () => { ${expr} })()`);
  quit = code => { server.close(); process.exit(code); }; // (Playwright closes its browser as Node exits)
} else {
  const port = 9300 + Math.floor(Math.random() * 500);
  // (The microphone: a recording of بابا, for reading aloud.)
  const profile = throwaway('eneri-');
  using(profile, spawn(CHROME, ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run',
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${join(ROOT, 'test/speech-baabaa.wav')}`, 'about:blank'], { stdio: 'ignore', detached: true, env: { ...process.env, TMPDIR: profile } }));
  quit = code => { server.close(); process.exit(code); }; // (its browser and profile go as Node exits: throwaway.mjs)
  let targets;
  for (let i = 0; i < 100 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { await sleep(100); } }
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  let seq = 0;
  const pending = {};
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; return; }
    if (d.method === 'Runtime.exceptionThrown') pageErrors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') pageErrors.push('console.error: ' + d.params.args.map(a => a.value ?? a.description).join(' '));
    // (vibrate is blocked because the answers aren't real taps.)
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !ignored(`${d.params.entry.url || ''} ${d.params.entry.text}`)) pageErrors.push(`${d.params.entry.text} ${d.params.entry.url || ''}`);
  };
  send = (method, params = {}) => new Promise(r => { const id = ++seq; pending[id] = r; ws.send(JSON.stringify({ id, method, params })); });
  js = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result?.result?.value;
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
}
setTimeout(() => { fail('timed out'); quit(1); }, 360000).unref();
const checkErrors = where => { while (pageErrors.length) fail(`${where}: ${pageErrors.shift()}`); };

await send('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__eneriTest = true;' });
// Every text put on the page, all through: a ه that joins to nothing is the
// round one in Naskh, and never that character in Lalezar, which hasn't got
// it (roundHe in js/persian.js).
await send('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('DOMContentLoaded', async () => {
  const { roundHe } = await import(new URL('js/persian.js', document.baseURI).href), told = new Set();
  const look = n => {
    if (n.nodeType !== 3) { if (n.nodeType === 1) { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); while (w.nextNode()) look(w.currentNode); } return; }
    if (!/[\\u0647\\uFEE9]/.test(n.data) || !n.isConnected || n.parentElement.closest('script, style')) return;
    const font = getComputedStyle(n.parentElement).fontFamily;
    const bad = /^\\W*Noto Naskh/.test(font) ? roundHe(n.data) !== n.data && 'not the round ه' : /Lalezar/.test(font) && n.data.includes('\\uFEE9') && 'a ه Lalezar has not got';
    if (bad && !told.has(bad + n.data)) { told.add(bad + n.data); console.error(bad + ': ' + n.data + ' in ' + location.hash + ' ' + n.parentElement.outerHTML.slice(0, 120)); }
  };
  new MutationObserver(ms => ms.forEach(m => m.type === 'characterData' ? look(m.target) : m.addedNodes.forEach(look))).observe(document.documentElement, { childList: true, characterData: true, subtree: true });
  look(document.body);
});` });
// Till the page has drawn itself (a cold Chrome takes a while: a fixed
// wait made the first run after a while fail every lesson).
const ready = async () => {
  await sleep(300);
  for (let i = 0; i < 100; i++) {
    if (await js(`return document.readyState === 'complete' && !!document.querySelector('main');`).catch(() => false)) return;
    await sleep(100);
  }
  fail('the page never drew itself');
};
await send('Page.navigate', { url: BASE });
await ready();

// A fresh player, through the page's own store (the import map's: a copy of
// its own, as before, saved behind the page's back, and the page's could
// save its empty state over it).
await js(`const s = await import('./js/store.js'); const p = s.createProfile({ name: 'Test', avatar: '🦒', speaks: 'en' }); s.select(p.id);`);
await send('Page.reload'); await ready();
if (!await js(`return JSON.parse(localStorage.getItem('eneri-v1'))?.profiles?.[JSON.parse(localStorage.getItem('eneri-v1')).current]?.name === 'Test';`)) { fail('setup: the test player isn’t there'); quit(1); }
const units = await js(`return (await import(location.origin + '/js/data/letters.js')).UNITS.length;`);
checkErrors('start');

// Plays the lesson on screen to its end.  wrongAt: which answers to get
// wrong (by count of answers so far).  Returns what it saw.
async function play(hash, { wrongAt = [] } = {}) {
  await js(`location.hash = ${JSON.stringify(hash)};`);
  await sleep(150);
  const seen = { answers: 0, hot: false, cheer: false, types: new Set() };
  let about = null; // (never the same thing twice in a row: js/order.js)
  for (let step = 0; step < 400; step++) {
    const s = await js(`
      const root = document.querySelector('main.lesson-card');
      if (!root) return { where: location.hash };
      if (root.querySelector('.done-screen')) return { done: true, stats: [...root.querySelectorAll('.stats-line small')].map(e => e.textContent), avatar: !!root.querySelector('.done-avatar') };
      const fb = root.querySelector('.feedback');
      if (fb && !fb.hidden) {
        const r = { hot: fb.classList.contains('hot'), cheer: !!document.querySelector('.cheer') };
        fb.querySelector('.continue').click();
        return { continued: true, ...r };
      }
      const start = root.querySelector('.stage .start');
      if (start) { start.click(); return { started: true }; }
      const e = root._current;
      return { type: e?.type ?? null, about: e?.word ?? e?.sentence ?? e?.n ?? e?.letter ?? e?.text ?? null };
    `);
    if (s.where !== undefined) return { ...seen, lost: s.where };
    if (s.done) return { ...seen, ...s };
    if (s.continued) { if (s.hot) seen.hot = true; if (s.cheer) seen.cheer = true; }
    else if (!s.started) {
      if (!s.type) return { ...seen, stuck: true };
      seen.types.add(s.type);
      if (s.about !== null && s.about === about) fail(`${hash}: ${about} twice in a row`);
      about = s.about;
      const right = !wrongAt.includes(seen.answers++);
      await js(`document.querySelector('main.lesson-card')._answer(${right});`);
    }
    await sleep(20);
  }
  return { ...seen, stuck: true };
}

console.log('Lessons');
const allTypes = new Set();
for (let i = 0; i < units; i++) {
  const r = await play(`#/lesson/${i + 1}`, { wrongAt: i % 4 === 1 ? [2] : [] });
  r.types.forEach(t => allTypes.add(t));
  if (r.lost !== undefined) fail(`lesson ${i + 1}: left the lesson (${r.lost})`);
  else if (r.stuck) fail(`lesson ${i + 1}: stuck after ${r.answers} answers`);
  else {
    if (i === 0) {
      r.hot ? ok('5 in a row cheers') : fail('lesson 1: no 5-in-a-row cheer');
      r.cheer ? ok('…with the player’s emoji') : fail('lesson 1: no emoji cheer');
      r.stats.join() === 'XP,correct,retried,day streak' ? ok('done screen stats are labelled') : fail(`done screen stats: ${r.stats}`);
      r.avatar ? ok('emoji on the done screen') : fail('no emoji on the done screen');
    }
  }
  checkErrors(`lesson ${i + 1}`);
  const reviewed = `const s = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => /\\/js\\/store\\.js\\?v=/.test(n))); s.update(p => { if (p.reviews) p.reviews.n = s.REVIEWS_PER_LESSON; });`; // (the reviews before the next lesson: done)
  if (i > 0) await js(reviewed);
  if (i === 0) {
    // Home: the next lesson should pop open once it's on screen.
    await js(`location.hash = '#/';`); await sleep(300);
    const u = await js(`const n = document.querySelector('.path .node[data-unlock="unlocking"]'); if (!n) return 'none'; n.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 400)); return n.classList.contains('unlocking') ? 'played' : 'not played';`);
    u === 'played' ? ok('next lesson pops open on the path') : fail(`unlock on the path: ${u}`);
    // Reviews before the next lesson (store.reviewsOwed): home says how
    // many, lesson 2 waits, and a Review counts.
    const g = await js(`return { due: !!document.querySelector('.practice-card .reviews-left'), waiting: !!document.querySelector('.continue-card.waiting'), path: !!document.querySelector('.path .node.next.waiting') };`);
    g.due && g.waiting && g.path ? ok('after a lesson, reviews first: home and the path say so') : fail(`reviews first: ${JSON.stringify(g)}`);
    await js(`location.hash = '#/lesson/2';`); await sleep(300);
    (await js(`return location.hash;`)) === '#/' ? ok('…and lesson 2 waits for them') : fail('lesson 2 opened before its reviews');
    const rv = await play('#/practice');
    const n = await js(`return (await import(performance.getEntriesByType('resource').map(e => e.name).find(n => /\\/js\\/store\\.js\\?v=/.test(n)))).current().reviews?.n;`);
    rv.done && n === 1 ? ok('a Review counts towards the next lesson') : fail(`a Review: ${rv.done ? `counted ${n}` : 'not played through'}`);
    await js(reviewed);
    // Lesson 2's strip: tap a letter for its card.
    await js(`location.hash = '#/lesson/2';`); await sleep(300);
    const tip = await js(`document.querySelector('.strip [data-l]')?.click(); await new Promise(r => setTimeout(r, 100)); return !!document.querySelector('.strip-tip');`);
    tip ? ok('letter card from the strip') : fail('no letter card from the strip');
    await js(`location.hash = '#/';`); await sleep(200);
    checkErrors('home');
  }
}
const done = await js(`return (await import(location.origin + '/js/store.js?t=' + Date.now())).current().unitsDone;`);
done === units ? ok(`all ${units} lessons played through (exercise types: ${[...allTypes].sort().join(', ')})`) : fail(`only ${done} of ${units} lessons completed`);

// Every lesson's intro fits above Start (which stays pinned at the bottom,
// so more would scroll under it): on a laptop, and on a small tablet on
// its side (the compact layout for short, wide screens, css/app.css).
console.log('Lesson intros above Start');
for (const [what, width, height] of [['laptop', 1280, 800], ['small tablet sideways', 1133, 670]]) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const hidden = [];
  for (let i = 0; i < units; i++) {
    const px = await js(`location.hash = '#/lesson/${i + 1}'; await new Promise(r => setTimeout(r, 450)); scrollTo(0, 0);
      const st = document.querySelector('.stage'), sb = st?.querySelector(':scope > .start-bar');
      if (!sb) return null;
      const bottom = Math.max(...[...st.children].filter(e => e !== sb).map(e => e.getBoundingClientRect().bottom));
      return Math.round(bottom - sb.getBoundingClientRect().top);`);
    if (px == null) fail(`lesson ${i + 1}: no intro with Start (${what})`);
    else if (px > 2) hidden.push(`${i + 1} (${px}px)`);
  }
  hidden.length ? fail(`${what} (${width}×${height}): under Start in lesson ${hidden.join(', ')}`) : ok(`${what} (${width}×${height}): every intro fits above Start`);
  checkErrors(`intros, ${what}`);
}
await send('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
await js(`location.hash = '#/';`); await sleep(300);

console.log('Practice and numbers');
for (const [name, hash] of [['practice', '#/practice'], ['numbers', '#/numbers']]) {
  const r = await play(hash, { wrongAt: [1] });
  r.done ? ok(`${name} played through (${r.answers} answers)`) : fail(`${name}: ${r.stuck ? 'stuck' : `left (${r.lost})`}`);
  checkErrors(name);
}

{
  // The last one missed: another in between, then it again.
  const r = await play('#/practice/build', { wrongAt: [5] });
  r.done && r.answers === 8 ? ok('a drill’s last one missed: it comes back, not right after itself') : fail(`a drill’s last one missed: ${r.done ? `${r.answers} answers` : 'not played through'}`);
  checkErrors('the last one missed');
  // The last flashcard, "Again": another card before it.
  await js(`location.hash = '#/cards';`); await sleep(300);
  const c = await js(`const front = () => document.querySelector('.flash-front')?.textContent.trim(), grade = b => document.querySelector(b).click();
    const left = () => +document.querySelector('.count').textContent.match(/\\d+/g).at(-1);
    for (let k = 0; k < 40 && left() > 1; k++) grade('.good');
    const last = front(); grade('.again'); const then = front(); grade('.good'); const back = front(); grade('.good');
    return { other: !!then && then !== last, back: back === last, done: !!document.querySelector('.done-screen') };`);
  c.other && c.back && c.done ? ok('the last flashcard, “Again”: another before it') : fail(`the last flashcard, “Again”: ${JSON.stringify(c)}`);
  checkErrors('flashcards');
}

console.log('Pages');
for (const hash of ['#/', '#/letters', '#/cards', '#/read', '#/progress', '#/wardrobe', '#/settings', '#/dots', '#/word', '#/groups', '#/hive', '#/profiles', '#/fun']) {
  await js(`location.hash = ${JSON.stringify(hash)};`);
  await sleep(250);
  const has = await js(`return document.getElementById('app').innerText.trim().length > 20;`);
  has ? ok(hash) : fail(`${hash} is empty`);
  checkErrors(hash);
}

// Surprise (the wardrobe): each tap, a new outfit, of one thing or two.
await js(`location.hash = '#/wardrobe';`);
await sleep(400);
{
  const r = await js(`const b = document.querySelector('.surprise-btn'); if (!b) return 'no button'; const seen = [];
    for (let k = 0; k < 6; k++) { b.click(); const on = [...document.querySelectorAll('.ward-item.on')].map(e => e.dataset.id).join(); if (!on || on.split(',').length > 2 || on === seen.at(-1)) return 'tap ' + k + ': ' + on + ' after ' + seen.at(-1); seen.push(on); }
    return true;`);
  r === true ? ok('Surprise: a new outfit each tap, one thing or two') : fail(`Surprise: ${r}`);
  checkErrors('Surprise');
}

// The windowsill (sill.js): every toy answers a tap, the cat slides along
// the sill and its eye follows the pointer; the window draws every sky.
// #/fun/sill-toys is always night with snow, so the stars, the moon and
// the snowflakes are all there.
console.log('Windowsill');
const TAP = `const tap = (x, y) => { const t = document.elementFromPoint(x, y); const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0 }; t.dispatchEvent(new PointerEvent('pointerdown', o)); t.dispatchEvent(new PointerEvent('pointerup', o)); t.dispatchEvent(new MouseEvent('click', o)); };
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));`;
const sill = async (what, expr) => {
  try { const r = await js(`${TAP} ${expr}`); r === true ? ok(what) : fail(`${what}: ${JSON.stringify(r)}`); }
  catch (e) { fail(`${what}: ${e.message.split('\n')[0]}`); }
  checkErrors(what);
};
// (The last lesson's finale is still up; it goes by itself.)
for (let i = 0; i < 40 && await js(`return !!document.querySelector('.finale');`); i++) await sleep(250);
await js(`location.hash = '#/fun/sill-toys';`); await sleep(900);
await js(`document.querySelector('.sill').scrollIntoView({ block: 'center' });`); await sleep(300);
await sill('window: both layers drawn', `return !!document.querySelector('.sill .sill-window:not(.sill-front)') && document.querySelectorAll('.sill .sill-front .sill-shutter').length === 2;`);
await sill('a star chimes', `const sill = document.querySelector('.sill'), cat = sill.querySelector('.mascot-btn');
  for (const s of sill.querySelectorAll('.sill-star')) { const [x, y] = mid(s), t = document.elementFromPoint(x, y); if (cat.contains(t) && t !== cat && t !== cat.firstElementChild) continue; tap(x, y); return s.getAnimations().length > 1 || 'no flare: tapped ' + t.outerHTML.slice(0, 50); }
  return 'no free star';`);
await sill('the moon: the cat looks up', `const m = document.querySelector('.sill-moon'); tap(...mid(m)); return document.querySelector('.sill #mc-head').getAnimations().length > 0 || 'head still';`);
await sill('a snowflake: the cat swats', `await sleep(1600); const sill = document.querySelector('.sill'), r = sill.getBoundingClientRect();
  for (const f of sill.querySelectorAll('.sill-flake')) { const [x, y] = mid(f); if (y > r.top + 12 && y < r.bottom - 30 && x < r.left + r.width * .28) { tap(x, y); return sill.querySelector('.mascot-svg').classList.contains('paw') || 'no swat'; } }
  return 'no flake in reach';`);
await sill('both shutters shut, then the cat opens them', `await sleep(800); const [L, R] = document.querySelectorAll('.sill-shutter');
  tap(...mid(L)); await sleep(700); tap(...mid(R)); await sleep(750);
  const shut = [L, R].every(g => /scale\\(-3/.test(g.getAttribute('transform')));
  await sleep(2400);
  const open = [L, R].every(g => /scale\\(1\\.000/.test(g.getAttribute('transform')));
  return (shut && open) || { shut, open };`);
await sill('a tap on the basil: it wiggles, the pot goes off the sill, and comes back', `await sleep(1000); const sill = document.querySelector('.sill'), b = sill.querySelector('.sill-basil rect');
  tap(...mid(b)); await sleep(100);
  const wiggle = sill.querySelector('.sill-leaves').getAnimations().length > 0;
  await sleep(4000);
  const pot = sill.querySelector('.sill-pot'), gone = pot.style.visibility === 'hidden', moved = sill.querySelector('.mascot-btn').style.left;
  await sleep(3400);
  const back = pot.style.visibility === '' && !pot.getAttribute('transform');
  return (wiggle && gone && moved === '11%' && back) || { wiggle, gone, moved, back };`);
await sill('every sky draws', `const { windowSVG } = await import(location.origin + '/js/cat-svg.js?t=' + Date.now());
  return ['day', 'dawn', 'dusk', 'night'].every(phase => [true, false].every(snow => { const s = windowSVG({ phase, snow }); return s.includes('sill-sky') && s.includes('sill-front') && s.includes('class="sill-flake"') === snow; }));`);
await js(`location.hash = '#/profiles';`); await sleep(900);
await sill('the cat slides along the sill', `const cat = document.querySelector('.sill .mascot-btn'); cat.scrollIntoView({ block: 'center' }); await sleep(300);
  const r = cat.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .75, o = { bubbles: true, pointerId: 7, isPrimary: true, button: 0 };
  cat.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y })); await sleep(450); // hold, then slide
  for (let i = 1; i <= 15; i++) { document.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x - 400 * i / 15, clientY: y })); await sleep(16); }
  document.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x - 400, clientY: y })); await sleep(500);
  return cat.style.left === '11%' || cat.style.left;`);
await sill('dragged by the body, the cat moves at once', `const cat = document.querySelector('.sill .mascot-btn'), left = cat.style.left;
  const r = cat.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .75, o = { bubbles: true, pointerId: 9, isPrimary: true, button: 0 };
  cat.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y }));
  for (let i = 1; i <= 15; i++) { document.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x + 300 * i / 15, clientY: y })); await sleep(16); }
  document.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x + 300, clientY: y })); await sleep(500);
  return cat.style.left === '40%' || { left: cat.style.left, was: left };`);
await sill('a quick drag across the head pets, and doesn\'t move the cat', `const cat = document.querySelector('.sill .mascot-btn'), svg = cat.querySelector('svg'), left = cat.style.left;
  const r = svg.getBoundingClientRect(), x = r.left + r.width * 70 / 200, y = r.top + r.height * 70 / 200, o = { bubbles: true, pointerId: 8, isPrimary: true, button: 0, buttons: 1 };
  cat.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y }));
  for (let i = 1; i <= 15; i++) { const ev = { ...o, clientX: x + r.width * .3 * (i % 2), clientY: y }; cat.dispatchEvent(new PointerEvent('pointermove', ev)); document.dispatchEvent(new PointerEvent('pointermove', ev)); await sleep(16); }
  const end = { ...o, clientX: x + r.width * .3, clientY: y };
  document.dispatchEvent(new PointerEvent('pointerup', end)); cat.dispatchEvent(new PointerEvent('pointerup', end)); await sleep(500);
  return (cat.style.left === left && !!document.querySelector('.spark')) || { left: cat.style.left, was: left, hearts: !!document.querySelector('.spark') };`);
await sill('a tap on the head wiggles it', `await sleep(600); const cat = document.querySelector('.sill .mascot-btn'), svg = cat.querySelector('svg'), r = svg.getBoundingClientRect();
  const x = r.left + r.width * 96 / 200, y = r.top + r.height * 60 / 200;
  const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 10, isPrimary: true, button: 0 };
  cat.dispatchEvent(new PointerEvent('pointerdown', o)); cat.dispatchEvent(new PointerEvent('pointerup', o)); document.dispatchEvent(new PointerEvent('pointerup', o));
  cat.dispatchEvent(new MouseEvent('click', o));
  return (svg.querySelector('#mc-head').getAnimations().some(a => !a.animationName) && !svg.classList.contains('swat')) || 'no wiggle';`);
await sill('the yarn taken away: the cat meows and reaches, until it\'s let go', `await sleep(600); const cat = document.querySelector('.sill .mascot-btn'), svg = cat.querySelector('svg'), r = svg.getBoundingClientRect(), k = r.width / 200;
  const x = r.left + 170 * k, y = r.top + 70 * k, o = { bubbles: true, pointerId: 11, isPrimary: true, button: 0 };
  cat.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y }));
  for (let i = 1; i <= 10; i++) { cat.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x + 90 * i / 10, clientY: y - 60 * i / 10 })); await sleep(16); }
  await sleep(300); const during = svg.classList.contains('wanting');
  cat.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x + 90, clientY: y - 60 })); await sleep(100);
  const after = svg.classList.contains('wanting'); await sleep(1200);
  return (during && !after) || { during, after };`);
await sill('a butterfly flies about', `document.querySelector('#app')?._flutterNow?.(); for (let i = 0; i < 25 && !document.querySelector('.page-butterfly'); i++) await sleep(200);
  const b = document.querySelector('.page-butterfly'); if (!b) return 'no butterfly'; const t0 = b.style.transform; await sleep(400);
  if (b.style.transform === t0) return 'still'; b.click(); await sleep(100); return b.classList.contains('startled') || 'not startled';`);
await sill('a mouse runs by', `const s = document.querySelector('.sill'); const done = s._mouse?.(); await sleep(700);
  if (!s.querySelector('.sill-mouse')) return 'no mouse'; const dropped = s.querySelector('#mc-dot').getAnimations().length > 0;
  const ok = await done; return (ok && dropped && !s.querySelector('.sill-mouse') && !s.querySelector('.mascot-svg').classList.contains('dragging')) || 'mouse stuck';`);
await sill('the cat asks a riddle', `document.querySelector('.sill')._riddle?.(); await sleep(250); if (!document.querySelector('.riddle-q')) return 'no riddle';
  document.querySelector('.riddle-show').click(); await sleep(200); const ok = document.querySelector('.riddle-card').classList.contains('answered') && getComputedStyle(document.querySelector('.riddle-a')).visibility === 'visible';
  document.querySelector('.riddle-done').click(); await sleep(300);
  return (ok && !document.querySelector('.riddle')) || 'no answer';`);
await sill('the cat wants something: a wrong one leaves it wanting, the right one makes it happy', `const s = document.querySelector('.sill'); s._want?.(); await sleep(700);
  const b = s.querySelector('.want-bubble'); if (!b || b.hidden) return 'no bubble';
  const { WORD_BY_FA } = await import(location.origin + '/js/content.js'), w = WORD_BY_FA[b.querySelector('.fa').textContent.replace(/[\u064b-\u0652\u0670]/g, '').replace(/\uFEE9/g, 'ه')];
  if (!w) return 'not a word: ' + b.textContent;
  const things = [...s.querySelectorAll('.want-thing')], right = things.find(t => t.innerHTML === w.emoji), wrong = things.find(t => t !== right);
  if (!right || things.length !== 3) return 'things: ' + things.map(t => t.textContent).join(' ');
  tap(...mid(wrong)); await sleep(500); if (!wrong.disabled || b.hidden) return 'wrong one: not greyed, or the bubble went';
  tap(...mid(right)); await sleep(1100);
  const tip = document.querySelector('.word-tip.big'); return (b.hidden && tip?.textContent.replace(/\uFEE9/g, 'ه').includes(w.fa)) || 'right one: ' + (tip?.textContent ?? 'no word');`);
await sill('after a dress-up, which word is it wearing: read right, one more thing goes on', `const s = document.querySelector('.sill'); await sleep(4500);
  const url = performance.getEntriesByType('resource').map(e => e.name).find(n => /\\/js\\/wardrobe\\.js\\?v=/.test(n)); const { ITEM } = await import(url);
  const head = s.querySelector('#mc-head').firstElementChild; head.querySelectorAll('.costume').forEach(c => c.remove()); head.insertAdjacentHTML('beforeend', '<g class="costume">' + ITEM.bread.svg + '</g>');
  if (!s._ask(ITEM.bread, true)) return 'did not ask'; await sleep(900);
  const b = s.querySelector('.want-bubble'), words = [...s.querySelectorAll('.want-word')];
  if (b.hidden || words.length !== 3) return 'bubble ' + !b.hidden + ', ' + words.length + ' words';
  const right = words.find(w => w.textContent.replace(/[\\u064b-\\u0652]/g, '') === 'نان'); if (!right) return 'no نان: ' + words.map(w => w.textContent).join(' ');
  tap(...mid(right)); await sleep(2300);
  const on = s.querySelectorAll('.mascot-btn svg .costume').length; // (on the head, the body or the paw: anywhere on the cat; a sweater is two)
  return (b.hidden && on >= 2) || 'costumes: ' + on;`);
await sill('the eye follows the pointer', `await sleep(2600); const p = document.querySelector('.sill #mc-pupil');
  dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 0 })); await sleep(250);
  return /translate\\(-/.test(p.style.transform) || p.style.transform || ('no move: ' + document.querySelector('.sill .mascot-svg').getAttribute('class') + ' ' + p.getAnimations().map(a => a.animationName || a.playState).join(','));`);
await js(`location.hash = '#/fun/word-tile';`); await sleep(500);
await sill('Word: a tile shows its letter', `document.querySelectorAll('.fun-write .cell')[0].click(); await sleep(100); return !!document.querySelector('.strip-tip') || 'no tip';`);
// The path cat sits by the next lesson: give the player some left.
await js(`const url = performance.getEntriesByType('resource').map(e => e.name).find(n => /\\/js\\/store\\.js\\?v=/.test(n)); const s = await import(url); s.update(p => { p.unitsDone = 9; });`);
await js(`location.hash = '#/fun/path-cat';`); await sleep(1500);
await sill('the path cat stretches', `const c = document.querySelector('.path .path-cat'); return (c && c.getAnimations().length > 0) || 'still';`);

// Every screen in the test-only pseudo-language 'xx' (js/i18n.js), where
// each translated string comes wrapped in invisible markers: any visible
// English left outside them was never passed through tr().  (The content's
// meanings and Pinglish are data, not interface, and are skipped.)
console.log('Tracing');
{
  // A good trace a little off the guide passes (it's scored where it fits
  // best); so does one far off, or smaller, its shape right (fitted, box to
  // box); a scribble doesn't.  A dot a few strokes off still counts; a
  // dot missing, or on the wrong side (ب's above: ن), doesn't.  آب as a grown-up wrote it on
  // a phone (the alef's stem first, then its madda, then ب and its dot)
  // passes: it once failed, as not starting on the right.
  const r = await js(`
    const { mountTrace } = await import(location.origin + '/js/trace.js');
    const mount = async text => { const div = document.createElement('div'); div.style.width = '460px'; document.body.prepend(div); return (await mountTrace(div, text, { guide: true }))._debug; };
    const ok = s => s.coverage >= s.bar.coverage && s.precision >= s.bar.precision && !s.missingLetters && !s.missingDots && s.startOk;
    let T = await mount('آب');
    const r = { inPlace: ok(T.centerline()) };
    T.centerline(); r.near = ok(T.slide(2, -1));
    T.centerline(); r.far = ok(T.slide(5, 0));
    r.zigzag = ok(T.scribble([[.1, .2], [.9, .3], [.15, .5], [.85, .6], [.2, .8], [.8, .85]]));
    T.strokes.splice(0, T.strokes.length, ...[
      [[.615, .313], [.613, .426], [.611, .539], [.611, .645]],
      [[.525, .226], [.585, .168], [.625, .194], [.665, .213], [.72, .168]],
      [[.525, .523], [.515, .594], [.405, .626], [.295, .613], [.235, .548]],
      [[.401, .729], [.421, .761]],
    ].map(st => st.map(([x, y]) => [x * T.W, y * T.H])));
    r.phone = ok(T.score());
    const phone = T.strokes.map(st => st.map(p => [...p]));
    for (const st of T.strokes) for (const p of st) { p[0] = T.W * .35 + (p[0] - T.W / 2) * 0.7; p[1] = T.H * .55 + (p[1] - T.H / 2) * 0.7; }
    r.small = ok(T.score()); // (smaller, and off to the left)
    T.strokes.splice(0, T.strokes.length, ...phone);
    for (const pt of T.strokes[3]) pt[0] -= 3 * T.strokeW;
    r.dotOff = ok(T.score());
    T = await mount('ب');
    r.roughV = ok(T.scribble([[.3, .3], [.35, .7], [.6, .4]]));
    const dot = T.pieces().find(p => p.dot);
    if (!dot) return { ...r, sunk: true };
    const inDot = ([x, y]) => dot.cells.some(k => Math.abs(((k % T.cols) + .5) * T.cell - x) < T.cell && Math.abs((((k / T.cols) | 0) + .5) * T.cell - y) < T.cell);
    T.centerline(); T.strokes.splice(0, T.strokes.length, ...T.strokes.filter(st => !inDot(st[0])));
    r.noDot = ok(T.score());
    T.strokes.push([[T.W * .5, T.H * .2]]); r.dotAbove = ok(T.score());
    return r;`);
  r.inPlace && r.near && r.far && r.small && r.phone && r.dotOff ? ok('a good trace passes: in place, off the guide, smaller, آب stem first, its dot 3 strokes off') : fail(`tracing: ${JSON.stringify(r)}`);
  // (Linux's WebKit, before bugs.webkit.org/show_bug.cgi?id=337452 was fixed,
  // draws ب's bowl too low, onto its dot: there's no dot of its own to leave
  // out, and a rough V fits that shape.  Not so on iPhones, nor in Chrome.)
  if (r.sunk && process.env.BROWSER === 'webkit' && !r.zigzag) console.log('  (a scribble doesn’t pass; ب not checked: this WebKit draws it down onto its dot)');
  else !r.sunk && !r.zigzag && !r.roughV && !r.noDot && !r.dotAbove ? ok('a scribble, a rough V for ب, ب without its dot or with it above doesn’t') : fail(`tracing too lenient: ${JSON.stringify(r)}`);
}

// Reading aloud (js/listen.js), with a recording of بابا for the
// microphone: asked on New player, not on a child's front page, turned
// on in Settings (the model downloaded),
// بابا heard right, and a word it isn't (نان) after three tries moves on
// without a verdict.  (Not in WebKit: no stand-in microphone there.)
console.log('Reading aloud');
if (process.env.BROWSER === 'webkit') console.log('  (skipped in WebKit: no stand-in microphone)');
else {
  await js(`location.hash = '#/new';`); await sleep(700);
  (await js(`return !!document.querySelector('form input[name=listen]');`)) ? ok('asked on New player') : fail('reading aloud: not asked on New player');
  await js(`location.hash = '#/';`); await sleep(900);
  if (await js(`return !!document.querySelector('.listen-card');`)) fail('reading aloud: offered on a child’s front page');
  await js(`location.hash = '#/settings';`); await sleep(900);
  if (!await js(`return !!document.querySelector('#listen');`)) fail('reading aloud: not in Settings');
  else {
    ok('in Settings, not on a child’s front page');
    await js(`document.querySelector('#listen').click();`);
    let st = '';
    for (let i = 0; i < 240 && !/✓|n’t|offline/.test(st); i++) { await sleep(250); st = await js(`return document.querySelector('.listen-status')?.textContent || '';`); }
    /✓/.test(st) ? ok('turned on: microphone allowed, the model downloaded') : fail(`reading aloud: turning on: ${st || 'no answer'}`);
    const sayIt = (word, tries) => js(`
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const { runLesson } = await import('./js/learn.js'), store = await import('./js/store.js');
      const main = document.querySelector('main'); main.className = 'card lesson-card';
      runLesson(main, store.current(), [{ type: 'say', word: ${JSON.stringify(word)} }], { title: '', onDone: () => {}, onQuit: () => {} });
      const fb = main.querySelector('.feedback'), notes = [];
      for (let i = 0; i < ${tries} && fb.hidden; i++) {
        for (let t = 0; t < 100 && main.querySelector('.say-btn').disabled; t++) await sleep(100); // (Getting ready…)
        main.querySelector('.say-btn').click();
        await sleep(300);
        for (let t = 0; t < 120 && main.querySelector('.say-btn.on'); t++) await sleep(100);
        await sleep(300);
        notes.push(main.querySelector('.say-note')?.textContent);
      }
      return { fb: fb.hidden ? null : fb.className, notes };`);
    const a = await sayIt('بابا', 2);
    /good/.test(a.fb) ? ok('بابا read aloud: heard right') : fail(`reading aloud: بابا: ${JSON.stringify(a)}`);
    const b = await sayIt('نان', 3);
    /pass/.test(b.fb) && b.notes.slice(0, 2).every(n => /بابا/.test(n)) ? ok('بابا for نان: “the cat heard بابا”, then on without a verdict') : fail(`reading aloud: بابا for نان: ${JSON.stringify(b)}`);
    // Harder: read at the first moment, softly, and twice (at its own pace
    // of sound, not through the microphone).
    const wav = (await readFile(new URL('../test/speech-baabaa.wav', import.meta.url))).toString('base64');
    const c = await js(`
      const L = await import('./js/listen.js'), R = 16000, B = 683;
      const whole = (await new OfflineAudioContext(1, R, R).decodeAudioData(Uint8Array.from(atob('${wav}'), c => c.charCodeAt(0)).buffer)).getChannelData(0);
      const word = whole.slice(1.25 * R, 2.1 * R), gap = new Float32Array(0.4 * R), end = new Float32Array(8 * R);
      const hear = async (gain, ...parts) => {
        const e = L.ear(B / R), chunks = [], x = new Float32Array(parts.flatMap(p => [...p])).map(v => v * gain);
        for (let i = 0; i + B <= x.length; i += B) {
          const b = x.slice(i, i + B); chunks.push(b);
          if (e.hear(Math.sqrt(b.reduce((s, v) => s + v * v, 0) / B))) break;
        }
        const pcm = await L.prepare(chunks, R, e);
        return [pcm && await L.recognize(await L.load(), pcm), chunks.length * B / R];
      };
      return [await hear(1, word, end), await hear(0.15, word, end), await hear(1, word, gap, word, end)];`);
    c.every(([w, t]) => w === 'بابا' && t < 4) ? ok('بابا read at once, softly, or twice: heard right') : fail(`reading aloud: at once, softly, twice: ${JSON.stringify(c)}`);
    (await js(`const l = await import('./js/learn.js'), s = await import('./js/store.js'); return l.buildLesson(s.current(), 5).some(e => e.type === 'say') && l.buildPractice(s.current()).some(e => e.type === 'say');`))
      ? ok('lessons and practice ask for one') : fail('reading aloud: on, but a lesson or practice has none');
  }
  checkErrors('reading aloud');
}

// The Boring style (Settings → Learning → Style): no cat on the player's
// pages, no wardrobe, a plain ✓ in the answer panel; Playful again after.
console.log('Boring style');
{
  const r = await js(`const s = await import('./js/store.js');
    s.update(q => { q.settings.style = 'boring'; });
    location.hash = '#/progress'; await new Promise(r => setTimeout(r, 400));
    location.hash = '#/'; await new Promise(r => setTimeout(r, 900));
    const home = { boring: document.body.classList.contains('boring'), cat: !!document.querySelector('.start-cat, .path-cat'), wardrobe: !!document.querySelector('.toolbox a[href="#/wardrobe"]') };
    location.hash = '#/practice'; await new Promise(r => setTimeout(r, 900));
    document.querySelector('main')._answer?.(true); await new Promise(r => setTimeout(r, 400));
    const fb = { mark: document.querySelector('.feedback:not([hidden]) .fb-mark')?.textContent, cat: !!document.querySelector('.feedback .fb-cat') };
    s.update(q => { delete q.settings.style; });
    document.querySelector('.lesson-card')._inProgress = null; // (leaving without “Leave the lesson?”)
    location.hash = '#/'; await new Promise(r => setTimeout(r, 900));
    const back = { hash: location.hash, boring: document.body.classList.contains('boring'), cat: !!document.querySelector('.start-cat, .path-cat'), dialog: !!document.querySelector('dialog[open], .modal') };
    return { home, fb, back };`);
  r.home.boring && !r.home.cat && !r.home.wardrobe ? ok('home: no cat, no wardrobe') : fail(`boring home: ${JSON.stringify(r.home)}`);
  r.fb.mark === '✓' && !r.fb.cat ? ok('a right answer: a plain ✓, no cat') : fail(`boring answer: ${JSON.stringify(r.fb)}`);
  !r.back.boring && r.back.cat ? ok('Playful again: the cat is back') : fail(`boring: Playful again didn’t bring the cat back: ${JSON.stringify(r.back)}`);
  checkErrors('boring style');
}

// Spell the word: a wrong tile stays out (where it went wrong, then and
// there); the word is finished right, but that's a mistake: "Almost!".
// And a tap on its picture says it: not before, and that very word.
console.log('Spelling');
{
  const r = await js(`location.hash = '#/practice/build'; await new Promise(r => setTimeout(r, 900));
    const sl = ms => new Promise(r => setTimeout(r, ms)), tiles = [...document.querySelectorAll('.tile')], n = document.querySelectorAll('.slot').length;
    const { AUDIO } = await import('./js/data/audio.js'), word = document.querySelector('.lesson-card')._current?.word;
    const played = [], play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { played.push(this.src); return Promise.resolve(); };
    const hear = document.querySelector('.prompt.hear');
    await sl(100);
    const early = played.length;
    hear?.click();
    const heard = { word, button: !!hear, early, right: played.length === 1 && !!AUDIO[word] && played[0].endsWith(AUDIO[word]), filled: document.querySelectorAll('.slot.filled').length };
    HTMLMediaElement.prototype.play = play;
    let refused = 0;
    for (let k = 0; k < n; k++) for (const t of tiles) {
      if (t.disabled) continue;
      const before = document.querySelectorAll('.slot.filled').length;
      t.click(); await sl(40);
      if (document.querySelectorAll('.slot.filled').length > before) break;
      refused++;
    }
    await sl(200);
    const fb = document.querySelector('.feedback:not([hidden])');
    const out = { heard, refused, title: fb?.querySelector('strong')?.textContent, right: document.querySelector('.build-out').classList.contains('right') };
    document.querySelector('.lesson-card')._inProgress = null;
    location.hash = '#/'; await sl(500);
    return out;`);
  r.right && (r.refused ? r.title === 'Almost!' : r.title !== 'Almost!') ? ok(`a wrong tile stays out; the word finished right${r.refused ? ', “Almost!”' : ''}`) : fail(`spelling: ${JSON.stringify(r)}`);
  r.heard.button && !r.heard.early && r.heard.right && !r.heard.filled ? ok('a tap on the picture says the word to spell (only then)') : fail(`hearing the word to spell: ${JSON.stringify(r.heard)}`);
  checkErrors('spelling');
}

// Hive: a word of the day's, tapped in, is found; one not of Eneri's
// isn't (and isn't a mistake); a picture's tap gives its first letter.
console.log('Hive');
{
  const r = await js(`location.hash = '#/hive'; await new Promise(r => setTimeout(r, 700));
    const sl = ms => new Promise(r => setTimeout(r, ms));
    const s = (await import(location.origin + '/js/store.js')), c = await import(location.origin + '/js/content.js');
    const st = JSON.parse(localStorage.getItem('eneri-v1')), h = st.profiles[st.current].daily[s.today()].hive;
    const tap = async ls => { for (const l of ls) { document.querySelector('.hex[data-l="' + l + '"]').click(); await sl(20); } document.querySelector('.enter').click(); await sl(150); };
    await tap(c.WORD_BY_FA[h.words[0]].letters);
    const found = document.querySelectorAll('.hive-word').length;
    await tap([h.center, h.center, h.center]);
    await sl(600);
    const after = document.querySelectorAll('.hive-word').length;
    document.querySelector('.btn.pics').click(); await sl(100);
    document.querySelector('.hive-clue').click(); await sl(100);
    const peek = document.querySelector('.hive-clue .hc-shape .l')?.textContent;
    location.hash = '#/'; await sl(500);
    return { found, after, peek, card: document.querySelector('a[href="#/hive"] .game-status')?.textContent };`);
  r.found === 1 && r.after === 1 && r.peek && /1/.test(r.card) ? ok('a word found, a made-up one not; a picture gives a letter; the card counts it') : fail(`Hive: ${JSON.stringify(r)}`);
  checkErrors('Hive');
}

// Device settings (from the circle on "Who's playing?"): its settings work there too.
// (It once stopped at the player's form, not on that page: nothing on it
// did anything.)
console.log('Device settings');
{
  // The circle at the top of "Who's playing?": the last player, faded; a
  // tap, a menu: in as them, and Device settings.
  const m = await js(`location.hash = '#/profiles'; await new Promise(r => setTimeout(r, 700));
    const b = document.querySelector('.top .front-menu-btn'); if (!b) return 'no circle';
    b.click(); await new Promise(r => setTimeout(r, 200));
    const items = [...document.querySelectorAll('.player-menu .pm-item')].map(i => i.className.includes('pm-play') ? 'play' : i.getAttribute('href'));
    document.querySelector('.player-menu')?.remove();
    return items.join(' ');`);
  m === 'play #/device' ? ok('the circle on “Who’s playing?”: in as the last player, and Device settings') : fail(`Device settings: the circle's menu: ${m}`);
  const r = await js(`location.hash = '#/device'; await new Promise(r => setTimeout(r, 700));
    const dark = document.querySelector('input[name=theme][value=dark]'), light = document.querySelector('input[name=theme][value=light]');
    dark.click(); dark.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 200));
    const on = document.documentElement.classList.contains('dark');
    light.click(); light.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 200));
    return { on, off: !document.documentElement.classList.contains('dark') };`);
  r.on && r.off ? ok('the theme switches from there') : fail(`Device settings: the theme didn’t switch: ${JSON.stringify(r)}`);
  checkErrors('Device settings');
}

// Updating itself: a newer build found is loaded on a calm page, not in a
// lesson, nor under a badge or just after a tap; "Updated", the first
// time a build is seen.
console.log('Updating itself');
{
  const load = async before => { await js(before); await send('Page.reload'); await sleep(900); };
  const said = () => js(`const t = document.getElementById('toast'); return !!t?.classList.contains('show') && t.textContent === 'Updated';`);
  const newer = `window.__old = true; const real = window.fetch; window.fetch = (u, o) => u === 'index.html' ? Promise.resolve(new Response('<meta name="eneri-built" content="2099-01-01 00:00Z">')) : real(u, o);`;
  const old = () => js('return !!window.__old;');
  const got = {};
  await load(`location.hash = '#/';`); got.same = !await said();
  await load(`localStorage.setItem('eneri-built', '2026-01-01 00:00Z');`); got.said = await said();
  await load(`localStorage.removeItem('eneri-built');`); got.before = await said(); // (a player, from before this was here)
  await load(''); await js(newer + `scrollTo(0, 300);`); await sleep(3500);
  got.loaded = !await old(); got.place = await js('return Math.abs(scrollY - 300) < 5;');
  // In a lesson: not till home again, and a few seconds after the last tap.
  await load(`location.hash = '#/lesson/1';`); await js(newer); await sleep(4500); got.lesson = await old();
  await js(`dispatchEvent(new PointerEvent('pointerdown')); history.replaceState(null, '', '#/');`); await sleep(1500); got.tapped = await old();
  await sleep(3500); got.after = !await old();
  await load(''); await js(newer + `document.body.insertAdjacentHTML('beforeend', '<div class="badge-pop"></div>');`); await sleep(4500); got.badge = await old();
  await load('');
  Object.values(got).every(Boolean) ? ok('a newer build is loaded at a quiet moment, and it says so') : fail(`updating itself: ${JSON.stringify(got)}`);
  checkErrors('Updating itself');
}

console.log('Untranslated text (pseudo-language):');
await js(`localStorage.setItem('eneri-lang', 'xx');`);
await send('Page.reload'); await sleep(1500);
const sweep = async (where, before = '') => {
  const left = await js(`const sleep = ms => new Promise(r => setTimeout(r, ms)); ${before}
    const [A, B] = ['⁣', '⁤'];
    const c = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => /\\/js\\/content\\.js\\?v=/.test(n)));
    const cats = (await import(performance.getEntriesByType('resource').map(e => e.name).find(n => /\\/js\\/data\\/categories\\.js\\?v=/.test(n)))).CATEGORIES;
    const L = (await import(performance.getEntriesByType('resource').map(e => e.name).find(n => /\\/js\\/data\\/letters\\.js\\?v=/.test(n)))).LETTERS;
    const data = [...Object.values(L).flatMap(l => [l.pg, l.sound]), ...c.WORD_LIST.flatMap(w => [w.en, w.pg]), ...c.SENTENCE_LIST.map(s => s.en), ...c.STORY_LIST.flatMap(s => [s.en, ...s.lines.map(l => l.en)]), ...cats.map(k => k.en),
      'Eneri', 'Pinglish', 'Pishi', 'Fishu', 'Google Drive', 'Google', 'GitHub', 'Gmail', 'Test', 'XX', 'EN', 'DE', 'NL', 'FR', 'English', 'Deutsch', 'Nederlands', 'Français', 'Xx', 'Vazirmatn', 'Noto Naskh']
      .filter(Boolean).sort((a, b) => b.length - a.length);
    const strip = s => { s = s.replace(new RegExp(A + '[^' + B + ']*' + B, 'g'), ' '); for (const d of data) s = s.split(d).join(' '); return s; };
    const found = new Set();
    const look = (s, what) => { const r = strip(s); if (/[A-Za-z]{2,}/.test(r)) found.add(what + JSON.stringify(r.replace(/\\s+/g, ' ').trim().slice(0, 70))); };
    // A translated string may span several text nodes (inline tags), so
    // follow the markers through the page's text in order.
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let depth = 0;
    while (w.nextNode()) {
      const n = w.currentNode, el = n.parentElement;
      let out = '';
      for (const ch of n.data) { if (ch === A) depth++; else if (ch === B) depth = Math.max(0, depth - 1); else if (!depth) out += ch; }
      if (!el || el.closest('script, style, svg, [hidden], [translate=no], .riddle, noscript') || !el.getClientRects().length) continue;
      look(out, '');
    }
    for (const el of document.querySelectorAll('[title], [placeholder], img[alt]'))
      for (const a of ['title', 'placeholder', 'alt']) if (el.getAttribute(a)) look(el.getAttribute(a), a + ': ');
    return [...found];`);
  if (left.length) fail(`${where}: English not through tr(): ${left.slice(0, 12).join(' · ')}${left.length > 12 ? ` (+${left.length - 12})` : ''}`);
  else ok(`${where}: all through tr()`);
};
for (const h of ['#/', '#/settings', '#/progress', '#/wardrobe', '#/letters', '#/read', '#/cards', '#/dots', '#/word', '#/groups', '#/hive', '#/new', '#/device']) // (not /fun: English only)
  await sweep(h, `location.hash = '${h}'; await sleep(900);`);
await sweep('a lesson', `location.hash = '#/practice'; await sleep(700); document.querySelector('main.lesson-card .stage .start')?.click(); await sleep(700);`);
await sweep('the front page', `location.hash = '#/profiles'; await sleep(900);`);
await js(`localStorage.removeItem('eneri-lang');`);

console.log(failures.length ? `\n${failures.length} problem(s)` : '\nAll good');
quit(failures.length ? 1 : 0);
