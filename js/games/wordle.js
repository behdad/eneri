// Word (واژه): a daily Wordle-style game in Persian.
// Feedback adds a fourth colour: “right sound, wrong letter”.

import { knownLetters, wordsUpTo, WORD_BY_FA } from '../content.js';
import { SOUND_GROUPS } from '../data/letters.js';
import { wordHTML, roundHe } from '../persian.js';
import { promptHTML, letterTip } from '../learn.js';
import { mountKeyboard } from '../keyboard.js';
import { esc, rng, pick, $, toast, howtoAttrs } from '../util.js';
import * as store from '../store.js';
import { celebrate as flair } from '../flair.js';
import * as sound from '../sound.js';
import { tr, trn } from '../i18n.js';
import { goalShare } from '../stats.js';

// Show the how-to box until the player has finished this game once.
function firstTime(p, key) {
  return !Object.values(p.daily ?? {}).some(d => d?.[key]?.done);
}


const TRIES = 6;

function eligible(p) {
  if (p.unitsDone === 0) return [];
  return wordsUpTo(p.unitsDone - 1).filter(w =>
    w.letters.length >= 2 && w.letters.length <= 5 && w.letters.every(l => [...l].length === 1));
}

export function answerFor(p) {
  const pool = eligible(p);
  if (pool.length < 3) return null;
  // Longer words make better puzzles once there are enough of them.
  const good = pool.filter(w => w.letters.length >= 3);
  const rand = rng(`${store.today()}|vazhe|${p.unitsDone}`);
  return pick(good.length >= 5 ? good : pool, rand).fa;
}

function dayState(p) {
  const s = p.daily[store.today()]?.vazhe;
  return !s || WORD_BY_FA[s.answer] ? s ?? null : null; // (a word since taken out of the list: afresh)
}

export function wordleStatus(p) {
  if (eligible(p).length < 3) return { state: 'locked', label: p.unitsDone === 0 ? tr('Finish lesson 1 to play') : tr('Learn a few more letters') };
  const s = dayState(p);
  if (!s || !s.guesses.length) return { state: 'new', label: tr('Play') };
  if (s.done) return { state: 'done', label: s.won ? trn('Solved in {n}', 'Solved in {n}', s.guesses.length) : tr('Better luck tomorrow') };
  return { state: 'started', label: `${s.guesses.length} / ${TRIES}` };
}

function soundAlike(a, b) {
  return SOUND_GROUPS.some(g => g.includes(a) && g.includes(b));
}

// Standard Wordle scoring, plus 'sound' for a same-sound letter in place.
export function score(guess, answer) {
  const res = Array(guess.length).fill('absent');
  const left = {};
  answer.forEach((a, i) => { if (guess[i] !== a) left[a] = (left[a] ?? 0) + 1; });
  guess.forEach((g, i) => { if (g === answer[i]) res[i] = 'correct'; });
  guess.forEach((g, i) => {
    if (res[i] === 'correct') return;
    if (left[g] > 0) { res[i] = 'present'; left[g]--; }
    else if (soundAlike(g, answer[i])) res[i] = 'sound';
  });
  return res;
}

