// Never the same thing twice in a row: the order of a lesson's exercises,
// and the queue it's played from (test/order.mjs plays thousands).

import { shuffle } from './util.js';

// What an exercise is about: its word, sentence or number; with no word,
// its letter (Which letter is this?, Trace ب); for Pairs, its words.
function subjects(e) {
  const s = [];
  if (e.word) s.push('w' + e.word);
  if (e.sentence) s.push('s' + e.sentence);
  if (e.n != null) s.push('n' + e.n);
  if (!s.length && (e.letter ?? e.text)) s.push('l' + (e.letter ?? e.text));
  if (e.type === 'pairs') s.push('p' + [...e.words].sort().join(' '));
  return s;
}
export function sameThing(a, b) {
  if (!a || !b) return false;
  const s = subjects(a);
  return subjects(b).some(x => s.includes(x));
}

// Shuffled, but no two in a row about the same thing; nor of the same kind,
// where that can be helped (in a drill, all are).  Too many about one thing
// to keep apart: the list comes back shorter (`core` ones go last).
export function arrange(list) {
  const about = new Map(list.map(e => [e, subjects(e)]));
  const same = (a, b) => about.get(a).some(x => about.get(b).includes(x));
  for (;;) {
    let best = [], cost = Infinity;
    for (let t = 0; t < 40 && cost; t++) {
      const left = shuffle(list), out = [];
      let c = 0;
      while (left.length) {
        // The one that fits best; from the second try on, more and more, what
        // there's most left of (it's what would be left over at the end).
        const prev = out.at(-1);
        let at = 0, low = Infinity;
        left.forEach((e, i) => {
          const clash = !prev ? 0 : same(prev, e) ? 100 : prev.type === e.type ? 1 : 0;
          const crowd = t && left.reduce((n, x) => n + (x === e ? 0 : same(x, e) ? 1 : x.type === e.type ? 0.5 : 0), 0);
          const score = clash - crowd * t / 200;
          if (score < low) { low = score; at = i; }
        });
        const [e] = left.splice(at, 1);
        if (prev) c += same(prev, e) ? 100 : prev.type === e.type ? 1 : 0;
        out.push(e);
      }
      if (c < cost) { cost = c; best = out; }
    }
    const i = best.findIndex((e, k) => k && same(best[k - 1], e));
    if (i < 0) return best;
    const drop = best[i].core && !best[i - 1].core ? best[i - 1] : best[i];
    list = list.filter(e => e !== drop);
  }
}

// The queue a lesson is played from.  A missed one comes back near the end,
// but never right after itself or anything about the same thing: with
// nothing else left, one from earlier comes in between (`extra`: not
// scored); and with nothing else at all, it doesn't come back.
let lastShown = null; // (in the round before, too: Again doesn't open with what the last one ended on)
export function lessonQueue(exercises) {
  let queue = exercises.slice();
  if (sameThing(queue[0], lastShown) && !sameThing(queue.at(-1), lastShown)) queue.reverse();
  let last = null;
  const shown = [];
  // One done already, about something else than what's before and after it:
  // rather a quick one, of another kind, and from longest ago.
  const between = () => {
    const slow = x => (/^(trace|pairs|order)$/.test(x.type) ? 2 : 0) + (x.type === last.type ? 1 : 0);
    const x = shown.filter(x => x.type !== 'say' && !/intro$/.test(x.type) && !queue.includes(x) && !sameThing(x, last) && !sameThing(x, queue[0]))
      .sort((a, b) => slow(a) - slow(b))[0];
    return x && { ...x, extra: true };
  };
  return {
    get length() { return queue.length; },
    next() {
      const i = queue.findIndex(e => !sameThing(e, last));
      let e = queue[i];
      if (e) queue.splice(i, 1);
      else if (queue.length && !(e = between())) queue = [];
      if (e && !e.extra) shown.push(e);
      if (e) last = lastShown = e;
      return e;
    },
    again(e) {
      const fits = (i, kinds) => [queue[i - 1], queue[i]].every(x => !x || !sameThing(x, e) && !(kinds && x.type === e.type));
      for (const kinds of [true, false]) for (let i = queue.length; i > 0; i--) if (fits(i, kinds)) return queue.splice(i, 0, e);
      queue.push(e);
    },
    // Take out all of a kind; how many there were.
    without(type) {
      const n = queue.length;
      queue = queue.filter(e => e.type !== type);
      return n - queue.length;
    },
  };
}
