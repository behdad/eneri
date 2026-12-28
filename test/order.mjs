// Never the same thing twice in a row (js/order.js): plays every lesson,
// review, drill and Numbers many times over, answered right and wrong, and
// looks at what comes after what.  npm test runs this.
const saved = {};
globalThis.localStorage = { getItem: k => saved[k] ?? null, setItem(k, v) { saved[k] = v; }, removeItem(k) { delete saved[k]; } };
globalThis.document = { addEventListener() {}, querySelector: () => null, documentElement: { lang: 'en', dataset: {} } };
globalThis.addEventListener ??= () => {};
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });

const { buildLesson, buildPractice, buildFocused, buildDrill, drillKind } = await import('../js/learn.js');
const { digitsExercises } = await import('../js/digits.js');
const { lessonQueue } = await import('../js/order.js');
const { UNITS } = await import('../js/data/letters.js');
const { wordsUpTo } = await import('../js/content.js');

let fails = 0;
const fail = m => { if (++fails <= 20) console.error('✗ ' + m); };
const name = e => `${e.type} ${e.word ?? e.sentence ?? e.n ?? e.letter ?? e.text ?? e.words?.join('/') ?? ''}`;
const intro = e => /intro$/.test(e.type);
// (Said again here, rather than asking order.js.)
const letterOf = e => (e.type === 'form' ? e.letter : e.type === 'trace' && !e.word ? e.text : null);
const same = (a, b) => ['word', 'sentence', 'n'].some(k => a[k] != null && a[k] === b[k])
  || letterOf(a) != null && letterOf(a) === letterOf(b)
  || a.type === 'pairs' && b.type === 'pairs' && [...a.words].sort().join() === [...b.words].sort().join();

// How it's answered: which ones wrong, by how many are left.
const WAYS = { right: () => false, 'now and then wrong': () => Math.random() < 0.3, 'the last ones wrong': left => left < 3, 'all wrong': () => true };
function check(what, build, least, times) {
  for (let t = 0; t < times; t++) {
    const list = build(), n = list.filter(e => !intro(e)).length;
    if (n < least) fail(`${what}: only ${n} exercises`);
    for (const [how, wrong] of Object.entries(WAYS)) {
      const q = lessonQueue(list), retried = new Set(), shown = new Set();
      let prev = null, e, extras = 0, steps = 0;
      while ((e = q.next())) {
        if (++steps > 100) { fail(`${what}, ${how}: never ends`); break; }
        if (prev && same(prev, e)) fail(`${what}, ${how}: ${name(prev)}, then ${name(e)}`);
        prev = e;
        if (e.extra) { extras++; continue; }
        shown.add(e);
        if (!intro(e) && !retried.has(e) && wrong(q.length)) { retried.add(e); q.again(e); }
      }
      if (shown.size !== list.length) fail(`${what}, ${how}: ${shown.size} of ${list.length} shown`);
      if (how === 'right' && extras) fail(`${what}: ${extras} extras with nothing missed`);
    }
  }
}

const P = (unitsDone, settings) => ({ unitsDone, words: {}, settings: { english: true, pinglish: true, vowels: 'auto', ...settings } });
const picks = (l, n) => [...l].sort(() => Math.random() - 0.5).slice(0, n);
for (const st of [{}, { english: false, pinglish: false }]) {
  const who = st.english === false ? ' (no English or Pinglish)' : '';
  for (let u = 0; u < UNITS.length; u++) {
    const p = P(u, st), q = P(u + 1, st);
    check(`lesson ${u + 1}${who}`, () => buildLesson(p, u), u < 2 ? 7 : 10, 12);
    check(`review after ${u + 1}${who}`, () => buildPractice(q), u < 2 ? 5 : 8, 12);
    check(`numbers after ${u + 1}${who}`, () => digitsExercises(q), 7, 4);
    for (const n of [1, 2, 3, 5]) check(`practice ${n} missed after ${u + 1}${who}`, () => buildFocused(q, picks(wordsUpTo(u).filter(w => w.emoji), n).map(w => w.fa)), 1, 4);
  }
  for (const u of [1, 2, 3, 5, 10, 20, UNITS.length]) {
    const p = P(u, st), kinds = new Set();
    for (let k = 0; k < 20; k++) for (const e of [...buildLesson(p, Math.floor(Math.random() * u)), ...buildPractice(p), ...digitsExercises(p)]) if (!intro(e)) kinds.add(drillKind(e));
    for (const kind of kinds) check(`drill ${kind} after ${u}${who}`, () => buildDrill(p, kind), u < 5 ? 1 : 3, 5);
  }
}
if (buildFocused(P(5), []).length) fail('nothing missed: nothing to practice');

if (fails) { console.error(`${fails} failure${fails === 1 ? '' : 's'}`); process.exit(1); }
console.log('✓ order ok: never the same thing twice in a row');
