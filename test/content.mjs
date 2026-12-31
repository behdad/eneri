// Content checks: run with `npm test`.
import { WORD_LIST, SENTENCE_LIST, WORD_BY_FA, STORY_LIST } from '../js/content.js';
import { LETTERS, UNITS } from '../js/data/letters.js';
import { lettersOf, normalize, roundHe, splitLetters, wordHTML } from '../js/persian.js';
import { CATEGORIES } from '../js/data/categories.js';
import { SHOWN_PICS, VAGUE_PICS } from '../js/data/words.js';
import { AUDIO } from '../js/data/audio.js';
import { SPEAKABLE } from '../js/data/speakable.js';
import { existsSync } from 'node:fs';

let failures = 0;
const fail = (msg) => { failures++; console.error('✗ ' + msg); };

// Every unit letter is a known letter, and every letter is taught once.
const taught = UNITS.flatMap(u => u.letters);
for (const l of taught) if (!LETTERS[l]) fail(`unit letter ${l} missing from LETTERS`);
for (const l of Object.keys(LETTERS)) if (!taught.includes(l)) fail(`letter ${l} is never taught`);
if (new Set(taught).size !== taught.length) fail('a letter is taught twice');

const PG = /^[a-z']+( [a-z']+)*$/;
const seenFa = new Set(), seenEmoji = new Map();
for (const w of WORD_LIST) {
  if (seenFa.has(w.fa)) fail(`duplicate word ${w.fa}`);
  seenFa.add(w.fa);
  if (!w.en) fail(`${w.fa}: no English`);
  if (!w.pg || !PG.test(w.pg)) fail(`${w.fa}: bad Pinglish “${w.pg}”`);
  if (/u/.test(w.pg)) fail(`${w.fa}: Pinglish “${w.pg}” uses u (use oo)`);
  if (/ee|â|ou/.test(w.pg)) fail(`${w.fa}: Pinglish “${w.pg}” breaks the aa/oo/i scheme`);
  if (!Number.isFinite(w.unit)) fail(`${w.fa}: contains a letter outside the alphabet: ${[...w.fa].map(c => c.codePointAt(0).toString(16))}`);
  for (const c of w.fa) if (!LETTERS[c]) fail(`${w.fa}: non-letter character U+${c.codePointAt(0).toString(16)}`);
  if (w.emoji) {
    if (seenEmoji.has(w.emoji)) fail(`emoji ${w.emoji} used by ${seenEmoji.get(w.emoji)} and ${w.fa}`);
    seenEmoji.set(w.emoji, w.fa);
  }
}
// A display-only picture: for a word in WORDS with no picture of its own.
for (const [fa, pic] of Object.entries(SHOWN_PICS)) {
  if (!WORD_BY_FA[fa]) fail(`SHOWN_PICS: ${fa} is not in WORDS`);
  else if (WORD_BY_FA[fa].emoji) fail(`SHOWN_PICS: ${fa} already has a picture`);
  else if (WORD_BY_FA[fa].pic !== pic) fail(`SHOWN_PICS: ${fa} doesn't show ${pic}`);
}
for (const fa of VAGUE_PICS) if (!WORD_BY_FA[fa]?.emoji || WORD_BY_FA[fa].clue) fail(`VAGUE_PICS: ${fa} is not a pictured word`);
// The recordings (scripts/audio.mjs): each one a word's, named after its
// Pinglish (a word whose Pinglish changed needs a new one), the file there.
for (const [fa, path] of Object.entries(AUDIO)) {
  const w = WORD_BY_FA[fa], file = path.split('?')[0];
  if (!w) fail(`AUDIO: ${fa} is not in WORDS`);
  else if (file !== `audio/${w.pg.replace(/'/g, '-')}.mp3`) fail(`AUDIO: ${fa} is ${w.pg} now, but its recording is ${file} (record it again, then scripts/audio.mjs)`);
  if (!existsSync(new URL(`../${file}`, import.meta.url))) fail(`AUDIO: ${file} is missing`);
}
// Read aloud (js/listen.js): only current words with a recording (the
// list is npm run speakcheck's, from the recordings).
const bare = fa => fa.replace(/[\u064B-\u065F\u0670]/g, '').trim();
const recorded = new Set(Object.keys(AUDIO).map(bare));
for (const fa of SPEAKABLE) if (!recorded.has(fa)) fail(`SPEAKABLE: ${fa} is not a word with a recording (npm run speakcheck)`);

