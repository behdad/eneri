// Lessons: Duolingo-style sequences of short, silent exercises.

import { UNITS, LETTERS, SOUND_GROUPS, MARKS, marksKnown } from './data/letters.js';
import { WORD_LIST, SENTENCE_LIST, WORD_BY_FA, wordsUpTo, knownLetters, vowelsOn, shown, shownLetters, shownSentence, VOWEL_FADE_UNIT } from './content.js';
import { wordHTML, forms, position, splitLetters, normalize, ZWJ, lettersOf, roundHe } from './persian.js';
import { esc, shuffle, sample, pick, $, $$, toast } from './util.js';
import * as store from './store.js';
import { PERSIAN_KEYS } from './keyboard.js';
import { CATEGORIES } from './data/categories.js';
import { mountTrace } from './trace.js';
import * as sound from './sound.js';
import { cheer } from './flair.js';
import { DIGITS, toFa, digitsExercises } from './digits.js';
import { arrange, sameThing, lessonQueue } from './order.js';
import { tr, fmtList } from './i18n.js';
import { leaveLesson } from './dialog.js';
import { canSay, prefetch, say } from './speak.js';
import * as listen from './listen.js';
import { ITEMS, has, itemSVG, catHTML, fitItems } from './wardrobe.js';

// ---- What a profile can be shown -------------------------------------------

function canPrompt(w, st, { allowPg = true } = {}) {
  return !!(w.clue || (st.english && w.en) || (allowPg && st.pinglish && w.pg));
}

// hear: a tap on it says the word (a button, with a 🔊; its click is the
// caller's), for exercises where the sound isn't the answer.
export function promptHTML(w, st, { hidePg = false, hideEmoji = false, hear = false } = {}) {
  hear &&= canSay(w.fa);
  let h = hear ? `<button type="button" class="prompt hear">` : '<div class="prompt">';
  if (w.emoji && !hideEmoji) h += `<div class="emoji">${w.emoji}</div>`;
  const lines = [];
  if (st.english && w.en && (!w.emoji || st.english)) lines.push(`<div class="en">${esc(w.en)}</div>`);
  if (st.pinglish && w.pg && !hidePg) lines.push(`<div class="pg">${esc(w.pg)}</div>`);
  if (!w.emoji && !lines.length) lines.push(`<div class="en">${esc(w.en)}</div>`);
  h += lines.join('') + (hear ? '<span class="hear-mark">🔊</span></button>' : '</div>');
  return h;
}

// Where a letter's sound depends on its place in the word.  Example words
// are shown only when all their letters are in `known`.  Neighbouring
// places that say the same are one row: ا's middle and end are
// "Otherwise", ه's start and middle "Start / middle".
export function whereHTML(info, known) {
  if (!info.where) return '';
  const W = info.where;
  let places = [['start', tr('At the start')], ['middle', tr('In the middle')], ['end', tr('At the end')]].filter(([k]) => W[k])
    .map(([k, label]) => ({ keys: [k], label, text: W[k][0], examples: [...W[k][1]] }));
  const merged = [];
  for (const p of places) {
    const last = merged.at(-1);
    if (last && last.text === p.text) { last.keys.push(...p.keys); last.examples.push(...p.examples); }
    else merged.push(p);
  }
  for (const m of merged) {
    const k = m.keys.join(' ');
    if (k === 'middle end') m.label = W.start ? tr('Otherwise') : tr('Middle / end');
    else if (k === 'start middle') m.label = tr('Start / middle');
  }
  places = merged;
  const rows = places
    .map(({ label, text, examples }) => {
      // (Only examples whose letters are known.)
      const exHTML = list => {
        const ex = list.filter(([f]) => lettersOf(f).every(l => known.has(l)));
        return ex.length ? ` (${ex.map(([f, pg]) => `${fa(f)} <i class="pg">${esc(pg)}</i>`).join(', ')})` : '';
      };
      // "A; B", its examples split by a ';' in the list: each part's
      // examples right after it ("v, oo or o (دوست); silent after kh (خواب)").
      const parts = text.split('; '), groups = [[]];
      for (const x of examples) x === ';' ? groups.push([]) : groups.at(-1).push(x);
      const dd = parts.length === groups.length
        ? parts.map((t, i) => faRuns(t) + exHTML(groups[i])).join('; ')
        : faRuns(text) + exHTML(groups.flat());
      return `<div><dt>${label}</dt><dd>${dd}</dd></div>`;
    }).join('');
  return `<dl class="where">${rows}</dl>`;
}

// A short vowel's mark (or tashdid) on a lesson's intro, a card like a
// letter's: the mark big on its tile (on a tatweel, ـ, the stand-in for a
// letter, as the notes write it: the fonts have no dotted circle), how it sounds, the mark on a few letters already known (بَ ba,
// نَ na…) and what it is.
function markCardHTML(m) {
  const M = MARKS[m];
  return `<div class="intro-card mark-card"><div class="intro-in">
    <div class="intro-big">${fa('ـ' + m)}</div>
    <div class="intro-name">${M.name ? `${fa(M.name)} <span class="pg">${esc(M.pg)}</span>` : tr('short vowel')}</div>
    ${M.sound ? `<div class="intro-sound">${tr('says <b>{sound}</b>', { sound: esc(M.sound) })}</div>` : ''}
    <div class="intro-forms" ${M.on.length ? '' : 'hidden'}>${M.on.map(([f, pg]) => `<div><span class="fa form">${esc(roundHe(f))}</span><small class="pg">${esc(pg)}</small></div>`).join('')}</div>
    <div class="intro-about" dir="ltr">${faRuns(M.about)}</div>
  </div></div>`;
}

// Escape English text, wrapping any Persian runs so bidi stays sane.
export function faRuns(text) {
  return esc(text).replace(/[\u0600-\u06FF\u200C\u200D]+/g, m => `<span class="fa" lang="fa" dir="rtl">${roundHe(m)}</span>`);
}

function fa(text, cls = '') {
  return `<span class="fa ${cls}" lang="fa" dir="rtl">${esc(cls === 'ff-lalezar' ? text : roundHe(text))}</span>`; // (Lalezar: see roundHe)
}

// ---- Building lessons ----------------------------------------------------------

function distractors(answer, pool, n, filter = () => true) {
  const others = pool.filter(w => w.fa !== answer.fa && filter(w));
  // Prefer words of similar length so the shape alone doesn't give it away.
  const near = shuffle(others).sort((a, b) =>
    Math.abs(a.letters.length - answer.letters.length) - Math.abs(b.letters.length - answer.letters.length));
  return near.slice(0, n);
}

function hasLetter(w, letters) {
  return w.letters.some(l => letters.includes([...l][0]));
}

export function buildLesson(profile, unit) {
  const st = profile.settings;
  const newL = UNITS[unit].letters;
  const pool = wordsUpTo(unit);
  const known = knownLetters(unit + 1);
  const fresh = pool.filter(w => w.unit === unit);
  const focus = [...new Set([...fresh, ...shuffle(pool.filter(w => w.unit < unit && hasLetter(w, newL)))])];
  const focusOrPool = focus.length ? focus : pool;
  const ex = [];

  ex.push({ type: 'intro', unit });

  // Letter-shape recognition.
  for (let i = 0; i < 2; i++) {
    const l = pick(newL.filter(x => LETTERS[x].join !== 'U') .length ? newL.filter(x => LETTERS[x].join !== 'U') : newL);
    ex.push({ ...formExercise(l, known), core: true });
  }

  // Find the letter inside words.
  for (const w of sample(focusOrPool.filter(w => hasLetter(w, newL) && w.letters.length > 1), 2)) {
    const inWord = newL.filter(l => w.letters.some(x => [...x][0] === l));
    ex.push({ type: 'find', word: w.fa, target: [pick(inWord)], core: true });
  }

  const promptable = focusOrPool.filter(w => canPrompt(w, st));
  const pictured = pool.filter(w => w.emoji);

  for (const w of sample(promptable, 2)) {
    const d = distractors(w, pool, 3);
    if (d.length) ex.push({ type: 'pic2word', word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) });
  }

  const pic = sample(focusOrPool.filter(w => w.emoji), 1)[0];
  if (pic) {
    const d = distractors(pic, pictured, 3);
    if (d.length) ex.push({ type: 'word2pic', word: pic.fa, choices: shuffle([pic, ...d].map(x => x.fa)) });
  }

  for (const w of sample(promptable.filter(w => w.letters.length <= 7), 2)) {
    ex.push(buildExercise(w, known));
  }

  if (st.pinglish) {
    const w = pick(focusOrPool);
    const d = distractors(w, pool, 3);
    if (w && d.length) ex.push({ type: 'pg2word', word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) });
  }

  const pairPool = sample(pictured.filter(w => w.emoji), 4);
  if (pairPool.length >= 3) ex.push({ type: 'pairs', words: pairPool.map(w => w.fa) });

  const sent = sentenceFor(unit, st, pool);
  if (sent) ex.push(sent);
  const rd = readExercise(unit, pool);
  if (rd) ex.push(rd);
  const or = orderExercise(unit);
  if (or) ex.push(or);

  const sh = shapeExercise(newL, focusOrPool);
  if (sh) ex.push({ ...sh, core: true });
  const so = soundExercise(newL, focusOrPool);
  if (so) ex.push({ ...so, core: true });
  // The short vowels: in a lesson bringing one in, that one (core);
  // otherwise, now and then, any.
  const newMark = UNITS[unit].marks?.find(m => VOWEL_OF[m]);
  const vo = vowelExercise(marksKnown(unit + 1), newMark ? pool : focusOrPool, newMark);
  if (vo) ex.push({ ...vo, core: !!newMark });
  const od = oddExercise(pool);
  if (od) ex.push(od);
  if (unit >= 9) { const fo = fontExercise(focusOrPool.length >= 3 ? focusOrPool : pool); if (fo) ex.push(fo); }
  const sp = spellExercise(focusOrPool, known, newL, st);
  if (sp) ex.push({ ...sp, core: SOUND_GROUPS.some(g => newL.some(l => g.includes(l))) });

  // Reading aloud to the cat (opt-in: js/listen.js; core, so it's kept:
  // whoever turned it on wants it in every lesson).
  const sw = listen.ready() && pick(focusOrPool.filter(w => listen.speakable(w.fa)));
  if (sw) ex.push({ type: 'say', word: sw.fa, core: true });

  // Writing: trace the new letter, then (later) a short word with it.
  ex.push({ type: 'trace', text: pick(newL.filter(l => LETTERS[l].join !== 'U')) ?? newL[0], guide: true, core: true });
  const shortW = pick(focusOrPool.filter(w => w.letters.length >= 2 && w.letters.length <= 4));
  if (shortW) ex.push({ type: 'trace', text: shortW.fa, word: shortW.fa, guide: true });

  return [ex[0], ...arrange(capVariety(shuffle(ex.slice(1)), LESSON_LENGTH))];
}

