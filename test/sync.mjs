// Merge logic for Drive sync and backup restore: npm test runs this too.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { mergeStates, mergeProfile } = await import('../js/store.js');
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
check(r.name === 'S', 'name and settings from the more recently updated copy');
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

if (fails) process.exit(1);
console.log('✓ sync merge ok');
