// Words: a searchable list of every word the player can read, by category.

import { CATEGORIES } from './data/categories.js?v=6ce9bb7135';
import { wordsUpTo, vowelsOn, shown } from './content.js?v=e911284ada';
import { normalize } from './persian.js?v=03776c05a0';
import { esc, $ } from './util.js?v=e9388ef1a7';

export function renderWords(root, p) {
  const V = vowelsOn(p);
  const pool = p.unitsDone ? wordsUpTo(p.unitsDone - 1) : [];
  const catOf = {};
  CATEGORIES.forEach(c => c.words.forEach(f => { catOf[f] = c; }));
  root.innerHTML = `
    <h1 class="title">Words <span class="fa" lang="fa">واژه‌ها</span></h1>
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
        <div class="examples">${words.map(w => `<div class="example">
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
}
