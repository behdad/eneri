// The butterfly from the shutters' backs, out and about on "Who's
// playing?", in the upper third of the screen: a few seconds in, it flutters in from an edge and wanders on
// smooth, curving paths, upright and leaning a little into its way (a
// butterfly, not a beetle).  A visitor: after 20–30 seconds it flies off
// an edge, and comes back a minute or two later.  Now and then it settles
// for a few seconds, flapping slowly.  Tap it and it startles off to the
// other side.  When it flies near the window, Pishi's eye follows it, and
// if it comes close, the cat swats.  Only the butterfly itself takes taps.
// Not under reduced motion.
//
// Every other visit or so it's Fishu instead, the puffer fish from
// behdad.org: drifting slowly through the air, facing its way; tap it and
// it squeezes and says "Fishu"; tap twice quickly: "Fish Fishu" (as on
// behdad.org).

import { tr } from './i18n.js';
import * as sound from './sound.js';

const SVG = `<svg viewBox="-20 -20 40 40">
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

// Fishu (art from behdad.org), facing right.
const FISHU = `<svg viewBox="-35 -25 70 50"><g class="fishu-squeeze">
  <g fill="#6f9caa">
    <path d="M-3 -13.5 L3 -13.5 L0 -20 Z"/><path d="M8.5 -11.8 L13.5 -9.2 L15 -18 Z"/>
    <path d="M16.5 -3 L16.5 3 L24 0 Z"/><path d="M13.5 9.2 L8.5 11.8 L15 18 Z"/>
    <path d="M-3 13.5 L3 13.5 L0 20 Z"/><path d="M-8.5 11.8 L-13.5 9.2 L-15 18 Z"/>
    <path d="M-13.5 -9.2 L-8.5 -11.8 L-15 -18 Z"/>
  </g>
  <path d="M-15 -2 Q-24 -9 -26 -6 Q-29 1 -26 5 Q-24 10 -15 4 Z" fill="#9cc4d1" stroke="#5c8797"/>
  <ellipse class="fishu-fill" cx="0" cy="0" rx="18" ry="14" fill="#8bb3c2" stroke="#5c8797" stroke-width="1.5"/>
  <ellipse cx="2" cy="5.5" rx="12.5" ry="7.5" fill="#eef5ef" opacity=".9"/>
  <path d="M3 6 Q12 8 7 13 Q3 10 3 6 Z" fill="#9cc4d1" stroke="#5c8797" stroke-width=".7"/>
  <circle cx="9" cy="-4" r="3.6" fill="#fffdf8"/><circle cx="9.9" cy="-3.4" r="2.1" fill="#453a31"/><circle cx="9" cy="-4.9" r=".85" fill="#fff"/>
  <path d="M14 1.6 Q16.6 4.2 19.2 1.8" fill="none" stroke="#4a6b74" stroke-linecap="round"/>
