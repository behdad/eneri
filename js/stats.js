// Progress: letters, words, sentences, streaks and the last two weeks, and
// at the end every word you can read (words.js).

import { UNITS } from './data/letters.js?v=029b3437cf';
import { WORD_LIST, SENTENCE_LIST, wordsUpTo } from './content.js?v=f99233250d';
import { esc, toast } from './util.js?v=629645faed';
import * as store from './store.js?v=54ce783302';
import * as sound from './sound.js?v=37b0d5b36e';
import { card, share, shareLabel } from './share.js?v=4d18881ab9';
import { renderWords } from './words.js?v=dc95c410b1';
import { BADGES } from './badges.js?v=4b765af291';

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
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
      active: !!(p.days?.[iso]) || iso === p.streak.last,
      games: ['dots', 'vazhe', 'groups'].filter(g => daily[g]?.done),
    });
  }
  const tile = (n, of, label) => `<div class="stat-tile"><b>${n}</b>${of !== null ? `<small>/ ${of}</small>` : ''}<span>${label}</span></div>`;
  root.innerHTML = `
    <h1 class="title">Progress <span class="fa" lang="fa">پیشرفت</span></h1>
    <div class="stat-tiles">
      ${tile(letters, allLetters, 'letters learned')}
      ${readable.length ? `<a class="stat-link" href="#/words">${tile(readable.length, WORD_LIST.length, 'words you can read ↓')}</a>` : tile(readable.length, WORD_LIST.length, 'words you can read')}
      ${tile(mastered, readable.length, 'words mastered')}
      ${tile(read, sentences, 'sentences read')}
      ${tile(store.liveStreak(p), null, 'day streak 🔥')}
      ${tile(p.streak.best ?? store.liveStreak(p), null, 'best streak')}
      ${tile(p.streak.freezes ?? 0, 2, 'streak freezes 🧊')}
      ${tile(p.xp, null, 'XP ✨')}
    </div>
    <h2>Last two weeks</h2>
    <div class="cal">
      ${days.map(d => `<div class="cal-day ${d.active ? 'on' : ''}" title="${esc(d.iso)}" role="button" tabindex="0" data-iso="${esc(d.iso)}">
        <small>${esc(d.label)}</small>
        <span class="cal-dot">${d.active ? '✓' : ''}</span>
        <span class="cal-games">${d.games.map(g => ({ dots: '•', vazhe: '▪', groups: '◆' }[g])).join('')}</span>
      </div>`).join('')}
    </div>
    <p class="cal-detail" aria-live="polite"></p>
    <p class="hint">Tap a day to see what you did. ✓ = practiced that day. • Dots, ▪ Word, ◆ Groups solved. Every 7-day streak earns a freeze (up to 2), which saves your streak if you miss one day.</p>
    <h2>Badges</h2>
    <div class="badges">
      ${BADGES.map(b => {
        const got = p.badges?.[b.id];
        return `<div class="badge-tile ${got ? 'got' : ''}" title="${esc(b.desc)}" role="button" tabindex="0" data-id="${b.id}">
          <span class="bicon">${got ? b.icon : '🔒'}</span>
          <b>${esc(b.name)}</b>
          <small>${esc(b.desc)}</small>
        </div>`;
      }).join('')}
    </div>`;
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
        if (b && !el.querySelector('.badge-share')) {
          const pic = card({ title: b.name, big: b.icon, line: `${p.name} earned a new badge!`, sub: b.desc, avatar: p.avatar });
          pic.catch(() => {});
          const btn = document.createElement('button');
          btn.className = 'badge-share';
          btn.textContent = shareLabel();
          btn.onclick = e => { e.stopPropagation(); share(pic, `${p.name} earned the “${b.name}” badge in Eneri!`, toast); };
          el.append(btn);
          setTimeout(() => btn.remove(), 5000);
        }
      } else {
        el.animate([{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-3deg)' }, { transform: 'translateX(5px) rotate(2deg)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 400 });
        const t = document.createElement('span');
        t.className = 'badge-left';
        t.textContent = b?.left?.(p) ?? 'Not yet';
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
      const date = new Date(`${d.iso}T12:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
      const games = d.games.map(g => ({ dots: 'Dots', vazhe: 'Word', groups: 'Groups' }[g]));
      detail.innerHTML = `<b>${esc(date)}</b>: ${d.active || xp
        ? [`${xp} XP`, games.length ? `solved ${games.join(', ')}` : ''].filter(Boolean).join(' · ')
        : 'no practice'}`;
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
