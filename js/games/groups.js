// Groups (دسته): a daily Connections-style game.  Sixteen words, four
// hidden groups: by meaning (animals, food…) or by letters (starts with ب…).

import { CATEGORIES } from '../data/categories.js';
import { LETTERS } from '../data/letters.js';
import { knownLetters, wordsUpTo, WORD_BY_FA } from '../content.js';
import { roundHe } from '../persian.js';
import { esc, rng, shuffle, $, $$, toast, howtoAttrs } from '../util.js';
import * as store from '../store.js';
import { celebrate as flair } from '../flair.js';
import { tr, trn } from '../i18n.js';
import { goalShare } from '../stats.js';

// Show the how-to box until the player has finished this game once.
function firstTime(p, key) {
  return !Object.values(p.daily ?? {}).some(d => d?.[key]?.done);
}


const MISTAKES = 4;

function first(w) { return [...w.letters[0]][0]; }
function last(w) { return [...w.letters.at(-1)][0]; }

// All candidate groups for a profile, each { id, en, fa, emoji, words:Set }.
function candidateGroups(p) {
  const pool = wordsUpTo(p.unitsDone - 1);
  const have = new Set(pool.map(w => w.fa));
  const groups = [];
  for (const c of CATEGORIES) {
    const words = c.words.filter(f => have.has(f));
    if (words.length >= 4) groups.push({ id: c.key, en: c.en, fa: c.fa, emoji: c.emoji, kind: 'meaning', words: new Set(words) });
  }
  for (const l of knownLetters(p.unitsDone)) {
    if (l === 'ا' || LETTERS[l].join === 'U') continue;
    const starts = pool.filter(w => first(w) === l).map(w => w.fa);
    if (starts.length >= 4) groups.push({ id: 'start-' + l, en: tr('Start with {l}', { l }), fa: `اول ${l}`, emoji: '🔤', kind: 'letter', letter: l, words: new Set(starts) });
    const ends = pool.filter(w => last(w) === l && w.letters.length > 1).map(w => w.fa);
    if (ends.length >= 4) groups.push({ id: 'end-' + l, en: tr('End with {l}', { l }), fa: `آخر ${l}`, emoji: '🔚', kind: 'letter', letter: l, words: new Set(ends) });
  }
  return groups;
}

// Pick 4 groups and 4 words each, so that every word belongs to exactly one
// of the chosen groups.
export function makePuzzle(p) {
  if (p.unitsDone === 0) return null;
  const all = candidateGroups(p);
  const rand = rng(`${store.today()}|groups|${p.unitsDone}`);
  for (let attempt = 0; attempt < 200; attempt++) {
    const meaning = shuffle(all.filter(g => g.kind === 'meaning'), rand);
    const letter = shuffle(all.filter(g => g.kind === 'letter'), rand);
    // Prefer three meaning groups and one letter group.
    const nLetter = meaning.length >= 3 && letter.length ? 1 : Math.min(letter.length, 4 - Math.min(meaning.length, 4));
    const chosen = [...meaning.slice(0, 4 - nLetter), ...letter.slice(0, nLetter)];
    if (chosen.length < 4) return null;
    if (new Set(chosen.filter(g => g.letter).map(g => g.letter)).size < chosen.filter(g => g.letter).length) continue;
    const picks = [];
    let ok = true;
    for (const g of chosen) {
      const others = chosen.filter(o => o !== g);
      const own = [...g.words].filter(f => !others.some(o => o.words.has(f)) && !picks.some(pk => pk.words.includes(f)));
      if (own.length < 4) { ok = false; break; }
      picks.push({ id: g.id, words: shuffle(own, rand).slice(0, 4) });
    }
    if (ok) return picks;
  }
  return null;
}

function groupInfo(id) {
  const c = CATEGORIES.find(c => c.key === id);
  if (c) return { en: c.en, fa: c.fa, emoji: c.emoji };
  const [kind, l] = id.split('-');
  return kind === 'start'
    ? { en: tr('Start with {l}', { l }), fa: `اولش ${l}`, emoji: '🔤' }
    : { en: tr('End with {l}', { l }), fa: `آخرش ${l}`, emoji: '🔚' };
}

