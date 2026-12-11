// Cache-busting: rewrite every relative include and import to carry
// ?v=<hash of the target>.  Hashes cascade: a module's hash covers the
// (rewritten) hashes of what it imports, so changing persian.js also
// changes the URL of every module that imports it.
//
// Run before committing a deploy:  npm run bust

import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const memo = new Map();

const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 10);

// import x from './a.js'  /  import('./a.js')  /  export … from './a.js'
const JS_SPEC = /((?:\bfrom\s*|\bimport\s*\(?\s*)['"])(\.{1,2}\/[^'"?]+?\.js)(?:\?v=[0-9a-f]+)?(['"])/g;

function versionOf(file) {
  if (memo.has(file)) return memo.get(file);
  memo.set(file, null); // cycle guard
  let text = readFileSync(file, 'utf8');
  const out = text.replace(JS_SPEC, (m, pre, spec, post) => {
    const target = resolve(dirname(file), spec);
    const v = versionOf(target);
    return `${pre}${spec}?v=${v}${post}`;
  });
  // Page-relative asset paths inside JS strings (e.g. src="icons/cat.svg").
  const out2 = out.replace(/(["'])((?:icons|css|pics)\/[^"'?]+\.(?:svg|png|css))(?:\?v=[0-9a-f]+)?\1/g,
    (m, q, path) => `${q}${path}?v=${hash(readFileSync(join(ROOT, path)))}${q}`);
  if (out2 !== text) writeFileSync(file, out2);
  const v = hash(out2);
  memo.set(file, v);
  return v;
}

// The service worker is registered from app.js but resolved against the page.
const SW = join(ROOT, 'sw.js');
const swVersion = versionOf(SW);
const appJs = join(ROOT, 'js/app.js');
let app = readFileSync(appJs, 'utf8');
const app2 = app.replace(/register\('sw\.js(?:\?v=[0-9a-f]+)?'\)/, `register('sw.js?v=${swVersion}')`);
if (app2 !== app) writeFileSync(appJs, app2);
memo.delete(appJs);

// The manifest's icons: versioned too, so an installed app (and the HTTP
// caches in between, which keep icons for 30 days) picks up a new icon.
// Before index.html, whose manifest link hashes the result.
const manFile = join(ROOT, 'manifest.webmanifest');
const man = readFileSync(manFile, 'utf8');
const man2 = man.replace(/("src":\s*")(icons\/[^"?]+\.(?:svg|png))(?:\?v=[0-9a-f]+)?(")/g,
  (m, pre, path, post) => `${pre}${path}?v=${hash(readFileSync(join(ROOT, path)))}${post}`);
if (man2 !== man) writeFileSync(manFile, man2);

// index.html: src= and href= for local files.
const indexFile = join(ROOT, 'index.html');
const html = readFileSync(indexFile, 'utf8');
const html2 = html.replace(/((?:src|href)=")((?!https?:|#|\/\/)[^"?]+\.(?:js|css|webmanifest|svg|png))(?:\?v=[0-9a-f]+)?(")/g,
  (m, pre, path, post) => {
    const file = join(ROOT, path);
    const v = path.endsWith('.js') ? versionOf(file) : hash(readFileSync(file));
    return `${pre}${path}?v=${v}${post}`;
  });
// Social cards: absolute og/twitter image URLs.
const html3 = html2.replace(/(content="https:\/\/[^"]*\/)(og-card\.png)(?:\?v=[0-9a-f]+)?(")/g,
  (m, pre, path, post) => `${pre}${path}?v=${hash(readFileSync(join(ROOT, path)))}${post}`);
if (html3 !== html) writeFileSync(indexFile, html3);

// The static pages (about, privacy, terms): their stylesheet and icons.
for (const name of ['about.html', 'privacy.html', 'terms.html']) {
  const f = join(ROOT, name), t = readFileSync(f, 'utf8');
  const t2 = t.replace(/((?:src|href)=")((?!https?:|#|\/\/)[^"?#]+\.(?:css|webmanifest|svg|png))(?:\?v=[0-9a-f]+)?(")/g,
    (m, pre, path, post) => `${pre}${path}?v=${hash(readFileSync(join(ROOT, path)))}${post}`);
  if (t2 !== t) writeFileSync(f, t2);
}

console.log(`busted: ${[...memo.keys()].map(f => relative(ROOT, f)).join(' ')}`);
