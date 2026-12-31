// Dots (نقطه): put the dots back on dotless words.  Daily, 5 words.

import { knownLetters, wordsUpTo, WORD_BY_FA } from '../content.js';
import { dotSlots, wordHTML, connects, TATWEEL, roundHe } from '../persian.js';
import { fitPickBox, pickLetters, promptHTML } from '../learn.js';
import { esc, rng, shuffle, $, $$, toast, howtoAttrs } from '../util.js';
import * as store from '../store.js';
import { celebrate as flair } from '../flair.js';
import { tr } from '../i18n.js';
import { goalShare } from '../stats.js';

// Show the how-to box until the player has finished this game once.
function firstTime(p, key) {
  return !Object.values(p.daily ?? {}).some(d => d?.[key]?.done);
}


const COUNT = 5;

export function puzzle(p) {
  if (p.unitsDone === 0) return null;
  const known = knownLetters(p.unitsDone);
  const pool = wordsUpTo(p.unitsDone - 1)
    .filter(w => w.letters.length >= 2)
    .map(w => ({ w, slots: dotSlots(w.letters, known) }))
    // At least one letter must need dots, so pressing Check alone never wins.
    .filter(x => x.slots.some(sl => sl && sl.options[0] !== sl.answer));
  if (!pool.length) return null;
  const rand = rng(`${store.today()}|dots|${p.unitsDone}`);
  // Prefer words with pictures, then fill up with the rest.
  const withPic = shuffle(pool.filter(x => x.w.emoji), rand);
  const rest = shuffle(pool.filter(x => !x.w.emoji), rand);
  return [...withPic, ...rest].slice(0, COUNT).map(x => x.w.fa);
}

function dayState(p) {
  const d = p.daily[store.today()] ?? {};
  // (Saved with a word since taken out of the list: today's puzzle afresh.)
  return d.dots?.words?.every(f => WORD_BY_FA[f]) ? d.dots : null;
}

export function dotsStatus(p) {
  if (p.unitsDone === 0) return { state: 'locked', label: tr('Finish lesson 1 to play') };
  const s = dayState(p);
  if (!s) return { state: 'new', label: tr('Play') };
  if (s.done) return { state: 'done', label: `${s.tries.some(t => t > 0) ? tr('Solved') : tr('Done')} · ${s.tries.map(emojiFor).join('')}` };
  return { state: 'started', label: `${s.tries.length} / ${s.words.length}` };
}

// Tries per word; 0 = gave up and was shown (🔵).
function emojiFor(t) {
  return t === 0 ? '🔵' : t <= 1 ? '🟢' : t === 2 ? '🟡' : '🟠';
}