const LESSON_LENGTH = 12;

// Keep at most n exercises: the ones that teach the new letter (`core`)
// first, then one of each other type, then the rest; order is preserved.
function capVariety(list, n) {
  if (list.length <= n) return list;
  const core = list.filter(e => e.core);
  const seen = new Set(core.map(e => e.type)), firsts = [], rest = [];
  for (const e of list) {
    if (e.core) continue;
    (seen.has(e.type) ? rest : firsts).push(e);
    seen.add(e.type);
  }
  const keep = new Set([...core, ...firsts, ...rest].slice(0, n));
  return list.filter(e => keep.has(e));
}

// Practice just these words (e.g. the ones missed in a lesson), with a few
// others in between when they're too few to keep a word from coming twice
// in a row.
export function buildFocused(profile, fas) {
  const st = profile.settings;
  const pool = wordsUpTo(Math.max(0, profile.unitsDone - 1));
  const known = knownLetters(Math.max(1, profile.unitsDone));
  const about = f => {
    const w = WORD_BY_FA[f], ex = [];
    if (!w) return ex;
    if (canPrompt(w, st)) {
      const d = distractors(w, pool, 3);
      if (d.length) ex.push({ type: 'pic2word', word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) });
      if (w.letters.length <= 7) ex.push(buildExercise(w, known));
    }
    if (w.emoji) {
      const d = distractors(w, pool.filter(x => x.emoji), 3);
      if (d.length) ex.push({ type: 'word2pic', word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) });
    }
    return ex;
  };
  const ex = shuffle(fas.flatMap(about)).slice(0, LESSON_LENGTH);
  const others = shuffle(pool.filter(w => !fas.includes(w.fa)));
  let list = arrange(ex);
  while (list.length < ex.length && others.length) {
    const more = pick(about(others.pop().fa));
    if (more) { ex.push(more); list = arrange(ex); }
  }
  return list;
}

// A drill: a few exercises of just one kind (#/practice/<type>: find,
// build, trace…), from the lessons this player has reached.  Each about
// something else, as far as there is: then what's left comes again, but
// never twice in a row (rather a shorter drill).
// (Writing is two kinds: a letter alone, or a word; the digits' are one,
// Numbers.)
export const drillKind = e => (e.type === 'trace' ? (e.word ? 'trace-words' : 'trace-letters') : /^digit-/.test(e.type) ? 'numbers' : e.type);
export function buildDrill(profile, type, n = 6) {
  const out = [], again = [];
  for (let tries = 0; tries < 30 && out.length < n; tries++) {
    const unit = Math.floor(Math.random() * Math.max(1, profile.unitsDone));
    for (const e of [...buildLesson(profile, unit), ...(profile.unitsDone ? buildPractice(profile) : []), ...digitsExercises(profile)]) {
      if (e.type !== type && drillKind(e) !== type || out.length >= n) continue;
      if (!out.some(x => sameThing(x, e))) out.push(e);
      else again.push(e);
    }
  }
  for (const e of sample(again, 40)) {
    if (out.length >= n) break;
    if (arrange([...out, e]).length > out.length) out.push(e);
  }
  return arrange(out);
}

export function buildPractice(profile) {
  const st = profile.settings;
  const unit = Math.max(0, profile.unitsDone - 1);
  const pool = wordsUpTo(unit);
  const known = knownLetters(profile.unitsDone);
  const weak = pool
    .map(w => ({ w, s: store.strength(profile, w.fa) + Math.random() * 1.5 }))
    .sort((a, b) => a.s - b.s)
    .map(x => x.w);
  const ex = [];
  const types = ['pic2word', 'build', 'word2pic', 'find', 'form', 'pic2word', 'build', 'blank', 'pg2word', 'pairs'];
  let i = 0;
  for (const type of types) {
    const w = weak[i++ % weak.length];
    if (!w) break;
    if (type === 'pic2word' && canPrompt(w, st)) {
      const d = distractors(w, pool, 3);
      if (d.length) ex.push({ type, word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) });
    } else if (type === 'build' && canPrompt(w, st) && w.letters.length <= 7) {
      ex.push(buildExercise(w, known));
    } else if (type === 'word2pic' && w.emoji) {
      const d = distractors(w, pool.filter(x => x.emoji), 3);
      if (d.length) ex.push({ type, word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) });
    } else if (type === 'find' && w.letters.length > 1) {
      ex.push({ type, word: w.fa, target: [[...pick(w.letters)][0]] });
    } else if (type === 'form') {
      ex.push(formExercise(pick([...known]), known));
    } else if (type === 'blank') {
      const s = sentenceFor(unit, st, pool, true);
      if (s) ex.push(s);
    } else if (type === 'pg2word' && st.pinglish) {
      const d = distractors(w, pool, 3);
      if (d.length) ex.push({ type, word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) });
    } else if (type === 'pairs') {
      const ws = sample(pool.filter(x => x.emoji), 4);
      if (ws.length >= 3) ex.push({ type, words: ws.map(x => x.fa) });
    }
  }
  const rd = readExercise(unit, pool, true);
  if (rd) ex.push(rd);
  const or = orderExercise(unit, true);
  if (or) ex.push(or);
  for (const e of [shapeExercise([...known], pool), soundExercise([...known], pool), vowelExercise(marksKnown(profile.unitsDone), pool), oddExercise(pool), spellExercise(pool, known, null, st), unit >= 9 ? fontExercise(pool) : null]) if (e) ex.push(e);
  const tw = pick(pool.filter(w => w.letters.length >= 2 && w.letters.length <= 4));
  if (tw) ex.push({ type: 'trace', text: tw.fa, word: tw.fa, guide: true });
  const sw = listen.ready() && weak.find(w => listen.speakable(w.fa));
  if (sw) ex.push({ type: 'say', word: sw.fa, core: true });
  return arrange(capVariety(shuffle(ex), LESSON_LENGTH));
}

// "Which shape?": a word with the target letter highlighted; pick the form
// it takes there.
function shapeExercise(letters, pool) {
  const cands = [];
  for (const w of pool) {
    w.letters.forEach((l, i) => {
      const b = [...l][0];
      if (letters.includes(b) && Object.keys(forms(b)).length > 1) cands.push({ w, i, b });
    });
  }
  const c = pick(cands);
  if (!c) return null;
  const f = forms(c.b);
  return { type: 'shape', word: c.w.fa, index: c.i, letter: c.b, answer: position(c.w.letters, c.i), choices: Object.keys(f) };
}

// "How does it sound here?": و, final ه and final ی, with the answer taken
// from the word's Pinglish.
const SOUND_CHOICES = { 'و': ['v', 'oo', 'o'], 'ه': ['e', 'h'], 'ی': ['i', 'y'] };
function soundOf(w, letter) {
  const n = w.letters.filter(l => [...l][0] === letter).length;
  if (letter === 'و') {
    if (n !== 1 || w.fa.includes('خوا') || /w/.test(w.pg)) return null; // (and not the ow of حوله: none of the three)
    const oo = (w.pg.match(/oo/g) ?? []).length;
    if (oo === 1) return { i: w.letters.findIndex(l => l[0] === 'و'), s: 'oo' };
    if (oo === 0 && /v/.test(w.pg)) return { i: w.letters.findIndex(l => l[0] === 'و'), s: 'v' };
    if (oo === 0 && !/v/.test(w.pg)) return { i: w.letters.findIndex(l => l[0] === 'و'), s: 'o' };
    return null;
  }
  // ه and ی: only the final letter.
  if (w.letters.length < 2 || [...w.letters.at(-1)][0] !== letter) return null;
  const end = w.pg.at(-1);
  const s = letter === 'ه' ? (end === 'e' ? 'e' : end === 'h' ? 'h' : null) : (end === 'i' ? 'i' : end === 'y' ? 'y' : null);
  return s && { i: w.letters.length - 1, s };
}
function soundExercise(letters, pool) {
  const cands = [];
  for (const l of letters.filter(l => SOUND_CHOICES[l])) {
    for (const w of pool) {
      const r = soundOf(w, l);
      if (r) cands.push({ w, l, ...r });
    }
  }
  const c = pick(cands);
  if (!c) return null;
  return { type: 'sound', word: c.w.fa, index: c.i, letter: c.l, answer: c.s, choices: SOUND_CHOICES[c.l] };
}

