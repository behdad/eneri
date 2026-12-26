// Derived content: each word and sentence is tagged with the lesson (unit)
// at which all of its letters are known.

import { LETTERS, UNITS } from './data/letters.js';
import { WORDS, SHOWN_PICS, VAGUE_PICS } from './data/words.js';
import { STORIES } from './data/stories.js';
import { meaning } from './i18n.js';
import { SENTENCES } from './data/sentences.js';
import { vocalize } from './vowels.js';
import { normalize, splitLetters, lettersOf } from './persian.js';

export const UNIT_OF_LETTER = {};
UNITS.forEach((u, i) => u.letters.forEach(l => { UNIT_OF_LETTER[l] = i; }));

export function unitOfText(text) {
  let u = 0;
  for (const l of lettersOf(text)) {
    const lu = UNIT_OF_LETTER[l];
    if (lu === undefined) return Infinity;
    u = Math.max(u, lu);
  }
  return u;
}

// Drawn pictures (pics/*.svg) for words that have no emoji.  They are used
// exactly like emoji: an inline image sized to the surrounding text.
const PICS = {
  'انار': 'pics/anaar.svg?v=5630391354', 'توت': 'pics/toot.svg?v=4ad2007592', 'تاب': 'pics/taab.svg?v=339afa3e6c',
  'داس': 'pics/daas.svg?v=9f03e0d947', 'سینی': 'pics/sini.svg?v=c2d998bcc6', 'میخ': 'pics/mikh.svg?v=57ba7f41d1',
  'لیوان': 'pics/livaan.svg?v=7093f991b9', 'حوله': 'pics/hoole.svg?v=1161e451c4', 'کلاغ': 'pics/kalaagh.svg?v=3df2f4f367',
  'آرد': 'pics/aard.svg?v=a3e726d350', 'تخته': 'pics/takhte.svg?v=ce46e47ed9',
  'بادام': 'pics/baadaam.svg?v=ce6f20faf1', 'مربا': 'pics/morabbaa.svg?v=8b6f22db86',
  'پاپیون': 'pics/paapiyon.svg?v=d130081f19', 'سبیل': 'pics/sebil.svg?v=694850ce82',
};
export const PIC_URLS = Object.values(PICS); // (fetched ahead for offline: app.js)

// (`en` is the meaning in the interface's language: English unless i18n.js says otherwise.)
export const WORD_LIST = WORDS.map(([fa, pg, en, emoji]) => {
  en = meaning.word(fa, en);
  fa = normalize(fa);
  if (!emoji && PICS[fa]) emoji = `<img class="pic" src="${PICS[fa]}" alt="${en}">`;
  // (`emoji`: the picture exercises ask about, one word each; `pic`: the
  // picture shown beside the word, which may be a display-only one; `clue`:
  // the picture alone says which word it is.)
  const pic = emoji || SHOWN_PICS[fa] || null;
  const clue = !!emoji && !VAGUE_PICS.has(fa);
  const voc = vocalize(fa, pg);
  const letters = splitLetters(fa);
  const vletters = voc ? splitLetters(voc) : null;
  return {
    fa, pg, en, emoji, pic, clue, letters, unit: unitOfText(fa),
    voc: vletters && vletters.length === letters.length ? voc : null,
    vletters: vletters && vletters.length === letters.length ? vletters : null,
  };
});

// Vowel marks are training wheels: shown in early lessons, then faded out
// (as both textbooks do), unless the player chooses always / never.
export const VOWEL_FADE_UNIT = 15;
export function vowelsOn(p) {
  const m = p?.settings?.vowels ?? 'auto';
  return m === 'on' || (m === 'auto' && (p?.unitsDone ?? 0) < VOWEL_FADE_UNIT);
}
export function shown(w, on) {
  return on && w.voc ? w.voc : w.fa;
}
export function shownLetters(w, on) {
  return on && w.vletters ? w.vletters : w.letters;
}

export const WORD_BY_FA = Object.fromEntries(WORD_LIST.map(w => [w.fa, w]));

export const SENTENCE_LIST = SENTENCES.map(([fa, en, blank]) => {
  en = meaning.sentence(fa, en);
  fa = normalize(fa);
  blank = normalize(blank);
  return { fa, en, blank, unit: unitOfText(fa) };
});

// Letters known once `unitsDone` units are complete.
export function knownLetters(unitsDone) {
  const s = new Set();
  UNITS.slice(0, unitsDone).forEach(u => u.letters.forEach(l => s.add(l)));
  return s;
}

export function wordsUpTo(unit) {
  return WORD_LIST.filter(w => w.unit <= unit);
}

export function letterInfo(l) {
  return LETTERS[l];
}

// Add vowel marks to a sentence word by word, where the word is known.
export function shownSentence(text, on) {
  if (!on) return text;
  return text.replace(/[\u0600-\u06FF]+/g, t => {
    const w = WORD_BY_FA[t];
    return w?.voc ?? t;
  });
}

// Stories unlock when every letter in them is known.
export const STORY_LIST = STORIES.map(st => ({
  ...st,
  en: meaning.title(st.title, st.en),
  lines: st.lines.map(([fa, en]) => ({ fa: normalize(fa), en: meaning.sentence(fa, en) })),
  unit: Math.max(...st.lines.map(([fa]) => unitOfText(fa))),
})).sort((a, b) => a.unit - b.unit);
