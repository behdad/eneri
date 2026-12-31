// Hive (کندو): a daily Spelling Bee-like game.  Seven letters in a
// honeycomb; make words from them, each with the middle one in it (letters
// can repeat).  The words to find are Eneri's own, the ones this player can
// read: "found 3 of 9".  A real word that isn't one of them yet isn't wrong,
// just not counted.  No seven-letter bonus: hardly any of Eneri's words use
// seven different letters.
//
// The letters: the middle one by the day (never ا or آ, which are in
// almost everything), from the letters known that make enough words; then
// the six that, one by one, make the most more (with a little chance in
// it, so a middle letter isn't always the same hive).  The day's puzzle is
// saved when it's first opened, so a lesson done later that day doesn't
// change it.

import { knownLetters, wordsUpTo, WORD_BY_FA } from '../content.js';
import { wordHTML, roundHe } from '../persian.js';
import { PERSIAN_KEYS } from '../keyboard.js';
import { esc, rng, shuffle, $, $$, toast, howtoAttrs } from '../util.js';
import * as store from '../store.js';
import * as sound from '../sound.js';
import { celebrate as flair } from '../flair.js';
import { say } from '../speak.js';
import { tr } from '../i18n.js';
import { goalShare } from '../stats.js';

export const MIN_WORDS = 6;
const UNLOCK = 5; // (lessons done: the first with seven letters, all making enough words; also in 'Finish lesson 5 to play')

function firstTime(p) {
  return !Object.values(p.daily ?? {}).some(d => d?.hive?.found?.length);
}

// The words a hive can have: this player's, single letters each (no
// spaces, no half-spaces), two letters or more.
function pool(p) {
  return wordsUpTo(p.unitsDone - 1)
    .filter(w => w.letters.length >= 2 && w.letters.every(l => [...l].length === 1) && !/[\s\u200c]/.test(w.fa))
    .map(w => ({ fa: w.fa, set: new Set(w.letters) }));
}

const fits = (w, letters, center) => w.set.has(center) && [...w.set].every(l => letters.has(l));

export function makePuzzle(p, day = store.today()) {
  if (p.unitsDone < UNLOCK) return null;
  const words = pool(p), known = [...knownLetters(p.unitsDone)].filter(l => [...l].length === 1);
  const rand = rng(`${day}|hive|${p.unitsDone}`);
  const grow = (center, chance) => {
    const set = new Set([center]);
    while (set.size < 7) {
      const ranked = known.filter(l => !set.has(l))
        .map(l => ({ l, n: words.filter(w => fits(w, new Set([...set, l]), center)).length }))
        .sort((a, b) => b.n - a.n);
      if (!ranked.length) break;
      // (Of the best two, either, if the second is nearly as good.)
      const second = ranked[1] && ranked[1].n >= ranked[0].n * 0.8 && chance() < 0.5;
      set.add((second ? ranked[1] : ranked[0]).l);
    }
    return set;
  };
  const make = (center, chance) => {
    const letters = grow(center, chance);
    const found = words.filter(w => fits(w, letters, center)).map(w => w.fa);
    return letters.size === 7 && found.length >= MIN_WORDS ? { center, letters: [...letters].filter(l => l !== center), words: found } : null;
  };
  // Middle letters that make enough (as greedily as can be).
  const centers = known.filter(l => l !== 'ا' && l !== 'آ' && make(l, () => 1));
  if (!centers.length) return null;
  const center = centers[Math.floor(rand() * centers.length)];
  return make(center, rand) ?? make(center, () => 1);
}

function dayState(p) {
  const s = p.daily[store.today()]?.hive;
  // (Saved with a word since taken out of the list: today's afresh.)
  return s?.words?.every(f => WORD_BY_FA[f]) ? s : null;
}

// Solved with 8 words found (or all, if fewer): a hive can have 17, too
// many to find them all every day.  The rest are there for whoever wants
// them.  (Also in store.js's mergeDaily.)
export const GOAL = 8;
export const goalOf = s => Math.min(GOAL, s.words.length);

