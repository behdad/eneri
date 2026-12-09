// Celebration: the cat jumps up, says "میو! Meow!", and red dots burst out
// (they're the Dots game's dots).  Paired with the meow sound.

import * as sound from './sound.js?v=33164f9e04';

export function celebrate({ text = 'میو!', sub = 'Meow!', meow = true, anchor = null } = {}) {
  // With an anchor (a cat already on screen), that cat does the jump and
  // the bubble and dots come from it, rather than a second cat appearing.
  if (anchor) return celebrateAt(anchor, { text, sub, meow });
  if (meow) sound.fanfare();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = document.createElement('div');
  el.className = 'flair';
  el.setAttribute('aria-hidden', 'true');
  const dots = reduce ? '' : Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
    const dist = 90 + Math.random() * 90;
    const size = 8 + Math.random() * 10;
    const hue = ['#c84e4e', '#f3c63c', '#4f9a5b', '#4a7fc1'][i % 4];
    return `<i style="--x:${Math.cos(angle) * dist}px;--y:${Math.sin(angle) * dist}px;--s:${size}px;background:${hue}"></i>`;
  }).join('');
  el.innerHTML = `
    <div class="flair-cat">
      <div class="flair-bubble"><span lang="fa">${text}</span><small>${sub}</small></div>
      <img src="icons/cat.svg?v=0cbecd7a20" alt="" width="150" height="150">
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
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${r.left + r.width / 2 + scrollX}px`;
  el.style.top = `${r.top + scrollY}px`;
  const dots = reduce ? '' : Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
    const dist = 70 + Math.random() * 70;
    const size = 7 + Math.random() * 9;
    const hue = ['#c84e4e', '#f3c63c', '#4f9a5b', '#4a7fc1'][i % 4];
    return `<i style="--x:${Math.cos(angle) * dist}px;--y:${Math.sin(angle) * dist}px;--s:${size}px;background:${hue}"></i>`;
  }).join('');
  el.innerHTML = `<div class="flair-bubble"><span lang="fa">${text}</span><small>${sub}</small></div>${dots}`;
  document.body.append(el);
  anchor.classList.remove('happy'); void anchor.offsetWidth; anchor.classList.add('happy');
  setTimeout(() => el.classList.add('out'), 1800);
  setTimeout(() => el.remove(), 2300);
}