export function renderDots(root, p) {
  const words = dayState(p)?.words ?? puzzle(p);
  if (!words) {
    root.innerHTML = `<h1 class="title">${tr('Dots')} <span class="fa" lang="fa">نقطه</span></h1><p class="lead">${tr('Finish your first lesson to unlock today’s puzzle.')}</p><a class="btn primary" href="#/lesson/1">${tr('Start lesson 1')}</a>`;
    return;
  }
  const known = knownLetters(p.unitsDone);
  let state = dayState(p) ?? { words, tries: [], done: false };
  const save = () => store.update(q => {
    (q.daily[store.today()] ??= {}).dots = state;
  });

  let tries = 0;
  let choice = [];
  let selected = -1;

  // A tap on the dot of a word already played (here or on the results)
  // goes back to that word, to try again: just for practice, the day's
  // score stays.  Continue then goes back to where you were.
  const pips = (cur, big = false) => `<div class="dots-progress${big ? ' big' : ''}">${state.words.map((_, i) => i < state.tries.length
    ? `<button class="pip${i === cur ? ' cur' : ''}" data-i="${i}">${emojiFor(state.tries[i])}</button>`
    : `<span class="pip${i === cur ? ' cur' : ''}">⚪</span>`).join('')}</div>`;
  const wirePips = () => $$('.dots-progress button.pip', root).forEach(b => b.onclick = () => { show(+b.dataset.i); window.scrollTo({ top: 0 }); });
  let again = false;

  function show(at) {
    again = at !== undefined && at < state.tries.length;
    if (!again && (state.done || state.tries.length >= state.words.length)) return finish();
    const idx = again ? at : state.tries.length;
    const w = WORD_BY_FA[state.words[idx]];
    const slots = dotSlots(w.letters, known);
    choice = slots.map(s => (s ? 0 : null));
    tries = 0;
    selected = slots.findIndex(Boolean);
    root.innerHTML = `
      <h1 class="title">${tr('Dots')} <span class="fa" lang="fa">نقطه</span></h1>
      <details class="howto" ${howtoAttrs(p, 'dots', firstTime(p, 'dots'))}>
        <summary>${tr('How to play')}</summary>
        <ol>
          <li>${tr('Each word has lost its dots. The picture tells you which word it is.')}</li>
          <li>${tr('Tap a letter in a <b>dashed box</b>, then choose the right dots for it below.')}</li>
          <li>${tr('Press <b>Check</b>. 🟢 = right first time, 🟡 = second try, 🟠 = more, 🔵 = you asked to be shown.')}</li>
        </ol>
      </details>
      <p class="lead">${tr('Word {n} of {total}', { n: idx + 1, total: state.words.length })}</p>
      ${promptHTML(w, { ...p.settings, pinglish: false })}
      <div class="big-word dots-word"><span class="fa" lang="fa" dir="rtl"></span></div>
      <div class="picker" dir="rtl"></div>
      <div class="row center"><button class="btn primary check">${tr('Check')}</button><button class="btn show-me" hidden>${tr('Show me')}</button></div>
      ${pips(idx)}`;
    wirePips();
    paint(w, slots);
    $('.check', root).onclick = () => check(w, slots);
    $('.show-me', root).onclick = () => showMe(w, slots);
  }

  // Stuck: put the right dots on (in blue), count it as shown, and wait
  // for Next so there's time to look.
  function showMe(w, slots) {
    slots.forEach((sl, i) => { if (sl) choice[i] = sl.options.indexOf(sl.answer); });
    selected = -1;
    const marks = {};
    slots.forEach((sl, i) => { if (sl) marks[i] = 'shown'; });
    paint(w, slots, marks);
    if (!again) {
      store.update(q => store.recordAnswer(q, w.fa, false));
      state.tries.push(0);
      save();
    }
    $('.show-me', root).remove();
    const next = $('.check', root);
    next.textContent = again ? tr('Continue') : state.tries.length < state.words.length ? tr('Next word') : tr('Done');
    next.onclick = () => show();
    next.focus();
  }

  function current(w, slots) {
    return w.letters.map((l, i) => (slots[i] ? slots[i].options[choice[i]] : l));
  }

  function paint(w, slots, marks = {}) {
    const letters = current(w, slots);
    $('.dots-word .fa', root).innerHTML = wordHTML(letters, {
      cls: i => [slots[i] ? 'dslot' : '', i === selected ? 'sel' : '', marks[i] ?? ''].join(' '),
      attrs: i => (slots[i] ? `data-i="${i}" tabindex="0"` : ''),
    });
    // A tap anywhere on the word picks the nearest dotless letter (they're
    // only as wide as their glyphs); with a mouse, it shows which.
    const faEl = $('.dots-word .fa', root);
    faEl._pick = i => { selected = i; paint(w, slots); };
    delete faEl.dataset.inked; fitPickBox(faEl); // (the word may have changed: measure its boxes again)
    if (!faEl._picking) { faEl._picking = true; pickLetters(faEl, '.dslot', s => faEl._pick(+s.dataset.i), $('.dots-word', root)); }
    $$('.dots-word .dslot', root).forEach(s => {
      s.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); faEl._pick(+s.dataset.i); } };
    });
    const picker = $('.picker', root);
    if (selected >= 0 && slots[selected]) {
      // Show each choice in the same joined form it takes in the word.
      const i = selected;
      const r = i > 0 && connects(letters[i - 1], letters[i]) ? TATWEEL : '';
      const l = i < letters.length - 1 && connects(letters[i], letters[i + 1]) ? TATWEEL : '';
      picker.innerHTML = slots[i].options.map((o, k) =>
        `<button class="tile ${k === choice[i] ? 'on' : ''}" data-k="${k}"><span class="fa" lang="fa">${r}${esc(o)}${l}</span></button>`).join('');
      $$('.tile', picker).forEach(b => b.onclick = () => {
        choice[selected] = +b.dataset.k;
        // Move on to the next slot to keep the flow quick.
        const nextSlot = slots.findIndex((s, i) => s && i > selected);
        if (nextSlot >= 0) selected = nextSlot;
        paint(w, slots);
      });
    } else picker.innerHTML = '';
  }

  function check(w, slots) {
    tries++;
    const letters = current(w, slots);
    const marks = {};
    let ok = true;
    letters.forEach((l, i) => {
      if (!slots[i]) return;
      if (l === slots[i].answer) marks[i] = 'good';
      else { marks[i] = 'bad'; ok = false; }
    });
    paint(w, slots, marks);
    if (ok && again) {
      // (Practice: nothing recorded; Continue when ready.)
      $('.show-me', root).remove();
      toast(tries === 1 ? tr('Perfect!') : tr('Got it!'));
      const next = $('.check', root);
      next.textContent = tr('Continue');
      next.onclick = () => show();
    } else if (ok) {
      store.update(q => store.recordAnswer(q, w.fa, tries === 1));
      state.tries.push(tries);
      save();
      $('.check', root).disabled = true;
      toast(tries === 1 ? tr('Perfect!') : tr('Got it!'));
      setTimeout(() => show(), 900);
    } else {
      // Only reveal which letters are wrong after a second try.
      if (tries < 2) paint(w, slots);
      $('.show-me', root).hidden = false;
      toast(tries < 2 ? tr('Not yet, try again') : tr('The red letters need different dots'));
    }
  }

  function finish() {
    // Words shown (Show me) don't count as found: 2 XP per word found, and
    // the cheer only when there's something to cheer.
    const found = state.tries.filter(t => t > 0).length;
    let xpBefore; // (today's XP before this puzzle's, to see if it reached the goal)
    if (!state.done) {
      xpBefore = store.xpToday(store.current());
      state.done = true;
      save();
      store.update(q => { store.addXP(q, 2 * found); store.markActive(q); });
      if (found === state.words.length) flair({ text: 'آفرین!', sub: tr('Meow! All dots found!') });
      else if (found) flair({ text: 'آفرین!', sub: tr('Meow! You found {found} of {total}!', { found, total: state.words.length }) });
    }
    root.innerHTML = `
      <h1 class="title">${tr('Dots')} <span class="fa" lang="fa">نقطه</span></h1>
      <p class="lead">${found ? tr('All done for today!') : tr('Here are today’s words, with their dots.')} ${tr('Come back tomorrow for new words.')}</p>
      ${pips(-1, true)}
      <div class="review">
        ${state.words.map(f => {
          const w = WORD_BY_FA[f];
          return `<div class="example"><span class="fa" lang="fa">${esc(roundHe(w.fa))}</span>${w.pic ? `<span class="emoji">${w.pic}</span>` : ''}<span class="en">${esc(w.en)}</span>${p.settings.pinglish ? `<span class="pg">${esc(w.pg)}</span>` : ''}</div>`;
        }).join('')}
      </div>
      <div class="row center"><a class="btn primary" href="#/">${tr('Home')}</a></div>`;
    goalShare(root.lastElementChild, xpBefore);
    wirePips();
  }

  show();
}
