// Celebration: the cat jumps up, says "میو! Meow!", and red dots burst out
// (they're the Dots game's dots).  Paired with the meow sound.

import * as sound from './sound.js?v=8c288bb580';

export function celebrate({ text = 'میو!', sub = 'Meow!', meow = true } = {}) {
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
