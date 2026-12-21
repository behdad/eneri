// Merge logic for Drive sync and backup restore: npm test runs this too.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { mergeStates, mergeProfile, addXP, today } = await import('../js/store.js');
let fails = 0;
const check = (c, m) => { if (!c) { fails++; console.error('✗ ' + m); } };
const P = (id, updated, xp) => ({ id, name: id, updated, created: 1, xp });
// Newer copy wins, per profile.
let m = mergeStates({ current: 'a', profiles: { a: P('a', 10, 1), b: P('b', 50, 5) } },
                    { profiles: { a: P('a', 20, 2), b: P('b', 40, 4), c: P('c', 5, 9) } });
check(m.profiles.a.xp === 2 && m.profiles.b.xp === 5 && m.profiles.c.xp === 9, 'newest profile copy wins; union of profiles');
check(m.current === 'a', 'keeps current');
// Deletion wins over older copies, loses to newer ones.
m = mergeStates({ profiles: {}, deleted: { a: 30 } }, { profiles: { a: P('a', 20, 2), b: P('b', 40, 1) }, deleted: { b: 35 } });
check(!m.profiles.a && m.profiles.b, 'deletion beats older copy, newer copy beats deletion');
// Remote empty.
m = mergeStates({ current: 'a', profiles: { a: P('a', 1, 1) } }, null);
check(m.profiles.a && m.current === 'a', 'merge with nothing');
// A stale device that saved something (newer "updated") must not wipe the
// other device's real progress.
const stale = { id: 's', name: 'S', updated: 500, created: 1, unitsDone: 3, xp: 40, words: { 'آب': { s: 2, t: 100 } }, xpDays: { '2026-12-01': 10 }, streak: { count: 1, last: '2026-12-01', best: 1 }, daily: {}, badges: { first: 1 } };
const real = { id: 's', name: 'S2', updated: 300, created: 1, unitsDone: 9, xp: 120, words: { 'آب': { s: 4, t: 200 }, 'نان': { s: 3, t: 150 } }, xpDays: { '2026-12-01': 30, '2026-12-02': 20 }, streak: { count: 5, last: '2026-12-02', best: 5 }, daily: { '2026-12-02': { dots: { done: true, tries: [1, 1] } } }, read: ['x'], badges: { l5: 2 } };
m = mergeStates({ profiles: { s: stale } }, { profiles: { s: real } });
const r = m.profiles.s;
check(r.unitsDone === 9 && r.xp === 120, 'keeps the furthest lesson and most XP');
check(r.words['آب'].s === 4 && r.words['نان'], 'keeps newer word history and words from both');
check(r.xpDays['2026-12-01'] === 30 && r.xpDays['2026-12-02'] === 20, 'keeps daily XP from both');
check(r.streak.count === 5 && r.streak.best === 5, 'keeps the later streak');
check(r.daily['2026-12-02'].dots.done, 'keeps finished daily games');
check(r.badges.first && r.badges.l5 && r.read.includes('x'), 'unions badges and reads');
// Hive played on two devices, the same puzzle: the words found on both.
{
  const hive = found => ({ center: 'ب', letters: ['ا', 'د', 'ر', 'ن', 'م', 'س'], words: ['باد', 'بار', 'ابر'], found, done: found.length === 3 });
  // (3 words: all of them solve it)
  const h = mergeProfile({ ...stale, daily: { d: { hive: hive(['باد']) } } }, { ...real, daily: { d: { hive: hive(['ابر', 'بار']) } } }).daily.d.hive;
  check(h.found.length === 3 && h.done, 'Hive: the words found on either device, and done when that is all');
}
check(r.name === 'S', 'name and settings from the more recently updated copy');
// Lessons set back by hand (Settings) win over a copy that hasn't changed
// since, but not over one that has.
let u = mergeProfile({ ...P('u', 100, 1), unitsDone: 7, unitsSet: 100 }, { ...P('u', 50, 1), unitsDone: 10 });
check(u.unitsDone === 7, 'lessons set back in Settings win over an older copy');
u = mergeProfile({ ...P('u', 100, 1), unitsDone: 7, unitsSet: 100 }, { ...P('u', 150, 1), unitsDone: 11 });
check(u.unitsDone === 11, 'progress made after the setting still counts');
u = mergeProfile(u, { ...P('u', 100, 1), unitsDone: 7, unitsSet: 100 });
check(u.unitsDone === 11 && u.unitsSet === 100, 'merging again changes nothing');
// Reviews before the next lesson: a review on an older copy still counts;
// a later lesson's count starts over.
u = mergeProfile({ ...P('u', 100, 1), reviews: { t: 50, n: 1 } }, { ...P('u', 90, 1), reviews: { t: 50, n: 3 } });
check(u.reviews.n === 3, 'reviews done on the other device count');
u = mergeProfile({ ...P('u', 100, 1), reviews: { t: 50, n: 4 } }, { ...P('u', 90, 1), reviews: { t: 80, n: 0 } });
check(u.reviews.t === 80 && u.reviews.n === 0, 'a later lesson starts the count over');
check(mergeProfile(P('u', 100, 1), { ...P('u', 90, 1), reviews: { t: 50, n: 2 } }).reviews.n === 2, 'a count on one copy only stays');
// The players' order: the one set last.
m = mergeStates({ profiles: { a: P('a', 1, 1) }, order: { ids: ['a', 'b'], t: 5 } }, { profiles: { b: P('b', 1, 1) }, order: { ids: ['b', 'a'], t: 9 } });
check(m.order.ids[0] === 'b', 'the later order wins');
m = mergeStates({ profiles: { a: P('a', 1, 1) }, order: { ids: ['a'], t: 5 } }, { profiles: {} });
check(m.order.ids[0] === 'a', 'an order with nothing to merge stays');
// A PIN: the latest set or removal wins, whichever copy is newer otherwise.
let q = mergeProfile({ ...P('a', 1, 9), pin: { h: 'x', t: 5 } }, P('a', 50, 20));
check(q.pin?.h === 'x', 'a PIN set on one device survives a newer copy without one');
q = mergeProfile({ ...P('a', 50, 20), pin: { h: 'x', t: 5 } }, { ...P('a', 1, 9), pin: { h: null, t: 8 } });
check(q.pin.h === null, 'a later removal of the PIN wins');
// XP: each device's own count, so two devices' XP between syncs adds up.
const day = '2020-01-01'; // (not today, for the addXP check)
const base = { ...P('x', 1, 10), xpBy: { A: { total: 10, days: { [day]: 10 } } } };
const onA = { ...base, updated: 5, xpBy: { A: { total: 30, days: { [day]: 30 } } } };
const onB = { ...base, updated: 6, xpBy: { A: { total: 10, days: { [day]: 10 } }, B: { total: 15, days: { [day]: 15 } } } };
q = mergeProfile(onA, onB);
check(q.xp === 45 && q.xpDays[day] === 45, 'XP earned on two devices between syncs adds up');
check(mergeProfile(q, onA).xp === 45 && mergeProfile(q, q).xp === 45, 'merging again changes no XP');
q = mergeProfile({ ...P('x', 1, 40), xpDays: { [day]: 40 } }, { ...P('x', 2, 45), xpBy: { old: { total: 40, days: { [day]: 40 } }, C: { total: 5, days: { [day]: 5 } } } });
check(q.xp === 45 && q.xpDays[day] === 45, 'XP from before the per-device count merges with it');
check(r.xp === 120 && r.xpDays['2026-12-01'] === 30, 'old-style XP alone: the larger copy, as before');
const old = { ...P('y', 1, 40), xpDays: { [day]: 40 } };
addXP(old, 5);
check(old.xp === 45 && old.xpDays[day] === 40 && old.xpDays[today()] === 5 && old.xpBy.old.total === 40, 'earning XP on an old save keeps its XP as "old"');

if (fails) process.exit(1);
console.log('✓ sync merge ok');
