// Every language's dictionary against the code and the content
// (see js/i18n.js):
//  - every tr()/trn() string in the code has a translation, and every
//    translation is still used;
//  - a translation keeps its {placeholders} and <tags>;
//  - a plural has a form for each of the language's plural categories;
//  - every word, sentence, story line, story title and category has a
//    meaning, and there are none left over.
//  - tr()/trn() only ever get literal strings (else this can't see them).

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { WORDS } from '../js/data/words.js';
import { SENTENCES } from '../js/data/sentences.js';
import { STORIES } from '../js/data/stories.js';
import { CATEGORIES } from '../js/data/categories.js';
import { LETTERS, MARKS, UNITS } from '../js/data/letters.js';
import { LANGS } from '../js/i18n.js';

const root = new URL('..', import.meta.url).pathname;
const files = [];
const walk = dir => {
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (!['i18n', 'data'].includes(e.name)) walk(p); }
    else if (p === 'js/i18n.js') continue;
    else if (e.name.endsWith('.js')) files.push(p);
  }
};
walk('js');

// A JS string literal: '…', "…" or `…` without ${}.
const STR = String.raw`'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\`(?:[^\`\\$]|\\.)*\``;
const unquote = s => s[0] === '`' ? s.slice(1, -1).replace(/\\(.)/g, '$1') : (0, eval)(s);
const problems = [];
const singles = new Map(), plurals = new Map(); // msgid → where
for (const f of files) {
  const src = readFileSync(join(root, f), 'utf8');
  const line = i => src.slice(0, i).split('\n').length;
  for (const m of src.matchAll(new RegExp(String.raw`\btr\(\s*(${STR})`, 'g'))) singles.set(unquote(m[1]), `${f}:${line(m.index)}`);
  for (const m of src.matchAll(new RegExp(String.raw`\btrn\(\s*(${STR})\s*,\s*(${STR})`, 'g'))) plurals.set(unquote(m[1]), { many: unquote(m[2]), at: `${f}:${line(m.index)}` });
  for (const m of src.matchAll(/\btrn?\(\s*(?!['"`]|\))/g)) {
    const at = src.slice(m.index, m.index + 50).split('\n')[0];
    if (!/^trn?\(\s*(?:msg|one)\b/.test(at)) problems.push(`${f}:${line(m.index)}: ${at.trim()} … needs a literal string`);
  }
  for (const m of src.matchAll(new RegExp(String.raw`\btrn\(\s*(${STR})\s*,(?!\s*['"\`])`, 'g'))) problems.push(`${f}:${line(m.index)}: trn() needs two literal strings`);
}

const holes = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
const tags = s => [...String(s).matchAll(/<\/?([a-z][a-z0-9]*)\b/gi)].map(m => m[0].toLowerCase()).sort().join(',');
const same = (a, b, what) => {
  if (holes(a) !== holes(b)) return `${what} {placeholders} differ`;
  if (tags(a) !== tags(b)) return `${what} <tags> differ`;
  return null;
};

for (const code of LANGS.filter(l => l !== 'en')) {
  const d = await import(`../js/i18n/${code}.js`);
  const UI = d.UI ?? {};
  const cats = new Intl.PluralRules(code).resolvedOptions().pluralCategories;
  const missing = [];
  for (const [msg, at] of singles) {
    if (!(msg in UI)) missing.push(`${at}: ${JSON.stringify(msg)}`);
    else if (typeof UI[msg] !== 'string') problems.push(`${code}: ${JSON.stringify(msg)} should be a string`);
    else { const e = same(msg, UI[msg], `${code}: ${JSON.stringify(msg)}:`); if (e) problems.push(e); }
  }
  for (const [one, { many, at }] of plurals) {
    const v = UI[one];
    if (!v) { missing.push(`${at}: ${JSON.stringify(one)} (plural)`); continue; }
    if (typeof v !== 'object') { problems.push(`${code}: ${JSON.stringify(one)} is plural: give { ${cats.join(', ')} }`); continue; }
    for (const c of cats) {
      if (!(c in v)) problems.push(`${code}: ${JSON.stringify(one)} lacks the "${c}" form`);
      else {
        // Like the English plural, except that {n} may be left out ("eine Lektion").
        const noN = s => holes(s).split(',').filter(h => h && h !== 'n').join(',');
        if (noN(v[c]) !== noN(many)) problems.push(`${code}: ${JSON.stringify(one)} (${c}): {placeholders} differ`);
        if (tags(v[c]) !== tags(many)) problems.push(`${code}: ${JSON.stringify(one)} (${c}): <tags> differ`);
      }
    }
  }
  for (const k of Object.keys(UI)) if (!singles.has(k) && !plurals.has(k)) problems.push(`${code}: unused ${JSON.stringify(k)}`);
  if (missing.length) problems.push(`${code}: ${missing.length} missing:\n    ${missing.join('\n    ')}`);

  // The content's meanings.
  const want = {
    WORDS: WORDS.map(w => w[0]),
    SENTENCES: [...SENTENCES.map(s => s[0]), ...STORIES.flatMap(st => st.lines.map(l => l[0]))],
    TITLES: STORIES.map(st => st.title),
    CATEGORIES: CATEGORIES.map(c => c.key),
    // The letters' prose (not their Pinglish sounds, like "v · oo · o").
    NOTES: [...UNITS.map(u => u.note), ...Object.values(MARKS).map(m => m.about), ...Object.values(LETTERS).flatMap(L => [L.sound, L.about ?? '', ...Object.values(L.where ?? {}).map(w => w[0])])]
      .filter(s => / /.test(s) && !s.includes('·')),
  };
  for (const [part, keys] of Object.entries(want)) {
    const have = d[part] ?? {};
    const need = new Set(keys);
    const lacking = [...need].filter(k => !(k in have));
    if (lacking.length) problems.push(`${code}: ${part} lacks ${lacking.length}: ${lacking.slice(0, 8).join(' | ')}${lacking.length > 8 ? ' …' : ''}`);
    for (const k of Object.keys(have)) if (!need.has(k)) problems.push(`${code}: ${part} has unused ${JSON.stringify(k)}`);
    for (const [k, v] of Object.entries(have)) if (typeof v !== 'string' || !v.trim()) problems.push(`${code}: ${part} ${JSON.stringify(k)} is empty`);
  }
  // The Pinglish key's examples: real words, with the sound in them.
  for (const [pg, say, ex] of d.PINGLISH ?? []) {
    const w = WORDS.find(w => w[0] === ex);
    if (!w) problems.push(`${code}: PINGLISH example ${ex} is not in WORDS`);
    else if (!w[1].includes(pg)) problems.push(`${code}: PINGLISH example ${ex} (${w[1]}) has no "${pg}"`);
    if (!say?.trim()) problems.push(`${code}: PINGLISH "${pg}" says nothing`);
  }
}

if (problems.length) {
  console.error(`i18n: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ i18n: ${singles.size + plurals.size} strings, ${LANGS.length - 1} translation(s) complete`);
