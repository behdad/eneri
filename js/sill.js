// The big cat on its windowsill ("Who's playing?" and the #/fun window
// pages): it dozes off, its dot can be dragged, it can be stroked, picked up
// and slid along the sill, its eye follows the pointer, and the window's
// things (snowflakes, stars, the moon, the shutters, the basil) can be
// tapped.  windowCat() wires all of it; the window itself is cat-svg.js.
import { $ } from './util.js';
import * as sound from './sound.js';
import { tr } from './i18n.js';
import { WORD_BY_FA } from './content.js';
import { roundHe } from './persian.js';
import * as store from './store.js';
import { say } from './speak.js';
import { BASIL } from './cat-svg.js';
import { ITEMS, onCat, offCat } from './wardrobe.js'; // (wardrobe.js imports this too: used in functions only, not as either loads)

// The cat's costumes still to come, and the one on (sill below: dress-up;
// kept while the app is open, through the front page being left and come back to).
let wardrobe = [], worn = -1;
// The shutters used (both shut) in this visit to the app: no more hints that they do something.
let found = false;

// When someone last touched the page (for the mouse: sill below).
let userAt = 0;
if (typeof addEventListener === 'function') { // (not in a test, outside a browser: stats.js → wardrobe.js → here)
  ['pointerdown', 'pointermove', 'keydown', 'scroll'].forEach(e => addEventListener(e, () => { userAt = performance.now(); }, { capture: true, passive: true }));
}

// Everything, for the cat in a .sill (sleepAfter: ms of quiet before it
// dozes; dress: what the shutters' dress-up does instead of a costume of
// the window's own: the wardrobe's, a surprise outfit of the player's).
export function windowCat(cat, { sleepAfter = 30000, dress = null, peek = null } = {}) {
  sleepyCat(cat, sleepAfter);
  sillToys(cat.closest('.sill'), { dress, peek });
  dotToy(cat);
  strokeable(cat);
  carryable(cat);
  headTap(cat);
}

// The head and ears, in the cat's 200×200 drawing: above the body's top.
function onHead(svg, x, y) {
  const r = svg.getBoundingClientRect(), k = 200 / r.width, sx = (x - r.left) * k, sy = (y - r.top) * k;
  return sy < 108 && sx > 46 && sx < 146;
}

