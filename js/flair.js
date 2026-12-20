// Celebration: the cat jumps up, says "میو! Meow!", and red dots burst out
// (they're the Dots game's dots).  Paired with the meow sound.

import { avatarHTML } from './util.js';
import * as sound from './sound.js';
import { tr } from './i18n.js';
import { isBoring } from './store.js';

// always: even in the Boring style (the /fun page's demos).
export function celebrate({ text = 'میو!', sub = tr('Meow!'), meow = true, anchor = null, always = false } = {}) {
  if (isBoring() && !always) return; // (the Boring style: none of these three)
  // With an anchor (a cat already on screen), that cat does the jump and
  // the bubble and dots come from it, rather than a second cat appearing.
  if (anchor) return celebrateAt(anchor, { text, sub, meow });
  if (meow) sound.fanfare();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = document.createElement('div');
  el.className = 'flair';
  const dots = reduce ? '' : Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
    const dist = 90 + Math.random() * 90;
    const size = 8 + Math.random() * 10;
    const hue = ['#c84e4e', '#f3c63c', '#4f9a5b', '#4a7fc1'][i % 4];
    return `<i style="--x:${Math.cos(angle) * dist}px;--y:${Math.sin(angle) * dist}px;--s:${size}px;background:${hue}"></i>`;
  }).join('');
  el.innerHTML = `
    <div class="flair-cat">
      <div class="flair-bubble"><span lang="fa" dir="rtl">${text}</span><small>${sub}</small></div>
      <img src="icons/cat.svg?v=799ddd03e9" alt="" width="150" height="150">
      ${dots}
    </div>`;
  document.body.append(el);
  setTimeout(() => el.classList.add('out'), 1700);
  setTimeout(() => el.remove(), 2200);
}

function celebrateAt(anchor, { text, sub, meow }) {
  if (meow) sound.fanfare();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = anchor.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'flair-anchored';
  el.style.left = `${r.left + r.width / 2 + scrollX}px`;
  el.style.top = `${r.top + scrollY}px`;
  const dots = reduce ? '' : Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
    const dist = 70 + Math.random() * 70;
    const size = 7 + Math.random() * 9;
    const hue = ['#c84e4e', '#f3c63c', '#4f9a5b', '#4a7fc1'][i % 4];
    return `<i style="--x:${Math.cos(angle) * dist}px;--y:${Math.sin(angle) * dist}px;--s:${size}px;background:${hue}"></i>`;
  }).join('');
  el.innerHTML = `<div class="flair-bubble"><span lang="fa" dir="rtl">${text}</span><small>${sub}</small></div>${dots}`;
  document.body.append(el);
  anchor.classList.remove('happy'); void anchor.offsetWidth; anchor.classList.add('happy');
  setTimeout(() => el.classList.add('out'), 1800);
  setTimeout(() => el.remove(), 2300);
}

