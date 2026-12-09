// Derived content: each word and sentence is tagged with the lesson (unit)
// at which all of its letters are known.

import { LETTERS, UNITS } from './data/letters.js?v=029b3437cf';
import { WORDS } from './data/words.js?v=d99e16c62d';
import { SENTENCES } from './data/sentences.js?v=23b23dcee8';
import { vocalize } from './vowels.js?v=09997f61a5';
import { normalize, splitLetters, lettersOf } from './persian.js?v=03776c05a0';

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

export const WORD_LIST = WORDS.map(([fa, pg, en, emoji]) => {
  fa = normalize(fa);
  const voc = vocalize(fa, pg);
  const letters = splitLetters(fa);
  const vletters = voc ? splitLetters(voc) : null;
  return {
    fa, pg, en, emoji, letters, unit: unitOfText(fa),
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
