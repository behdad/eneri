// The cat's wardrobe: each player's own.  Every costume is a word, and the
// lesson that makes the word readable brings it (computed from its
// letters, like every word's lesson: content.js), so it comes with reading:
// a splash of water (آب) with lesson 1, نان with 2, a pencil (مداد) with 5, … the sunglasses (عینک) with
// 27; and a mortarboard for finishing them all.  The cat wears one thing
// in each spot (head, face, neck), chosen on #/wardrobe; what's new goes on
// by itself, on the lesson's done screen.
//
// p.outfit = { head, face, neck }: ids from costumes.js.  It rides with the
// name and the avatar when devices sync (the newer copy's).  Something worn
// that isn't earned (lessons set back in Settings → Progress) just isn't
// shown.

import { COSTUMES, ON_BODY, ON_PAW, PROP_DEFS } from './costumes.js';

// The costumes' shading (costumes.js PROP_DEFS), once in the page, for
// every costume drawn in it.
if (typeof document !== 'undefined' && document.body && !document.getElementById('pd-lit')) {
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${PROP_DEFS}</svg>`);
}
import { unitOfText, WORD_BY_FA } from './content.js';
import { roundHe } from './persian.js';
import { UNITS } from './data/letters.js';
import { tr } from './i18n.js';
import * as store from './store.js';
import { CAT_SVG, windowSVG, skyNow } from './cat-svg.js';
import { windowCat, wordTip } from './sill.js';
import * as sound from './sound.js';
import { say } from './speak.js';
import { $, esc, popAt } from './util.js';
import { scene, share, canShare, shareLabel } from './share.js';

export const SLOTS = ['head', 'face', 'neck', 'body'];
export const SLOT_NAMES = { head: tr('Head'), face: tr('Face'), neck: tr('Neck'), body: tr('Body') };

// [id, spot, the word (from the word list); for the mortarboard, none: its Pinglish and meaning]
const DEFS = [
  ['water', 'head', 'آب'],
  ['bread', 'head', 'نان'],
  ['pencil', 'face', 'مداد'],
  ['apple', 'head', 'سیب'],
  ['bee', 'face', 'زنبور'],
  ['duck', 'head', 'اردک'],
  ['bowtie', 'neck', 'پاپیون'],
  ['fish', 'face', 'ماهی'],
  ['star', 'neck', 'ستاره'],
  ['mushroom', 'head', 'قارچ'],
  ['crown', 'head', 'تاج'],
  ['hat', 'head', 'کلاه'],
  ['flower', 'head', 'گل'],
  ['moustache', 'face', 'سبیل'],
  ['heart', 'neck', 'قلب'],
  ['glasses', 'face', 'عینک'],
  ['cloud', 'head', 'ابر'],
  ['pomegranate', 'head', 'انار'],
  ['icecream', 'head', 'بستنی'],
  ['pigeon', 'head', 'کبوتر'],
  ['mouse', 'head', 'موش'],
  ['umbrella', 'body', 'چتر'],
  ['leaf', 'head', 'برگ'],
  ['ball', 'face', 'توپ'],
  ['butterfly', 'face', 'پروانه'],
  ['banana', 'face', 'موز'],
  ['balloon', 'body', 'بادکنک'],
  ['bell', 'neck', 'زنگ'],
  ['key', 'neck', 'کلید'],
  ['moon', 'neck', 'ماه'],
  ['sail', 'head', 'بادبان'],
  ['pineapple', 'head', 'آناناس'],
  ['chef', 'head', 'نانوا'],
  ['bag', 'neck', 'کیف'],
  ['cucumber', 'face', 'خیار'],
  ['jelly', 'head', 'ژله'],
  ['soap', 'head', 'صابون'],
  ['towel', 'head', 'حوله'],
  ['parrot', 'head', 'طوطی'],
  ['hand', 'body', 'دست'],
  ['frog', 'head', 'قورباغه'],
  ['triangle', 'neck', 'مثلث'],
  ['basket', 'body', 'سبد'],
  ['kite', 'body', 'بادبادک'],
  ['guitar', 'body', 'گیتار'],
  ['jacket', 'body', 'ژاکت'],
  ['watch', 'body', 'ساعت'],
  ['paper', 'head', 'کاغذ'],
  ['judge', 'head', 'قاضی'],
  ['grad', 'head', null, '', tr('graduation cap')],
];

// In the order they come (a word's lesson: the 0-based unit whose
// finishing brings it).
export const ITEMS = DEFS.map(([id, slot, fa, pg, en]) => {
  const w = fa && WORD_BY_FA[fa];
  return { id, slot, fa, pg: w?.pg ?? pg, en: w?.en ?? en, word: !!w, unit: fa ? unitOfText(fa) : UNITS.length - 1, svg: COSTUMES[id] ?? '', body: ON_BODY[id] ?? '', paw: ON_PAW[id] ?? '', over: slot === 'neck', top: id === 'guitar', front: id === 'umbrella' };
}).sort((a, b) => a.unit - b.unit);
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));

export const has = (p, item) => item.unit < (p?.unitsDone ?? 0);
export const earned = p => ITEMS.filter(i => has(p, i));
// What finishing lesson `unit` (0-based) brings.
export const newAt = unit => ITEMS.filter(i => i.unit === unit);

// What the player's cat has on: one per spot, earned.  (Someone who
// finished every lesson before there was a wardrobe has the mortarboard on.)
export function worn(p) {
  const o = p?.outfit ?? (p?.unitsDone >= UNITS.length ? { head: 'grad' } : {});
  return SLOTS.map(s => ITEM[o[s]]).filter(i => i && has(p, i));
}

// The costumes in the cat's box, tilted with its head: the head's first,
// then the face's, then the neck's (so a bow tie shows on a cat in bread,
// and sunglasses go over the bread).
const LAYER = { head: 0, face: 1, neck: 2 };
// Under them, untilted: the body's, the paw's, what hangs from the
// shoulders, in the live cat's order (below).  (tilt: false for the live
// cat's head group, tilted already: the head's things only; dressLive puts
// the rest.)
const sorted = items => [...items].sort((a, b) => LAYER[a.slot] - LAYER[b.slot]);
const heads = items => sorted(items).map(i => i.svg).join('');
// The body's things are under the raised arm (a sweater, a basket); but what
// hangs from the shoulders (the neck's: a chain, the bag's strap) is over it, so
// its strap doesn't vanish behind the arm; and what's held in front of the
// chest (the guitar) over that, a pendant behind it.  All under the head.
const onBody = (items, over) => items.filter(i => i.over === over && !i.top).map(i => i.body).join('');
const onTop = items => items.filter(i => i.top).map(i => i.body).join('');
// What the raised paw holds up over the head (an umbrella) is in front of
// it, the rest of the paw's under it.
const inPaw = (items, front) => items.filter(i => i.front === front).map(i => i.paw).join('');
// (On the live cat, in front of the head, in a group of its own that
// follows the raised paw, under it: whatever the paw is doing.  Asleep,
// the paw comes down: the umbrella's put away, faded out, till it wakes.)
function follow(paw, g) {
  const svg = paw.ownerSVGElement;
  g.style.transformOrigin = '118px 128px';
  g.style.transition = 'opacity .5s';
  const step = () => {
    if (!g.isConnected) return;
    g.style.transform = getComputedStyle(paw).transform;
    g.style.opacity = svg?.classList.contains('sleep') ? '0' : '';
    requestAnimationFrame(step);
  };
  step();
}
const inFront = (svg, paw, cls, art) => {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', cls);
  g.innerHTML = art;
  svg.querySelector('#mc-head').after(g);
  follow(paw, g);
  return g;
};
export const outfitSVG = (items, tilt = true) => tilt
  ? `<g class="outfit">${onBody(items, false)}${inPaw(items, false)}${onBody(items, true)}${onTop(items)}<g transform="rotate(-10 96 76)">${heads(items)}</g>${inPaw(items, true)}</g>`
  : `<g class="outfit">${heads(items)}</g>`;

// The player's cat, dressed: the drawing (icons/cat.svg) with the costumes
// over it, both filling the box (css .dressed-cat).
export function catHTML(p, cls = '', items = worn(p)) {
  return `<span class="dressed-cat ${cls}"><img src="icons/cat.svg?v=799ddd03e9" alt=""><svg viewBox="0 0 200 200">${outfitSVG(items)}</svg></span>`;
}

// Dress a live cat (CAT_SVG, on the home page and here) in what it has on.
export function dressLive(svg, items) {
  const head = svg?.querySelector('#mc-head')?.firstElementChild;
  if (!head) return;
  svg.querySelectorAll('.outfit').forEach(o => o.remove());
  head.insertAdjacentHTML('beforeend', outfitSVG(items, false));
  const paw = svg.querySelector('#mc-paw');
  if (paw && items.some(i => i.body && !i.over)) paw.insertAdjacentHTML('beforebegin', `<g class="outfit">${onBody(items, false)}</g>`);
  // (After the arm: the front's, then the shoulders' put before it.)
  if (paw && items.some(i => i.top)) paw.insertAdjacentHTML('afterend', `<g class="outfit" data-layer="top">${onTop(items)}</g>`);
  if (paw && items.some(i => i.body && i.over)) paw.insertAdjacentHTML('afterend', `<g class="outfit" data-layer="over">${onBody(items, true)}</g>`);
  if (paw && items.some(i => i.paw && !i.front)) paw.insertAdjacentHTML('beforeend', `<g class="outfit">${inPaw(items, false)}</g>`);
  if (paw && items.some(i => i.paw && i.front)) inFront(svg, paw, 'outfit', inPaw(items, true));
}

// One thing put on a live cat, for a moment (the sill's dress-up, what it
// wanted): on its head, its body, its paw (some, two of those); the
// <g class="costume">s it's in.  (offCat takes them all off again.)
export function onCat(svg, item, before = null) {
  const paw = svg.querySelector('#mc-paw'), head = svg.querySelector('#mc-head')?.firstElementChild;
  const put = (art, place) => {
    if (!art || !paw || !head) return null;
    if (place === 'paw' && item.front) return inFront(svg, paw, 'costume', art);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'costume');
    g.innerHTML = art;
    if (place === 'body' && item.top) {
      // (Over what hangs from the shoulders, on already or put on after.)
      let at = paw;
      while (at.nextElementSibling?.dataset.layer === 'over') at = at.nextElementSibling;
      g.dataset.layer = 'top';
      at.after(g);
    } else if (place === 'body' && item.over) { g.dataset.layer = 'over'; paw.after(g); }
    else if (place === 'body') paw.before(g);
    else if (place === 'paw') paw.append(g);
    else if (before?.parentNode === head) before.before(g);
    else head.append(g);
    return g;
  };
  return [put(item.svg, 'head'), put(item.body, 'body'), put(item.paw, 'paw')].filter(Boolean);
}
export const offCat = svg => svg?.querySelectorAll('.costume').forEach(c => c.remove());

// Put something on (in its spot), or take it off; for the current player.
export function wear(id) {
  const item = ITEM[id];
  if (!item) return;
  store.update(q => { q.outfit = { ...Object.fromEntries(worn(q).map(i => [i.slot, i.id])), [item.slot]: id }; });
}
export function takeOff(slot) {
  store.update(q => { q.outfit = Object.fromEntries(worn(q).filter(i => i.slot !== slot).map(i => [i.slot, i.id])); });
}

// The costumes as a picture of their own (the share pictures draw them over
// the cat): an SVG data URL; catOutfit: the player's, if anything's worn.
export const catOutfit = p => worn(p).length ? outfitURL(worn(p)) : null;
export const outfitURL = items => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${PROP_DEFS}${outfitSVG(items)}</svg>`);

