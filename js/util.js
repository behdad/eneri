export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// A player's avatar is an emoji, or a photo kept as a small data: URL.
// avatarHTML draws either; a photo is an <img> sized in em, so it scales
// with the font size like the emoji does.
export const isPhoto = a => typeof a === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(a);
export const avatarHTML = (a, fallback = '') => isPhoto(a) ? `<img class="avatar-img" src="${a}" alt="">` : esc(a || fallback);


// Deterministic PRNG (mulberry32) seeded from a string.
export function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pick(arr, rand = Math.random) {
  return arr[Math.floor(rand() * arr.length)];
}

export function sample(arr, n, rand = Math.random) {
  return shuffle(arr, rand).slice(0, n);
}

export function $(sel, root = document) {
  return root.querySelector(sel);
}

export function $$(sel, root = document) {
  return [...root.querySelectorAll(sel)];
}

// A message in a bubble by the button it's about (under it, or with
// above, over it), kept on screen; gone after a few seconds or a scroll.
// No button on the page: a toast.
export function popAt(el, msg, { above = false, ms = 3000 } = {}) {
  document.querySelector('.pop-tip')?.remove();
  if (!el?.isConnected) return toast(msg);
  const r = el.getBoundingClientRect(), pop = document.createElement('div');
  pop.className = `pop-tip${above ? ' above' : ''}`;
  pop.textContent = msg;
  document.body.append(pop);
  const w = pop.offsetWidth, cx = r.left + r.width / 2;
  const left = Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2));
  pop.style.left = `${left}px`;
  pop.style.top = `${above ? r.top - pop.offsetHeight - 10 : r.bottom + 10}px`;
  pop.style.setProperty('--arrow', `${cx - left}px`);
  const off = () => { pop.remove(); removeEventListener('scroll', off, true); };
  addEventListener('scroll', off, { capture: true, passive: true });
  setTimeout(off, ms);
}

export function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    document.body.append(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 1800);
}

// A puzzle's "How to play": open the first times (until it's been finished
// once), unless the player closed it; and once closed it stays closed (the
// puzzles redraw it as you play).  Remembered per player, on this device.
const howtoKey = (pid, game) => `eneri-howto-${pid}-${game}`;
export function howtoAttrs(p, game, first) {
  const saved = localStorage.getItem(howtoKey(p.id, game));
  return `data-howto="${game}" data-pid="${esc(p.id)}" ${(saved ? saved === 'open' : first) ? 'open' : ''}`;
}
// (From the tap on its summary, not 'toggle', which also fires when it's
// drawn open.)
if (typeof document !== 'undefined') document.addEventListener('click', e => {
  const d = e.target.closest?.('details[data-howto] > summary')?.parentElement;
  if (d) localStorage.setItem(howtoKey(d.dataset.pid, d.dataset.howto), d.open ? 'closed' : 'open');
}, true);