// "Which short vowel comes after the colored letter?": a word written with
// its vowel marks (whatever the setting), a letter with one colored (its
// mark too: a mark can't be colored apart from its letter); a, e or o, from the marks
// known so far (two at least, or there'd be nothing to choose).  `only`:
// that mark (its own lesson).
const VOWEL_OF = { 'َ': 'a', 'ِ': 'e', 'ُ': 'o' };
function vowelExercise(marks, pool, only = null) {
  const vm = marks.filter(m => VOWEL_OF[m]);
  if (vm.length < 2) return null;
  const cands = [];
  for (const w of pool) {
    w.vletters?.forEach((l, i) => { for (const m of vm) if (l.includes(m) && (!only || m === only)) cands.push({ w, i, m }); });
  }
  const c = pick(cands);
  if (!c) return null;
  return { type: 'vowel', word: c.w.fa, index: c.i, mark: c.m, answer: VOWEL_OF[c.m], choices: vm.map(m => VOWEL_OF[m]) };
}

// "Which spelling is right?": swap a letter for another one with the same
// sound (س/ص/ث, ز/ذ/ض/ظ, ت/ط, ه/ح, ق/غ).  Only known letters are used.
function spellExercise(pool, known, focusLetters, st) {
  const cands = [];
  for (const w of pool) {
    if (!canPrompt(w, st, { allowPg: false })) continue;
    w.letters.forEach((l, i) => {
      const g = SOUND_GROUPS.find(g => g.includes(l));
      if (!g || l === 'ه' && i === w.letters.length - 1) return; // final ه is a vowel
      if (focusLetters && !focusLetters.includes(l) && !g.some(x => focusLetters.includes(x))) return;
      const alts = g.filter(x => x !== l && known.has(x) && !'ءئأؤع'.includes(x));
      if (alts.length) cands.push({ w, i, alts });
    });
  }
  const c = pick(cands);
  if (!c) return null;
  const wrongs = sample(c.alts, 2).map(a => c.w.letters.map((l, k) => (k === c.i ? a : l)).join(''))
    .filter(f => !WORD_BY_FA[f]);
  if (!wrongs.length) return null;
  return { type: 'spell', word: c.w.fa, choices: shuffle([c.w.fa, ...wrongs]) };
}

// "Same word, different font": the word in book Naskh; find it among
// words set in a modern sans and a display face.
function fontExercise(pool) {
  const w = pick(pool.filter(w => w.letters.length >= 3));
  if (!w) return null;
  const d = distractors(w, pool, 2);
  if (d.length < 2) return null;
  const fonts = shuffle(['ff-vazir', 'ff-lalezar', 'ff-vazir']);
  return { type: 'font', word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)), fonts };
}

// "Put the words in order": rebuild a sentence (3–6 words) from shuffled
// word tiles, given its English meaning.
function orderExercise(unit, any = false) {
  const cands = SENTENCE_LIST.filter(s => s.unit <= unit && (any || s.unit >= unit - 4))
    .map(s => ({ s, words: s.fa.replace(/[.؟!،]/g, '').trim().split(/\s+/) }))
    .filter(x => x.words.length >= 3 && x.words.length <= 6 && new Set(x.words).size === x.words.length);
  const c = pick(cands);
  if (!c) return null;
  let tiles = shuffle(c.words);
  if (tiles.join(' ') === c.words.join(' ')) tiles = [...tiles.slice(1), tiles[0]];
  return { type: 'order', sentence: c.s.fa, en: c.s.en, words: c.words, tiles, word: WORD_BY_FA[c.s.blank] ? c.s.blank : null };
}

// "Odd one out": two words share a category, one doesn't.
// Words that also fit another category (شیر milk/lion, ماهی fish as food…).
const ODD_AMBIGUOUS = new Set(['شیر', 'ماهی', 'مرغ', 'جوجه', 'کره', 'عینک', 'چتر', 'کیف']);
function oddExercise(pool) {
  const have = new Set(pool.filter(w => !ODD_AMBIGUOUS.has(w.fa)).map(w => w.fa));
  const cats = CATEGORIES.map(c => ({ c, ws: c.words.filter(f => have.has(f)) })).filter(x => x.ws.length >= 2);
  if (cats.length < 2) return null;
  const [a, b] = sample(cats, 2);
  const pair = sample(a.ws, 2);
  const odd = pick(b.ws);
  return { type: 'odd', word: odd, cat: a.c.key, choices: shuffle([...pair, odd]) };
}

function formExercise(letter, known) {
  const f = forms(letter);
  const positions = Object.keys(f);
  const pos = pick(positions.length > 1 ? positions.filter(p => p !== 'isolated') : positions);
  const others = shuffle([...known].filter(l => l !== letter && l !== 'آ' && LETTERS[l].join !== 'U'));
  // Not enough known letters yet?  Borrow a few from the alphabet.
  const extra = shuffle(Object.keys(LETTERS).filter(l => l !== letter && !others.includes(l) && LETTERS[l].join !== 'U' && l.length === 1 && !'ءئأؤ'.includes(l)));
  const choices = shuffle([letter, ...[...others, ...extra].slice(0, 3)]);
  return { type: 'form', letter, pos, choices };
}

function buildExercise(w, known) {
  const extras = shuffle([...known].filter(l => !w.letters.includes(l))).slice(0, w.letters.length > 4 ? 1 : 2);
  return { type: 'build', word: w.fa, tiles: shuffle([...w.letters, ...extras]) };
}

// Read a whole sentence and pick the matching picture (the picture of its
// key word).  Works without English, so it suits both learners.
function readExercise(unit, pool, any = false) {
  const cands = SENTENCE_LIST.filter(s => s.unit <= unit && (any || s.unit >= unit - 3) && WORD_BY_FA[s.blank]?.emoji);
  const s = pick(cands);
  if (!s) return null;
  const w = WORD_BY_FA[s.blank];
  const d = distractors(w, pool.filter(x => x.emoji && !s.fa.includes(x.fa)), 3);
  if (d.length < 2) return null;
  return { type: 'read', sentence: s.fa, en: s.en, word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) };
}

function sentenceFor(unit, st, pool, any = false) {
  const cands = SENTENCE_LIST.filter(s => s.unit <= unit && (any || s.unit >= unit - 2))
    .filter(s => canPrompt(WORD_BY_FA[s.blank], st));
  const s = pick(cands.length ? cands : SENTENCE_LIST.filter(s => s.unit <= unit && canPrompt(WORD_BY_FA[s.blank], st)));
  if (!s) return null;
  const w = WORD_BY_FA[s.blank];
  const d = distractors(w, pool, 2);
  if (!d.length) return null;
  return { type: 'blank', sentence: s.fa, en: s.en, word: w.fa, choices: shuffle([w, ...d].map(x => x.fa)) };
}

// ---- Running a lesson ----------------------------------------------------------

const POS_HINT = {
  isolated: tr('This is how it looks on its own.'),
  initial: tr('This is how it looks at the start of a word.'),
  medial: tr('This is how it looks in the middle of a word.'),
  final: tr('This is how it looks at the end of a word.'),
};
// The name of a letter form, as shown under it (the keys are forms()'s).
const FORM_NAME = { isolated: tr('isolated'), initial: tr('initial'), medial: tr('medial'), final: tr('final') };

// "Writing" a letter on the new-letter card: its body, without dots, is
// wiped in from right to left, then the dots arrive (as children are
// taught: dots last; marks too).  The dotless body is a real letter: ٮ for ب, ح for
// ج/خ, ڡ for ف, ...; [isolated/final, initial/medial] where they differ.
const DOTLESS = { 'ب': 'ٮ', 'پ': 'ٮ', 'ت': 'ٮ', 'ث': 'ٮ', 'ن': ['ں', 'ٮ'], 'ی': ['ی', 'ٮ'], 'ج': 'ح', 'چ': 'ح', 'خ': 'ح', 'ذ': 'د', 'ز': 'ر', 'ژ': 'ر', 'ش': 'س', 'ض': 'ص', 'ظ': 'ط', 'غ': 'ع', 'ف': 'ڡ', 'ق': ['ٯ', 'ڡ'] };
const dotless = text => {
  const joinsOn = text.endsWith('ـ');
  // (The vowel marks and tashdid, ـَ ـِ ـُ ـّ, arrive with the dots too.)
  return [...text.replace(/[\u064B-\u0652]/g, '')].map(ch => { const d = DOTLESS[ch]; return !d ? ch : Array.isArray(d) ? d[joinsOn ? 1 : 0] : d; }).join('');
};
// Tap a letter of the lesson's strip: a big card with the letter, its
// forms, its name and its sound ("coming next" for the next lesson's)
// grows out of it to the middle of the screen, writes itself, stays a
// while, and shrinks back into it.  One at a time; any tap closes it.
// data-l on each letter of a word, so a tap on it can open its card.
export const letterAttr = w => i => `data-l="${esc([...w.letters[i]][0])}"`;

