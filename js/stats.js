// Progress: letters, words, sentences, streaks and the last two weeks.

import { UNITS } from './data/letters.js?v=029b3437cf';
import { WORD_LIST, SENTENCE_LIST, wordsUpTo } from './content.js?v=85e00fa87c';
import { esc } from './util.js?v=e9388ef1a7';
import * as store from './store.js?v=e230123d9b';
import { BADGES } from './badges.js?v=a2e06e7ca6';

export function renderStats(root, p) {
  const letters = UNITS.slice(0, p.unitsDone).flatMap(u => u.letters).length;
  const allLetters = UNITS.flatMap(u => u.letters).length;
  const readable = p.unitsDone ? wordsUpTo(p.unitsDone - 1) : [];
  const seen = Object.keys(p.words).length;
  const mastered = readable.filter(w => store.strength(p, w.fa) >= 4).length;
  const sentences = SENTENCE_LIST.filter(s => s.unit < p.unitsDone).length;
  const read = (p.read ?? []).length;
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const iso = store.today(d);
    const daily = p.daily[iso] ?? {};
    days.push({
      iso,
      label: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
      active: !!(p.days?.[iso]) || iso === p.streak.last,
      games: ['dots', 'vazhe', 'groups'].filter(g => daily[g]?.done),
    });
  }
  const tile = (n, of, label) => `<div class="stat-tile"><b>${n}</b>${of !== null ? `<small>/ ${of}</small>` : ''}<span>${label}</span></div>`;
  root.innerHTML = `
    <h1 class="title">Progress <span class="fa" lang="fa">پیشرفت</span></h1>
    <div class="stat-tiles">
      ${tile(letters, allLetters, 'letters learned')}
      ${tile(readable.length, WORD_LIST.length, 'words you can read')}
      ${tile(mastered, readable.length, 'words mastered')}
      ${tile(read, sentences, 'sentences read')}
      ${tile(store.liveStreak(p), null, 'day streak 🔥')}
      ${tile(p.streak.best ?? store.liveStreak(p), null, 'best streak')}
      ${tile(p.streak.freezes ?? 0, 2, 'streak freezes 🧊')}
      ${tile(p.xp, null, 'XP ✨')}
    </div>
    <h2>Badges</h2>
    <div class="badges">
      ${BADGES.map(b => {
        const got = p.badges?.[b.id];
        return `<div class="badge-tile ${got ? 'got' : ''}" title="${esc(b.desc)}">
          <span class="bicon">${got ? b.icon : '🔒'}</span>
          <b>${esc(b.name)}</b>
          <small>${esc(b.desc)}</small>
        </div>`;
      }).join('')}
    </div>
    <h2>Last two weeks</h2>
    <div class="cal">
      ${days.map(d => `<div class="cal-day ${d.active ? 'on' : ''}" title="${esc(d.iso)}">
        <small>${esc(d.label)}</small>
        <span class="cal-dot">${d.active ? '✓' : ''}</span>
        <span class="cal-games">${d.games.map(g => ({ dots: '•', vazhe: '▪', groups: '◆' }[g])).join('')}</span>
      </div>`).join('')}
    </div>
    <p class="hint">✓ = practised that day. • Dots, ▪ Word, ◆ Groups solved. Every 7-day streak earns a freeze (up to 2), which saves your streak if you miss one day.</p>`;
}
