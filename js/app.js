// App shell: hash router and screens.

import * as store from './store.js?v=54ce783302';
import { UNITS, LETTERS, ALPHABET_ORDER } from './data/letters.js?v=029b3437cf';
import { WORD_LIST, knownLetters, wordsUpTo, vowelsOn, shown, shownLetters } from './content.js?v=f99233250d';
import { wordHTML, forms, alone } from './persian.js?v=d25a07e14c';
import { mountTrace } from './trace.js?v=bacae8ac97';
import { buildLesson, buildPractice, buildFocused, runLesson, whereHTML, writeIn, letterTip, letterAttr } from './learn.js?v=f95ddfa2f6';
import { card as shareCard, share, shareLabel } from './share.js?v=efc00c7496';
import { photobooth } from './photobooth.js?v=f7c74e0497';
import { esc, $, $$, toast, avatarHTML, isPhoto } from './util.js?v=629645faed';
import { renderDots, dotsStatus } from './games/dots.js?v=e42f8f56cb';
import { renderWordle, wordleStatus } from './games/wordle.js?v=8d357e822a';
import { renderGroups, groupsStatus } from './games/groups.js?v=de2db85456';
import { renderCards } from './cards.js?v=6e650ef58c';
import { renderRead } from './read.js?v=4f281777c2';
import { renderStats } from './stats.js?v=97bc427c48';
import { renderWords } from './words.js?v=2668bb15a9';
import { digitsExercises } from './digits.js?v=a1dd6ba45a';
import * as drive from './drive.js?v=5076354cab';
import { award, BADGES } from './badges.js?v=4b765af291';
import { celebrate as flair, cheer, finale } from './flair.js?v=6e184b3960';
import * as sound from './sound.js?v=3dbbd3435c';
import { CAT_SVG, windowSVG, skyNow } from './cat-svg.js?v=cb650e9d74';

const app = document.getElementById('app');
const AVATARS = ['🐱', '🦉', '🌈', '🐘', '🦒', '🐙', '🐳', '🐢', '🦋', '🐼', '🦁', '🐬', '🌻', '🍉', '🐡', '🚀', '🦕', '🤖'];

let cleanup = null;

function go(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  window.scrollTo(0, 0);
  const p = store.current();
  document.body.classList.toggle('style-vazir', p?.settings.letterStyle === 'vazir');
  applyTheme(p);
  setTimeout(flushBadges, 600);
  const [, view, arg] = (location.hash || '#/').split('/');
  if (view === 'fun') return renderFun(p, arg, (location.hash.split('/')[3] ?? ''));
  if (!p && view !== 'new') return renderProfiles();
  // Opening the app's address (no #…) starts at "Who's playing?".
  if (!location.hash) return renderProfiles();
  switch (view) {
    case 'profiles': return renderProfiles();
    case 'new': return renderNewProfile();
    case 'lesson': return renderLesson(p, Number(arg));
    case 'practice': return renderLesson(p, 'practice');
    case 'numbers': return renderLesson(p, 'numbers');
    case 'letters': return renderLetters(p, arg);
    case 'dots': return mountGame(p, renderDots);
    case 'word':
    case 'vazhe': return mountGame(p, renderWordle);
    case 'groups': return mountGame(p, renderGroups);
    case 'progress': return mountGame(p, renderStats);
    case 'words': return mountGame(p, renderWords);
    case 'read': {
      if (p.unitsDone === 0) return go('#/');
      return mountGame(p, (root, q) => renderRead(root, q, arg === 'sentences' ? 'sentences' : 'stories'));
    }
    case 'cards': {
      if (p.unitsDone === 0) return go('#/');
      app.innerHTML = `${header(p, { back: '#/' })}<main class="card game-card"></main>`;
      const root = $('main', app);
      renderCards(root, p);
      app._keyHandler = root._keyHandler;
      return;
    }
    case 'settings': return renderSettings(p);
    default: return renderHome(p);
  }
}

// ---- #/fun: try the animations without playing for them ---------------------
// A hidden page (not linked from the app).  Each one also has its own
// address, to run it straight away: #/fun/cheer, #/fun/write/خ, ...
// (The logo's round trip and the title's falling dot play on their own a
// few seconds after any page load.)

const FUN = [
  ['write', '✍️', 'A letter writes itself', 'The new-letter card: the body wipes in right to left, then the dots.'],
  ['card', '🔎', 'Letter card', 'Tap a letter at the top of a lesson: its card grows to the middle and writes itself.'],
  ['cheer', '😘', '5 in a row', 'Your emoji dances and gets kisses; the cat in the feedback bar flips.'],
  ['celebrate', '🎉', 'Celebration', 'The cat jumps, “\u2067آفرین!\u2069”, and dots burst out (end of a game or practice).'],
  ['unlock', '🔓', 'Lesson unlocked', 'Home, with the next lesson popping open on the path.'],
  ['streak', '🔥', 'Streak goes up', 'First lesson of the day: the day count flips up, the cat and your emoji hop.'],
  ['stars', '⭐', 'Stars fly home', 'New stars from a lesson fly into its bubble on the path.'],
  ['sleep', '😴', 'Sleepy cat', 'Left alone 30s on “Who’s playing?”, the cat dozes off. Tap to wake it, stroke it (drag across it) to make it purr, drag its red dot around, or pull it off its spot to carry it.'],
  ['goal', '🎯', 'Daily goal reached', 'Home, with today’s goal bar filling up the moment you pass it.'],
  ['switch', '🔄', 'Switch player', 'Your emoji flies up and flips into the next player’s. (It really switches.)'],
  ['lesson-done', '🎊', 'Lesson complete', 'The letters you know (the new ones bigger) circle your emoji and become \u2067آفرین!\u2069'],
  ['finale', '🏆', 'Every letter learned', 'The last lesson: the same, longer, with the whole alphabet.'],
  ['window', '🌙', 'The window', 'The view behind the cat follows the clock and the season: day, dusk, night (the cat’s eyes glow, and it dozes sooner), dawn; snow from November to April. Tap to step through them.'],
  ['word-win', '🟩', 'Word: a win', 'The winning row hops, right to left, with a ding.'],
  ['walk', '🐾', 'The cat walks the path', 'Home, after a lesson: the little cat trots from it to the next one, and sits there.'],
  ['sill-toys', '❄️', 'Windowsill toys', 'At night, with snow: tap a snowflake (the cat swats at it), the stars (each its own note), the moon, a shutter (close both!), the basil.'],
  ['path-cat', '🐈‍⬛', 'Tap the path cat', 'Home: the little cat by the next lesson stretches, yawns and points at it.'],
  ['word-tile', '🔤', 'Word: tap a tile', 'In the Word game, tap a checked letter to see which letter it is.'],
];

