// Words: a searchable list of every word the player can read, by category.
// It's the end of the Progress page (stats.js); #/words goes straight there.

import { CATEGORIES } from './data/categories.js?v=6ce9bb7135';
import { wordsUpTo, vowelsOn, shown, shownLetters } from './content.js?v=f99233250d';
import { normalize, wordHTML } from './persian.js?v=d25a07e14c';
import { LETTERS } from './data/letters.js?v=029b3437cf';
import { mountTrace } from './trace.js?v=bacae8ac97';
import { esc, $, $$, toast } from './util.js?v=629645faed';

export function renderWords(root, p, { embedded = false } = {}) {
  const V = vowelsOn(p);
  const pool = p.unitsDone ? wordsUpTo(p.unitsDone - 1) : [];
  const catOf = {};
  CATEGORIES.forEach(c => c.words.forEach(f => { catOf[f] = c; }));
  root.innerHTML = `
    ${embedded ? '<h2 class="words-head">📖 Words you can read <span class="fa" lang="fa">واژه‌ها</span></h2>' : '<h1 class="title">Words <span class="fa" lang="fa">واژه‌ها</span></h1>'}
    <p class="lead">${pool.length} words you can read. Search in Persian, English or Pinglish.</p>
    <input class="search" type="search" placeholder="Search… (e.g. cat, gorbe, گربه)" aria-label="Search words">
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
        <h3>${c ? `${c.emoji} ${esc(c.en)} <span class="fa" lang="fa">${esc(c.fa)}</span>` : `📚 Other words <span class="fa" lang="fa">باقی کلمات</span>`}</h3>
        <div class="examples">${words.map(w => `<div class="example" role="button" tabindex="0" data-fa="${esc(w.fa)}">
          <span class="fa" lang="fa">${esc(shown(w, V))}</span>
          ${w.emoji ? `<span class="emoji">${w.emoji}</span>` : ''}
          <span class="en">${esc(w.en)}</span>
          <span class="pg">${esc(w.pg)}</span>
        </div>`).join('')}</div>
      </section>`;
    }).join('') || '<p class="hint">No matching words yet.</p>';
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
      <div class="wd-word"><span class="fa" lang="fa" dir="rtl">${wordHTML(shownLetters(w, V))}</span>${w.emoji ? `<span class="emoji">${w.emoji}</span>` : ''}</div>
      <div class="wd-meaning"><b>${esc(w.en)}</b> · <i class="pg">${esc(w.pg)}</i></div>
      <div class="wd-letters" dir="rtl">${letters.map(l => `<a class="wd-letter" href="#/letters/${encodeURIComponent(l)}"><span class="fa" lang="fa">${esc(l)}</span><small>${esc(LETTERS[l]?.pg ?? '')}</small></a>`).join('')}</div>
      <p class="hint">${letters.length} letters, read right to left. Tap a letter to see all its shapes.</p>
      <div class="row center"><button class="btn write">✍️ Write it</button><button class="btn close">Close</button></div>
      <div class="trace-host"></div>`;
    ex.after(panel);
    panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    panel.querySelector('.close').onclick = () => panel.remove();
    panel.querySelector('.write').onclick = e2 => {
      e2.target.hidden = true;
      mountTrace(panel.querySelector('.trace-host'), w.fa, { onResult: (ok, sc) => toast(ok ? '\u2067آفرین!\u2069 Well written' : sc?.message || 'Try to follow the shape') });
    };
  }
}