// A wrong pick that was a look-alike (the same letter body, other dots) or
// a sound-alike (ت / ط) of the answer: the two side by side, the letter
// that differs highlighted, and what tells them apart.
const BODIES = ['بپتثنی', 'جچحخ', 'دذ', 'رزژ', 'سش', 'صض', 'طظ', 'عغ', 'فق', 'کگ'];
const sameBody = (a, b) => a !== b && BODIES.some(g => g.includes(a) && g.includes(b));
const sameSound = (a, b) => a !== b && SOUND_GROUPS.some(g => g.includes(a) && g.includes(b));
export function confusionHTML(right, picked) {
  if (typeof right !== 'string' || typeof picked !== 'string' || right === picked) return '';
  const r = WORD_BY_FA[right]?.letters ?? (LETTERS[right] ? [right] : null);
  const q = WORD_BY_FA[picked]?.letters ?? (LETTERS[picked] ? [picked] : null);
  if (!r || !q || r.length !== q.length) return '';
  const diff = r.map((l, i) => (l === q[i] ? -1 : i)).filter(i => i >= 0);
  if (diff.length !== 1) return ''; // one letter apart: the clearest lesson
  const pairs = diff.map(i => [r[i], q[i]]);
  const dots = pairs.every(([a, b]) => sameBody(a, b)), sounds = pairs.every(([a, b]) => sameSound(a, b));
  if (!dots && !sounds) return '';
  const show = (ls, cls) => `<span class="fa" lang="fa" dir="rtl">${wordHTML(ls, { cls: i => (diff.includes(i) ? cls : '') })}</span>`;
  const [a, b] = pairs[0];
  const why = dots ? tr('{a} and {b} differ only in their dots.', { a: fa(a), b: fa(b) })
    : tr('{a} and {b} sound the same: you just have to know which one a word uses.', { a: fa(a), b: fa(b) });
  return `<div class="fb-confuse">${show(r, 'hl-right')} <span class="vs">${tr('not')}</span> ${show(q, 'hl-wrong')}<br>${why}</div>`;
}