function renderFun(p, what, extra) {
  const letter = decodeURIComponent(extra || '') || pickWriteLetter(p);
  const run = name => {
    if (name === 'unlock') {
      if (!p || p.unitsDone < 1 || p.unitsDone >= UNITS.length) return toast('Needs a player who has done a lesson');
      pendingUnlock = p.unitsDone;
      go('#/');
      // Home renders on hashchange; wait for it, then jump to the bubble
      // (the path is below the fold), where it plays.
      let tries = 0;
      const find = () => {
        const n = $('.path .node[data-unlock="unlocking"]', app);
        if (!n && ++tries < 40) return requestAnimationFrame(find);
        n?.scrollIntoView({ block: 'center' });
      };
      requestAnimationFrame(find);
      return;
    }
    if (name === 'streak') {
      const box = $('.fun-write', app), n = store.liveStreak(p) || 1;
      box.innerHTML = `<div class="done-screen"><div class="done-pair"><img class="mascot" src="icons/cat.svg?v=0cbecd7a20" alt="" width="140" height="140">${p?.avatar ? `<span class="done-avatar">${avatarHTML(p.avatar)}</span>` : ''}</div>
        <p class="stats-line">${statHTML('✨', '+12', 'XP')}${statHTML('✅', 9, 'correct')}${statHTML('🔥', n, 'day streak', 'streak')}</p></div>`;
      box.scrollIntoView({ block: 'center' });
      return streakTick($('.streak', box), n, n + 1, $('.done-pair', box), 700);
    }
    if (name === 'stars') {
      if (!p || p.unitsDone < 1) return toast('Needs a player who has done a lesson');
      const unit = p.unitsDone - 1;
      pendingStars = { unit, from: 0, to: p.stars?.[unit] || 3 };
      go('#/');
      let tries = 0;
      const find = () => {
        const n = $$('.path .node', app)[unit];
        if (!n && ++tries < 40) return requestAnimationFrame(find);
        n?.scrollIntoView({ block: 'center' });
      };
      requestAnimationFrame(find);
      return;
    }
    if (name === 'sill-toys') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ phase: 'night', snow: true })}<button class="mascot-btn" aria-label="The cat">${CAT_SVG}</button></div><p class="hint">Tap a snowflake, a star, the moon, a shutter or the basil.</p></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle', 'glow');
      sillToys($('.sill', box));
      box.scrollIntoView({ block: 'center' });
      return;
    }
    if (name === 'path-cat') {
      if (!p || p.unitsDone >= UNITS.length) return toast('Needs a player with lessons left');
      go('#/');
      let tries = 0;
      const find = () => {
        const c = $('.path .path-cat', app);
        if (!c && ++tries < 40) return requestAnimationFrame(find);
        c?.scrollIntoView({ block: 'center' });
        setTimeout(() => c?.click(), 700);
      };
      requestAnimationFrame(find);
      return;
    }
    if (name === 'word-tile') {
      const box = $('.fun-write', app);
      const word = ['ب', 'ا', 'ر', 'ا', 'ن'], sc = ['correct', 'absent', 'present', 'correct', 'absent'];
      box.innerHTML = `<div class="fun-demo"><div class="game"><div class="board" style="--len:5"><div class="brow scored" dir="rtl">${word.map((l, i) => `<span class="cell ${sc[i]}" data-l="${esc(l)}" style="--d:${i}"><span class="fa" lang="fa">${esc(alone(l))}</span></span>`).join('')}<span class="joined fa" lang="fa">${wordHTML(word)}</span></div></div></div><p class="hint">Tap a letter.</p></div>`;
      box.onclick = e => { const c = e.target.closest('.cell[data-l]'); if (c) letterTip(c); };
      box.scrollIntoView({ block: 'center' });
      return;
    }
    if (name === 'window') {
      const box = $('.fun-write', app);
      const all = ['day', 'dusk', 'night', 'dawn'];
      let k = all.indexOf(skyNow().phase), snow = skyNow().snow;
      const show = () => {
        const phase = all[k];
        box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ phase, snow })}<button class="mascot-btn" aria-label="Next">${CAT_SVG}</button></div>
          <div class="row center"><button class="btn small sky-next">${{ day: '☀️ Day', dusk: '🌇 Dusk', night: '🌙 Night', dawn: '🌅 Dawn' }[phase]} → next</button><button class="btn small sky-snow">${snow ? '❄️ Snow: on' : '❄️ Snow: off'}</button></div></div>`;
        const svg = $('.mascot-btn svg', box);
        svg.classList.add('idle');
        svg.classList.toggle('glow', phase === 'night');
        $('.sky-next', box).onclick = $('.mascot-btn', box).onclick = () => { k = (k + 1) % all.length; show(); };
        $('.sky-snow', box).onclick = () => { snow = !snow; show(); };
        sillToys($('.sill', box));
      };
      show();
      box.scrollIntoView({ block: 'center' });
      return;
    }
    if (name === 'word-win') {
      const box = $('.fun-write', app);
      const word = ['ز', 'ن', 'ب', 'و', 'ر'];
      const play = () => {
        box.innerHTML = `<div class="fun-demo"><div class="game"><div class="board" style="--len:5"><div class="brow scored flip" dir="rtl">${word.map((l, i) => `<span class="cell correct" style="--d:${i}"><span class="fa" lang="fa">${esc(alone(l))}</span></span>`).join('')}<span class="joined fa" lang="fa">${wordHTML(word)}</span></div></div></div><p class="hint">Tap to play it again.</p></div>`;
        const row = $('.brow', box);
        winWave(row, 5);
        box.onclick = play;
      };
      play();
      box.scrollIntoView({ block: 'center' });
      return;
    }
    if (name === 'walk') {
      if (!p || p.unitsDone < 1 || p.unitsDone >= UNITS.length) return toast('Needs a player who has done a lesson');
      pendingUnlock = p.unitsDone;
      go('#/');
      let tries = 0;
      const find = () => {
        const n = $('.path .node[data-unlock="unlocking"]', app);
        if (!n && ++tries < 40) return requestAnimationFrame(find);
        n?.scrollIntoView({ block: 'center' });
      };
      requestAnimationFrame(find);
      return;
    }
    if (name === 'sleep') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="sill">${windowSVG()}<button class="mascot-btn" aria-label="Wake the cat">${CAT_SVG}</button></div><p class="hint">It dozes off after a moment of quiet here (30s on the real page). Tap it.</p>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      box.scrollIntoView({ block: 'center' });
      sleepyCat(cat, 1500);
      sillToys($('.sill', box));
      dotToy(cat);
      strokeable(cat);
      carryable(cat);
      cat.onclick = () => cat._wake();
      return;
    }
    if (name === 'switch') {
      const ps = store.profiles();
      if (!p || ps.length < 2) return toast('Needs two players');
      const q = ps[(ps.findIndex(x => x.id === p.id) + 1) % ps.length];
      store.select(q.id);
      return flyAvatar($('.top .avatar', app), { swapTo: q.avatar, then: () => go('#/') });
    }
    if (name === 'lesson-done') {
      const n = Math.max(1, p?.unitsDone ?? 1);
      return finale(p?.avatar, UNITS.slice(0, n).flatMap(u => u.letters), { fresh: UNITS[n - 1].letters });
    }
    if (name === 'goal') {
      if (!p) return toast('Needs a player');
      go('#/');
      let tries = 0;
      const find = () => {
        if (!$('.goal', app) && ++tries < 40) return requestAnimationFrame(find);
        window.scrollTo(0, 0);
        playGoal(40);
      };
      requestAnimationFrame(find);
      return;
    }
    if (name === 'finale') return finale(p?.avatar, ALPHABET, { long: true });
    if (name === 'card') {
      const a = $('.fun-letter.on', app);
      a.scrollIntoView({ block: 'center' });
      return letterTip($('.fa', a));
    }
    if (name === 'celebrate') return flair({ text: 'آفرین!', sub: 'Meow! All dots found!' });
    if (name === 'cheer') {
      const fb = $('.fun-fb', app);
      fb.hidden = false;
      fb.scrollIntoView({ block: 'nearest' });
      fb.classList.remove('hot'); void fb.offsetWidth; fb.classList.add('hot');
      sound.meow({ delay: 0.15, pitch: 1.1 });
      return cheer(p?.avatar || '🐱');
    }
    if (name === 'write') {
      const box = $('.fun-write', app);
      const f = forms(letter);
      box.innerHTML = `<div class="intro-card">
        <div class="intro-big">${fa(letter)}</div>
        <div class="intro-forms" ${Object.keys(f).length < 2 ? 'hidden' : ''}>
          ${['final', 'medial', 'initial', 'isolated'].filter(k => f[k]).map(k => `<div><span class="fa form">${esc(alone(f[k]))}</span><small>${k}</small></div>`).join('')}
        </div></div>`;
      const c = $('.intro-card', box);
      c.scrollIntoView({ block: 'center' });
      writeIn([$('.intro-big .fa', c), ...[...$$('.intro-forms:not([hidden]) .form', c)].reverse()]);
    }
  };
  app.innerHTML = `
    ${p ? header(p, { back: '#/' }) : ''}
    <main class="card fun">
      <h1 class="title">Fun <span class="fa" lang="fa" dir="rtl">بازی</span></h1>
      <p class="lead">Try the animations without playing for them. Each one also has its own address, like <code>#/fun/cheer</code> or <code>#/fun/write/خ</code>. Pick a letter below for the letter ones.</p>
      <div class="fun-list">
        ${FUN.map(([id, icon, name, desc]) => `<button class="tool fun-btn" data-fun="${id}"><span class="tool-icon" aria-hidden="true">${icon}</span><span class="tool-text"><b>${name}</b><small>${esc(desc)}</small></span></button>`).join('')}
      </div>
      <div class="fun-letters" dir="rtl">${UNITS.flatMap(u => u.letters).map(l => `<a class="fun-letter${l === letter ? ' on' : ''}" href="#/fun/${what === 'card' ? 'card' : 'write'}/${encodeURIComponent(l)}">${fa(l)}</a>`).join(' ')}</div>
      <div class="fun-write"></div>
      <div class="feedback good fun-fb" hidden><img class="fb-cat" src="icons/cat.svg?v=0cbecd7a20" alt="" width="56" height="56"><div class="fb-text"><strong>5 in a row! <span lang="fa" dir="rtl">آفرین!</span></strong></div></div>
    </main>`;
  $$('.fun-btn', app).forEach(b => b.onclick = () => run(b.dataset.fun));
  if (what) setTimeout(() => run(what), 50);
}

// The letter to write: the player's newest, or a nice one with dots.
function pickWriteLetter(p) {
  const learned = p ? UNITS.slice(0, Math.max(1, p.unitsDone)).flatMap(u => u.letters) : [];
  return learned.at(-1) || 'خ';
}

// Leaving a lesson half-way (Android back button/gesture) asks first.
let currentHash = location.hash;
window.addEventListener('hashchange', () => {
  const lesson = $('.lesson-card', app);
  if (lesson?._inProgress?.() && !confirm('Leave this lesson? Your answers so far won’t count.')) {
    history.pushState(null, '', currentHash);
    return;
  }
  currentHash = location.hash;
  route();
});

// Tap an example word (lesson intros, the Letters page, the lesson recap):
// its emoji bounces and a bubble says what it means and how it sounds,
// even with English or pinglish turned off.  A tap on one of its letters
// opens that letter's card.
document.addEventListener('click', e => {
  const ex = e.target.closest('.example[data-en]');
  document.querySelector('.word-tip')?.remove();
  if (!ex) return;
  // A tap on one letter of the word: that letter's card instead.
  const l = e.target.closest('.l[data-l]');
  if (l && LETTERS[l.dataset.l]) {
    l.animate?.([{ color: 'var(--accent)' }, { color: 'var(--accent)', offset: .7 }, {}], { duration: 900 });
    return letterTip(l);
  }
  $('.emoji', ex)?.animate([{ transform: 'none' }, { transform: 'translateY(-10px) scale(1.25)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3, 1.6, .5, 1)' });
  const tip = document.createElement('div');
  tip.className = 'word-tip';
  tip.setAttribute('role', 'status');
  tip.innerHTML = `<b>${esc(ex.dataset.en)}</b> <i>${esc(ex.dataset.pg)}</i>`;
  document.body.append(tip);
  const r = ex.getBoundingClientRect();
  const left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2));
  tip.style.left = `${left + scrollX}px`;
  tip.style.top = `${r.top + scrollY - tip.offsetHeight - 8}px`;
  tip.style.setProperty('--arrow', `${r.left + r.width / 2 - left}px`);
  setTimeout(() => tip.remove(), 2600);
});

// The names in the top row go to the app's plain address ("Who's
// playing?"), without a #… and without reloading the page.  Three quick
// taps on either open the #/fun page instead.
let titleTaps = [];
document.addEventListener('click', e => {
  const a = e.target.closest('a.home-link');
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const now = performance.now();
  titleTaps = [...titleTaps.filter(t => now - t < 1200), now];
  if (titleTaps.length >= 3) { titleTaps = []; return go('#/fun'); }
  if (location.hash) history.pushState(null, '', location.pathname + location.search);
  currentHash = '';
  route();
});

// The little cat by the title can be dragged around: it follows the finger,
// leaning the way it goes, and let go, it springs home with a meow; flung
// hard, it spins on the way back.  A drag is never a tap on the title.
let catDragged = false;
document.addEventListener('pointerdown', e => {
  const cat = e.target.closest?.('.brand-cat');
  if (!cat || !cat.animate || e.button > 0) return;
  e.preventDefault();
  const x0 = e.clientX, y0 = e.clientY, base = cat.classList.contains('flip') ? ' scaleX(-1)' : '';
  let at = [0, 0], tilt = 0, moved = false, v = [0, 0], last = [x0, y0, performance.now()];
  try { cat.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
  const move = ev => {
    if (ev.pointerId !== e.pointerId) return;
    const dx = ev.clientX - x0, dy = ev.clientY - y0;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    if (!moved) { moved = true; cat.classList.add('held'); cat.getAnimations().forEach(a => a.cancel()); }
    const t = performance.now(), dt = Math.max(1, t - last[2]);
    v = [(ev.clientX - last[0]) / dt, (ev.clientY - last[1]) / dt];
    last = [ev.clientX, ev.clientY, t];
    tilt = Math.max(-30, Math.min(30, tilt * .7 + v[0] * 12));
    at = [dx, dy];
    cat.style.transform = `translate(${dx}px, ${dy}px) rotate(${tilt.toFixed(1)}deg)${base}`;
  };
  const up = ev => {
    if (ev.pointerId !== e.pointerId) return;
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    if (!moved) return;
    catDragged = true;
    setTimeout(() => { catDragged = false; }, 50);
    const flung = Math.hypot(...v) > 1.2;
    const from = cat.style.transform;
    cat.style.transform = '';
    cat.animate([
      { transform: from },
      { transform: `translate(0, 0) rotate(${flung ? (v[0] > 0 ? 360 : -360) : 0}deg)${base}`, offset: .75 },
      { transform: `translate(0, 0) scale(1.15, .85)${base}`, offset: .88 },
      { transform: `translate(0, 0)${base}` },
    ], { duration: flung ? 800 : 600, easing: 'cubic-bezier(.3, 1.2, .5, 1)' }).finished.then(() => cat.classList.remove('held'), () => {});
    sound.meow({ pitch: 1.25 });
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
});
document.addEventListener('dragstart', e => { if (e.target.closest?.('.brand-cat')) e.preventDefault(); });
document.addEventListener('click', e => {
  if (catDragged && e.target.closest('a.home-link')) { e.preventDefault(); e.stopImmediatePropagation(); catDragged = false; }
}, true);

// Player menu: tap your avatar to switch player, add one, or open Settings.
document.addEventListener('click', e => {
  const btn = e.target.closest('.player-menu-btn');
  const open = $('.player-menu');
  if (open && !e.target.closest('.player-menu')) {
    open.remove();
    $('.player-menu-btn')?.setAttribute('aria-expanded', 'false');
    if (!btn) return;
    return;
  }
  if (!btn) return;
  const cur = store.current();
  const menu = document.createElement('div');
  menu.className = 'player-menu';
  menu.setAttribute('role', 'menu');
  menu.innerHTML = `
    ${store.profiles().map(q => `<button role="menuitem" class="pm-item ${q.id === cur?.id ? 'on' : ''}" data-id="${q.id}"><span class="pm-avatar">${avatarHTML(q.avatar)}</span><span>${esc(q.name)}</span>${q.id === cur?.id ? '<span class="pm-check">✓</span>' : ''}</button>`).join('')}
    <a role="menuitem" class="pm-item" href="#/new"><span class="pm-avatar">＋</span><span>New player</span></a>
    <hr>
    <a role="menuitem" class="pm-item" href="#/settings"><span class="pm-avatar">☁️</span><span>${drive.connected()
      ? `Google Drive<small class="pm-sub">All players · ${esc(driveStatusText(drive.getStatus()).replace('✓ ', '').replace('Synced with Google Drive', 'synced').replace(/\.$/, ''))}</small>`
      : `Back up to Google Drive<small class="pm-sub">All players on this device</small>`}</span></a>
    <a role="menuitem" class="pm-item" href="#/settings"><span class="pm-avatar">⚙️</span><span>Settings</span></a>`;
  btn.after(menu);
  btn.setAttribute('aria-expanded', 'true');
  // Switching player: your emoji flies to the middle, flips over into
  // theirs, and lands in their top bar.
  menu.querySelectorAll('.pm-item[data-id]').forEach(it => it.onclick = () => {
    menu.remove();
    btn.setAttribute('aria-expanded', 'false');
    if (it.dataset.id === cur?.id) return;
    if (app._picking) return;
    store.select(it.dataset.id);
    flyAvatar(btn, { swapTo: store.current().avatar, then: () => go('#/') });
  });
  menu.querySelectorAll('a.pm-item').forEach(a => a.addEventListener('click', () => menu.remove()));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') $('.player-menu')?.remove();
});

// "Report a problem" (Settings → Help & feedback): a GitHub issue or an
// email, started with what helps find a bug, and nothing personal.
function deviceInfo(p) {
  const st = p?.settings ?? {};
  const v = new URL(import.meta.url).searchParams.get('v') ?? 'dev';
  return [
    `Eneri: ${v}`,
    `Browser: ${navigator.userAgent}`,
    `Screen: ${innerWidth}×${innerHeight} @${devicePixelRatio}x, ${matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'}${standalone() ? ', installed' : ''}`,
    `Language: ${navigator.language}`,
    `Theme: ${themeMode(p)}${isDark() ? ' (dark)' : ''}`,
    p ? `Lessons done: ${p.unitsDone} / ${UNITS.length}` : 'No player',
    p ? `Settings: English ${st.english ? 'on' : 'off'}, pinglish ${st.pinglish ? 'on' : 'off'}, vowel marks ${st.vowels ?? 'auto'}, letters ${st.letterStyle ?? 'naskh'}, keyboard ${st.keyboard ?? 'alpha'}, sound ${st.sound === false ? 'off' : 'on'}` : '',
    `Google Drive: ${drive.connected() ? drive.getStatus()?.state ?? 'connected' : 'not connected'}`,
  ].filter(Boolean).join('\n');
}
function reportURL(kind, p) {
  const body = `What happened?\n\n\nWhat did you expect?\n\n\n---\n${deviceInfo(p)}\n`;
  return kind === 'github'
    ? `https://github.com/behdad/eneri/issues/new?body=${encodeURIComponent(body)}`
    : `mailto:eneri@behdad.org?subject=${encodeURIComponent('Eneri feedback')}&body=${encodeURIComponent(body)}`;
}

// Theme: Light (the default: white, like paper), Dark, or Automatic (follows
// the device).  It belongs to the device, not the player, so it can be set
// before there is a player: the sun/moon button in the top row of the
// player-less pages ("Who's playing?", a new player) flips it; with a
// player, it's in Settings (with Automatic too).
// Players saved before this kept the theme in their settings; that is
// still honoured until the device has a choice of its own.
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const THEME_KEY = 'eneri-theme';
function themeMode(p) {
  let mode = null;
  try { mode = localStorage.getItem(THEME_KEY); } catch {}
  return mode ?? p?.settings?.theme ?? 'light';
}
function setThemeMode(mode) {
  try { localStorage.setItem(THEME_KEY, mode); } catch {}
  applyTheme(store.current());
}
const isDark = () => document.documentElement.classList.contains('dark');
function applyTheme(p) {
  const mode = themeMode(p);
  const dark = mode === 'dark' || (mode === 'auto' && darkQuery.matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#111112' : '#c84e4e');
  $$('.theme-btn').forEach(b => { b.innerHTML = themeIcon(); b.setAttribute('aria-label', themeLabel()); b.title = themeLabel(); });
  $$('input[name=theme]').forEach(r => { r.checked = r.value === mode; });
}
darkQuery.addEventListener?.('change', () => applyTheme(store.current()));
const SUN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z" fill="currentColor"/></svg>';
// The button shows what a tap switches to.
const themeIcon = () => isDark() ? SUN : MOON;
const themeLabel = () => isDark() ? 'Switch to light theme' : 'Switch to dark theme';
const themeButtonHTML = () => `<button class="icon-btn theme-btn" aria-label="${themeLabel()}" title="${themeLabel()}">${themeIcon()}</button>`;
document.addEventListener('click', e => {
  if (e.target.closest('.theme-btn')) setThemeMode(isDark() ? 'light' : 'dark');
});

// ---- Install as an app -------------------------------------------------------
// Android/desktop Chrome fire beforeinstallprompt; iOS Safari needs the
// Share → Add to Home Screen steps instead.
let installEvent = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function installDismissed() {
  try { return localStorage.getItem('eneri-install-dismissed') === '1'; } catch { return false; }
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvent = e;
  if (!location.hash || ['#/', '#/profiles', '#/settings'].includes(location.hash)) route();
});
window.addEventListener('appinstalled', () => { installEvent = null; route(); });

