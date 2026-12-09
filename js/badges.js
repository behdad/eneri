// Badges: milestones, awarded once per profile and celebrated by the cat.

import { UNITS } from './data/letters.js?v=029b3437cf';

const letters = p => UNITS.slice(0, p.unitsDone).flatMap(u => u.letters).length;
const dailyAny = (p, f) => Object.values(p.daily ?? {}).some(d => f(d));

export const BADGES = [
  { id: 'first', icon: '🎓', name: 'First lesson', desc: 'Finish your first lesson.', test: p => p.unitsDone >= 1 },
  { id: 'l5', icon: '✏️', name: 'Five letters', desc: 'Learn 5 letters.', test: p => letters(p) >= 5 },
  { id: 'l10', icon: '📝', name: 'Ten letters', desc: 'Learn 10 letters.', test: p => letters(p) >= 10 },
  { id: 'l20', icon: '📚', name: 'Twenty letters', desc: 'Learn 20 letters.', test: p => letters(p) >= 20 },
  { id: 'all', icon: '👑', name: 'The whole alphabet', desc: 'Finish all the lessons.', test: p => p.unitsDone >= UNITS.length },
  { id: 's3', icon: '🔥', name: 'On a roll', desc: 'Practise 3 days in a row.', test: p => (p.streak?.best ?? 0) >= 3 },
  { id: 's7', icon: '🗓️', name: 'A whole week', desc: 'Practise 7 days in a row.', test: p => (p.streak?.best ?? 0) >= 7 },
  { id: 's30', icon: '🏆', name: 'A whole month', desc: 'Practise 30 days in a row.', test: p => (p.streak?.best ?? 0) >= 30 },
  { id: 'dots', icon: '🔴', name: 'Dot master', desc: 'Get every word right first time in Dots.', test: p => dailyAny(p, d => d.dots?.done && d.dots.tries.every(t => t === 1)) },
  { id: 'word3', icon: '🎯', name: 'Sharp eye', desc: 'Solve Word in 3 guesses or fewer.', test: p => dailyAny(p, d => d.vazhe?.won && d.vazhe.guesses.length <= 3) },
  { id: 'groups', icon: '🧩', name: 'Perfect groups', desc: 'Solve Groups with no mistakes.', test: p => dailyAny(p, d => d.groups?.won && d.groups.mistakes === 0) },
  { id: 'read10', icon: '📖', name: 'Reader', desc: 'Read 10 sentences.', test: p => (p.read?.length ?? 0) >= 10 },
  { id: 'read50', icon: '🦉', name: 'Bookworm', desc: 'Read 50 sentences.', test: p => (p.read?.length ?? 0) >= 50 },
  { id: 'xp100', icon: '✨', name: '100 XP', desc: 'Earn 100 XP.', test: p => (p.xp ?? 0) >= 100 },
  { id: 'xp1000', icon: '🌟', name: '1000 XP', desc: 'Earn 1000 XP.', test: p => (p.xp ?? 0) >= 1000 },
  { id: 'goal', icon: '🎉', name: 'Goal!', desc: 'Reach the daily goal.', test: p => Object.values(p.xpDays ?? {}).some(x => x >= 30) },
];

// Award any newly earned badges; returns them (mutates p.badges).
export function award(p) {
  p.badges ??= {};
  const fresh = BADGES.filter(b => !p.badges[b.id] && b.test(p));
  for (const b of fresh) p.badges[b.id] = Date.now();
  return fresh;
}
