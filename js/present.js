// A present on the front page's sill ("Who's playing?"), for the player
// last playing (their avatar on its tag): wrapped, and in it the next
// thing for their cat's wardrobe (wardrobe.js).  A while after the page
// opens it drops onto the sill; now and then it gives a little hop, as if
// something's moving inside.  A tap: it rattles, the cat looks, and out
// peeks the thing as a shadow (as in the wardrobe, its word said: a taste
// of it), with how many lessons more it takes and the way to the next
// lesson.  The shutters' dress-up stays free for anyone; this one is
// theirs to earn by reading.
//
// Out of the way (hidden) while the shutters are shut, the cat wants
// something (wants.js: its tray is on the sill too) or a riddle's up.

import { $ } from './util.js';
import * as sound from './sound.js';
import { tr, trn } from './i18n.js';
import { say } from './speak.js';
import { ITEMS, has, itemSVG, fitItems } from './wardrobe.js';
import { feastNow } from './cat-svg.js';
import { S, B } from './costumes.js';

// The box, in its own 60×60: a red box, a gold ribbon and bow, and a tag.
const BOX = `<svg class="present-box" viewBox="0 0 60 60" aria-hidden="true">
  ${S('<rect x="8" y="28" width="44" height="29" rx="2" fill="#d63c44" stroke="#a8323a" stroke-width="1.4"/>')}
  ${S('<rect x="26" y="28" width="8" height="29" fill="#f5c542"/>')}
  <path d="M8 31h44" stroke="#a8323a" stroke-width="1" opacity=".5"/>
  <path d="M11 33v20" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".25"/>
  <g class="present-lid-g">
    ${S('<rect x="5" y="17" width="50" height="11" rx="2.5" fill="#e5484d" stroke="#a8323a" stroke-width="1.4"/>')}
    ${S('<rect x="26" y="17" width="8" height="11" fill="#f5c542"/>')}
    <path d="M8 19.6h44" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".3"/>
    ${S('<path d="M30 17C23 5 12 7 15 14c2 4 9 4 15 3Z" fill="#f5c542" stroke="#b9862a" stroke-width="1.4" stroke-linejoin="round"/>', 'ball')}
    ${S('<path d="M30 17C37 5 48 7 45 14c-2 4-9 4-15 3Z" fill="#f5c542" stroke="#b9862a" stroke-width="1.4" stroke-linejoin="round"/>', 'ball')}
    <path d="M28 15.4q-6-4.6-10-2.4M32 15.4q6-4.6 10-2.4" fill="none" stroke="#b9862a" stroke-width=".9" opacity=".6"/>
    ${B('<ellipse cx="30" cy="17" rx="3.4" ry="2.8" fill="#e9b531" stroke="#b9862a" stroke-width="1.1"/>')}
  </g>
</svg>`;