// A thing on its own (the wardrobe's buttons, the done screen's gift):
// drawn as on the cat, then each picture cropped to fit what's in it.
export const itemSVG = i => `<svg class="item-pic" viewBox="0 0 200 200"><g>${outfitSVG([i])}</g></svg>`;
export function fitItems(root) {
  for (const svg of root.querySelectorAll('svg.item-pic')) {
    const b = svg.firstElementChild.getBBox?.();
    if (!b?.width) continue;
    const side = Math.max(b.width, b.height) + 6;
    svg.setAttribute('viewBox', `${(b.x + b.width / 2 - side / 2).toFixed(1)} ${(b.y + b.height / 2 - side / 2).toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}`);
  }
}

// A surprise outfit of what's earned: one thing or two, in different spots
// (two at most: the fun's in the mix, not in everything at once), not what
// it has on.  (Surprise, and the window's shutters, shut.)
function surprise(q) {
  const was = worn(q).map(i => i.id).join(), slots = SLOTS.filter(s => earned(q).some(i => i.slot === s));
  let o = {};
  for (let k = 0; k < 8; k++) {
    o = {};
    const pick = [...slots].sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.6 ? 2 : 1);
    for (const slot of pick) { const can = earned(q).filter(i => i.slot === slot); o[slot] = can[Math.floor(Math.random() * can.length)].id; }
    if (SLOTS.map(s => o[s]).filter(Boolean).join() !== was) break;
  }
  return o;
}

