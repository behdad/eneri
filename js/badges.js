// Badges: milestones, awarded once per profile and celebrated by the cat.

import { UNITS } from './data/letters.js?v=c6100d16e2';
import { tr, trn } from './i18n.js?v=54d6a565f2';

const letters = p => UNITS.slice(0, p.unitsDone).flatMap(u => u.letters).length;
const dailyAny = (p, f) => Object.values(p.daily ?? {}).some(d => f(d));
// What's still needed for a locked badge, when it can be counted.
const more = {
  letter: n => trn('{n} more letter to go', '{n} more letters to go', n),
  lesson: n => trn('{n} more lesson to go', '{n} more lessons to go', n),
  sentence: n => trn('{n} more sentence to go', '{n} more sentences to go', n),
};
const streakLeft = (p, n) => {
  const now = p.streak?.count ?? 0;
  return now
    ? trn('{n} day so far: {left}', '{n} days so far: {left}', now, { left: trn('{n} more day to go', '{n} more days to go', n - now) })
    : tr('Practice {n} days in a row', { n });
};

export const BADGES = [
  { id: 'first', icon: '🎓', name: tr('First lesson'), desc: tr('Finish your first lesson.'), test: p => p.unitsDone >= 1 },
  { id: 'l5', icon: '✏️', name: tr('Five letters'), desc: tr('Learn 5 letters.'), test: p => letters(p) >= 5, left: p => more.letter(5 - letters(p)) },
  { id: 'l10', icon: '📝', name: tr('Ten letters'), desc: tr('Learn 10 letters.'), test: p => letters(p) >= 10, left: p => more.letter(10 - letters(p)) },
  { id: 'l20', icon: '📚', name: tr('Twenty letters'), desc: tr('Learn 20 letters.'), test: p => letters(p) >= 20, left: p => more.letter(20 - letters(p)) },
  { id: 'all', icon: '👑', name: tr('The whole alphabet'), desc: tr('Finish all the lessons.'), test: p => p.unitsDone >= UNITS.length, left: p => more.lesson(UNITS.length - p.unitsDone) },
  { id: 's3', icon: '🔥', name: tr('On a roll'), desc: tr('Practice 3 days in a row.'), test: p => (p.streak?.best ?? 0) >= 3, left: p => streakLeft(p, 3) },
  { id: 's7', icon: '🗓️', name: tr('A whole week'), desc: tr('Practice 7 days in a row.'), test: p => (p.streak?.best ?? 0) >= 7, left: p => streakLeft(p, 7) },
  { id: 's30', icon: '🏆', name: tr('A whole month'), desc: tr('Practice 30 days in a row.'), test: p => (p.streak?.best ?? 0) >= 30, left: p => streakLeft(p, 30) },
  { id: 'dots', icon: '🔴', name: tr('Dot master'), desc: tr('Get every word right first time in Dots.'), test: p => dailyAny(p, d => d.dots?.done && d.dots.tries.every(t => t === 1)) },
  { id: 'word3', icon: '🎯', name: tr('Sharp eye'), desc: tr('Solve Word in 3 guesses or fewer.'), test: p => dailyAny(p, d => d.vazhe?.won && d.vazhe.guesses.length <= 3) },
  { id: 'groups', icon: '🧩', name: tr('Perfect groups'), desc: tr('Solve Groups with no mistakes.'), test: p => dailyAny(p, d => d.groups?.won && d.groups.mistakes === 0) },
  { id: 'read10', icon: '📖', name: tr('Reader'), desc: tr('Read 10 sentences.'), test: p => (p.read?.length ?? 0) >= 10, left: p => more.sentence(10 - (p.read?.length ?? 0)) },
  { id: 'read50', icon: '🦉', name: tr('Bookworm'), desc: tr('Read 50 sentences.'), test: p => (p.read?.length ?? 0) >= 50, left: p => more.sentence(50 - (p.read?.length ?? 0)) },
  { id: 'xp100', icon: '✨', name: tr('100 XP'), desc: tr('Earn 100 XP.'), test: p => (p.xp ?? 0) >= 100, left: p => tr('{n} XP to go', { n: 100 - (p.xp ?? 0) }) },
  { id: 'xp1000', icon: '🌟', name: tr('1000 XP'), desc: tr('Earn 1000 XP.'), test: p => (p.xp ?? 0) >= 1000, left: p => tr('{n} XP to go', { n: 1000 - (p.xp ?? 0) }) },
  { id: 'goal', icon: '🎉', name: tr('Goal!'), desc: tr('Reach the daily goal.'), test: p => Object.values(p.xpDays ?? {}).some(x => x >= 30) },
];

// Award any newly earned badges; returns them (mutates p.badges).
export function award(p) {
  p.badges ??= {};
  const fresh = BADGES.filter(b => !p.badges[b.id] && b.test(p));
  for (const b of fresh) p.badges[b.id] = Date.now();
  return fresh;
}
