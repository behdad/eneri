// The font sweep: every lesson (its intro, each exercise, the answer panel
// once per exercise type, the done screen) and the main pages, on a laptop
// and a phone, with each letter style (Naskh, the default, and Vazirmatn,
// "Modern" in Settings).  It reports Persian text whose ink leaves its box
// (CLIPPED where the box cuts it off, spills where it shows past the edge),
// boxes that cut off their Persian content, and the page scrolling
// sideways; and lists, without failing, ink within a pixel of a box's top
// or bottom (touches).  Slow (a few minutes a style): run it before and
// after changing fonts, letter sizes or the lesson layouts, not every time.
//
//   npm run fontsweep                 both styles
//   npm run fontsweep -- vazir DIR    one style, with a screenshot of each
//                                     exercise type, answer panel and page in DIR
//
// (Measured with the reduced-motion media query, so nothing is caught mid-
// animation.  The ink is the text's canvas metrics placed on its line box.)

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, normalize } from 'node:path';
import { throwaway, using } from './throwaway.mjs';

const STYLES = process.argv[2] && process.argv[2] !== 'both' ? [process.argv[2]] : ['naskh', 'vazir'], OUT = process.argv[3];
if (OUT) await mkdir(OUT, { recursive: true });
const ROOT = new URL('..', import.meta.url).pathname;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = createServer(async (req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join(ROOT, path)); res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const port = 9800 + Math.floor(Math.random() * 400);
const profile = throwaway('eneri-fs-');
using(profile, spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore', detached: true, env: { ...process.env, TMPDIR: profile } }));
const quit = code => { server.close(); process.exit(code); };
let targets;
for (let i = 0; i < 100 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { await sleep(100); } }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => { ws.onopen = r; });
let seq = 0; const pending = {}; const errors = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; return; }
  if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const send = (method, params = {}) => new Promise(r => { const id = ++seq; pending[id] = r; ws.send(JSON.stringify({ id, method, params })); });
const js = async expr => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
const shot = async file => { if (!OUT) return; const r = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(OUT, file), Buffer.from(r.result.data, 'base64')); };

await send('Page.enable'); await send('Runtime.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__eneriTest = true;' });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

// The checks, run in the page.
const CHECK = `
  await document.fonts.ready;
  const out = [], cvs = document.createElement('canvas').getContext('2d');
  const FA = /[\\u0600-\\u06FF]/;
  const vis = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05; };
  const alpha = c => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return 0; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const isBox = el => { const s = getComputedStyle(el); if (s.display.startsWith('inline') && s.display !== 'inline-block' && s.display !== 'inline-flex' && s.display !== 'inline-grid') return false;
    return s.overflow !== 'visible' || (parseFloat(s.borderTopWidth) > 0 && alpha(s.borderTopColor) > 0.1) || (parseFloat(s.borderBottomWidth) > 0 && alpha(s.borderBottomColor) > 0.1) || alpha(s.backgroundColor) > 0.1 || s.borderRadius !== '0px' && alpha(s.backgroundColor) > 0; };
  const name = el => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const scope = document.querySelector('#app') || document.body;
  const w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, el = n.parentElement, t = n.data.trim();
    if (!t || !FA.test(t) || !el || el.closest('svg, script, style, [hidden], .riddle, header.top, .toast') || !vis(el)) continue;
    const s = getComputedStyle(el);
    cvs.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
    const m = cvs.measureText(t);
    const r = document.createRange(); r.selectNodeContents(n);
    const rects = [...r.getClientRects()].filter(x => x.width > 0);
    if (!rects.length) continue;
    let box = el; while (box && box !== scope && !isBox(box)) box = box.parentElement;
    if (!box || box === scope) continue;
    const b = box.getBoundingClientRect(), bs = getComputedStyle(box);
    if (b.width < 2 || b.height < 2) continue;
    const inner = { top: b.top + parseFloat(bs.borderTopWidth), bottom: b.bottom - parseFloat(bs.borderBottomWidth), left: b.left + parseFloat(bs.borderLeftWidth), right: b.right - parseFloat(bs.borderRightWidth) };
    for (const q of rects) {
      const base = q.top + m.fontBoundingBoxAscent;
      const ink = { top: base - m.actualBoundingBoxAscent, bottom: base + m.actualBoundingBoxDescent, left: q.left, right: q.right };
      const over = Math.max(inner.top - ink.top, ink.bottom - inner.bottom, inner.left - ink.left, ink.right - inner.right);
      const side = over === inner.top - ink.top ? 'top' : over === ink.bottom - inner.bottom ? 'bottom' : over === inner.left - ink.left ? 'left' : 'right';
      const clipping = bs.overflow !== 'visible';
      if (over > 0.5) out.push({ kind: clipping ? 'CLIPPED' : 'spills', side, px: Math.round(over), text: t.slice(0, 24), box: name(box) });
      else if (over > -1.5 && (side === 'top' || side === 'bottom')) out.push({ kind: 'touches', side, px: Math.round(over), text: t.slice(0, 24), box: name(box) });
      break;
    }
  }
  for (const el of scope.querySelectorAll('*')) {
    if (el.closest('svg, [hidden], header.top') || !vis(el)) continue;
    const s = getComputedStyle(el);
    if (!/hidden|clip/.test(s.overflow + s.overflowX + s.overflowY)) continue;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
      const txt = (el.textContent || '').trim();
      if (txt && FA.test(txt)) out.push({ kind: 'CLIPS-CONTENT', side: el.scrollWidth > el.clientWidth + 1 ? 'x' : 'y', px: Math.max(el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight), text: txt.slice(0, 24), box: name(el) });
    }
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push({ kind: 'PAGE-SCROLLS-SIDEWAYS', side: 'x', px: document.documentElement.scrollWidth - innerWidth, text: '', box: 'html' });
  return out;`;