function installHTML() {
  if (standalone() || installDismissed()) return '';
  if (installEvent) {
    return `<div class="install"><span>📲 Install Eneri on this device: it opens like an app and keeps your progress safe.</span>
      <span class="row"><button class="btn primary small install-go">Install app</button><button class="btn small install-no" aria-label="Dismiss">Not now</button></span></div>`;
  }
  if (isIOS) {
    return `<div class="install"><span>📲 Add Eneri to your Home Screen: tap <b>Share</b> then <b>Add to Home Screen</b>. It opens like an app and keeps your progress safe.</span>
      <span class="row"><button class="btn small install-no" aria-label="Dismiss">Got it</button></span></div>`;
  }
  return '';
}

// ---- Google Drive sync UI ---------------------------------------------------

function cloudClass() {
  const st = drive.getStatus().state;
  return st === 'syncing' ? 'syncing' : st === 'expired' || st === 'error' ? 'warn' : st === 'waiting' ? 'waiting' : 'ok';
}

function driveStatusText(st) {
  const t = st.at ? new Date(st.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
  switch (st.state) {
    case 'syncing': return 'Syncing…';
    case 'ok': return `✓ Synced with Google Drive${t ? ` at ${t}` : ''}.`;
    case 'waiting': return 'Sync resumes by itself next time you’re on the home page.';
    case 'expired': return 'Sync paused: Google needs you to sign in again.';
    case 'error': return `Couldn’t sync: ${st.error ?? 'unknown error'}.`;
    default: return drive.connected() ? 'Connected to Google Drive.' : '';
  }
}

function playerNames() {
  return store.profiles().map(q => `${avatarHTML(q.avatar)} ${esc(q.name)}`).join(', ');
}

function driveSettingsHTML() {
  if (!drive.connected()) {
    return `<p class="hint"><b>Sync all players on this device</b> (${playerNames()}) with your Google Drive, and use them on your other devices too: connect the same Google account there and tap <b>Restore from Google Drive</b>. Eneri only gets a private, hidden folder of its own: it can’t see your other files. <a href="privacy.html">Privacy</a></p>
      <div class="row"><button class="btn primary drive-connect">🔗 Connect Google Drive</button></div>`;
  }
  const st = drive.getStatus();
  return `<p class="hint">Syncing <b>all players on this device</b>: ${playerNames()}.</p>
    <p class="hint drive-status">${driveStatusText(st)}</p>
    <div class="row">
      ${st.state === 'expired' ? '<button class="btn primary drive-connect">Reconnect</button>' : '<button class="btn drive-sync">⟳ Sync now</button>'}
      <button class="btn drive-off">Disconnect</button>
    </div>`;
}

async function driveConnect() {
  try {
    const changed = await drive.connect();
    drive.preload();
    toast(changed ? 'Progress loaded from Google Drive' : 'Connected to Google Drive');
  } catch (e) {
    toast(e.message || 'Could not connect');
  }
  route();
}

function wireDrive() {
  $$('.drive-connect', app).forEach(b => b.onclick = driveConnect);
  const sy = $('.drive-sync', app);
  if (sy) sy.onclick = async () => {
    if (drive.refreshOnGesture({ force: true })) return; // it syncs once Google answers
    const changed = await drive.sync();
    if (changed) route(); else refreshDriveStatus();
  };
  const off = $('.drive-off', app);
  if (off) off.onclick = () => {
    if (confirm('Stop syncing on this device? Your progress stays here and in Google Drive, and your other devices keep syncing.')) { drive.disconnect(); route(); }
  };
}

function refreshDriveStatus() {
  const el = $('.drive-status', app);
  if (el) el.textContent = driveStatusText(drive.getStatus());
}
drive.onStatus(st => {
  refreshDriveStatus();
  const c = $('.top .cloud', app);
  if (c) { c.className = `cloud ${cloudClass()}`; c.title = driveStatusText(st); c.setAttribute('aria-label', driveStatusText(st)); }
  if (st.state === 'expired' && (!location.hash || location.hash === '#/')) route();
});

function installSettingsHTML() {
  if (standalone()) return '<p class="hint">✓ Eneri is installed on this device.</p>';
  if (installEvent) return `<p class="hint">Install Eneri so it opens like an app and keeps your progress safe.</p>
    <div class="row"><button class="btn primary install-go">📲 Install app</button></div>`;
  if (isIOS) return '<p class="hint">On iPhone or iPad: tap <b>Share</b>, then <b>Add to Home Screen</b>. Installed, it opens like an app and Safari won’t clear your progress.</p>';
  return '<p class="hint">Use your browser’s menu to install Eneri (in Chrome: ⋮ → <b>Install app</b> or <b>Add to Home screen</b>). Installed, it opens like an app and keeps your progress safe.</p>';
}

function wireInstall() {
  const goBtn = $('.install-go', app);
  if (goBtn) goBtn.onclick = async () => {
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice.catch(() => ({}));
    installEvent = null;
    if (outcome === 'accepted') toast('Installed!');
    route();
  };
  const noBtn = $('.install-no', app);
  if (noBtn) noBtn.onclick = () => {
    try { localStorage.setItem('eneri-install-dismissed', '1'); } catch { /* ignore */ }
    const banner = $('.install', app);
    if (banner) banner.hidden = true;
  };
}
document.addEventListener('keydown', e => app._keyHandler?.(e));

function fa(text, cls = '') {
  return `<span class="fa ${cls}" lang="fa" dir="rtl">${esc(alone(text))}</span>`;
}

// A few seconds after each load (after the front-page cat's intro), the
// logo's letters sort themselves into "Irene" (Eneri backwards) and back:
// a CSS animation (.brand-word.flip).  Its timeline is anchored to the
// page load, so when the header is redrawn mid-animation the new copy
// carries on from the same point instead of starting over.
const LOGO_START = 4000, LOGO_END = LOGO_START + 4400;
// The first letter is always the capital: E becomes e as it hops to the
// end, i becomes I as it reaches the front, so the far end reads "Irene".
const ALT_CASE = { E: 'e', i: 'I' };
function brandWord() {
  const t = performance.now();
  const flip = t < LOGO_END;
  return `<span class="brand-word${flip ? ' flip' : ''}" aria-hidden="true"${flip ? ` style="--flip-delay: ${Math.round(LOGO_START - t)}ms"` : ''}>${[...'Eneri'].map(c => ALT_CASE[c] ? `<span><span class="base">${c}</span><span class="alt">${ALT_CASE[c]}</span></span>` : `<span>${c}</span>`).join('')}</span>`;
}

// About 10s after each load (after the logo's round trip), the dot of the
// ن in اِنِری falls off, bounces and hops back: a nod to the Dots game.
// Meanwhile the word is spelled with ٮ (dotless beh, which in the middle
// of a word is ن without its dot) and the dot is a copy of the word
// clipped to just the dot, so it's all real text.  Where the dot is comes
// from drawing both spellings on a canvas and keeping what differs.
function dropTitleDot() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const word = $('.top .brand-fa .fa-word');
  const text = word?.textContent;
  if (!text?.includes('ن') || word.querySelector('.fa-dot')) return;
  const cs = getComputedStyle(word), px = parseFloat(cs.fontSize);
  const S = 4, W = Math.ceil(word.offsetWidth + px) * S, H = Math.ceil(2 * px) * S, BASE = 1.4 * px * S;
  const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  g.canvas.width = W; g.canvas.height = H;
  const draw = t => {
    g.clearRect(0, 0, W, H);
    g.font = `${cs.fontWeight} ${px * S}px ${cs.fontFamily}`;
    g.direction = 'rtl'; g.textAlign = 'right';
    g.fillText(t, W, BASE);
    return g.getImageData(0, 0, W, H).data;
  };
  const dotless = text.replace('ن', 'ٮ');
  const a = draw(text), b = draw(dotless);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 3; i < a.length; i += 4) {
    if (a[i] - b[i] < 20) continue;
    const p = (i - 3) / 4, x = p % W, y = (p / W) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 < 0 || x1 - x0 > px * S / 2 || y1 > BASE) return; // not the font we expect
  // In em, from the word's right edge and from its baseline.
  const em = v => v / (px * S);
  const pad = 0.05, right = em(W - x1 - 1) - pad, left = em(W - x0) + pad, top = em(BASE - y0) + pad, bottom = em(BASE - y1 - 1) - pad;
  const probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;width:0;height:0';
  word.append(probe);
  const baseline = (probe.getBoundingClientRect().bottom - word.getBoundingClientRect().top) / px;
  probe.remove();
  const h = word.offsetHeight / px, w = word.offsetWidth / px;
  const dot = document.createElement('span');
  dot.className = 'fa-dot';
  dot.setAttribute('aria-hidden', 'true');
  dot.textContent = text;
  dot.style.clipPath = `inset(${(baseline - top).toFixed(3)}em ${right.toFixed(3)}em ${(h - baseline + bottom).toFixed(3)}em ${(w - left).toFixed(3)}em)`;
  // Land below the line, clear of the kasra under the ن.
  dot.style.setProperty('--fall', `${(bottom + 0.42).toFixed(3)}em`);
  word.textContent = dotless;
  word.append(dot);
  const done = () => { if (dot.isConnected) { dot.remove(); word.textContent = text; } };
  dot.addEventListener('animationend', done);
  setTimeout(done, 2500);
}
setTimeout(dropTitleDot, 10000);

// Tap the 🔥: it flares up with sparks and says the streak (and the 🧊
// shimmer), then it's off to Progress.
document.addEventListener('click', e => {
  const a = e.target.closest('.streak-stat');
  if (!a || e.metaKey || e.ctrlKey || matchMedia('(prefers-reduced-motion: reduce)').matches || !a.animate) return;
  e.preventDefault();
  const p = store.current(), n = p ? store.liveStreak(p) : 0, f = p?.streak.freezes ?? 0;
  const flame = $('.flame', a), r = flame.getBoundingClientRect();
  flame.animate([{ transform: 'none' }, { transform: 'scale(1.9) translateY(-3px) rotate(-8deg)', offset: .35 }, { transform: 'scale(1.5) rotate(6deg)', offset: .65 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
  $('.freezes', a)?.animate([{ filter: 'none' }, { filter: 'brightness(1.6) drop-shadow(0 0 4px #9fd8ff)' }, { filter: 'none' }], { duration: 700 });
  for (let i = 0; i < 6; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = i % 3 ? '✨' : '🔥';
    s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;font-size:${i % 3 ? .8 : 1}rem`;
    document.body.append(s);
    const ang = -Math.PI / 2 + (i - 2.5) * 0.45, d = 34 + Math.random() * 16;
    s.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d + 26}px)) scale(1)`, opacity: 0 }],
      { duration: 650, easing: 'ease-out' }).finished.then(() => s.remove());
  }
  toast(n ? `🔥 ${n} day${n === 1 ? '' : 's'} in a row!${f ? ` 🧊 ×${f} saved` : ''}` : '🔥 Practice today to start a streak!');
  setTimeout(() => { if (location.hash !== '#/progress') go('#/progress'); }, 750);
});

// "Day streak", and the streak freezes saved up (each covers one missed day).
function freezeTitle(p, streak) {
  const f = p.streak.freezes ?? 0;
  return `${streak} day streak${f ? ` · ${f} streak freeze${f > 1 ? 's' : ''} 🧊 saved: ${f > 1 ? 'each covers' : 'it covers'} a missed day` : ''}`;
}