</g></svg>`;

// (toWindow: how often the butterfly flies to the window, where by day a
// rainbow comes out.)
export function flutter(host, { cat = null, delay = 3000, stay = [20000, 30000], away = [60000, 120000], fishu = 0.5, toWindow = 0.25 } = {}) {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const el = document.createElement('button');
  el.type = 'button';
  let fish = false; // this visit's visitor: the butterfly or Fishu
  const dress = () => {
    fish = Math.random() < fishu;
    el.className = fish ? 'page-butterfly page-fishu' : 'page-butterfly';
    el.innerHTML = fish ? FISHU : SVG;
  };
  const W = () => innerWidth, H = () => innerHeight, M = 28;
  const pick = (far = false) => {
    // Fishu is curious: now and then it drifts up to the cat's face (and
    // gets swatted at).
    if (fish && !far && csvg?.isConnected && Math.random() < 0.5) {
      const r = csvg.getBoundingClientRect(), side = Math.random() < 0.5 ? -1 : 1;
      return [r.left + r.width * (0.59 + side * 0.3), r.top + r.height * (0.2 + Math.random() * 0.15)];
    }
    // The butterfly, now and then: across the window's sky.
    const win = sillWindow();
    if (!fish && !far && win && Math.random() < toWindow) {
      const r = win.getBoundingClientRect();
      return [r.left + r.width * (0.25 + Math.random() * 0.5), r.top + r.height * (0.12 + Math.random() * 0.35)];
    }
    let x, y, tries = 0;
    do { x = M + Math.random() * (W() - 2 * M); y = 40 + Math.random() * Math.max(40, H() / 3 - 40); } // the upper third
    while (far && Math.abs(x - pos[0]) < W() * 0.4 && ++tries < 12);
    return [x, y];
  };
  const pos = [0, 0], span = ([a, b]) => a + Math.random() * (b - a);
  let head = 0, target = [0, 0], speed = 70, boost = 0, restUntil = 0, last = 0, leaveAt = 0, leaving = false, facing = 1;
  let watchUntil = 0, nextWatch = 0, swatted = 0;
  const pupil = cat?.querySelector('#mc-pupil'), csvg = cat?.querySelector('svg');
  const sillWindow = () => cat?.closest('.sill')?.querySelector('.sill-window');
  // By day, near the window: the rainbow (cat-svg.js) fades in, and out a
  // few seconds after the butterfly has gone.
  let rainbowUntil = 0;
  const rainbow = now => {
    const win = sillWindow();
    if (!win) return;
    if (!fish && win.classList.contains('day')) {
      const r = win.getBoundingClientRect();
      if (pos[0] > r.left - 40 && pos[0] < r.right + 40 && pos[1] > r.top - 60 && pos[1] < r.bottom) rainbowUntil = now + 4000;
    }
    win.classList.toggle('rainbow', now < rainbowUntil);
  };
  // The pointer comes first: for a couple of seconds after it moves, the eye is its (sill.js eyesFollow).
  let pointerAt = -1e9;
  const pointed = () => { pointerAt = performance.now(); };
  // (Listened for only while it's here: left on, they'd keep a page that's gone in memory.)
  const watchPointer = on => { for (const t of ['pointermove', 'pointerdown']) on ? addEventListener(t, pointed, { passive: true }) : removeEventListener(t, pointed); };
  const busy = () => !csvg || ['sleep', 'purr', 'dragging', 'swat', 'spin', 'wanting'].some(c => csvg.classList.contains(c)) || cat._dragging
    || performance.now() - pointerAt < 2500;

  const frame = now => {
    if (!el.isConnected) { watchPointer(false); return; }
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (restUntil) {
      if (now > restUntil) { restUntil = 0; el.classList.remove('resting'); target = pick(); }
    } else {
      const dx = target[0] - pos[0], dy = target[1] - pos[1], d = Math.hypot(dx, dy);
      // Turn toward the target, at most so fast: curves, not corners.
      let turn = Math.atan2(dy, dx) - head;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const tr8 = fish ? 1.1 : 2.4; // (Fishu turns lazily)
      head += Math.max(-tr8 * dt, Math.min(tr8 * dt, turn)) + Math.sin(now / 430) * (fish ? 0.2 : 0.6) * dt;
      const v = (fish ? 50 : speed) + boost;
      boost *= Math.pow(0.25, dt);
      pos[0] += Math.cos(head) * v * dt;
      pos[1] += Math.sin(head) * v * dt;
      // Time's up: off the nearer side edge.
      if (!leaving && now > leaveAt) { leaving = true; target = [pos[0] < W() / 2 ? -70 : W() + 70, Math.max(20, pos[1] - 60)]; }
      if (leaving && (pos[0] < -50 || pos[0] > W() + 50)) { el.remove(); release(); watchPointer(false); setTimeout(enter, span(away)); return; }
      if (d < 22 && !leaving) {
        if (Math.random() < 0.35) { restUntil = now + 2000 + Math.random() * 2500; el.classList.add('resting'); }
        else target = pick();
      }
    }
    if (fish) {
      // Fishu: a slow bob, facing its way (turning round only when it's
      // clearly going the other way), nose a little up or down.
      if (Math.cos(head) > 0.3) facing = 1; else if (Math.cos(head) < -0.3) facing = -1;
      const bob = Math.sin(now / 900) * 6, tilt = restUntil ? Math.sin(now / 700) * 4 : Math.sin(head) * facing * 14;
      el.style.transform = `translate(${pos[0].toFixed(1)}px, ${(pos[1] + bob).toFixed(1)}px) scaleX(${facing}) rotate(${tilt.toFixed(1)}deg)`;
    } else {
      const bob = restUntil ? 0 : Math.sin(now / 240) * 5;
      const lean = restUntil ? 0 : Math.cos(head) * 16 + Math.sin(now / 520) * 5; // degrees: upright, leaning into its way
      el.style.transform = `translate(${pos[0].toFixed(1)}px, ${(pos[1] + bob).toFixed(1)}px) rotate(${lean.toFixed(1)}deg)`;
    }
    rainbow(now);
    // Pishi watches it near the window, now and then.
    if (cat?.isConnected && pupil) {
      const r = csvg.getBoundingClientRect(), k = 200 / r.width;
      const ex = r.left + 118 / k, ey = r.top + 69.5 / k, dist = Math.hypot(pos[0] - ex, pos[1] - ey);
      // (Right at its face, it looks whatever it was doing.)
      if (!watchUntil && (now > nextWatch || dist < r.width * 0.45) && dist < r.width * 0.9 && !busy()) watchUntil = now + 1500 + Math.random() * 1500;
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
    boost = fish ? (quiet ? 60 : 45) : quiet ? 120 : 200;
    if (!leaving) target = pick(true);
  };
  // Tap Fishu: it squeezes and says its name, and drifts off a little.
  // Two taps in quick succession: "Fish Fishu" instead.  (Counted here, not
  // with dblclick, which touch screens don't reliably send.)
  let sayTimer = 0;
  const squeeze = () => {
    const g = el.querySelector('.fishu-squeeze');
    g.classList.remove('squeezing'); void el.offsetWidth; g.classList.add('squeezing');
    const voice = { rate: 0.85, pitch: 1.15 };
    if (sayTimer) { clearTimeout(sayTimer); sayTimer = 0; sound.say('Fish Fishu', voice); return; }
    sound.unlockSpeech();
    sayTimer = setTimeout(() => { sayTimer = 0; sound.say('Fishu', voice); }, 300);
  };
  const release = () => {
    if (watchUntil && pupil) { pupil.style.transition = 'transform .6s ease-in-out'; pupil.style.transform = ''; }
    watchUntil = 0;
    rainbowUntil = 0; sillWindow()?.classList.remove('rainbow'); // (gone: the rainbow fades)
  };
  // In from a side edge, high up; only while the page it was for is still
  // showing (it may have re-rendered), and only one.
  const enter = () => {
    if (!host.isConnected || (cat && !cat.isConnected)) return;
    if (document.hidden) { setTimeout(enter, 5000); return; }
    const fromLeft = Math.random() < 0.5;
    pos[0] = fromLeft ? -30 : W() + 30; pos[1] = H() * (0.1 + Math.random() * 0.2);
    dress();
    head = fromLeft ? 0 : Math.PI; facing = fromLeft ? 1 : -1; target = pick(); boost = 0; restUntil = 0; last = 0;
    leaving = false; leaveAt = performance.now() + span(stay) * (fish ? 1.5 : 1); // (Fishu is slow: a longer visit)
    el.classList.remove('resting', 'startled');
    host.querySelectorAll('.page-butterfly').forEach(b => b.remove());
    host.append(el);
    watchPointer(true);
    requestAnimationFrame(frame);
  };
  el.addEventListener('click', e => { e.stopPropagation(); if (fish) squeeze(); startle(); });
  const first = setTimeout(enter, delay);
  host._flutterNow = () => { clearTimeout(first); if (!el.isConnected) enter(); }; // (for the playtest)
  return el;
}