function dayState(p) {
  const s = p.daily[store.today()]?.groups;
  // (Saved with a word since taken out of the list: today's puzzle afresh.)
  return s?.puzzle?.every(g => g.words.every(f => WORD_BY_FA[f])) ? s : null;
}

export function groupsStatus(p) {
  const s = dayState(p);
  if (s?.done) return { state: 'done', label: s.won ? trn('Solved · {n} mistake', 'Solved · {n} mistakes', s.mistakes) : tr('Better luck tomorrow') };
  if (s) return { state: 'started', label: tr('{n} / 4 groups', { n: s.solved.length }) };
  if (!makePuzzle(p)) return { state: 'locked', label: tr('Learn a few more letters') };
  return { state: 'new', label: tr('Play') };
}

export function renderGroups(root, p) {
  const puzzle = dayState(p)?.puzzle ?? makePuzzle(p);
  if (!puzzle) {
    root.innerHTML = `<h1 class="title">${tr('Groups')} <span class="fa" lang="fa">دسته</span></h1><p class="lead">${tr('Learn a few more letters to unlock this game.')}</p><a class="btn primary" href="#/">${tr('Back to lessons')}</a>`;
    return;
  }
  const st = p.settings;
  const state = dayState(p) ?? { puzzle, solved: [], guesses: [], mistakes: 0, done: false, won: false };
  let order = shuffle(puzzle.flatMap(g => g.words));
  let sel = new Set();
  const save = () => store.update(q => { (q.daily[store.today()] ??= {}).groups = state; });
  const groupOf = f => puzzle.findIndex(g => g.words.includes(f));

  let pics = false;
  // Groups solved since the last render: only they pop in (every tap
  // re-renders the board).
  let fresh = new Set();

  function kinds() {
    const m = puzzle.filter(g => CATEGORIES.some(c => c.key === g.id)).length;
    const l = puzzle.length - m;
    return [m && trn('{n} group by meaning', '{n} groups by meaning', m), l && trn('{n} group by letters', '{n} groups by letters', l)].filter(Boolean).join(', ') + '.';
  }

  function render() {
    const remaining = order.filter(f => !state.solved.includes(groupOf(f)));
    root.innerHTML = `
      <h1 class="title">${tr('Groups')} <span class="fa" lang="fa">دسته</span></h1>
      <details class="howto" ${howtoAttrs(p, 'groups', firstTime(p, 'groups'))}>
        <summary>${tr('How to play')}</summary>
        <ol>
          <li>${tr('These 16 words make <b>4 secret groups</b> of 4.')}</li>
          <li>${tr('Tap <b>4 words</b> you think belong together, then press <b>Submit</b>.')}</li>
          <li>${tr('A group shares a <b>meaning</b> (like 🐾 animals or 🎨 colors) or a <b>letter</b> (like all starting with ن).')}</li>
          <li>${tr('“One away” means 3 of your 4 were right. You can make 4 mistakes.')}</li>
        </ol>
      </details>
      <p class="lead small">${tr('Today: {kinds}', { kinds: kinds() })}</p>
      <div class="groups-board">
        ${state.solved.map(gi => solvedRow(gi, fresh.has(gi))).join('')}
        <div class="groups-grid" dir="rtl">
          ${remaining.map(f => {
            const w = WORD_BY_FA[f];
            return `<button class="gtile ${sel.has(f) ? 'on' : ''}" data-f="${esc(f)}"><span class="fa" lang="fa">${esc(roundHe(f))}</span>${pics && w?.pic ? `<span class="gpic">${w.pic}</span>` : ''}${pics && !w?.pic && st.english ? `<small class="gen">${esc(w.en)}</small>` : ''}</button>`;
          }).join('')}
        </div>
      </div>
      ${state.done ? '' : `
      <div class="mistakes">${tr('{n} of 4 selected · Mistakes left: {dots}', { n: sel.size, dots: '●'.repeat(MISTAKES - state.mistakes) + '○'.repeat(state.mistakes) })}</div>
      <div class="row center">
        <button class="btn pics">${pics ? tr('🙈 Hide pictures') : tr('🖼️ Show pictures')}</button>
        <button class="btn shuffle">${tr('Shuffle')}</button>
        <button class="btn clear" ${sel.size ? '' : 'disabled'}>${tr('Deselect')}</button>
        <button class="btn primary submit" ${sel.size === 4 ? '' : 'disabled'}>${tr('Submit')}</button>
      </div>`}
      <div class="end"></div>`;
    fresh = new Set();
    $$('.gtile', root).forEach(b => b.onclick = () => {
      if (state.done) return;
      const f = b.dataset.f;
      if (sel.has(f)) sel.delete(f);
      else if (sel.size < 4) sel.add(f);
      render();
    });
    if (!state.done) {
      $('.shuffle', root).onclick = () => { order = shuffle(order); render(); };
      $('.btn.pics', root).onclick = () => { pics = !pics; render(); };
      $('.clear', root).onclick = () => { sel.clear(); render(); };
      $('.submit', root).onclick = submit;
    } else finish();
  }

  function solvedRow(gi, isNew) {
    const g = puzzle[gi];
    const info = groupInfo(g.id);
    // Found: green (it's right, and all of it).  Shown when the mistakes
    // ran out: grey, the answer, not a win.
    const found = state.guesses.some(gs => gs.length === 4 && gs.every(x => x === gi));
    return `<div class="solved ${found ? 'found' : 'shown'}${isNew ? ' new' : ''}">
      <div class="solved-name">${info.emoji} <span class="fa" lang="fa">${esc(roundHe(info.fa))}</span> · ${esc(info.en)}</div>
      <div class="solved-words">${g.words.map(f => {
        const w = WORD_BY_FA[f];
        return `<span class="sw-word"><span class="fa" lang="fa">${esc(roundHe(f))}</span>${w?.pic ? ` ${w.pic}` : ''}${w ? ` <small>${esc(w.en)}</small>` : ''}</span>`;
      }).join('')}</div>
    </div>`;
  }

  function submit() {
    const picked = [...sel];
    const gis = picked.map(groupOf);
    state.guesses.push(gis);
    const counts = {};
    gis.forEach(g => { counts[g] = (counts[g] ?? 0) + 1; });
    const best = Math.max(...Object.values(counts));
    if (best === 4) {
      state.solved.push(gis[0]);
      fresh.add(gis[0]);
      picked.forEach(f => store.update(q => store.recordAnswer(q, f, true)));
      sel.clear();
      if (state.solved.length === 4) end(true);
    } else {
      state.mistakes++;
      toast(best === 3 ? tr('One away!') : tr('Not a group'));
      $$('.gtile.on', root).forEach(b => b.classList.add('shake'));
      if (state.mistakes >= MISTAKES) {
        // Reveal the rest.
        puzzle.forEach((_, gi) => { if (!state.solved.includes(gi)) { state.solved.push(gi); fresh.add(gi); } });
        end(false);
      }
    }
    save();
    setTimeout(render, best === 4 ? 0 : 400);
  }

  let xpBefore; // (today's XP before this puzzle's, to see if it reached the goal)
  function end(won) {
    state.done = true;
    state.won = won;
    xpBefore = store.xpToday(store.current());
    store.update(q => { store.addXP(q, won ? 10 + 2 * (MISTAKES - state.mistakes) : 3); store.markActive(q); });
    if (won) flair({ text: 'آفرین!', sub: tr('Meow! All four groups!') });
  }

  function finish() {
    const end = $('.end', root);
    end.innerHTML = `
      <p class="result">${state.won ? (state.mistakes ? tr('Solved!') : tr('Perfect!')) : tr('Here are the groups.')}</p>
      <div class="row center"><a class="btn primary" href="#/">${tr('Home')}</a></div>`;
    goalShare(end.lastElementChild, xpBefore);
  }

  render();
}