// The player's own emoji, big, dancing in the middle of the screen while
// kisses fly in from all sides and land on it; then it all fades out.
// Taps go through it (pointer-events: none), so it never gets in the way.
export function cheer(avatar) {
  if (!avatar || isBoring() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelector('.cheer')?.remove();
  const el = document.createElement('div');
  el.className = 'cheer';
  const KISSES = ['😘', '💋', '❤️', '💕', '😘', '💋', '💖', '❤️'];
  const kisses = KISSES.map((k, i) => {
    const angle = (i / KISSES.length) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 150 + Math.random() * 70;
    // Land somewhere on the emoji, not all on one spot.
    const lx = (Math.random() - 0.5) * 70, ly = (Math.random() - 0.5) * 70;
    return `<i style="--fx:${Math.round(Math.cos(angle) * dist)}px;--fy:${Math.round(Math.sin(angle) * dist)}px;--lx:${Math.round(lx)}px;--ly:${Math.round(ly)}px;--d:${(0.3 + i * 0.11).toFixed(2)}s;--r:${Math.round((Math.random() - 0.5) * 50)}deg">${k}</i>`;
  }).join('');
  const span = document.createElement('span');
  span.className = 'cheer-avatar';
  span.innerHTML = avatarHTML(avatar);
  el.innerHTML = `<div class="cheer-stage">${kisses}</div>`;
  el.firstChild.prepend(span);
  document.body.append(el);
  setTimeout(() => el.remove(), 2300);
}

// A lesson done: the letters learned so far (the new ones bigger) burst
// out from the middle, circle the player's emoji, and gather into a big
// آفرین!  About 3.5s; after the last lesson, with the whole alphabet,
// `long` (6.5s).  A tap ends it sooner.
export function finale(avatar, letters, { fresh = [], long = false, always = false } = {}) {
  if (isBoring() && !always) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const o = document.createElement('div');
  o.className = 'finale';
  o.innerHTML = `${long ? '<span class="finale-trophy">🏆</span>' : ''}<span class="finale-avatar"></span><span class="finale-word" lang="fa" dir="rtl">آفرین!</span>`;
  o.querySelector('.finale-avatar').innerHTML = avatarHTML(avatar, '🐱');
  document.body.append(o);
  sound.fanfare();
  const end = () => { o.classList.add('out'); setTimeout(() => o.remove(), 500); };
  o.addEventListener('pointerdown', end);
  const T = long ? 5600 : 2900;
  o.querySelector('.finale-word').style.animationDelay = `${T * 0.82}ms`;
  o.querySelector('.finale-trophy')?.style.setProperty('animation-delay', `${T * 0.82 + 250}ms`);
  setTimeout(end, reduce ? 2500 : T + 1300);
  if (reduce || !o.animate) return;
  sound.meow({ delay: T * 0.25 / 1000, pitch: 1.2 });
  if (long) sound.meow({ delay: T * 0.77 / 1000, pitch: 1.4 });
  const W = innerWidth, H = innerHeight, R = Math.min(W * 0.4, H * 0.3, 260);
  const pos = (x, y, k) => `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k})`;
  letters.forEach((l, i) => {
    const s = document.createElement('span');
    s.className = 'finale-l fa';
    s.lang = 'fa';
    s.textContent = l === 'ه' ? '\uFEE9' : l; // the round ه (see alone() in persian.js)
    s.style.color = ['var(--accent)', '#e0a800', 'var(--good)', 'var(--sound)'][i % 4];
    const big = fresh.includes(l) ? 1.6 : 1;
    o.append(s);
    const a0 = -Math.PI / 2 - (i / letters.length) * 2 * Math.PI; // from the top, anticlockwise (right to left)
    const bx = (Math.random() - 0.5) * W * 0.85, by = (Math.random() - 0.5) * H * 0.75;
    const frames = [
      { transform: pos(0, 0, 0.2), opacity: 0, offset: 0 },
      { transform: pos(bx, by, 1.4 * big), opacity: 1, offset: 0.14, easing: 'ease-in-out' },
    ];
    // Round the emoji: a turn and a quarter (a turn, short).
    const turns = long ? 2.5 : 2;
    for (let k = 0; k <= 24; k++) {
      const a = a0 + (k / 24) * turns * Math.PI;
      frames.push({ transform: pos(R * Math.cos(a), R * 0.85 * Math.sin(a), big), opacity: 1, offset: 0.3 + (k / 24) * 0.42 });
    }
    // …and into the word, under it.
    frames.push({ transform: pos((Math.random() - 0.5) * 120, H * 0.12, 0.3), opacity: 0, offset: 0.86 });
    frames.push({ transform: pos(0, H * 0.12, 0.3), opacity: 0, offset: 1 });
    s.animate(frames, { duration: T, delay: i * 15, fill: 'forwards' });
  });
  // As the word lands, confetti bursts out of it and falls.
  setTimeout(() => {
    for (let i = 0; i < (long ? 70 : 44); i++) {
      const c = document.createElement('i');
      c.className = 'confetti';
      c.style.background = ['#c84e4e', '#f3c63c', '#4f9a5b', '#4a7fc1', '#e7a1a8'][i % 5];
      if (i % 3 === 0) c.style.borderRadius = '50%';
      o.append(c);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 120 + Math.random() * 200;
      const x = Math.cos(a) * v, y = Math.sin(a) * v, r = (Math.random() - 0.5) * 1080;
      c.animate([
        { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${r / 2}deg)`, opacity: 1, offset: 0.35, easing: 'ease-in' },
        { transform: `translate(calc(-50% + ${x * 1.4}px), calc(-50% + ${y + 380}px)) rotate(${r}deg)`, opacity: 0 },
      ], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2, .8, .4, 1)', fill: 'forwards' });
    }
  }, T * 0.84);
}