// A tap on the head: it wiggles side to side, with a little "mrrp" (a tap
// on the body is still a swat, and two quick ones a spin; asleep, any tap wakes it).
function headTap(cat) {
  const svg = $('svg', cat), head = $('#mc-head', svg);
  if (!head?.animate) return;
  cat.addEventListener('click', e => {
    if (!onHead(svg, e.clientX, e.clientY) || svg.classList.contains('sleep') || svg.classList.contains('spin')) return;
    e.stopImmediatePropagation();
    if (head.getAnimations().some(a => a.constructor === Animation && a.playState === 'running')) return;
    head.animate([
      { transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(8deg)' },
      { transform: 'rotate(-6deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' },
    ], { duration: 650, easing: 'ease-in-out' });
    sound.meow({ pitch: 1.45 });
  }, true);
}

// What a cat dreams of (sleepyCat): words with pictures.
const DREAMS = ['ماهی', 'موش', 'شیر', 'پرنده', 'جوجه', 'کبوتر', 'توپ', 'ماه', 'ستاره', 'مرغ', 'اردک', 'زنبور', 'پروانه'];
function dreamWord() {
  const ws = DREAMS.map(fa => WORD_BY_FA[fa]).filter(w => w?.emoji);
  const p = store.current(), can = p?.unitsDone ? ws.filter(w => w.unit < p.unitsDone) : [];
  const from = can.length >= 2 ? can : ws;
  return from[Math.floor(Math.random() * from.length)];
}

// Left alone a while, the big cat dozes off ("z z z"); a tap wakes it up
// with a stretch and a sleepy meow.  cat._wake() says if it was asleep
// (cat._wake({ quiet: true }): no meow, when it wasn't a tap that woke it).
export function sleepyCat(cat, after = 30000) {
  const svg = $('svg', cat), events = ['pointerdown', 'keydown', 'scroll'];
  let t;
  cat._wake = ({ quiet = false } = {}) => {
    if (!svg.classList.contains('sleep')) return false;
    svg.classList.remove('sleep');
    $('.zzz', cat)?.remove();
    clearTimeout(dreamT);
    svg.classList.add('stretch');
    setTimeout(() => svg.classList.remove('stretch'), 1000);
    if (!quiet) sound.meow({ pitch: 0.8 });
    poke();
    return true;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stop = () => { clearTimeout(t); events.forEach(e => removeEventListener(e, poke, true)); };
  const doze = () => {
    if (!cat.isConnected) return stop();
    if (cat._asking?.()) { t = setTimeout(doze, 2000); return; } // (it has a riddle for you: awake a while)
    svg.classList.remove('swat', 'spin');
    svg.classList.add('idle', 'sleep');
    cat.insertAdjacentHTML('beforeend', '<span class="zzz"><span>z</span><span>z</span><span>z</span></span>');
    clearTimeout(dreamT);
    dreamT = setTimeout(dream, 3000);
  };
  // What it dreams of, in the window: now and then a word floats up from
  // its sleep (one the player can read, if they can read two of them),
  // with its picture; a tap says it (and doesn't wake the cat).
  let dreamT;
  const dream = () => {
    const sill = cat.closest('.sill');
    if (!sill?.isConnected || !svg.classList.contains('sleep') || document.hidden) return;
    // One at a time: the last one still there (a window that wasn't being
    // drawn, though not hidden: its animations wait for the first frame,
    // and then they'd all float up at once, on top of each other).
    if ($('.dream', sill)) { dreamT = setTimeout(dream, 4000); return; }
    const w = dreamWord(), d = document.createElement('button');
    d.type = 'button';
    d.className = 'dream';
    d.innerHTML = `<span class="fa" lang="fa" dir="rtl">${roundHe(w.fa)}</span> <span class="emoji">${w.emoji}</span>`;
    d.onclick = e => { e.stopPropagation(); say(w.fa); };
    sill.append(d);
    // (Where its z's go, up and to the left from the head's upper left, and
    // on that way: beyond them, inside the window's sky.)
    const sr = sill.getBoundingClientRect(), zr = $('.zzz', cat)?.getBoundingClientRect() ?? svg.getBoundingClientRect(), w2 = d.offsetWidth / 2;
    d.style.left = `${Math.round(Math.max(zr.left - sr.left - w2 * 1.1, w2 + 18))}px`;
    d.style.top = `${Math.round(Math.max(zr.top - sr.top - 16 - d.offsetHeight, sr.height * .09 + 14))}px`;
    d.animate([
      { transform: 'translate(-30%, 20px) scale(.5)', opacity: 0 },
      { transform: 'translate(-45%, 6px) scale(1)', opacity: 1, offset: .2 },
      { transform: 'translate(-58%, -6px) scale(1)', opacity: 1, offset: .75 },
      { transform: 'translate(-66%, -14px) scale(.9)', opacity: 0 },
    ], { duration: 6500, easing: 'ease-in-out' }).finished.then(() => d.remove(), () => d.remove());
    dreamT = setTimeout(dream, 8000 + Math.random() * 4000);
  };
  cat._doze = () => { clearTimeout(t); doze(); }; // (for tests)
  // Awake, however it woke (a tap, the mouse, being picked up, a want):
  // no more dreams, and the one floating up fades away at once.
  new MutationObserver(() => {
    if (svg.classList.contains('sleep')) return;
    clearTimeout(dreamT);
    cat.closest('.sill')?.querySelectorAll('.dream').forEach(d => {
      d.getAnimations().forEach(a => a.pause());
      d.style.pointerEvents = 'none';
      d.animate([{ opacity: getComputedStyle(d).opacity }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished.then(() => d.remove(), () => d.remove());
    });
  }).observe(svg, { attributes: true, attributeFilter: ['class'] });
  function poke() {
    if (!cat.isConnected) return stop();
    clearTimeout(t);
    if (!svg.classList.contains('sleep')) t = setTimeout(doze, after);
  }
  events.forEach(e => addEventListener(e, poke, { capture: true, passive: true }));
  poke();
}

// The cat's red dot can be dragged around (grab it, or near it); the cat's
// eye follows it, and taken far, the cat wants it back: it meows and meows
// and reaches for it.  Let go, it springs back and the cat bats it.  While
// the dot is held, dragging isn't stroking (cat._dragging).
export function dotToy(cat) {
  const svg = $('svg', cat), dot = $('#mc-dot', svg), pupil = $('#mc-pupil', svg), end = $('#mc-end', svg);
  if (!dot || !dot.animate) return;
  const REST = [170, 70], EYE = [118, 69.5];
  let held = null, at = [0, 0], moved = false, want = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wanting = on => {
    if (on === !!want) return;
    if (!on) { clearInterval(want); want = null; svg.classList.remove('wanting'); return; }
    if (!still.matches) svg.classList.add('wanting');
    // (From where the yarn is: it's calling after it.)
    const mew = () => { const r = dot.getBoundingClientRect(); sound.meow({ pitch: 1.25 + Math.random() * 0.45, at: r.left + r.width / 2 }); };
    mew();
    want = setInterval(mew, 1000);
  };
  // Dragged off to its left, the cat turns round to face its yarn, the
  // raised paw reaching after it; back the other side (or home), it turns
  // back.  (A little way either side of its middle: no flicker.)
  const turn = on => {
    if (on === svg.classList.contains('flip')) return;
    svg.classList.toggle('flip', on);
    place(last);
  };
  const toSvg = e => { const r = svg.getBoundingClientRect(), k = 200 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  let last = REST;
  const place = ([x, y]) => {
    last = [x, y];
    at = [x - REST[0], y - REST[1]];
    dot.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
    // (Turned round, the eye's mirrored, about x = 100, and so is its look.)
    const f = svg.classList.contains('flip'), v = [f ? 200 - EYE[0] - x : x - EYE[0], y - EYE[1]], n = Math.hypot(...v) || 1;
    pupil.style.transform = `translate(${(v[0] / n * 3).toFixed(2)}px, ${(v[1] / n * 3).toFixed(2)}px)`;
  };
  // The yarn's loose end is a string: a few points kept a step apart,
  // under gravity, tied to the ball and (unless the ball is held) to the
  // cat's paw, so it sags and pulls as the ball hops and is batted, and,
  // held, hangs from the ball and trails as it moves.  Worked out in the
  // drawing's units (whatever the ball and paw's animations do), drawn in
  // the ball's own.
  const END_D = end?.getAttribute('d'), N = 9, TOP = [161.5, 77.5], TIP = [142, 92];
  const paw = $('#mc-paw', svg);
  let rope = null, seg = 0;
  const toWorld = (el, [x, y]) => { const m = svg.getScreenCTM().inverse().multiply(el.getScreenCTM()); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
  const ropeDraw = () => {
    const m = svg.getScreenCTM().inverse().multiply(dot.getScreenCTM()).inverse(), f = n => n.toFixed(1);
    const q = rope.map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
    let d = `M${f(q[0][0])} ${f(q[0][1])}`;
    for (let i = 1; i < N - 1; i++) d += ` Q${f(q[i][0])} ${f(q[i][1])} ${f((q[i][0] + q[i + 1][0]) / 2)} ${f((q[i][1] + q[i + 1][1]) / 2)}`;
    end.setAttribute('d', `${d} L${f(q[N - 1][0])} ${f(q[N - 1][1])}`);
  };
  const ropeStep = () => {
    if (!cat.isConnected) return;
    requestAnimationFrame(ropeStep);
    if (!svg.getScreenCTM()) return; // (not laid out)
    const top = toWorld(dot, TOP), tip = held == null && paw ? toWorld(paw, TIP) : null;
    if (!rope) {
      seg = end.getTotalLength() / (N - 1);
      rope = [...Array(N)].map((_, i) => { const p = toWorld(dot, (({ x, y }) => [x, y])(end.getPointAtLength(i * seg))); return [...p, ...p]; });
    }
    for (let i = 1; i < N; i++) {
      const p = rope[i], vx = (p[0] - p[2]) * 0.95, vy = (p[1] - p[3]) * 0.95;
      p[2] = p[0]; p[3] = p[1]; p[0] += vx; p[1] += vy + 0.35;
    }
    const pin = () => { rope[0][0] = top[0]; rope[0][1] = top[1]; if (tip) { rope[N - 1][0] = tip[0]; rope[N - 1][1] = tip[1]; } };
    for (let k = 0; k < 12; k++) {
      pin();
      for (let i = 0; i < N - 1; i++) {
        const a = rope[i], b = rope[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, c = (d - seg) / d / 2;
        a[0] += dx * c; a[1] += dy * c; b[0] -= dx * c; b[1] -= dy * c;
      }
    }
    pin();
    ropeDraw();
  };
  if (end && !still.matches) requestAnimationFrame(ropeStep);
  // (Moving less: it keeps its drawn shape, and hangs straight when held.)
  const hangStill = on => { if (end && still.matches) end.setAttribute('d', on ? `M${TOP[0]} ${TOP[1]} l0 ${end.getTotalLength().toFixed(1)}` : END_D); };
  cat.addEventListener('pointerdown', e => {
    cat._dropped = false; // a new press: whatever came before is over
    const [x, y] = toSvg(e);
    if (Math.hypot(x - REST[0], y - REST[1]) > 30) return;
    held = e.pointerId; moved = false; cat._dragging = true;
    try { cat.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
    svg.classList.remove('sleep', 'swat', 'spin');
    $('.zzz', cat)?.remove();
    svg.classList.add('idle', 'dragging');
    hangStill(true);
    e.preventDefault();
  });
  cat.addEventListener('pointermove', e => {
    if (held !== e.pointerId) return;
    moved = true;
    const p = toSvg(e);
    place(p);
    if (p[0] < 86) turn(true); else if (p[0] > 114) turn(false);
    const far = Math.hypot(p[0] - REST[0], p[1] - REST[1]);
    if (far > 45) wanting(true); else if (far < 30) wanting(false);
  });
  const drop = e => {
    if (held !== e.pointerId) return;
    held = null;
    wanting(false);
    setTimeout(() => { cat._dragging = false; }, 0);
    if (!moved) { svg.classList.remove('dragging'); dot.style.transform = pupil.style.transform = ''; hangStill(false); return; }
    hangStill(false);
    turn(false);
    cat._dropped = true; // the click that follows isn't a tap
    // (Back it flies, spinning: a turn per 60 or so units, the way it goes.)
    const from = `translate(${at[0]}px, ${at[1]}px) rotate(0deg)`, turns = Math.max(1, Math.round(Math.hypot(...at) / 60));
    const to = `translate(0, 0) rotate(${(at[0] > 0 ? -360 : 360) * turns}deg)`;
    dot.animate([{ transform: from }, { transform: to }], { duration: 520, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }).finished.then(() => {
      svg.classList.remove('dragging');
      dot.style.transform = pupil.style.transform = '';
      svg.classList.add('swat');
      setTimeout(() => svg.classList.remove('swat'), 900);
      sound.meow({ pitch: 1.1, at: cat });
    });
  };
  cat.addEventListener('pointerup', drop);
  cat.addEventListener('pointercancel', drop);
  cat.addEventListener('click', e => { if (cat._dropped) { cat._dropped = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

// Pick the cat up: drag it by the body, or press and hold anywhere for a
// moment; it lifts with a chirp and slides
// along the sill with the finger (sideways only, within the window's
// opening), and let go, it lands with a squash and stays there (sillLeft)
// until the page reloads.  A drag across the head is a stroke (strokeable),
// never a pick-up.
let sillLeft = null;
const SILL_MIN = 11, SILL_MAX = 40, SILL_HOME = 27; // the button's left, in % of the sill
const HOLD = 350, STILL = 8; // ms to hold, px the finger may wander meanwhile
export function carryable(cat) {
  if (!cat.animate) return;
  const sill = cat.closest('.sill'), svg = $('svg', cat);
  if (!sill) return;
  if (sillLeft != null) cat.style.left = `${sillLeft}%`;
  cat.addEventListener('contextmenu', e => e.preventDefault()); // a long press isn't a menu
  cat.addEventListener('pointerdown', e => {
    cat._carried = false; // a new press: whatever came before is over
    if (e.button > 0 || cat._dragging) return; // (the dot has it)
    const x0 = e.clientX, y0 = e.clientY, left0 = sillLeft ?? SILL_HOME, sw = sill.getBoundingClientRect().width || 1;
    const byHead = onHead(svg, x0, y0);
    let carrying = false, tilt = 0, lastX = x0, lastT = performance.now();
    const lift = () => {
      carrying = true; cat._dragging = true;
      cat._wake?.();
      svg?.classList.remove('purr', 'sleep');
      $('.zzz', cat)?.remove();
      cat.classList.add('carried');
      cat.style.transition = 'transform .15s ease-out';
      cat.style.transform = 'translateY(-8px) scale(1.04)';
      setTimeout(() => { if (carrying) cat.style.transition = 'none'; }, 160);
      sound.meow({ pitch: 1.6 });
      try { navigator.vibrate?.(15); } catch { /* ignore */ }
    };
    const timer = setTimeout(lift, HOLD);
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!carrying) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) <= STILL) return;
        clearTimeout(timer);
        if (byHead) return; // a stroke
        lift();
      }
      const now = performance.now(), v = (ev.clientX - lastX) / Math.max(1, now - lastT);
      lastX = ev.clientX; lastT = now;
      tilt = Math.max(-12, Math.min(12, tilt * .8 + v * 4));
      const at = Math.max(SILL_MIN, Math.min(SILL_MAX, left0 + (ev.clientX - x0) / sw * 100));
      cat.style.left = `${at}%`;
      cat._at = at;
      cat.style.transform = `translateY(-8px) scale(1.04) rotate(${tilt.toFixed(1)}deg)`;
    };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      clearTimeout(timer);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (!carrying) return;
      cat._carried = true; // the click that follows isn't a tap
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
export function strokeable(cat) {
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

// The window's toys (on "Who's playing?" and #/fun): tap a snowflake and the
// cat swats at it (sometimes it catches one, which melts); a star chimes
// its note; the moon: the cat looks up at it; a shutter swings shut (both
// shut, the cat pushes them open again); the basil wiggles (sometimes it
// drops a leaf), and the cat knocks it off the sill.  A tap on the cat itself, or
// near its dot, is still the cat's.
// The Yalda and Nowruz things on the sill (cat-svg.js FEASTS): what each
// is, for the bubble a tap shows (its meaning from the word list when it's
// there).
const THINGS = () => ({
  'انار': ['anaar'], 'هندوانه': ['hendevaane'], 'سیب': ['sib'], 'سیر': ['sir'],
  'سبزه': ['sabze', tr('sprouted wheat')],
  'سمنو': ['samanu', tr('sweet wheat pudding')],
  'سنجد': ['senjed', tr('dried oleaster berries')],
  'سماق': ['somaagh', tr('sumac')],
  'سرکه': ['serke', tr('vinegar')],
  'ماهی قرمز': ['maahi ghermez', tr('goldfish')],
  'جغد': ['joghd'], // (outside: the owl by night, the parrot by day; their meanings from the word list)
  'طوطی': ['tooti'],
});
function thingTip(el) {
  const fa = el.dataset.fa, [pg, en = WORD_BY_FA[fa]?.en ?? ''] = THINGS()[fa] ?? [];
  wordTip(el, fa, pg, en);
}
// A word said, and shown in a bubble over el: the Persian, its meaning,
// its Pinglish (big: the Persian big, on a line of its own; for `life` ms).
// quiet: shown, not said (when nobody tapped anything: the front page
// never speaks up by itself).
export function wordTip(el, fa, pg, en, { big = false, life = 2600, quiet = false } = {}) {
  document.querySelector('.word-tip')?.remove();
  if (!quiet) say(fa); // (the ones in the word list)
  const tip = document.createElement('div');
  tip.className = 'word-tip' + (big ? ' big' : '');
  tip.innerHTML = `<span class="fa" lang="fa" dir="rtl">${roundHe(fa)}</span> <b>${en}</b> <i>${pg ?? ''}</i>`;
  document.body.append(tip);
  const r = el.getBoundingClientRect();
  const left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2));
  tip.style.left = `${left + scrollX}px`;
  // Above it, or below where there's no room above (a window kept in view
  // at the top of the screen, as on /fun or in the wardrobe).
  const below = r.top - tip.offsetHeight - 8 < 4 && r.bottom + tip.offsetHeight + 8 < innerHeight;
  tip.classList.toggle('below', below);
  tip.style.top = `${(below ? r.bottom + 8 : r.top - tip.offsetHeight - 8) + scrollY}px`;
  tip.style.setProperty('--arrow', `${r.left + r.width / 2 - left}px`);
  setTimeout(() => tip.remove(), life);
}

export function sillToys(sill, { dress = null, peek: peekItem = null } = {}) {
  if (!sill || sill._toys || !sill.animate) return;
  sill._toys = true;
  const win = $('.sill-window', sill), cat = $('.mascot-btn', sill), csvg = $('svg', cat);
  const head = $('#mc-head', csvg), pupil = $('#mc-pupil', csvg);
  const toCat = (x, y) => { const r = csvg.getBoundingClientRect(), k = 200 / r.width; return [(x - r.left) * k, (y - r.top) * k]; };
  const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const wake = (o) => { cat._wake?.(o); csvg.classList.add('idle'); csvg.classList.remove('sleep'); $('.zzz', cat)?.remove(); };
  const look = ([x, y], ms = 1200) => {
    const [cx, cy] = toCat(x, y), v = [cx - 118, cy - 69.5], n = Math.hypot(...v) || 1;
    const t = `translate(${(v[0] / n * 3).toFixed(2)}px, ${(v[1] / n * 3).toFixed(2)}px)`;
    pupil?.animate([{ transform: 'none' }, { transform: t, offset: .15 }, { transform: t, offset: .85 }, { transform: 'none' }], { duration: ms });
  };
  // The eye on something moving (a bird flying, or carried): gliding after
  // it, not a fresh glance from the middle each time; back to the dot when
  // stopped (the function it returns).
  const watch = el => {
    if (!pupil?.animate) return () => {};
    let cur = [0, 0], on = true;
    const at = () => `translate(${cur[0].toFixed(2)}px, ${cur[1].toFixed(2)}px)`;
    const a = pupil.animate([{ transform: 'none' }, { transform: 'none' }], { duration: 1e9 });
    const step = () => {
      if (!on) return;
      if (el.isConnected && el.style.display !== 'none') {
        const [x, y] = center(el), [cx, cy] = toCat(x, y), v = [cx - 118, cy - 69.5], n = Math.hypot(...v) || 1;
        cur = cur.map((c, i) => c + (v[i] / n * 3 - c) * .15);
        a.effect.setKeyframes([{ transform: at() }, { transform: at() }]);
      }
      requestAnimationFrame(step);
    };
    step();
    return () => {
      if (!on) return;
      on = false;
      const t = at();
      a.cancel();
      pupil.animate([{ transform: t }, { transform: t, offset: .4 }, { transform: 'none' }], { duration: 900 });
    };
  };
  const paw = () => { csvg.classList.remove('paw'); void csvg.getBBox?.(); csvg.classList.add('paw'); setTimeout(() => csvg.classList.remove('paw'), 700); };

  // The shutters: their scale about the hinge, 1 open, -3.46 shut.
  const SHUT = -3.46, shutters = [...sill.querySelectorAll('.sill-shutter')];
  shutters.forEach(g => { g._s = 1; });
  let pushTimer;
  // Open, a shutter is drawn in perspective (its outer edge taller, the
  // slats sloping); shut, flat against the window: a plain rectangle, the
  // outer edge and slats eased to the hinge side's heights.
  const L = [25, 42, 59, 76, 93, 110, 127, 143, 160], R = [31, 46, 62, 77, 92, 107, 123, 138, 153];
  const shape = (g, k) => {
    const t = (k - SHUT) / (1 - SHUT), y = (a, b) => (b + (a - b) * t).toFixed(1);
    const [panel, slats, lights] = g.querySelectorAll(':scope > path');
    panel?.setAttribute('d', `M34 ${y(6, 12)} L71 ${y(16, 12)} V${y(168, 173)} L34 ${y(180, 173)} Z`); // shut: down to the sill
    const d = L.map((l, i) => `M39 ${y(l, R[i])} L66 ${R[i]}`).join(' ');
    slats?.setAttribute('d', d);
    lights?.setAttribute('d', d); // (the light on each slat's top, just above it)
  };
  const swing = (g, to, dur = 650) => {
    const from = g._s, t0 = performance.now();
    g._s = to; g._sway = null; // (a sway, stopped)
    const step = now => {
      const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const k = from + (to - from) * e;
      g.setAttribute('transform', `translate(71 0) scale(${k.toFixed(3)} 1) translate(-71 0)`);
      shape(g, k);
      if (t === 1) sill.classList.toggle('shut', shutters.every(x => x._s === SHUT)); // hide the cat's bottom, peeking under them
      g.classList.toggle('flipped', k < 0); // its back shows: the rainbow or the butterfly
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    sound.creak();
  };
  const toggleShutter = g => {
    clearTimeout(pushTimer);
    sill.classList.remove('shut');
    swing(g, g._s === 1 ? SHUT : 1);
    if (shutters.every(s => s._s === SHUT)) burst();
    else egg(0);
  };
  // A sway: an open shutter moves on its hinge a little (by amt) and back,
  // with a quiet creak, as in a breeze.  (The hints sway one by
  // themselves: the creak, the one sound the front page makes untouched.)
  const sway = (g, amt = 0.12) => {
    if (g._s !== 1 || g._sway || still()) return;
    const id = g._sway = {}, t0 = performance.now(), dur = 1500;
    sound.creak({ vol: 0.018 });
    const step = now => {
      if (g._sway !== id || !sill.isConnected) return;
      const t = Math.min(1, (now - t0) / dur), k = 1 - amt * Math.sin(t * Math.PI * 2.5) * (1 - t) * 1.3;
      g.setAttribute('transform', `translate(71 0) scale(${k.toFixed(3)} 1) translate(-71 0)`);
      shape(g, k);
      if (t < 1) requestAnimationFrame(step); else g._sway = null;
    };
    requestAnimationFrame(step);
  };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // One shut, the other open: the open one wobbles, eager to shut too (a
  // few times, while nothing else happens).
  let eggT;
  const egg = n => {
    clearTimeout(eggT);
    if (found || n > 2) return;
    eggT = setTimeout(() => {
      const open = shutters.filter(s => s._s === 1);
      if (!sill.isConnected || open.length !== 1 || performance.now() - userAt < 1200) return egg(n);
      sway(open[0], 0.16); look(center(open[0]), 1400);
      egg(n + 1);
    }, n ? 3800 : 1700);
  };
  // Till the shutters have been used (found, in this visit to the app),
  // when nothing's happened for a while: a hint that they do something, in
  // turn: a breeze sways one; the cat looks at one and paws at it (it
  // sways); the next costume peeks out from behind the left one.
  let hintN = 0;
  const HINTS = [1, 2, 0]; // (paw, peek, breeze: showHint's kinds)
  const hint = () => {
    if (!sill.isConnected) return;
    const quiet = performance.now() - userAt > 7000, asleep = csvg.classList.contains('sleep');
    if (!found && quiet && !document.hidden && !still() && shutters.every(s => s._s === 1 && !s._sway) && !cat._dragging && !cat.classList.contains('riddling') && !sill._wanting) {
      // The cat pawing first (it's awake, early on: soon, at night, it
      // dozes), then the peek, then the breeze; asleep, not the paw.
      let kind = HINTS[hintN++ % 3];
      if (asleep && kind === 1) kind = HINTS[hintN++ % 3];
      showHint(kind);
    }
    setTimeout(hint, 9000 + Math.random() * 6000);
  };
  const showHint = sill._hint = kind => { // (sill._hint: for tests)
    const [l, r] = ['l', 'r'].map(side => shutters.find(s => s.dataset.side === side));
    if (kind === 0) sway(Math.random() < 0.5 ? l : r);
    else if (kind === 1) { look(center(r), 1600); setTimeout(() => { paw(); setTimeout(() => sway(r, 0.09), 250); }, 350); }
    else peek(l);
  };
  setTimeout(hint, 8000);
  // The next costume, small, out from behind the shutter's inner edge a
  // moment, and back (drawn just under the shutter: hidden by it).
  const peek = sh => {
    const item = nextPeek();
    if (!item) return;
    const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g'), inner = document.createElementNS(NS, 'g');
    g.setAttribute('pointer-events', 'none');
    inner.innerHTML = item.svg;
    g.append(inner);
    sh.before(g);
    const b = inner.getBBox(), k = Math.min(0.9, 33 / b.width); // (as big as hides behind it)
    // Centred behind the shutter (x 34–71), half way down; out, it's half past the hinge.
    g.setAttribute('transform', `translate(${52 - (b.x + b.width / 2) * k} ${84 - (b.y + b.height / 2) * k}) scale(${k})`);
    const out = (71 - 52) / k + b.width * 0.15; // (past the hinge: two thirds of it out)
    inner.style.transformBox = 'fill-box'; inner.style.transformOrigin = 'center';
    inner.animate([
      { transform: 'none' },
      { transform: `translateX(${out}px) rotate(8deg)`, offset: .25 },
      { transform: `translateX(${out}px) rotate(-6deg)`, offset: .55 },
      { transform: `translateX(${out}px)`, offset: .75 },
      { transform: 'none' },
    ], { duration: 2600, easing: 'ease-in-out' }).finished.then(() => g.remove(), () => g.remove());
    setTimeout(() => look(center(sh), 1200), 500);
  };
  // Both shut, over the cat: they rattle (a muffled meow and a thump from
  // behind: it's dressing up), then burst open, the cat mid-swat in
  // something new (dressUp).
  const burst = () => {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      $('.sill-front', sill)?.animate([{ transform: 'none' }, { transform: 'translateX(2px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(1px)' }, { transform: 'none' }], { duration: 300, iterations: 2 });
      sound.meow({ pitch: 0.8 });
      setTimeout(() => sound.bonk(), 450);
      pushTimer = setTimeout(() => {
        sill.classList.remove('shut');
        dressUp(); wake(); paw();
        sound.meow({ pitch: 1.25, delay: 0.1 });
        shutters.forEach(s => swing(s, 1, 380));
      }, 900);
    }, 900);
  };

  // Dress-up: what the cat has on after the shutters burst open, drawn on
  // its head (#mc-head's tilted group), so it moves with it: one thing
  // from the wardrobe (wardrobe.js), a new one each time; or, the player's
  // own cat (dress), what that gives.  Then what it has on, word by word,
  // said and shown over its head: Persian heard while looking at the thing
  // it names (the mortarboard, no word, just worn).
  const dressUp = () => {
    found = true; clearTimeout(eggT);
    offCat(csvg);
    const on = dress ? dress() ?? [] : [nextCostume()];
    if (!dress && sill._ask?.(on[0])) return; // (wants.js: which word is it wearing?  Its word comes after.)
    on.filter(i => i.fa).forEach((i, k) => setTimeout(() => {
      if (sill.isConnected && !sill.classList.contains('shut')) wordTip(head, i.fa, i.pg, i.en, { big: true, life: 5000 });
    }, 450 + k * 2800));
  };
  const deal = () => {
    // All of them in a shuffled order, then shuffled again (not the same
    // one twice running, across the shuffles).
    if (!wardrobe.length) {
      wardrobe = [...ITEMS.keys()];
      for (let i = wardrobe.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [wardrobe[i], wardrobe[j]] = [wardrobe[j], wardrobe[i]]; }
      if (wardrobe[0] === worn) wardrobe.push(wardrobe.shift());
    }
  };
  // What peeks out (hint): the next one; for the player's own cat (peek),
  // one of theirs.
  const nextPeek = () => peekItem ? peekItem() : (deal(), ITEMS[wardrobe[0]]);
  // (Now and then one whose word the player last playing can read, if
  // any: then it may ask which word it is, wants.js.)
  const nextCostume = () => {
    deal();
    const p = store.current(), k = p?.unitsDone && Math.random() < 0.35 ? wardrobe.findIndex(i => (WORD_BY_FA[ITEMS[i].fa]?.unit ?? Infinity) < p.unitsDone && i !== worn) : -1;
    if (k > 0) wardrobe.unshift(...wardrobe.splice(k, 1));
    worn = wardrobe.shift();
    onCat(csvg, ITEMS[worn]);
    return ITEMS[worn];
  };

  // (#/fun/dress-up: both shut, and out it comes.)
  sill._dress = () => {
    if (shutters.some(s => s._s === SHUT)) return;
    shutters.forEach(s => swing(s, SHUT, 500));
    setTimeout(() => { sill.classList.add('shut'); burst(); }, 520);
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
  // A tap on a snowy peak: half its snow melts up the mountain, two drops
  // run down its side (behind the hills), and a few seconds later it has
  // snowed again.
  const melt = cap => {
    wake(); look(center(cap), 1600);
    if (cap._melted) return;
    cap._melted = true;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    cap.animate([{ transform: 'none' }, { transform: 'scale(.5)', opacity: .85 }], { duration: still ? 1 : 2200, easing: 'ease-in', fill: 'forwards' });
    const b = cap.getBBox();
    for (const [i, f] of [[0, .35], [1, .7]]) {
      const d = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      d.setAttribute('d', `M${b.x + b.width * f} ${b.y + b.height - 1.6}q1.5 2.2 0 3.2q-1.5-1 0-3.2Z`);
      d.setAttribute('fill', getComputedStyle(cap).fill);
      cap.after(d);
      const a = d.animate([{ transform: 'none', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translateY(26px)', opacity: 0 }], { duration: still ? 1 : 1600, delay: 500 + i * 650, easing: 'ease-in', fill: 'both' });
      a.onfinish = () => d.remove();
      sound.drip({ delay: 0.5 + i * 0.65 });
    }
    setTimeout(() => {
      if (!cap.isConnected) return;
      cap.getAnimations().forEach(x => x.cancel());
      cap.animate([{ transform: 'scale(.5)', opacity: .85 }, { transform: 'none', opacity: 1 }], { duration: still ? 1 : 3000, easing: 'ease-out' }).onfinish = () => { cap._melted = false; };
    }, 5000);
  };
  // A tap on the basil: it wiggles (maybe a leaf falls), the cat gives it a long look, turns
  // around, shuffles over and pushes the pot off the sill; a crash from
  // below; a new pot pops up, and the cat pretends nothing happened.
  let knocking = false;
  // Shaken, the basil sometimes drops a leaf, which flutters down to the sill.
  const dropLeaf = b => {
    const src = [...b.querySelectorAll('.sill-leaves ellipse')][Math.floor(Math.random() * 4)];
    if (!src) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('stroke', '#57765c'); g.setAttribute('stroke-width', '2.2'); g.setAttribute('fill', 'url(#sill-leaf)');
    g.append(src.cloneNode());
    // Placed like the basil, but outside the pot: it stays when the pot goes.
    const at = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    at.setAttribute('transform', b.getAttribute('transform') || '');
    at.append(g);
    b.closest('.sill-pot').after(at);
    const dx = -8 - Math.random() * 10;
    g.animate([
      { transform: 'translate(0, 0) rotate(0)' },
      { transform: `translate(${dx * .5}px, 18px) rotate(40deg)`, offset: .45 },
      { transform: `translate(${dx}px, 40px) rotate(-10deg)`, offset: .75 },
      { transform: `translate(${dx}px, 40px) rotate(-10deg)`, opacity: 1, offset: .9 },
      { transform: `translate(${dx}px, 40px) rotate(-10deg)`, opacity: 0 },
    ], { duration: 2600, easing: 'ease-in-out' }).finished.then(() => at.remove());
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const tween = (el, dur, f, ease = t => t) => new Promise(done => {
    const t0 = performance.now();
    const step = now => { const t = Math.min(1, (now - t0) / dur); el.setAttribute('transform', f(ease(t))); t < 1 ? requestAnimationFrame(step) : done(); };
    requestAnimationFrame(step);
  });
  const knock = async () => {
    const pot = $('.sill-pot', win);
    if (!pot || knocking || cat._dragging) return;
    knocking = true;
    wake();
    $('.sill-leaves', pot)?.animate([{ transform: 'none' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
    if (Math.random() < 0.6) dropLeaf($('.sill-basil', pot));
    // The look.
    pupil?.animate([{ transform: 'none' }, { transform: 'translate(-2px, 1px)', offset: .15 }, { transform: 'translate(-2px, 1px)', offset: .85 }, { transform: 'none' }], { duration: 1300 });
    head?.animate([{ transform: 'none' }, { transform: 'rotate(5deg)', offset: .2 }, { transform: 'rotate(5deg)', offset: .8 }, { transform: 'none' }], { duration: 1300 });
    setTimeout(() => sound.sniff(), 500);
    await wait(1300);
    // Turn around (the paw's on the pot's side now) and shuffle over.
    csvg.style.transition = 'transform .2s';
    csvg.style.transform = 'scaleX(-1)';
    const from = parseFloat(cat.style.left) || SILL_HOME;
    cat.style.transition = 'left .8s ease-in-out';
    cat.style.left = `${SILL_MIN}%`;
    sillLeft = SILL_MIN;
    if (from - SILL_MIN > 1) cat.animate([{ transform: 'none' }, { transform: 'translateY(-4px)' }, { transform: 'none' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 800 });
    await wait(from - SILL_MIN > 1 ? 850 : 250);
    cat.style.transition = '';
    // The push: it tips over its far corner, and falls out of the window.
    paw();
    await wait(300);
    const [px, py] = [97, 169.2];
    await tween(pot, 380, t => `translate(${px} ${py}) rotate(${(-38 * t).toFixed(2)}) translate(${-px} ${-py})`, t => t * t);
    await tween(pot, 450, t => `translate(${(-14 * t).toFixed(2)} ${(70 * t * t).toFixed(2)}) translate(${px} ${py}) rotate(${(-38 - 80 * t).toFixed(2)}) translate(${-px} ${-py})`);
    pot.style.visibility = 'hidden';
    sound.crash();
    // Sizdah Bedar: that was the sabzeh, thrown out; the basil's back.
    if (pot.classList.contains('sizdah')) { pot.classList.remove('sizdah'); pot.innerHTML = BASIL; }
    // Nothing happened.
    await wait(500);
    csvg.style.transform = '';
    await wait(2600);
    pot.setAttribute('transform', 'translate(105 169) scale(0) translate(-105 -169)');
    pot.style.visibility = '';
    sound.tick();
    await tween(pot, 380, t => { const k = t < .7 ? t / .7 * 1.15 : 1.15 - (t - .7) / .3 * .15; return `translate(105 169) scale(${k.toFixed(3)}) translate(-105 -169)`; });
    pot.removeAttribute('transform');
    csvg.style.transition = '';
    knocking = false;
  };
  sill._knock = knock;

  // A mouse!  A few seconds into a nap, now and then, one scurries out from
  // behind a shutter along the sill.  The cat wakes with a start and drops
  // its yarn (it falls and bounces on the sill), and watches it; the mouse
  // stops in front of it, sniffs and squeaks; the cat swats, the mouse
  // dashes back where it came from, and after a stare the cat scoops its
  // yarn back up.  Silently: it comes by itself, and the front page makes
  // no sound till it's touched (loud: asked for, #/fun's Again button).
  // In front of the cat, behind the shutters (DOM order and
  // .sill-front's z-index).  sill._mouse() runs one now (#/fun/mouse).
  const MOUSE = `<svg viewBox="0 0 40 24">
    <path d="M7 17 C1 17 -1 10 4 9" fill="none" stroke="#c29aa3" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="12" cy="22.2" rx="2.6" ry="1.4" fill="#7d7d8a"/><ellipse cx="25" cy="22.2" rx="2.6" ry="1.4" fill="#7d7d8a"/>
    <ellipse cx="18" cy="15.5" rx="12" ry="7" fill="#a3a3b0"/>
    <ellipse cx="30" cy="14.5" rx="7" ry="5.4" fill="#a3a3b0"/>
    <circle cx="27" cy="8.6" r="4" fill="#a3a3b0"/><circle cx="27.2" cy="8.8" r="2.4" fill="#f0b4c0"/>
    <circle cx="32.2" cy="12.8" r="1.1" fill="#1d1a1b"/><circle cx="36.6" cy="15" r="1.6" fill="#e58fa0"/>
    <path d="M35 16.5 L40 15.5 M35 17.3 L39.5 18.6" stroke="#7d7d8a" stroke-width=".5"/>
  </svg>`;
  const dot = $('#mc-dot', csvg);
  let mousing = false;
  const mouse = async ({ loud = false } = {}) => {
    const sfx = f => { if (loud) f(); };
    if (mousing || knocking || cat._dragging || !dot?.animate || sill.classList.contains('shut') || shutters.some(s => s._s !== 1)
      || document.querySelector('.riddle') || ['purr', 'spin', 'dragging'].some(c => csvg.classList.contains(c))) return false;
    mousing = true;
    const m = document.createElement('div');
    m.className = 'sill-mouse run';
    m.innerHTML = MOUSE;
    const L = parseFloat(cat.style.left) || SILL_HOME, fromLeft = L >= 20; // the side with room
    const edge = fromLeft ? 5 : 95, stop = fromLeft ? L + 9 : L + 47;
    const face = dir => { m.style.transform = `translateX(-50%) scaleX(${dir})`; };
    face(fromLeft ? 1 : -1);
    m.style.left = `${edge}%`;
    cat.after(m);
    const run = (to, dur, ease) => m.animate([{ left: m.style.left }, { left: `${to}%` }], { duration: dur, easing: ease, fill: 'forwards' }).finished.then(() => { m.style.left = `${to}%`; });
    // The eye on the mouse, every frame.
    let watching = true;
    const eye = () => {
      if (!watching) return;
      const r = m.getBoundingClientRect(), [cx, cy] = toCat(r.left + r.width / 2, r.top + r.height / 2);
      const v = [cx - 118, cy - 69.5], n = Math.hypot(...v) || 1;
      pupil.style.transition = 'none';
      pupil.style.transform = `translate(${(v[0] / n * 3).toFixed(2)}px, ${(v[1] / n * 3).toFixed(2)}px)`;
      requestAnimationFrame(eye);
    };
    const coming = run(stop, 1100, 'cubic-bezier(.2, .6, .4, 1)');
    await wait(450);
    // Awake with a start.  The yarn stays on the sill, where it fell when
    // the cat dozed off (cat-svg.js, mc-drop); awake, it drops now.
    const down = 'translate(8px, 95px) rotate(78deg)', wasDown = csvg.classList.contains('sleep');
    cat._wake?.({ quiet: !loud }); wake({ quiet: !loud });
    csvg.classList.add('dragging');
    requestAnimationFrame(eye);
    if (wasDown) dot.animate([{ transform: down }, { transform: down }], { duration: 1, fill: 'forwards' });
    else {
      dot.animate([{ transform: 'none' }, { transform: 'translate(5px, 95px) rotate(45deg)', offset: .55, easing: 'ease-out' }, { transform: 'translate(7px, 84px) rotate(62deg)', offset: .75, easing: 'ease-in' }, { transform: down }],
        { duration: 650, easing: 'ease-in', fill: 'forwards' });
      setTimeout(() => sfx(() => sound.tick()), 360);
    }
    await coming;
    m.classList.remove('run');
    m.classList.add('sniff');
    sfx(() => sound.squeak());
    await wait(800);
    // The swat; the mouse is off, back the way it came.
    paw();
    sfx(() => sound.meow({ pitch: 1.45 }));
    m.classList.remove('sniff');
    face(fromLeft ? -1 : 1);
    m.classList.add('run');
    setTimeout(() => sfx(() => sound.squeak()), 120);
    await run(edge, 650, 'cubic-bezier(.5, 0, .9, .6)');
    m.remove();
    await wait(900);
    watching = false;
    pupil.style.transition = 'transform .5s ease-in-out';
    pupil.style.transform = '';
    await wait(500);
    // The yarn, scooped back up.
    await dot.animate([{ transform: down }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }).finished;
    dot.getAnimations().forEach(a => a.cancel());
    csvg.classList.remove('dragging');
    pupil.style.transition = pupil.style.transform = '';
    csvg.classList.add('swat');
    setTimeout(() => csvg.classList.remove('swat'), 900);
    sfx(() => sound.meow({ pitch: 1.1 }));
    mousing = false;
    return true;
  };
  sill._mouse = mouse;
  // When: a few seconds into a nap, most naps (not if it wakes first).
  // But only on a page someone is looking at, and once per quiet spell:
  // after a visit, no more until they touch the page again (else a page
  // left open meows every half a minute, forever).
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let napTimer, mouseAt = -1;
    const welcome = () => document.hasFocus() && !document.hidden && userAt > mouseAt;
    new MutationObserver(() => {
      if (!sill.isConnected) return;
      if (csvg.classList.contains('sleep')) {
        if (!napTimer && Math.random() < 0.7) napTimer = setTimeout(async () => {
          napTimer = null;
          if (csvg.classList.contains('sleep') && welcome() && await mouse()) mouseAt = performance.now();
        }, 5000 + Math.random() * 4000);
      }
      else { clearTimeout(napTimer); napTimer = null; }
    }).observe(csvg, { attributes: true, attributeFilter: ['class'] });
  }

  eyesFollow(cat);

  // A tap on a thing outside or on the sill: it hops, the cat looks, and
  // a bubble says what it is.
  const tapThing = th => {
    wake(); look(center(th), 1400);
    $('.thing-art', th).animate([{ transform: 'none' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3, 1.6, .5, 1)' });
    thingTip(th);
  };
  // The bird outside (the owl by night, the parrot by day): a tap, as the
  // others; picked up (a press that moves), a "hoo, hoo-hoo" or a squawk,
  // and it goes where the finger does, in the
  // sky and in front of the cat (the window's front layer, the same
  // coordinates, under the shutters), the cat watching; let go, it flies
  // back to its branch, behind the cat again.
  // A bird that's flown off is back on its branch 10s later, fading in
  // (so it can be done again).
  const comeBack = owl => setTimeout(() => {
    if (!owl.isConnected) return;
    owl.setAttribute('transform', owl._home);
    owl.style.display = '';
    $('.thing-art', owl).animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 1500, easing: 'ease-out' });
  }, 10000);
  // A bird's way somewhere: where it is at t (0..1) from a path, its feet
  // at [x, y], turned r degrees about them, at a size (k).
  const flyBird = (owl, dur, path, done) => {
    const t0 = performance.now();
    const step = now => {
      if (!owl.isConnected) return;
      const t = Math.min(1, (now - t0) / dur), [x, y, r = 0, k = 1.35] = path(t);
      owl.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${r ? ` rotate(${r.toFixed(1)})` : ''} scale(${k.toFixed(3)})`);
      if (t < 1) requestAnimationFrame(step); else done?.();
    };
    requestAnimationFrame(step);
  };
  // The parrot's wing flaps while it flies (or's held up); the owl's are folded.
  const flap = (owl, on) => {
    const w = $('.parrot-wing', owl);
    if (!w?.animate) return;
    w._flap?.cancel(); w._flap = null;
    if (on && !still()) {
      w.style.transformBox = 'fill-box'; w.style.transformOrigin = '25% 5%';
      w._flap = w.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-75deg)' }, { transform: 'rotate(15deg)' }, { transform: 'rotate(0deg)' }], { duration: 220, iterations: Infinity });
    }
  };
  const birdHome = owl => (owl._home ??= owl.getAttribute('transform')).match(/translate\(([-\d.]+) ([-\d.]+)\)/).slice(1).map(Number);
  // The owl, tapped twice: the owls are not what they seem (Twin Peaks).
  // The window turns into the Red Room (drapes, the zigzag floor); the owl spreads
  // its wings (and fans its tail), pale in the glow, and with slow beats
  // flies straight at you, bigger and bigger, its wings past the window's
  // edges, and through, fading; the light goes with it: the branch empty
  // for a while (comeBack).  (In front of the cat, in the front layer, in the
  // view's clip, placed as its home group.)
  // The Red Room's floor, a stage going back between the drapes: black and
  // white zigzag stripes, in a little perspective (a point u across, z deep
  // shows at x = 199 + u/z, y = 47.4 + 119.6/z: z from 1, the front edge
  // at the window's bottom, to 1.35, the back at 136; the stripes a little
  // bigger near, smaller far).
  const lodgeFloor = () => {
    const P = 6, A = .025, W = .025, at = (u, z) => `${(199 + u / z).toFixed(2)} ${(47.4 + 119.6 / z).toFixed(2)}`;
    let d = '';
    for (let z = 1 - 2 * W; z < 1.36; z += 2 * W) {
      const edge = (z0, back) => {
        const pts = [];
        for (let j = -46; j <= 46; j++) pts.push(at(j * P / 2, z0 + (j & 1 ? 0 : A)));
        return back ? pts.reverse() : pts;
      };
      d += `M${edge(z, false).join('L')}L${edge(z + W, true).join('L')}Z`;
    }
    return d;
  };
  // Its side walls, drapes too, going back to the stage's back corners in
  // the floor's perspective (x = 199 ± 122/z, z 1 at the window, 1.35 at
  // the back): folds tighter toward the back, each a strip shaded across.
  const lodgeWalls = () => {
    let out = '';
    for (const side of [-1, 1]) {
      const N = 4, xs = Array.from({ length: N + 1 }, (_, i) => 199 + side * 122 / (1 + .35 * i / N));
      for (let i = 0; i < N; i++) {
        const [a, b] = [xs[i], xs[i + 1]], ya = 167 - 31 * (122 - Math.abs(a - 199)) / (122 - 90.4), yb = 167 - 31 * (122 - Math.abs(b - 199)) / (122 - 90.4);
        out += `<path d="M${a.toFixed(2)} 18H${b.toFixed(2)}V${yb.toFixed(2)}L${a.toFixed(2)} ${ya.toFixed(2)}Z" fill="url(#sill-fold)"/>`;
      }
      out += `<path d="M${xs[0].toFixed(2)} 18H${xs[N].toFixed(2)}V136L${xs[0].toFixed(2)} 167Z" fill="#000" opacity=".15"/>`;
    }
    return out;
  };
  const stare = owl => {
    const defs = $('.sill-front defs', sill);
    if (!defs) return;
    const [hx, hy] = birdHome(owl), view = owl.ownerSVGElement, back = [owl.parentNode, owl.nextSibling];
    const m = view.getScreenCTM().inverse().multiply(back[0].getScreenCTM());
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].join(' ')})`);
    g.setAttribute('clip-path', 'url(#sill-view)');
    // The Red Room: red drapes in folds all round, swaying a little, dark
    // at the top and the hem; the black-and-white zigzag floor going back;
    // the edges dark.
    g.innerHTML = `<defs>
        <linearGradient id="sill-drape" gradientUnits="userSpaceOnUse" x1="77" x2="91" spreadMethod="repeat">
          <stop offset="0" stop-color="#36050b"/><stop offset=".28" stop-color="#7d111a"/><stop offset=".52" stop-color="#c8303a"/><stop offset=".64" stop-color="#b3242e"/><stop offset=".86" stop-color="#6a0d15"/><stop offset="1" stop-color="#36050b"/>
        </linearGradient>
        <linearGradient id="sill-drape-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/>
        </linearGradient>
        <clipPath id="sill-stage"><path d="M108.6 136H289.4L321 167H77Z"/></clipPath>
        <radialGradient id="sill-statue-shade"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        <linearGradient id="sill-marble"><stop offset="0" stop-color="#fbf8f2"/><stop offset=".45" stop-color="#e6dfd2"/><stop offset="1" stop-color="#b3a897"/></linearGradient>
        <linearGradient id="sill-fold"><stop offset="0" stop-color="#36050b"/><stop offset=".28" stop-color="#7d111a"/><stop offset=".52" stop-color="#c8303a"/><stop offset=".64" stop-color="#b3242e"/><stop offset=".86" stop-color="#6a0d15"/><stop offset="1" stop-color="#36050b"/></linearGradient>
        <radialGradient id="sill-lodge-dark" cx=".5" cy=".5" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
      </defs><g class="sill-lodge" opacity="0">
        <rect class="sill-drapes" x="70" y="18" width="258" height="150" fill="url(#sill-drape)"/>
        <rect x="70" y="18" width="258" height="150" fill="url(#sill-drape-shade)"/>
        <g clip-path="url(#sill-stage)"><rect x="77" y="136" width="244" height="32" fill="#efeae0"/><path d="${lodgeFloor()}" fill="#141214"/></g>
        <path d="M108.6 136H289.4" stroke="#2a0306" stroke-width="1.2"/>
        ${lodgeWalls()}
        <g class="sill-statue" transform="translate(128 140) scale(2)">
          <ellipse cx="3.6" cy="-21" rx="5.4" ry="15" fill="url(#sill-statue-shade)"/>
          <ellipse cx=".4" cy=".25" rx="6.6" ry=".9" fill="#000" opacity=".32"/>
          <path d="M-5.9 0h11.8v-1.4H-5.9zM-5.4-7.2h10.8v-1.4H-5.4z" fill="url(#sill-marble)"/><path d="M-4.8-1.4h9.6v-5.8h-9.6z" fill="url(#sill-marble)"/>
          <path d="M-4.8-1.4h9.6M-4.8-7.2h9.6M-5.4-8.2h10.8" stroke="#8f8576" stroke-width=".22"/>
          <g transform="translate(0 -1.6)">
            <path d="M-3.1-7C-3.6-10-3.7-14.5-3.4-18.6-3.2-19.8-2.6-20.6-2.5-21.6-2.5-23-3.1-24.2-3.3-24.9L-4.2-25.1C-4.4-26.2-4.2-27.1-3.6-27.4-2.6-27.9-1.4-28.1-.8-28.6L-.7-29.8C-1.7-30.2-1.6-33.2.2-33.4 1.8-33.5 2.1-31 1.2-30L1.1-28.8C1.8-28.4 3-28.3 3.7-27.9 4.2-27.5 4.3-26.8 4.1-26.3L3.2-25.9C3-24.6 2.6-23 2.4-21.6 2.4-20.2 3-19 3.3-17.8 3.8-15.4 4.1-13.2 3.8-11.6 3.6-10 3.5-8.4 3.3-7Q2-6.4 0-6.8-1.8-6.3-3.1-7Z" fill="url(#sill-marble)"/>
            <circle cx="1" cy="-33.5" r=".85" fill="url(#sill-marble)"/>
            <path d="M-1.4-31.7Q0-33.1 1.6-32.1" fill="none" stroke="#c2b8a7" stroke-width=".22"/>
            <path d="M-.7-29.8Q.2-29.2 1.1-29.5M-1.8-23.6Q-.2-22.7 1.6-23.4" fill="none" stroke="#b9ae9c" stroke-width=".25" stroke-linecap="round"/>
            <circle cx=".1" cy="-20.2" r=".17" fill="#a89d8b"/>
            <path d="M-3.4-18.6Q0-16.4 3.3-17.8L3.4-16.8Q0-15.2-3.3-17.4Z" fill="#d3cabb"/><path d="M-3.4-18.6Q0-16.4 3.3-17.8" fill="none" stroke="#fbf8f2" stroke-width=".25"/>
            <path d="M-1.6-16.6Q-2.4-12-2.2-7.1L-1.7-7Q-1.8-12-1.2-16.4ZM.4-16.1Q.9-12 .6-6.9L1.1-6.9Q1.4-12 .9-16.2ZM2.2-16.6Q3.2-13.6 2.6-9.6L3-9.8Q3.6-13.6 2.7-16.8ZM-3-15.4Q-3.2-11-2.8-7.2L-2.5-7.2Q-2.8-11-2.6-15.6Z" fill="#a89d8b" opacity=".55"/>
            <path d="M3-14Q3.6-12.6 3.3-11M-.4-15.8Q-.6-11.6-.8-7.2" fill="none" stroke="#fbf8f2" stroke-width=".3" stroke-linecap="round" opacity=".8"/>
          </g>
        </g>
        <g class="sill-cooper" opacity="0" transform="translate(236 158) scale(1.4)" fill="#120d10">
          <path d="M-4.4 0h4v-1.3h-4zM.4 0h4.2v-1.3H.4zM-3.6-1V-14.4H-.5V-1zM.5-1V-14.4H3.6V-1z"/>
          <path d="M-5.3-14 -5.7-25.6Q-5.5-27.7-3-28.3H3Q5.5-27.7 5.7-25.6L5.3-14Z"/>
          <path d="M-5.5-26-6.7-16.6-5.3-16.4-4.2-25Z"/>
          <path d="M5.3-26.4 6.9-20.4 4.4-21.6 3.2-22.4 3.7-23.5 5.3-22.6 5.4-25.6Z"/>
          <path d="M-1.4-28.3 0-24.4 1.4-28.3Z" fill="#e9e4da"/><path d="M-.45-27.6h.9l.4 4.4-.85 1-.85-1z"/>
          <circle cy="-31.4" r="2.9"/><path d="M-3.1-31.6Q-3.3-35.5 0-35.3 3.3-35.5 3.1-31.6 1.6-33.8-3.1-31.6Z"/>
          <path d="M1.9-25.4h2.6v2.7q-1.3.9-2.6 0Z" fill="#e9e4da"/><path d="M4.5-24.8q1 .4 0 1.4" fill="none" stroke="#e9e4da" stroke-width=".4"/>
          <path class="sill-steam" d="M2.6-26.2q-.7-1 0-2.1M3.8-26.4q.7-1 0-2.1" fill="none" stroke="#e9e4da" stroke-width=".35" stroke-linecap="round" opacity=".7"/>
        </g>
        <rect x="77" y="18" width="244" height="149" fill="url(#sill-lodge-dark)"/>
      </g>`;
    $('.sill-drapes', g).animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 5200, iterations: Infinity, easing: 'ease-in-out' });
    defs.after(g); g.append(owl);
    owl._busy = true;
    wake();
    const light = $('.sill-lodge', g), spread = $('.sill-owl-spread', owl), art = $('.thing-art', owl);
    // On its branch first, it turns: the room appearing, the owl fading into a
    // pale one, its wings unfolding out of it.  Then off, straight at you.
    light.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2000, easing: 'ease-in-out', fill: 'forwards' });
    // What's on the ledge, outside the view (the cat's paws, the basil's pot,
    // a feast's things): gone too while the room's there.
    const ledge = [cat, ...sill.querySelectorAll('.sill-basil, .sill-thing:not(.sill-bird)')]
      .map(el => el.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 2000, easing: 'ease-in-out', fill: 'forwards' })).filter(Boolean);
    sound.hoot({ at: owl, pitch: .78, slow: 1.7 });
    spread.removeAttribute('display');
    spread.style.transformBox = 'fill-box'; spread.style.transformOrigin = '50% 40%';
    spread.animate?.([{ transform: 'scale(.12, .5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 1500, delay: 400, easing: 'ease-out', fill: 'backwards' });
    const PALE = 'grayscale(1) brightness(4.1) sepia(.3) hue-rotate(105deg) saturate(.9)';
    const tint = art.animate?.([{ filter: 'grayscale(0) brightness(1) sepia(0) hue-rotate(0deg) saturate(1)' }, { filter: PALE }], { duration: 1900, easing: 'ease-in-out', fill: 'forwards' });
    let beats = [];
    look(center(owl), 6000);
    setTimeout(() => {
      beats = [...owl.querySelectorAll('.sill-owl-wing')].map((w, i) => {
        w.style.transformBox = 'fill-box'; w.style.transformOrigin = i ? '0% 40%' : '100% 40%';
        const a = i ? -1 : 1;
        return w.animate?.([{ transform: 'rotate(0deg)' }, { transform: `rotate(${-16 * a}deg)` }, { transform: 'rotate(0deg)' }, { transform: `rotate(${10 * a}deg)` }, { transform: 'rotate(0deg)' }], { duration: 1400, iterations: Infinity, easing: 'ease-in-out' });
      });
    }, 1700);
    // One flight: its middle (10 units over its feet) eases from the branch
    // to the window's middle while it comes at you, as near things do,
    // slowly and then faster and faster (its size as 1 / its distance).
    const [ox, oy] = [hx, hy - 10 * 1.35], [cx, cy] = [199, 96], ease = t => t * t * (3 - 2 * t), DUR = 5200;
    setTimeout(() => flyBird(owl, DUR, t => {
      const e = ease(Math.min(1, t / .5)), d = 1 - .93 * t ** 1.6, k = 1.35 / d;
      const [mx, my] = [ox + (cx - ox) * e, oy + (cy - oy) * e];
      return [mx, my + 10 * k, 0, k];
    }, () => {
      owl.style.display = 'none';
      beats.forEach(b => b?.cancel()); tint?.cancel(); fade?.cancel();
      comeBack(owl);
      spread.setAttribute('display', 'none');
      owl.setAttribute('transform', owl._home);
      back[0].insertBefore(owl, back[1]);
      owl._busy = false;
      // The last shot, the room with him in it, held a moment; then it goes.
      setTimeout(() => {
        light.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1300, fill: 'forwards' }).finished.then(() => g.remove(), () => g.remove());
        ledge.forEach(a => { a.reverse(); a.finished.then(() => a.cancel(), () => {}); });
      }, 2200);
    }), 2000);
    // Through the window, fading; and there in the room, as it goes,
    // Agent Cooper (a silhouette), with a cup of damn fine coffee.
    let fade = null;
    setTimeout(() => {
      fade = art.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 1100, fill: 'forwards' });
      $('.sill-cooper', g)?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 1000, fill: 'forwards' });
      $('.sill-steam', g)?.animate?.([{ transform: 'translateY(0)', opacity: .7 }, { transform: 'translateY(-1.2px)', opacity: 0 }], { duration: 1400, iterations: Infinity });
    }, 2000 + DUR - 1100);
  };
  // The parrot, tapped twice, drops off the branch "dead" and lies on
  // its back in the grass: Rumi's merchant's parrot (طوطی و بازرگان), which
  // played dead to be let out of its cage.  (Its eye peeks now and then,
  // its feet twitch: it's only pretending.)  After a while, or a tap (the
  // cage opened), it's up on its feet, a wink at the cat (fooled you), a
  // squawk, and away across the window and out, free, as in the story: the
  // branch empty for a while (comeBack).
  const playDead = owl => {
    const [hx, hy] = birdHome(owl), [gx, gy] = [hx - 14, 156];
    flyBird(owl, 650, t => [hx + (gx - hx) * t, hy + (gy - hy) * t * t, 90 * Math.min(1, t * 1.3)], () => {
      look(center(owl), 3000);
      // Lying there, its eye shut; but it's only pretending: now and then
      // the eye peeks open (anyone looking?) and shuts, and its feet twitch.
      const eye = $('.parrot-eye', owl), art = $('.thing-art', owl);
      if (eye) { eye.style.transformBox = 'fill-box'; eye.style.transformOrigin = 'center'; }
      const shut = eye?.animate?.([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }], { duration: 180, fill: 'forwards' });
      const tells = [
        setTimeout(() => eye?.animate?.([{ transform: 'scaleY(.1)' }, { transform: 'scaleY(1)', offset: .25 }, { transform: 'scaleY(1)', offset: .75 }, { transform: 'scaleY(.1)' }], { duration: 750 }), 2300),
        setTimeout(() => art?.animate?.([{ transform: 'none' }, { transform: 'translateX(-1px)' }, { transform: 'none' }], { duration: 140, iterations: 2 }), 4200),
      ];
      const timer = setTimeout(() => owl._lying?.(), 6000);
      owl._lying = () => {
        clearTimeout(timer); tells.forEach(clearTimeout); shut?.cancel();
        owl._lying = null; owl._busy = true;
        // Fooled you: up on its feet with a hop, a wink at the cat, a squawk, and away.
        flyBird(owl, 300, t => [gx, gy - Math.sin(Math.PI * t) * 7, 90 * (1 - t)], () => {
          look(center(owl), 1400);
          const eye = $('.parrot-eye', owl);
          if (eye?.animate) {
            eye.style.transformBox = 'fill-box'; eye.style.transformOrigin = 'center';
            eye.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)', offset: .3 }, { transform: 'scaleY(.1)', offset: .7 }, { transform: 'scaleY(1)' }], { duration: 420, delay: 180 });
          }
          setTimeout(() => getAway(), 800);
        });
      };
      const getAway = () => {
        sound.squawk({ at: owl });
        flap(owl, true);
        // Across the window, in front of the cat (the front layer, in the
        // view's clip, placed as its home group), past its face, out at
        // the left; the cat watching, and a swat as it goes by.
        const defs = $('.sill-front defs', sill), view = owl.ownerSVGElement, back = [owl.parentNode, owl.nextSibling];
        let g = null;
        if (defs) {
          const m = view.getScreenCTM().inverse().multiply(owl.parentNode.getScreenCTM());
          g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          g.setAttribute('transform', `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].join(' ')})`);
          g.setAttribute('clip-path', 'url(#sill-view)');
          defs.after(g); g.append(owl);
        }
        let swatted = false;
        const unwatch = watch(owl);
        flyBird(owl, 1900, t => {
          const u = 1 - t, x = u * u * gx + 2 * u * t * 230 + t * t * 30, y = u * u * gy + 2 * u * t * 60 + t * t * 100;
          if (!swatted && t > .42) {
            swatted = true;
            csvg.classList.add('swat');
            setTimeout(() => csvg.classList.remove('swat'), 900);
          }
          // (Nearer and nearer: in front of the cat, toward you; bigger as it goes.)
          return [x, y + Math.sin(t * 38) * 1.4, -6 * Math.min(1, t * 4), 1.35 / (1 - .5 * t ** 1.4)];
        }, () => {
          flap(owl, false); owl.style.display = 'none'; owl._busy = false;
          if (g) { back[0].insertBefore(owl, back[1]); g.remove(); }
          // The cat stares after it a moment, and a small low meow: missed it.
          setTimeout(unwatch, 900);
          sound.meow({ delay: .5, pitch: .82, at: cat });
          comeBack(owl);
        });
      };
    });
  };
  const birdPress = (e, owl) => {
    if (owl._lying) return owl._lying(); // (lying there: up it gets)
    if (owl._busy) return;
    const view = owl.ownerSVGElement, home = owl._home ??= owl.getAttribute('transform');
    const [hx, hy] = home.match(/translate\(([-\d.]+) ([-\d.]+)\)/).slice(1).map(Number);
    const toView = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(view.getScreenCTM().inverse()); return [q.x, q.y]; };
    const [sx, sy] = toView(e.clientX, e.clientY);
    let held = false, at = [hx, hy], unwatch = () => {};
    const back = [owl.parentNode, owl.nextSibling], defs = $('.sill-front defs', sill);
    // In front: in a group placed as the one it's in at home (that one's
    // shifted in the window's back layer).
    let front = null;
    if (defs) {
      const m = view.getScreenCTM().inverse().multiply(back[0].getScreenCTM());
      front = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      front.setAttribute('transform', `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].join(' ')})`);
    }
    const home2 = () => { owl.setAttribute('transform', home); if (owl.parentNode !== back[0]) { back[0].insertBefore(owl, back[1]); front.remove(); } };
    const put = ([x, y]) => owl.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1.35)`);
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!held && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
      if (!held) {
        held = true; cat._dragging = true; // (not a stroke, nor the cat's eyes, as it passes over the cat)
        try { sill.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
        wake(); (owl.classList.contains('sill-owl') ? sound.hoot : sound.squawk)({ at: owl });
        unwatch = watch(owl);
        if (front) { defs.after(front); front.append(owl); }
        flap(owl, true);
      }
      ev.preventDefault();
      const [x, y] = toView(ev.clientX, ev.clientY);
      // (All of it in the window's view: 77..321 by 18..167; its feet at y.)
      at = [Math.max(88, Math.min(310, hx + x - sx)), Math.max(51, Math.min(167, hy + y - sy))];
      put(at);
    };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      document.removeEventListener('touchmove', noScroll);
      if (!held) {
        // (Two quick taps, as the cat's spin: the parrot plays dead, the owl stares.)
        if (!still()) {
          const now = performance.now();
          owl._taps = now - (owl._tapT ?? 0) < 500 ? (owl._taps ?? 0) + 1 : 1;
          owl._tapT = now;
          if (owl._taps >= 2) { owl._taps = 0; return (owl.classList.contains('sill-parrot') ? playDead : stare)(owl); }
        }
        return tapThing(owl);
      }
      setTimeout(() => { cat._dragging = false; }, 0);
      // Home, in an arc up and over.
      if (still()) { flap(owl, false); unwatch(); return home2(); }
      const from = at, t0 = performance.now(), dur = 700, lift = 14 + Math.hypot(from[0] - hx, from[1] - hy) * 0.15;
      const step = now => {
        if (!owl.isConnected) return;
        const t = Math.min(1, (now - t0) / dur), k = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        put([from[0] + (hx - from[0]) * k, from[1] + (hy - from[1]) * k - Math.sin(Math.PI * t) * lift]);
        if (t < 1) requestAnimationFrame(step);
        else { flap(owl, false); home2(); unwatch(); }
      };
      requestAnimationFrame(step);
    };
    // (A finger on it doesn't scroll the page.)
    const noScroll = ev => ev.preventDefault();
    document.addEventListener('touchmove', noScroll, { passive: false });
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  };

  let ate = false;
  sill.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.target.closest?.('.sill-want, .dream')) return; // (the cat's wants and dreams are their own: wants.js, sleepyCat)
    const pts = document.elementsFromPoint(e.clientX, e.clientY);
    const top = pts[0];
    // The cat's own: its ink, its "z z z", and around its dot.
    if (top && cat.contains(top) && top !== cat && top !== csvg) return;
    const [cx, cy] = toCat(e.clientX, e.clientY);
    if (Math.hypot(cx - 170, cy - 70) < 30 && cat.contains(top)) return;
    const hit = sel => pts.find(el => el.closest?.(sel))?.closest(sel);
    let done = false;
    // The Yalda and Nowruz things are small on a phone: the nearest within
    // reach of the finger.
    const near = [...win.querySelectorAll('.sill-thing')].map(el => [el, Math.hypot(...center(el).map((v, i) => v - [e.clientX, e.clientY][i]))]).sort((a, b) => a[1] - b[1])[0];
    const b = hit('.sill-basil'), sh = hit('.sill-shutter'), th = hit('.sill-thing') ?? (near && near[1] < 18 ? near[0] : null);
    if (th?.classList.contains('sill-bird')) { birdPress(e, th); done = true; }
    else if (th) { tapThing(th); done = true; }
    else if (b) { knock(); done = true; }
    else if (sh && !(sh._s === 1 && cat.contains(top))) { toggleShutter(sh); done = true; }
    else {
      // Small things: the nearest within reach of the finger.
      let best = null, bd = Infinity;
      for (const el of win.querySelectorAll('.sill-flake, .sill-star, .sill-moon, .sill-cap')) {
        const [x, y] = center(el), d = Math.hypot(x - e.clientX, y - e.clientY) - (el.classList.contains('sill-moon') ? 10 : el.classList.contains('sill-cap') ? 6 : 0);
        if (d < bd) { bd = d; best = el; }
      }
      if (best && bd < 20) {
        if (best.classList.contains('sill-flake')) flake(best, [e.clientX, e.clientY]);
        else if (best.classList.contains('sill-star')) star(best);
        else if (best.classList.contains('sill-cap')) melt(best);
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
export function eyesFollow(cat) {
  const svg = $('svg', cat), pupil = $('#mc-pupil', svg);
  if (!pupil || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let back;
  const follow = e => {
    if (!cat.isConnected) { removeEventListener('pointermove', follow); removeEventListener('pointerdown', follow); return; }
    // (A toy's look is a plain Animation; the drift back is a CSS transition.)
    if (['sleep', 'purr', 'dragging', 'swat'].some(c => svg.classList.contains(c)) || pupil.getAnimations().some(a => a.playState === 'running' && a.constructor === Animation)) return;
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

// A live cat away from the window (a player's home page): tap it and it
// swats its yarn with a meow (a double tap: it spins round, chasing its
// tail), tap its head and it tilts it, drag its yarn away (it wants it
// back), stroke it, or pick it up by the body (drag it, or press and hold)
// and carry it anywhere on the page; let go, and it springs home.
export function playCat(cat) {
  const svg = $('svg', cat);
  if (!svg) return;
  svg.classList.add('idle');
  dotToy(cat);
  strokeable(cat);
  roamable(cat);
  headTap(cat);
  let taps = [], t;
  cat.addEventListener('click', () => {
    const now = performance.now();
    taps = [...taps.filter(x => now - x < 500), now];
    if (svg.classList.contains('spin')) return;
    if (taps.length >= 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      taps = [];
      svg.classList.remove('swat');
      svg.classList.add('spin');
      setTimeout(() => svg.classList.remove('spin'), 1100);
      sound.meow({ pitch: 1.25 });
      sound.meow({ delay: 0.55, pitch: 1.4 });
      return;
    }
    svg.classList.remove('swat');
    void svg.getBoundingClientRect();
    svg.classList.add('swat');
    clearTimeout(t);
    t = setTimeout(() => svg.classList.remove('swat'), 900);
    sound.meow({ pitch: 0.9 + Math.random() * 0.3 });
  });
}

// Carry the cat anywhere (playCat): it lifts with a chirp, follows the
// finger, leaning the way it goes, and let go, it springs home with a meow
// (flung hard, it spins on the way).  A drag across the head is a stroke
// (strokeable), never a pick-up.
function roamable(cat) {
  if (!cat.animate) return;
  const svg = $('svg', cat);
  cat.addEventListener('contextmenu', e => e.preventDefault()); // a long press isn't a menu
  cat.addEventListener('pointerdown', e => {
    cat._carried = false; // a new press: whatever came before is over
    if (e.button > 0 || cat._dragging) return; // (the dot has it)
    const x0 = e.clientX, y0 = e.clientY, byHead = onHead(svg, x0, y0);
    let carrying = false, tilt = 0, v = [0, 0], last = [x0, y0, performance.now()];
    const lift = () => {
      carrying = true; cat._dragging = true;
      svg.classList.remove('purr');
      cat.classList.add('carried');
      cat.getAnimations().forEach(a => a.cancel());
      cat.style.transition = 'transform .15s ease-out';
      cat.style.transform = 'translateY(-8px) scale(1.08)';
      setTimeout(() => { if (carrying) cat.style.transition = 'none'; }, 160);
      sound.meow({ pitch: 1.6 });
      try { navigator.vibrate?.(15); } catch { /* ignore */ }
    };
    const timer = setTimeout(lift, HOLD);
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!carrying) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) <= STILL) return;
        clearTimeout(timer);
        if (byHead) return; // a stroke
        lift();
      }
      ev.preventDefault();
      const now = performance.now(), dt = Math.max(1, now - last[2]);
      v = [(ev.clientX - last[0]) / dt, (ev.clientY - last[1]) / dt];
      last = [ev.clientX, ev.clientY, now];
      tilt = Math.max(-25, Math.min(25, tilt * .75 + v[0] * 10));
      cat.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0 - 8}px) scale(1.08) rotate(${tilt.toFixed(1)}deg)`;
    };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      clearTimeout(timer);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (!carrying) return;
      cat._carried = true; // the click that follows isn't a tap
      const flung = Math.hypot(...v) > 1.2, from = cat.style.transform;
      cat.style.transform = cat.style.transition = '';
      cat.animate([
        { transform: from },
        { transform: `translate(0, 0) rotate(${flung ? (v[0] > 0 ? 360 : -360) : 0}deg)`, offset: .72 },
        { transform: 'translateY(3px) scale(1.12, .88)', offset: .86 },
        { transform: 'none' },
      ], { duration: flung ? 800 : 600, easing: 'cubic-bezier(.3, 1.2, .5, 1)' }).finished.then(() => {
        cat.classList.remove('carried');
        cat._dragging = false;
      }, () => { cat._dragging = false; });
      sound.meow({ pitch: 1.2 });
    };
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });
  cat.addEventListener('click', e => { if (cat._carried) { cat._carried = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
