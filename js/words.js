// Words: a searchable list of every word the player can read, by category.
// It's the end of the Progress page (stats.js).

import { CATEGORIES } from './data/categories.js?v=a41c038020';
import { wordsUpTo, vowelsOn, shown, shownLetters } from './content.js?v=9e44ef64a1';
import { normalize, wordHTML } from './persian.js?v=7bb353de48';
import { LETTERS } from './data/letters.js?v=fa65de86cf';
import { nearestLetter, fitPickBox } from './learn.js?v=22b6dfad52';
import { mountTrace } from './trace.js?v=85a614d735';
import { esc, $, $$, toast } from './util.js?v=3db1fbeaec';
import { tr, trn } from './i18n.js?v=9b7745a90c';

export function renderWords(root, p, { embedded = false } = {}) {
  const V = vowelsOn(p);
  const pool = p.unitsDone ? wordsUpTo(p.unitsDone - 1) : [];
  const catOf = {};
  CATEGORIES.forEach(c => c.words.forEach(f => { catOf[f] = c; }));
  root.innerHTML = `
    ${embedded ? `<h2 class="words-head">${tr('📖 Words you can read')} <span class="fa" lang="fa">واژه‌ها</span></h2>` : `<h1 class="title">${tr('Words')} <span class="fa" lang="fa">واژه‌ها</span></h1>`}
    <p class="lead">${trn('{n} word you can read. Search in Persian, English or Pinglish.', '{n} words you can read. Search in Persian, English or Pinglish.', pool.length)}</p>
    <input class="search" type="search" placeholder="${tr('Search… (e.g. dad, baabaa, بابا)')}">
    <div class="word-groups"></div>`;
  const box = $('.word-groups', root);

  function render(q) {
    q = normalize(q.trim().toLowerCase());
    const hits = pool.filter(w => !q || w.fa.includes(q) || w.en.toLowerCase().includes(q) || w.pg.includes(q));
    const groups = new Map();
    for (const w of hits) {
      const c = catOf[w.fa];
      const key = c ? c.key : 'other';
      if (!groups.has(key)) groups.set(key, { c, words: [] });
      groups.get(key).words.push(w);
    }
    const order = [...CATEGORIES.map(c => c.key), 'other'];
    box.innerHTML = order.filter(k => groups.has(k)).map(k => {
      const { c, words } = groups.get(k);
      return `<section class="wgroup">
        <h3>${c ? `${c.emoji} ${esc(c.en)} <span class="fa" lang="fa">${esc(c.fa)}</span>` : `${tr('📚 Other words')} <span class="fa" lang="fa">باقی کلمات</span>`}</h3>
        <div class="examples">${words.map(w => `<div class="example" tabindex="0" data-fa="${esc(w.fa)}">
          <span class="fa" lang="fa">${esc(shown(w, V))}</span>
          ${w.emoji ? `<span class="emoji">${w.emoji}</span>` : ''}
          <span class="en">${esc(w.en)}</span>
          <span class="pg">${esc(w.pg)}</span>
        </div>`).join('')}</div>
      </section>`;
    }).join('') || `<p class="hint">${tr('No matching words yet.')}</p>`;
  }
  $('.search', root).oninput = e => render(e.target.value);
  render('');

  // Tap a word: show it big, letter by letter, with a writing pad.
  box.addEventListener('click', e => {
    const ex = e.target.closest('.example[data-fa]');
    if (ex) openWord(ex);
  });
  box.addEventListener('keydown', e => {
    const ex = e.target.closest('.example[data-fa]');
    if (ex && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openWord(ex); }
  });

  function openWord(ex) {
    $$('.word-detail', root).forEach(d => d.remove());
    const w = pool.find(x => x.fa === ex.dataset.fa);
    const letters = w.letters.map(l => [...l][0]);
    const panel = document.createElement('div');
    panel.className = 'word-detail';
    panel.innerHTML = `
      <div class="wd-word"><span class="fa" lang="fa" dir="rtl">${wordHTML(shownLetters(w, V), { attrs: i => `data-i="${i}"` })}</span>${w.emoji ? `<span class="emoji">${w.emoji}</span>` : ''}</div>
      <div class="wd-meaning"><b>${esc(w.en)}</b> · <i class="pg">${esc(w.pg)}</i></div>
      <div class="wd-letters" dir="rtl">${letters.map((l, i) => `<a class="wd-letter" data-i="${i}" href="#/letters/${encodeURIComponent(l)}"><span class="fa" lang="fa">${esc(l)}</span><small>${esc(LETTERS[l]?.pg ?? '')}</small></a>`).join('')}</div>
      <p class="hint">${trn('{n} letter, read right to left. Tap a letter to see all its shapes.', '{n} letters, read right to left. Tap a letter to see all its shapes.', letters.length)}</p>
      <div class="row center"><button class="btn write">${tr('✍️ Write it')}</button><button class="btn close">${tr('Close')}</button></div>
      <div class="trace-host"></div>`;
    ex.after(panel);
    panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    // Point at a letter, in the word or among the tiles: both of its shapes
    // (joined in the word, and alone) light up.
    const faEl = $('.wd-word .fa', panel);
    let lit = null;
    const light = i => {
      if (i === lit) return;
      lit = i;
      $$('[data-i]', panel).forEach(el => el.classList.toggle('pick', el.dataset.i === i));
    };
    panel.addEventListener('pointermove', ev => {
      if (ev.pointerType !== 'mouse') return;
      fitPickBox(faEl);
      light(ev.target.closest('.wd-letter')?.dataset.i ?? nearestLetter(ev, faEl, '.l')?.dataset.i ?? null);
    });
    panel.addEventListener('pointerleave', () => light(null));
    panel.addEventListener('focusin', ev => { const t = ev.target.closest('.wd-letter'); if (t) { fitPickBox(faEl); light(t.dataset.i); } });
    panel.addEventListener('focusout', () => light(null));
    panel.querySelector('.close').onclick = () => panel.remove();
    panel.querySelector('.write').onclick = e2 => {
      e2.target.hidden = true;
      mountTrace(panel.querySelector('.trace-host'), w.fa, { onResult: (ok, sc) => toast(ok ? '\u2067آفرین!\u2069 ' + tr('Well written') : sc?.message || tr('Try to follow the shape')) });
    };
  }
}
