// The butterfly from the shutters' backs, out and about on "Who's
// playing?", in the upper third of the screen: a few seconds in, it flutters in from an edge and wanders on
// smooth, curving paths, upright and leaning a little into its way (a
// butterfly, not a beetle).  A visitor: after 20–30 seconds it flies off
// an edge, and comes back a minute or two later.  Now and then it settles
// for a few seconds, flapping slowly.  Tap it and it startles off to the
// other side.  When it flies near the window, Pishi's eye follows it, and
// if it comes close, the cat swats.  Only the butterfly itself takes taps.
// Not under reduced motion.

import { tr } from './i18n.js?v=c2bee1d4e4';

const SVG = `<svg viewBox="-20 -20 40 40" aria-hidden="true">
  <g class="bw bw-l">
    <path d="M-1 -1 C-7 -15 -18 -16 -17.5 -7 C-17 0 -9 2 -1 1 Z" fill="#2f7fd1" stroke="#2b2430" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M-2.5 -1.5 C-7 -11 -14 -12.5 -14.5 -7 C-14.5 -2.5 -9 -.5 -3 -.5 Z" fill="#8fd0ff"/>
    <path d="M-1 2 C-9 2 -15 8 -12 13 C-9 17 -3 12 -1 5 Z" fill="#2aa6b8" stroke="#2b2430" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M-2.5 3.5 C-8 4 -11.5 8 -10 11 C-8 13 -4 10 -2.5 5.5 Z" fill="#a6eef2"/>
  </g>
  <g class="bw bw-r"><g transform="scale(-1 1)">
    <path d="M-1 -1 C-7 -15 -18 -16 -17.5 -7 C-17 0 -9 2 -1 1 Z" fill="#2f7fd1" stroke="#2b2430" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M-2.5 -1.5 C-7 -11 -14 -12.5 -14.5 -7 C-14.5 -2.5 -9 -.5 -3 -.5 Z" fill="#8fd0ff"/>
    <path d="M-1 2 C-9 2 -15 8 -12 13 C-9 17 -3 12 -1 5 Z" fill="#2aa6b8" stroke="#2b2430" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M-2.5 3.5 C-8 4 -11.5 8 -10 11 C-8 13 -4 10 -2.5 5.5 Z" fill="#a6eef2"/>
  </g></g>
  <path d="M-.6 -6 C-3 -12 -5 -14 -7 -14.5 M.6 -6 C3 -12 5 -14 7 -14.5" fill="none" stroke="#2b2430" stroke-width="1" stroke-linecap="round"/>
  <ellipse cx="0" cy="2" rx="1.7" ry="8.5" fill="#2b2430"/><circle cx="0" cy="-6" r="2.1" fill="#2b2430"/>
</svg>`;

