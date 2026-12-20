// Progress: letters, words, sentences, streaks and the last two weeks, and
// at the end every word you can read (words.js).

import { ALPHABET_32, lettersLearned } from './data/letters.js';
import { WORD_LIST, SENTENCE_LIST, wordsUpTo } from './content.js';
import { esc } from './util.js';
import * as store from './store.js';
import * as sound from './sound.js';
import { canShare, card, share, shareLabel } from './share.js';
import { catOutfit } from './wardrobe.js';
import { renderWords } from './words.js';
import { BADGES } from './badges.js';
import { tr, trn, fmtDate } from './i18n.js';

// A daily puzzle counts as solved when it was won (Dots: a word's dots
// found, not only shown); one given up on or lost was played, not solved.
const solved = g => !!g?.done && (g.won || g.tries?.some(t => t > 0) || !!g.found); // (Hive: done is every word found)

// Sharing how it's going (a picture, as for a lesson or a badge): the
// main numbers from Progress, under "Daily goal reached!" once it is.
// Drawn now; → the tap handler (the share sheet wants the picture right
// away).
// The main numbers, for a share picture's tiles (share.js card).
export const statTiles = p => [
  [lettersLearned(p.unitsDone), ALPHABET_32.size, tr('letters learned')],
  [p.unitsDone ? wordsUpTo(p.unitsDone - 1).length : 0, null, tr('readable words')], // (not "you": it's for someone else)
  [store.liveStreak(p), null, tr('day streak 🔥')],
  [p.xp, null, tr('XP 💎')],
];

function progressShare(p) {
  const met = store.xpToday(p) >= store.DAILY_GOAL;
  const pic = card({
    title: met ? tr('Daily goal reached!') : tr('{name} is learning Persian!', { name: p.name }),
    stats: statTiles(p),
    line: met ? tr('{name} is learning Persian!', { name: p.name }) : '',
    avatar: p.avatar,
    outfit: catOutfit(p),
  });
  pic.catch(() => {});
  return e => share(pic, met ? tr('{name} reached today’s goal in Eneri! 🎉', { name: p.name }) : tr('{name} is learning Persian with Eneri!', { name: p.name }), e.currentTarget);
}

// Today's goal reached just now (it was at `before` XP): a Share button
// after `anchor`, on a lesson's or a puzzle's end screen.
export function goalShare(anchor, before) {
  const p = store.current();
  if (!anchor || !canShare() || !(before < store.DAILY_GOAL) || store.xpToday(p) < store.DAILY_GOAL) return;
  const row = document.createElement('div');
  row.className = 'row center';
  row.innerHTML = `<button class="btn share-btn">${shareLabel()}</button>`;
  row.firstChild.onclick = progressShare(p);
  anchor.after(row);
}

