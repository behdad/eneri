// The cat wants something (the front page's window): now and then a
// thought bubble by its head, a word in it, and three things on the sill
// in front of it; give it the right one (tap it, or drag it to the cat).
// The word is one the player can read (their lessons so far, shown as in
// a lesson, vowel marks and all), and it's said only once they've picked
// right: reading is the game.  Before they can read a few, it's a
// listening game: any word with a recording, a 🔊 in the bubble (a tap
// says it; said by itself too, once the page has been touched).
//
// Right: the thing flies into the cat, which purrs and paws (hearts), and
// the word comes up big, said; a thing from the wardrobe, it puts on.
// Wrong: the cat sniffs it and looks away; it goes back, greyed.  Then,
// a while later, it wants something else.
//
// Waits (hidden) while the cat's asleep or carried, the shutters are shut,
// a riddle's being asked or a dress-up word is up.  While it wants
// something, it stays awake (a while) and the shutters' hints pause.

import { $, pick, shuffle } from './util.js';
import * as sound from './sound.js';
import { tr } from './i18n.js';
import * as store from './store.js';
import { WORD_LIST, wordsUpTo, shown, vowelsOn } from './content.js';
import { hasVoice, say } from './speak.js';
import { ITEMS } from './wardrobe.js';
import { wordTip } from './sill.js';

let recent = []; // (the last few wanted: not again soon, across visits to the page)

