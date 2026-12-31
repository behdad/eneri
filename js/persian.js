// Persian text helpers: normalization, letter splitting, joining-aware
// rendering of individual letters inside a word, and dotless skeletons.

import { LETTERS } from './data/letters.js';

export const ZWJ = '‍';
export const ZWNJ = '‌';

const HARAKAT = /[ً-ْٰ]/;

// Every ه that joins to nothing is shown as U+FEE9 (ARABIC LETTER HEH
// ISOLATED FORM), which is always drawn round, as Persian writes it.  For
// a plain ه, Noto Naskh does that only right after a non-joining letter in
// the same run of text (راه); one by itself gets the knotted shape (like
// its initial form), and so does the one in راه once it's coloured, in a
// span of its own.  Display only: normalize() turns it back.  Not for text
// in Lalezar, which has no U+FEE9 (and draws its plain ه round).
const MARKS = '\\u064B-\\u065F\\u0670';
const DUAL = Object.keys(LETTERS).filter(l => LETTERS[l].join === 'D').join('') + 'ٮٯڡں' + '\u0640' + ZWJ;
const RIGHT = Object.keys(LETTERS).filter(l => LETTERS[l].join === 'R').join('');
const LONE_HE = new RegExp(`(^|[^${DUAL}${MARKS}])([${MARKS}]*)ه(?![${MARKS}]*[${DUAL}${RIGHT}])`, 'g');
export const roundHe = s => s.replace(LONE_HE, '$1$2\uFEE9');

export function normalize(s) {
  return s
    .normalize('NFC')
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ە/g, 'ه')
    .replace(/\uFEE9/g, 'ه');
}

export function isLetter(ch) {
  return Object.hasOwn(LETTERS, ch);
}

// Split a word into letters; harakat stay attached to the letter before them.
export function splitLetters(word) {
  const out = [];
  for (const ch of normalize(word)) {
    if (HARAKAT.test(ch) && out.length) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

// The set of alphabet letters a text uses (ignores spaces, ZWNJ, punctuation).
export function lettersOf(text) {
  return [...new Set([...normalize(text)].filter(isLetter))];
}

function base(letter) {
  return [...letter][0];
}

export function joinType(letter) {
  return LETTERS[base(letter)]?.join ?? 'U';
}

const SKELETON_CHARS = new Set(['ٮ', 'ٯ', 'ڡ', 'ں']);
function isSkeleton(ch) {
  return SKELETON_CHARS.has(ch);
}

// Dual-joining check that also understands the dotless skeleton characters.
function canJoinLeft(ch) {
  return isSkeleton(base(ch)) || joinType(ch) === 'D';
}
function canJoinRight(ch) {
  return isSkeleton(base(ch)) || (isLetter(base(ch)) && joinType(ch) !== 'U');
}

export function connects(a, b) {
  return canJoinLeft(a) && canJoinRight(b);
}

function esc(s) {
  return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Render a word (array of letters) as HTML, wrapping each letter in a span
// so it can be coloured or tapped.  ZWJ is added on both sides of a span
// boundary only where the letters really join, so shaping is preserved even
// in engines that break shaping runs at element boundaries.
//
// opts.cls(i) -> extra class name for letter i (or '')
// opts.attrs(i) -> extra attribute string for letter i
export function wordHTML(letters, opts = {}) {
  let html = '';
  for (let i = 0; i < letters.length; i++) {
    const prev = letters[i - 1];
    const next = letters[i + 1];
    const before = prev !== undefined && connects(prev, letters[i]) ? ZWJ : '';
    const after = next !== undefined && connects(letters[i], next) ? ZWJ : '';
    const cls = opts.cls ? opts.cls(i) : '';
    const attrs = opts.attrs ? opts.attrs(i) : '';
    html += `<span class="l ${cls}" ${attrs}>${roundHe(before + esc(letters[i]) + after)}</span>`;
  }
  return html;
}

export const TATWEEL = '\u0640';

// The contextual forms of a letter, as display strings.  Joined sides are
// drawn with a tatweel (بـ ـبـ ـب), as textbooks do: with an invisible
// joiner a lone initial ب or ن is easily misread as د or ذ.
export function forms(letter) {
  if (LETTERS[base(letter)]?.isolatedOnly) return { isolated: letter };
  const t = joinType(letter);
  const k = TATWEEL;
  if (t === 'D') {
    return { isolated: letter, initial: letter + k, medial: k + letter + k, final: k + letter };
  }
  if (t === 'R') return { isolated: letter, final: k + letter };
  return { isolated: letter };
}

// Position of letter i in a word: 'isolated' | 'initial' | 'medial' | 'final'
export function position(letters, i) {
  const r = i > 0 && connects(letters[i - 1], letters[i]);
  const l = i < letters.length - 1 && connects(letters[i], letters[i + 1]);
  return r && l ? 'medial' : r ? 'final' : l ? 'initial' : 'isolated';
}

// ---- Dots ----------------------------------------------------------------

// Families of letters that share a dotless skeleton.  The first entry is the
// skeleton character shown with no dots; `null` letter means the skeleton is
// not itself a Persian letter.
const NONFINAL = { // initial / medial forms
  'ٮ': ['ب', 'پ', 'ت', 'ث', 'ن', 'ی'],
  'ح': ['ح', 'ج', 'چ', 'خ'],
  'د': ['د', 'ذ'],
  'ر': ['ر', 'ز', 'ژ'],
  'س': ['س', 'ش'],
  'ص': ['ص', 'ض'],
  'ط': ['ط', 'ظ'],
  'ع': ['ع', 'غ'],
  'ڡ': ['ف', 'ق'],
};
const FINAL = { // final / isolated forms
  'ٮ': ['ب', 'پ', 'ت', 'ث'],
  'ں': ['ن'],
  'ح': ['ح', 'ج', 'چ', 'خ'],
  'د': ['د', 'ذ'],
  'ر': ['ر', 'ز', 'ژ'],
  'س': ['س', 'ش'],
  'ص': ['ص', 'ض'],
  'ط': ['ط', 'ظ'],
  'ع': ['ع', 'غ'],
  'ڡ': ['ف'],
  'ٯ': ['ق'],
};

function familyFor(letter, isFinal) {
  const table = isFinal ? FINAL : NONFINAL;
  for (const [skel, members] of Object.entries(table)) {
    if (members.includes(letter)) return { skel, members };
  }
  return null;
}

// For each letter of the word, either null (not a dots slot) or
// { skel, options } where options are the choices (skeleton first when the
// skeleton is not a real letter).  `known` limits choices to known letters.
export function dotSlots(letters, known) {
  return letters.map((l, i) => {
    const b = base(l);
    const pos = position(letters, i);
    const fam = familyFor(b, pos === 'final' || pos === 'isolated');
    if (!fam) return null;
    // The bare skeleton is always the starting (no dots) option, whether or
    // not it is itself a letter the player knows.
    const rest = fam.members.filter(m => m !== fam.skel && (m === b || !known || known.has(m)));
    const options = [fam.skel, ...rest];
    if (options.length < 2) return null;
    return { skel: fam.skel, options, answer: b };
  });
}