export function renderWordle(root, p) {
  const ans = dayState(p)?.answer ?? answerFor(p);
  if (!ans) {
    root.innerHTML = `<h1 class="title">${tr('Word')} <span class="fa" lang="fa">واژه</span></h1><p class="lead">${tr('Learn a few more letters to unlock this game.')}</p><a class="btn primary" href="#/">${tr('Back to lessons')}</a>`;
    return;
  }
  const w = WORD_BY_FA[ans];
  const answer = w.letters;
  const len = answer.length;
  const known = knownLetters(p.unitsDone);
  const state = dayState(p) ?? { answer: ans, guesses: [], done: false, won: false, hint: false };
  let typed = [];
  let kb;

  const save = () => store.update(q => { (q.daily[store.today()] ??= {}).vazhe = state; });

  root.innerHTML = `
    <h1 class="title">${tr('Word')} <span class="fa" lang="fa">واژه</span></h1>
    <details class="howto" ${howtoAttrs(p, 'vazhe', firstTime(p, 'vazhe'))}>
      <summary>${tr('How to play')}</summary>
      <ol>
        <li>${tr('Guess today’s <b>{len}-letter</b> Persian word in {tries} tries.', { len, tries: TRIES })}</li>
        <li>${tr('Type any {len} letters with the keyboard below (or your computer keyboard), then press <b>Check</b> (or Enter).', { len })}</li>
        <li>${tr('The colors show how close you are. Stuck? <b>Show picture</b> gives a hint.')}</li>
      </ol>
    </details>
    <p class="lead">${tr('Guess the {len}-letter word in {tries} tries.', { len, tries: TRIES })}</p>
    <div class="legend">
      <span><i class="sw correct"></i> ${tr('right letter, right place')}</span>
      <span><i class="sw present"></i> ${tr('in the word, wrong place')}</span>
      <span><i class="sw sound"></i> ${tr('right sound, wrong letter')}</span>
    </div>
    <div class="board" style="--len:${len}"></div>
    <div class="hint-area"></div>
    <div class="end"></div>
    <div class="kb"></div>`;

  const board = $('.board', root);
  // A tap on a checked letter: which letter it is (its name and sound).
  board.addEventListener('click', e => { const c = e.target.closest('.brow.scored .cell[data-l]'); if (c) letterTip(c); });

  // Every key re-renders the board: only the row just checked flips, and
  // only the letter just typed pops.
  let flipRow = -1, popAt = -1;
  function paintBoard() {
    let html = '';
    for (let r = 0; r < TRIES; r++) {
      const g = state.guesses[r];
      const letters = g ?? (r === state.guesses.length && !state.done ? typed : []);
      const sc = g ? score(g, answer) : null;
      html += `<div class="brow ${g ? 'scored' : ''}${r === flipRow ? ' flip' : ''}" dir="rtl">`;
      for (let i = 0; i < len; i++) {
        const isNew = !g && r === state.guesses.length && i === popAt;
        html += `<span class="cell ${sc ? sc[i] : letters[i] ? 'filled' : ''}${isNew ? ' new' : ''}"${sc ? ` data-l="${esc(letters[i])}"` : ''} style="--d:${i}">${letters[i] ? `<span class="fa" lang="fa">${esc(roundHe(letters[i]))}</span>` : ''}</span>`;
      }
      html += `<span class="joined fa" lang="fa">${letters.length ? wordHTML(letters) : ''}</span></div>`;
    }
    board.innerHTML = html;
    flipRow = popAt = -1;
    // Check is outlined while typing, filled once the row is full.
    const check = $('.check-guess', root);
    if (check) check.classList.toggle('primary', typed.length === len);
  }

  function keyStates() {
    const rank = { absent: 0, sound: 1, present: 2, correct: 3 };
    const m = {};
    state.guesses.forEach(g => score(g, answer).forEach((s, i) => {
      const l = g[i];
      if (m[l] === undefined || rank[s] > rank[m[l]]) m[l] = s;
    }));
    // A 'sound' mark is about a position, not the key itself.
    for (const k in m) if (m[k] === 'sound') m[k] = 'absent';
    return m;
  }

  function paintHint() {
    const area = $('.hint-area', root);
    if (state.hint || state.done) {
      // Once the game is over, always show the meaning.
      area.innerHTML = promptHTML(w, { ...p.settings, english: state.done || p.settings.english, pinglish: state.done && p.settings.pinglish });
    } else {
      area.innerHTML = `<button class="btn small show-hint">${tr('💡 Show picture')}</button>`;
      $('.show-hint', area).onclick = () => { state.hint = true; save(); paintHint(); };
    }
    // Check sits right under the board, beside the hint (always in view
    // with the board, unlike the keyboard's bottom row).
    if (!state.done) {
      area.insertAdjacentHTML('beforeend', `<button class="btn small check-guess">${tr('Check ✓')}</button>`);
      $('.check-guess', area).onclick = submit;
      paintBoard();
    }
  }

  function submit() {
    if (state.done) return;
    if (typed.length < len) { toast(tr('The word has {n} letters', { n: len })); board.children[state.guesses.length]?.classList.add('shake'); setTimeout(() => board.children[state.guesses.length]?.classList.remove('shake'), 400); return; }
    state.guesses.push(typed);
    flipRow = state.guesses.length - 1;
    typed = [];
    const won = state.guesses.at(-1).join('') === answer.join('');
    if (won || state.guesses.length >= TRIES) {
      state.done = true;
      state.won = won;
      xpBefore = store.xpToday(store.current());
      store.update(q => {
        store.addXP(q, won ? 5 + 2 * (TRIES - state.guesses.length) : 3);
        store.recordAnswer(q, w.fa, won);
        store.markActive(q);
      });
    }
    save();
    paintBoard();
    kb.setState(keyStates());
    if (state.done) {
      finish();
      if (state.won) {
        // The winning row hops right to left (after its flip), dings, and
        // then the celebration.
        const row = board.children[state.guesses.length - 1], flipped = 500 + (len - 1) * 120;
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!still) {
          setTimeout(() => row?.classList.add('wave'), flipped + 60);
          setTimeout(() => sound.ding(), flipped + 60 + (len - 1) * 90 + 180);
        }
        setTimeout(() => flair({ text: 'آفرین!', sub: tr('Meow! You found the word!') }), still ? 0 : flipped + 60 + (len - 1) * 90 + 600);
      }
    }
  }

  let xpBefore; // (today's XP before this puzzle's, to see if it reached the goal)
  function finish() {
    paintHint();
    const end = $('.end', root);
    end.innerHTML = `
      <p class="result">${state.won ? pick(['<span lang="fa" dir="rtl">آفرین!</span>', tr('Brilliant!'), '<span lang="fa" dir="rtl">عالی!</span>', tr('Well done!')]) : tr('The word was')} <span class="fa big-inline" lang="fa">${esc(roundHe(w.fa))}</span></p>
      <div class="row center"><a class="btn primary" href="#/">${tr('Home')}</a></div>`;
    $('.kb', root).innerHTML = '';
    goalShare(end.lastElementChild, xpBefore);
  }

  paintBoard();
  paintHint();
  if (state.done) { finish(); return; }

  kb = mountKeyboard($('.kb', root), {
    known,
    layout: p.settings.keyboard,
    onKey: l => {
      if (state.done || typed.length >= len) return;
      typed.push(l);
      popAt = typed.length - 1;
      paintBoard();
      // Keep the board's Check button in view while typing.
      $('.check-guess', root)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    onBackspace: () => { typed.pop(); paintBoard(); },
    onEnter: submit,
    enterKey: false,
  });
  kb.setState(keyStates());
  return () => kb.destroy();
}