let failed = 0;
for (const STYLE of STYLES) {
const issues = new Map(); let screens = 0;
const record = (vp, where, list) => { screens++; for (const i of list || []) { const k = [vp, i.kind, i.side, i.box, i.text].join('|'); if (!issues.has(k)) issues.set(k, { vp, where, ...i, n: 0 }); issues.get(k).n++; } };

for (const [vp, W, H, mobile] of [['laptop', 1280, 800, false], ['phone', 390, 844, true]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: BASE }); await sleep(1500);
  await js(`localStorage.clear(); const s = await import(location.origin + '/js/store.js?t=' + Date.now()); const p = s.createProfile({ name: 'Test', avatar: '🦒', speaks: 'en' }); s.select(p.id); s.update(q => { q.unitsDone = 32; q.settings.letterStyle = ${JSON.stringify(STYLE === 'vazir' ? 'vazir' : 'naskh')}; });`);
  await send('Page.reload'); await sleep(2000);
  const seenTypes = new Set(), wrongDone = new Set();
  for (let u = 0; u < 32; u++) {
    await js(`location.hash = '#/lesson/${u + 1}';`); await sleep(500);
    record(vp, `lesson ${u + 1} intro`, await js(CHECK));
    if (u === 0 || u === 13 || u === 31) await shot(`${STYLE}-${vp}-intro-${u + 1}.png`);
    for (let step = 0; step < 200; step++) {
      const s = await js(`const root = document.querySelector('main.lesson-card'); if (!root) return { gone: true };
        if (root.querySelector('.done-screen')) return { done: true };
        const fb = root.querySelector('.feedback'); if (fb && !fb.hidden) return { fb: true, type: root._current?.type };
        const st = root.querySelector('.stage .start'); if (st) { st.click(); return { started: true }; }
        return { type: root._current?.type ?? null };`);
      if (s.gone || s.done) { if (s.done) record(vp, `lesson ${u + 1} done`, await js(CHECK)); break; }
      if (s.started) { await sleep(250); continue; }
      if (s.fb) {
        await sleep(450);
        record(vp, `lesson ${u + 1} ${s.type} (answer panel)`, await js(CHECK));
        if (!seenTypes.has('fb-' + s.type)) { seenTypes.add('fb-' + s.type); await shot(`${STYLE}-${vp}-fb-${s.type}.png`); }
        await js(`document.querySelector('main.lesson-card .feedback .continue').click();`); await sleep(250); continue;
      }
      if (!s.type) break;
      await sleep(250);
      record(vp, `lesson ${u + 1} ${s.type}`, await js(CHECK));
      if (!seenTypes.has(s.type)) { seenTypes.add(s.type); await shot(`${STYLE}-${vp}-ex-${s.type}.png`); }
      const wrong = !wrongDone.has(s.type); wrongDone.add(s.type);
      await js(`document.querySelector('main.lesson-card')._answer(${!wrong});`); await sleep(150);
    }
  }
  for (const h of ['#/', '#/letters', '#/letters/' + encodeURIComponent('ک'), '#/letters/' + encodeURIComponent('ی'), '#/letters/' + encodeURIComponent('ئ'), '#/read', '#/cards', '#/dots', '#/word', '#/groups', '#/progress', '#/settings']) {
    await js(`location.hash = ${JSON.stringify(h)};`); await sleep(1100);
    record(vp, h, await js(CHECK));
    await shot(`${STYLE}-${vp}-page-${h.replace(/[^a-z]/gi, '') || 'home'}${h.includes('letters/') ? '-' + decodeURIComponent(h.split('/').pop()).codePointAt(0) : ''}.png`);
  }
  // A story, opened.
  await js(`location.hash = '#/read'; await new Promise(r => setTimeout(r, 900)); document.querySelector('.story-card, .story, [data-story]')?.click(); await new Promise(r => setTimeout(r, 900));`);
  record(vp, 'a story', await js(CHECK)); await shot(`${STYLE}-${vp}-page-story.png`);
}
const list = [...issues.values()].sort((a, b) => a.kind.localeCompare(b.kind) || b.n - a.n);
const bad = list.filter(i => i.kind !== 'touches');
failed += bad.length;
console.log(`${STYLE}: ${screens} screens checked; ${bad.length} problem(s), ${list.length - bad.length} near-touch(es); page errors: ${errors.length}`);
for (const i of list) console.log(`  ${i.kind === 'touches' ? '·' : '✗'} ${i.kind.padEnd(22)} ${i.vp.padEnd(6)} ${i.side.padEnd(6)} ${String(i.px).padStart(4)}px ×${String(i.n).padStart(3)}  ${i.box.padEnd(34)} «${i.text}»  first: ${i.where}`);
for (const e of errors.splice(0)) { failed++; console.log('  ✗ page error: ' + e.slice(0, 200)); }
}
console.log(failed ? `\n${failed} problem(s)` : '\nAll good');
quit(failed ? 1 : 0);