export function renderStats(root, p) {
  const letters = lettersLearned(p.unitsDone), allLetters = ALPHABET_32.size; // (32: آ and the hamze's seats are forms)
  const readable = p.unitsDone ? wordsUpTo(p.unitsDone - 1) : [];
  const seen = Object.keys(p.words).length;
  const mastered = readable.filter(w => store.strength(p, w.fa) >= 4).length;
  const sentences = SENTENCE_LIST.filter(s => s.unit < p.unitsDone).length;
  const read = (p.read ?? []).length;
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = store.dayDate(); d.setDate(d.getDate() - i);
    const iso = store.isoDate(d);
    const daily = p.daily[iso] ?? {};
    days.push({
      iso,
      label: fmtDate(d, { weekday: 'short' }),
      date: fmtDate(d, i === 13 || d.getDate() === 1 ? { day: 'numeric', month: 'short' } : { day: 'numeric' }), // (the month where it starts)
      // (Days before 8 Dec 2026 weren't recorded: a finished puzzle shows it.)
      active: !!(p.days?.[iso]) || iso === p.streak.last || Object.values(daily).some(g => g?.done),
      games: ['dots', 'vazhe', 'groups', 'hive'].filter(g => solved(daily[g])),
    });
  }
  const tile = (n, of, label) => `<div class="stat-tile"><b>${n}</b>${of !== null ? `<small>/ ${of}</small>` : ''}<span>${label}</span></div>`;
  root.innerHTML = `
    <h1 class="title">${tr('Progress')} <span class="fa" lang="fa">پیشرفت</span></h1>
    <div class="stat-tiles">
      ${tile(letters, allLetters, tr('letters learned'))}
      ${tile(readable.length, WORD_LIST.length, tr('words you can read'))}
      ${tile(mastered, readable.length, tr('words mastered'))}
      ${tile(read, sentences, tr('sentences read'))}
      ${tile(store.liveStreak(p), null, tr('day streak 🔥'))}
      ${tile(p.streak.best ?? store.liveStreak(p), null, tr('best streak'))}
      ${tile(p.streak.freezes ?? 0, 2, tr('streak freezes 🥶'))}
      ${tile(p.xp, null, tr('XP 💎'))}
    </div>
    ${canShare() ? `<div class="row center stats-share"><button class="btn share-btn">${shareLabel()}</button></div>` : ''}
    <h2>${tr('Last two weeks')}</h2>
    <div class="cal-wrap"><div class="cal">
      ${days.map(d => `<div class="cal-day ${d.active ? 'on' : ''}${d.iso === store.today() ? ' today' : ''}" title="${esc(d.iso)}" tabindex="0" data-iso="${esc(d.iso)}">
        <small>${esc(d.label)}</small>
        <small class="cal-date">${esc(d.date)}</small>
        <span class="cal-mid"><span class="cal-dot">${d.active ? '✓' : ''}</span><span class="cal-games">${d.games.map(g => `<i class="${g}"></i>`).join('')}</span></span>
      </div>`).join('')}
    </div></div>
    <p class="cal-detail"></p>
    <p class="hint">${tr('Tap a day to see what you did. ✓ = practiced that day. • Dots, ▪ Word, ◆ Groups, ⬢ Hive solved. Every 7-day streak earns a freeze (up to 2), which saves your streak if you miss one day.').replace(/[•▪◆⬢]/g, c => `<i class="cal-mark ${{ '•': 'dots', '▪': 'vazhe', '◆': 'groups', '⬢': 'hive' }[c]}"></i>`)}</p>
    <h2>${tr('Badges')}</h2>
    <div class="badges">
      ${BADGES.map(b => {
        const got = p.badges?.[b.id];
        return `<div class="badge-tile ${got ? 'got' : ''}" title="${esc(b.desc)}" tabindex="0" data-id="${b.id}">
          <span class="bicon">${got ? b.icon : '🔒'}</span>
          <b>${esc(b.name)}</b>
          <small>${esc(b.desc)}</small>
        </div>`;
      }).join('')}
    </div>`;
  // Share how it's going, any day.
  const sb = root.querySelector('.share-btn');
  if (sb) sb.onclick = progressShare(p);

  // Tap a badge: an earned one flips over and shines; a locked one shakes
  // and says what's left.
  root.querySelectorAll('.badge-tile').forEach(el => {
    const b = BADGES.find(x => x.id === el.dataset.id);
    const tap = () => {
      if (!el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      el.getAnimations().forEach(a => a.cancel());
      root.querySelector('.badge-left')?.remove();
      if (el.classList.contains('got')) {
        el.animate([{ transform: 'perspective(500px) rotateY(0)' }, { transform: 'perspective(500px) rotateY(360deg) scale(1.08)', offset: .8 }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.3, .8, .4, 1)' });
        el.classList.remove('shine'); void el.offsetWidth; el.classList.add('shine');
        sound.ding();
        // And a button to share it, for a few seconds.
        if (b && canShare() && !el.querySelector('.badge-share')) {
          const pic = card({ title: b.name, big: b.icon, line: tr('{name} earned a new badge!', { name: p.name }), sub: readable.length ? trn('Can now read {n} Persian word', 'Can now read {n} Persian words', readable.length) : '', avatar: p.avatar, outfit: catOutfit(p) }); // (not the badge's description: it's written to the player)
          pic.catch(() => {});
          const btn = document.createElement('button');
          btn.className = 'badge-share';
          btn.textContent = shareLabel();
          btn.onclick = e => { e.stopPropagation(); share(pic, tr('{name} earned the “{badge}” badge in Eneri!', { name: p.name, badge: b.name }), btn); };
          el.append(btn);
          // (Until a tap anywhere else.)
          const off = e => { if (e.target !== btn) { btn.remove(); removeEventListener('pointerdown', off, true); } };
          addEventListener('pointerdown', off, true);
        }
      } else {
        el.animate([{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-3deg)' }, { transform: 'translateX(5px) rotate(2deg)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 400 });
        const t = document.createElement('span');
        t.className = 'badge-left';
        t.textContent = b?.left?.(p) ?? tr('Not yet');
        el.append(t);
        setTimeout(() => t.remove(), 2500);
      }
    };
    el.onclick = tap;
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } };
  });

  // Tap a day: what happened then.
  const detail = root.querySelector('.cal-detail');
  root.querySelectorAll('.cal-day').forEach(el => {
    const show = () => {
      root.querySelectorAll('.cal-day.sel').forEach(x => x.classList.remove('sel'));
      el.classList.add('sel');
      const d = days.find(x => x.iso === el.dataset.iso);
      const xp = p.xpDays?.[d.iso] ?? 0;
      const date = fmtDate(new Date(`${d.iso}T12:00`), { weekday: 'long', month: 'short', day: 'numeric' });
      const games = d.games.map(g => `<span class="nowrap"><i class="cal-mark ${g}"></i>${({ dots: tr('Dots'), vazhe: tr('Word'), groups: tr('Groups'), hive: tr('Hive') }[g])}</span>`);
      detail.innerHTML = `<b>${esc(date)}</b>: ${d.active || xp
        ? [tr('{n} XP', { n: xp }), games.length ? tr('solved {games}', { games: games.join(', ') }) : ''].filter(Boolean).join(' · ')
        : tr('no practice')}`;
      detail.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 200 });
    };
    el.onclick = show;
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } };
  });

  // Every word you can read, at the end.
  if (readable.length) {
    const words = document.createElement('section');
    words.className = 'stats-words';
    words.id = 'words';
    root.append(words);
    renderWords(words, p, { embedded: true });
  }
}
