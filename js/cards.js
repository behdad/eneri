// Flashcards: flip through known words (or letters), weakest first.
// Self-graded: "Again" puts the card back a few places, "Got it" retires it
// for this session.  Both update the word's strength.  Never the same card
// twice in a row: the last one left, graded "Again", has one already got
// come before it.

import { UNITS, LETTERS, SOUND_GROUPS } from './data/letters.js';
import { wordsUpTo, vowelsOn, shown, shownLetters } from './content.js';
import { forms, wordHTML, roundHe } from './persian.js';
import { esc, shuffle, $, $$ } from './util.js';
import * as store from './store.js';
import { tr } from './i18n.js';
import { say, prefetch } from './speak.js';

const SESSION = 20;

function deckFor(p, kind) {
  if (kind === 'letters') {
    return UNITS.slice(0, Math.max(1, p.unitsDone)).flatMap(u => u.letters)
      .map(l => ({ kind: 'letter', id: 'letter:' + l, l }));
  }
  const pool = wordsUpTo(Math.max(0, p.unitsDone - 1));
  return pool
    .map(w => ({ kind: 'word', id: w.fa, w, s: store.strength(p, w.fa) + Math.random() * 1.5 }))
    .sort((a, b) => a.s - b.s);
}

const HINT_FRONT = tr('Think of the answer, then tap the card to flip it. ');
const HINT_BACK = tr('Did you know it? Swipe right if you did, left to see it again. ');
// The name of a letter form, as shown under it (the keys are forms()'s).
const FORM_NAME = { isolated: tr('isolated'), initial: tr('initial'), medial: tr('medial'), final: tr('final') };

