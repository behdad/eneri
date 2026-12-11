// Read: every sentence the player can read so far, easiest first.  Tap a
// sentence to reveal its picture and meaning; mark it as read.

import { SENTENCE_LIST, STORY_LIST, WORD_BY_FA, vowelsOn, shownSentence } from './content.js?v=0a8d12a822';
import { esc, $$ } from './util.js?v=629645faed';
import * as store from './store.js?v=54ce783302';
import { tr } from './i18n.js?v=9e1e90d2e2';

export function renderRead(root, p, tab = 'stories', openStory = null) {
  if (tab === 'stories') return renderStories(root, p, openStory);
  const V = vowelsOn(p);
  const list = SENTENCE_LIST.filter(s => s.unit < p.unitsDone).sort((a, b) => a.unit - b.unit);
  const read = new Set(p.read ?? []);

  function render() {
    root.innerHTML = `
      <h1 class="title">${tr('Read')} <span class="fa" lang="fa">بخوان</span></h1>
      ${tabs('sentences')}
      <p class="lead">${list.length
        ? tr('{n} of {total} sentences read. Read each one out loud, then tap it to check.', { n: list.filter(s => read.has(s.fa)).length, total: list.length })
        : tr('Finish a few lessons to unlock sentences to read.')}</p>
      <div class="read-list">
        ${list.map((s, i) => {
          const w = WORD_BY_FA[s.blank];
          return `<div class="read-item ${read.has(s.fa) ? 'done' : ''}" data-i="${i}">
            <button class="read-sent" aria-expanded="false"><span class="fa" lang="fa" dir="rtl">${esc(shownSentence(s.fa, V))}</span></button>
            <div class="read-reveal" hidden>
              ${w?.emoji ? `<span class="emoji">${w.emoji}</span>` : ''}
              <span class="en">${esc(s.en)}</span>
              <button class="btn small mark">${read.has(s.fa) ? tr('✓ Read') : tr('I read it ✓')}</button>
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

function tabs(active) {
  return `<div class="row center tabs">
    <a class="segb-link ${active === 'stories' ? 'on' : ''}" href="#/read">${tr('📚 Stories')}</a>
    <a class="segb-link ${active === 'sentences' ? 'on' : ''}" href="#/read/sentences">${tr('💬 Sentences')}</a>
  </div>`;
}

function renderStories(root, p, openStory = null) {
  const V = vowelsOn(p);
  const read = new Set(p.storiesRead ?? []);
  const open = new Set();
  // #/read/stories/<n> (from the lesson-complete screen): that one, open.
  const first = Number.isInteger(openStory) && STORY_LIST[openStory] && STORY_LIST[openStory].unit < p.unitsDone ? openStory : null;
  if (first != null) open.add(first);
  function render() {
    root.innerHTML = `
      <h1 class="title">${tr('Read')} <span class="fa" lang="fa">بخوان</span></h1>
      ${tabs('stories')}
      <p class="lead">${tr('Short stories to read out loud. Tap a line to check its meaning.')}</p>
      <div class="stories">
        ${STORY_LIST.map((st, i) => {
          const locked = st.unit >= p.unitsDone;
          return `<section class="story ${locked ? 'locked' : ''} ${read.has(st.title) ? 'done' : ''}">
            <button class="story-head" data-i="${i}" ${locked ? 'disabled' : ''}>
              <span class="story-emoji">${locked ? '🔒' : st.emoji}</span>
              <span class="fa" lang="fa">${esc(st.title)}</span>
              <small>${esc(st.en)}${locked ? ` · ${tr('after lesson {n}', { n: st.unit + 1 })}` : read.has(st.title) ? ` · ${tr('✓ read')}` : ''}</small>
            </button>
            ${open.has(i) ? `<div class="story-body">
              ${st.lines.map(l => `<button class="story-line" aria-expanded="false"><span class="fa" lang="fa" dir="rtl">${esc(shownSentence(l.fa, V))}</span><span class="story-en" hidden>${esc(l.en)}</span></button>`).join('')}
              <button class="btn small primary story-done" data-i="${i}">${read.has(st.title) ? tr('✓ Read') : tr('I read it ✓')}</button>
            </div>` : ''}
          </section>`;
        }).join('')}
      </div>`;
    $$('.story-head', root).forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      if (open.has(i)) open.delete(i); else open.add(i);
      render();
    });
    $$('.story-line', root).forEach(b => b.onclick = () => {
      const en = b.querySelector('.story-en');
      en.hidden = !en.hidden;
      b.setAttribute('aria-expanded', String(!en.hidden));
    });
    $$('.story-done', root).forEach(b => b.onclick = () => {
      const st = STORY_LIST[+b.dataset.i];
      if (!read.has(st.title)) {
        read.add(st.title);
        store.update(q => { q.storiesRead = [...read]; store.addXP(q, 5); store.markActive(q); });
      }
      render();
    });
  }
  render();
  if (first != null) root.querySelectorAll('.story')[first]?.scrollIntoView({ block: 'start' });
}