// ---- #/wardrobe ------------------------------------------------------------
// The player's cat, big, in its window (its own: the shutters, shut, dress
// it in a surprise outfit of what's earned), and below it what there is to
// wear, spot by spot.  A tap puts a thing on, and says its word; a tap on
// what's on takes it off.  What's still to come shows as a shadow, with
// the lesson that brings it.

export function renderWardrobe(root, p) {
  const s = p.settings;
  const itemHTML = i => {
    const on = worn(p).includes(i);
    if (!has(p, i)) return `<button class="ward-item locked" data-id="${i.id}">${itemSVG(i)}<small>${tr('Lesson {num}', { num: i.unit + 1 })}</small></button>`;
    return `<button class="ward-item${on ? ' on' : ''}" data-id="${i.id}">${itemSVG(i)}${i.fa ? `<span class="fa" lang="fa" dir="rtl">${roundHe(i.fa)}</span>` : '🎓'}${s.english || !i.fa ? `<small class="en">${esc(i.en)}</small>` : ''}${s.pinglish && i.pg ? `<small class="pg">${esc(i.pg)}</small>` : ''}</button>`;
  };
  root.innerHTML = `
    <h1 class="title">${tr('Wardrobe')}</h1>
    <div class="ward-window"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div></div>
    ${earned(p).length > 1 || canShare() ? `<div class="row center">${earned(p).length > 1 ? `<button class="btn surprise-btn"><span class="dice">🎲</span> ${tr('Surprise')}</button>` : ''}${canShare() ? `<button class="btn share-btn">${shareLabel()}</button>` : ''}</div>` : ''}
    ${earned(p).length ? '' : `<p class="hint center">${tr('Each word you can read brings something new for the cat: the first comes with lesson 1.')}</p>`}
    ${SLOTS.map(slot => `<h2>${SLOT_NAMES[slot]}</h2><div class="ward-items">${ITEMS.filter(i => i.slot === slot).map(itemHTML).join('')}</div>`).join('')}`;
  fitItems(root);
  const cat = $('.mascot-btn', root), svg = $('svg', cat);
  svg.classList.add('idle');
  svg.classList.toggle('glow', skyNow().phase === 'night');
  let pic = null, picT;
  const whose = () => tr('{name}’s cat 🐱', { name: store.current().name });
  const draw = () => { const b = scene(sceneSVG($('.sill', root)), 334, 180, whose()); b.catch(() => {}); return b; };
  // (Again after anything done in the window: the cat slid along the sill,
  // a shutter swung; once it has settled.)
  const redraw = () => {
    pic = null; clearTimeout(picT);
    if (canShare()) picT = setTimeout(() => { if (root.isConnected) pic = draw(); }, 900);
  };
  document.addEventListener('pointerup', redraw); // (the cat may be let go of outside the window)
  const dress = () => {
    dressLive(svg, worn(store.current()));
    redraw();
    for (const b of root.querySelectorAll('.ward-item')) b.classList.toggle('on', worn(store.current()).some(i => i.id === b.dataset.id));
  };
  dress();
  const swat = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    svg.classList.remove('swat'); void svg.getBBox?.(); svg.classList.add('swat');
    setTimeout(() => svg.classList.remove('swat'), 900);
  };
  // The shutters, shut: out it comes in a surprise outfit (surprise, above).
  windowCat(cat, {
    sleepAfter: 30000,
    dress: () => {
      const o = surprise(store.current());
      store.update(x => { x.outfit = o; });
      dress();
      return worn(store.current()); // (said and shown, word by word: sill.js)
    },
    // (What peeks out from behind a shutter, a hint they do something: one of theirs not on.)
    peek: () => { const q = store.current(), can = earned(q).filter(i => !worn(q).includes(i)); return can[Math.floor(Math.random() * can.length)]; },
  });
  // Share: a picture of the window, the cat in it in what it has on (drawn
  // ahead, and again after each change: the share sheet wants it at once).
  const sb = $('.share-btn', root);
  if (sb) sb.onclick = () => share(pic ??= draw(), whose(), sb);
  // Surprise: the cat in a surprise outfit, the dice rolling; and the new
  // things' words over its head, one after the other.
  let tipT;
  const db = $('.surprise-btn', root);
  if (db) db.onclick = () => {
    const o = surprise(store.current());
    store.update(x => { x.outfit = o; });
    cat._wake?.();
    dress();
    swat();
    const dice = $('.dice', db);
    dice.classList.remove('roll'); void dice.offsetWidth; dice.classList.add('roll');
    clearTimeout(tipT);
    const on = worn(store.current()).filter(i => i.fa);
    const tip = k => {
      if (k >= on.length || !root.isConnected) return;
      wordTip($('#mc-head', svg), on[k].fa, on[k].pg, on[k].en, { big: true, life: 2400 });
      tipT = setTimeout(() => tip(k + 1), 2200);
    };
    if (on.length) tipT = setTimeout(() => tip(0), 300); else sound.ding(); // (after the tap's done: a tap anywhere takes a word's tip away, app.js)
  };
  cat.onclick = () => { if (!cat._wake?.()) { swat(); sound.meow({ pitch: 1.1 }); } };
  root.onclick = e => {
    const b = e.target.closest('.ward-item');
    if (!b) return;
    const i = ITEM[b.dataset.id];
    if (b.classList.contains('locked')) { if (i.fa) say(i.fa); return popAt(b, tr('Finish lesson {num} to get this', { num: i.unit + 1 })); } // (its word said: a taste of what's coming)
    if (b.classList.contains('on')) takeOff(i.slot);
    else { wear(i.id); if (i.fa && !say(i.fa)) sound.ding(); }
    cat._wake?.();
    dress();
    swat();
  };
  return () => { document.removeEventListener('pointerup', redraw); clearTimeout(picT); clearTimeout(tipT); }; // (mountGame: when the page is left)
}

// The window and the cat in it, as on screen, as one SVG document (334×180,
// the window's units), for a picture.  The cat at rest (its idle loop's
// first frame: no intro, no swat), where it sits on the sill.
export function sceneSVG(sill) {
  const xml = el => new XMLSerializer().serializeToString(el);
  const [back, front] = sill.querySelectorAll('svg.sill-window');
  const btn = $('.mascot-btn', sill), cat = $('svg', btn).cloneNode(true);
  cat.setAttribute('class', `mascot mascot-svg idle${cat.classList.contains('glow') ? ' glow' : ''}`);
  cat.querySelectorAll('[style]').forEach(e => e.removeAttribute('style')); // (its yarn, held)
  const k = n => (n / 100).toFixed(4), left = parseFloat(btn.style.left) || 27;
  const w = 334 * 0.521;
  for (const [a, v] of [['x', 334 * k(left)], ['y', 180 * 0.076], ['width', w], ['height', w]]) cat.setAttribute(a, v);
  const sized = el => { const e = el.cloneNode(true); e.setAttribute('width', 334); e.setAttribute('height', 180); return xml(e); };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 334 180" width="1336" height="720">${PROP_DEFS}${sized(back)}${xml(cat)}${front ? sized(front) : ''}</svg>`;
}