export function catWants(cat, { first = 15000, again = 30000 } = {}) {
  const sill = cat.closest('.sill'), svg = $('svg', cat), head = svg && $('#mc-head', svg);
  if (!sill || !head) return;
  const bubble = document.createElement('button'), tray = document.createElement('div');
  bubble.type = 'button';
  bubble.className = 'sill-want want-bubble';
  tray.className = 'sill-want want-tray';
  tray.setAttribute('role', 'group');
  tray.setAttribute('aria-label', tr('What does the cat want?'));
  bubble.hidden = tray.hidden = true;
  sill.append(bubble, tray);
  let want = null, t, raf = 0, shownAt = 0;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Awake while it wants something (30s), as for a riddle (sleepyCat).
  const asking = cat._asking;
  cat._asking = () => (!!want && !bubble.hidden && performance.now() - shownAt < 30000) || !!asking?.();
  const busy = () => cat._dragging || cat.classList.contains('carried') || svg.classList.contains('sleep')
    || sill.classList.contains('shut') || !!document.querySelector('.riddle, .word-tip.big');

  const choose = () => {
    const p = store.current();
    const readable = p?.unitsDone ? wordsUpTo(p.unitsDone - 1).filter(w => w.clue) : [];
    const listen = readable.length < 4;
    const all = listen ? WORD_LIST.filter(w => w.clue && hasVoice(w.fa)) : readable;
    const fresh = all.filter(w => !recent.includes(w.fa));
    const w = pick(fresh.length ? fresh : all);
    recent = [w.fa, ...recent].slice(0, Math.floor(all.length / 2));
    // Two others: any pictures but its own (nor another word for it).
    const others = [];
    for (const o of shuffle(WORD_LIST.filter(o => o.clue && o.emoji !== w.emoji && o.en !== w.en))) {
      if (!others.some(x => x.emoji === o.emoji)) others.push(o);
      if (others.length === 2) break;
    }
    return { w, listen, things: shuffle([w, ...others]), text: listen ? w.fa : shown(w, vowelsOn(p)) };
  };

  // Beside the head, up and to its right (to its left, at the window's right edge).
  const place = () => {
    const sr = sill.getBoundingClientRect(), cr = svg.getBoundingClientRect(), k = cr.width / 200;
    let x = cr.left - sr.left + 132 * k, left = sr.left + x + bubble.offsetWidth > document.documentElement.clientWidth - 4; // (past the window's edge is fine: not the screen's)
    if (left) x = cr.left - sr.left + 62 * k - bubble.offsetWidth;
    bubble.classList.toggle('left', left);
    bubble.style.left = `${Math.round(x)}px`;
    bubble.style.top = `${Math.round(cr.top - sr.top + 22 * k - bubble.offsetHeight)}px`;
  };
  const follow = () => { place(); raf = bubble.hidden ? 0 : requestAnimationFrame(follow); };
  const reveal = () => {
    bubble.hidden = tray.hidden = false; shownAt = performance.now();
    if (!raf) follow();
    if (!still()) {
      bubble.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      tray.querySelectorAll('.want-thing').forEach((b, i) => b.animate([{ transform: 'translateY(60%) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 150 + i * 110, easing: 'cubic-bezier(.3, 1.5, .5, 1)', fill: 'backwards' }));
    }
    if (want.listen && navigator.userActivation?.hasBeenActive) say(want.w.fa);
  };
  const hide = () => { bubble.hidden = tray.hidden = true; };
  const show = () => {
    if (!sill.isConnected) return;
    want = choose();
    sill._wanting = true;
    bubble.innerHTML = `<span class="fa" lang="fa" dir="rtl">${want.text}</span>${want.listen ? '<span class="want-say" aria-hidden="true">🔊</span>' : ''}`;
    tray.innerHTML = want.things.map((w, i) => `<button type="button" class="want-thing" data-i="${i}">${w.emoji}</button>`).join('');
    if (!busy()) reveal();
  };
  // Away while busy; back after (the same thing wanted).
  const watch = setInterval(() => {
    if (!sill.isConnected) { clearInterval(watch); clearTimeout(t); return; }
    if (!want) return;
    if (busy()) hide();
    else if (bubble.hidden) reveal();
  }, 400);

  bubble.onclick = e => {
    e.stopPropagation();
    cat._wake?.();
    if (want) say(want.w.fa);
    if (!still()) bubble.animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 260 });
  };

  // Given the right one: it flies into the cat; the cat's happy.
  const give = b => {
    const got = want;
    want = null; sill._wanting = false;
    const from = b.getBoundingClientRect(), to = head.getBoundingClientRect();
    const fly = b.cloneNode(true);
    fly.className = 'want-thing want-fly';
    Object.assign(fly.style, { position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, translate: 'none', margin: 0 });
    document.body.append(fly);
    hide();
    const dx = to.left + to.width * .5 - (from.left + from.width / 2), dy = to.top + to.height * .62 - (from.top + from.height / 2);
    const done = () => { fly.remove(); happy(got.w); };
    if (still()) return done();
    fly.animate([{ transform: 'none' }, { transform: `translate(${dx * .5}px, ${dy * .5 - 30}px) scale(.9)`, offset: .5 }, { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: .4 }], { duration: 520, easing: 'ease-in' }).finished.then(done, done);
  };
  const happy = w => {
    if (!sill.isConnected) return;
    // A thing from the wardrobe: it puts it on (as the shutters' dress-up).
    const item = ITEMS.find(i => i.fa === w.fa);
    if (item) {
      $('.costume', head)?.remove();
      head.firstElementChild.insertAdjacentHTML('beforeend', `<g class="costume">${item.svg}</g>`);
    }
    svg.classList.remove('paw'); void svg.getBBox?.(); svg.classList.add('paw');
    setTimeout(() => svg.classList.remove('paw'), 700);
    sound.meow({ pitch: 1.3, at: cat });
    sound.chime(5);
    hearts();
    setTimeout(() => wordTip(head, w.fa, w.pg, w.en, { big: true, life: 4000 }), 250);
    clearTimeout(t);
    t = setTimeout(show, again);
  };
  const hearts = () => {
    if (still()) return;
    const sr = sill.getBoundingClientRect(), hr = head.getBoundingClientRect();
    for (let i = 0; i < 4; i++) {
      const h = document.createElement('span');
      h.className = 'want-heart';
      h.textContent = '❤️';
      h.style.left = `${hr.left - sr.left + hr.width * (.25 + .5 * Math.random())}px`;
      h.style.top = `${hr.top - sr.top + hr.height * .3}px`;
      sill.append(h);
      h.animate([{ transform: 'translateY(0) scale(.4)', opacity: 0 }, { transform: 'translateY(-14px) scale(1)', opacity: 1, offset: .25 }, { transform: `translate(${(Math.random() - .5) * 40}px, -60px) scale(.8)`, opacity: 0 }], { duration: 1300, delay: i * 140, easing: 'ease-out', fill: 'backwards' }).finished.then(() => h.remove(), () => h.remove());
    }
  };
  // Not that: the cat sniffs it and looks away; it goes back, greyed.
  const nope = b => {
    sound.sniff();
    b.classList.add('nope');
    b.disabled = true;
    if (!still()) {
      b.animate([{ transform: 'none' }, { transform: 'translateX(-5px) rotate(-6deg)' }, { transform: 'translateX(5px) rotate(6deg)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 420 });
      svg.animate([{ transform: 'none' }, { transform: 'rotate(-5deg)', offset: .3 }, { transform: 'rotate(-5deg)', offset: .7 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
    }
  };
  const pickThing = b => {
    if (!want || b.disabled) return;
    cat._wake?.();
    if (want.things[b.dataset.i] === want.w) give(b); else nope(b);
  };

  // A tap, or a drag to the cat (let go elsewhere, it springs back).
  tray.addEventListener('pointerdown', e => {
    const b = e.target.closest('.want-thing');
    if (!b || b.disabled || e.button > 0) return;
    e.preventDefault(); e.stopPropagation();
    b.setPointerCapture(e.pointerId);
    const x0 = e.clientX, y0 = e.clientY;
    let dragging = false;
    const move = ev => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!dragging && Math.hypot(dx, dy) < 8) return;
      dragging = true;
      b.classList.add('held');
      b.style.translate = `${dx}px ${dy}px`;
    };
    const up = ev => {
      b.removeEventListener('pointermove', move);
      b.removeEventListener('pointerup', up);
      b.removeEventListener('pointercancel', up);
      b.classList.remove('held');
      if (!dragging) return pickThing(b);
      const r = svg.getBoundingClientRect();
      const onCat = ev.type === 'pointerup' && ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom;
      if (onCat && want?.things[b.dataset.i] === want?.w) return give(b);
      const [dx, dy] = (b.style.translate || '0px 0px').split(' ').map(parseFloat);
      b.style.translate = '';
      if (!still()) b.animate([{ translate: `${dx}px ${dy || 0}px` }, { translate: '0 0' }], { duration: 300, easing: 'cubic-bezier(.3, 1.4, .5, 1)' });
      if (onCat) nope(b);
    };
    b.addEventListener('pointermove', move);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
  });
  tray.addEventListener('click', e => {
    e.stopPropagation(); // (taps are handled above, not the page's)
    const b = e.target.closest('.want-thing');
    if (b && e.detail === 0) pickThing(b); // (from the keyboard)
  });

  sill._want = () => { clearTimeout(t); show(); }; // (for the playtest and #/fun/wants)
  t = setTimeout(show, first);
}
