// Derived content: each word and sentence is tagged with the lesson (unit)
// at which all of its letters are known.

import { LETTERS, UNITS } from './data/letters.js?v=f2bef00d23';
import { WORDS } from './data/words.js?v=d99e16c62d';
import { SENTENCES } from './data/sentences.js?v=23b23dcee8';
import { normalize, splitLetters, lettersOf } from './persian.js?v=67a3b34262';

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
  return { fa, pg, en, emoji, letters: splitLetters(fa), unit: unitOfText(fa) };
});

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