function header(p, { back } = {}) {
  const streak = p ? store.liveStreak(p) : 0;
  return `
    <header class="top">
      ${back ? `<a class="icon-btn" href="${back}" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : `<a class="brand home-link" href="./" aria-label="Eneri"><img class="brand-cat" src="icons/cat.svg?v=0cbecd7a20" alt="">${brandWord()}</a>`}
      ${p ? `<div class="stats">
        <a class="stat streak-stat" href="#/progress" title="${freezeTitle(p, streak)}"><span class="flame">🔥</span> ${streak}${p.streak.freezes ? `<span class="freezes" aria-hidden="true">${'🧊'.repeat(p.streak.freezes)}</span>` : ''}</a>
        <a class="stat" href="#/progress" title="Experience">✨ ${p.xp}</a>
        ${drive.connected() ? `<a class="cloud ${cloudClass()}" href="#/settings" title="${esc(driveStatusText(drive.getStatus()))}" aria-label="${esc(driveStatusText(drive.getStatus()))}">☁️</a>` : ''}
        <button class="avatar player-menu-btn" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(p.name)}: switch player or settings">${avatarHTML(p.avatar)}</button>
      </div>` : `<div class="stats">${themeButtonHTML()}</div>`}
      <a class="brand-fa home-link" href="./" lang="fa" dir="rtl"><img class="brand-cat flip" src="icons/cat.svg?v=0cbecd7a20" alt=""><span class="fa-word">اِنِری</span></a>
    </header>`;
}

// A player's emoji flies up big from `from` to the middle of the screen;
// there it can flip over into another emoji (`swapTo`: switching player);
// then `then` opens their page underneath it, and it shrinks into its
// place in the new page's top bar.
function flyAvatar(from, { swapTo, then }) {
  if (app._picking) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !from.animate) return then();
  const r = from.getBoundingClientRect(), px = parseFloat(getComputedStyle(from).fontSize);
  const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
  const fly = document.createElement('span');
  fly.className = 'avatar-fly';
  fly.setAttribute('aria-hidden', 'true');
  fly.innerHTML = from.innerHTML;
  fly.style.cssText = `left:${x0}px;top:${y0}px;font-size:${px}px`;
  document.body.append(fly);
  from.style.fontSize = '0px'; // keep its circle, hide the emoji
  app._picking = true;
  const at = (x, y, k, turn = 0) => `translate(calc(-50% + ${x - x0}px), calc(-50% + ${y - y0}px)) scale(${k}) rotateY(${turn}deg)`;
  const xc = innerWidth / 2, yc = innerHeight * 0.42, big = Math.min(innerWidth * 0.42, 170) / px;
  const move = (frames, o) => fly.animate(frames.map(transform => ({ transform })), { fill: 'forwards', ...o }).finished;
  move([at(x0, y0, 1), at(xc, yc, big)], { duration: 380, easing: 'cubic-bezier(.3, 0, .2, 1)' })
    .then(() => swapTo && move([at(xc, yc, big), at(xc, yc, big * 1.1, 90)], { duration: 160, easing: 'ease-in' })
      .then(() => { fly.innerHTML = avatarHTML(swapTo); return move([at(xc, yc, big * 1.1, -90), at(xc, yc, big)], { duration: 220, easing: 'cubic-bezier(.2, .9, .3, 1.3)' }); }))
    .then(() => {
      app._picking = false;
      then();
      // The page renders on hashchange, a moment later: wait for its
      // top-bar avatar (a few frames at most), then land on it.
      let tries = 0;
      const land = () => {
        const dest = $('.top .avatar');
        if ((!dest || dest === from) && ++tries < 20) return requestAnimationFrame(land);
        if (!dest || dest === from) {
          from.style.fontSize = '';
          move([at(xc, yc, big), at(xc, yc, big * 0.6)], { duration: 250 }).then(() => fly.remove());
          fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
          return;
        }
        const d = dest.getBoundingClientRect(), k = parseFloat(getComputedStyle(dest).fontSize) / px;
        dest.style.fontSize = '0px';
        move([at(xc, yc, big), at(d.left + d.width / 2, d.top + d.height / 2, k)], { duration: 700, delay: 60, easing: 'cubic-bezier(.5, 0, .3, 1)' }).then(() => {
          dest.style.fontSize = '';
          fly.remove();
          dest.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
        });
      };
      requestAnimationFrame(land);
    });
}

// Left alone a while, the big cat dozes off ("z z z"); a tap wakes it up
// with a stretch and a sleepy meow.  cat._wake() says if it was asleep.
function sleepyCat(cat, after = 30000) {
  const svg = $('svg', cat), events = ['pointerdown', 'keydown', 'scroll'];
  let t;
  cat._wake = () => {
    if (!svg.classList.contains('sleep')) return false;
    svg.classList.remove('sleep');
    $('.zzz', cat)?.remove();
    svg.classList.add('stretch');
    setTimeout(() => svg.classList.remove('stretch'), 1000);
    sound.meow({ pitch: 0.8 });
    poke();
    return true;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stop = () => { clearTimeout(t); events.forEach(e => removeEventListener(e, poke, true)); };
  const doze = () => {
    if (!cat.isConnected) return stop();
    svg.classList.remove('swat', 'spin');
    svg.classList.add('idle', 'sleep');
    cat.insertAdjacentHTML('beforeend', '<span class="zzz" aria-hidden="true"><span>z</span><span>z</span><span>z</span></span>');
  };
  function poke() {
    if (!cat.isConnected) return stop();
    clearTimeout(t);
    if (!svg.classList.contains('sleep')) t = setTimeout(doze, after);
  }
  events.forEach(e => addEventListener(e, poke, { capture: true, passive: true }));
  poke();
}

// The cat's red dot can be dragged around (grab it, or near it); the cat's
// eye follows it, and let go, it springs back and the cat bats it.  While
// the dot is held, dragging isn't stroking (cat._dragging).
function dotToy(cat) {
  const svg = $('svg', cat), dot = $('#mc-dot', svg), pupil = $('#mc-pupil', svg);
  if (!dot || !dot.animate) return;
  const REST = [170, 70], EYE = [118, 69.5];
  let held = null, at = [0, 0], moved = false;
  const toSvg = e => { const r = svg.getBoundingClientRect(), k = 200 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  const place = ([x, y]) => {
    at = [x - REST[0], y - REST[1]];
    dot.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
    const v = [x - EYE[0], y - EYE[1]], n = Math.hypot(...v) || 1;
    pupil.style.transform = `translate(${(v[0] / n * 3).toFixed(2)}px, ${(v[1] / n * 3).toFixed(2)}px)`;
  };
  cat.addEventListener('pointerdown', e => {
    const [x, y] = toSvg(e);
    if (Math.hypot(x - REST[0], y - REST[1]) > 30) return;
    held = e.pointerId; moved = false; cat._dragging = true;
    try { cat.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
    svg.classList.remove('sleep', 'swat', 'spin');
    $('.zzz', cat)?.remove();
    svg.classList.add('idle', 'dragging');
    e.preventDefault();
  });
  cat.addEventListener('pointermove', e => {
    if (held !== e.pointerId) return;
    moved = true;
    place(toSvg(e));
  });
  const drop = e => {
    if (held !== e.pointerId) return;
    held = null;
    setTimeout(() => { cat._dragging = false; }, 0);
    if (!moved) { svg.classList.remove('dragging'); dot.style.transform = pupil.style.transform = ''; return; }
    cat._dropped = true; // the click that follows isn't a tap
    const from = `translate(${at[0]}px, ${at[1]}px)`;
    dot.animate([{ transform: from }, { transform: 'translate(0, 0)' }], { duration: 520, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }).finished.then(() => {
      svg.classList.remove('dragging');
      dot.style.transform = pupil.style.transform = '';
      svg.classList.add('swat');
      setTimeout(() => svg.classList.remove('swat'), 900);
      sound.meow({ pitch: 1.1 });
    });
  };
  cat.addEventListener('pointerup', drop);
  cat.addEventListener('pointercancel', drop);
  cat.addEventListener('click', e => { if (cat._dropped) { cat._dropped = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

// Pick the cat up: a drag that leaves the cat (a stroke stays on it) lifts
// it, and it follows the finger, leaning the way it goes; let go, it springs
// home with a squash, waking up if it was asleep.  Flung, it spins back.
// On the windowsill, it slides along the sill instead (sideways only,
// between the window's edges) and stays where it's put (sillLeft).
let sillLeft = null;
const SILL_MIN = 11, SILL_MAX = 40, SILL_HOME = 30.84; // the button's left, in % of the sill
function carryable(cat) {
  if (!cat.animate) return;
  const sill = cat.closest('.sill');
  if (sill && sillLeft != null) cat.style.left = `${sillLeft}%`;
  cat.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const x0 = e.clientX, y0 = e.clientY, box = cat.getBoundingClientRect();
    const left0 = sillLeft ?? SILL_HOME, sw = sill?.getBoundingClientRect().width || 1;
    let carrying = false, tilt = 0, v = [0, 0], last = [x0, y0, performance.now()];
    const move = ev => {
      if (ev.pointerId !== e.pointerId || (cat._dragging && !carrying)) return;
      const t = performance.now(), dt = Math.max(1, t - last[2]);
      v = [(ev.clientX - last[0]) / dt, (ev.clientY - last[1]) / dt];
      last = [ev.clientX, ev.clientY, t];
      if (!carrying) {
        const out = ev.clientX < box.left - 12 || ev.clientX > box.right + 12 || ev.clientY < box.top - 12 || ev.clientY > box.bottom + 12;
        if (!out) return;
        carrying = true; cat._dragging = true;
        const svg = $('svg', cat);
        svg?.classList.remove('purr', 'sleep');
        $('.zzz', cat)?.remove();
        cat.classList.add('carried');
        cat.style.transition = sill ? 'transform .15s, left .2s' : 'transform .15s';
        setTimeout(() => { cat.style.transition = 'none'; }, 200);
      }
      tilt = Math.max(-25, Math.min(25, tilt * .8 + v[0] * 8));
      if (sill) {
        const at = Math.max(SILL_MIN, Math.min(SILL_MAX, left0 + (ev.clientX - x0) / sw * 100));
        cat.style.left = `${at}%`;
        cat._at = at;
        cat.style.transform = `translateY(-8px) rotate(${(tilt * .5).toFixed(1)}deg)`;
        return;
      }
      cat.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px) rotate(${tilt.toFixed(1)}deg) scale(.9)`;
    };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (!carrying) return;
      cat._carried = true;
      if (sill) {
        // Set down where it is, with a little hop and a squash.
        sillLeft = cat._at ?? left0;
        const from = cat.style.transform;
        cat.style.transform = cat.style.transition = '';
        cat.animate([
          { transform: from },
          { transform: 'translateY(3px) scale(1.1, .9)', offset: .55 },
          { transform: 'none' },
        ], { duration: 380, easing: 'ease-out' }).finished.then(() => {
          cat.classList.remove('carried');
          cat._dragging = false;
        }, () => {});
        sound.meow({ pitch: 1.1 });
        return;
      }
      const flung = Math.hypot(...v) > 1.2, from = cat.style.transform;
      cat.style.transform = cat.style.transition = '';
      cat.animate([
        { transform: from },
        { transform: `rotate(${flung ? (v[0] > 0 ? 360 : -360) : 0}deg)`, offset: .7 },
        { transform: 'translateY(4px) scale(1.12, .88)', offset: .85 },
        { transform: 'none' },
      ], { duration: flung ? 850 : 600, easing: 'cubic-bezier(.3, 1.2, .5, 1)' }).finished.then(() => {
        cat.classList.remove('carried');
        cat._dragging = false;
      }, () => {});
      sound.meow({ pitch: flung ? 1.3 : 1 });
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });
  cat.addEventListener('click', e => { if (cat._carried) { cat._carried = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

// Stroke the cat (drag a finger, or the mouse with the button down, across
// it): it shuts its eye, purrs, and hearts float up.  A stroke isn't a tap,
// so it doesn't also swat.
function strokeable(cat) {
  const svg = $('svg', cat);
  let last = null, dist = 0, stroked = false, purredAt = 0, t;
  cat.style.touchAction = 'none'; // strokes and carrying are ours
  cat.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; dist = 0; stroked = false; });
  cat.addEventListener('pointermove', e => {
    if (!last || cat._dragging || (e.pointerType === 'mouse' && !e.buttons)) return;
    dist += Math.hypot(e.clientX - last[0], e.clientY - last[1]);
    last = [e.clientX, e.clientY];
    if (dist < 60) return;
    dist = 0;
    stroked = true;
    svg.classList.add('purr');
    clearTimeout(t);
    t = setTimeout(() => svg.classList.remove('purr'), 900);
    if (performance.now() - purredAt > 1200) { purredAt = performance.now(); sound.purr(); }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const h = document.createElement('span');
    h.className = 'spark';
    h.setAttribute('aria-hidden', 'true');
    h.textContent = Math.random() < 0.7 ? '💗' : '💕';
    h.style.cssText = `left:${e.clientX}px;top:${e.clientY - 10}px;font-size:1.4rem`;
    document.body.append(h);
    const dx = (Math.random() - 0.5) * 40;
    h.animate([{ transform: 'translate(-50%, -50%) scale(.5)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% - 70px)) scale(1.1)`, opacity: 0 }],
      { duration: 1000, easing: 'ease-out' }).finished.then(() => h.remove());
  });
  const end = () => { last = null; };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => cat.addEventListener(ev, end));
  cat.addEventListener('click', e => { if (stroked) { stroked = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

// The first lesson of the day: the streak's number flips up from the old
// count to the new one, flames burst from it, and the cat and the
// player's emoji hop together.
function statHTML(icon, n, label, cls = '') {
  return `<span class="${cls}"><b><span class="i" aria-hidden="true">${icon}</span> <span class="n">${n}</span></b><small>${label}</small></span>`;
}

function streakTick(stat, from, to, pair, wait = 1500) {
  const n = $('.n', stat);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !n.animate) return;
  n.textContent = from;
  setTimeout(() => {
    if (!stat.isConnected) return;
    n.animate([{ transform: 'none' }, { transform: 'translateY(-70%) scale(.5)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
      n.textContent = to;
      n.animate([{ transform: 'translateY(70%) scale(.5)', opacity: 0 }, { transform: 'scale(1.7)', opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
      stat.classList.add('lit');
      const r = $('.i', stat).getBoundingClientRect();
      for (let k = 0; k < 9; k++) {
        const f = document.createElement('span');
        f.className = 'spark';
        f.setAttribute('aria-hidden', 'true');
        f.textContent = k % 3 ? '🔥' : '✨';
        f.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
        document.body.append(f);
        const a = -Math.PI / 2 + (k - 4) * 0.36, d = 50 + Math.random() * 40;
        f.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1)`, opacity: 0 }],
          { duration: 800, easing: 'cubic-bezier(.2, .7, .3, 1)' }).finished.then(() => f.remove());
      }
      pair?.animate([{ transform: 'none' }, { transform: 'translateY(-22px)', offset: 0.3 }, { transform: 'none', offset: 0.55 }, { transform: 'translateY(-10px)', offset: 0.78 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
      sound.meow({ pitch: 1.35 });
    });
  }, wait);
}

// Every letter in alphabet order, then the hamze forms (ء ئ أ ؤ), which
// aren't letters of the alphabet of their own.
const ALPHABET = [...ALPHABET_ORDER, ...UNITS.flatMap(u => u.letters).filter(l => !ALPHABET_ORDER.includes(l))];

// ---- Profiles ------------------------------------------------------------------

function renderProfiles() {
  const ps = store.profiles();
  app._keyHandler = null;
  app.innerHTML = `
    ${header(null)}
    <main class="card center">
      <div class="sill">${windowSVG()}<button class="mascot-btn" aria-label="Pet the cat">${CAT_SVG}</button></div>
      <h1 class="title">Who’s playing?</h1>
      ${installHTML()}
      <p class="lead">Learn to read and write Persian, one letter at a time.<br><span class="fa" lang="fa" dir="rtl">خواندن و نوشتن فارسی، حرف به حرف.</span></p>
      <div class="profile-list">
        ${ps.map(p => `<button class="profile" data-id="${p.id}"><span class="avatar big">${avatarHTML(p.avatar)}</span><span>${esc(p.name)}</span><small>${p.unitsDone} / ${UNITS.length} lessons</small>${store.liveStreak(p) ? `<small class="pstreak">🔥 ${store.liveStreak(p)} day${store.liveStreak(p) === 1 ? '' : 's'}</small>` : ''}</button>`).join('')}
        <a class="profile add" href="#/new"><span class="avatar big">＋</span><span>New player</span></a>
      </div>
      ${ps.length > 1 ? boardHTML(ps) : ''}
      ${drive.connected()
        ? `<p class="hint drive-status">${driveStatusText(drive.getStatus())}</p>`
        : `<p class="hint">Played on another device? <button class="btn small drive-connect">🔗 Restore from Google Drive</button><br><small>Brings back every player saved in that Google account.</small></p>`}
      <p class="hint foot">Progress stays on this device unless you connect Google Drive.<br><a href="about.html">About</a> · <a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a></p>
    </main>`;
  $$('.profile[data-id]', app).forEach(b => b.onclick = () => {
    if (app._picking) return;
    store.select(b.dataset.id);
    flyAvatar($('.avatar', b), { then: () => go('#/') });
  });
  // Tap the cat: it swats the dot and meows.  Three quick taps and it
  // spins all the way round instead, chasing its tail.
  const cat = $('.mascot-btn', app);
  let taps = [];
  // At night outside the window, the cat's eyes glow and it dozes sooner.
  const night = skyNow().phase === 'night';
  $('svg', cat).classList.toggle('glow', night);
  sleepyCat(cat, night ? 12000 : 30000);
  sillToys($('.sill', app));
  dotToy(cat);
  strokeable(cat);
  carryable(cat);
  cat.onclick = () => {
    if (cat._wake()) return;
    const svg = $('svg', cat), now = performance.now();
    taps = [...taps.filter(t => now - t < 1000), now];
    if (taps.length >= 3 && !svg.classList.contains('spin')) {
      taps = [];
      svg.classList.remove('swat');
      svg.classList.add('idle', 'spin');
      setTimeout(() => svg.classList.remove('spin'), 1100);
      sound.meow({ pitch: 1.25 });
      sound.meow({ delay: 0.55, pitch: 1.4 });
      return;
    }
    if (svg.classList.contains('spin')) return;
    svg.classList.remove('swat');
    void svg.getBoundingClientRect();
    svg.classList.add('idle', 'swat');
    clearTimeout(cat._t);
    cat._t = setTimeout(() => svg.classList.remove('swat'), 900);
    sound.meow({ pitch: 0.9 + Math.random() * 0.3 });
  };
  wireInstall();
  wireDrive();
}

// Family board: this week's XP, streaks and letters, side by side.
function boardHTML(ps) {
  const rows = ps.map(p => ({ p, week: store.xpWeek(p), streak: store.liveStreak(p) }))
    .sort((a, b) => b.week - a.week || b.streak - a.streak);
  const medal = ['🥇', '🥈', '🥉'];
  return `<section class="board">
    <h2>This week</h2>
    <table>
      <thead><tr><th></th><th>Player</th><th>✨ XP</th><th>🔥 Streak</th><th>Letters</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr>
        <td>${r.week ? medal[i] ?? '' : ''}</td>
        <td class="who">${avatarHTML(r.p.avatar)} ${esc(r.p.name)}</td>
        <td>${r.week}</td>
        <td>${r.streak}</td>
        <td>${UNITS.slice(0, r.p.unitsDone).flatMap(u => u.letters).length}</td>
      </tr>`).join('')}</tbody>
    </table>
  </section>`;
}

// The first emoji (grapheme) of a string, or '' if it isn't one.
function firstEmoji(text) {
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text.trim())].map(x => x.segment) : [...text.trim()];
  const g = seg[0] ?? '';
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) ? g : '';
}

function avatarPickerHTML(current) {
  const photo = isPhoto(current);
  const custom = AVATARS.includes(current) || photo ? '' : current;
  return `<div class="avatars">${AVATARS.map(a => `<button type="button" class="avatar-pick ${a === current ? 'on' : ''}" data-a="${a}">${a}</button>`).join('')}</div>
    <div class="avatar-more">
      <label class="custom-avatar">Or any emoji: <input name="customAvatar" maxlength="16" placeholder="🐞" value="${esc(custom)}" inputmode="text" autocomplete="off"></label>
      ${`<button type="button" class="photo-pick ${photo ? 'on' : ''}"><span class="photo-face">${photo ? avatarHTML(current) : '📷'}</span> <span class="photo-label">${photo ? 'New photo' : 'Or a photo'}</span></button>`}
    </div>`;
}

// Wire a picker inside root; onPick(emoji) is called with the chosen one.
function wireAvatarPicker(root, onPick) {
  $$('.avatar-pick', root).forEach(b => b.onclick = () => {
    $$('.avatar-pick', root).forEach(x => x.classList.toggle('on', x === b));
    const input = $('input[name=customAvatar]', root);
    if (input) input.value = '';
    onPick(b.dataset.a);
  });
  const input = $('input[name=customAvatar]', root);
  const photo = $('.photo-pick', root);
  const unPhoto = () => {
    if (!photo) return;
    photo.classList.remove('on');
    $('.photo-face', photo).textContent = '📷';
    $('.photo-label', photo).textContent = 'Or a photo';
  };
  $$('.avatar-pick', root).forEach(b => b.addEventListener('click', unPhoto));
  if (input) input.oninput = () => {
    const e = firstEmoji(input.value);
    if (!e) return;
    $$('.avatar-pick', root).forEach(x => x.classList.remove('on'));
    unPhoto();
    onPick(e);
  };
  // A photo, taken in the photobooth (the front camera; no uploads).
  if (photo) photo.onclick = async () => {
    const url = await photobooth();
    if (!url) return;
    $$('.avatar-pick', root).forEach(x => x.classList.remove('on'));
    if (input) input.value = '';
    photo.classList.add('on');
    $('.photo-face', photo).innerHTML = avatarHTML(url);
    $('.photo-label', photo).textContent = 'New photo';
    photo.animate?.([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 250 });
    onPick(url);
  };
}

function renderNewProfile() {
  let avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  app._keyHandler = null;
  app.innerHTML = `
    ${header(null)}
    <main class="card narrow">
      <h1 class="title">New player</h1>
      <form class="form" autocomplete="off">
        <label>Name <input name="name" required maxlength="24" placeholder="Name"></label>
        <fieldset><legend>Pick an avatar</legend>
          ${avatarPickerHTML(avatar)}
        </fieldset>
        <fieldset><legend>Do you already speak Persian?</legend>
          <label class="radio"><input type="radio" name="speaks" value="1"><span>Yes, I just can’t read it yet <small>(pictures first; English and Pinglish start hidden)</small></span></label>
          <label class="radio"><input type="radio" name="speaks" value="0" checked><span>I’m learning the language too <small>(adds English and Pinglish)</small></span></label>
        </fieldset>
        <fieldset><legend>Where to start?</legend>
          <label>Start with lesson
            <select name="start">
              ${UNITS.map((u, i) => `<option value="${i}">${i + 1}: ${u.letters.join(' ')}${i === 0 ? ' (the beginning)' : ''}</option>`).join('')}
            </select>
          </label>
          <small class="hint">Coming back, or already know some letters? Pick the first lesson you need. Everything before it will be unlocked.</small>
        </fieldset>
        <button class="btn primary" type="submit">Start learning</button>
      </form>
    </main>`;
  wireAvatarPicker(app, a => { avatar = a; });
  $('form', app).onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const prof = store.createProfile({ name: f.get('name').trim() || 'Player', avatar, speaks: f.get('speaks') === '1' });
    const startAt = Number(f.get('start')) || 0;
    if (startAt > 0) store.update(q => { q.unitsDone = startAt; });
    store.requestPersistence();
    go('#/');
  };
  $('input[name=name]', app).focus();
}

// ---- Home ------------------------------------------------------------------------

// Set when a lesson unlocks the next one: the next time the path is on
// screen, the finished bubble fills in and the new one pops open (once).
let pendingUnlock = null;

function animateUnlock() {
  if (pendingUnlock == null) return;
  const nodes = [...$$('.path .node[data-unlock]', app)];
  if (!nodes.length) return;
  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    pendingUnlock = null;
    nodes.forEach(n => n.classList.add(n.dataset.unlock));
    walkCat();
  }, { threshold: 0.6 });
  nodes.forEach(n => io.observe(n));
}

// The little cat on the path trots from the lesson just done to the one
// it unlocked, in a few hops, and sits on it.
function walkCat() {
  const from = $('.path .node[data-unlock="just-done"] .bubble', app), to = $('.path .node.next .bubble', app);
  const sit = $('.path .node.next .path-cat', app);
  if (!sit) return;
  if (!from || !to || !sit.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return sit.classList.remove('away');
  const a = from.getBoundingClientRect(), b = sit.getBoundingClientRect(), size = b.width;
  const x0 = a.left + a.width / 2 - size / 2 + scrollX, y0 = a.top - size * 0.8 + scrollY;
  const x1 = b.left + scrollX, y1 = b.top + scrollY;
  const cat = document.createElement('img');
  cat.src = sit.src; cat.alt = ''; cat.className = 'path-cat walking';
  cat.style.cssText = `left:${x0}px;top:${y0}px;width:${size}px;height:${size}px`;
  document.body.append(cat);
  const hops = 4, face = x1 >= x0 ? 1 : -1, frames = [];
  for (let k = 0; k <= hops * 2; k++) {
    const t = k / (hops * 2), up = k % 2 ? -18 : 0;
    frames.push({ transform: `translate(${(x1 - x0) * t}px, ${(y1 - y0) * t + up}px) scaleX(${face})`, offset: t });
  }
  cat.animate(frames, { duration: 1300, delay: 350, easing: 'ease-in-out', fill: 'both' }).finished.then(() => {
    cat.remove();
    sit.classList.remove('away');
    sit.animate([{ transform: 'scale(1.2, .8)' }, { transform: 'none' }], { duration: 250, easing: 'ease-out' });
    sound.meow({ pitch: 1.3 });
  });
}

// Tap the little cat on the path: it stretches, yawns, and points its paw
// at the next lesson, which pulses.
function nudgeCat(c) {
  if (!c.animate || c._busy) return;
  c._busy = true;
  const bubble = c.closest('.node')?.querySelector('.bubble');
  c.animate([
    { transform: 'none' },
    { transform: 'translateY(4px) scale(1.3, .72)', offset: .22 },
    { transform: 'translateY(-3px) scale(.92, 1.15)', offset: .42 },
    { transform: 'none', offset: .52 },
    { transform: 'translate(-6px, 6px) rotate(-28deg)', offset: .64 },
    { transform: 'translate(-6px, 6px) rotate(-28deg)', offset: .9 },
    { transform: 'none' },
  ], { duration: 1800, easing: 'ease-in-out' }).finished.then(() => { c._busy = false; });
  sound.meow({ pitch: 0.7 });
  setTimeout(() => bubble?.animate([{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 800, easing: 'ease-in-out' }), 1150);
}

// The window's toys (on "Who's playing?" and #/fun): tap a snowflake and the
// cat swats at it (sometimes it catches one, which melts); a star chimes
// its note; the moon: the cat looks up at it; a shutter swings shut (both
// shut, the cat pushes them open again); the basil sways, sometimes drops a
// leaf, and the cat leans over to sniff it.  A tap on the cat itself, or
// near its dot, is still the cat's.
function sillToys(sill) {
  if (!sill || sill._toys || !sill.animate) return;
  sill._toys = true;
  const win = $('.sill-window', sill), cat = $('.mascot-btn', sill), csvg = $('svg', cat);
  const head = $('#mc-head', csvg), pupil = $('#mc-pupil', csvg);
  const toCat = (x, y) => { const r = csvg.getBoundingClientRect(), k = 200 / r.width; return [(x - r.left) * k, (y - r.top) * k]; };
  const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const wake = () => { cat._wake?.(); csvg.classList.add('idle'); csvg.classList.remove('sleep'); $('.zzz', cat)?.remove(); };
  const look = ([x, y], ms = 1200) => {
    const [cx, cy] = toCat(x, y), v = [cx - 118, cy - 69.5], n = Math.hypot(...v) || 1;
    const t = `translate(${(v[0] / n * 3).toFixed(2)}px, ${(v[1] / n * 3).toFixed(2)}px)`;
    pupil?.animate([{ transform: 'none' }, { transform: t, offset: .15 }, { transform: t, offset: .85 }, { transform: 'none' }], { duration: ms });
  };
  const paw = () => { csvg.classList.remove('paw'); void csvg.getBBox?.(); csvg.classList.add('paw'); setTimeout(() => csvg.classList.remove('paw'), 700); };

  // The shutters: their scale about the hinge, 1 open, -3.46 shut.
  const SHUT = -3.46, shutters = [...sill.querySelectorAll('.sill-shutter')];
  shutters.forEach(g => { g._s = 1; });
  let pushTimer;
  const swing = (g, to, dur = 650) => {
    const from = g._s, t0 = performance.now();
    g._s = to;
    const step = now => {
      const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      g.setAttribute('transform', `translate(71 0) scale(${(from + (to - from) * e).toFixed(3)} 1) translate(-71 0)`);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    sound.creak();
  };
  const toggleShutter = g => {
    clearTimeout(pushTimer);
    swing(g, g._s === 1 ? SHUT : 1);
    // Both shut, over the cat: they rattle (a muffled meow from behind),
    // then burst open, the cat mid-swat.
    if (shutters.every(s => s._s === SHUT)) pushTimer = setTimeout(() => {
      $('.sill-front', sill)?.animate([{ transform: 'none' }, { transform: 'translateX(2px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(1px)' }, { transform: 'none' }], { duration: 300, iterations: 2 });
      sound.meow({ pitch: 0.8 });
      pushTimer = setTimeout(() => {
        wake(); paw();
        shutters.forEach(s => swing(s, 1, 380));
        sound.meow({ pitch: 1.25, delay: 0.1 });
      }, 900);
    }, 900);
  };

  const flake = (f, at) => {
    wake(); look(at, 900); paw();
    if (Math.random() < 0.4 || f._gone) return; // missed
    f._gone = true;
    setTimeout(() => {
      const r = sill.getBoundingClientRect(), [x, y] = center(f);
      f.style.visibility = 'hidden';
      f.addEventListener('animationiteration', () => { f.style.visibility = ''; f._gone = false; }, { once: true });
      const m = document.createElement('span');
      m.className = 'sill-melt';
      m.style.left = `${x - r.left}px`; m.style.top = `${y - r.top}px`;
      sill.append(m);
      m.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(2.6)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).finished.then(() => m.remove());
      sound.meow({ pitch: 1.7 });
    }, 260);
  };
  const star = s => {
    s.animate([{ transform: 'scale(1)' }, { transform: 'scale(3.4)', offset: .25 }, { transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' });
    sound.chime(+s.dataset.n || 0);
  };
  const moon = m => {
    wake(); look(center(m), 1900);
    head?.animate([{ transform: 'none' }, { transform: 'rotate(-7deg)', offset: .2 }, { transform: 'rotate(-7deg)', offset: .8 }, { transform: 'none' }], { duration: 1900, easing: 'ease-in-out' });
    m.animate([{ transform: 'scale(1)', filter: 'none' }, { transform: 'scale(1.15)', filter: 'drop-shadow(0 0 4px #fff6c8)', offset: .3 }, { transform: 'scale(1)', filter: 'none' }], { duration: 1400 });
    sound.chime(0); sound.chime(4);
  };
  const basil = b => {
    const leaves = $('.sill-leaves', b);
    leaves?.animate([{ transform: 'none' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
    if (Math.random() < 0.4) return;
    const src = [...leaves.querySelectorAll('ellipse')][Math.floor(Math.random() * 4)];
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('stroke', '#57765c'); g.setAttribute('stroke-width', '2.2'); g.setAttribute('fill', '#7f9271');
    g.append(src.cloneNode());
    b.append(g);
    const dx = -8 - Math.random() * 10;
    g.animate([
      { transform: 'translate(0, 0) rotate(0)' },
      { transform: `translate(${dx * .5}px, 18px) rotate(40deg)`, offset: .45 },
      { transform: `translate(${dx}px, 40px) rotate(-10deg)`, offset: .75 },
      { transform: `translate(${dx}px, 40px) rotate(-10deg)`, opacity: 1, offset: .9 },
      { transform: `translate(${dx}px, 40px) rotate(-10deg)`, opacity: 0 },
    ], { duration: 2600, easing: 'ease-in-out' }).finished.then(() => g.remove());
    setTimeout(() => {
      wake(); look(center(b), 1300);
      head?.animate([{ transform: 'none' }, { transform: 'translate(-4px, 4px) rotate(-10deg)', offset: .25 }, { transform: 'translate(-4px, 4px) rotate(-10deg)', offset: .8 }, { transform: 'none' }], { duration: 1400, easing: 'ease-in-out' });
      setTimeout(() => sound.sniff(), 350);
    }, 900);
  };

  eyesFollow(cat);

  let ate = false;
  sill.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const pts = document.elementsFromPoint(e.clientX, e.clientY);
    const top = pts[0];
    // The cat's own: its ink, its "z z z", and around its dot.
    if (top && cat.contains(top) && top !== cat && top !== csvg) return;
    const [cx, cy] = toCat(e.clientX, e.clientY);
    if (Math.hypot(cx - 170, cy - 70) < 30 && cat.contains(top)) return;
    const hit = sel => pts.find(el => el.closest?.(sel))?.closest(sel);
    let done = false;
    const b = hit('.sill-basil'), sh = hit('.sill-shutter');
    if (b) { basil(b); done = true; }
    else if (sh && !(sh._s === 1 && cat.contains(top))) { toggleShutter(sh); done = true; }
    else {
      // Small things: the nearest within reach of the finger.
      let best = null, bd = Infinity;
      for (const el of win.querySelectorAll('.sill-flake, .sill-star, .sill-moon')) {
        const [x, y] = center(el), d = Math.hypot(x - e.clientX, y - e.clientY) - (el.classList.contains('sill-moon') ? 10 : 0);
        if (d < bd) { bd = d; best = el; }
      }
      if (best && bd < 20) {
        if (best.classList.contains('sill-flake')) flake(best, [e.clientX, e.clientY]);
        else if (best.classList.contains('sill-star')) star(best);
        else moon(best);
        done = true;
      }
    }
    if (!done) return;
    ate = true;
    setTimeout(() => { ate = false; }, 700);
    e.stopPropagation();
    e.preventDefault();
  }, true);
  // The click that follows a toy's tap isn't the cat's.
  sill.addEventListener('click', e => { if (ate) { ate = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

// The windowsill cat's eye follows the pointer (the mouse, or a finger
// while it's down), and a couple of seconds after it stops, goes back to
// the dot.  Not while it's asleep, purring, or busy with its dot or a toy.
function eyesFollow(cat) {
  const svg = $('svg', cat), pupil = $('#mc-pupil', svg);
  if (!pupil || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let back;
  const follow = e => {
    if (!cat.isConnected) { removeEventListener('pointermove', follow); removeEventListener('pointerdown', follow); return; }
    if (['sleep', 'purr', 'dragging', 'swat'].some(c => svg.classList.contains(c)) || pupil.getAnimations().some(a => a.playState === 'running' && !a.animationName)) return;
    const r = svg.getBoundingClientRect(), k = 200 / r.width;
    const v = [(e.clientX - r.left) * k - 118, (e.clientY - r.top) * k - 69.5], n = Math.hypot(...v) || 1;
    const m = Math.min(3, n / 12); // near the eye, it moves less
    pupil.style.transition = 'transform .15s ease-out';
    pupil.style.transform = `translate(${(v[0] / n * m).toFixed(2)}px, ${(v[1] / n * m).toFixed(2)}px)`;
    clearTimeout(back);
    back = setTimeout(() => {
      if (svg.classList.contains('dragging')) return;
      pupil.style.transition = 'transform .7s ease-in-out';
      pupil.style.transform = '';
    }, 2200);
  };
  addEventListener('pointermove', follow, { passive: true });
  addEventListener('pointerdown', follow, { passive: true });
}

// The Word game's winning row hops, right to left, then dings.
export function winWave(row, len) {
  if (!row || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const flipped = 500 + (len - 1) * 120;
  setTimeout(() => row.classList.add('wave'), flipped + 60);
  setTimeout(() => sound.ding(), flipped + 60 + (len - 1) * 90 + 180);
}

// Set when a lesson earns new stars: the next time its bubble is on
// screen, they fly down into it (once).
let pendingStars = null;

function starsHTML(p, i) {
  const ps = pendingStars?.unit === i ? pendingStars : null;
  const n = Math.max(p.stars?.[i] ?? 0, ps?.to ?? 0);
  if (!n) return '';
  return `<span class="node-stars" aria-label="${n} stars">${[1, 2, 3].map(k => `<span class="${k > n ? 'dim' : ps && k > ps.from && k <= ps.to ? 'incoming' : ''}">★</span>`).join('')}</span>`;
}

function animateStars() {
  if (!pendingStars) return;
  const stars = [...$$('.path .node .node-stars .incoming', app)];
  if (!stars.length) return;
  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    pendingStars = null;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return stars.forEach(s => s.classList.remove('incoming'));
    stars.forEach((s, j) => {
      const d = s.getBoundingClientRect(), px = 40;
      const fly = document.createElement('span');
      fly.className = 'star-fly';
      fly.setAttribute('aria-hidden', 'true');
      fly.textContent = '★';
      const x0 = innerWidth / 2 + (j - (stars.length - 1) / 2) * 48, y0 = innerHeight * 0.18;
      fly.style.cssText = `left:${x0}px;top:${y0}px;font-size:${px}px`;
      document.body.append(fly);
      const k = parseFloat(getComputedStyle(s).fontSize) / px;
      fly.animate([
        { transform: 'translate(-50%, -50%) scale(0) rotate(-90deg)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.2) rotate(0deg)', opacity: 1, offset: 0.25 },
        { transform: `translate(calc(-50% + ${d.left + d.width / 2 - x0}px), calc(-50% + ${d.top + d.height / 2 - y0}px)) scale(${k}) rotate(360deg)`, opacity: 1 },
      ], { duration: 1000, delay: 250 + j * 180, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'forwards' }).finished.then(() => {
        fly.remove();
        s.classList.remove('incoming');
        s.animate([{ transform: 'scale(2)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      });
    });
  }, { threshold: 0.6 });
  io.observe(stars[0].closest('.node'));
}

function renderHome(p) {
  app._keyHandler = null;
  const next = p.unitsDone;
  const dots = dotsStatus(p), vazhe = wordleStatus(p), groups = groupsStatus(p);
  app.innerHTML = `
    ${header(p)}
    <main class="card">
      ${drive.connected() && drive.getStatus().state === 'expired'
        ? `<div class="install"><span>☁️ Google Drive sync is paused.</span><span class="row"><button class="btn primary small drive-connect">Reconnect</button></span></div>` : ''}
      ${installHTML()}
      ${goalHTML(p)}
      ${next < UNITS.length ? `
      <a class="continue-card" href="#/lesson/${next}">
        <span class="cc-letter">${fa(UNITS[next].letters.slice(0, 2).join(' '))}</span>
        <span class="cc-text"><small>${next === 0 ? 'Start here' : 'Continue'}</small><b>Lesson ${next + 1}: ${UNITS[next].letters.length > 1 ? 'new letters' : 'new letter'} ${UNITS[next].letters.map(l => fa(l)).join(' ')}</b></span>
        <span class="cc-go" aria-hidden="true">→</span>
      </a>` : `<p class="lead center">🎉 You’ve learned every letter! Keep practicing with the daily puzzles, flashcards and Practice.</p>`}
      <section class="today">
        <h2>Today’s puzzles</h2>
        <div class="games">
          ${gameCard('#/dots', 'Dots', 'نقطه', 'Put the dots back on the words.', dots)}
          ${gameCard('#/word', 'Word', 'واژه', 'Guess the word in six tries.', vazhe)}
          ${gameCard('#/groups', 'Groups', 'دسته', 'Sort sixteen words into four groups.', groups)}
        </div>
      </section>

      <section class="learn">
        ${toolboxHTML(p)}
        <div class="section-head">
          <h2>Lessons</h2>
          <span class="section-meta">${Math.min(p.unitsDone, UNITS.length)} of ${UNITS.length} done</span>
        </div>
        <ol class="path">
          ${UNITS.map((u, i) => {
            const state = i < next ? 'done' : i === next ? 'next' : 'locked';
            const label = u.letters.length > 3 ? u.letters.slice(0, 2).join(' ') + ' …' : u.letters.join(' ');
            const unlock = pendingUnlock == null ? '' : i === pendingUnlock && state === 'next' ? 'unlocking' : i === pendingUnlock - 1 && state === 'done' ? 'just-done' : '';
            return `<li class="node ${state}" style="--i:${i}"${unlock ? ` data-unlock="${unlock}"` : ''}>
              ${state === 'locked'
                ? `<button class="bubble jump" data-unit="${i}" aria-label="Locked lesson ${i + 1}: jump ahead?">${fa(label)}</button>`
                : `<a class="bubble" href="#/lesson/${i}" aria-label="Lesson ${i + 1}: ${u.letters.join(' ')}">${fa(label)}</a>`}
              ${state === 'next' ? `<a class="start-tag" href="#/lesson/${i}">${i === 0 ? 'Start here' : 'Next'}</a><img class="path-cat${unlock ? ' away' : ''}" src="icons/cat.svg?v=0cbecd7a20" alt="" width="40" height="40">` : ''}
              ${starsHTML(p, i)}
              <span class="book fa" lang="fa">${esc(u.book)}</span>
            </li>`;
          }).join('')}
        </ol>
      </section>
    </main>`;
  wireJumps(p);
  animateUnlock();
  const pc = $('.path .path-cat', app);
  if (pc) pc.onclick = () => nudgeCat(pc);
  animateStars();
  animateGoal(p);
  wireInstall();
  wireDrive();
  $$('.tool.locked', app).forEach(b => b.onclick = () => toast('Finish lesson 1 to open this'));
}

function wireJumps(p) {
  $$('.bubble.jump', app).forEach(b => b.onclick = () => {
    const i = Number(b.dataset.unit);
    const letters = UNITS.slice(p.unitsDone, i).flatMap(u => u.letters).join(' ');
    if (confirm(`Jump ahead to lesson ${i + 1}?\n\nThis unlocks ${letters}. You can still go back to any earlier lesson.`)) {
      store.update(q => { q.unitsDone = Math.max(q.unitsDone, i); });
      go('#/lesson/' + i);
    }
  });
}

function toolboxHTML(p) {
  const started = p.unitsDone > 0;
  const n = started ? reviewCount(p) : 0;
  const tools = [
    ['#/practice', '🔁', 'Practice', n ? `${n} words to review` : 'Review your words', !started],
    ['#/cards', '🃏', 'Flashcards', 'Flip words and letters', !started],
    ['#/read', '📚', 'Stories', 'Short stories to read', !started],
    ['#/words', '📖', 'Words', 'Every word you can read', !started],
    ['#/letters', '🔤', 'Letters', 'The alphabet and its shapes', false],
    ['#/numbers', '🔢', 'Numbers', 'Persian digits ۰–۹', false],
    ['#/progress', '📊', 'Progress', 'Streaks and stats', false],
  ];
  return `<h2>Practice &amp; explore</h2>
  <nav class="toolbox" aria-label="Practice and explore">
    ${tools.map(([href, icon, label, desc, locked]) => locked
      ? `<button class="tool locked" data-locked="1"><span class="tool-icon" aria-hidden="true">${icon}</span><span class="tool-text"><b>${label}</b><small>after lesson 1</small></span></button>`
      : `<a class="tool" href="${href}"><span class="tool-icon" aria-hidden="true">${icon}</span><span class="tool-text"><b>${label}</b><small${href === '#/practice' && n ? ' class="due"' : ''}>${desc}</small></span></a>`).join('')}
  </nav>`;
}

// The goal bar, the moment today's goal is passed: it fills up from where
// it was, the label turns to "Daily goal reached!" and sparkles burst from
// its end.  goalSeen: today's XP as the home page last showed it, per
// player and day (so a fresh page load doesn't replay it).
let goalSeen = {};
function animateGoal(p) {
  const key = `${p.id}|${store.today()}`, x = store.xpToday(p), g = store.DAILY_GOAL;
  const was = goalSeen[key];
  goalSeen[key] = x;
  if (was == null || was >= g || x < g) return;
  playGoal(Math.round(100 * was / g));
}
function playGoal(fromPct) {
  const goal = $('.goal', app);
  if (!goal || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bar = $('.goal-bar > span', goal), label = $('.goal-label', goal);
  goal.classList.remove('met');
  label.textContent = 'Today’s goal';
  bar.animate([{ width: `${fromPct}%` }, { width: '100%' }], { duration: 1100, delay: 350, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'backwards' }).finished.then(() => {
    if (!goal.isConnected) return;
    goal.classList.add('met');
    bar.style.width = '100%';
    label.textContent = '🎉 Daily goal reached!';
    label.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
    sound.ding();
    const r = bar.parentElement.getBoundingClientRect();
    for (let k = 0; k < 10; k++) {
      const f = document.createElement('span');
      f.className = 'spark';
      f.setAttribute('aria-hidden', 'true');
      f.textContent = k % 2 ? '✨' : '⭐';
      f.style.cssText = `left:${r.right - 6}px;top:${r.top + r.height / 2}px`;
      document.body.append(f);
      const a = (k / 10) * 2 * Math.PI, d = 30 + Math.random() * 30;
      f.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1)`, opacity: 0 }],
        { duration: 750, easing: 'cubic-bezier(.2, .7, .3, 1)' }).finished.then(() => f.remove());
    }
  });
}

function goalHTML(p) {
  const x = store.xpToday(p), g = store.DAILY_GOAL;
  const pct = Math.min(100, Math.round(100 * x / g));
  return `<div class="goal ${x >= g ? 'met' : ''}" title="Daily goal">
    <span class="goal-label">${x >= g ? '🎉 Daily goal reached!' : 'Today’s goal'}</span>
    <span class="goal-bar"><span style="width:${pct}%"></span></span>
    <span class="goal-num">${x} / ${g} XP</span>
  </div>`;
}

// Words the player has met but not yet mastered (strength below 3).
function reviewCount(p) {
  const known = new Set(wordsUpTo(Math.max(0, p.unitsDone - 1)).map(w => w.fa));
  return Object.keys(p.words).filter(f => known.has(f) && store.strength(p, f) < 3).length;
}

function gameCard(href, en, faName, desc, status) {
  return `<a class="game ${status.state}" href="${href}">
    <span class="game-name"><b>${en}</b> ${fa(faName)}</span>
    <span class="game-desc">${desc}</span>
    <span class="game-status">${esc(status.label)}</span>
  </a>`;
}

// ---- Lessons ------------------------------------------------------------------------

function renderLesson(p, unit) {
  const focus = unit && typeof unit === 'object' ? unit.focus : null;
  if (focus) unit = 'practice';
  if (unit !== 'practice' && unit !== 'numbers' && (!(unit >= 0) || unit > p.unitsDone || unit >= UNITS.length)) return go('#/');
  if (unit === 'practice' && p.unitsDone === 0) return go('#/');
  const streakBefore = store.liveStreak(p);
  const freezesBefore = p.streak.freezes ?? 0;
  const exercises = focus ? buildFocused(p, focus) : unit === 'practice' ? buildPractice(p) : unit === 'numbers' ? digitsExercises(p) : buildLesson(p, unit);
  app.innerHTML = `<main class="card lesson-card"></main>`;
  const root = $('main', app);
  runLesson(root, p, exercises, {
    onQuit: () => { root._inProgress = null; go('#/'); },
    onDone: ({ correct, mistakes, xp, words = [], missed = [], vowels }) => {
      let unlocked = null;
      let stars = 0;
      if (typeof unit === 'number') {
        stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
        const best = store.current().stars?.[unit] ?? 0;
        if (stars > best) pendingStars = { unit, from: best, to: stars };
        store.update(q => { (q.stars ??= {})[unit] = Math.max(q.stars[unit] ?? 0, stars); });
      }
      const streakNow = store.liveStreak(store.current());
      const freezeEarned = (store.current().streak.freezes ?? 0) > freezesBefore;
      const last = unlocked => unlocked && store.current().unitsDone >= UNITS.length;
      if (typeof unit === 'number' && unit === p.unitsDone) {
        store.update(q => { q.unitsDone = Math.max(q.unitsDone, unit + 1); });
        unlocked = UNITS[unit].letters;
        pendingUnlock = unit + 1;
      }
      root.innerHTML = `
        <div class="done-screen">
          <div class="done-pair">
            <img class="mascot bounce" src="icons/cat.svg?v=0cbecd7a20" alt="" width="140" height="140">
            ${p.avatar ? `<span class="done-avatar" aria-hidden="true">${avatarHTML(p.avatar)}</span>` : ''}
          </div>
          <h1 class="title">${unit === 'practice' ? 'Practice done!' : unit === 'numbers' ? 'Numbers done!' : 'Lesson complete!'}</h1>
          ${stars ? `<div class="lesson-stars" aria-label="${stars} of 3 stars">${'⭐'.repeat(stars)}<span class="dim">${'⭐'.repeat(3 - stars)}</span></div>
          ${stars < 3 ? '<p class="hint">Get every answer right first time for 3 stars.</p>' : ''}` : ''}
          ${unlocked ? `<p class="lead">You learned ${unlocked.map(l => fa(l, 'big-inline')).join(' ')}</p>` : ''}
          <p class="stats-line">${statHTML('✨', `+${xp}`, 'XP')}${statHTML('✅', correct, 'correct')}${statHTML('🔁', mistakes, 'retried')}${statHTML('🔥', streakNow, 'day streak', 'streak')}</p>
          ${freezeEarned ? `<p class="freeze-earned">🧊 <b>${streakNow} days in a row: you earned a streak freeze!</b> If you miss a day, it keeps your streak going.</p>` : ''}
          <div class="row center">
            <a class="btn" href="#/">Home</a>
            ${typeof unit === 'number' && unit + 1 < UNITS.length ? `<a class="btn primary" href="#/lesson/${unit + 1}">Next lesson</a>` : ''}
          </div>
          ${typeof unit === 'number' ? `<div class="row center"><button class="btn share-btn">${shareLabel()}</button></div>` : ''}
          ${words.length ? `<h2>Words in this lesson</h2>
          ${missed.length && buildFocused(p, missed).length ? `<p class="hint">Words you missed are marked in red.</p>
          <div class="row center"><button class="btn primary practice-missed">🔁 Practice these ${missed.length}</button></div>` : ''}
          <div class="examples recap">${words.map(w => `<div class="example ${missed.includes(w.fa) ? 'missed' : ''}" data-en="${esc(w.en)}" data-pg="${esc(w.pg)}">
            <span class="fa" lang="fa" dir="rtl">${wordHTML(shownLetters(w, vowels), { attrs: letterAttr(w) })}</span>
            ${w.emoji ? `<span class="emoji">${w.emoji}</span>` : ''}
            ${p.settings.english ? `<span class="en">${esc(w.en)}</span>` : ''}
            ${p.settings.pinglish ? `<span class="pg">${esc(w.pg)}</span>` : ''}
          </div>`).join('')}</div>` : ''}
        </div>`;
      app._keyHandler = null;
      // A lesson: the letters learned so far circle the player's emoji.
      if (typeof unit === 'number') {
        const known = UNITS.slice(0, Math.max(unit + 1, store.current().unitsDone)).flatMap(u => u.letters);
        // (All of them: in alphabet order, going round.)
        setTimeout(() => finale(p.avatar, last(unlocked) ? ALPHABET : known, { fresh: UNITS[unit].letters, long: last(unlocked) }), 300);
      } else flair({ text: 'آفرین!', sub: typeof unit === 'number' ? 'Meow! Lesson done!' : 'Meow! Well practiced!', anchor: $('.done-screen .mascot', root) });
      // The first lesson of the day: the streak flips up.
      // Share a picture of it, to send to family (drawn now, so it's ready
      // when the button is tapped: the share sheet wants it right away).
      const sb = $('.share-btn', root);
      if (sb) {
        const q = store.current(), lastOne = unit === UNITS.length - 1;
        const ls = UNITS[unit].letters.map(alone).join('  ');
        const pic = shareCard(lastOne
          ? { title: 'Every letter learned!', big: '🏆', line: `${q.name} learned the whole Persian alphabet!`, sub: `${'⭐'.repeat(stars)}`, avatar: q.avatar }
          : { title: `Lesson ${unit + 1} complete!`, big: ls, bigFa: true, line: `${q.name} can now read ${wordsUpTo(q.unitsDone - 1).length} Persian words`, sub: `${'⭐'.repeat(stars)}   🔥 ${streakNow} day streak`, avatar: q.avatar });
        pic.catch(() => {});
        sb.onclick = () => share(pic, lastOne
          ? `${q.name} learned the whole Persian alphabet with Eneri! 🏆`
          : `${q.name} finished lesson ${unit + 1} of Eneri and learned \u2067${UNITS[unit].letters.join(' ')}\u2069!`, toast);
      }
      // Tap your emoji: it spins, hops or wiggles (a different one each tap).
      const me = $('.done-avatar', root);
      if (me) {
        let k = 0;
        const moves = [
          [{ transform: 'none' }, { transform: 'rotate(360deg) scale(1.15)' }],
          [{ transform: 'none' }, { transform: 'translateY(-34px) scale(1.1)', offset: 0.4 }, { transform: 'translateY(0) scale(1.15, .85)', offset: 0.75 }, { transform: 'none' }],
          [{ transform: 'none' }, { transform: 'rotate(-18deg)', offset: 0.25 }, { transform: 'rotate(18deg)', offset: 0.6 }, { transform: 'none' }],
        ];
        me.style.cursor = 'pointer';
        me.onclick = () => {
          me.getAnimations().forEach(a => a.cancel());
          me.animate(moves[k++ % moves.length], { duration: 650, easing: 'cubic-bezier(.3, 1.3, .5, 1)' });
          sound.ding();
        };
      }
      if (streakNow > streakBefore) streakTick($('.stats-line .streak', root), streakBefore, streakNow, $('.done-pair', root));
      setTimeout(flushBadges, 2400);
      const pm = $('.practice-missed', root);
      if (pm) pm.onclick = () => renderLesson(store.current(), { focus: missed });
    },
  });
  app._keyHandler = root._keyHandler;
}

// ---- Letters --------------------------------------------------------------------------

function renderLetters(p, sel) {
  app._keyHandler = null;
  const known = knownLetters(p.unitsDone);
  const all = ALPHABET; // in alphabet order, not lesson order
  sel = sel ? decodeURIComponent(sel) : null;
  app.innerHTML = `
    ${header(p, { back: '#/' })}
    <main class="card">
      <h1 class="title">Letters <span class="fa" lang="fa">الفبا</span></h1>
      <p class="lead">${known.size} of ${all.length} learned. Tap a letter to see its shapes; in the words, tap any letter to see which it is.</p>
      <div class="letter-grid" dir="rtl">
        ${all.map(l => `<a class="letter ${known.has(l) ? 'known' : ''} ${l === sel ? 'sel' : ''}" href="#/letters/${encodeURIComponent(l)}">${fa(l)}<small>${esc(LETTERS[l].pg)}</small></a>`).join('')}
      </div>
      ${sel && LETTERS[sel] ? letterDetail(p, sel, known) : ''}
    </main>`;
  const detail = $('.letter-detail', app);
  if (detail) {
    detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    // The letter writes itself, then its forms, as on the new-letter card.
    writeIn([$('.intro-big .fa', detail), ...[...$$('.intro-forms:not([hidden]) .form', detail)].reverse()]);
  }
  // Practice writing: the letter, then each of its other shapes in turn
  // (start, middle and end of a word), moving on after each good one.
  const wb = $('.write-btn', app);
  if (wb) wb.onclick = () => {
    wb.hidden = true;
    const f = forms(sel);
    const steps = [['Write', sel], ...['initial', 'medial', 'final'].filter(k => f[k]).map(k => [{ initial: 'At the start of a word:', medial: 'In the middle of a word:', final: 'At the end of a word:' }[k], f[k]])];
    const host = $('.letter-detail .trace-host', app);
    const step = i => {
      if (!host.isConnected) return;
      if (i >= steps.length) {
        host.innerHTML = `<p class="write-done">✍️ <b>\u2067آفرین!\u2069</b> You wrote every shape of ${fa(sel)}.</p><div class="row center"><button class="btn primary write-again">✍️ Again</button></div>`;
        sound.ding();
        $('.write-again', host).onclick = () => step(0);
        return;
      }
      host.innerHTML = `<p class="write-step">${steps.length > 1 ? `<span class="n">${i + 1} / ${steps.length}</span> ` : ''}${esc(steps[i][0])} ${fa(alone(steps[i][1]))}</p><div class="trace-mount"></div>`;
      mountTrace($('.trace-mount', host), steps[i][1], {
        onResult: (ok, sc) => {
          if (!ok) return toast(sc?.message || 'Try to follow the shape');
          toast('\u2067آفرین!\u2069 Well written');
          setTimeout(() => step(i + 1), 900);
        },
      });
    };
    step(0);
  };
}

function letterDetail(p, l, known) {
  const info = LETTERS[l];
  const f = forms(l);
  const st = p.settings;
  const ex = wordsUpTo(Math.max(0, p.unitsDone - 1))
    .filter(w => known.has(l) && w.letters.some(x => [...x][0] === l))
    .slice(0, 8);
  return `
    <section class="letter-detail">
      <div class="ld-head">
        <div class="intro-big">${fa(l)}</div>
        <div>
          <div class="intro-name">${fa(info.name)} <span class="pg">${esc(info.pg)}</span></div>
          <div class="intro-sound">says <b>${esc(info.sound)}</b></div>
          ${info.isolatedOnly ? '<div class="hint">Only at the start of a word (or after a letter that doesn’t join).</div>' : info.join === 'R' ? '<div class="hint">Never joins the letter after it.</div>' : ''}
        </div>
      </div>
      ${whereHTML(info, known)}
      <div class="intro-forms" ${Object.keys(f).length < 2 ? 'hidden' : ''}>
        ${['final', 'medial', 'initial', 'isolated'].filter(x => f[x]).map(x => `<div><span class="fa form">${esc(alone(f[x]))}</span><small>${x}</small></div>`).join('')}
      </div>
      ${known.has(l) ? `<div class="examples">${ex.map(w => `<div class="example" data-en="${esc(w.en)}" data-pg="${esc(w.pg)}">
          <span class="fa" lang="fa" dir="rtl">${wordHTML(shownLetters(w, vowelsOn(p)), { cls: i => [...w.letters[i]][0] === l ? 'hl' : '', attrs: letterAttr(w) })}</span>
          ${w.emoji ? `<span class="emoji">${w.emoji}</span>` : ''}
          ${st.english ? `<span class="en">${esc(w.en)}</span>` : ''}
          ${st.pinglish ? `<span class="pg">${esc(w.pg)}</span>` : ''}
        </div>`).join('')}</div>
      <div class="row center">
        <button class="btn write-btn">✍️ Practice writing</button>
        <a class="btn" href="#/lesson/${UNITS.findIndex(u => u.letters.includes(l))}">📘 Its lesson</a>
      </div>
      <div class="trace-host"></div>` : '<p class="hint">You’ll learn this letter later.</p>'}
    </section>`;
}

// ---- Games -------------------------------------------------------------------------------

function mountGame(p, render) {
  app.innerHTML = `${header(p, { back: '#/' })}<main class="card game-card"></main>`;
  const root = $('main', app);
  cleanup = render(root, p) || null;
  app._keyHandler = null;
}

// ---- Settings ---------------------------------------------------------------------------

function renderSettings(p) {
  app._keyHandler = null;
  const st = p.settings;
  app.innerHTML = `
    ${header(p, { back: '#/' })}
    <main class="card narrow">
      <h1 class="title">${avatarHTML(p.avatar)} ${esc(p.name)}</h1>
      <form class="form player-form" autocomplete="off">
        <fieldset><legend>Player</legend>
          <label>Name <input name="pname" maxlength="24" value="${esc(p.name)}"></label>
          ${avatarPickerHTML(p.avatar)}
        </fieldset>
      </form>
      <form class="form settings">
        <h2 class="form-head">Learning</h2>
        <fieldset><legend>Show with each word</legend>
          <label class="check"><input type="checkbox" name="english" ${st.english ? 'checked' : ''}><span>English meaning</span></label>
          <label class="check"><input type="checkbox" name="pinglish" ${st.pinglish ? 'checked' : ''}><span>Pinglish spelling <small>(naan, khaane…)</small></span></label>
        </fieldset>
        <fieldset><legend>Vowel marks (اِعراب)</legend>
          <label class="radio"><input type="radio" name="vowels" value="auto" ${(st.vowels ?? 'auto') === 'auto' ? 'checked' : ''}><span>Automatic <small>(shown in early lessons, then faded out, as in school books)</small></span></label>
          <label class="radio"><input type="radio" name="vowels" value="on" ${st.vowels === 'on' ? 'checked' : ''}><span>Always <small>(سَبَد)</small></span></label>
          <label class="radio"><input type="radio" name="vowels" value="off" ${st.vowels === 'off' ? 'checked' : ''}><span>Never <small>(سبد)</small></span></label>
        </fieldset>
        <fieldset><legend>Letter style</legend>
          <label class="radio"><input type="radio" name="letterStyle" value="naskh" ${(st.letterStyle ?? 'naskh') === 'naskh' ? 'checked' : ''}><span>Book style <span class="fa ff-naskh" lang="fa">نان و پنیر</span> <small>(Naskh, like handwriting)</small></span></label>
          <label class="radio"><input type="radio" name="letterStyle" value="vazir" ${st.letterStyle === 'vazir' ? 'checked' : ''}><span>Modern <span class="fa ff-vazir" lang="fa">نان و پنیر</span> <small>(Vazirmatn, like phones and signs)</small></span></label>
        </fieldset>
        <fieldset><legend>On-screen keyboard</legend>
          <label class="radio"><input type="radio" name="keyboard" value="alpha" ${st.keyboard === 'alpha' ? 'checked' : ''}><span>Alphabet order <small>(only letters you know)</small></span></label>
          <label class="radio"><input type="radio" name="keyboard" value="isiri" ${st.keyboard === 'isiri' ? 'checked' : ''}><span>Standard Persian layout <small>(ISIRI 2901, like a real keyboard)</small></span></label>
        </fieldset>
        <fieldset><legend>Progress</legend>
          <label>Letters unlocked
            <select name="unitsDone">${UNITS.map((u, i) => `<option value="${i}" ${p.unitsDone === i ? 'selected' : ''}>${i} lessons</option>`).join('')}<option value="${UNITS.length}" ${p.unitsDone === UNITS.length ? 'selected' : ''}>All ${UNITS.length} lessons</option></select>
          </label>
          <small class="hint">Skip ahead if you already know some letters.</small>
        </fieldset>
        <h2 class="form-head">App</h2>
        <fieldset><legend>Sound</legend>
          <label class="check"><input type="checkbox" name="sound" ${st.sound !== false ? 'checked' : ''}> <span>Sound effects <small>(a ding for right answers, a meow when you finish)</small></span></label>
        </fieldset>
        <fieldset><legend>Theme</legend>
          <label class="radio"><input type="radio" name="theme" value="light" ${themeMode(p) === 'light' ? 'checked' : ''}> <span>Light <small>(the default)</small></span></label>
          <label class="radio"><input type="radio" name="theme" value="dark" ${themeMode(p) === 'dark' ? 'checked' : ''}> <span>Dark</span></label>
          <label class="radio"><input type="radio" name="theme" value="auto" ${themeMode(p) === 'auto' ? 'checked' : ''}> <span>Automatic <small>(follows this device's setting)</small></span></label>
          <small class="hint">For everyone on this device. The ${MOON.replace('width="20" height="20"', 'width="14" height="14" style="vertical-align:-2px"')} button on “Who’s playing?” switches it too.</small>
        </fieldset>
      </form>
      <h2>Google Drive sync</h2>
      ${driveSettingsHTML()}
      <h2>Install</h2>
      ${installSettingsHTML()}
      <h2>Backup</h2>
      <p class="hint">Progress is saved in this browser only. Save a backup to keep it safe or to move it to another device. On a phone, <b>Save backup</b> opens the share sheet, so you can pick <b>Google Drive</b>; <b>Restore backup</b> can open files from Drive too.</p>
      <div class="row">
        <button class="btn" id="export">💾 Save backup</button>
        <label class="btn">📂 Restore backup<input type="file" id="import" accept="application/json,.json,text/plain" hidden></label>
      </div>
      <h2>Players</h2>
      <div class="row">
        <a class="btn" href="#/profiles">Switch player</a>
        <button class="btn danger" id="delete">Delete ${esc(p.name)}</button>
      </div>
      <h2>Help &amp; feedback</h2>
      <p class="hint">Something not working, a word that’s wrong, or an idea? Tell us: the message starts with a few details about this device, to help find the problem.</p>
      <div class="row">
        <a class="btn" href="${esc(reportURL('github', p))}" target="_blank" rel="noopener">🐞 Report on GitHub</a>
        <a class="btn" href="${esc(reportURL('email', p))}">✉️ Email eneri@behdad.org</a>
      </div>
      <details class="report-info"><summary>What the message includes</summary><pre>${esc(deviceInfo(p))}</pre><p class="hint">No names, photos or email addresses; you can edit it before sending.</p></details>
      <p class="hint"><a href="about.html">About Eneri</a> · <a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a></p>
    </main>`;
  const pform = $('form.player-form', app);
  const refreshTitle = () => { const q = store.current(); $('main h1.title', app).innerHTML = `${avatarHTML(q.avatar)} ${esc(q.name)}`; $('.top .avatar', app) && ($('.top .avatar', app).innerHTML = avatarHTML(q.avatar)); };
  $('input[name=pname]', pform).onchange = e => {
    const name = e.target.value.trim();
    if (!name) { e.target.value = store.current().name; return; }
    store.update(q => { q.name = name; });
    refreshTitle();
    toast('Saved');
  };
  wireAvatarPicker(pform, a => { store.update(q => { q.avatar = a; }); refreshTitle(); });
  pform.onsubmit = e => e.preventDefault();
  const form = $('form.settings', app);
  form.onchange = () => {
    const f = new FormData(form);
    store.update(q => {
      q.settings.english = f.has('english');
      q.settings.pinglish = f.has('pinglish');
      q.settings.sound = f.has('sound');
      q.settings.keyboard = f.get('keyboard');
      q.settings.vowels = f.get('vowels');
      q.settings.letterStyle = f.get('letterStyle');
      q.unitsDone = Number(f.get('unitsDone'));
    });
    document.body.classList.toggle('style-vazir', store.current()?.settings.letterStyle === 'vazir');
    setThemeMode(f.get('theme'));
    toast('Saved');
  };
  wireInstall();
  wireDrive();
  $('#export', app).onclick = async () => {
    const name = `eneri-backup-${store.today()}.json`;
    const blob = new Blob([store.exportJSON()], { type: 'application/json' });
    // Phones: share the file, so it can go to Google Drive, email, chat…
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Eneri backup' });
        toast('Backup shared');
        return;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#import', app).onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      store.importJSON(await file.text());
      toast('Backup restored');
      go('#/profiles');
    } catch (err) {
      toast('That file is not an Eneri backup');
    }
  };
  $('#delete', app).onclick = () => {
    if (confirm(`Delete ${p.name} and all their progress?\n\nThis can’t be undone.${drive.connected() ? ' It’s also removed from Google Drive and your other synced devices.' : ''}`)) {
      store.deleteProfile(p.id);
      go('#/profiles');
    }
  };
}

// ---- Boot ----------------------------------------------------------------------------------

if ('serviceWorker' in navigator && location.protocol !== 'file:' && !/^(localhost|127\.)/.test(location.hostname)) {
  navigator.serviceWorker.register('sw.js?v=79f74aecdf').catch(() => {});
}
route();
if (drive.connected()) {
  drive.preload();
  drive.sync().then(changed => { if (changed) route(); });
}
// Badges: check after every change and celebrate new ones.
let awarding = false;
store.onChange(() => {
  if (awarding) return;
  const p = store.current();
  if (!p || !BADGES.some(b => !p.badges?.[b.id] && b.test(p))) return;
  awarding = true;
  let fresh = [];
  store.update(q => { fresh = award(q); });
  awarding = false;
  // After the finishing celebration (about 2 s), so the two don't overlap.
  if (fresh.length) { pendingBadges.push(...fresh); setTimeout(flushBadges, 2400); }
});

// Badges wait while a question is being answered (the pop-up would cover
// it on a phone); they show on the next screen or the lesson's end.
const pendingBadges = [];
function flushBadges() {
  if (!pendingBadges.length) return;
  const midQuestion = $('.lesson .stage') && !$('.done-screen');
  if (midQuestion) return;
  celebrate(pendingBadges.splice(0));
}

function celebrate(list) {
  const b = list.length === 1 ? list[0]
    : { icon: list.map(x => x.icon).join(''), name: `${list.length} new badges`, desc: list.map(x => x.name).join(' · ') };
  const el = document.createElement('div');
  el.className = 'badge-pop';
  el.setAttribute('role', 'status');
  el.innerHTML = `<img src="icons/cat.svg?v=0cbecd7a20" alt="" width="64" height="64"><div><small>${list.length === 1 ? 'New badge!' : 'New badges!'}</small><b>${b.icon} ${esc(b.name)}</b><span>${esc(b.desc)}</span></div>`;
  document.body.append(el);
  setTimeout(() => el.classList.add('show'), 20);
  sound.meow({ pitch: 1.15 });
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 2400);
}

// Renew an expired Google token on the next tap (needs a user gesture).
// (click and keydown count as user activation on phones too; pointerdown
// only does for a mouse.)
// Google Drive's hourly token is renewed on a tap, which may flash Google's
// popup: only at calm moments, never mid-lesson or mid-puzzle.
function calmMoment() {
  if ($('.done-screen', app)) return true;
  const view = (location.hash || '#/').split('/')[1] ?? '';
  return ['', 'profiles', 'settings', 'progress', 'letters', 'words', 'fun'].includes(view);
}
document.addEventListener('click', () => { if (calmMoment()) drive.refreshOnGesture(); }, true);
document.addEventListener('keydown', () => { if (calmMoment()) drive.refreshOnGesture(); }, true);