export function catPresent(cat, { player, avatar = '' }) {
  const sill = cat?.closest('.sill');
  const item = ITEMS.find(i => !has(player, i));
  if (!sill || !item || !sill.animate) return;
  const done = player.unitsDone ?? 0, more = item.unit + 1 - done;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const csvg = $('svg', cat), pupil = csvg && $('#mc-pupil', csvg);

  const box = document.createElement('button');
  box.type = 'button';
  box.className = 'sill-present' + (feastNow() && feastNow() !== 'sizdah' ? ' feast' : ''); // (Yalda's and Nowruz's things are on the ledge's right: it sits nearer the cat)
  box.setAttribute('aria-label', tr('A present for the cat'));
  box.innerHTML = `${BOX}${avatar ? `<span class="present-tag">${avatar}</span>` : ''}`;
  box.hidden = true;
  const card = document.createElement('div');
  card.className = 'present-card';
  card.hidden = true;
  card.innerHTML = `${itemSVG(item)}
    <p>${trn('{n} more lesson and it’s yours!', '{n} more lessons and it’s yours!', more, { n: more })}</p>
    <a class="btn primary small" href="#/lesson/${done + 1}">▶ ${tr('Lesson {num}', { num: done + 1 })}</a>`;
  sill.append(box, card);

  const busy = () => sill.classList.contains('shut') || !!$('.want-tray:not([hidden])', sill) || !!document.querySelector('.riddle');
  let landed = false, cardT;
  const land = () => {
    if (!sill.isConnected || landed) return;
    if (busy()) return setTimeout(land, 1500);
    landed = true;
    box.hidden = false;
    if (!still()) box.animate([
      { transform: 'translateY(-160%) rotate(-12deg)', opacity: 0 },
      { transform: 'translateY(0) rotate(4deg)', opacity: 1, offset: .55 },
      { transform: 'translateY(-14%) rotate(-2deg)', offset: .75 },
      { transform: 'none' },
    ], { duration: 750, easing: 'ease-in' });
    setTimeout(() => sound.bonk(), still() ? 0 : 420);
  };
  setTimeout(land, 3000);

  const closeCard = () => { clearTimeout(cardT); card.hidden = true; box.classList.remove('open'); };
  // Away while something else is on the sill; back after.
  const watch = setInterval(() => {
    if (!sill.isConnected) { clearInterval(watch); return; }
    if (!landed) return;
    const away = busy();
    if (away) closeCard();
    box.hidden = away;
  }, 400);

  // Now and then, when nothing's going on: a hop (something inside).
  let quietSince = performance.now();
  sill.addEventListener('pointerdown', () => { quietSince = performance.now(); }, { capture: true });
  const hop = () => {
    if (!sill.isConnected) return;
    if (landed && !box.hidden && card.hidden && !still() && !document.hidden && performance.now() - quietSince > 6000) {
      box.animate([
        { transform: 'none' }, { transform: 'translateY(-12%) rotate(-6deg)', offset: .3 },
        { transform: 'none', offset: .5 }, { transform: 'translateY(-6%) rotate(5deg)', offset: .7 }, { transform: 'none' },
      ], { duration: 700, easing: 'ease-out' });
    }
    setTimeout(hop, 11000 + Math.random() * 7000);
  };
  setTimeout(hop, 9000);

  const look = () => {
    if (!pupil?.animate || !csvg) return;
    const r = csvg.getBoundingClientRect(), b = box.getBoundingClientRect(), k = 200 / r.width;
    const v = [(b.left + b.width / 2 - r.left) * k - 118, (b.top + b.height / 2 - r.top) * k - 69.5], n = Math.hypot(...v) || 1;
    const t = `translate(${(v[0] / n * 3).toFixed(2)}px, ${(v[1] / n * 3).toFixed(2)}px)`;
    pupil.animate([{ transform: 'none' }, { transform: t, offset: .15 }, { transform: t, offset: .85 }, { transform: 'none' }], { duration: 2200 });
  };

  box.onclick = e => {
    e.stopPropagation();
    if (!card.hidden) return closeCard();
    cat._wake?.();
    look();
    sound.knock(); // (something in there)
    if (!still()) {
      box.animate([
        { transform: 'none' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(8deg)' },
        { transform: 'rotate(-6deg)' }, { transform: 'rotate(4deg)' }, { transform: 'none' },
      ], { duration: 520, easing: 'ease-in-out' });
    }
    setTimeout(() => {
      if (!sill.isConnected || box.hidden) return;
      box.classList.add('open');
      card.hidden = false;
      fitItems(card);
      if (!still()) {
        card.animate([{ transform: 'translateY(12px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3, 1.4, .5, 1)' });
        $('.item-pic', card).animate([{ transform: 'translateY(30%) scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, delay: 120, easing: 'cubic-bezier(.3, 1.5, .5, 1)', fill: 'backwards' });
      }
      sound.chime(3);
      if (item.fa) setTimeout(() => say(item.fa), 350); // (a taste of what's coming, as in the wardrobe)
      clearTimeout(cardT);
      cardT = setTimeout(closeCard, 9000);
    }, still() ? 0 : 520);
  };
  card.addEventListener('click', e => e.stopPropagation());
  document.addEventListener('pointerdown', function off(e) {
    if (!sill.isConnected) return document.removeEventListener('pointerdown', off);
    if (!card.hidden && !card.contains(e.target) && !box.contains(e.target)) closeCard();
  });

  sill._present = () => { landed = false; land(); box.click(); }; // (for the playtest and #/fun)
}
