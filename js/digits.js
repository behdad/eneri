// Numbers: Persian digits ۰–۹.  A short silent drill: digit ↔ count of
// things, digit ↔ Western digit, and number word ↔ digit once its letters
// are known.  Reuses the lesson runner.

import { WORD_BY_FA, knownLetters } from './content.js?v=353db12a37';
import { lettersOf } from './persian.js?v=8f098b9ff7';
import { shuffle, pick, sample } from './util.js?v=3db1fbeaec';

export const DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const WORDS = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه', 'ده'];
const THINGS = ['⭐', '🍎', '🐟', '🌸', '🎈', '🐤'];

export function digitsExercises(p) {
  const known = knownLetters(p.unitsDone);
  const ex = [{ type: 'digits-intro' }];
  const others = (n, k) => sample([...Array(10).keys()].filter(x => x !== n), k);
  for (let i = 0; i < 4; i++) {
    const n = 1 + Math.floor(Math.random() * 9);
    const thing = pick(THINGS);
    ex.push({ type: 'digit-count', n, thing, choices: shuffle([n, ...others(n, 3)]) });
  }
  for (let i = 0; i < 3; i++) {
    const n = Math.floor(Math.random() * 10);
    ex.push({ type: 'digit-latin', n, choices: shuffle([n, ...others(n, 3)]) });
  }
  const readable = WORDS.map((w, n) => ({ w, n })).filter(({ w, n }) => w && n <= 9 && lettersOf(w).every(l => known.has(l)) && WORD_BY_FA[w]);
  for (const { w, n } of sample(readable, 3)) {
    ex.push({ type: 'digit-word', n, word: w, choices: shuffle([n, ...others(n, 3)]) });
  }
  return [ex[0], ...shuffle(ex.slice(1))];
}

export const toFa = n => String(n).replace(/[0-9]/g, d => DIGITS[d]);
