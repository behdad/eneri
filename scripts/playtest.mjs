// Plays the app in headless Chrome, the way a child would move through it:
// every lesson in order (each answered right, with a wrong answer now and
// then), practice and numbers, then home.  Fails on any page error, failed
// load or stuck screen, and checks the effects along the way (5 in a row,
// the lesson-complete stats, the unlocked lesson, the letter card).
//
//   npm run playtest        (CHROME=/path/to/chrome to use another browser)
//
// Exercises are answered through a hook the lesson runner only sets up
// when window.__eneriTest is true (see runLesson in js/learn.js); the
// buttons (Start, Continue, Home) are pressed for real.

import { createServer } from 'node:http';
import { readFile, mkdtemp } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = new URL('..', import.meta.url).pathname;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

const sleep = ms => new Promise(r => setTimeout(r, ms));
const failures = [];
const fail = msg => { failures.push(msg); console.log('  ✗ ' + msg); };
const ok = msg => console.log('  ✓ ' + msg);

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

// Chrome, driven over the DevTools protocol.
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${await mkdtemp(join(tmpdir(), 'eneri-'))}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const quit = code => { chrome.kill(); server.close(); process.exit(code); };
setTimeout(() => { fail('timed out'); quit(1); }, 240000).unref();
let targets;
for (let i = 0; i < 100 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { await sleep(100); } }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => { ws.onopen = r; });
let seq = 0;
const pending = {};
const pageErrors = [];
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; return; }
  if (d.method === 'Runtime.exceptionThrown') pageErrors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') pageErrors.push('console.error: ' + d.params.args.map(a => a.value ?? a.description).join(' '));
  // (vibrate is blocked because the answers aren't real taps.)
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !/fonts\.g/.test(d.params.entry.url || '') && !/navigator\.vibrate/.test(d.params.entry.text)) pageErrors.push(`${d.params.entry.text} ${d.params.entry.url || ''}`);
};
const send = (method, params = {}) => new Promise(r => { const id = ++seq; pending[id] = r; ws.send(JSON.stringify({ id, method, params })); });
const js = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const checkErrors = where => { while (pageErrors.length) fail(`${where}: ${pageErrors.shift()}`); };

await send('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__eneriTest = true;' });
await send('Page.navigate', { url: BASE });
await sleep(1500);

// A fresh player.
await js(`const s = await import(location.origin + '/js/store.js?t=' + Date.now()); const p = s.createProfile({ name: 'Test', avatar: '🦒', speaks: 'en' }); s.select(p.id);`);
await send('Page.reload'); await sleep(1500);
const units = await js(`return (await import(location.origin + '/js/data/letters.js')).UNITS.length;`);
checkErrors('start');

// Plays the lesson on screen to its end.  wrongAt: which answers to get
// wrong (by count of answers so far).  Returns what it saw.
async function play(hash, { wrongAt = [] } = {}) {
  await js(`location.hash = ${JSON.stringify(hash)};`);
  await sleep(150);
  const seen = { answers: 0, hot: false, cheer: false, types: new Set() };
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
      return { type: root._current?.type ?? null };
    `);
    if (s.where !== undefined) return { ...seen, lost: s.where };
    if (s.done) return { ...seen, ...s };
    if (s.continued) { if (s.hot) seen.hot = true; if (s.cheer) seen.cheer = true; }
    else if (!s.started) {
      if (!s.type) return { ...seen, stuck: true };
      seen.types.add(s.type);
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
  const r = await play(`#/lesson/${i}`, { wrongAt: i % 4 === 1 ? [2] : [] });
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
  if (i === 0) {
    // Home: the next lesson should pop open once it's on screen.
    await js(`location.hash = '#/';`); await sleep(300);
    const u = await js(`const n = document.querySelector('.path .node[data-unlock="unlocking"]'); if (!n) return 'none'; n.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 400)); return n.classList.contains('unlocking') ? 'played' : 'not played';`);
    u === 'played' ? ok('next lesson pops open on the path') : fail(`unlock on the path: ${u}`);
    // Lesson 2's strip: tap a letter for its card.
    await js(`location.hash = '#/lesson/1';`); await sleep(300);
    const tip = await js(`document.querySelector('.strip [data-l]')?.click(); await new Promise(r => setTimeout(r, 100)); return !!document.querySelector('.strip-tip');`);
    tip ? ok('letter card from the strip') : fail('no letter card from the strip');
    await js(`location.hash = '#/';`); await sleep(200);
    checkErrors('home');
  }
}
const done = await js(`return (await import(location.origin + '/js/store.js?t=' + Date.now())).current().unitsDone;`);
done === units ? ok(`all ${units} lessons played through (exercise types: ${[...allTypes].sort().join(', ')})`) : fail(`only ${done} of ${units} lessons completed`);

console.log('Practice and numbers');
for (const [name, hash] of [['practice', '#/practice'], ['numbers', '#/numbers']]) {
  const r = await play(hash, { wrongAt: [1] });
  r.done ? ok(`${name} played through (${r.answers} answers)`) : fail(`${name}: ${r.stuck ? 'stuck' : `left (${r.lost})`}`);
  checkErrors(name);
}

console.log('Pages');
for (const hash of ['#/', '#/letters', '#/words', '#/cards', '#/read', '#/progress', '#/settings', '#/dots', '#/word', '#/groups', '#/profiles', '#/fun']) {
  await js(`location.hash = ${JSON.stringify(hash)};`);
  await sleep(250);
  const has = await js(`return document.getElementById('app').innerText.trim().length > 20;`);
  has ? ok(hash) : fail(`${hash} is empty`);
  checkErrors(hash);
}

console.log(failures.length ? `\n${failures.length} problem(s)` : '\nAll good');
quit(failures.length ? 1 : 0);