export function letterTip(el) {
  document.querySelector('.strip-tip')?.remove();
  const l = el.dataset.l || normalize(el.textContent.trim()), info = LETTERS[l];
  if (!info) return;
  const tip = document.createElement('div');
  tip.className = 'strip-tip';
  const f = forms(l), shapes = ['final', 'medial', 'initial', 'isolated'].filter(k => f[k]);
  tip.innerHTML = `<span class="tip-letter">${fa(l)}</span>
    ${shapes.length > 1 ? `<span class="tip-forms">${shapes.map(k => `<span><span class="fa form">${esc(roundHe(f[k]))}</span><small>${FORM_NAME[k]}</small></span>`).join('')}</span>` : ''}
    <span class="tip-name">${fa(info.name)} <i>${esc(info.pg)}</i></span>
    <span class="tip-sound">${tr('says <b>{sound}</b>', { sound: esc(info.sound) })}</span>
    ${el.classList.contains('upnext') ? `<small>${tr('coming next')}</small>` : ''}`;
  document.body.append(tip);
  // From the letter to the middle of the screen.
  const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
  const from = `translate(${Math.round(r.left + r.width / 2 - (t.left + t.width / 2))}px, ${Math.round(r.top + r.height / 2 - (t.top + t.height / 2))}px) scale(${Math.max(0.08, r.height / t.height).toFixed(2)})`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !tip.animate;
  if (!still) tip.animate([{ transform: from, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2, .9, .3, 1.15)' });
  // Then it writes itself, as on the new-letter card: the letter, then its
  // forms, right to left, each body first and its dots last.
  writeIn([$('.tip-letter .fa', tip), ...[...$$('.tip-forms .form', tip)].reverse()]);
  let closing = false;
  const close = () => {
    if (closing) return;
    closing = true;
    clearTimeout(timer);
    document.removeEventListener('pointerdown', close, true);
    removeEventListener('hashchange', close);
    if (still || !el.isConnected) return tip.remove();
    tip.animate([{ transform: 'none', opacity: 1 }, { transform: from, opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.then(() => tip.remove());
  };
  const timer = setTimeout(close, 8000);
  setTimeout(() => document.addEventListener('pointerdown', close, true));
  addEventListener('hashchange', close);
}

// Tapping a letter inside a joined word: the letters are only as wide as
// their glyphs (a joined ا is a sliver beside ب), so a tap anywhere on the
// word (not far off to its side) goes to the letter whose centre is
// nearest, among those matching `sel`.
export function nearestLetter(ev, faEl, sel = '.l') {
  const t = faEl.getBoundingClientRect(), m = t.height * 0.15;
  if (ev.clientY < t.top || ev.clientY > t.bottom || ev.clientX < t.left - m || ev.clientX > t.right + m) return null;
  let best = null, bd = Infinity;
  for (const span of faEl.querySelectorAll(sel)) {
    const b = span.getBoundingClientRect(), d = Math.abs(ev.clientX - (b.left + b.right) / 2);
    if (d < bd) { bd = d; best = span; }
  }
  return best;
}

// The soft box behind the letter a click would pick (.pick): it fits the
// word's ink, so --ink-up / --ink-down (em above / below the baseline) and
// the font's em box (--em-up / --em-down, which a span's box is) are
// measured once per word.
export function fitPickBox(faEl) {
  if (faEl.dataset.inked) return;
  try {
    const cs = getComputedStyle(faEl), g = document.createElement('canvas').getContext('2d');
    g.font = cs.font;
    const fs = parseFloat(cs.fontSize), m = g.measureText(faEl.textContent);
    const set = (k, v) => faEl.style.setProperty(k, v.toFixed(3));
    set('--ink-up', Math.max(0.45, m.actualBoundingBoxAscent / fs));
    set('--ink-down', Math.max(0.2, m.actualBoundingBoxDescent / fs));
    set('--em-up', m.fontBoundingBoxAscent / fs);
    set('--em-down', m.fontBoundingBoxDescent / fs);
    faEl.dataset.inked = '1';
  } catch { /* the CSS defaults */ }
}

// Both, for one word: clicks go to the nearest `sel` letter (onPick), and
// with a mouse the one a click would pick shows its box.  The word's
// letters may be redrawn (Dots does).  Listens on `on` (the word's block,
// so a click just beside the word counts too).
export function pickLetters(faEl, sel, onPick, on = faEl) {
  let hovered = null;
  const hover = span => {
    if (span === hovered && span?.isConnected) return;
    hovered?.classList.remove('pick'); hovered = span; span?.classList.add('pick');
  };
  on.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') { fitPickBox(faEl); hover(nearestLetter(ev, faEl, sel)); } });
  on.addEventListener('pointerleave', () => hover(null));
  on.addEventListener('click', ev => { const span = nearestLetter(ev, faEl, sel); if (span) { hover(null); onPick(span, ev); } });
}

// Write els in, one after another, from `start` ms; returns when (ms) the
// last is done, so the next card can follow.
export function writeIn(els, start = 300) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !els[0]?.animate) return start;
  let t = start;
  els.forEach((el, i) => {
    const text = el.textContent, body = dotless(text), dur = i ? 450 : 900;
    el.style.display = 'inline-block';
    el.textContent = body;
    // From the right edge to the left (overhanging a little on every side,
    // so nothing of the glyph is cut once it's all in).
    el.animate([{ clipPath: 'inset(-50% -30% -50% 100%)' }, { clipPath: 'inset(-50% -30% -50% -30%)' }],
      { duration: dur, delay: t, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'backwards' })
      .finished.then(() => setTimeout(() => { el.textContent = text; }, 120), () => { el.textContent = text; });
    t += dur + (i ? 200 : 350);
  });
  return t;
}

// drill: a drill (#/practice/<type>) has nothing to finish: leaving never
// asks, and each right answer's XP is saved as it comes (finishing adds
// the 10).
export function runLesson(root, profile, exercises, { title, onDone, onQuit, drill = false }) {
  const st = profile.settings;
  const V = vowelsOn(profile);
  const faW = (f, cls) => fa(WORD_BY_FA[f] ? shown(WORD_BY_FA[f], V) : f, cls);
  const L = w => shownLetters(w, V);
  const queue = lessonQueue(exercises);
  const total = exercises.filter(e => e.type !== 'intro').length;
  let done = 0, correct = 0, mistakes = 0;
  let run = 0; // right answers in a row
  const missed = new Set();
  const retried = new Set();
  // (Fetched ahead, so a tap on the picture says it at once: wireHear.)
  prefetch(exercises.filter(e => e.type === 'build' || e.type === 'spell').map(e => e.word).filter(canSay));

  root.innerHTML = `
    <div class="lesson">
      <div class="lesson-top">
        <button class="icon-btn quit"></button>
        <div class="bar"><div class="fill"></div></div>
      </div>
      <div class="stage"></div>
      <div class="feedback" hidden></div>
    </div>`;
  const stage = $('.stage', root);
  const fb = $('.feedback', root);
  let stopListening = null; // (a read-aloud's microphone, while it's on)
  $('.quit', root).onclick = async () => {
    if (!drill && done > 0 && queue.length && !await leaveLesson()) return;
    stopListening?.();
    onQuit();
  };
  // For scripts/playtest.mjs only (never set in the app): answer the
  // current exercise right or wrong without solving it.
  if (globalThis.__eneriTest) root._answer = ok => { if (fb.hidden && root._current) answer(root._current, ok, null); };
  // For the Android back button: is there unfinished work to lose?
  root._inProgress = () => !drill && done > 0 && queue.length > 0 && !$('.done-screen', root);

  // Leaving: a back chevron while nothing would be lost (the intro, or no
  // answer yet); once there is, a × (and leaving asks first).
  const QUIT_X = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const QUIT_BACK = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const quitIcon = () => {
    const b = $('.quit', root), x = !drill && done > 0 && queue.length > 0;
    if (b && b.dataset.x !== String(x)) { b.innerHTML = x ? QUIT_X : QUIT_BACK; b.dataset.x = x; }
  };
  quitIcon();

  function progress() {
    $('.fill', root).style.width = `${Math.round(100 * done / Math.max(1, total))}%`;
    quitIcon();
  }

  function next() {
    stopListening?.(); stopListening = null;
    fb.hidden = true;
    fb.className = 'feedback';
    progress();
    const e = queue.next();
    root.dataset.remaining = queue.length;
    if (!e) return finish();
    render(e);
    if (globalThis.__eneriTest) root._current = e;
  }

  // pass: moved on without a verdict (a read-aloud the cat couldn't make
  // out: practice, and a child's voice may be harder for it than the
  // reading): not right or wrong, the word just shown and said.
  // almost: put right after a wrong try on the way (a wrong tile while
  // spelling): a mistake, as any, but its bonk was then.
  function answer(e, ok, shownAnswer, picked, { pass = false, almost = false } = {}) {
    const w = e.word && WORD_BY_FA[e.word];
    if (!pass) store.update(p => store.recordAnswer(p, e.word, ok));
    if (pass) {
      done++; // (no sound, no score)
    } else if (ok) {
      run++;
      if (!e.extra) { done++; correct++; }
      if (drill && !e.extra) store.update(p => { store.addXP(p, 1); store.markActive(p); });
      sound.ding();
    } else {
      if (!almost) sound.bonk();
      if (e.word && WORD_BY_FA[e.word]) missed.add(e.word);
      run = 0;
      // (An extra, only there to keep two others apart, costs nothing.)
      if (!e.extra) {
        mistakes++;
        if (!retried.has(e)) { retried.add(e); queue.again(e); } else done++;
      }
    }
    progress();
    fb.hidden = false;
    fb.classList.add(pass ? 'pass' : ok ? 'good' : 'bad');
    // (Fill in the blank shows the sentence's English already.)
    let sentenceLine = e.type === 'read' && st.english ? `<div class="fb-sentence">${esc(e.en)}</div>` : '';
    if (e.type === 'odd') {
      const cat = CATEGORIES.find(c => c.key === e.cat);
      const words = e.choices.filter(c => c !== e.word).map(c => `${fa(c)} ${WORD_BY_FA[c].pic ?? ''}`).join(' · ');
      // "🫀 Body: دندان 🦷 · بدن" (a label: right for any category's name).
      sentenceLine = `<div class="fb-sentence">${cat.emoji} ${st.english ? `${esc(cat.en)}: ${words}` : words}</div>`;
    }
    if (!ok) sentenceLine += confusionHTML(e.word ?? e.letter, picked);
    const wordLine = w ? `${faW(w.fa)} ${w.pic ?? ''} <span class="en">${esc(w.en)}</span> ${st.pinglish ? `<span class="pg">${esc(w.pg)}</span>` : ''}` : '';
    // When the answer is the word itself (or its picture), one line says both:
    // "Answer: قاضی 🧑‍⚖️ judge", not the answer and then the word again.
    const answerIsWord = !ok && w && [faW(w.fa), fa(w.fa), w.emoji].includes(shownAnswer);
    const answerLine = !ok && shownAnswer
      ? `<div${answerIsWord ? ' class="fb-word"' : ''}>${tr('Answer: {answer}', { answer: answerIsWord ? wordLine : shownAnswer })}</div>` : '';
    // Right, on an exercise about one letter: its name and sound, so they
    // stick ("آ با کُلاه aa baa kolaah · says aa"; the letter itself is
    // there already, marked green).
    const L1 = e.letter ?? (e.type === 'find' ? e.target?.[0] : null) ?? (e.type === 'trace' && !e.word && [...e.text].length === 1 ? e.text : null);
    const li = ok && L1 && LETTERS[L1];
    const letterLine = li ? `<div class="fb-word fb-letter">${fa(li.name)} <span class="pg">${esc(li.pg)}</span> · ${tr('says <b>{sound}</b>', { sound: esc(li.sound) })}</div>` : '';
    const extra = sentenceLine + letterLine + (w && !answerIsWord ? `<div class="fb-word">${wordLine}</div>` : '');
    // Every 5 right in a row, the cat does a flip and the praise gets bigger.
    const hot = ok && !pass && run % 5 === 0;
    if (hot && !store.isBoring(profile)) { sound.meow({ delay: 0.15, pitch: 1.1 }); cheer(profile.avatar); }
    fb.classList.toggle('hot', hot);
    fb.innerHTML = `
      ${store.isBoring(profile) ? `<span class="fb-mark" aria-hidden="true">${pass ? '→' : ok ? '✓' : '✗'}</span>` : `<img class="fb-cat${ok ? '' : ' hmm'}" src="icons/cat.svg?v=799ddd03e9" alt="" width="56" height="56">`}
      <div class="fb-text">
        <strong>${pass ? tr('Let’s go on') : almost ? tr('Almost!') : hot ? `${tr('{n} in a row!', { n: run })} <span lang="fa" dir="rtl">آفرین!</span>` : ok ? pick([tr('Nice!'), tr('Great!'), '<span lang="fa" dir="rtl">آفرین!</span>', tr('Correct!'), '<span lang="fa" dir="rtl">عالی!</span>']) : tr('Not quite')}</strong>
        ${answerLine}
        ${extra}
      </div>
      <button class="btn primary continue">${tr('Continue')}</button>`;
    const btn = $('.continue', fb);
    btn.focus();
    btn.onclick = next;
    // The word, said aloud once it's been answered (after the ding: not
    // before, it would give the answer away; but in spelling it wouldn't:
    // wireHear); a tap on it (in the panel, or the exercise's own big word)
    // says it again.
    // (Not the tap that answered, though: in "Tap every ب", the last letter
    // found is a tap on the word, whose click comes just after this; and
    // once a tap has said it, the timer doesn't start it again over itself.)
    const at = performance.now();
    let said = false;
    const again = () => { said = true; say(w.fa); };
    if (w) setTimeout(() => { if (!fb.hidden && !said) say(w.fa); }, hot ? 700 : 380);
    fb.onclick = w ? ev => { if (ev.target.closest('.fb-word .fa')) again(); } : null;
    stage.onclick = w ? ev => { if (!fb.hidden && performance.now() - at > 500 && ev.target.closest('.big-word')) again(); } : null;
    // The panel sticks to the bottom of the screen: if it covers the answer
    // it marks (green, or the red pick), scroll just enough to show it.
    // (Once it has slid in: measured mid-slide, it's lower than it ends up.)
    requestAnimationFrame(() => Promise.all(fb.getAnimations().map(a => a.finished)).catch(() => {}).then(() => {
      if (fb.hidden) return;
      const marked = $$('.right, .wrong', stage);
      if (!marked.length) return;
      const over = Math.max(...marked.map(el => el.getBoundingClientRect().bottom)) - fb.getBoundingClientRect().top + 10;
      if (over > 0) scrollBy({ top: over, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }));
  }

  function finish() {
    const xp = 10 + correct;
    store.update(p => { store.addXP(p, drill ? 10 : xp); store.markActive(p); });
    const seen = [...new Set(exercises.flatMap(e => [e.word, ...(e.words ?? [])]).filter(f => f && WORD_BY_FA[f]))];
    onDone({ correct, mistakes, total, xp, words: seen.map(f => WORD_BY_FA[f]), missed: [...missed], vowels: V });
  }

  function choiceButtons(choices, render, onPick) {
    return choices.map((c, i) => `<button class="choice" data-i="${i}">${render(c)}</button>`).join('');
  }

  function wireChoices(e, choices, isRight, answerHTML) {
    $$('.choice', stage).forEach(b => {
      b.onclick = () => {
        if (!fb.hidden) return;
        const c = choices[+b.dataset.i];
        const ok = isRight(c);
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) $$('.choice', stage).forEach(x => { if (isRight(choices[+x.dataset.i])) x.classList.add('right'); });
        answer(e, ok, answerHTML, c);
      };
    });
  }

  // Spelling: a tap on the picture says the word.  Which word it is isn't
  // the question there (a picture can be unclear, or its Persian word not
  // known), and the sound doesn't say which letters write it.
  function wireHear(w) {
    const b = $('.prompt.hear', stage);
    if (b) b.onclick = () => say(w.fa);
  }

  function render(e) {
    stage._key = null;
    const w = e.word ? WORD_BY_FA[e.word] : null;
    switch (e.type) {
      case 'intro': return renderIntro(e);
      case 'digits-intro': {
        stage.innerHTML = `
          <h2 class="q">${tr('Persian numbers')}</h2>
          <div class="digit-row" dir="ltr">${[...DIGITS].map((d, i) => `<div><span class="fa big-digit">${d}</span><small>${i}</small></div>`).join('')}</div>
          <p class="note">${tr('Persian digits are written left to right, like English ones, even inside right-to-left text: {year} is 2026. Watch out: {four} is 4, {five} is 5 and {six} is 6.', { year: fa('۲۰۲۶'), four: fa('۴'), five: fa('۵'), six: fa('۶') })}</p>
          <div class="start-bar"><button class="btn primary start">${tr('Start')}</button></div>`;
        $('.start', stage).onclick = next;
        $('.start', stage).focus();
        return;
      }
      case 'digit-count': {
        stage.innerHTML = `
          <h2 class="q">${tr('How many?')}</h2>
          <div class="count-things" style="--n: ${e.n}">${e.thing.repeat(e.n)}</div>
          <div class="choices letters">${choiceButtons(e.choices, c => `<span class="fa big-digit">${toFa(c)}</span>`)}</div>`;
        wireChoices(e, e.choices, c => c === e.n, `<span class="fa">${toFa(e.n)}</span>`);
        return;
      }
      case 'digit-latin': {
        stage.innerHTML = `
          <h2 class="q">${tr('Which number is this?')}</h2>
          <div class="big-letter"><span class="fa big-digit">${toFa(e.n)}</span></div>
          <div class="choices letters">${choiceButtons(e.choices, c => `<span class="big-pg">${c}</span>`)}</div>`;
        wireChoices(e, e.choices, c => c === e.n, String(e.n));
        return;
      }
      case 'digit-word': {
        stage.innerHTML = `
          <h2 class="q">${tr('Which digit says this?')}</h2>
          <div class="big-word">${fa(e.word)}</div>
          <div class="choices letters">${choiceButtons(e.choices, c => `<span class="fa big-digit">${toFa(c)}</span>`)}</div>`;
        wireChoices(e, e.choices, c => c === e.n, `<span class="fa">${toFa(e.n)}</span>`);
        return;
      }
      case 'shape': {
        const f = forms(e.letter);
        stage.innerHTML = `
          <h2 class="q">${tr('Which shape does {letter} have in this word?', { letter: fa(e.letter) })}</h2>
          <div class="big-word"><span class="fa" lang="fa" dir="rtl">${wordHTML(L(w), { cls: i => i === e.index ? 'hl' : '' })}</span></div>
          <div class="choices letters">${choiceButtons(e.choices, c => `${fa(f[c])}<small class="form-name">${FORM_NAME[c]}</small>`)}</div>`;
        wireChoices(e, e.choices, c => c === e.answer, fa(f[e.answer]));
        return;
      }
      case 'sound': {
        const shownPrompt = w.emoji || st.english ? promptHTML(w, { ...st, pinglish: false }) : '';
        stage.innerHTML = `
          <h2 class="q">${tr('How does the colored {letter} sound in this word?', { letter: fa(e.letter) })}</h2>
          <div class="big-word"><span class="fa" lang="fa" dir="rtl">${wordHTML(L(w), { cls: i => i === e.index ? 'hl' : '' })}</span></div>
          ${shownPrompt}
          <div class="choices vowels">${choiceButtons(e.choices, c => `<span class="pg big-pg">${esc(c)}</span>`)}</div>`;
        wireChoices(e, e.choices, c => c === e.answer, `<span class="pg">${esc(e.answer)}</span>`);
        return;
      }
      case 'vowel': {
        const shownPrompt = w.emoji || st.english ? promptHTML(w, { ...st, pinglish: false }) : '';
        const vl = w.vletters ?? L(w);
        stage.innerHTML = `
          <h2 class="q">${tr('Which short vowel comes after the colored letter?')}</h2>
          <div class="big-word"><span class="fa" lang="fa" dir="rtl">${wordHTML(vl, { cls: i => i === e.index ? 'hl' : '' })}</span></div>
          ${shownPrompt}
          <div class="choices vowels">${choiceButtons(e.choices, c => `<span class="pg big-pg">${esc(c)}</span>`)}</div>`;
        wireChoices(e, e.choices, c => c === e.answer, `<span class="pg">${esc(e.answer)}</span>`);
        return;
      }
      case 'font': {
        stage.innerHTML = `
          <h2 class="q">${tr('Find the same word in a different font')}</h2>
          <div class="big-word">${fa(e.word, 'ff-naskh')}</div>
          <p class="hint">${tr('Persian looks different on signs, phones and in books.')}</p>
          <div class="choices words odd3">${choiceButtons(e.choices, c => fa(c, e.fonts[e.choices.indexOf(c)]))}</div>`;
        wireChoices(e, e.choices, c => c === e.word, fa(e.word, 'ff-vazir'));
        return;
      }
      case 'spell': {
        stage.innerHTML = `
          <h2 class="q">${tr('Which spelling is right?')}</h2>
          ${promptHTML(w, { ...st, pinglish: false }, { hear: true })}
          <p class="hint">${tr('They all sound the same. Only one is spelled correctly.')}</p>
          <div class="choices words ${e.choices.length === 3 ? 'odd3' : ''}">${choiceButtons(e.choices, c => fa(c))}</div>`;
        wireChoices(e, e.choices, c => c === e.word, fa(e.word));
        wireHear(w);
        return;
      }
      case 'odd': {
        stage.innerHTML = `
          <h2 class="q">${tr('Which word doesn’t belong?')}</h2>
          <p class="hint">${tr('Two of these go together. Tap the <b>one</b> that doesn’t.')}</p>
          <div class="choices words odd3">${choiceButtons(e.choices, c => faW(c))}</div>`;
        wireChoices(e, e.choices, c => c === e.word, faW(e.word));
        return;
      }
      case 'form': {
        stage.innerHTML = `
          <h2 class="q">${tr('Which letter is this?')}</h2>
          <div class="big-letter">${fa(forms(e.letter)[e.pos])}</div>
          <p class="hint">${POS_HINT[e.pos]}</p>
          <div class="choices letters">${choiceButtons(e.choices, l => fa(l))}</div>`;
        wireChoices(e, e.choices, c => c === e.letter, fa(e.letter));
        return;
      }
      case 'find': return renderFind(e, w);
      case 'pic2word': {
        stage.innerHTML = `
          <h2 class="q">${tr('Which word is this?')}</h2>
          ${promptHTML(w, st)}
          <div class="choices words">${choiceButtons(e.choices, c => faW(c))}</div>`;
        wireChoices(e, e.choices, c => c === e.word, faW(e.word));
        return;
      }
      case 'word2pic': {
        stage.innerHTML = `
          <h2 class="q">${tr('Read the word. Which picture is it?')}</h2>
          <div class="big-word">${faW(e.word)}</div>
          <div class="choices pics">${choiceButtons(e.choices, c => `<span class="emoji">${WORD_BY_FA[c].emoji}</span>`)}</div>`;
        wireChoices(e, e.choices, c => c === e.word, w.emoji);
        return;
      }
      case 'pg2word': {
        stage.innerHTML = `
          <h2 class="q">${tr('Which word says this?')}</h2>
          <div class="prompt"><div class="pg big">${esc(w.pg)}</div></div>
          <div class="choices words">${choiceButtons(e.choices, c => faW(c))}</div>`;
        wireChoices(e, e.choices, c => c === e.word, faW(e.word));
        return;
      }
      case 'build': return renderBuild(e, w);
      case 'order': return renderOrder(e);
      case 'trace': return renderTrace(e, w);
      case 'say': return renderSay(e, w);
      case 'pairs': return renderPairs(e);
      case 'read': {
        stage.innerHTML = `
          <h2 class="q">${tr('Read the sentence. Which picture shows it?')}</h2>
          <div class="sentence">${fa(shownSentence(e.sentence, V))}</div>
          <div class="choices pics">${choiceButtons(e.choices, c => `<span class="emoji">${WORD_BY_FA[c].emoji}</span>`)}</div>`;
        wireChoices(e, e.choices, c => c === e.word, WORD_BY_FA[e.word].emoji);
        return;
      }
      case 'blank': {
        const blanked = shownSentence(e.sentence.replace(e.word, '＿＿＿'), V);
        stage.innerHTML = `
          <h2 class="q">${tr('Fill in the blank')}</h2>
          ${promptHTML(w, { ...st, pinglish: false })}
          <div class="sentence">${fa(blanked)}</div>
          ${st.english ? `<p class="hint">${esc(e.en)}</p>` : ''}
          <div class="choices words">${choiceButtons(e.choices, c => faW(c))}</div>`;
        wireChoices(e, e.choices, c => c === e.word, faW(e.word));
        return;
      }
    }
  }

  // What the cat gets when this lesson's done (its first time): the cat,
  // dressed as it is, still (not the windowsill's: no surprises here,
  // Start is the thing), and the thing, a silhouette, in a bubble: the
  // present on the sill promised it.
  function giftHTML(unit) {
    const gift = !store.isBoring(profile) && ITEMS.find(i => i.unit === unit && !has(profile, i));
    if (!gift) return '';
    return `<div class="intro-gift">
      <button type="button" class="intro-gift-cat" aria-label="${esc(tr('A present for the cat'))}">${catHTML(profile)}</button>
      <div class="cat-say intro-gift-say">${itemSVG(gift)}<p>${tr('Finish this lesson and it’s mine!')}</p></div>
    </div>`;
  }

  function renderIntro(e) {
    const u = UNITS[e.unit];
    const pool = wordsUpTo(e.unit);
    const examples = pool.filter(w => w.unit === e.unit).concat(pool.filter(w => w.unit < e.unit && hasLetter(w, u.letters))).slice(0, 4);
    // The lesson's words' recordings, fetched now: for the recap's taps,
    // and offline later.
    prefetch([...examples, ...pool.filter(w => w.unit === e.unit)].map(w => w.fa));
    stage.innerHTML = `
      <div class="strip" dir="rtl">
        ${UNITS.slice(0, Math.min(UNITS.length, e.unit + 2)).map((uu, k) => uu.letters.map(l =>
          `<span class="fa ${k < e.unit ? 'learned' : k === e.unit ? 'current' : 'upnext'}" lang="fa" tabindex="0" data-l="${esc(l)}">${esc(roundHe(l))}</span>`).join(' ')).join(' ')}
      </div>
      ${e.unit === 0 ? `<p class="note first-note">${tr('Persian is read from right to left, and most letters change shape when they join other letters. Each card shows a letter’s shapes. The short vowels a, e and o are usually not written; beginners’ books show them as small marks (from lesson 3).')}</p>` : ''}
      <div class="intro-letters">
        ${u.letters.map(l => {
          const f = forms(l);
          const info = LETTERS[l];
          return `<div class="intro-card"><div class="intro-in">
            <div class="intro-big">${fa(l)}</div>
            <div class="intro-name">${fa(info.name)} <span class="pg">${esc(info.pg)}</span></div>
            <div class="intro-sound">${tr('says <b>{sound}</b>', { sound: esc(info.sound) })}</div>
            <div class="intro-forms" ${Object.keys(f).length < 1 ? 'hidden' : ''}>
              ${['final', 'medial', 'initial', 'isolated'].filter(p => f[p]).map(p => `<div><span class="fa form">${esc(roundHe(f[p]))}</span><small>${FORM_NAME[p]}</small></div>`).join('')}
            </div>
            ${info.about ? `<div class="intro-about" dir="ltr">${faRuns(info.about)}</div>` : ''}
            ${whereHTML(info, knownLetters(e.unit + 1))}
          </div></div>`;
        }).join('')}
        ${(u.marks ?? []).map(m => markCardHTML(m)).join('')}
      </div>
      ${e.unit === VOWEL_FADE_UNIT && (st.vowels ?? 'auto') === 'auto' ? `<p class="note">${tr('From this lesson on, words are written without the vowel marks, as in everyday Persian.')}</p>` : ''}
      <p class="note">${faRuns(u.note)}</p>
      <div class="examples">
        ${examples.map(w => `<div class="example" data-en="${esc(w.en)}" data-pg="${esc(w.pg)}">
          <span class="fa" lang="fa" dir="rtl">${wordHTML(L(w), { cls: i => u.letters.includes([...w.letters[i]][0]) ? 'hl' : '' })}</span>
          ${w.pic ? `<span class="emoji">${w.pic}</span>` : ''}
          ${st.english ? `<span class="en">${esc(w.en)}</span>` : ''}
          ${st.pinglish ? `<span class="pg">${esc(w.pg)}</span>` : ''}
        </div>`).join('')}
      </div>
      ${profile.heardWord ? '' : `<p class="hint tap-hint">${tr('Tap a word to hear it and see what it means.')}</p>`}
      ${giftHTML(e.unit)}
      <div class="start-bar"><button class="btn primary start">${tr('Start')}</button></div>`;
    // The cat, waiting for what this lesson brings it: a tap, a meow.
    const gc = $('.intro-gift-cat', stage);
    if (gc) fitItems($('.intro-gift', stage));
    if (gc) gc.onclick = () => { sound.meow(); gc.classList.remove('hop'); void gc.offsetWidth; gc.classList.add('hop'); };
    // Tap a letter in the strip: a bubble with its name and sound.
    $$('.strip [data-l]', stage).forEach(el => {
      el.onclick = () => letterTip(el);
      el.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); letterTip(el); } };
    });
    // One card comes in, its big letter writes itself, then its forms,
    // right to left; then the next card (they read right to left too).
    let t = 0;
    $$('.intro-card', stage).forEach(c => {
      c.style.animationDelay = `${t}ms`;
      t = writeIn([$('.intro-big .fa', c), ...[...$$('.intro-forms:not([hidden]) .form', c)].reverse()].filter(Boolean), t + 450);
    });
    $('.start', stage).onclick = next;
    $('.start', stage).focus({ preventScroll: true }); // (open at the top, not scrolled down to it)
  }

  function renderFind(e, w) {
    const targets = w.letters.map((l, i) => e.target.includes([...l][0]) ? i : -1).filter(i => i >= 0);
    const found = new Set();
    let wrong = false;
    // The target letter sits in a tile, so a lone ا reads as a letter and
    // not as a stray stroke in the sentence.
    const chip = t => `<span class="find-target">${fa(t)}</span>`;
    const name = fmtList(e.target.map(chip), 'disjunction');
    stage.innerHTML = `
      <h2 class="q find-q">${tr('Tap every {letter} in this word', { letter: name })}</h2>
      <div class="big-word find">
        <span class="fa" lang="fa" dir="rtl">${wordHTML(L(w), { attrs: i => `data-i="${i}" tabindex="0"` })}</span>
      </div>
      <p class="find-count"><span class="find-pips">${targets.map(() => '<i></i>').join('')}</span><span></span></p>
      ${w.emoji || st.english ? promptHTML(w, st, { hidePg: false }) : ''}`;
    $$('.find-target .fa', stage).forEach(fitPickBox); // (so each letter's ink is centred in its tile: CSS)
    const pips = $$('.find-pips i', stage);
    const paintCount = () => {
      pips.forEach((p, k) => p.classList.toggle('on', k < found.size));
      $('.find-count > span:last-child', stage).textContent = tr('{n} of {total} found', { n: found.size, total: targets.length });
    };
    paintCount();
    // Letters are as wide as their glyphs (a joined ا is a sliver beside
    // ب), so a tap anywhere on the word picks the letter whose centre is
    // nearest, and with a mouse the one it would pick is tinted.
    const letters = $$('.l', stage), word = $('.big-word.find', stage);
    pickLetters($('.fa', word), '.l', span => span._tap(), word);
    fitPickBox($('.fa', word)); // (the found / wrong boxes show without a hover)
    letters.forEach(span => {
      const tap = () => {
        if (!fb.hidden) return;
        const i = +span.dataset.i;
        if (targets.includes(i)) {
          span.classList.add('hl');
          found.add(i);
          paintCount();
          if (found.size === targets.length) answer(e, !wrong, null);
        } else {
          wrong = true;
          // The wrong letter stays red, so "Not quite" at the end can be
          // traced back to it; only the shake is momentary.
          span.classList.add('miss', 'shake');
          setTimeout(() => span.classList.remove('shake'), 500);
        }
      };
      span._tap = tap;
      span.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tap(); } };
    });
  }

  function renderBuild(e, w) {
    const used = [];
    let fresh = false;
    stage.innerHTML = `
      <h2 class="q">${tr('Spell the word')}</h2>
      ${promptHTML(w, st, { hear: true })}
      <div class="build-out big-word"><span class="fa" lang="fa" dir="rtl"></span><span class="caret"></span></div>
      <div class="slots" dir="rtl">${w.letters.map(() => '<span class="slot"></span>').join('')}</div>
      <div class="tiles" dir="rtl">${e.tiles.map((t, i) => `<button class="tile" data-i="${i}">${fa(t)}</button>`).join('')}</div>
      <div class="row"><button class="btn back">${tr('Undo ⌦')}</button></div>`;
    wireHear(w);
    const out = $('.build-out .fa', stage);
    const slots = $$('.slot', stage);
    const tiles = $$('.tile', stage);
    function paint() {
      const letters = used.map(i => e.tiles[i]);
      // The letter just put lights up, in the word as it joins (بـ in باد):
      // its shape there, tied to the tile's.
      out.innerHTML = letters.length ? wordHTML(letters, { cls: i => (i === letters.length - 1 && fresh ? 'l-new' : '') }) : '';
      fresh = false;
      slots.forEach((s, i) => { s.textContent = letters[i] ?? ''; s.classList.toggle('filled', i < letters.length); });
      tiles.forEach((t, i) => { t.disabled = used.includes(i); });
    }
    // Each letter checked as it's put: a wrong one shakes and stays out
    // (where it went wrong, then and there); the word is always finished
    // right, but a wrong try on the way is a mistake (it comes back).
    let wrong = 0;
    function add(i) {
      if (!fb.hidden || used.includes(i) || used.length >= w.letters.length) return;
      if (e.tiles[i] !== w.letters[used.length]) {
        wrong++;
        sound.bonk();
        tiles[i].classList.remove('shake'); void tiles[i].offsetWidth; tiles[i].classList.add('shake');
        return;
      }
      used.push(i);
      fresh = true;
      paint();
      if (used.length === w.letters.length) {
        out.parentElement.classList.add('right');
        // Done: nothing left to undo or take (the spare tiles too).
        $('.back', stage).disabled = true;
        tiles.forEach(t => { t.disabled = true; });
        answer(e, !wrong, null, null, { almost: wrong > 0 }); // (no “Answer:”: it's there, just built)
      }
    }
    tiles.forEach(t => { t.onclick = () => add(+t.dataset.i); });
    $('.back', stage).onclick = () => { if (fb.hidden) { used.pop(); paint(); } };
    // Physical keyboard: type the letter to take a matching tile.
    stage._key = ch => {
      const i = e.tiles.findIndex((t, j) => !used.includes(j) && [...t][0] === ch);
      if (i >= 0) add(i);
    };
    stage._back = () => { if (fb.hidden) { used.pop(); paint(); } };
  }

  function renderTrace(e, w) {
    let fails = 0;
    stage.innerHTML = `
      <h2 class="q">${tr('Trace {text}', { text: fa(e.text) })}</h2>
      ${w ? promptHTML(w, st) : ''}
      <p class="hint">${tr('Persian is written right to left: start on the right. Add the dots last.')}</p>
      <div class="trace-host"></div>`;
    mountTrace($('.trace-host', stage), e.text, {
      fitScreen: true,
      guide: e.guide,
      onResult: (ok, sc) => {
        if (!fb.hidden) return;
        if (ok) return answer(e, true, null);
        fails++;
        if (fails < 3) {
          toast(sc?.message || tr('Try to follow the shape'));
          return;
        }
        // Practice, not a test: move on without repeating it.
        retried.add(e);
        answer(e, false, null);
      },
    });
  }

  // Read it aloud: the word alone (no picture or meaning: those would
  // give it away), a tap, and the cat listens (js/listen.js).  Heard right:
  // right.  Heard as another word: "the cat heard …", try again; after
  // three tries, on without a verdict (answer's pass).  Never "wrong":
  // the listening may be what's wrong.
  function renderSay(e, w) {
    let tries = 0, cur = null;
    stage.innerHTML = `
      <h2 class="q">${tr('Read it aloud')}</h2>
      <div class="big-word say-word">${faW(w.fa)}</div>
      <button class="btn primary say-btn" disabled><span class="mic" aria-hidden="true">🎙</span> <span class="say-label">${tr('Getting ready…')}</span></button>
      <p class="say-note" aria-live="polite"></p>
      <button class="btn small say-skip">${tr('Can’t speak now')}</button>`;
    const btn = $('.say-btn', stage), note = $('.say-note', stage), label = $('.say-label', stage);
    const idle = () => { btn.classList.remove('on', 'live'); label.textContent = tr('Tap, then read'); btn.style.removeProperty('--level'); };
    // It can't listen after all: on, without a verdict (and no more
    // read-alouds for a while).
    const cant = why => {
      cur = null; idle();
      if (!stage.contains(btn) || !fb.hidden) return;
      listen.pause();
      note.textContent = why;
      setTimeout(() => { if (stage.contains(btn) && fb.hidden) answer(e, true, null, null, { pass: true }); }, 1400);
    };
    // The model first (from this device's storage: a moment), so the
    // microphone is on soon after it's tapped.  Only then does the button
    // look it (live): what's read before that is lost.
    const B = store.isBoring(profile);
    listen.load().then(() => { btn.disabled = false; idle(); }, () => cant(B ? tr('Can’t listen right now.') : tr('The cat can’t listen right now.')));
    stopListening = () => cur?.stop();
    btn.onclick = async () => {
      if (cur) return btn.classList.contains('live') ? cur.stop() : null; // (done reading; or the microphone isn't on yet)
      if (!fb.hidden) return;
      btn.classList.add('on'); label.textContent = tr('Getting ready…'); note.textContent = '';
      cur = listen.listen({ onStart: () => { btn.classList.add('live'); label.textContent = tr('Listening…'); }, onLevel: v => btn.style.setProperty('--level', v.toFixed(2)) });
      let heard;
      try { heard = await cur.done; } catch { return cant(tr('The microphone isn’t working.')); }
      cur = null;
      if (!stage.contains(btn) || !fb.hidden) return;
      idle();
      if (heard === listen.bare(e.word)) return answer(e, true, null);
      if (++tries >= 3) return answer(e, true, null, null, { pass: true });
      note.innerHTML = heard ? (B ? tr('Heard {word}. Try again!', { word: fa(heard) }) : tr('The cat heard {word}. Try again!', { word: fa(heard) }))
        : heard === '' ? (B ? tr('Didn’t catch that. Try again!') : tr('The cat didn’t catch that. Try again!'))
        : B ? tr('Didn’t hear anything. Try again, a little louder!') : tr('The cat didn’t hear anything. Try again, a little louder!');
    };
    // Not now: this one and the lesson's other read-alouds go (and none
    // come for a while: listen.pause).
    $('.say-skip', stage).onclick = () => {
      if (!fb.hidden) return;
      listen.pause();
      done += queue.without('say') + 1;
      next();
    };
  }

  function renderOrder(e) {
    const used = [];
    stage.innerHTML = `
      <h2 class="q">${tr('Put the words in order')}</h2>
      <div class="prompt"><div class="en big-en">${tr('“{sentence}”', { sentence: esc(e.en) })}</div></div>
      <div class="order-out" dir="rtl"></div>
      <div class="tiles order-tiles" dir="rtl">${e.tiles.map((t, i) => `<button class="tile wtile" data-i="${i}">${faW(t)}</button>`).join('')}</div>
      <div class="row"><button class="btn back">${tr('Undo ⌦')}</button></div>`;
    const out = $('.order-out', stage);
    const tiles = $$('.wtile', stage);
    function paint() {
      out.innerHTML = used.map(i => `<span class="oword">${faW(e.tiles[i])}</span>`).join('') || `<span class="hint" dir="ltr">${tr('Tap the words, right to left.')}</span>`;
      tiles.forEach((t, i) => { t.disabled = used.includes(i); });
    }
    tiles.forEach(t => t.onclick = () => {
      if (!fb.hidden || used.includes(+t.dataset.i)) return;
      used.push(+t.dataset.i);
      paint();
      if (used.length === e.tiles.length) {
        const ok = used.map(i => e.tiles[i]).join(' ') === e.words.join(' ');
        out.classList.add(ok ? 'right' : 'wrong');
        $('.back', stage).disabled = true; // (checked: nothing left to undo)
        answer(e, ok, fa(e.sentence));
      }
    });
    $('.back', stage).onclick = () => { if (fb.hidden) { used.pop(); paint(); } };
    paint();
  }

  function renderPairs(e) {
    const words = e.words.map(f => WORD_BY_FA[f]);
    const left = shuffle(words), right = shuffle(words);
    let sel = null, wrong = false, matched = 0;
    stage.innerHTML = `
      <h2 class="q">${tr('Match the pairs')}</h2>
      <div class="pairs">
        <div class="col">${left.map(w => `<button class="pair" data-side="w" data-fa="${esc(w.fa)}">${faW(w.fa)}</button>`).join('')}</div>
        <div class="col">${right.map(w => `<button class="pair" data-side="p" data-fa="${esc(w.fa)}"><span class="emoji">${w.emoji}</span></button>`).join('')}</div>
      </div>`;
    $$('.pair', stage).forEach(b => {
      b.onclick = () => {
        if (b.classList.contains('done')) return;
        if (!sel || sel.dataset.side === b.dataset.side) {
          if (sel) sel.classList.remove('sel');
          sel = b; b.classList.add('sel');
          return;
        }
        if (sel.dataset.fa === b.dataset.fa) {
          sel.classList.remove('sel');
          sel.classList.add('done'); b.classList.add('done');
          store.update(p => store.recordAnswer(p, b.dataset.fa, true));
          matched++;
          sel = null;
          if (matched === words.length) answer(e, !wrong, null);
        } else {
          wrong = true;
          const a = sel;
          a.classList.add('wrong'); b.classList.add('wrong');
          setTimeout(() => { a.classList.remove('wrong', 'sel'); b.classList.remove('wrong'); }, 450);
          sel = null;
        }
      };
    });
  }

  // Keyboard support for the whole lesson.
  root._keyHandler = ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (!fb.hidden && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); $('.continue', fb)?.click(); return; }
    if (fb.hidden && /^[1-9]$/.test(ev.key)) {
      const b = $$('.choice', stage)[+ev.key - 1];
      if (b) { b.click(); return; }
    }
    if (stage._key && fb.hidden) {
      if (ev.key === 'Backspace') { ev.preventDefault(); stage._back(); return; }
      const pair = PERSIAN_KEYS[ev.code];
      const ch = pair && ((ev.shiftKey && pair[1]) || pair[0]);
      if (ch) { ev.preventDefault(); stage._key(ch); }
    }
  };

  next();
}
