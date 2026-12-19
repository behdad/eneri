// Daily puzzles are valid at every level: npm test runs this.
globalThis.document = { addEventListener() {} };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

const { puzzle: dotsPuzzle } = await import('../js/games/dots.js');
const { answerFor } = await import('../js/games/wordle.js');
const { makePuzzle } = await import('../js/games/groups.js');
const { makePuzzle: hivePuzzle, MIN_WORDS } = await import('../js/games/hive.js');
const { UNITS } = await import('../js/data/letters.js');
const { CATEGORIES } = await import('../js/data/categories.js');
const { WORD_BY_FA, knownLetters } = await import('../js/content.js');
const { dotSlots, lettersOf } = await import('../js/persian.js');

let fails = 0;
const fail = m => { fails++; console.error('✗ ' + m); };
const catOf = {};
CATEGORIES.forEach(c => c.words.forEach(f => { catOf[f] = c.key; }));

for (let u = 1; u <= UNITS.length; u++) {
  const p = { unitsDone: u, daily: {}, settings: {} };
  const known = knownLetters(u);
  const readable = f => lettersOf(f).every(l => known.has(l));

  for (const f of dotsPuzzle(p) ?? []) {
    if (!readable(f)) fail(`dots u${u}: ${f} uses unknown letters`);
    const slots = dotSlots(WORD_BY_FA[f].letters, known);
    if (!slots.some(s => s && s.options[0] !== s.answer)) fail(`dots u${u}: ${f} needs no dots`);
  }

  const ans = answerFor(p);
  if (ans && !readable(ans)) fail(`word u${u}: ${ans} uses unknown letters`);
  if (u >= 3 && !ans) fail(`word u${u}: no answer`);

  // Hive: from lesson 5, every day; seven letters, enough words, each with
  // the middle letter, made of the hive's letters, readable.
  const centers = new Set();
  for (let d = 1; d <= 20; d++) {
    const h = hivePuzzle(p, `2027-01-${String(d).padStart(2, '0')}`);
    if (u < 5) { if (h) fail(`hive u${u}: a puzzle before lesson 5`); continue; }
    if (!h) { fail(`hive u${u} day ${d}: no puzzle`); continue; }
    centers.add(h.center);
    const set = new Set([h.center, ...h.letters]);
    if (set.size !== 7) fail(`hive u${u}: ${set.size} letters`);
    if (h.center === 'ا' || h.center === 'آ') fail(`hive u${u}: ${h.center} in the middle`);
    if (h.words.length < MIN_WORDS) fail(`hive u${u}: only ${h.words.length} words`);
    for (const f of h.words) {
      const ls = WORD_BY_FA[f].letters;
      if (!readable(f)) fail(`hive u${u}: ${f} uses unknown letters`);
      if (!ls.includes(h.center)) fail(`hive u${u}: ${f} without ${h.center}`);
      if (!ls.every(l => set.has(l))) fail(`hive u${u}: ${f} not from the hive's letters`);
    }
  }
  if (u >= 6 && centers.size < 4) fail(`hive u${u}: only ${centers.size} middle letters in 20 days`);

  const g = makePuzzle(p);
  if (u >= 8 && !g) fail(`groups u${u}: no puzzle`);
  if (g) {
    const all = g.flatMap(x => x.words);
    if (g.length !== 4 || g.some(x => x.words.length !== 4)) fail(`groups u${u}: not 4×4`);
    if (new Set(all).size !== 16) fail(`groups u${u}: repeated words`);
    for (const f of all) if (!readable(f)) fail(`groups u${u}: ${f} uses unknown letters`);
    // Each word belongs to exactly one of the day's groups.
    const fits = (f, id) => id.startsWith('start-') ? [...WORD_BY_FA[f].letters[0]][0] === id.slice(6)
      : id.startsWith('end-') ? [...WORD_BY_FA[f].letters.at(-1)][0] === id.slice(4) : catOf[f] === id;
    for (const f of all) {
      const n = g.filter(x => fits(f, x.id)).length;
      if (n !== 1) fail(`groups u${u}: ${f} fits ${n} groups (${g.map(x => x.id).join(', ')})`);
    }
  }
}
if (fails) process.exit(1);
console.log('✓ puzzles ok at every level');
