// Numbers: Persian digits ۰–۹.  A short silent drill: digit ↔ count of
// things, digit ↔ Western digit, and number word ↔ digit once its letters
// are known.  Reuses the lesson runner.

import { WORD_BY_FA, knownLetters } from './content.js';
import { lettersOf } from './persian.js';
import { shuffle, pick, sample } from './util.js';
import { arrange } from './order.js';

export const DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const WORDS = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه', 'ده'];
const THINGS = ['⭐', '🍎', '🐟', '🌸', '🎈', '🐤'];

export function digitsExercises(p) {
  const known = knownLetters(p.unitsDone);
  const ex = [{ type: 'digits-intro' }];
  const others = (n, k) => sample([...Array(10).keys()].filter(x => x !== n), k);
  // (Seven different digits.)
  const counts = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 4);
  for (const n of counts) {
    const thing = pick(THINGS);
    ex.push({ type: 'digit-count', n, thing, choices: shuffle([n, ...others(n, 3)]) });
  }
  for (const n of sample([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => !counts.includes(n)), 3)) {
    ex.push({ type: 'digit-latin', n, choices: shuffle([n, ...others(n, 3)]) });
  }
  const readable = WORDS.map((w, n) => ({ w, n })).filter(({ w, n }) => w && n <= 9 && lettersOf(w).every(l => known.has(l)) && WORD_BY_FA[w]);
  for (const { w, n } of sample(readable, 3)) {
    ex.push({ type: 'digit-word', n, word: w, choices: shuffle([n, ...others(n, 3)]) });
  }
  return [ex[0], ...arrange(ex.slice(1))];
}

export const toFa = n => String(n).replace(/[0-9]/g, d => DIGITS[d]);