export function flutter(host, { cat = null, delay = 3000, stay = [20000, 30000], away = [60000, 120000] } = {}) {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'page-butterfly';
  el.setAttribute('aria-label', tr('A butterfly'));
  el.innerHTML = SVG;
  const W = () => innerWidth, H = () => innerHeight, M = 28;
  const pick = (far = false) => {
    let x, y, tries = 0;
    do { x = M + Math.random() * (W() - 2 * M); y = 40 + Math.random() * Math.max(40, H() / 3 - 40); } // the upper third
    while (far && Math.abs(x - pos[0]) < W() * 0.4 && ++tries < 12);
    return [x, y];
  };
  const pos = [0, 0], span = ([a, b]) => a + Math.random() * (b - a);
  let head = 0, target = [0, 0], speed = 70, boost = 0, restUntil = 0, last = 0, leaveAt = 0, leaving = false;
  let watchUntil = 0, nextWatch = 0, swatted = 0;
  const pupil = cat?.querySelector('#mc-pupil'), csvg = cat?.querySelector('svg');
  // The pointer comes first: for a couple of seconds after it moves, the eye is its (sill.js eyesFollow).
  let pointerAt = -1e9;
  const pointed = () => { pointerAt = performance.now(); };
  addEventListener('pointermove', pointed, { passive: true });
  addEventListener('pointerdown', pointed, { passive: true });
  const busy = () => !csvg || ['sleep', 'purr', 'dragging', 'swat', 'spin', 'wanting'].some(c => csvg.classList.contains(c)) || cat._dragging
    || performance.now() - pointerAt < 2500;

  const frame = now => {
    if (!el.isConnected) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (restUntil) {
      if (now > restUntil) { restUntil = 0; el.classList.remove('resting'); target = pick(); }
    } else {
      const dx = target[0] - pos[0], dy = target[1] - pos[1], d = Math.hypot(dx, dy);
      // Turn toward the target, at most so fast: curves, not corners.
      let turn = Math.atan2(dy, dx) - head;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      head += Math.max(-2.4 * dt, Math.min(2.4 * dt, turn)) + Math.sin(now / 430) * 0.6 * dt;
      const v = speed + boost;
      boost *= Math.pow(0.25, dt);
      pos[0] += Math.cos(head) * v * dt;
      pos[1] += Math.sin(head) * v * dt;
      // Time's up: off the nearer side edge.
      if (!leaving && now > leaveAt) { leaving = true; target = [pos[0] < W() / 2 ? -70 : W() + 70, Math.max(20, pos[1] - 60)]; }
      if (leaving && (pos[0] < -50 || pos[0] > W() + 50)) { el.remove(); release(); setTimeout(enter, span(away)); return; }
      if (d < 22 && !leaving) {
        if (Math.random() < 0.35) { restUntil = now + 2000 + Math.random() * 2500; el.classList.add('resting'); }
        else target = pick();
      }
    }
    const bob = restUntil ? 0 : Math.sin(now / 240) * 5;
    const lean = restUntil ? 0 : Math.cos(head) * 16 + Math.sin(now / 520) * 5; // degrees: upright, leaning into its way
    el.style.transform = `translate(${pos[0].toFixed(1)}px, ${(pos[1] + bob).toFixed(1)}px) rotate(${lean.toFixed(1)}deg)`;
    // Pishi watches it near the window, now and then.
    if (cat?.isConnected && pupil) {
      const r = csvg.getBoundingClientRect(), k = 200 / r.width;
      const ex = r.left + 118 / k, ey = r.top + 69.5 / k, dist = Math.hypot(pos[0] - ex, pos[1] - ey);
      if (!watchUntil && now > nextWatch && dist < r.width * 0.9 && !busy()) watchUntil = now + 1500 + Math.random() * 1500;
      if (watchUntil) {
        if (now > watchUntil || busy()) {
          const byPointer = performance.now() - pointerAt < 2500;
          watchUntil = 0; nextWatch = now + 6000;
          if (!byPointer) { pupil.style.transition = 'transform .6s ease-in-out'; pupil.style.transform = ''; }
        } else {
          const v = [pos[0] - ex, pos[1] - ey], n = Math.hypot(...v) || 1;
          pupil.style.transition = 'none';
          pupil.style.transform = `translate(${(v[0] / n * 3).toFixed(2)}px, ${(v[1] / n * 3).toFixed(2)}px)`;
          if (dist < r.width * 0.45 && now > swatted) {
            swatted = now + 5000;
            csvg.classList.remove('paw'); void csvg.getBBox?.(); csvg.classList.add('paw');
            setTimeout(() => csvg.classList.remove('paw'), 700);
            startle(now, true);
          }
        }
      }
    }
    requestAnimationFrame(frame);
  };
  const startle = (now = performance.now(), quiet = false) => {
    restUntil = 0;
    el.classList.remove('resting');
    el.classList.add('startled');
    setTimeout(() => el.classList.remove('startled'), 900);
    boost = quiet ? 120 : 200;
    if (!leaving) target = pick(true);
  };
  const release = () => {
    if (watchUntil && pupil) { pupil.style.transition = 'transform .6s ease-in-out'; pupil.style.transform = ''; }
    watchUntil = 0;
  };
  // In from a side edge, high up; only while the page it was for is still
  // showing (it may have re-rendered), and only one.
  const enter = () => {
    if (!host.isConnected || (cat && !cat.isConnected)) { removeEventListener('pointermove', pointed); removeEventListener('pointerdown', pointed); return; }
    if (document.hidden) { setTimeout(enter, 5000); return; }
    const fromLeft = Math.random() < 0.5;
    pos[0] = fromLeft ? -30 : W() + 30; pos[1] = H() * (0.1 + Math.random() * 0.2);
    head = fromLeft ? 0 : Math.PI; target = pick(); boost = 0; restUntil = 0; last = 0;
    leaving = false; leaveAt = performance.now() + span(stay);
    el.classList.remove('resting', 'startled');
    host.querySelectorAll('.page-butterfly').forEach(b => b.remove());
    host.append(el);
    requestAnimationFrame(frame);
  };
  el.addEventListener('click', e => { e.stopPropagation(); startle(); });
  const first = setTimeout(enter, delay);
  host._flutterNow = () => { clearTimeout(first); if (!el.isConnected) enter(); }; // (for the playtest)
  return el;
}
