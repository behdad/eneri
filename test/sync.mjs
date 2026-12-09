// Merge logic for Drive sync and backup restore: npm test runs this too.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { mergeStates } = await import('../js/store.js');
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
if (fails) process.exit(1);
console.log('✓ sync merge ok');