export function hiveStatus(p) {
  const s = dayState(p);
  if (s?.done) return { state: 'done', label: s.found.length === s.words.length ? tr('All found!') : tr('Solved · {n} of {total}', { n: s.found.length, total: s.words.length }) };
  if (s?.found?.length) return { state: 'started', label: tr('{n} of {total} found', { n: s.found.length, total: goalOf(s) }) };
  if (!makePuzzle(p)) return { state: 'locked', label: p.unitsDone < UNLOCK ? tr('Finish lesson 5 to play') : tr('Learn a few more letters') };
  return { state: 'new', label: tr('Play') };
}

export function renderHive(root, p) {
  const puzzle = dayState(p) ?? makePuzzle(p);
  if (!puzzle) {
    root.innerHTML = `<h1 class="title">${tr('Hive')} <span class="fa" lang="fa">کندو</span></h1><p class="lead">${tr('Learn a few more letters to unlock this game.')}</p><a class="btn primary" href="#/">${tr('Home')}</a>`;
    return;
  }
  const state = dayState(p) ?? { ...puzzle, found: [], done: false, peek: {} };
  state.peek ??= {};
  const save = () => store.update(q => { (q.daily[store.today()] ??= {}).hive = state; });
  if (!dayState(p)) save(); // (today's letters, kept)
  const goal = goalOf(state);
  const byLetters = new Map(state.words.map(f => [WORD_BY_FA[f].letters.join(''), f]));
  const hiveLetters = new Set([state.center, ...state.letters]);
  const allFound = () => state.found.length === state.words.length;
  let outer = [...state.letters];
  let typed = [];
  let pics = false;
  let xpBefore;

  function wordChip(f, fresh = false) {
    const w = WORD_BY_FA[f];
    return `<button class="hive-word${fresh ? ' new' : ''}" data-fa="${esc(f)}"><span class="fa" lang="fa">${esc(roundHe(f))}</span>${w.pic ? ` ${w.pic}` : ''}<small>${esc(w.en)}</small></button>`;
  }

  // A word still to find: its picture (or meaning), a dash a letter; each
  // tap shows one more letter (the whole word still to be typed in to
  // count).
  function clue(f) {
    const w = WORD_BY_FA[f], k = Math.min(state.peek[f] ?? 0, w.letters.length);
    const shape = `${k ? wordHTML(w.letters.slice(0, k)) : ''} ${'_ '.repeat(w.letters.length - k).trim()}`.trim();
    return `<button class="hive-clue" data-fa="${esc(f)}" title="${tr('Tap for a letter')}">${w.pic ? `<span class="hc-pic">${w.pic}</span>` : `<span class="hc-pic hc-en">${esc(w.en)}</span>`}<span class="hc-shape fa" lang="fa" dir="rtl">${shape}</span></button>`;
  }

  function render(fresh) {
    const left = state.words.filter(f => !state.found.includes(f));
    root.innerHTML = `
      <h1 class="title">${tr('Hive')} <span class="fa" lang="fa">کندو</span></h1>
      <details class="howto" ${howtoAttrs(p, 'hive', firstTime(p))}>
        <summary>${tr('How to play')}</summary>
        <ol>
          <li>${tr('Make words from these letters. <b>Every word uses the middle letter.</b>')}</li>
          <li>${tr('Letters can be used more than once.')}</li>
          <li>${tr('The words to find are the ones you’ve learned in Eneri. Find {n} to solve the hive.', { n: goal })}</li>
          <li>${tr('Stuck? <b>Show pictures</b> of the words still to find, and tap one for a letter.')}</li>
        </ol>
      </details>
      <p class="lead small hive-count">${state.done ? tr('Solved · {n} of {total}', { n: state.found.length, total: state.words.length }) : tr('{n} of {total} found', { n: state.found.length, total: goal })}</p>
      <div class="hive-typed big-word"><span class="fa" lang="fa" dir="rtl">${typed.length ? wordHTML(typed) : ''}</span><span class="caret"></span></div>
      <div class="hive-board" dir="ltr">
        ${[outer.slice(0, 2), [outer[2], state.center, outer[3]], outer.slice(4, 6)].map(row => `<div class="hive-row">${row.map(l =>
          `<button class="hex${l === state.center ? ' center' : ''}" data-l="${esc(l)}" ${allFound() ? 'disabled' : ''}><span class="fa" lang="fa">${esc(roundHe(l))}</span></button>`).join('')}</div>`).join('')}
      </div>
      ${allFound() ? '' : `<div class="row center hive-actions">
        <button class="btn del">${tr('Undo ⌦')}</button>
        <button class="btn shuffle" aria-label="${tr('Shuffle')}">🔀</button>
        <button class="btn primary enter">${tr('Enter')}</button>
      </div>`}
      <div class="hive-found">${state.found.map(f => wordChip(f, f === fresh)).join('')}</div>
      ${!left.length ? '' : `<div class="row center"><button class="btn pics">${pics ? tr('🙈 Hide pictures') : tr('🖼️ Show pictures')}</button></div>
      ${pics ? `<div class="hive-left">${left.map(clue).join('')}</div>` : ''}`}
      <div class="end"></div>`;
    $$('.hex', root).forEach(b => b.onclick = () => add(b.dataset.l));
    $$('.hive-word', root).forEach(b => b.onclick = () => say(b.dataset.fa));
    $$('.hive-clue', root).forEach(b => b.onclick = () => {
      const f = b.dataset.fa;
      state.peek[f] = Math.min(WORD_BY_FA[f].letters.length, (state.peek[f] ?? 0) + 1);
      save();
      render();
    });
    if (!allFound()) {
      $('.del', root).onclick = back;
      $('.enter', root).onclick = enter;
      $('.shuffle', root).onclick = () => { outer = shuffle(outer); render(); };
    }
    $('.btn.pics', root) && ($('.btn.pics', root).onclick = () => { pics = !pics; render(); });
    if (state.done) finish();
  }

  function paintTyped() {
    $('.hive-typed .fa', root).innerHTML = typed.length ? wordHTML(typed) : '';
  }
  function add(l) {
    if (allFound() || typed.length >= 12) return;
    typed.push(l);
    paintTyped();
  }
  function back() { typed.pop(); paintTyped(); }
  function nope(msg) {
    toast(msg);
    const t = $('.hive-typed', root);
    t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
    setTimeout(() => { typed = []; paintTyped(); }, 500);
  }

  function enter() {
    if (allFound() || !typed.length) return;
    const f = byLetters.get(typed.join(''));
    if (typed.length < 2) return nope(tr('Too short'));
    if (!typed.includes(state.center)) return nope(tr('Every word uses the middle letter, {l}', { l: state.center }));
    if (f && state.found.includes(f)) return nope(tr('Already found'));
    if (!f) return nope(tr('Not one of Eneri’s words yet'));
    // Found: a little XP, the word practised, said; more at the goal, and
    // at the last word.
    xpBefore = store.xpToday(store.current());
    state.found.push(f);
    typed = [];
    const solved = !state.done && state.found.length >= goal;
    if (solved) state.done = true;
    store.update(q => {
      store.addXP(q, 2 + (solved ? 5 : 0) + (allFound() && state.words.length > goal ? 5 : 0));
      store.recordAnswer(q, f, true);
      store.markActive(q);
    });
    save();
    sound.ding();
    say(f);
    render(f);
    if (allFound() && (solved || state.words.length > goal)) flair({ text: 'آفرین!', sub: tr('Meow! Every word in the hive!') });
    else if (solved) flair({ text: 'آفرین!', sub: tr('Meow! The hive is solved!') });
  }

  function finish() {
    const end = $('.end', root);
    end.innerHTML = `
      <p class="result">${allFound() ? tr('All found!') : tr('Solved! The rest are there if you want them.')}</p>
      <div class="row center"><a class="btn primary" href="#/">${tr('Home')}</a></div>`;
    goalShare(end.lastElementChild, xpBefore);
  }

  // Physical keys: the hive's letters, Backspace, Enter.
  const onKey = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || allFound()) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === 'Backspace') { e.preventDefault(); back(); return; }
    if (e.key === 'Enter') { e.preventDefault(); enter(); return; }
    const pair = PERSIAN_KEYS[e.code], ch = pair && ((e.shiftKey && pair[1]) || pair[0]);
    if (ch && hiveLetters.has(ch)) { e.preventDefault(); add(ch); }
  };
  document.addEventListener('keydown', onKey);
  render();
  return () => document.removeEventListener('keydown', onKey);
}