for (const s of SENTENCE_LIST) {
  if (!WORD_BY_FA[s.blank]) fail(`sentence “${s.fa}”: blank ${s.blank} is not in WORDS`);
  if (!s.fa.split(/[\s.؟!،]+/).includes(s.blank)) fail(`sentence “${s.fa}” does not contain ${s.blank} as a word`);
  if (!Number.isFinite(s.unit)) fail(`sentence “${s.fa}” has a letter outside the alphabet`);
  if (!s.en) fail(`sentence “${s.fa}” has no English`);
}

// Categories: every word exists and is in at most one category.
const inCat = new Map();
for (const c of CATEGORIES) {
  for (const f of c.words) {
    if (!WORD_BY_FA[f]) fail(`category ${c.key}: ${f} is not in WORDS`);
    if (inCat.has(f)) fail(`${f} is in both ${inCat.get(f)} and ${c.key}`);
    inCat.set(f, c.key);
  }
}

// Notes and sound tables: Persian in a unit's note, and the descriptive
// text of each letter's \`where\` table, may only use letters known by then.
// (Example words in \`where\` are filtered at display time instead.)
const unitOf = {};
UNITS.forEach((u, i) => u.letters.forEach(l => { unitOf[l] = i; }));
UNITS.forEach((u, i) => {
  for (const l of lettersOf(u.note)) {
    if (!(unitOf[l] <= i)) fail(`unit ${i + 1} note uses ${l}, taught in unit ${unitOf[l] + 1}`);
  }
});
for (const [l, info] of Object.entries(LETTERS)) {
  for (const [k, [text, examples]] of Object.entries(info.where ?? {})) {
    for (const x of lettersOf(text)) if (!(unitOf[x] <= unitOf[l])) fail(`${l} where.${k} text uses ${x}`);
    // (A ';' splits the examples of a text "A; B": as many parts as ';'.)
    const seps = examples.filter(x => x === ';').length;
    if (seps && seps !== text.split('; ').length - 1) fail(`${l} where.${k}: ${seps} ';' in the examples, but the text has ${text.split('; ').length} parts`);
    for (const [f, pg] of examples.filter(x => x !== ';')) if (!pg || !lettersOf(f).length) fail(`${l} where.${k}: bad example ${f}`);
  }
}

// Every lesson has something to read.
UNITS.forEach((u, i) => {
  const ws = WORD_LIST.filter(w => w.unit === i);
  if (ws.length === 0) fail(`unit ${i} (${u.letters.join(' ')}) has no new words`);
});

// Vowel marks: removing them must give back the word exactly.
let vocCount = 0;
for (const w of WORD_LIST) {
  if (!w.voc) continue;
  vocCount++;
  if (w.voc.replace(/[\u064B-\u0652]/g, '') !== w.fa) fail(`${w.fa}: vowelled form ${w.voc} changes the letters`);
}
console.log(`vowel marks derived for ${vocCount} of ${WORD_LIST.length} words`);

for (const st of STORY_LIST) {
  if (!Number.isFinite(st.unit)) fail(`story “${st.title}” uses a character outside the alphabet`);
  for (const l of st.lines) if (!l.en) fail(`story “${st.title}”: line without English`);
}

// The round ه (roundHe): wherever it joins to nothing, and only there, in a
// word as in its letters' spans; and normalize() gives the word back.
for (const [s, want] of [['ه', 'O'], ['هِ', 'Oِ'], ['روباه', 'روباO'], ['ده‌ها', 'دO‌ها'], ['ماه و ماهی.', 'ماO و ماهی.'], ['رَه', 'رَO'], ['اهه', 'اهه'],
  ['بَه', 'بَه'], ['خانه', 'خانه'], ['هـ', 'هـ'], ['ـهـ', 'ـهـ'], ['ـه', 'ـه']]) {
  const got = roundHe(s).replaceAll('\uFEE9', 'O');
  if (got !== want) fail(`roundHe(${s}): ${got}, not ${want}`);
}
for (const t of [...WORD_LIST.flatMap(w => [w.fa, w.voc ?? w.fa]), ...SENTENCE_LIST.map(s => s.fa)]) {
  if (normalize(roundHe(t)) !== normalize(t)) fail(`${t}: not the same after roundHe and back`);
  const spans = wordHTML(splitLetters(t)).replace(/<[^>]*>|\u200D/g, '');
  if (spans !== roundHe(normalize(t))) fail(`${t}: its ه differ between the word and its letters' spans`);
}

// Report.
const perUnit = UNITS.map((u, i) => `${i + 1}:${u.letters.join('')}=${WORD_LIST.filter(w => w.unit === i).length}`);
console.log(`${WORD_LIST.length} words, ${SENTENCE_LIST.length} sentences`);
console.log('new words per unit: ' + perUnit.join(' '));
if (failures) { console.error(`${failures} problem(s)`); process.exit(1); }
console.log('✓ content ok');