export function renderCards(root, p) {
  const st = p.settings;
  let kind = 'words', reverse = false;
  let queue = [], flipped = false, seen = 0, got = 0;
  let gone = [], last = null; // the cards retired; the last one graded

  function start() {
    const deck = deckFor(p, kind);
    queue = (kind === 'letters' ? shuffle(deck) : deck).slice(0, SESSION);
    if (reverse && kind === 'words') queue = queue.filter(c => c.w.clue || st.english);
    if (queue.length > 1 && queue[0].id === last) queue.push(queue.shift()); // (Another round)
    seen = 0; got = 0; flipped = false; gone = [];
    if (kind === 'words') prefetch(queue.map(c => c.w.fa));
    render();
  }

  function front(c) {
    if (c.kind === 'letter') {
      if (reverse) return `<div class="card-hint">${tr('Which letter says…')}</div><div class="pg huge">${esc(LETTERS[c.l].sound)}</div><div class="hint">${esc(LETTERS[c.l].pg)}</div>`;
      return `<div class="fa huge on-line" lang="fa">${esc(roundHe(c.l))}</div>`;
    }
    const w = c.w;
    if (reverse) {
      return `${w.emoji ? `<div class="emoji huge">${w.emoji}</div>` : ''}${st.english || !w.emoji ? `<div class="en big">${esc(w.en)}</div>` : ''}`;
    }
    return `<div class="fa huge" lang="fa">${esc(roundHe(shown(w, vowelsOn(p))))}</div>`;
  }

  function back(c) {
    if (c.kind === 'letter') {
      const info = LETTERS[c.l];
      const f = forms(c.l);
      return `
        <div class="fa huge on-line" lang="fa">${esc(roundHe(c.l))}</div>
        <div class="lname">${tr('name: {name}', { name: `<span class="fa" lang="fa">${esc(roundHe(info.name))}</span> <i class="pg">${esc(info.pg)}</i>` })} · ${tr('says <b>{sound}</b>', { sound: esc(info.sound) })}</div>
        ${reverse && SOUND_GROUPS.some(g => g.includes(c.l)) ? `<div class="hint">${tr('Same sound: {letters}', { letters: SOUND_GROUPS.find(g => g.includes(c.l)).map(x => `<span class="fa" lang="fa">${esc(roundHe(x))}</span>`).join(' ') })}</div>` : ''}
        <div class="intro-forms" ${Object.keys(f).length < 1 ? 'hidden' : ''}>${['final', 'medial', 'initial', 'isolated'].filter(x => f[x]).map(x => `<div><span class="fa form">${esc(roundHe(f[x]))}</span><small>${FORM_NAME[x]}</small></div>`).join('')}</div>`;
    }
    const w = c.w;
    return `
      <div class="fa big" lang="fa">${wordHTML(shownLetters(w, vowelsOn(p)))}</div>
      ${w.pic ? `<div class="emoji big">${w.pic}</div>` : ''}
      <div class="en">${esc(w.en)}</div>
      ${st.pinglish ? `<div class="pg">${esc(w.pg)}</div>` : ''}`;
  }

  function render() {
    const c = queue[0];
    root.innerHTML = `
      <h1 class="title">${tr('Flashcards')} <span class="fa" lang="fa">کارت‌ها</span></h1>
      <div class="row center card-opts">
        <div class="seg">
          <button class="segb ${kind === 'words' ? 'on' : ''}" data-kind="words">${tr('Words')}</button>
          <button class="segb ${kind === 'letters' ? 'on' : ''}" data-kind="letters">${tr('Letters')}</button>
        </div>
        <div class="seg">
          <button class="segb ${!reverse ? 'on' : ''}" data-rev="0">${kind === 'words' ? tr('Persian first') : tr('Letter first')}</button>
          <button class="segb ${reverse ? 'on' : ''}" data-rev="1">${kind === 'words' ? tr('Picture first') : tr('Sound first')}</button>
        </div>
      </div>
      ${c ? `
        <div class="flash ${flipped ? 'flipped' : ''}" tabindex="0">
          <div class="flash-inner">
            <div class="flash-face flash-front">${front(c)}</div>
            <div class="flash-face flash-back">${back(c)}</div>
          </div>
        </div>
        <p class="hint">${flipped ? HINT_BACK : HINT_FRONT}<span class="count">${tr('{learned} learned · {left} to go', { learned: got, left: queue.length })}</span></p>
        <div class="row center grade" ${flipped ? '' : 'hidden'}>
          <button class="btn again">${tr('↺ Again')}</button>
          <button class="btn primary good">${tr('✓ Got it')}</button>
        </div>`
      : `<div class="done-screen">
          ${store.isBoring() ? '' : '<img class="mascot bounce" src="icons/cat.svg?v=799ddd03e9" alt="" width="120" height="120">'}
          <p class="lead">${tr('Deck done: {got} of {seen} on the first try.', { got, seen })}</p>
          <div class="row center"><button class="btn primary again-deck">${tr('Another round')}</button><a class="btn" href="#/">${tr('Home')}</a></div>
        </div>`}`;
    $$('.segb[data-kind]', root).forEach(b => b.onclick = () => { kind = b.dataset.kind; start(); });
    $$('.segb[data-rev]', root).forEach(b => b.onclick = () => { reverse = b.dataset.rev === '1'; start(); });
    $('.again-deck', root)?.addEventListener('click', start);
    const card = $('.flash', root);
    if (!card) return;
    swipeable(card);
    $('.again', root).onclick = () => grade(false);
    $('.good', root).onclick = () => grade(true);
  }

  // Flip in place so the 3D turn animates.
  function flip() {
    flipped = !flipped;
    $('.flash', root)?.classList.toggle('flipped', flipped);
    const g = $('.grade', root);
    if (g) g.hidden = !flipped;
    const h = $('.hint', root);
    if (h) h.firstChild.textContent = flipped ? HINT_BACK : HINT_FRONT;
    // Turned over, a word says itself.
    if (flipped && queue[0]?.w) say(queue[0].w.fa);
  }

  // Drag the card sideways: once it's flipped, past a little way it flies
  // off, right for Got it, left for Again (tinted green / orange as it
  // goes); before it's flipped, a swipe just flips it.  A tap flips too.
  function swipeable(card) {
    let x0 = null, dx = 0, moved = false;
    card.style.touchAction = 'pan-y';
    const set = d => {
      card.style.transform = d ? `translateX(${d}px) rotate(${d / 18}deg)` : '';
      card.dataset.swipe = flipped && Math.abs(d) > 40 ? (d > 0 ? 'good' : 'again') : '';
    };
    card.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; moved = false; card.style.transition = 'none'; });
    card.addEventListener('pointermove', e => {
      if (x0 == null || (e.pointerType === 'mouse' && !e.buttons)) return;
      dx = e.clientX - x0;
      if (Math.abs(dx) > 6) { moved = true; try { card.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } }
      if (moved) set(dx);
    });
    const end = () => {
      if (x0 == null) return;
      x0 = null;
      card.style.transition = '';
      if (!moved) return;
      if (Math.abs(dx) < 90) return set(0);
      if (!flipped) { set(0); return flip(); }
      const ok = dx > 0;
      card.style.transition = 'transform .25s ease-in, opacity .25s';
      card.style.transform = `translateX(${ok ? innerWidth : -innerWidth}px) rotate(${ok ? 25 : -25}deg)`;
      card.style.opacity = '0';
      setTimeout(() => grade(ok), 220);
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
    card.onclick = () => { if (moved) { moved = false; return; } flip(); };
  }

  function grade(ok) {
    const c = queue.shift();
    if (!c.tried) seen++;
    if (c.kind === 'word') store.update(q => store.recordAnswer(q, c.w.fa, ok));
    last = c.id;
    if (ok) { if (!c.tried) got++; gone.push(c); }
    else {
      c.tried = true;
      if (!queue.length && gone.length) queue.push({ ...gone.shift(), tried: true });
      queue.splice(Math.min(3, queue.length), 0, c);
    }
    flipped = false;
    if (!queue.length) store.update(q => { store.addXP(q, 5); store.markActive(q); });
    render();
  }

  // Keyboard: space/enter flips, 1 = again, 2 = got it.
  root._keyHandler = e => {
    if (!queue.length) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
    else if (flipped && (e.key === '1' || e.key === 'ArrowLeft')) grade(false);
    else if (flipped && (e.key === '2' || e.key === 'ArrowRight')) grade(true);
  };

  start();
}
