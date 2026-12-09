// Read: every sentence the player can read so far, easiest first.  Tap a
// sentence to reveal its picture and meaning; mark it as read.

import { SENTENCE_LIST, WORD_BY_FA, vowelsOn, shownSentence } from './content.js?v=3fb4552c0f';
import { esc, $$ } from './util.js?v=e9388ef1a7';
import * as store from './store.js?v=41ef8b2067';

export function renderRead(root, p) {
  const V = vowelsOn(p);
  const list = SENTENCE_LIST.filter(s => s.unit < p.unitsDone).sort((a, b) => a.unit - b.unit);
  const read = new Set(p.read ?? []);

  function render() {
    root.innerHTML = `
      <h1 class="title">Read <span class="fa" lang="fa">بخوان</span></h1>
      <p class="lead">${list.length
        ? `${list.filter(s => read.has(s.fa)).length} of ${list.length} sentences read. Read each one out loud, then tap it to check.`
        : 'Finish a few lessons to unlock sentences to read.'}</p>
      <div class="read-list">
        ${list.map((s, i) => {
          const w = WORD_BY_FA[s.blank];
          return `<div class="read-item ${read.has(s.fa) ? 'done' : ''}" data-i="${i}">
            <button class="read-sent" aria-expanded="false"><span class="fa" lang="fa" dir="rtl">${esc(shownSentence(s.fa, V))}</span></button>
            <div class="read-reveal" hidden>
              ${w?.emoji ? `<span class="emoji">${w.emoji}</span>` : ''}
              <span class="en">${esc(s.en)}</span>
              <button class="btn small mark">${read.has(s.fa) ? '✓ Read' : 'I read it ✓'}</button>
            </div>
          </div>`;
        }).join('')}
      </div>`;
    $$('.read-item', root).forEach(item => {
      const s = list[+item.dataset.i];
      const btn = item.querySelector('.read-sent');
      const rev = item.querySelector('.read-reveal');
      btn.onclick = () => {
        rev.hidden = !rev.hidden;
        btn.setAttribute('aria-expanded', String(!rev.hidden));
      };
      item.querySelector('.mark').onclick = () => {
        if (read.has(s.fa)) read.delete(s.fa); else read.add(s.fa);
        store.update(q => {
          q.read = [...read];
          if (read.has(s.fa)) { store.addXP(q, 1); store.markActive(q); }
        });
        render();
        const again = root.querySelector(`.read-item[data-i="${item.dataset.i}"] .read-reveal`);
        if (again) again.hidden = false;
      };
    });
  }
  render();
}
