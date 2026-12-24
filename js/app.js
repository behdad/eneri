// App shell: hash router and screens.

import * as store from './store.js';
import { UNITS, LETTERS, ALPHABET_ORDER } from './data/letters.js';
import { PIC_URLS, WORD_LIST, knownLetters, wordsUpTo, vowelsOn, shown, shownLetters, STORY_LIST, SENTENCE_LIST, shownSentence, WORD_BY_FA } from './content.js';
import { wordHTML, forms, alone } from './persian.js';
import { mountTrace } from './trace.js';
import { buildLesson, buildPractice, buildFocused, runLesson, whereHTML, writeIn, letterTip, letterAttr, nearestLetter, fitPickBox } from './learn.js';
import { card as shareCard, canShare, share, shareLabel } from './share.js';
import { photobooth } from './photobooth.js';
import { esc, $, $$, toast, popAt, avatarHTML, isPhoto } from './util.js';
import { renderDots, dotsStatus } from './games/dots.js';
import { renderWordle, wordleStatus } from './games/wordle.js';
import { renderGroups, groupsStatus } from './games/groups.js';
import { renderHive, hiveStatus } from './games/hive.js';
import { renderCards } from './cards.js';
import { renderRead } from './read.js';
import { renderStats, goalShare, statTiles } from './stats.js';
import { digitsExercises, DIGITS } from './digits.js';
import * as drive from './drive.js';
import { confirmBox, choiceBox, deleteBox, askPin, newPin, leaveLesson, dialogOpen, closeDialog } from './dialog.js';
import { award, BADGES } from './badges.js';
import { celebrate as flair, cheer, finale } from './flair.js';
import * as sound from './sound.js';
import { say } from './speak.js';
import { CAT_SVG, windowSVG, skyNow } from './cat-svg.js';
import { windowCat, sillToys, playCat } from './sill.js';
import { catWants } from './wants.js';
import { flutter } from './butterfly.js';
import { riddle } from './riddles.js';
import { pinglishKey, tr, trn, fmtDate, fmtNum, lang, LANGS, langName, setLang, langChosen, langOf, matchLang, deviceLang, playerless } from './i18n.js';
import * as remind from './remind.js';
import * as listen from './listen.js';
import { catHTML, worn, wear, newAt, renderWardrobe, catOutfit, outfitSVG, dressLive, itemSVG, fitItems } from './wardrobe.js';

const app = document.getElementById('app');
const AVATARS = ['🐱', '🦉', '🌈', '🐘', '🦒', '🐙', '🐳', '🐢', '🦋', '🐼', '🦁', '🐬', '🌻', '🍉', '🐡', '🚀', '🦕', '🤖'];

let cleanup = null;

function go(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  // The /fun page is Playful, whoever's playing, or Boring by its switch,
  // which the address keeps (#/fun/boring/dress-up); for that page alone.
  const hp = (location.hash || '#/').split('/');
  store.showStyle(hp[1] !== 'fun' ? null : hp[2] === 'boring' ? 'boring' : 'playful');
  window.scrollTo(0, 0);
  const p = store.current();
  document.body.classList.toggle('style-vazir', p?.settings.letterStyle === 'vazir');
  document.body.classList.toggle('boring', store.isBoring(p));
  applyTheme(p);
  setTimeout(flushBadges, 600);
  const [, view, arg] = (location.hash || '#/').split('/');
  // Each page in its language: the device's without a player, else the
  // player's (i18n.js picks the same at load); if not, again, in it.
  if (deviceLang !== 'xx' && lang !== (playerless() ? deviceLang : langOf(p))) return location.reload();
  if (view === 'fun') { const f = hp.slice(2).filter((s, i) => i || !/^(boring|playful)$/.test(s)); return renderFun(p, f[0], f[1] ?? ''); }
  if (view === 'device') return renderDevice(p); // (with or without a player)
  if (!p && view !== 'new') return renderProfiles();
  // A player with a PIN, not unlocked in this tab (just opened, say):
  // "Who's playing?", where picking them asks for it.
  if (locked(p) && view !== 'new' && view !== 'profiles') return renderProfiles();
  // Opening the app's address (no #…) starts at "Who's playing?".
  if (!location.hash) return renderProfiles();
  switch (view) {
    case 'profiles': return renderProfiles();
    case 'new': return renderNewProfile();
    case 'lesson': return renderLesson(p, Math.max(1, Number(arg)) - 1); // (#/lesson/1 is the first; numbered as everywhere else)
    case 'practice': return renderLesson(p, arg ? { only: arg } : 'practice'); // (#/practice/find: just that kind, to try it)
    case 'drill': return p.unitsDone === 0 ? go('#/') : renderDrill(p);
    case 'numbers': return renderLesson(p, 'numbers');
    case 'letters': return renderLetters(p, arg);
    case 'dots': return mountGame(p, renderDots);
    case 'word':
    case 'vazhe': return mountGame(p, renderWordle);
    case 'groups': return mountGame(p, renderGroups);
    case 'hive': return mountGame(p, renderHive);
    case 'progress': return mountGame(p, renderStats);
    case 'wardrobe': return p.unitsDone === 0 ? go('#/') : mountGame(p, renderWardrobe);
    case 'read': {
      if (p.unitsDone === 0) return go('#/');
      const n = parseInt(location.hash.split('/')[3], 10);
      return mountGame(p, (root, q) => renderRead(root, q, arg === 'sentences' ? 'sentences' : 'stories', Number.isNaN(n) ? null : n));
    }
    case 'cards': {
      if (p.unitsDone === 0) return go('#/');
      app.innerHTML = `${header(p, { back: '#/' })}<main class="card game-card"></main>`;
      const root = $('main', app);
      renderCards(root, p);
      app._keyHandler = root._keyHandler;
      return;
    }
    case 'settings': return renderSettings(p);
    default: return renderHome(p);
  }
}

// ---- #/fun: try the animations without playing for them ---------------------
// A hidden page (not linked from the app).  Each one also has its own
// address, to run it straight away: #/fun/cheer, #/fun/write/خ, ...
// (The logo's round trip and the title's falling dot play on their own a
// few seconds after any page load.)

// /fun is for grown-ups trying things out: English only, like About.
// (Translations are for what kids see while playing.)  en() fills
// {placeholders} the way tr() does.
const en = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

// The ones a Boring player never sees: faded on the page shown Boring
// (a tap says so, and plays nothing).
const NOT_BORING = new Set(['celebrate', 'lesson-done', 'finale', 'path-cat', 'owl']);

const FUN = [
  ['write', '✍️', en('A letter writes itself'), en('The new-letter card: the body wipes in right to left, then the dots.')],
  ['card', '🔎', en('Letter card'), en('Tap a letter at the top of a lesson: its card grows to the middle and writes itself.')],
  ['cheer', '😘', en('5 in a row'), en('Your emoji dances and gets kisses; the cat in the feedback bar flips.')],
  ['celebrate', '🎉', en('Celebration'), en('The cat jumps, “\u2067آفرین!\u2069”, and dots burst out (end of a game or practice).')],
  ['unlock', '🔓', en('Lesson unlocked'), en('After a lesson, on the path: the cat walks to its new place, drawing the line, and the next lesson pops open.')],
  ['streak', '🔥', en('Streak goes up'), en('First lesson of the day: the day count flips up, the cat and your emoji hop.')],
  ['stars', '⭐', en('Stars fly home'), en('New stars from a lesson fly into its bubble on the path.')],
  ['sleep', '😴', en('Sleepy cat'), en('Left alone 30s on the front page, the cat dozes off. Tap to wake it, stroke it to make it purr, drag its red dot, or carry it off its spot.')],
  ['goal', '🎯', en('Daily goal reached'), en('Today’s goal bar fills up the moment you pass it.')],
  ['switch', '🔄', en('Switch player'), en('Your emoji spirals in, flips into the next player’s, and spirals out to the top bar.')],
  ['lesson-done', '🎊', en('Lesson complete'), en('The letters you know (the new ones bigger) circle your emoji and become \u2067آفرین!\u2069')],
  ['finale', '🏆', en('Every letter learned'), en('The last lesson: the same, longer, with the whole alphabet.')],
  ['window', '🌙', en('The window'), en('The view follows the clock and the season: day, dusk, night, dawn; snow from November to April. Tap to step through them.')],
  ['word-win', '🟩', en('Word: a win'), en('The winning row hops, right to left, with a ding.')],
  ['sill-toys', '❄️', en('Windowsill toys'), en('At night, with snow: tap a snowflake, the stars, the moon, a shutter (close both!), the basil.')],
  ['path-cat', '🐈‍⬛', en('Tap the path cat'), en('The cat on the path, by the next lesson, stretches, yawns and points at it.')],
  ['word-tile', '🔤', en('Word: tap a tile'), en('In the Word game, tap a checked letter to see which letter it is.')],
  ['knock', '🪴', en('Knock it off'), en('Tap the basil: it wiggles, the cat gives it a look, and pushes the pot off the sill.')],
  ['yarn', '🧶', en('Give it back!'), en('Drag the cat’s yarn far away: it meows and reaches for it. Let go and it bats it.')],
  ['riddle', '🤔', en('A riddle'), en('Now and then a tap on the cat gets a cat riddle instead of a swat. Here, every tap.')],
  ['mouse', '🐭', en('A mouse!'), en('Now and then, while the cat naps, a mouse runs along the sill: the cat wakes and swats.')],
  ['butterfly', '🦋', en('A butterfly'), en('It flutters around the front page; tap it and it startles off. Near the window, Pishi swats at it.')],
  ['fishu', '🐡', 'Fishu', en('Every other visit, Fishu the puffer fish drifts by instead of the butterfly. Tap it: “Fishu”; tap twice: “Fish Fishu”.')],
  ['rainbow', '🌈', en('A rainbow'), en('By day, when the butterfly comes near the window, a rainbow fades in behind the mountains. (Here the butterfly loves the window.)')],
  ['finished', '🎓', en('All lessons done'), en('The last lesson’s done screen, the first time: a note asking how it went, and a button to give feedback.')],
  ['yalda', '🍉', en('Yalda'), en('December 20 and 21, the longest night: a pomegranate and a slice of watermelon on the sill. Tap one to see what it is.')],
  ['nowruz', '🌱', en('Nowruz'), en('March 19 to 31: the haft-sin and a goldfish bowl on the sill. Tap one to see what it is.')],
  ['wants', '💭', en('The cat wants…'), en('Now and then the cat wants something: a word in a bubble, and three things on the sill. Give it the right one: tap it, or drag it to the cat.')],
  ['dress-up', '🎩', en('Dress-up'), en('Shut both shutters: they rattle, and the cat bursts out in something new from the wardrobe.')],
  ['perfect', '🌟', en('A perfect lesson'), en('No mistakes: the three stars pop in, each a higher chime, then sparkles and “Perfect!”.')],
  ['owl', '🦉', en('An owl drops by'), en('One done screen in 8: an owl flies in, perches on the cat’s tail, and flies off. A nod to a certain green bird.')],
  ['bird', '🦉', en('A bird outside'), en('On a branch outside: an owl at night, a parrot by day. Tap it for its word, pick it up, or tap it twice and see.')],
  ['sizdah', '🍃', en('Sizdah Bedar'), en('April 1 and 2: the sabzeh stands in for the basil. Tap it and the cat knocks it off the sill, taking the year’s bad luck with it.')],
];

const FORM_NAME = { final: tr('final'), medial: tr('medial'), initial: tr('initial'), isolated: tr('isolated') };

// A Boring player gets a big thumbs-up instead: no fun for you!  The
// Persian one, بیلاخ, jabbed twice (only grown-ups are Boring).  Every time,
// with a way in anyway (just that once): grown-ups try things here.
let funAnyway = false;
// A /fun address: Boring's (as the switch is) with boring/ in it.
const funHash = (...parts) => ['#', 'fun', store.isBoring() ? 'boring' : '', ...parts].filter(Boolean).join('/');
function renderFun(p, what, extra) {
  const anyway = funAnyway;
  funAnyway = false;
  if (p?.settings?.style === 'boring' && !anyway && !what) { // (the player's own style: the page is shown Playful; a link to a demo, #/fun/dress-up, goes straight to it)
    app.innerHTML = `
      ${header(p, { back: '#/' })}
      <main class="card fun no-fun">
        <div class="no-fun-thumb" aria-hidden="true">👍</div>
        <p class="no-fun-fa" lang="fa" dir="rtl">بیلاخ!</p>
        <h1 class="title">${en('No fun for you!')}</h1>
        <p class="lead">${en('You chose Boring. Good choice.')}</p>
        <p><a href="" class="no-fun-anyway">${en('Fine, show me anyway')}</a></p>
      </main>`;
    $('.no-fun-anyway', app).onclick = e => { e.preventDefault(); funAnyway = true; route(); };
    return;
  }
  const letter = decodeURIComponent(extra || '') || pickWriteLetter(p);
  // A few lessons of the path around the next one, in the demo's place
  // (what home shows: the unlock, the stars, the path cat play on it).
  const funPath = q => {
    const box = $('.fun-write', app), at = Math.min(q.unitsDone, UNITS.length);
    box.innerHTML = `<div class="fun-demo fun-path">${pathHTML(q, Math.max(0, at - 3), at + 2)}</div>`;
    layPath(); animateUnlock(); animateStars();
    const pc = $('.path .path-cat', app);
    if (pc) pc.onclick = () => nudgeCat(pc);
    return pc;
  };
  const run = name => {
    $('.fun-fb', app).hidden = name !== 'cheer';
    // The letters to pick from show only for the two that write a letter
    // (and link to the one shown).
    const strip = $('.fun-letters', app), lettered = name === 'write' || name === 'card';
    if (strip) {
      strip.hidden = !lettered;
      if (lettered) $$('.fun-letter', strip).forEach(a => a.href = funHash(name, encodeURIComponent(a.dataset.l)));
    }
    if (name === 'unlock') {
      if (!p || p.unitsDone < 1 || p.unitsDone >= UNITS.length) return toast(en('Needs a player who has done a lesson'));
      pendingUnlock = p.unitsDone;
      return funPath(p);
    }
    if (name === 'streak') {
      const box = $('.fun-write', app), n = store.liveStreak(p) || 1;
      box.innerHTML = `<div class="done-screen"><div class="done-pair"><img class="mascot" src="icons/cat.svg?v=799ddd03e9" alt="" width="140" height="140">${p?.avatar ? `<span class="done-avatar">${avatarHTML(p.avatar)}</span>` : ''}</div>
        <p class="stats-line">${statHTML('💎', '+12', en('XP'))}${statHTML('✅', 9, en('correct'))}${statHTML('🔥', n, en('day streak'), 'streak')}</p></div>`;
      return streakTick($('.streak', box), n, n + 1, $('.done-pair', box), 700);
    }
    if (name === 'stars') {
      if (!p || p.unitsDone < 1) return toast(en('Needs a player who has done a lesson'));
      const unit = p.unitsDone - 1;
      pendingStars = { unit, from: 0, to: p.stars?.[unit] || 3 };
      return funPath(p);
    }
    if (name === 'butterfly') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint">${en('Tap the butterfly.')}</p></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      flutter(box, { cat, delay: 300, fishu: 0 });
      return;
    }
    if (name === 'rainbow') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ bird: false, phase: 'day', snow: false })}<button class="mascot-btn">${CAT_SVG}</button></div></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      flutter(box, { cat, delay: 300, fishu: 0, toWindow: 0.8, stay: [60000, 90000], away: [3000, 5000] });
      return;
    }
    if (name === 'fishu') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      flutter(box, { cat, delay: 300, fishu: 1 });
      return;
    }
    if (name === 'mouse') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint"><button class="btn mouse-again">🐭 ${en('Again')}</button></p></div>`;
      const cat = $('.mascot-btn', box), sill = $('.sill', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      setTimeout(() => sill._mouse?.(), 700);
      $('.mouse-again', box).onclick = () => sill._mouse?.({ loud: true });
      return;
    }
    if (name === 'bird') {
      const box = $('.fun-write', app);
      let phase = skyNow().phase === 'night' ? 'night' : 'day';
      const show = () => {
        box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ phase, snow: false, bird: true })}<button class="mascot-btn">${CAT_SVG}</button></div>
          <p class="hint">${phase === 'night' ? en('Tap the owl, tap it twice, or pick it up.') : en('Tap the parrot, tap it twice, or pick it up.')}</p>
          <div class="row center"><button class="btn small bird-next">${phase === 'night' ? en('🌙 Night: the owl → day') : en('☀️ Day: the parrot → night')}</button></div></div>`;
        const svg = $('.mascot-btn svg', box);
        svg.classList.add('idle');
        svg.classList.toggle('glow', phase === 'night');
        $('.bird-next', box).onclick = () => { phase = phase === 'night' ? 'day' : 'night'; show(); };
        sillToys($('.sill', box));
      };
      show();
      return;
    }
    if (name === 'owl') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo done-screen"><div class="done-pair"><img class="mascot" src="icons/cat.svg?v=799ddd03e9" alt="" width="140" height="140">${p?.avatar ? `<span class="done-avatar">${avatarHTML(p.avatar)}</span>` : ''}</div><p class="hint"><button class="btn again">${en('Again')}</button></p></div>`;
      const pair = $('.done-pair', box);
      setTimeout(() => owlCameo(pair), 500);
      $('.again', box).onclick = () => owlCameo(pair);
      return;
    }
    if (name === 'perfect') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo done-screen">${perfectHTML()}<p class="hint"><button class="btn again">${en('Again')}</button></p></div>`;
      perfectChimes();
      $('.again', box).onclick = () => run('perfect');
      return;
    }
    if (name === 'dress-up') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint"><button class="btn dress-cat">🎩 ${en('Dress up')}</button></p></div>`;
      const cat = $('.mascot-btn', box), sill = $('.sill', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      setTimeout(() => sill._dress?.(), 700);
      $('.dress-cat', box).onclick = () => sill._dress?.();
      return;
    }
    if (name === 'wants') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint"><button class="btn want-again">💭 ${en('Again')}</button></p></div>`;
      const cat = $('.mascot-btn', box), sill = $('.sill', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      catWants(cat, { first: 600, again: 4000 });
      $('.want-again', box).onclick = () => sill._want?.();
      return;
    }
    if (name === 'riddle') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint">${en('Tap the cat.')}</p></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      cat.onclick = () => { if (!cat._wake?.() && !document.querySelector('.riddle')) riddle(cat); };
      return;
    }
    if (name === 'yarn') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint">${en('Drag the ball of yarn away from the cat, and hold it there.')}</p></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      return;
    }
    if (name === 'knock') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint">${en('Tap the basil to see it again.')}</p></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 60000 });
      setTimeout(() => $('.sill', box)._knock?.(), 600);
      return;
    }
    if (name === 'sizdah') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ bird: false, phase: 'day', snow: false, feast: 'sizdah' })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint">${en('Tap the sabzeh, or wait: the cat won’t.')}</p></div>`;
      $('svg', $('.mascot-btn', box)).classList.add('idle');
      sillToys($('.sill', box));
      return;
    }
    if (name === 'yalda' || name === 'nowruz') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ bird: false, phase: name === 'yalda' ? 'night' : 'day', snow: name === 'yalda', feast: name })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint">${en('Tap the things on the sill.')}</p></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      if (name === 'yalda') $('svg', cat).classList.add('glow');
      sillToys($('.sill', box));
      return;
    }
    if (name === 'sill-toys') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ bird: false, phase: 'night', snow: true })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint">${en('Tap a snowflake, a star, the moon, a snowy peak, a shutter or the basil.')}</p></div>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle', 'glow');
      sillToys($('.sill', box));
      return;
    }
    if (name === 'path-cat') {
      if (!p || p.unitsDone >= UNITS.length || store.isBoring(p)) return toast(en('Needs a player with lessons left'));
      const c = funPath(p);
      setTimeout(() => c?.click(), 700);
      return;
    }
    if (name === 'word-tile') {
      const box = $('.fun-write', app);
      const word = ['ب', 'ا', 'ر', 'ا', 'ن'], sc = ['correct', 'absent', 'present', 'correct', 'absent'];
      box.innerHTML = `<div class="fun-demo"><div class="game"><div class="board" style="--len:5"><div class="brow scored" dir="rtl">${word.map((l, i) => `<span class="cell ${sc[i]}" data-l="${esc(l)}" style="--d:${i}"><span class="fa" lang="fa">${esc(alone(l))}</span></span>`).join('')}<span class="joined fa" lang="fa">${wordHTML(word)}</span></div></div></div><p class="hint">${en('Tap a letter.')}</p></div>`;
      box.onclick = e => { const c = e.target.closest('.cell[data-l]'); if (c) letterTip(c); };
      return;
    }
    if (name === 'window') {
      const box = $('.fun-write', app);
      const all = ['day', 'dusk', 'night', 'dawn'];
      let k = all.indexOf(skyNow().phase), snow = skyNow().snow;
      const show = () => {
        const phase = all[k];
        box.innerHTML = `<div class="fun-demo"><div class="sill">${windowSVG({ bird: false, phase, snow })}<button class="mascot-btn">${CAT_SVG}</button></div>
          <div class="row center"><button class="btn small sky-next">${en('{phase} → next', { phase: { day: en('☀️ Day'), dusk: en('🌇 Dusk'), night: en('🌙 Night'), dawn: en('🌅 Dawn') }[phase] })}</button><button class="btn small sky-snow">${snow ? en('❄️ Snow: on') : en('❄️ Snow: off')}</button></div></div>`;
        const svg = $('.mascot-btn svg', box);
        svg.classList.add('idle');
        svg.classList.toggle('glow', phase === 'night');
        $('.sky-next', box).onclick = $('.mascot-btn', box).onclick = () => { k = (k + 1) % all.length; show(); };
        $('.sky-snow', box).onclick = () => { snow = !snow; show(); };
        sillToys($('.sill', box));
      };
      show();
      return;
    }
    if (name === 'word-win') {
      const box = $('.fun-write', app);
      const word = ['ز', 'ن', 'ب', 'و', 'ر'];
      const play = () => {
        box.innerHTML = `<div class="fun-demo"><div class="game"><div class="board" style="--len:5"><div class="brow scored flip" dir="rtl">${word.map((l, i) => `<span class="cell correct" style="--d:${i}"><span class="fa" lang="fa">${esc(alone(l))}</span></span>`).join('')}<span class="joined fa" lang="fa">${wordHTML(word)}</span></div></div></div><p class="hint">${en('Tap to play it again.')}</p></div>`;
        const row = $('.brow', box);
        winWave(row, 5);
        box.onclick = play;
      };
      play();
      return;
    }
    if (name === 'sleep') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="sill">${windowSVG({ ...skyNow(), bird: false })}<button class="mascot-btn">${CAT_SVG}</button></div><p class="hint">${en('It dozes off after a moment of quiet here (30s on the real page). Tap it.')}</p>`;
      const cat = $('.mascot-btn', box);
      $('svg', cat).classList.add('idle');
      windowCat(cat, { sleepAfter: 1500 });
      cat.onclick = () => cat._wake();
      return;
    }
    if (name === 'switch') {
      // (Not for real: it flies, turns into the next player's and lands back.)
      const ps = store.profiles();
      if (!p || ps.length < 2) return toast(en('Needs two players'));
      const q = ps[(ps.findIndex(x => x.id === p.id) + 1) % ps.length];
      return flyAvatar($('.top .avatar', app), { swapTo: q.avatar, then: () => {} });
    }
    if (name === 'lesson-done') {
      const n = Math.max(1, p?.unitsDone ?? 1);
      return finale(p?.avatar, UNITS.slice(0, n).flatMap(u => u.letters), { fresh: UNITS[n - 1].letters });
    }
    if (name === 'goal') {
      if (!p) return toast(en('Needs a player'));
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="fun-demo fun-goal">${goalHTML(p)}</div>`;
      return playGoal(40);
    }
    if (name === 'finale') return finale(p?.avatar, ALPHABET, { long: true });
    if (name === 'finished') {
      const box = $('.fun-write', app);
      box.innerHTML = `<div class="done-screen"><div class="done-pair"><img class="mascot" src="icons/cat.svg?v=799ddd03e9" alt="" width="140" height="140">${p?.avatar ? `<span class="done-avatar">${avatarHTML(p.avatar)}</span>` : ''}</div>
        <h1 class="title">${tr('Lesson complete!')}</h1>${finishedNoteHTML()}</div>`;
      return finale(p?.avatar, ALPHABET, { long: true });
    }
    if (name === 'card') {
      const a = $('.fun-letter.on', app);
      return letterTip($('.fa', a));
    }
    if (name === 'celebrate') return flair({ text: 'آفرین!', sub: en('Meow! All dots found!') });
    if (name === 'cheer') {
      const fb = $('.fun-fb', app);
      $('.fun-write', app).innerHTML = ''; // (the bar is the demo here)
      fb.hidden = false;
      fb.classList.remove('hot'); void fb.offsetWidth; fb.classList.add('hot');
      sound.meow({ delay: 0.15, pitch: 1.1 });
      return cheer(p?.avatar || '🐱');
    }
    if (name === 'write') {
      const box = $('.fun-write', app);
      const f = forms(letter);
      box.innerHTML = `<div class="intro-card"><div class="intro-in">
        <div class="intro-big">${fa(letter)}</div>
        <div class="intro-forms" ${Object.keys(f).length < 1 ? 'hidden' : ''}>
          ${['final', 'medial', 'initial', 'isolated'].filter(k => f[k]).map(k => `<div><span class="fa form">${esc(alone(f[k]))}</span><small>${FORM_NAME[k]}</small></div>`).join('')}
        </div></div></div>`;
      const c = $('.intro-card', box);
      writeIn([$('.intro-big .fa', c), ...[...$$('.intro-forms:not([hidden]) .form', c)].reverse()]);
    }
  };
  app.innerHTML = `
    ${p ? header(p, { back: '#/' }) : ''}
    <main class="card fun">
      <h1 class="title">${en('Fun')}</h1>
      <p class="lead">${en('Try the animations without playing for them.')}</p>
      <div class="row center fun-style" role="group" aria-label="${en('Style')}">${[['playful', en('Playful')], ['boring', en('Boring')]].map(([v, l]) =>
        `<button class="btn small" data-style="${v}" aria-pressed="${store.isBoring(p) === (v === 'boring')}">${l}</button>`).join('')}</div>
      <div class="fun-cols">
      <div class="fun-stage">
      <div class="fun-letters" dir="rtl" hidden>${UNITS.flatMap(u => u.letters).map(l => `<a class="fun-letter${l === letter ? ' on' : ''}" data-l="${esc(l)}" href="${funHash('write', encodeURIComponent(l))}">${fa(l)}</a>`).join(' ')}</div>
      <div class="fun-write"></div>
      <div class="feedback good fun-fb" hidden><span class="fb-mark" aria-hidden="true">✓</span><img class="fb-cat" src="icons/cat.svg?v=799ddd03e9" alt="" width="56" height="56"><div class="fb-text"><strong>${en('5 in a row!')} <span lang="fa" dir="rtl">آفرین!</span></strong></div></div>
      </div>
      <div class="fun-list">
        ${FUN.filter(([id]) => id !== 'riddle' || lang === 'en').map(([id, icon, name, desc]) => `<button class="tool fun-btn${store.isBoring(p) && NOT_BORING.has(id) ? ' not-boring' : ''}" data-fun="${id}"><span class="tool-icon">${icon}</span><span class="tool-text"><b>${name}</b>${desc ? `<small>${esc(desc)}</small>` : ''}</span></button>`).join('')}
      </div>
      </div>
    </main>`;
  // Playful or Boring, to see either here (for this page only).
  $$('.fun-style .btn', app).forEach(b => b.onclick = () => {
    const shown = location.hash.split('/').slice(2).filter(x => !/^(boring|playful)$/.test(x)); // (the demo on now, if any)
    history.replaceState(null, '', ['#', 'fun', b.dataset.style === 'boring' ? 'boring' : '', ...shown].filter(Boolean).join('/'));
    funAnyway = true;
    route();
  });
  // The address follows what's shown (#/fun/bird), to send to someone.
  $$('.fun-btn', app).forEach(b => b.onclick = () => {
    if (b.classList.contains('not-boring')) return popAt(b, en('Not in Boring: switch to Playful to see it.'));
    history.replaceState(null, '', funHash(b.dataset.fun));
    run(b.dataset.fun);
  });
  if (what && !(store.isBoring(p) && NOT_BORING.has(what))) setTimeout(() => run(what), 50);
}

// The letter to write: the player's newest, or a nice one with dots.
function pickWriteLetter(p) {
  const learned = p ? UNITS.slice(0, Math.max(1, p.unitsDone)).flatMap(u => u.letters) : [];
  return learned.at(-1) || 'خ';
}

// Leaving a lesson half-way (Android back button/gesture) asks first: the
// address goes back to the lesson while it asks, and if you do leave, it
// steps back again, this time without asking.  With a dialog open, the
// back button closes it.
let currentHash = location.hash, leaving = false;
window.addEventListener('hashchange', async () => {
  if (dialogOpen()) {
    history.pushState(null, '', currentHash);
    return closeDialog();
  }
  if (!leaving && $('.lesson-card', app)?._inProgress?.()) {
    history.pushState(null, '', currentHash);
    if (await leaveLesson()) { leaving = true; history.back(); }
    return;
  }
  leaving = false;
  currentHash = location.hash;
  route();
});

// Tap an example word (lesson intros, the Letters page, the lesson recap):
// it's said aloud (speak.js), its emoji bounces and a bubble says what it means and how it sounds,
// even with English or pinglish turned off.  A tap on one of its letters
// opens that letter's card.
// With a mouse, the letter a click would pick shows its box.
let pickHover = null;
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const fa = e.target.closest?.('.example[data-en] .fa');
  const l = fa && (fitPickBox(fa), nearestLetter(e, fa, '.l[data-l]'));
  if (l === pickHover) return;
  pickHover?.classList.remove('pick'); pickHover = l; l?.classList.add('pick');
}, { passive: true });
document.addEventListener('click', e => {
  const ex = e.target.closest('.example[data-en]');
  document.querySelector('.word-tip')?.remove();
  if (!ex) return;
  // Found out: no more "Tap a word…" under the lesson's words.  (heardWord, not the
  // old tappedWord: once words were said aloud, everyone got the new hint once.)
  if (store.current() && !store.current().heardWord) { store.update(q => { q.heardWord = true; }); $('.tap-hint')?.remove(); }
  // A tap on one letter of the word: that letter's card instead (the
  // nearest letter, if the tap lands on the word between glyphs).  Only on
  // the Letters page: elsewhere a word's letters aren't tappable (data-l),
  // a tap anywhere on it says it.
  const exFa = $('.fa', ex);
  const l = e.target.closest('.l[data-l]') ?? (exFa && nearestLetter(e, exFa, '.l[data-l]'));
  if (l && LETTERS[l.dataset.l]) {
    l.animate?.([{ color: 'var(--accent)' }, { color: 'var(--accent)', offset: .7 }, {}], { duration: 900 });
    return letterTip(l);
  }
  if (!calmMotion()) $('.emoji', ex)?.animate([{ transform: 'none' }, { transform: 'translateY(-10px) scale(1.25)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3, 1.6, .5, 1)' });
  const tip = document.createElement('div');
  tip.className = 'word-tip';
  // With the vowel marks, when the word is shown without them.
  const shownFa = ($('.fa', ex)?.textContent ?? '').replace(/[\u200c\u200d]/g, (c) => (c === '\u200c' ? c : ''));
  const bare = shownFa.replace(/[\u064b-\u0652\u0670]/g, '');
  const w = WORD_BY_FA[bare];
  const spoke = say(bare); // (and said aloud, when it has a recording)
  const voc = w?.voc && w.voc !== shownFa ? `<span class="fa tip-voc" lang="fa" dir="rtl">${esc(w.voc)}</span> ` : '';
  tip.innerHTML = `${spoke ? '<span class="tip-say">🔊</span>' : ''}${voc}<b>${esc(ex.dataset.en)}</b> <i>${esc(ex.dataset.pg)}</i>`;
  document.body.append(tip);
  const r = ex.getBoundingClientRect();
  const left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2));
  tip.style.left = `${left + scrollX}px`;
  tip.style.top = `${r.top + scrollY - tip.offsetHeight - 8}px`;
  tip.style.setProperty('--arrow', `${r.left + r.width / 2 - left}px`);
  setTimeout(() => tip.remove(), 2600);
});

// The names in the top row go to the app's plain address ("Who's
// playing?"), without a #… and without reloading the page.  Three quick
// taps on either open the #/fun page instead.
let titleTaps = [];
document.addEventListener('click', e => {
  const a = e.target.closest('a.home-link');
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const now = performance.now();
  titleTaps = [...titleTaps.filter(t => now - t < 1200), now];
  if (titleTaps.length >= 3) { titleTaps = []; return go('#/fun'); }
  if (location.hash) history.pushState(null, '', location.pathname + location.search);
  currentHash = '';
  route();
});

// The little cat by the title can be dragged around: it follows the finger,
// leaning the way it goes, and let go, it springs home with a meow; flung
// hard, it spins on the way back.  A drag is never a tap on the title.
let catDragged = false;
document.addEventListener('pointerdown', e => {
  const cat = e.target.closest?.('.brand-cat');
  if (!cat || !cat.animate || e.button > 0) return;
  e.preventDefault();
  const x0 = e.clientX, y0 = e.clientY, base = cat.classList.contains('flip') ? ' scaleX(-1)' : '';
  let at = [0, 0], tilt = 0, moved = false, v = [0, 0], last = [x0, y0, performance.now()];
  try { cat.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
  const move = ev => {
    if (ev.pointerId !== e.pointerId) return;
    const dx = ev.clientX - x0, dy = ev.clientY - y0;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    if (!moved) { moved = true; cat.classList.add('held'); cat.getAnimations().forEach(a => a.cancel()); }
    const t = performance.now(), dt = Math.max(1, t - last[2]);
    v = [(ev.clientX - last[0]) / dt, (ev.clientY - last[1]) / dt];
    last = [ev.clientX, ev.clientY, t];
    tilt = Math.max(-30, Math.min(30, tilt * .7 + v[0] * 12));
    at = [dx, dy];
    cat.style.transform = `translate(${dx}px, ${dy}px) rotate(${tilt.toFixed(1)}deg)${base}`;
  };
  const up = ev => {
    if (ev.pointerId !== e.pointerId) return;
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    if (!moved) return;
    catDragged = true;
    setTimeout(() => { catDragged = false; }, 50);
    const flung = Math.hypot(...v) > 1.2;
    const from = cat.style.transform;
    cat.style.transform = '';
    cat.animate([
      { transform: from },
      { transform: `translate(0, 0) rotate(${flung ? (v[0] > 0 ? 360 : -360) : 0}deg)${base}`, offset: .75 },
      { transform: `translate(0, 0) scale(1.15, .85)${base}`, offset: .88 },
      { transform: `translate(0, 0)${base}` },
    ], { duration: flung ? 800 : 600, easing: 'cubic-bezier(.3, 1.2, .5, 1)' }).finished.then(() => cat.classList.remove('held'), () => {});
    sound.meow({ pitch: 1.25 });
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
});
document.addEventListener('dragstart', e => { if (e.target.closest?.('.brand-cat')) e.preventDefault(); });
document.addEventListener('click', e => {
  if (catDragged && e.target.closest('a.home-link')) { e.preventDefault(); e.stopImmediatePropagation(); catDragged = false; }
}, true);

// Who's unlocked: the one player whose PIN was typed in this tab
// (sessionStorage), so a reload keeps them in, but opening the app afresh
// asks again.  Never more than one: picking another player locks this one.
const OPEN = 'eneri-open';
const isOpen = p => !!p && sessionStorage.getItem(OPEN) === p.id;
const setOpen = id => { if (id) sessionStorage.setItem(OPEN, id); else sessionStorage.removeItem(OPEN); };
const locked = p => store.hasPin(p) && !isOpen(p);
// Picking a player: their PIN, unless they're the one already unlocked.
async function unlock(q) {
  if (locked(q) && !await askPin(q, avatarHTML(q.avatar))) return false;
  setOpen(q.id);
  return true;
}
// A small padlock by a player with a PIN: shut, or open for the one
// unlocked (drawn, as the emoji 🔒 and 🔓 look alike when small).
const LOCK = open => `<svg viewBox="0 0 16 16" width="1em" height="1em"><path d="${open ? 'M11.5 7.5V3.8a3.5 3.5 0 0 0-7 0' : 'M4.5 7.5V5a3.5 3.5 0 0 1 7 0v2.5'}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><rect x="2.5" y="7" width="11" height="8" rx="2" fill="currentColor"/></svg>`;
const lockMark = (p, cls) => store.hasPin(p) ? `<span class="${cls}${isOpen(p) ? ' open' : ''}">${LOCK(isOpen(p))}</span>` : '';

// The big cat is a toy, not a control: a tap doesn't leave it focused (or
// a key pressed next, like Esc, would ring it).  Tabbing to it still does.
document.addEventListener('pointerup', e => e.target.closest?.('.mascot-btn')?.blur());

// A top-bar menu, centred under its button (kept on screen).
function underButton(menu, btn) {
  const b = btn.getBoundingClientRect(), box = menu.parentElement.getBoundingClientRect(), w = menu.offsetWidth;
  const left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2));
  menu.style.left = `${left - box.left}px`;
  menu.style.translate = '0 0';
}

// Player menu: tap your avatar to switch player, go to all players, or open
// Settings.  (Adding one: from "Who's playing?".)
document.addEventListener('click', e => {
  const btn = e.target.closest('.player-menu-btn, .front-menu-btn');
  const open = $('.player-menu');
  if (open && !e.target.closest('.player-menu')) {
    open.remove();
    if (!btn) return;
    return;
  }
  if (!btn) return;
  // (Without a player, as on "Who's playing?": below.)  The player's own
  // first (Settings, or Learn
  // on Settings), the front page ("Who's playing?") and Lock: always there,
  // in their places; then the players to switch to (not with only one:
  // just you).
  const cur = store.current();
  const menu = document.createElement('div');
  menu.className = 'player-menu';
  // From "Who's playing?": the face up there is a way in (the player who
  // played last: in as them, the PIN first if they have one), and Device
  // settings.
  if (btn.classList.contains('front-menu-btn')) {
    menu.innerHTML = `${cur ? `<button class="pm-item pm-play"><span class="pm-avatar">${avatarHTML(cur.avatar)}</span><span>${tr('Play as {name}', { name: esc(cur.name) })}</span>${lockMark(cur, 'pm-lock-mark')}</button>` : ''}
      <a class="pm-item" href="#/device"><span class="pm-avatar">⚙️</span><span>${tr('Device settings')}</span></a>`;
    btn.after(menu);
    underButton(menu, btn);
    $('a', menu).addEventListener('click', () => menu.remove());
    const play = $('.pm-play', menu);
    if (play) play.onclick = async () => {
      menu.remove();
      if (app._picking || !await unlock(cur)) return;
      store.select(cur.id);
      flyAvatar(btn, { then: () => { go('#/'); matchLang(cur); } });
    };
    return;
  }
  menu.innerHTML = `
    ${(location.hash.split('/')[1] ?? '') === 'settings' // (on Settings, the way back instead)
      ? `<a class="pm-item" href="#/"><span class="pm-avatar">📖</span><span>${tr('Learn')}</span></a>`
      : `<a class="pm-item" href="#/settings"><span class="pm-avatar">⚙️</span><span>${tr('Settings')}</span></a>`}
    <a class="pm-item" href="./"><span class="pm-avatar"><img class="pm-cat" src="icons/cat.svg?v=799ddd03e9" alt=""></span><span>${tr('Front page')}</span></a>
    ${store.hasPin(cur) ? `<button class="pm-item pm-lock"><span class="pm-avatar">🔒</span><span>${tr('Lock {name}', { name: esc(cur.name) })}</span></button>` : ''}
    ${store.profiles().length > 1 ? `<hr>${store.profiles().map(q => `<button class="pm-item ${q.id === cur?.id ? 'on' : ''}" data-id="${q.id}"><span class="pm-avatar">${avatarHTML(q.avatar)}</span><span>${esc(q.name)}</span>${lockMark(q, 'pm-lock-mark')}${q.id === cur?.id ? '<span class="pm-check">✓</span>' : ''}</button>`).join('')}` : ''}`;
  btn.after(menu);
  underButton(menu, btn);
  // Switching player: your emoji flies to the middle, flips over into
  // theirs, and lands in their top bar.
  menu.querySelectorAll('.pm-item[data-id]').forEach(it => it.onclick = async () => {
    menu.remove();
    if (it.dataset.id === cur?.id) return;
    if (app._picking) return;
    const q = store.profiles().find(x => x.id === it.dataset.id);
    if (!q || !await unlock(q)) return;
    store.select(q.id);
    flyAvatar(btn, { swapTo: store.current().avatar, then: () => { go('#/'); matchLang(q); } });
  });
  menu.querySelectorAll('a.pm-item').forEach(a => a.addEventListener('click', () => menu.remove()));
  // Lock: nobody is playing on this device till someone picks a player
  // (and for this one, types the PIN).
  const lock = $('.pm-lock', menu);
  if (lock) lock.onclick = () => { menu.remove(); setOpen(null); store.select(null); go('#/profiles'); matchLang(null); };
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') $('.player-menu')?.remove();
});

// "Report a problem" (Settings → Help & feedback): a GitHub issue or an
// email, started with what helps find a bug, and nothing personal.

// The last few errors in Eneri's own code, kept on this device only, for
// that message: a report of "it froze" then says where.  (Not from browser
// extensions or other sites' scripts.)
const ERRORS = 'eneri-errors';
function keepError(msg, file, line) {
  if (!msg || (file && !file.startsWith(location.origin))) return;
  try {
    const at = file ? `${file.slice(location.origin.length).replace(/\?v=\w+/, '')}:${line ?? '?'}` : '';
    const list = JSON.parse(localStorage.getItem(ERRORS) ?? '[]');
    const last = list.at(-1);
    if (last && last.msg === String(msg).slice(0, 200) && last.at === at) last.n = (last.n ?? 1) + 1;
    else list.push({ msg: String(msg).slice(0, 200), at, page: location.hash || '#/', t: new Date().toISOString().slice(0, 16).replace('T', ' ') });
    localStorage.setItem(ERRORS, JSON.stringify(list.slice(-5)));
  } catch { /* never let this break anything */ }
}
addEventListener('error', e => { if (e.error || e.message) keepError(e.message, e.filename, e.lineno); });
addEventListener('unhandledrejection', e => {
  const r = e.reason, m = (r?.stack ?? '').match(/(https?:\/\/[^\s)]+?):(\d+):\d+/);
  keepError(`${r?.name ?? 'Error'}: ${r?.message ?? r}`, m?.[1], m?.[2]);
});
function errorsInfo() {
  try {
    const list = JSON.parse(localStorage.getItem(ERRORS) ?? '[]');
    return list.length ? ['Recent errors (UTC):', ...list.map(e => `  ${e.t} ${e.page} ${e.at}: ${e.msg}${e.n > 1 ? ` (×${e.n})` : ''}`)].join('\n') : '';
  } catch { return ''; }
}

function deviceInfo(p) {
  const st = p?.settings ?? {};
  // The deploy (UTC; scripts/bust.mjs) and app.js's hash.
  const v = new URL(import.meta.url).searchParams.get('v') ?? 'dev';
  const built = document.querySelector('meta[name=eneri-built]')?.content;
  return [
    `Eneri: ${built ? `${built} (${v})` : v}`,
    `Browser: ${navigator.userAgent}`,
    `Screen: ${innerWidth}×${innerHeight} @${devicePixelRatio}x, ${matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'}${standalone() ? ', installed' : ''}`,
    `Language: ${navigator.language}`,
    `Theme: ${themeMode(p)}${isDark() ? ' (dark)' : ''}`,
    p ? `Lessons done: ${p.unitsDone} / ${UNITS.length}` : 'No player',
    p ? `Settings: English ${st.english ? 'on' : 'off'}, pinglish ${st.pinglish ? 'on' : 'off'}, vowel marks ${st.vowels ?? 'auto'}, letters ${st.letterStyle ?? 'naskh'}, keyboard ${st.keyboard ?? 'alpha'}` : '',
    `Sound: ${sound.isOn() ? 'on' : 'off'}`,
    `Google Drive: ${drive.connected() ? drive.getStatus()?.state ?? 'connected' : 'not connected'}`,
    errorsInfo(),
  ].filter(Boolean).join('\n');
}
// The feedback message: by GitHub, by email (the mail app), in Gmail (for
// anyone without a mail app), or copied, for any other mail.
const reportBody = p => `${tr('What happened?')}\n\n\n${tr('What did you expect?')}\n\n\n---\n${deviceInfo(p)}\n`;
function reportURL(kind, p) {
  const body = encodeURIComponent(reportBody(p)), subject = encodeURIComponent('Eneri feedback');
  return kind === 'github' ? `https://github.com/behdad/eneri/issues/new?body=${body}`
    : kind === 'gmail' ? `https://mail.google.com/mail/?view=cm&fs=1&to=eneri@behdad.org&su=${subject}&body=${body}`
    : `mailto:eneri@behdad.org?subject=${subject}&body=${body}`;
}
// All the lessons done: tell us how it went (the About page's feedback).
const finishedHTML = (cls = 'btn') => `<a class="${cls}" href="about.html#feedback">${tr('✉️ Tell us how it went')}</a>`;
// And, all lessons done, the Fun page: every surprise, any time (not for a
// Boring player: it's a big 👍 there).
const funLinkHTML = (cls = 'btn') => (store.isBoring() ? '' : `<a class="${cls}" href="#/fun">🎁 ${tr('Every surprise, in one place')}</a>`);
// On the last lesson's done screen, the first time (and on #/fun/finished).
const finishedNoteHTML = () => `<div class="finished-note"><p class="lead">🎉 ${tr('You’ve finished all {n} lessons!', { n: UNITS.length })}<br>${tr('We’d love to hear how it went: what helped, what was hard, and what you’d like next.')}</p>
  <div class="row center">${finishedHTML('btn primary')}${funLinkHTML()}</div></div>`;

// Theme: Light (the default: white, like paper), Dark, or Automatic (follows
// the device).  It belongs to the device, not the player, so it can be set
// before there is a player: the sun/moon button in the top row of the
// player-less pages ("Who's playing?", a new player) flips it; with a
// player, it's in Settings (with Automatic too).
// Players saved before this kept the theme in their settings; that is
// still honoured until the device has a choice of its own.
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const THEME_KEY = 'eneri-theme';
function themeMode(p) {
  let mode = null;
  try { mode = localStorage.getItem(THEME_KEY); } catch {}
  return mode ?? p?.settings?.theme ?? 'light';
}
function setThemeMode(mode) {
  try { localStorage.setItem(THEME_KEY, mode); } catch {}
  applyTheme(store.current());
}
// Each player's color (Settings → Player): their pages in red (the
// default), pink, purple, blue or green, so it's clear at a glance whose
// they are, the Eneri title too.  The player-less pages stay red.
const COLORS = ['', 'pink', 'purple', 'blue', 'green'];
// The player's color, and the phone's status bar with it (in dark mode
// it stays dark).
// The phone asks for less motion: no animation, only the sound.  (CSS
// animations stop by themselves: app.css, prefers-reduced-motion.)
const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function setColor(c) {
  if (c) document.documentElement.dataset.color = c;
  else delete document.documentElement.dataset.color;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', isDark() ? '#111112' : getComputedStyle(document.documentElement).getPropertyValue('--accent-fill').trim());
}
const isDark = () => document.documentElement.classList.contains('dark');
function applyTheme(p) {
  const mode = themeMode(p);
  const dark = mode === 'dark' || (mode === 'auto' && darkQuery.matches);
  document.documentElement.classList.toggle('dark', dark);
  setColor(p?.settings?.color);
  $$('.theme-btn').forEach(b => { b.innerHTML = themeIcon(); b.title = themeLabel(); });
  $$('input[name=theme]').forEach(r => { r.checked = r.value === mode; });
}
darkQuery.addEventListener?.('change', () => applyTheme(store.current()));
const SUN = '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z" fill="currentColor"/></svg>';
// The button shows what a tap switches to.
const themeIcon = () => isDark() ? SUN : MOON;
// (The same, small, in a line of text: Settings' "The ☾ button…", sun or
// moon as the button is now.)
const smallThemeIcon = () => themeIcon().replace('width="20" height="20"', 'width="14" height="14" style="vertical-align:-2px"');
const themeLabel = () => isDark() ? tr('Switch to light theme') : tr('Switch to dark theme');
const themeButtonHTML = () => `<button class="icon-btn theme-btn" title="${themeLabel()}">${themeIcon()}</button>`;
document.addEventListener('click', e => {
  if (e.target.closest('.theme-btn')) setThemeMode(isDark() ? 'light' : 'dark');
});

// Language (i18n.js): the device's, like the theme.  Beside the day/night
// button, the current one's code (EN, DE); a tap opens a menu of them, each
// named in itself.  Choosing one reloads the page in it.
// Highlighted when it isn't English (the default), so it's easy to see and undo;
// red on a new device (no players yet) until someone picks one, as the
// browser's guess may be wrong.
const langButtonHTML = () => `<button class="icon-btn lang-btn${lang === 'en' ? '' : ' on'}${!langChosen && !store.profiles().length ? ' ask' : ''}" title="${tr('Language')}">${lang === 'xx' ? 'XX' : lang.toUpperCase()}</button>`;
document.addEventListener('click', e => {
  const btn = e.target.closest('.lang-btn'), open = $('.lang-menu');
  if (open && !e.target.closest('.lang-menu')) {
    open.remove();
    return;
  }
  if (!btn) return;
  const menu = document.createElement('div');
  menu.className = 'player-menu lang-menu';
  menu.innerHTML = LANGS.map(l => `<button class="pm-item ${l === lang ? 'on' : ''}" data-lang="${l}" lang="${l}"><span class="pm-avatar">${l.toUpperCase()}</span><span>${langName(l)}</span>${l === lang ? '<span class="pm-check">✓</span>' : ''}</button>`).join('')
    // Asking is how the next language gets chosen.
    + `<hr><a class="pm-item" href="about.html#feedback"><span class="pm-avatar">＋</span><span>${tr('Other?')}<small class="pm-sub">${tr('Ask for your language')}</small></span></a>`;
  btn.after(menu);
  underButton(menu, btn);
  menu.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { menu.remove(); btn.classList.remove('ask'); setLang(b.dataset.lang); });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') $('.lang-menu')?.remove();
});

// ---- Install as an app -------------------------------------------------------
// Android Chrome fires beforeinstallprompt; iOS Safari needs the Share →
// Add to Home Screen steps instead.  Only on phones and tablets: there it
// keeps the progress (Safari clears a site's data after 7 days unused) and
// lets the reminders work; on a computer an app window is little use, and
// the offer only took room above the lessons (desktop Chrome fires the
// event too: left to the browser's own install button).
let installEvent = null;
const isAndroid = /Android/i.test(navigator.userAgent);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function installDismissed() {
  try { return localStorage.getItem('eneri-install-dismissed') === '1'; } catch { return false; }
}
window.addEventListener('beforeinstallprompt', e => {
  if (!isAndroid) return;
  e.preventDefault();
  installEvent = e;
  if (!location.hash || ['#/', '#/profiles', '#/settings'].includes(location.hash)) route();
});
window.addEventListener('appinstalled', () => { installEvent = null; route(); });

function installHTML() {
  if (standalone() || installDismissed()) return '';
  if (installEvent) {
    return `<div class="install"><span>📲 ${tr('Install Eneri on this device: it opens like an app and keeps your progress safe.')}</span>
      <span class="row"><button class="btn primary small install-go">${tr('Install app')}</button><button class="btn small install-no">${tr('Not now')}</button></span></div>`;
  }
  if (isIOS) {
    return `<div class="install"><span>📲 ${tr('Add Eneri to your Home Screen: tap <b>Share</b> then <b>Add to Home Screen</b>. It opens like an app and keeps your progress safe.')}</span>
      <span class="row"><button class="btn small install-no">${tr('Got it')}</button></span></div>`;
  }
  return '';
}

// ---- Google Drive sync UI ---------------------------------------------------

// The ☁️'s badge: ✓ synced; a clock while sync is paused and will retry by
// itself (Google refused or its window was closed: the next calm tap asks
// again); ! only once it hasn't synced for a day, for a grown-up to look.
function cloudClass() {
  const st = drive.getStatus().state;
  if (st === 'expired' || st === 'error') return Date.now() - drive.lastSynced() > 864e5 ? 'warn' : 'later';
  return st === 'syncing' ? 'syncing' : st === 'waiting' ? 'waiting' : 'ok';
}

// short: for the player menu ("synced at 10:30", no full stop).
function driveStatusText(st) {
  const t = st.at ? new Date(st.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
  const s = (() => {
    switch (st.state) {
      case 'syncing': return tr('Syncing…');
      case 'ok':
        return t ? tr('✓ Synced with Google Drive at {time}.', { time: t }) : tr('✓ Synced with Google Drive.');
      case 'waiting': return tr('Sync resumes by itself when there’s something to save.');
      case 'expired': return tr('Sync paused: Google needs you to sign in again.');
      case 'error': return tr('Couldn’t sync: {error}.', { error: st.error ?? tr('unknown error') });
      default: return drive.connected() ? tr('Connected to Google Drive.') : '';
    }
  })();
  return s;
}

function playerNames() {
  return store.profiles().map(q => `${avatarHTML(q.avatar)} ${esc(q.name)}`).join(', ');
}

function driveSettingsHTML() {
  if (!drive.connected()) {
    return `<p class="hint">${tr('<b>Sync all players on this device</b> ({players}) with your Google Drive, and use them on your other devices too: connect the same Google account there and tap <b>Restore from Google Drive</b>. Eneri only gets a private, hidden folder of its own: it can’t see your other files.', { players: playerNames() }).replace(' ()', '')} <a href="privacy.html">${tr('Privacy')}</a></p>
      <div class="row"><button class="btn primary drive-connect">🔗 ${tr('Connect Google Drive')}</button></div>`;
  }
  const st = drive.getStatus();
  return `<p class="hint">${tr('Syncing <b>all players on this device</b>: {players}.', { players: playerNames() })}</p>
    <p class="hint drive-status">${esc(driveStatusLine())}</p>
    <div class="row">
      ${st.state === 'expired' ? `<button class="btn primary drive-connect">${tr('Reconnect')}</button>` : `<button class="btn drive-sync">⟳ ${tr('Sync now')}</button>`}
      <button class="btn drive-off">${tr('Disconnect')}</button>
    </div>`;
}

async function driveConnect(e) {
  // On a slow connection the download takes a while after Google's window
  // closes: the button says so (Connecting…, then Syncing…) until the page
  // redraws with the players, so it doesn't look like nothing happened.
  const b = e?.currentTarget;
  if (b) { b.disabled = true; b.textContent = tr('Connecting…'); }
  const off = b && drive.onStatus(st => { if (st.state === 'syncing') b.textContent = tr('Syncing…'); });
  try {
    const changed = await drive.connect().finally(() => off?.());
    drive.preload();
    route();
    cloudPop(changed ? tr('Progress loaded from Google Drive') : tr('Connected to Google Drive')); // (under the ☁️)
  } catch (e) {
    route();
    toast(e.message || tr('Could not connect'));
  }
}

function wireDrive() {
  $$('.drive-connect', app).forEach(b => b.onclick = driveConnect);
  const sy = $('.drive-sync', app);
  if (sy) sy.onclick = async () => {
    if (drive.refreshOnGesture({ force: true })) return; // it syncs once Google answers
    const changed = await drive.sync();
    if (changed && store.current()) route(); else refreshDriveStatus(); // (no player: onMerged did)
  };
  $$('.drive-off', app).forEach(b => b.onclick = driveDisconnect);
}

// Stop syncing on this device: keep the players here, or take them off it
// (they stay in Google Drive), say to connect another Google account
// without bringing these players into it.  Taking them off syncs first,
// so nothing new is lost; if that fails, it asks again.
async function driveDisconnect() {
  const how = store.profiles().length
    ? await choiceBox({
      text: tr('Stop syncing on this device? Everything stays in Google Drive, and your other devices keep syncing.\n\nKeep the players on this device too? To connect another Google account, remove them, or they’ll be added to it.'),
      choices: [{ label: tr('Keep'), value: 'keep', primary: true }, { label: tr('Remove'), value: 'remove', danger: true }],
    })
    : (await confirmBox({ text: tr('Stop syncing on this device?'), ok: tr('Stop syncing') })) && 'keep';
  if (!how) return;
  if (how === 'remove') {
    await drive.sync();
    if (drive.getStatus().state !== 'ok' && !await confirmBox({ text: tr('Couldn’t sync just now, so this device’s latest progress may not be in Google Drive yet. Remove the players anyway?'), ok: tr('Remove'), danger: true })) return;
    drive.disconnect();
    store.forgetAll();
    toast(tr('Disconnected. The players are still in Google Drive.'));
    return location.hash === '#/' || !location.hash ? route() : go('#/');
  }
  drive.disconnect();
  route();
}

// How the sync is going, and with which account (Settings).
function driveStatusLine() {
  const who = drive.account();
  return driveStatusText(drive.getStatus()) + (who ? ` · ${who}` : '');
}
// The ☁️ in the top bar is a button: a tap syncs now, and says how it went,
// with which account, and where to stop (not here: nothing a child taps by
// chance disconnects).
async function cloudTap() {
  if (drive.refreshOnGesture({ force: true })) return; // it syncs once Google answers
  await drive.sync(); // (the page redraws itself if it changed: onMerged)
  const who = drive.account();
  // (Without a player, no Settings: Device settings, from the circle.)
  const off = $('.drive-off', app) ? '' : $('.top .front-menu-btn', app) ? tr('To disconnect: ⚙️ Device settings.') : tr('To disconnect: Settings.');
  popAt($('.top .cloud-btn'), [driveStatusText(drive.getStatus()), who, off].filter(Boolean).join('\n'), { ms: 4500 });
}
// The message in a bubble just under the ☁️, where the eye is.
function cloudPop(text) {
  popAt($('.top .cloud-btn'), text);
}
document.addEventListener('click', e => { if (e.target.closest?.('.cloud-btn')) cloudTap(); });

function refreshDriveStatus() {
  const el = $('.drive-status', app);
  if (el) el.textContent = driveStatusLine();
}
// A sync brought changes: show them now where it's calm ("Who's playing?",
// home, progress), or if this player is gone; elsewhere (mid-lesson,
// typing in Settings) the next page shows them.  Same scroll place.
drive.onMerged(() => {
  const view = (location.hash || '#/').split('/')[1] ?? '';
  if (app._picking) return;
  if (store.current() && !['', 'profiles', 'progress'].includes(view)) return;
  const y = scrollY;
  route();
  scrollTo(0, y);
});
drive.onStatus(st => {
  refreshDriveStatus();
  const c = $('.top .cloud', app);
  if (c) { c.classList.remove('ok', 'warn', 'later', 'syncing', 'waiting'); c.classList.add(cloudClass()); c.title = driveStatusText(st); } // (keeping .icon-btn .cloud-btn)
});

// (nothing on a computer: see "Install as an app")
function installSettingsHTML() {
  if (standalone()) return `<p class="hint">✓ ${tr('Eneri is installed on this device.')}</p>`;
  if (installEvent) return `<p class="hint">${tr('Install Eneri so it opens like an app and keeps your progress safe.')}</p>
    <div class="row"><button class="btn primary install-go">📲 ${tr('Install app')}</button></div>`;
  if (isIOS) return `<p class="hint">${tr('On iPhone or iPad: tap <b>Share</b>, then <b>Add to Home Screen</b>. Installed, it opens like an app and Safari won’t clear your progress.')}</p>`;
  if (isAndroid) return `<p class="hint">${tr('Use your browser’s menu to install Eneri (in Chrome: ⋮ → <b>Install app</b> or <b>Add to Home screen</b>). Installed, it opens like an app and keeps your progress safe.')}</p>`;
  return '';
}

// ---- Reading aloud: turning it on (js/listen.js) ---------------------------
// Asked when a player's made (New player, if this device hasn't got it),
// and in Settings, Device settings: a microphone and a 32 MB download are a
// grown-up's call, and that's when one's there.  On the front page it's
// offered only to a grown-up (Boring) player, once, after their first
// lesson (the install card, if there is one, first); any player's front
// page shows a download under way, and how it went.  The download goes on
// if the page changes, and away from Eneri (listen.js); its progress
// shows wherever there's a .listen-status.
let listenFrac = null; // (while turning on: the download's progress)
let listenWhy = ''; // (what went wrong, the last try)
let listenAgain = false; // (a download from before, carried on in this visit)
function listenCardHTML(p) {
  if (!listen.supported() || listen.isOn()) return '';
  const going = listenFrac != null || listen.getting();
  if (!going && (!store.isBoring(p) || listen.declined() || p.unitsDone < 1 || installHTML())) return '';
  return `<div class="install listen-card">${going ? '' : `<span>🎙 ${tr('Read words aloud? Eneri listens on this device: nothing is recorded or sent. A one-time download of {mb} MB (Wi-Fi is best).', { mb: listen.MB })}</span>`}
    <span class="row">${going ? `<button class="btn small listen-yes" ${listenWhy && listenFrac == null ? '' : 'hidden'}>${tr('Try again')}</button>` : `<button class="btn primary small listen-yes">${tr('Yes!')}</button><button class="btn small listen-no">${tr('Not now')}</button>`}</span>
    <span class="listen-status" aria-live="polite">${listenWhy && listenFrac == null ? esc(listenWhy) : ''}</span></div>`;
}
const listenProgress = () => `<span class="listen-bar"><i style="width:${Math.round(100 * listenFrac)}%"></i></span> ${store.isBoring() ? tr('Downloading… {n}%', { n: Math.round(100 * listenFrac) }) : tr('Teaching the cat to listen… {n}%', { n: Math.round(100 * listenFrac) })}`;
const listenStatus = html => $$('.listen-status', app).forEach(el => { el.innerHTML = html; });
const listenLock = on => $$('.listen-yes, #listen', app).forEach(b => { b.disabled = on; });
async function listenOn({ again = false } = {}) {
  if (listenFrac != null) return;
  // (First the microphone: the phone may ask, for the browser and then
  // for the site; the download, after.)
  listenFrac = 0; listenWhy = ''; listenLock(true);
  listenStatus(again ? listenProgress() : `🎙️ ${tr('Allow the microphone when asked…')}`);
  const why = listenWhy = await listen.turnOn(f => { listenFrac = f; listenStatus(listenProgress()); }, { again });
  listenFrac = null; listenLock(false);
  const cb = $('#listen', app);
  if (cb) cb.checked = !why;
  listenStatus(why ? esc(why) : `✓ ${tr('Ready! Lessons will now ask you to read a word aloud.')}`);
  if (why) $$('.listen-card .listen-yes', app).forEach(b => { b.hidden = false; });
  else setTimeout(() => { const c = $('.listen-card', app); if (c) c.hidden = true; }, 5000);
}
function wireListen() {
  if (listenFrac != null) { listenStatus(listenProgress()); listenLock(true); }
  $('.listen-yes', app)?.addEventListener('click', () => listenOn());
  // A download started before (Yes, then Eneri left or closed): carried
  // on, once a visit, where it's shown (listen.js: the browser may have
  // gone on with it meanwhile).
  if (listen.getting() && !listenAgain && $('.listen-status', app)) { listenAgain = true; listenOn({ again: true }); }
  $('.listen-no', app)?.addEventListener('click', () => { listen.decline(); const c = $('.listen-card', app); if (c) c.hidden = true; });
  const cb = $('#listen', app);
  if (cb) cb.onchange = () => {
    if (cb.checked) return listenOn();
    listen.turnOff();
    listenStatus('');
    popAt(cb.closest('label'), tr('Reading aloud off'));
  };
}

function wireInstall() {
  const goBtn = $('.install-go', app);
  if (goBtn) goBtn.onclick = async () => {
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice.catch(() => ({}));
    installEvent = null;
    if (outcome === 'accepted') toast(tr('Installed!'));
    route();
  };
  const noBtn = $('.install-no', app);
  if (noBtn) noBtn.onclick = () => {
    try { localStorage.setItem('eneri-install-dismissed', '1'); } catch { /* ignore */ }
    const banner = $('.install', app);
    if (banner) banner.hidden = true;
  };
}
document.addEventListener('keydown', e => app._keyHandler?.(e));

function fa(text, cls = '') {
  return `<span class="fa ${cls}" lang="fa" dir="rtl">${esc(alone(text))}</span>`;
}

// A few seconds after each load (after the front-page cat's intro), the
// logo's letters sort themselves into "Irene" (Eneri backwards) and back:
// a CSS animation (.brand-word.flip).  Its timeline is anchored to the
// page load, so when the header is redrawn mid-animation the new copy
// carries on from the same point instead of starting over.
const LOGO_START = 4000, LOGO_END = LOGO_START + 4400;
// The first letter is always the capital: E becomes e as it hops to the
// end, i becomes I as it reaches the front, so the far end reads "Irene".
const ALT_CASE = { E: 'e', i: 'I' };
function brandWord() {
  const t = performance.now();
  const flip = t < LOGO_END;
  return `<span class="brand-word${flip ? ' flip' : ''}"${flip ? ` style="--flip-delay: ${Math.round(LOGO_START - t)}ms"` : ''}>${[...'Eneri'].map(c => ALT_CASE[c] ? `<span><span class="base">${c}</span><span class="alt">${ALT_CASE[c]}</span></span>` : `<span>${c}</span>`).join('')}</span>`;
}

// About 10s after each load (after the logo's round trip), the dot of the
// ن in اِنِری falls off, bounces and hops back: a nod to the Dots game.
// Meanwhile the word is spelled with ٮ (dotless beh, which in the middle
// of a word is ن without its dot) and the dot is a copy of the word
// clipped to just the dot, so it's all real text.  Where the dot is comes
// from drawing both spellings on a canvas and keeping what differs.
function dropTitleDot() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const word = $('.top .brand-fa .fa-word');
  const text = word?.textContent;
  if (!text?.includes('ن') || word.querySelector('.fa-dot')) return;
  const cs = getComputedStyle(word), px = parseFloat(cs.fontSize);
  const S = 4, W = Math.ceil(word.offsetWidth + px) * S, H = Math.ceil(2 * px) * S, BASE = 1.4 * px * S;
  const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  g.canvas.width = W; g.canvas.height = H;
  const draw = t => {
    g.clearRect(0, 0, W, H);
    g.font = `${cs.fontWeight} ${px * S}px ${cs.fontFamily}`;
    g.direction = 'rtl'; g.textAlign = 'right';
    g.fillText(t, W, BASE);
    return g.getImageData(0, 0, W, H).data;
  };
  const dotless = text.replace('ن', 'ٮ');
  const a = draw(text), b = draw(dotless);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 3; i < a.length; i += 4) {
    if (a[i] - b[i] < 20) continue;
    const p = (i - 3) / 4, x = p % W, y = (p / W) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 < 0 || x1 - x0 > px * S / 2 || y1 > BASE) return; // not the font we expect
  // In em, from the word's right edge and from its baseline.
  const em = v => v / (px * S);
  const pad = 0.05, right = em(W - x1 - 1) - pad, left = em(W - x0) + pad, top = em(BASE - y0) + pad, bottom = em(BASE - y1 - 1) - pad;
  const probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;width:0;height:0';
  word.append(probe);
  const baseline = (probe.getBoundingClientRect().bottom - word.getBoundingClientRect().top) / px;
  probe.remove();
  const h = word.offsetHeight / px, w = word.offsetWidth / px;
  const dot = document.createElement('span');
  dot.className = 'fa-dot';
  dot.textContent = text;
  dot.style.clipPath = `inset(${(baseline - top).toFixed(3)}em ${right.toFixed(3)}em ${(h - baseline + bottom).toFixed(3)}em ${(w - left).toFixed(3)}em)`;
  // Land below the line, clear of the kasra under the ن.
  dot.style.setProperty('--fall', `${(bottom + 0.42).toFixed(3)}em`);
  word.textContent = dotless;
  word.append(dot);
  const done = () => { if (dot.isConnected) { dot.remove(); word.textContent = text; } };
  dot.addEventListener('animationend', done);
  setTimeout(done, 2500);
}
setTimeout(dropTitleDot, 10000);

// Tap the 🔥: it flares up with sparks and says the streak (and the 🥶
// shimmer), then it's off to Progress.
document.addEventListener('click', e => {
  const a = e.target.closest('.streak-stat');
  if (!a || e.metaKey || e.ctrlKey || matchMedia('(prefers-reduced-motion: reduce)').matches || !a.animate) return;
  e.preventDefault();
  const p = store.current(), n = p ? store.liveStreak(p) : 0;
  const flame = $('.flame', a), r = flame.getBoundingClientRect();
  flame.animate([{ transform: 'none' }, { transform: 'scale(1.9) translateY(-3px) rotate(-8deg)', offset: .35 }, { transform: 'scale(1.5) rotate(6deg)', offset: .65 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
  for (let i = 0; i < 6; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    s.textContent = i % 3 ? '✨' : '🔥';
    s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;font-size:${i % 3 ? .8 : 1}rem`;
    document.body.append(s);
    const ang = -Math.PI / 2 + (i - 2.5) * 0.45, d = 34 + Math.random() * 16;
    s.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d + 26}px)) scale(1)`, opacity: 0 }],
      { duration: 650, easing: 'ease-out' }).finished.then(() => s.remove());
  }
  popAt(a, n ? `🔥 ${trn('{n} day in a row!', '{n} days in a row!', n)}` : `🔥 ${tr('Practice today to start a streak!')}`);
  setTimeout(() => { if (location.hash !== '#/progress') go('#/progress'); }, 750);
});

// "Day streak".  (The freezes saved up show on Progress only.)
const streakTitle = streak => trn('{n} day streak', '{n} day streak', streak);

const NOBODY = '<svg viewBox="0 0 24 24" width="27" height="27"><circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0z" fill="currentColor"/></svg>';
function header(p, { back } = {}) {
  const streak = p ? store.liveStreak(p) : 0;
  return `
    <header class="top">
      ${back ? `<a class="icon-btn" href="${back}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : `<a class="brand home-link" href="./" title="${tr('Front page')}"><img class="brand-cat" src="icons/cat.svg?v=799ddd03e9" alt="">${brandWord()}</a>`}
      ${p ? `<div class="stats">
        <a class="stat streak-stat" href="#/progress" title="${streakTitle(streak)}"><span class="flame">🔥</span> ${streak}</a>
        <a class="stat" href="#/progress" title="${tr('Experience')}">💎 ${p.xp}</a>
        ${drive.connected() ? `<button class="icon-btn cloud cloud-btn ${cloudClass()}" title="${esc(driveStatusText(drive.getStatus()))}">☁️</button>` : ''}
        <button class="avatar player-menu-btn">${avatarHTML(p.avatar)}</button>
      </div>` : `<div class="stats">${langButtonHTML()}${themeButtonHTML()}${drive.connected() ? `<button class="icon-btn cloud cloud-btn ${cloudClass()}" title="${esc(driveStatusText(drive.getStatus()))}">☁️</button>` : ''}${(location.hash.split('/')[1] ?? '') === 'device' // (on This device, the way back to the players instead)
        ? `<a class="avatar front-cat" href="#/profiles" title="${tr('Front page')}">${NOBODY}</a>`
        // (Elsewhere without a player, as on "Who's playing?": the circle is
        // still who's here, the player who played last (the window's cat
        // goes by them), or nobody (a new device, or after Lock): the grey
        // head.  A tap: a menu: in as the last player, and Device settings.)
        : `<button class="avatar front-cat front-menu-btn${store.current() ? ' front-player' : ''}"${store.current()?.settings?.color ? ` data-tint="${store.current().settings.color}"` : ''}>${store.current() ? avatarHTML(store.current().avatar) : NOBODY}</button>`}</div>`}
      <a class="brand-fa home-link" href="./" lang="fa" dir="rtl" title="${tr('Front page')}"><img class="brand-cat flip" src="icons/cat.svg?v=799ddd03e9" alt=""><span class="fa-word">اِنِری</span></a>
    </header>`;
}

// While a player's emoji is away flying, the logo cat sits in its circle
// (keep the circle, hide the emoji).
// (pop: it springs in; not on the page just opened, where it's simply
// there, waiting.)
function standIn(el, on = true, { pop = true } = {}) {
  $('.avatar-cat', el)?.remove();
  el.style.fontSize = on ? '0px' : '';
  if (!on) return;
  const cat = document.createElement('img');
  cat.className = 'avatar-cat';
  cat.src = 'icons/cat.svg?v=799ddd03e9';
  cat.alt = '';
  el.prepend(cat);
  if (pop) cat.animate?.([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2, .9, .3, 1.4)' });
}

// A player's emoji spirals in big from `from` to the middle of the screen;
// there it can flip over into another emoji (`swapTo`: switching player);
// then `then` opens their page underneath it, and it spirals out, shrinking,
// into its place in the new page's top bar.
// face: what flies, if not what's in from (the grey head on "Who's
// playing?" sends off the player picked).
function flyAvatar(from, { swapTo, then, face }) {
  if (app._picking) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !from.animate) return then();
  const r = from.getBoundingClientRect(), px = parseFloat(getComputedStyle(from).fontSize);
  const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
  const fly = document.createElement('span');
  fly.className = 'avatar-fly';
  fly.innerHTML = face ?? from.innerHTML;
  $('.pin-lock', fly)?.remove();
  // Drawn at its biggest and scaled down (not up), so it's sharp in the middle.
  const xc = innerWidth / 2, yc = innerHeight * 0.42, big = Math.min(innerWidth * 0.62, innerHeight * 0.4, 280) / px;
  fly.style.cssText = `left:${x0}px;top:${y0}px;font-size:${px * big}px`;
  document.body.append(fly);
  standIn(from);
  app._picking = true;
  const at = (x, y, k, turn = 0) => `translate(calc(-50% + ${x - x0}px), calc(-50% + ${y - y0}px)) scale(${k / big}) rotateY(${turn}deg)`;
  const move = (frames, o) => fly.animate(frames.map(transform => ({ transform })), { fill: 'forwards', ...o }).finished;
  // A spiral about the middle (xc, yc): in, winding down onto it, or out,
  // unwinding from it to (x, y).  Offsets are measured in screen-sized
  // units, so the circles are as wide as the screen allows and stay on it.
  const sx = innerWidth / 2, sy = yc, ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const spiral = (x, y, k0, k1, inward, turns = 0.5) => { // half a turn: a swoop, not a whirl
    const vx = (x - xc) / sx, vy = (y - yc) / sy, frames = [];
    for (let i = 0; i <= 40; i++) {
      const e = ease(i / 40), a = 2 * Math.PI * turns * (inward ? e : -(1 - e)), r = inward ? 1 - e : e;
      const ux = vx * Math.cos(a) - vy * Math.sin(a), uy = vx * Math.sin(a) + vy * Math.cos(a);
      frames.push(at(xc + ux * r * sx, yc + uy * r * sy, k0 + (k1 - k0) * e));
    }
    return frames;
  };
  move(spiral(x0, y0, 1, big, true), { duration: 700 })
    .then(() => swapTo && move([at(xc, yc, big), at(xc, yc, big * 1.1, 90)], { duration: 160, easing: 'ease-in' })
      .then(() => { fly.innerHTML = avatarHTML(swapTo); return move([at(xc, yc, big * 1.1, -90), at(xc, yc, big)], { duration: 220, easing: 'cubic-bezier(.2, .9, .3, 1.3)' }); }))
    .then(() => {
      app._picking = false;
      then();
      // The page renders on hashchange, a moment later: wait for its
      // top-bar avatar (a few frames at most), then land on it.
      let tries = 0;
      const land = () => {
        const dest = $('.top .avatar');
        if ((!dest || dest === from) && ++tries < 20) return requestAnimationFrame(land);
        if (!dest || dest === from) {
          standIn(from, false);
          move([at(xc, yc, big), at(xc, yc, big * 0.6)], { duration: 250 }).then(() => fly.remove());
          fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
          return;
        }
        const d = dest.getBoundingClientRect(), k = parseFloat(getComputedStyle(dest).fontSize) / px;
        standIn(dest, true, { pop: false });
        move(spiral(d.left + d.width / 2, d.top + d.height / 2, big, k, false), { duration: 850, delay: 60 }).then(() => {
          standIn(dest, false);
          fly.remove();
          dest.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
        });
      };
      requestAnimationFrame(land);
    });
}

// The first lesson of the day: the streak's number flips up from the old
// count to the new one, flames burst from it, and the cat and the
// player's emoji hop together.
function statHTML(icon, n, label, cls = '') {
  return `<span class="${cls}"><b><span class="i">${icon}</span> <span class="n">${n}</span></b><small>${label}</small></span>`;
}

function streakTick(stat, from, to, pair, wait = 1500) {
  const n = $('.n', stat);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !n.animate) return;
  n.textContent = from;
  setTimeout(() => {
    if (!stat.isConnected) return;
    n.animate([{ transform: 'none' }, { transform: 'translateY(-70%) scale(.5)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
      n.textContent = to;
      n.animate([{ transform: 'translateY(70%) scale(.5)', opacity: 0 }, { transform: 'scale(1.7)', opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
      stat.classList.add('lit');
      if (store.isBoring()) return; // (Boring: the number, no flames)
      const r = $('.i', stat).getBoundingClientRect();
      for (let k = 0; k < 9; k++) {
        const f = document.createElement('span');
        f.className = 'spark';
        f.textContent = k % 3 ? '🔥' : '✨';
        f.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
        document.body.append(f);
        const a = -Math.PI / 2 + (k - 4) * 0.36, d = 50 + Math.random() * 40;
        f.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1)`, opacity: 0 }],
          { duration: 800, easing: 'cubic-bezier(.2, .7, .3, 1)' }).finished.then(() => f.remove());
      }
      pair?.animate([{ transform: 'none' }, { transform: 'translateY(-22px)', offset: 0.3 }, { transform: 'none', offset: 0.55 }, { transform: 'translateY(-10px)', offset: 0.78 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
      if (!store.isBoring()) sound.meow({ pitch: 1.35 });
    });
  }, wait);
}

// Every letter in alphabet order, then the hamze forms (ء ئ أ ؤ), which
// aren't letters of the alphabet of their own.
const ALPHABET = [...ALPHABET_ORDER, ...UNITS.flatMap(u => u.letters).filter(l => !ALPHABET_ORDER.includes(l))];

// ---- Profiles ------------------------------------------------------------------

let riddledAt = -Infinity; // (the last riddle on the front page: one a minute at most)
function renderProfiles() {
  setColor(null);
  const ps = store.profiles();
  app._keyHandler = null;
  app.innerHTML = `
    ${header(null)}
    <main class="card center">
      <p class="lead tagline">${tr('Learn to read and write Persian (Farsi), one letter at a time.')}<br><span class="fa" lang="fa" dir="rtl">خواندن و نوشتن فارسی، حرف به حرف.</span></p>
      <div class="sill">${windowSVG()}<button class="mascot-btn">${CAT_SVG}</button></div>
      <h1 class="title knock-title"><span class="knock">${tr('Knock knock!')} 🐾</span> <span class="who">${tr('Who’s there?')}</span></h1>
      ${installHTML()}
      <div class="profile-list">
        ${ps.map(p => `<button class="profile${ps.length > 1 && p.id === store.current()?.id ? ' last' : ''}" data-id="${p.id}"${p.settings?.color ? ` data-tint="${p.settings.color}"` : ''}><span class="avatar big">${avatarHTML(p.avatar)}${lockMark(p, 'pin-lock')}</span><span>${esc(p.name)}</span><small>${tr('{done} / {total} lessons', { done: p.unitsDone, total: UNITS.length })}</small>${pgoalHTML(p)}${store.liveStreak(p) ? `<small class="pstreak">🔥 ${trn('{n} day', '{n} days', store.liveStreak(p))}</small>` : ''}</button>`).join('')}
        <a class="profile add" href="#/new"><span class="avatar big">＋</span><span>${tr('New player')}</span></a>
      </div>
      ${ps.length > 1 ? boardHTML(ps) : ''}
      ${drive.connected() ? '' : `<p class="hint">${tr('Played on another device?')} <button class="btn small drive-connect">🔗 ${tr('Restore from Google Drive')}</button><br><small>${tr('Brings back every player saved in that Google account.')}</small></p>`}
    </main>
    <footer class="page-foot">
      <p class="hint foot">${drive.connected() ? '' : `${tr('Progress stays on this device unless you connect Google Drive.')}<br>`}${footLinks()}</p></footer>`;
  sortable($('.profile-list', app));
  $$('.profile[data-id]', app).forEach(b => b.onclick = async () => {
    if (app._picking) return;
    const q = store.profiles().find(x => x.id === b.dataset.id);
    if (!q || !await unlock(q)) return;
    store.select(q.id);
    flyAvatar($('.avatar', b), { then: () => { go('#/'); matchLang(q); } });
  });
  // Two voices: "Knock knock!" (whoever's at the window) and "Who's
  // there?" (the cat, in the accent color; the players below answer it).
  // Tap "Knock knock!": two knocks, and it jolts with each.  Tap "Who's
  // there?": the player who's in answers, their card flashing twice.
  const knockWords = $('.knock-title .knock', app), who = $('.knock-title .who', app);
  knockWords.classList.add('knocker');
  knockWords.onclick = () => {
    sound.knock();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const delay of [0, 340]) knockWords.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 150, delay, easing: 'ease-out' });
  };
  const mine = $(`.profile[data-id="${store.current()?.id}"]`, app);
  if (mine) {
    who.classList.add('knocker');
    who.onclick = () => flashCard(mine);
  }
  // Tap the cat: it swats the dot and meows.  Three quick taps and it
  // spins all the way round instead, chasing its tail.
  const cat = $('.mascot-btn', app);
  let taps = [];
  // At night outside the window, the cat's eyes glow and it dozes sooner.
  const night = skyNow().phase === 'night';
  $('svg', cat).classList.toggle('glow', night);
  windowCat(cat, { sleepAfter: night ? 12000 : 30000 });
  catWants(cat); // (wants.js: a word in a bubble, three things on the sill)
  // The shutters' butterfly, out and about (butterfly.js).
  flutter(app, { cat, delay: 20000 }); // after the logo's dance
  // Now and then, a tap gets a riddle instead (riddles.js: English puns):
  // one tap in five, at most once a minute.  (It was a ? bubble by the
  // cat's head, which popped up by itself: in the way.)
  $('.sill', app)._riddle = () => riddle(cat); // (for the playtest)
  cat.onclick = () => {
    if (cat._wake()) return;
    const svg = $('svg', cat), now = performance.now();
    if (lang === 'en' && now - riddledAt > 60000 && Math.random() < 0.2 && !document.querySelector('.riddle')) { riddledAt = now; return riddle(cat); }
    taps = [...taps.filter(t => now - t < 1000), now];
    if (taps.length >= 3 && !svg.classList.contains('spin')) {
      taps = [];
      svg.classList.remove('swat');
      svg.classList.add('idle', 'spin');
      setTimeout(() => svg.classList.remove('spin'), 1100);
      sound.meow({ pitch: 1.25 });
      sound.meow({ delay: 0.55, pitch: 1.4 });
      return;
    }
    if (svg.classList.contains('spin')) return;
    svg.classList.remove('swat');
    void svg.getBoundingClientRect();
    svg.classList.add('idle', 'swat');
    clearTimeout(cat._t);
    cat._t = setTimeout(() => svg.classList.remove('swat'), 900);
    sound.meow({ pitch: 0.9 + Math.random() * 0.3 });
  };
  wireInstall();
  wireListen();
  wireDrive();
}

// A player's card flashes, in their color (a glow only, with less motion).
function flashCard(card) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  card.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); // (below the fold on a phone)
  const off = { boxShadow: '0 0 0 0 transparent', scale: 1 };
  card.animate([off, { boxShadow: '0 0 0 5px var(--accent)', borderColor: 'var(--accent)', scale: calm ? 1 : 1.06 }, off], { duration: 450, iterations: 2, easing: 'ease-in-out' });
}

// Drag a player's card to move it (store.setOrder): with a mouse as soon as
// it moves; on touch after a short press, so a tap still picks the player
// and a swipe still scrolls.  The others slide out of the way.
function sortable(list) {
  const cards = () => $$('.profile[data-id]', list);
  if (cards().length < 2) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let d = null, swallow = false;
  const place = (x, y) => { // the card under the pointer, where it was grabbed
    const c = d.card;
    c.style.translate = '';
    const r = c.getBoundingClientRect();
    c.style.translate = `${x - d.gx - r.left}px ${y - d.gy - r.top}px`;
  };
  const start = () => {
    d.live = true;
    const r = d.card.getBoundingClientRect();
    d.gx = d.x - r.left; d.gy = d.y - r.top;
    d.card.classList.add('dragging');
    try { d.card.setPointerCapture(d.id); } catch {}
    if (d.touch) navigator.vibrate?.(10);
  };
  const reorder = (x, y) => {
    const over = cards().find(c => { // where it is, not where it's sliding from
      if (c === d.card) return false;
      const r = c.getBoundingClientRect(), [tx = 0, ty = 0] = getComputedStyle(c).translate.split(' ').map(parseFloat).map(v => v || 0);
      return x >= r.left - tx && x <= r.right - tx && y >= r.top - ty && y <= r.bottom - ty;
    });
    if (!over) return;
    const all = cards(), before = new Map(all.map(c => [c, c.getBoundingClientRect()]));
    if (all.indexOf(over) > all.indexOf(d.card)) over.after(d.card); else over.before(d.card);
    if (!calm) for (const c of all) {
      if (c === d.card) continue;
      const a = before.get(c), b = c.getBoundingClientRect();
      if (a.left !== b.left || a.top !== b.top) c.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 180, easing: 'ease-out' });
    }
  };
  const end = drop => {
    const c = d?.card;
    clearTimeout(d?.timer);
    if (d?.live) {
      const from = c.style.translate;
      c.classList.remove('dragging');
      c.style.translate = '';
      if (!calm && from) c.animate([{ translate: from }, { translate: '0 0' }], { duration: 160, easing: 'ease-out' });
      swallow = true; setTimeout(() => { swallow = false; }, 400);
      const ids = cards().map(e => e.dataset.id);
      if (drop && ids.join() !== store.profiles().map(p => p.id).join()) store.setOrder(ids);
    }
    d = null;
  };
  list.addEventListener('pointerdown', e => {
    const card = e.target.closest('.profile[data-id]');
    if (!card || e.button > 0 || app._picking) return;
    d = { card, id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', live: false };
    if (d.touch) d.timer = setTimeout(() => d && start(), 350);
  });
  list.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.live) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      if (d.touch) return end(false); // moved before the press: a swipe
      start();
    }
    place(e.clientX, e.clientY);
    reorder(e.clientX, e.clientY);
    place(e.clientX, e.clientY);
  });
  list.addEventListener('pointerup', () => end(true));
  list.addEventListener('pointercancel', () => end(false));
  list.addEventListener('touchmove', e => { if (d?.live) e.preventDefault(); }, { passive: false });
  list.addEventListener('contextmenu', e => { if (d) e.preventDefault(); });
  list.addEventListener('dragstart', e => e.preventDefault());
  // The click after a drag isn't a pick.
  list.addEventListener('click', e => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
}

// Family board: this week's XP, streaks and lessons done, side by side.
function boardHTML(ps) {
  const rows = ps.map(p => ({ p, week: store.xpWeek(p), streak: store.liveStreak(p) }))
    .sort((a, b) => b.week - a.week || b.streak - a.streak);
  const medal = ['🥇', '🥈', '🥉'];
  return `<section class="board">
    <h2>${tr('Top 🐈‍⬛🐈‍⬛ this week')}</h2>
    <table>
      <thead><tr><th></th><th>${tr('Player')}</th><th>💎 ${tr('XP')}</th><th>🔥 ${tr('Streak')}</th><th>📖 ${tr('Lessons')}</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr>
        <td>${r.week ? medal[i] ?? '' : ''}</td>
        <td class="who">${avatarHTML(r.p.avatar)} ${esc(r.p.name)}</td>
        <td>${r.week}</td>
        <td>${r.streak}</td>
        <td>${r.p.unitsDone}</td>
      </tr>`).join('')}</tbody>
    </table>
  </section>`;
}

// The first emoji (grapheme) of a string, or '' if it isn't one.
function firstEmoji(text) {
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text.trim())].map(x => x.segment) : [...text.trim()];
  const g = seg[0] ?? '';
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) ? g : '';
}

function avatarPickerHTML(current) {
  const photo = isPhoto(current);
  const custom = AVATARS.includes(current) || photo ? '' : current;
  return `<div class="avatars">${AVATARS.map(a => `<button type="button" class="avatar-pick ${a === current ? 'on' : ''}" data-a="${a}">${a}</button>`).join('')}</div>
    <div class="avatar-more">
      <label class="custom-avatar">${tr('Or any emoji:')} <input name="customAvatar" maxlength="16" placeholder="🐞" value="${esc(custom)}" inputmode="text" autocomplete="off"></label>
      ${`<button type="button" class="photo-pick ${photo ? 'on' : ''}"><span class="photo-face">${photo ? avatarHTML(current) : '📷'}</span> <span class="photo-label">${photo ? tr('New photo') : tr('Or a photo')}</span></button>`}
    </div>`;
}

// Wire a picker inside root; onPick(emoji) is called with the chosen one.
function wireAvatarPicker(root, onPick) {
  $$('.avatar-pick', root).forEach(b => b.onclick = () => {
    $$('.avatar-pick', root).forEach(x => x.classList.toggle('on', x === b));
    const input = $('input[name=customAvatar]', root);
    if (input) input.value = '';
    onPick(b.dataset.a);
  });
  const input = $('input[name=customAvatar]', root);
  const photo = $('.photo-pick', root);
  const unPhoto = () => {
    if (!photo) return;
    photo.classList.remove('on');
    $('.photo-face', photo).textContent = '📷';
    $('.photo-label', photo).textContent = tr('Or a photo');
  };
  $$('.avatar-pick', root).forEach(b => b.addEventListener('click', unPhoto));
  if (input) input.oninput = () => {
    const e = firstEmoji(input.value);
    if (!e) return;
    $$('.avatar-pick', root).forEach(x => x.classList.remove('on'));
    unPhoto();
    onPick(e);
  };
  // A photo, taken in the photobooth (the front camera; no uploads).
  if (photo) photo.onclick = async () => {
    const url = await photobooth();
    if (!url) return;
    $$('.avatar-pick', root).forEach(x => x.classList.remove('on'));
    if (input) input.value = '';
    photo.classList.add('on');
    $('.photo-face', photo).innerHTML = avatarHTML(url);
    $('.photo-label', photo).textContent = tr('New photo');
    photo.animate?.([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 250 });
    onPick(url);
  };
}

// Another player on this device with this name (capitals and extra spaces
// aside): two Saras on "Who's playing?" end with one playing on the
// other's progress.  (Two devices each making one before syncing can't
// be caught.)
const nameKey = n => n.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
const nameTaken = (name, exceptId) => store.profiles().find(q => q.id !== exceptId && nameKey(q.name) === nameKey(name));

function renderNewProfile() {
  setColor(null);
  let avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  app._keyHandler = null;
  app.innerHTML = `
    ${header(null)}
    <main class="card narrow">
      <h1 class="title">${tr('New player')}</h1>
      <form class="form" autocomplete="off">
        <label>${tr('Name')} <input name="name" required maxlength="24" placeholder="${tr('Name')}"></label>
        <fieldset><legend>${tr('Pick an avatar')}</legend>
          ${avatarPickerHTML(avatar)}
        </fieldset>
        <fieldset class="new-pin"><legend>${tr('PIN (optional)')}</legend>
          <small class="hint">${tr('It’s asked when someone picks this player, and before deleting.')}</small>
          <div class="pin-here"></div>
        </fieldset>
        <fieldset><legend>${tr('Do you already speak Persian?')}</legend>
          <label class="radio"><input type="radio" name="speaks" value="1"><span>${tr('Yes, I just can’t read it yet <small>(pictures first; English and Pinglish start hidden)</small>')}</span></label>
          <label class="radio"><input type="radio" name="speaks" value="0" checked><span>${tr('I’m learning the language too <small>(adds English and Pinglish)</small>')}</span></label>
        </fieldset>
        ${styleFieldHTML(false)}
        ${listen.supported() && !listen.isOn() && !listen.getting() ? `<fieldset><legend>${tr('Reading aloud')}</legend>
          <small class="hint">${tr('Eneri listens on this device: nothing is recorded or sent. A one-time download of {mb} MB.', { mb: listen.MB })}</small>
          <label class="check"><input type="checkbox" name="listen"> <span>${tr('Read words aloud, in lessons')}</span></label>
        </fieldset>` : ''}
        <fieldset><legend>${tr('Where to start?')}</legend>
          <small class="hint">${tr('Coming back, or already know some letters? Pick the first lesson you need. Everything before it will be unlocked.')}</small>
          <label>${tr('Start with lesson')}
            <select name="start">
              ${UNITS.map((u, i) => `<option value="${i}">${i + 1}: ${u.letters.join(' ')}${i === 0 ? ` ${tr('(the beginning)')}` : ''}</option>`).join('')}
            </select>
          </label>
        </fieldset>
        <button class="btn primary" type="submit">${tr('Start learning')}</button>
      </form>
    </main>`;
  wireAvatarPicker(app, a => { avatar = a; });
  // An optional PIN, chosen on the pad; kept till the player is made.
  let pin = null;
  const pinHere = () => {
    const box = $('.pin-here', app);
    box.innerHTML = pin
      ? `<div class="row"><span class="pin-ok">🔒 ${tr('PIN set')}</span><button type="button" class="btn small" data-pin="set">${tr('Change PIN')}</button><button type="button" class="btn small" data-pin="off">${tr('Remove PIN')}</button></div>`
      : `<div class="row"><button type="button" class="btn small" data-pin="set">🔒 ${tr('Set a PIN')}</button></div>`;
    $$('[data-pin]', box).forEach(b => b.onclick = async () => {
      if (b.dataset.pin === 'off') pin = null;
      else pin = await newPin({ name: $('input[name=name]', app).value.trim() || tr('New player') }, avatarHTML(avatar)) ?? pin;
      pinHere();
    });
  };
  pinHere();
  const nameIn = $('input[name=name]', app);
  nameIn.oninput = () => { nameIn.setCustomValidity(''); nameIn.classList.remove('taken'); };
  $('form', app).onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const same = nameTaken(f.get('name'));
    if (same) {
      nameIn.setCustomValidity(tr('There’s already a player called {name}. If that’s you, pick {name} instead; or choose another name, like {name} B.', { name: same.name }));
      nameIn.classList.add('taken');
      nameIn.reportValidity();
      return;
    }
    const prof = store.createProfile({ name: f.get('name').trim() || tr('Player'), avatar, speaks: f.get('speaks') === '1', lang }); // (the page's: they chose in it)
    if (f.get('style') === 'boring') store.update(q => { q.settings.style = 'boring'; });
    if (pin) { store.setPin(prof.id, pin); setOpen(prof.id); }
    const startAt = Number(f.get('start')) || 0;
    if (startAt > 0) store.update(q => { q.unitsDone = startAt; });
    store.requestPersistence();
    if (f.get('listen')) listenOn(); // (the microphone asked now, while whoever made the player is here; the download, on the front page)
    go('#/');
  };
  $('input[name=name]', app).focus();
}

// ---- Home ------------------------------------------------------------------------

// Set when a lesson unlocks the next one: the next time the path is on
// screen, the finished bubble fills in and the new one pops open (once).
let pendingUnlock = null;

function animateUnlock() {
  if (pendingUnlock == null) return;
  const nodes = [...$$('.path .node[data-unlock]', app)];
  if (!nodes.length) return;
  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    pendingUnlock = null;
    nodes.forEach(n => n.classList.add(n.dataset.unlock));
    walkCat();
  }, { threshold: 0.6 });
  nodes.forEach(n => io.observe(n));
}

// A lesson's gift for the cat (wardrobe.js): what it brought, the word
// big (a tap says it), and the way to the wardrobe (on: how many it put on,
// one per spot).  The cat above, a tap away from the wardrobe too.  The first lesson
// opens the wardrobe, and brings its first thing (آب, a splash of water).
function giftHTML(p, unit, gifts, on = gifts.length) {
  const s = p.settings;
  if (!gifts.length) return '';
  return `<section class="gift">
    <h2>${unit === 0 ? `🎩 ${tr('The cat has a wardrobe now!')}` : `🎁 ${trn('Something new for the cat!', 'Some new things for the cat!', gifts.length)}`}</h2>
    <div class="gift-items${gifts.length > 2 ? ' many' : ''}">${gifts.map(i => `<button class="gift-item" data-fa="${esc(i.fa ?? '')}">${itemSVG(i)}
      ${i.fa ? `<span class="fa" lang="fa" dir="rtl">${esc(i.fa)}</span>` : ''}
      ${s.english || !i.fa ? `<small class="en">${esc(i.en)}</small>` : ''}${s.pinglish && i.pg ? `<small class="pg">${esc(i.pg)}</small>` : ''}</button>`).join('')}</div>
    <p class="hint">${gifts.length === 1 ? tr('It’s wearing it now. Change it in the wardrobe.') : on === gifts.length ? tr('It’s wearing them now. Change them in the wardrobe.') : tr('It’s wearing some of them now. The rest are in the wardrobe.')}</p>
    <div class="row center"><a class="btn" href="#/wardrobe">🎩 ${tr('Wardrobe')}</a></div>
  </section>`;
}

// The done screen's cat puts on what the lesson brought: a moment in, it
// hops, and there it is, with a sparkle and a ding.  (A tap on the thing
// says its word.)
function giftCat(root, gifts) {
  fitItems(root);
  $$('.gift-item', root).forEach(b => b.onclick = () => { if (b.dataset.fa) say(b.dataset.fa); });
  const cat = $('.done-pair .dressed-cat', root), put = () => {
    const svg = cat && $('svg', cat);
    if (svg) svg.innerHTML = outfitSVG(worn(store.current()));
  };
  if (calmMotion() || !cat?.animate) return put();
  setTimeout(() => {
    if (!cat.isConnected) return;
    cat.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.06, .95)', offset: .4 }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
    setTimeout(() => {
      put();
      sound.chime(5);
      $('svg', cat).animate([{ opacity: 0, transform: 'translateY(-16px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
    }, 200);
  }, 2600);
}

// "Now you can read": the sentences and stories this lesson's letters
// made readable (their last new letter is in it).  One sentence, big, to
// read right there (a tap shows its meaning), and the new stories, each a
// link that opens it.
function canReadHTML(unit, vowels) {
  const sents = SENTENCE_LIST.filter(s => s.unit === unit);
  const stories = STORY_LIST.map((st, i) => [st, i]).filter(([st]) => st.unit === unit);
  if (!sents.length && !stories.length) return '';
  const s = sents.length ? sents[Math.floor(Math.random() * sents.length)] : null;
  return `<section class="can-read">
    <h2>📖 ${tr('Now you can read')}</h2>
    ${s ? `<button class="can-read-sent"><span class="fa" lang="fa" dir="rtl">${esc(shownSentence(s.fa, vowels))}</span><span class="en" hidden>${esc(s.en)}</span></button>
    <p class="hint">${tr('Read it out loud, then tap it to check.')}${sents.length > 1 ? ` <a href="#/read/sentences">${trn('{n} more new sentence', '{n} more new sentences', sents.length - 1)}</a>` : ''}</p>` : ''}
    ${stories.length ? `<div class="row center">${stories.map(([st, i]) => `<a class="btn primary" href="#/read/stories/${i}">${st.emoji} ${tr('A new story: {title}', { title: `<span class="fa" lang="fa" dir="rtl">${esc(st.title)}</span>` })}</a>`).join('')}</div>` : ''}
  </section>`;
}

// The lessons snake: each row of the grid runs back the way the one
// above came, so the next lesson is always beside the last, and a line
// joins them in order.  The grid itself picks how many fit in a row
// (auto-fill, cells of --cell); this puts each lesson in its cell, and
// does it again when the width changes.
function layPath() {
  const ol = $('.path', app), svg = $('.path-line', app);
  if (!ol || !svg) return;
  const cs = getComputedStyle(ol), gap = parseFloat(cs.columnGap) || 0;
  const n = Math.max(1, Math.floor((ol.clientWidth + gap) / (parseFloat(cs.getPropertyValue('--cell')) + gap)));
  if (Number(ol.dataset.cols) !== n) {
    ol.dataset.cols = n;
    [...ol.children].forEach((li, i) => {
      const r = Math.floor(i / n), c = i % n;
      li.style.gridArea = `${r + 1} / ${r % 2 ? n - c : c + 1}`;
      if (li.classList.contains('cat')) li.classList.toggle('flip', r % 2 === 0); // the cat faces on, the way its row runs (rows 1, 3, … run leftwards)
    });
  }
  drawPath(ol, svg, n);
}
addEventListener('resize', layPath);
document.fonts?.ready.then(layPath);

// The line from each lesson to the next: from rim to rim along a row, and
// around the end of a row as a curve out to the side.  Walked, it is
// solid and red; ahead, thin and pale.  The step the cat is about to take (a lesson just
// unlocked) stays undrawn till walkCat draws it.
function drawPath(ol, svg, cols) {
  const gap = 5, out = 28;
  const pts = [...ol.children].map(li => {
    const b = $('.bubble', li) || $('.path-cat', li), r = b.offsetWidth / 2;
    return { x: li.offsetLeft + b.offsetLeft + r, y: li.offsetTop + b.offsetTop + r, r, li };
  });
  svg.innerHTML = pts.slice(1).map((b, k) => {
    const a = pts[k], dx = b.x - a.x, dy = b.y - a.y;
    let d;
    if (cols > 1 && Math.abs(dx) < 1) {
      const s = a.x > ol.clientWidth / 2 ? 1 : -1, x = a.x + s * (a.r + gap), c = a.x + s * (a.r + out);
      d = `M${x} ${a.y}C${c} ${a.y} ${c} ${b.y} ${x} ${b.y}`;
    } else {
      const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      d = `M${a.x + ux * (a.r + gap)} ${a.y + uy * (a.r + gap)}L${b.x - ux * (b.r + gap)} ${b.y - uy * (b.r + gap)}`;
    }
    const li = b.li, walked = !li.classList.contains('locked');
    const hold = li.dataset.unlock === 'arriving' && !li.dataset.walked;
    return `<path data-to="${k + 1}" class="${walked ? 'walked' : ''}${hold ? ' hold' : ''}" d="${d}"/>`;
  }).join('');
}

// The player's cat, dressed (wardrobe.js), has a place of its own on the
// path: between the last lesson done and the next, on the line (at the
// end, all done, it's in its mortarboard, unless it has put on something
// else since).  Just after a lesson it's away, walking over (walkCat).
// The lesson path (home), or a stretch of it, lessons lo to hi (the /fun
// demos): a bubble a lesson, the cat by the next one.
function pathHTML(p, lo = 0, hi = UNITS.length) {
  const next = p.unitsDone;
  return `<div class="path-wrap"><svg class="path-line"></svg><ol class="path">
          ${UNITS.map((u, i) => {
            if (i < lo || i >= hi) return '';
            const state = i < next ? 'done' : i === next ? 'next' : 'locked', wait = i === next && store.reviewsOwed(p);
            const label = u.letters.join(u.letters.length > 3 ? '\u2009' : ' '); // (four, the hamzas: thin spaces)
            const unlock = pendingUnlock == null ? '' : i === pendingUnlock && state === 'next' ? 'unlocking' : i === pendingUnlock - 1 && state === 'done' ? 'just-done' : '';
            return `<li class="node ${state}${wait ? ' waiting' : ''}" style="--i:${i}"${unlock ? ` data-unlock="${unlock}"` : ''}>
              ${state === 'locked' || wait
                ? `<button class="bubble">${fa(label)}<span class="num">${i + 1}</span></button>`
                : `<a class="bubble" href="#/lesson/${i + 1}">${fa(label)}<span class="num">${i + 1}</span></a>`}
              ${wait ? `<a class="start-tag" href="#/practice">${tr('Review first')}</a>` : state === 'next' ? `<a class="start-tag" href="#/lesson/${i + 1}">${i === 0 ? tr('Start') : tr('Next')}</a>` : ''}
              ${starsHTML(p, i)}
            </li>`;
          }).toSpliced(Math.min(next, UNITS.length), 0, next >= lo && next <= hi ? pathCatHTML(p) : '').join('')}
        </ol></div>`;
}

function pathCatHTML(p) {
  if (store.isBoring(p)) return '';
  const at = Math.min(p.unitsDone, UNITS.length), arriving = pendingUnlock === at;
  return `<li class="node cat${at >= UNITS.length ? ' grad' : ''}"${arriving ? ' data-unlock="arriving"' : ''}>${catHTML(p, `path-cat${arriving ? ' away' : ''}`)}</li>`;
}

// The little cat on the path trots from the lesson just done to the one
// it unlocked, in a few hops along the line, drawing it as it goes, and
// sits on it.
function walkCat() {
  const from = $('.path .node[data-unlock="just-done"] .bubble', app), to = $('.path .node.cat', app);
  const sit = to && $('.path-cat', to);
  if (!sit) return;
  const seg = $(`.path-line path[data-to="${[...to.parentElement.children].indexOf(to)}"]`, app);
  const done = () => { to.dataset.walked = 1; seg?.classList.remove('hold'); sit.classList.remove('away'); };
  if (!from || !seg || !sit.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  // (It sets off from on top of the lesson it just did.)
  const a = from.getBoundingClientRect(), b = sit.getBoundingClientRect(), size = b.width;
  const x0 = a.left + a.width / 2 - size / 2 + scrollX, y0 = a.top + a.height / 2 - size * 0.75 + scrollY;
  const x1 = b.left + scrollX, y1 = b.top + scrollY;
  const cat = sit.cloneNode(true);
  cat.classList.remove('away'); cat.classList.add('walking');
  cat.style.cssText = `left:${x0}px;top:${y0}px;width:${size}px;height:${size}px`;
  document.body.append(cat);
  // Where the cat is at t.  Along a row: straight across, above the
  // bubbles.  Round the end of one: down onto the line, along the curve,
  // and up onto the next bubble.
  const L = seg.getTotalLength(), p0 = seg.getPointAtLength(0), p1 = seg.getPointAtLength(L);
  const turn = Math.abs(p1.y - p0.y) > 1;
  const o = seg.ownerSVGElement.getBoundingClientRect(), ox = o.left + scrollX - size / 2, oy = o.top + scrollY - size * 0.7;
  const at = turn
    ? t => {
      const q = seg.getPointAtLength(L * t), on = Math.max(0, 1 - t / 0.2), off = Math.max(0, (t - 0.8) / 0.2);
      return [q.x + ox + (x0 - p0.x - ox) * on + (x1 - p1.x - ox) * off, q.y + oy + (y0 - p0.y - oy) * on + (y1 - p1.y - oy) * off];
    }
    : t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  const hops = turn ? 6 : 4, frames = [];
  let face = x1 >= x0 ? 1 : -1, last = at(0);
  for (let k = 0; k <= hops * 2; k++) {
    const t = k / (hops * 2), [x, y] = at(t), up = k % 2 ? -18 : 0;
    if (Math.abs(x - last[0]) > 2) face = x > last[0] ? 1 : -1;
    last = [x, y];
    frames.push({ transform: `translate(${x - x0}px, ${y - y0 + up}px) scaleX(${face})`, offset: t });
  }
  const ms = turn ? 1900 : 1300;
  seg.style.strokeDasharray = seg.style.strokeDashoffset = L;
  seg.classList.remove('hold');
  seg.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: ms, delay: 350, easing: 'ease-in-out', fill: 'both' })
    .finished.then(() => { seg.style.strokeDasharray = seg.style.strokeDashoffset = ''; });
  cat.animate(frames, { duration: ms, delay: 350, easing: 'ease-in-out', fill: 'both' }).finished.then(() => {
    cat.remove();
    done();
    sit.animate([{ transform: 'scale(1.2, .8)' }, { transform: 'none' }], { duration: 250, easing: 'ease-out' });
    sound.meow({ pitch: 1.3 });
  });
}

// Tap the little cat on the path: it stretches, yawns, and points its paw
// at the next lesson, which pulses.
function nudgeCat(c) {
  if (!c.animate || c._busy) return;
  if (calmMotion()) return sound.meow({ pitch: 0.7 }); // (just the meow)
  c._busy = true;
  // It points at the next lesson (all done: the last), leaning its way (or,
  // round the end of a row, the way it faces).
  const node = c.closest('.node'), bubble = $('.bubble', node.classList.contains('grad') ? node.previousElementSibling : node.nextElementSibling);
  const r = c.getBoundingClientRect(), t = bubble?.getBoundingClientRect(), dx = t ? t.left + t.width / 2 - (r.left + r.width / 2) : 0;
  const k = Math.abs(dx) > 4 ? Math.sign(dx) : node.classList.contains('flip') ? -1 : 1;
  const lean = `translate(${6 * k}px, 6px) rotate(${28 * k}deg)`;
  c.animate([
    { transform: 'none' },
    { transform: 'translateY(4px) scale(1.3, .72)', offset: .22 },
    { transform: 'translateY(-3px) scale(.92, 1.15)', offset: .42 },
    { transform: 'none', offset: .52 },
    { transform: lean, offset: .64 },
    { transform: lean, offset: .9 },
    { transform: 'none' },
  ], { duration: 1800, easing: 'ease-in-out' }).finished.then(() => { c._busy = false; });
  sound.meow({ pitch: 0.7 });
  setTimeout(() => bubble?.animate([{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 800, easing: 'ease-in-out' }), 1150);
}

// The Word game's winning row hops, right to left, then dings.
export function winWave(row, len) {
  if (!row || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const flipped = 500 + (len - 1) * 120;
  setTimeout(() => row.classList.add('wave'), flipped + 60);
  setTimeout(() => sound.ding(), flipped + 60 + (len - 1) * 90 + 180);
}

// A perfect lesson (no mistakes): the three stars pop in one by one, each
// a bit bigger, with a chime a step higher each time, and the third bursts
// into gold sparkles; "Perfect!" under them (css .lesson-stars.perfect).
function perfectHTML(plain = false) {
  if (plain) return `<div class="lesson-stars">⭐⭐⭐</div><p class="perfect-line plain">${tr('Perfect!')}</p>`;
  const sparks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + Math.random() * 0.3, d = 34 + Math.random() * 30, s = 5 + Math.random() * 6;
    return `<i style="--x:${(Math.cos(a) * d).toFixed(1)}px;--y:${(Math.sin(a) * d).toFixed(1)}px;--s:${s.toFixed(1)}px"></i>`;
  }).join('');
  return `<div class="lesson-stars perfect"><span>⭐</span><span>⭐</span><span>⭐${sparks}</span></div>
    <p class="perfect-line">${tr('Perfect!')}</p>`;
}
// Now and then (one done screen in 8: lesson, review or numbers; about
// five over the course), an owl drops in on the done screen: it
// flies in, perches on the cat's tail, looks round at it, and flies off.  A nod
// to a certain other language app's bird; just an owl, though.
function owlCameo(pair) {
  if (!pair || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $('.owl-cameo', pair)?.remove();
  const o = document.createElement('span');
  o.className = 'owl-cameo'; o.textContent = '🦉';
  pair.append(o);
  // (Its perch: the top of the cat's curled tail, wherever the cat is:
  // 17.5% across the drawing, 49% down.)
  const m = $('.mascot', pair);
  if (m) {
    o.style.left = `${m.offsetLeft + m.offsetWidth * .175 - o.offsetWidth / 2}px`;
    o.style.bottom = `${m.offsetHeight * .51 - o.offsetHeight * .08}px`;
  }
  o.addEventListener('animationend', () => o.remove());
}

function perfectChimes() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [[300, 2], [650, 4], [1000, 7]].forEach(([t, n]) => setTimeout(() => sound.chime(n), t));
}

// Set when a lesson earns new stars: the next time its bubble is on
// screen, they fly down into it (once).
let pendingStars = null;

function starsHTML(p, i) {
  const ps = pendingStars?.unit === i ? pendingStars : null;
  const n = Math.max(p.stars?.[i] ?? 0, ps?.to ?? 0);
  if (!n) return '';
  return `<span class="node-stars">${[1, 2, 3].map(k => `<span class="${k > n ? 'dim' : ps && k > ps.from && k <= ps.to ? 'incoming' : ''}">★</span>`).join('')}</span>`;
}

function animateStars() {
  if (!pendingStars) return;
  const stars = [...$$('.path .node .node-stars .incoming', app)];
  if (!stars.length) return;
  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    pendingStars = null;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return stars.forEach(s => s.classList.remove('incoming'));
    stars.forEach((s, j) => {
      const d = s.getBoundingClientRect(), px = 40;
      const fly = document.createElement('span');
      fly.className = 'star-fly';
      fly.textContent = '★';
      const x0 = innerWidth / 2 + (j - (stars.length - 1) / 2) * 48, y0 = innerHeight * 0.18;
      fly.style.cssText = `left:${x0}px;top:${y0}px;font-size:${px}px`;
      document.body.append(fly);
      const k = parseFloat(getComputedStyle(s).fontSize) / px;
      fly.animate([
        { transform: 'translate(-50%, -50%) scale(0) rotate(-90deg)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.2) rotate(0deg)', opacity: 1, offset: 0.25 },
        { transform: `translate(calc(-50% + ${d.left + d.width / 2 - x0}px), calc(-50% + ${d.top + d.height / 2 - y0}px)) scale(${k}) rotate(360deg)`, opacity: 1 },
      ], { duration: 1000, delay: 250 + j * 180, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'forwards' }).finished.then(() => {
        fly.remove();
        s.classList.remove('incoming');
        s.animate([{ transform: 'scale(2)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      });
    });
  }, { threshold: 0.6 });
  io.observe(stars[0].closest('.node'));
}

// The home page's greeting: one of a bunch, picked when the page opens
// (and kept while it's open), from the time of day, how the player is
// doing, and a few just for fun.  {n} is the player's name.
const helloPick = {};
function helloText(p, d = new Date()) {
  const h = d.getHours(), streak = store.liveStreak(p), today = store.xpToday(p);
  // ({n} stays as it is through tr(), to be filled in below.)
  const fun = [tr("What's new, {n}?"), tr("Let's practice, {n}!"), tr("You're back, {n}!"), tr('Hi {n}! 👋'), tr('Hey there, {n}!'),
    tr('Welcome back, {n}!'), tr('Ready, {n}?'), tr('Nice to see you, {n}!'), tr("Let's read, {n}!"),
    tr('Salaam, {n}! 👋'), tr('Khosh aamadi, {n}! (Welcome!)'), tr('Look who it is: {n}!'), tr('Hello again, {n}!'), tr('Yay, {n} is here!'),
    tr("{n}! Let's go!"), tr('Back to it, {n}!'), tr('Howdy, {n}! 🤠'), tr('Ahoy, {n}! ⛵'), tr('{n}, the letters are waiting!')];
  if (!store.isBoring(p)) fun.push(tr('The cat missed you, {n}! 🐈‍⬛'), tr('The cat saved you a seat, {n}.'));
  const time = h < 5 ? [tr('Up late, {n}? 🌙')] : h < 12 ? [tr('Good morning, {n}! ☀️'), tr('Sobh bekheyr, {n}! (Good morning!)')] : h < 18 ? [tr('Good afternoon, {n}!')] : [tr('Good evening, {n}! 🌙'), tr('Shab bekheyr, {n}! (Good evening!)')];
  const day = d.getDay(), md = (d.getMonth() + 1) * 100 + d.getDate();
  if (day === 5) time.push(tr('Happy Friday, {n}!'));
  if (day === 0 || day === 6) time.push(tr('Happy weekend, {n}!'));
  if (day === 1) time.push(tr('New week, {n}!'));
  const how = [];
  // The days of the year: these win outright.
  const special = md === 1220 || md === 1221 ? tr('Happy Yalda, {n}! 🍉') : md === 320 || md === 321 ? tr('Nowruz mobarak, {n}! 🌱') : md === 101 ? tr('Happy New Year, {n}! 🎉') : null;
  if (!p.unitsDone) how.push(tr("Welcome, {n}! Let's start."), tr('Hi {n}! Ready for your first letters?'));
  else if (p.unitsDone >= UNITS.length) how.push(tr('You can read every letter, {n}! 🎉'));
  else {
    how.push(store.reviewsOwed(p) ? tr('Review time, {n}!') : tr('Ready for {l}, {n}?'));
    if (p.unitsDone >= UNITS.length - 4) how.push(tr('Almost there, {n}! {count} letters to go.', { count: UNITS.length - p.unitsDone }));
  }
  const away = p.streak?.last ? (Date.parse(store.today()) - Date.parse(p.streak.last)) / 86400000 : 0;
  if (away >= 4) how.push(tr('Long time no see, {n}!'), ...(store.isBoring(p) ? [] : [tr('The cat missed you, {n}! 🐈‍⬛')]));
  if (streak >= 2) how.push(tr('{count} days in a row, {n}! 🔥', { count: streak }));
  if (today >= store.DAILY_GOAL) how.push(tr('Goal done! Anything else, {n}?'), tr('Back for more, {n}?'));
  else if (today > 0) how.push(tr('Back for more, {n}?'));
  // A few nods to Hamilton, in English only (the references don't survive
  // translation; like the cat's riddles, English puns).
  if (lang === 'en') {
    fun.push("Not throwing away your shot, {n}?");
    if (h >= 5 && h < 12) time.push('Rise up, {n}! ☀️');
    if (away >= 4) how.push("You'll be back… and you are, {n}!");
    if (streak >= 7) how.push('Non-stop, {n}! 🔥');
  }
  // What fits now comes up more often than the rest.
  const all = [...how, ...how, ...time, ...time, ...fun];
  helloPick[p.id] ??= special ?? all[Math.floor(Math.random() * all.length)];
  const next = UNITS[Math.min(p.unitsDone, UNITS.length - 1)].letters[0];
  return esc(helloPick[p.id]).replace('{n}', `<span class="hello-name">${esc(p.name)}</span>`)
    .replace('{l}', `<span class="fa hello-letter" lang="fa" dir="rtl">${esc(next)}</span>`);
}

// About · Privacy · Terms · Feedback · GitHub: below the card on "Who's
// playing?", a player's home page and Settings.
// GitHub's mark (the footer's link, and Report on GitHub).
const GITHUB = '<svg viewBox="0 0 16 16" width="16" height="16"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

function footLinks() {
  return `<a href="about.html">${tr('About')}</a> · <a href="privacy.html">${tr('Privacy')}</a> · <a href="terms.html">${tr('Terms')}</a> · <a href="about.html#feedback">${tr('Feedback')}</a> · <a class="gh-link" href="https://github.com/behdad/eneri" target="_blank" rel="noopener" title="${tr('Eneri on GitHub')}">${GITHUB}</a>`;
}

function renderHome(p) {
  app._keyHandler = null;
  const next = p.unitsDone, owed = next < UNITS.length && store.reviewsOwed(p);
  const dots = dotsStatus(p), vazhe = wordleStatus(p), groups = groupsStatus(p), hive = hiveStatus(p);
  app.innerHTML = `
    ${header(p)}
    <main class="card">
      <h1 class="hello">${helloText(p)}</h1>
      ${installHTML()}
      ${listenCardHTML(p)}
      ${goalHTML(p)}
      <div class="start-row">
      ${practiceCardHTML(p)}
      ${store.isBoring(p) ? '' : `<button class="mascot-btn start-cat">${CAT_SVG}</button>`}
      ${next < UNITS.length ? `<a class="continue-card${owed ? ' waiting' : ''}"${owed ? '' : ` href="#/lesson/${next + 1}"`}>
        <span class="cc-letter${UNITS[next].letters.length > 2 ? ' many' : ''}">${fa(UNITS[next].letters.join(UNITS[next].letters.length > 3 ? '\u2009' : ' '))}</span>
        <span class="cc-text"><small>${owed ? tr('Review first') : next === 0 ? tr('Start here') : tr('Continue')}</small><b>${trn('Lesson {num}: new letter {letters}', 'Lesson {num}: new letters {letters}', UNITS[next].letters.length, { num: next + 1, letters: UNITS[next].letters.map(l => fa(l)).join(' ') })}</b></span>
        <span class="cc-go"></span>
      </a>` : `<p class="lead center">🎉 ${tr('You’ve learned every letter! Keep practicing with Review, the daily puzzles and flashcards.')}<br>${finishedHTML('')}${store.isBoring(p) ? '' : ` · ${funLinkHTML('')}`}</p>`}
      </div>
      <section class="today">
        <h2>${tr('Today’s puzzles')}</h2>
        <div class="games">
          ${gameCard('#/dots', tr('Dots'), 'نقطه', tr('Put the dots back on the words.'), dots)}
          ${gameCard('#/word', tr('Word'), 'واژه', tr('Guess the word in six tries.'), vazhe)}
          ${gameCard('#/groups', tr('Groups'), 'دسته', tr('Sort words into four groups.'), groups)}
          ${gameCard('#/hive', tr('Hive'), 'کندو', tr('Make words from seven letters.'), hive)}
        </div>
      </section>

      <section class="learn">
        ${toolboxHTML(p)}
        <div class="section-head">
          <h2>${tr('Lessons')}</h2>
          <span class="section-meta">${tr('{done} of {total} done', { done: Math.min(p.unitsDone, UNITS.length), total: UNITS.length })}</span>
        </div>
        ${pathHTML(p)}
      </section>
    </main>
    <footer class="page-foot"><p class="hint foot">${footLinks()}</p></footer>`;
  wireLocked(p);
  const wc = $('.continue-card.waiting', app);
  if (wc) wc.onclick = () => popAt(wc, reviewsLeftText(p));
  layPath();
  animateUnlock();
  // The player's cat by Continue, dressed, to play with (sill.js playCat).
  const sc = $('.start-cat', app);
  if (sc) { dressLive($('svg', sc), worn(p)); playCat(sc); }
  const pc = $('.path .path-cat', app);
  if (pc) pc.onclick = () => nudgeCat(pc);
  animateStars();
  animateGoal(p);
  wireInstall();
  wireListen();
  wireDrive();
  $$('.tool.locked', app).forEach(b => b.onclick = () => popAt(b, tr('Finish lesson 1 to open this')));
}

// A locked lesson: not yet (skipping ahead is for a grown-up, in Settings →
// Progress, or "Where to start?" for a new player).
function wireLocked(p) {
  $$('.node.locked .bubble', app).forEach(b => b.onclick = () => popAt(b, tr('Finish lesson {num} first!', { num: p.unitsDone + 1 })));
  $$('.node.waiting .bubble', app).forEach(b => b.onclick = () => popAt(b, reviewsLeftText(p)));
}

// Reviews owed before the next lesson (store.reviewsOwed): "3 more
// reviews, then lesson 4", and as dots, one filled for each done.
function reviewsLeftText(p) {
  const n = store.reviewsOwed(p);
  return trn('{n} more review, then lesson {num}', '{n} more reviews, then lesson {num}', n, { num: p.unitsDone + 1 });
}
function reviewsLeftHTML(p) {
  const done = store.REVIEWS_PER_LESSON - store.reviewsOwed(p);
  return `<span class="review-dots" aria-hidden="true">${Array.from({ length: store.REVIEWS_PER_LESSON }, (_, i) => `<i${i < done ? ' class="on"' : ''}></i>`).join('')}</span> ${reviewsLeftText(p)}`;
}

// Review (#/practice), before Continue: the everyday thing (a new lesson is for when
// you're ready; nobody's expected to do one a day).
function practiceCardHTML(p) {
  if (!p.unitsDone) return '';
  const owed = p.unitsDone < UNITS.length && store.reviewsOwed(p);
  return `<a class="practice-card${owed ? ' due' : ''}" href="#/practice">
    <span class="pc-icon"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18.5 2.8v4h-4M5.5 21.2v-4h4"/></svg></span>
    <span class="cc-text"><small>${tr('Review')}</small><b>${tr('Your words')}</b>${owed ? `<span class="reviews-left">${reviewsLeftHTML(p)}</span>` : ''}</span>
    <span class="cc-go"></span>
  </a>`;
}

function toolboxHTML(p) {
  const started = p.unitsDone > 0;
  const tools = [
    ['#/cards', '🃏', tr('Flashcards'), tr('Flip words and letters'), !started],
    ['#/drill', '🎯', tr('Drill'), tr('One kind of exercise'), !started],
    ['#/read', '📚', tr('Stories'), tr('Short stories to read'), !started],
    ['#/letters', '🔤', tr('Letters'), tr('The alphabet and the digits'), false],
    ['#/progress', '📊', tr('Progress'), tr('Streaks, stats and your words'), false],
    ['#/wardrobe', '🎩', tr('Wardrobe'), tr('Dress up your cat'), !started],
  ].filter(t => !(store.isBoring(p) && t[0] === '#/wardrobe'));
  return `<h2>${tr('Practice &amp; explore')}</h2>
  <nav class="toolbox">
    ${tools.map(([href, icon, label, desc, locked]) => locked
      ? `<button class="tool locked" data-locked="1"><span class="tool-icon">${icon}</span><span class="tool-text"><b>${label}</b><small>${tr('after lesson 1')}</small></span></button>`
      : `<a class="tool" href="${href}"><span class="tool-icon">${icon}</span><span class="tool-text"><b>${label}</b><small>${desc}</small></span></a>`).join('')}
  </nav>`;
}

// The goal bar, the moment today's goal is passed: it fills up from where
// it was, the label turns to "Daily goal reached!" and sparkles burst from
// its end.  goalSeen: today's XP as the home page last showed it, per
// player and day (so a fresh page load doesn't replay it).
let goalSeen = {};
function animateGoal(p) {
  const key = `${p.id}|${store.today()}`, x = store.xpToday(p), g = store.DAILY_GOAL;
  const was = goalSeen[key];
  goalSeen[key] = x;
  if (was == null || was >= g || x < g) return;
  playGoal(Math.round(100 * was / g));
}
function playGoal(fromPct) {
  const goal = $('.goal', app);
  if (!goal || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bar = $('.goal-bar > span', goal), label = $('.goal-label', goal);
  goal.classList.remove('met');
  label.textContent = tr('Today’s goal');
  bar.animate([{ width: `${fromPct}%` }, { width: '100%' }], { duration: 1100, delay: 350, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'backwards' }).finished.then(() => {
    if (!goal.isConnected) return;
    goal.classList.add('met');
    bar.style.width = '100%';
    label.textContent = `🎉 ${tr('Daily goal reached!')}`;
    label.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
    sound.ding();
    const r = bar.parentElement.getBoundingClientRect();
    for (let k = 0; k < 10; k++) {
      const f = document.createElement('span');
      f.className = 'spark';
      f.textContent = k % 2 ? '✨' : '⭐';
      f.style.cssText = `left:${r.right - 6}px;top:${r.top + r.height / 2}px`;
      document.body.append(f);
      const a = (k / 10) * 2 * Math.PI, d = 30 + Math.random() * 30;
      f.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1)`, opacity: 0 }],
        { duration: 750, easing: 'cubic-bezier(.2, .7, .3, 1)' }).finished.then(() => f.remove());
    }
  });
}

// On "Who's playing?": today's goal at a glance (for a parent), a thin bar
// in the player's color, green with a ✓ once reached.
function pgoalHTML(p) {
  const x = store.xpToday(p), g = store.DAILY_GOAL, met = x >= g;
  return `<span class="pgoal${met ? ' met' : ''}" title="${tr('Today’s goal')}: ${x} / ${g} ${tr('XP')}"><span class="goal-bar"><span style="width:${Math.min(100, Math.round(100 * x / g))}%"></span></span><b>✓</b></span>`;
}

function goalHTML(p) {
  const x = store.xpToday(p), g = store.DAILY_GOAL;
  const pct = Math.min(100, Math.round(100 * x / g));
  return `<div class="goal ${x >= g ? 'met' : ''}" title="${tr('Daily goal')}">
    <span class="goal-label">${x >= g ? `🎉 ${tr('Daily goal reached!')}` : tr('Today’s goal')}</span>
    <span class="goal-bar"><span style="width:${pct}%"></span></span>
    <span class="goal-num">${x} / ${g} ${tr('XP')}</span>
  </div>`;
}

function gameCard(href, en, faName, desc, status) {
  return `<a class="game ${status.state}" href="${href}">
    <span class="game-name"><b>${en}</b> ${fa(faName)}</span>
    <span class="game-desc">${desc}</span>
    <span class="game-status">${esc(status.label)}</span>
  </a>`;
}

// ---- Lessons ------------------------------------------------------------------------

// #/practice/<type> (find, build, trace…): a few exercises of just that
// kind, from the lessons this player has reached, to try one out.
function onlyExercises(p, type, n = 6) {
  const out = [], seen = new Set();
  const units = [...Array(Math.max(1, p.unitsDone)).keys()];
  for (let tries = 0; tries < 30 && out.length < n; tries++) {
    const pool = [...buildLesson(p, units[Math.floor(Math.random() * units.length)]), ...(p.unitsDone ? buildPractice(p) : []), ...digitsExercises(p)];
    for (const e of pool) {
      const key = JSON.stringify(e);
      if ((e.type === type || drillKind(e) === type) && !seen.has(key) && out.length < n) { seen.add(key); out.push(e); }
    }
  }
  return out;
}

// The kinds of exercise a drill can be (#/practice/<type>, six of one
// kind), by name, for the Drill page.
// (Writing is two: a letter alone, or a word; the digits' kinds are one,
// Numbers.)
const drillKind = e => (e.type === 'trace' ? (e.word ? 'trace-words' : 'trace-letters') : /^digit-/.test(e.type) ? 'numbers' : e.type);
const drillKinds = () => ({
  'trace-letters': ['✍️', tr('Writing letters')], 'trace-words': ['✍️', tr('Writing words')], find: ['🔎', tr('Finding letters')], build: ['🧩', tr('Spelling words')],
  spell: ['✔️', tr('Right spelling')], pic2word: ['🖼️', tr('Picture to word')], word2pic: ['📖', tr('Word to picture')],
  pg2word: ['🔤', tr('Pinglish to word')], pairs: ['🃏', tr('Pairs')], order: ['🔀', tr('Word order')],
  read: ['📜', tr('Sentence to picture')], blank: ['➖', tr('Fill in the blank')], odd: ['🙃', tr('Odd one out')],
  form: ['🔠', tr('Letter shapes')], shape: ['🧬', tr('Shapes in words')], sound: ['👂', tr('Letter sounds')],
  vowel: ['🗣️', tr('Short vowels')], font: ['🅰️', tr('Fonts')], say: ['🎙️', tr('Saying words')], numbers: ['🔢', tr('Numbers')],
});

// #/drill: every kind of exercise the lessons so far have, to drill one
// (six of it, #/practice/<type>).
// By skill, in fives (a row each, on a wide screen).  Saying words is
// there wherever reading aloud can be on: elsewhere, the last is just
// Writing.
const drillGroups = have => [
  [tr('Letters &amp; Numbers'), ['form', 'shape', 'find', 'sound', 'numbers']],
  [tr('Words &amp; Pictures'), ['word2pic', 'pic2word', 'pg2word', 'odd', 'pairs']],
  [tr('Reading &amp; Understanding'), ['vowel', 'read', 'blank', 'order', 'font']],
  [have.has('say') ? tr('Writing &amp; Speaking') : tr('Writing'), ['trace-letters', 'trace-words', 'build', 'spell', 'say']],
];
function renderDrill(p) {
  app._keyHandler = null;
  const have = new Set(), kinds = drillKinds();
  for (let u = 0; u < Math.min(p.unitsDone, UNITS.length); u++) for (let k = 0; k < 3; k++) buildLesson(p, u).forEach(e => have.add(drillKind(e)));
  buildPractice(p).forEach(e => have.add(drillKind(e)));
  digitsExercises(p).forEach(e => have.add(drillKind(e)));
  // Saying words, wherever reading aloud can be on (if it's off, a tap
  // says where to turn it on).
  if (listen.supported()) have.add('say');
  app.innerHTML = `
    ${header(p, { back: '#/' })}
    <main class="card drill">
      <h1 class="title">${tr('Drill')}</h1>
      <p class="lead">${tr('Practice more of an exercise.')}</p>
      ${drillGroups(have).map(([head, ts]) => [head, ts.filter(t => have.has(t) && kinds[t])]).map(([head, ts]) => ts.length ? `<h2>${head}</h2>
      <div class="drill-list">${ts.map(t => `<a class="tool" href="${t === 'say' && !listen.isOn() ? '#/settings' : `#/practice/${t}`}"><span class="tool-icon">${kinds[t][0]}</span><span class="tool-text"><b>${kinds[t][1]}</b></span></a>`).join('')}</div>` : '').join('')}
    </main>`;
  const say = $('.drill a[href="#/settings"]', app);
  if (say) say.onclick = e => {
    e.preventDefault();
    toast(tr('Turn on reading aloud in Settings first.'));
    go('#/settings');
    setTimeout(() => $('#listen', app)?.closest('label').scrollIntoView({ block: 'center', behavior: 'smooth' }), 150);
  };
}

function renderLesson(p, unit) {
  const focus = unit && typeof unit === 'object' ? unit.focus : null;
  const only = unit && typeof unit === 'object' ? unit.only : null;
  if (focus || only) unit = 'practice';
  if (unit !== 'practice' && unit !== 'numbers' && (!(unit >= 0) || unit > p.unitsDone || unit >= UNITS.length)) return go('#/');
  if (unit === 'practice' && p.unitsDone === 0 && !only) return go('#/');
  if (unit === p.unitsDone && store.reviewsOwed(p)) return go('#/'); // (reviews first: home says so)
  const picked = only ? onlyExercises(p, only) : null;
  if (only && !picked.length) return go('#/');
  const streakBefore = store.liveStreak(p);
  const xpBefore = store.xpToday(store.current());
  const freezesBefore = p.streak.freezes ?? 0;
  const exercises = picked ?? (focus ? buildFocused(p, focus) : unit === 'practice' ? buildPractice(p) : unit === 'numbers' ? digitsExercises(p) : buildLesson(p, unit));
  app.innerHTML = `<main class="card lesson-card"></main>`;
  const root = $('main', app);
  runLesson(root, p, exercises, {
    drill: !!only,
    onQuit: () => { root._inProgress = null; go(only ? '#/drill' : '#/'); }, // (a drill: back to the picker)
    onDone: ({ correct, mistakes, total, xp, words = [], missed = [], vowels }) => {
      let unlocked = null;
      let stars = 0;
      if (typeof unit === 'number') {
        stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
        const best = store.current().stars?.[unit] ?? 0;
        if (stars > best) pendingStars = { unit, from: best, to: stars };
        store.update(q => { (q.stars ??= {})[unit] = Math.max(q.stars[unit] ?? 0, stars); });
      }
      const streakNow = store.liveStreak(store.current());
      const freezeEarned = (store.current().streak.freezes ?? 0) > freezesBefore;
      const last = unlocked => unlocked && store.current().unitsDone >= UNITS.length;
      // A Review counts towards the next lesson (a drill or "Practice
      // these" doesn't: Review mixes in the old words).
      const review = unit === 'practice' && !only && !focus, owedBefore = store.reviewsOwed(store.current());
      if (review && owedBefore) store.update(q => { q.reviews = { ...q.reviews, n: q.reviews.n + 1 }; });
      const opened = review && owedBefore && !store.reviewsOwed(store.current()) && store.current().unitsDone < UNITS.length;
      if (typeof unit === 'number' && unit === p.unitsDone) {
        store.update(q => { q.unitsDone = Math.max(q.unitsDone, unit + 1); q.reviews = { t: Date.now(), n: 0 }; });
        unlocked = UNITS[unit].letters;
        pendingUnlock = unit + 1;
      }
      // Reviews owed before the lesson after this one (or after this
      // Review): the done screen offers another, and says how many.
      const cur = store.current();
      const waitFor = (typeof unit === 'number' ? unit + 1 === cur.unitsDone : review) && cur.unitsDone < UNITS.length && store.reviewsOwed(cur);
      // What the lesson brought the cat (the first time through): it goes
      // on, a moment into the done screen (giftCat).
      // (One per spot: the first; two for the same spot, the other waits in the wardrobe.)
      const wasWorn = worn(store.current()), gifts = unlocked ? newAt(unit) : [];
      const putOn = gifts.filter((i, k) => gifts.findIndex(j => j.slot === i.slot) === k);
      putOn.forEach(i => wear(i.id));
      root.innerHTML = `
        <div class="done-screen">
          <div class="done-pair">
            ${store.isBoring() ? '' : `${store.current().unitsDone ? `<a class="done-cat" href="#/wardrobe" aria-label="${tr('Wardrobe')}">` : ''}${catHTML(store.current(), 'mascot bounce', gifts.length ? wasWorn : worn(store.current()))}${store.current().unitsDone ? '</a>' : ''}`}
            ${p.avatar ? `<span class="done-avatar">${avatarHTML(p.avatar)}</span>` : ''}
          </div>
          <h1 class="title">${only ? tr('Drill done!') : unit === 'practice' ? tr('Review done!') : unit === 'numbers' ? tr('Numbers done!') : tr('Lesson complete!')}</h1>
          ${stars === 3 ? perfectHTML(store.isBoring()) : stars ? `<div class="lesson-stars">${'⭐'.repeat(stars)}<span class="dim">${'⭐'.repeat(3 - stars)}</span></div>
          <p class="hint">${tr('Get every answer right first time for 3 stars.')}</p>` : ''}
          ${unlocked ? `<p class="lead">${tr('You learned {letters}', { letters: unlocked.map(l => fa(l, 'big-inline')).join(' ') })}</p>` : ''}
          ${unlocked && !store.isBoring() ? giftHTML(p, unit, gifts, putOn.length) : ''}
          ${typeof unit === 'number' ? canReadHTML(unit, vowels) : ''}
          <p class="stats-line">${statHTML('💎', `+${xp}`, tr('XP'))}${statHTML('✅', correct, tr('correct'))}${statHTML('🔁', mistakes, tr('retried'))}${statHTML('🔥', streakNow, tr('day streak'), 'streak')}</p>
          ${freezeEarned ? `<p class="freeze-earned">🥶 ${tr('<b>{n} days in a row: you earned a streak freeze!</b> If you miss a day, it keeps your streak going.', { n: streakNow })}</p>` : ''}
          ${waitFor ? `<p class="lead reviews-left">${reviewsLeftHTML(store.current())}</p>` : ''}
          ${opened ? `<p class="lead reviews-left">${tr('Lesson {num} is open!', { num: store.current().unitsDone + 1 })}</p>` : ''}
          <div class="row center">
            ${only ? `<a class="btn" href="#/drill">🎯 ${tr('Drill')}</a>` : `<a class="btn" href="#/">${tr('Home')}</a>`}
            ${waitFor ? `<button class="btn primary review-again">🔁 ${tr('Review')}</button>`
              : opened ? `<a class="btn primary" href="#/lesson/${store.current().unitsDone + 1}">${tr('Next lesson')}</a>`
              : typeof unit === 'number' && unit + 1 < UNITS.length ? `<a class="btn primary" href="#/lesson/${unit + 2}">${tr('Next lesson')}</a>` : ''}
            ${only ? `<a class="btn primary drill-again" href="#/practice/${only}">${tr('Again')}</a>` : ''}
            ${unit === 'practice' && !only && !focus ? `<a class="btn" href="#/drill">🎯 ${tr('Drill more')}</a>` : ''}
          </div>

          ${last(unlocked) ? finishedNoteHTML() : ''}
          ${(typeof unit === 'number' || only) && canShare() ? `<div class="row center"><button class="btn share-btn">${shareLabel()}</button></div>` : ''}
          ${words.length ? `<h2>${tr('Words in this lesson')}</h2>
          ${missed.length && buildFocused(p, missed).length ? `<p class="hint">${tr('Words you missed are marked in red.')}</p>
          <div class="row center"><button class="btn primary practice-missed">🔁 ${tr('Practice these {n}', { n: missed.length })}</button></div>` : ''}
          <div class="examples recap">${words.map(w => `<div class="example ${missed.includes(w.fa) ? 'missed' : ''}" data-en="${esc(w.en)}" data-pg="${esc(w.pg)}">
            <span class="fa" lang="fa" dir="rtl">${wordHTML(shownLetters(w, vowels))}</span>
            ${w.pic ? `<span class="emoji">${w.pic}</span>` : ''}
            ${p.settings.english ? `<span class="en">${esc(w.en)}</span>` : ''}
            ${p.settings.pinglish ? `<span class="pg">${esc(w.pg)}</span>` : ''}
          </div>`).join('')}</div>` : ''}
        </div>`;
      app._keyHandler = null;
      if (stars === 3) perfectChimes();
      if (gifts.length) giftCat(root, gifts);
      if (!store.isBoring() && Math.random() < 1 / 8) setTimeout(() => owlCameo($('.done-pair', root)), 1200);
      const crs = $('.can-read-sent', root);
      if (crs) crs.onclick = () => { const en = $('.en', crs); en.hidden = !en.hidden; };
      // A lesson: the letters learned so far circle the player's emoji.
      if (typeof unit === 'number') {
        const known = UNITS.slice(0, Math.max(unit + 1, store.current().unitsDone)).flatMap(u => u.letters);
        // (All of them: in alphabet order, going round.)
        setTimeout(() => finale(p.avatar, last(unlocked) ? ALPHABET : known, { fresh: UNITS[unit].letters, long: last(unlocked) }), 300);
      } else flair({ text: 'آفرین!', sub: typeof unit === 'number' ? tr('Meow! Lesson done!') : tr('Meow! Well practiced!'), anchor: $('.done-screen .mascot', root) });
      // The first lesson of the day: the streak flips up.
      // Share a picture of it, to send to family (drawn now, so it's ready
      // when the button is tapped: the share sheet wants it right away).
      const sb = $('.share-btn', root);
      if (sb && typeof unit === 'number') {
        const q = store.current(), lastOne = unit === UNITS.length - 1;
        const ls = UNITS[unit].letters.map(alone).join('  ');
        const outfit = catOutfit(q); // (the cat in what it has on)
        const pic = shareCard(lastOne
          ? { title: tr('Every letter learned!'), stats: statTiles(q), line: tr('{name} learned the whole Persian alphabet!', { name: q.name }), avatar: q.avatar, outfit } // (the numbers, as on Progress's)
          : { title: tr('Lesson {num} complete!', { num: unit + 1 }), big: ls, bigFa: true, line: tr('{name} can now read {count} Persian words', { name: q.name, count: wordsUpTo(q.unitsDone - 1).length }), sub: `${'⭐'.repeat(stars)}   🔥 ${trn('{n} day streak', '{n} day streak', streakNow)}`, avatar: q.avatar, outfit });
        pic.catch(() => {});
        sb.onclick = () => share(pic, lastOne
          ? tr('{name} learned the whole Persian alphabet with Eneri! 🏆', { name: q.name })
          : tr('{name} finished lesson {num} of Eneri and learned \u2067{letters}\u2069!', { name: q.name, num: unit + 1, letters: UNITS[unit].letters.join(' ') }), sb);
      }
      // Practice that reached today's goal: share that.
      // A drill: a picture of it (what kind, how it went), in place of the
      // daily goal's.
      if (sb && only) {
        const q = store.current(), [icon, kind] = drillKinds()[only] ?? ['🎯', tr('Drill')];
        const firstTime = total - mistakes;
        const pic = shareCard({ title: tr('Drill done!'), big: icon, line: tr('{name} drilled {kind}', { name: q.name, kind }),
          sub: tr('{n} of {total} right first time', { n: Math.max(0, firstTime), total }), avatar: q.avatar, outfit: catOutfit(q) });
        pic.catch(() => {});
        sb.onclick = () => share(pic, tr('{name} did a drill in Eneri: {kind}! 🎯', { name: q.name, kind }), sb);
      } else if (typeof unit !== 'number') goalShare($('.done-screen > .row.center', root), xpBefore);
      // Tap your emoji: it spins, hops or wiggles (a different one each tap).
      const me = $('.done-avatar', root);
      if (me) {
        let k = 0;
        const moves = [
          [{ transform: 'none' }, { transform: 'rotate(360deg) scale(1.15)' }],
          [{ transform: 'none' }, { transform: 'translateY(-34px) scale(1.1)', offset: 0.4 }, { transform: 'translateY(0) scale(1.15, .85)', offset: 0.75 }, { transform: 'none' }],
          [{ transform: 'none' }, { transform: 'rotate(-18deg)', offset: 0.25 }, { transform: 'rotate(18deg)', offset: 0.6 }, { transform: 'none' }],
        ];
        me.style.cursor = 'pointer';
        me.onclick = () => {
          me.getAnimations().forEach(a => a.cancel());
          if (!calmMotion()) me.animate(moves[k++ % moves.length], { duration: 650, easing: 'cubic-bezier(.3, 1.3, .5, 1)' });
          sound.ding();
        };
      }
      if (streakNow > streakBefore) streakTick($('.stats-line .streak', root), streakBefore, streakNow, $('.done-pair', root));
      setTimeout(flushBadges, 2400);
      const ra = $('.review-again', root);
      if (ra) ra.onclick = () => go('#/practice');
      const pm = $('.practice-missed', root);
      if (pm) pm.onclick = () => renderLesson(store.current(), { focus: missed });
    },
  });
  app._keyHandler = root._keyHandler;
}

// ---- Letters --------------------------------------------------------------------------

// How to read Pinglish: a key (i18n.js pinglishKey), a collapsed table on
// the Letters page and under the Pinglish setting.  For English, just the
// letters an English speaker would get wrong.
function pinglishKeyHTML() {
  if (!pinglishKey) return '';
  return `<details class="pg-key"><summary>${tr('How to read Pinglish')}</summary>
    <p class="hint">${lang === 'en' ? 'Pinglish mostly reads as it’s spelled. These are the ones to know:' : tr('Pinglish is spelled the English way. Say it like this:')}</p>
    <table>${pinglishKey.map(([pg, say, ex]) => {
      const w = WORD_BY_FA[ex];
      return `<tr><th translate="no">${esc(pg)}</th><td>${esc(say)}</td><td>${w ? `<span translate="no">${esc(w.pg)}</span> ${fa(w.fa)} <small>${esc(w.en)}</small>` : ''}</td></tr>`;
    }).join('')}</table></details>`;
}

function renderLetters(p, sel) {
  app._keyHandler = null;
  const known = knownLetters(p.unitsDone);
  const all = ALPHABET; // in alphabet order, not lesson order
  sel = sel ? decodeURIComponent(sel) : null;
  app.innerHTML = `
    ${header(p, { back: '#/' })}
    <main class="card">
      <h1 class="title">${tr('Letters')} <span class="fa" lang="fa">الفبا</span></h1>
      <p class="lead">${tr('{known} of {total} learned. In alphabet order, right to left. Tap a letter to see its shapes; in the words, tap any letter to see which it is.', { known: known.size, total: all.length })}</p>
      ${pinglishKeyHTML()}
      <div class="letter-grid" dir="rtl">
        ${all.map(l => `<a class="letter ${known.has(l) ? 'known' : ''} ${l === sel ? 'sel' : ''}" href="#/letters/${encodeURIComponent(l)}">${fa(l)}<small>${esc(LETTERS[l].short ?? LETTERS[l].pg)}</small></a>`).join('')}
      </div>
      ${sel && LETTERS[sel] ? letterDetail(p, sel, known) : ''}
      <h2 class="digits-head">${tr('Numbers')} <span class="fa" lang="fa">عددها</span></h2>
      <p class="lead">${tr('Persian digits are written left to right, like English ones: {example} is 2026.', { example: fa('۲۰۲۶') })}</p>
      <div class="digit-row">${[...DIGITS].map((d, i) => `<span class="digit"><span class="fa" lang="fa">${d}</span><small>${i}</small></span>`).join('')}</div>
      <div class="row center"><a class="btn primary" href="#/numbers">🔢 ${tr('Practice the numbers')}</a></div>
    </main>`;
  const detail = $('.letter-detail', app);
  if (detail) {
    detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    // The letter writes itself, then its forms, as on the new-letter card.
    writeIn([$('.intro-big .fa', detail), ...[...$$('.intro-forms:not([hidden]) .form', detail)].reverse()]);
  }
  // Practice writing: the letter, then each of its other shapes in turn
  // (start, middle and end of a word), moving on after each good one.
  const wb = $('.write-btn', app);
  if (wb) wb.onclick = () => {
    wb.hidden = true;
    const f = forms(sel);
    const steps = [[tr('Write'), sel], ...['initial', 'medial', 'final'].filter(k => f[k]).map(k => [{ initial: tr('At the start of a word:'), medial: tr('In the middle of a word:'), final: tr('At the end of a word:') }[k], f[k]])];
    const host = $('.letter-detail .trace-host', app);
    const step = i => {
      if (!host.isConnected) return;
      if (i >= steps.length) {
        host.innerHTML = `<p class="write-done">✍️ <b>\u2067آفرین!\u2069</b> ${tr('You wrote every shape of {letter}.', { letter: fa(sel) })}</p><div class="row center"><button class="btn primary write-again">✍️ ${tr('Again')}</button></div>`;
        sound.ding();
        $('.write-again', host).onclick = () => step(0);
        return;
      }
      host.innerHTML = `<p class="write-step">${steps.length > 1 ? `<span class="n">${i + 1} / ${steps.length}</span> ` : ''}${esc(steps[i][0])} ${fa(alone(steps[i][1]))}</p><div class="trace-mount"></div>`;
      mountTrace($('.trace-mount', host), steps[i][1], {
        onResult: (ok, sc) => {
          if (!ok) return toast(sc?.message || tr('Try to follow the shape'));
          toast(`\u2067آفرین!\u2069 ${tr('Well written')}`);
          setTimeout(() => step(i + 1), 900);
        },
      });
    };
    step(0);
  };
}

function letterDetail(p, l, known) {
  const info = LETTERS[l];
  const f = forms(l);
  const st = p.settings;
  const ex = wordsUpTo(Math.max(0, p.unitsDone - 1))
    .filter(w => known.has(l) && w.letters.some(x => [...x][0] === l))
    .slice(0, 8);
  return `
    <section class="letter-detail">
      <div class="ld-head">
        <div class="intro-big">${fa(l)}</div>
        <div>
          <div class="intro-name">${fa(info.name)} <span class="pg">${esc(info.pg)}</span></div>
          <div class="intro-sound">${tr('says <b>{sound}</b>', { sound: esc(info.sound) })}</div>
          ${info.isolatedOnly ? `<div class="hint">${tr('Only at the start of a word (or after a letter that doesn’t join).')}</div>` : info.join === 'R' ? `<div class="hint">${tr('Never joins the letter after it.')}</div>` : ''}
        </div>
      </div>
      ${whereHTML(info, known)}
      <div class="intro-forms" ${Object.keys(f).length < 1 ? 'hidden' : ''}>
        ${['final', 'medial', 'initial', 'isolated'].filter(x => f[x]).map(x => `<div><span class="fa form">${esc(alone(f[x]))}</span><small>${FORM_NAME[x]}</small></div>`).join('')}
      </div>
      ${known.has(l) ? `<div class="examples">${ex.map(w => `<div class="example" data-en="${esc(w.en)}" data-pg="${esc(w.pg)}">
          <span class="fa" lang="fa" dir="rtl">${wordHTML(shownLetters(w, vowelsOn(p)), { cls: i => [...w.letters[i]][0] === l ? 'hl' : '', attrs: letterAttr(w) })}</span>
          ${w.pic ? `<span class="emoji">${w.pic}</span>` : ''}
          ${st.english ? `<span class="en">${esc(w.en)}</span>` : ''}
          ${st.pinglish ? `<span class="pg">${esc(w.pg)}</span>` : ''}
        </div>`).join('')}</div>
      <div class="row center">
        <button class="btn write-btn">✍️ ${tr('Practice writing')}</button>
        <a class="btn" href="#/lesson/${UNITS.findIndex(u => u.letters.includes(l)) + 1}">📘 ${tr('Its lesson')}</a>
      </div>
      <div class="trace-host"></div>` : `<p class="hint">${tr('You’ll learn this letter later.')}</p>`}
    </section>`;
}

// ---- Games -------------------------------------------------------------------------------

function mountGame(p, render) {
  app.innerHTML = `${header(p, { back: '#/' })}<main class="card game-card"></main>`;
  const root = $('main', app);
  cleanup = render(root, p) || null;
  app._keyHandler = null;
}

// ---- Settings ---------------------------------------------------------------------------

// The style, Playful or Boring (store.isBoring): on the new-player form and
// in Settings, the same two choices, each with what it means.
function styleFieldHTML(boring) {
  return `<fieldset class="style-pick"><legend>${tr('Style')}</legend>
          <label class="radio"><input type="radio" name="style" value="playful" ${boring ? '' : 'checked'}><span>${tr('Playful <small>(for children at heart)</small>').replace('<small>', '<img class="style-emoji style-cat" src="icons/cat.svg?v=799ddd03e9" alt="" width="28" height="28"> <small>')}<small class="opt-desc">${tr('The cat comes along: cheers, meows, and a wardrobe to fill as you read.')}</small></span></label>
          <label class="radio"><input type="radio" name="style" value="boring" ${boring ? 'checked' : ''}><span>${tr('Boring <small>(I am a busy person)</small>').replace('<small>', '<span class="style-emoji" aria-hidden="true">💼</span> <small>')}<small class="opt-desc">${tr('Just the learning: no cat, no meows, celebrations kept short.')}</small></span></label>
        </fieldset>`;
}

// The device's settings, for everyone who plays here: in a player's
// Settings, and on their own page (#/device, from the circle on "Who's playing?",
// with the device's language too).  p: the player, if any (the report).
function deviceSettingsHTML(p, { page = false } = {}) {
  return `
      <form class="form settings device-settings">
        ${page ? '' : `<h2 class="form-head">${tr('Device settings')}</h2>
        <p class="hint form-sub">${tr('For everyone who plays here.')}</p>`}
        ${page ? `<fieldset><legend>${tr('Language')}</legend>
          <small class="hint">${tr('For the pages without a player, and new players. Each player has their own, in their Settings.')}</small>
          <select name="devlang">${LANGS.map(l => `<option value="${l}" lang="${l}" ${l === deviceLang ? 'selected' : ''}>${langName(l)}</option>`).join('')}</select>
        </fieldset>` : ''}
        <fieldset><legend>${tr('Sound')}</legend>
          <label class="check"><input type="checkbox" name="sound" ${sound.isOn() ? 'checked' : ''}> <span>${store.isBoring(p) ? tr('Sounds <small>(words said aloud, and a ding for right answers)</small>') : tr('Sounds <small>(words said aloud, a ding for right answers, a meow when you finish)</small>')}</span></label>
        </fieldset>
        <fieldset><legend>${tr('Theme')}</legend>
          <label class="radio"><input type="radio" name="theme" value="light" ${themeMode(p) === 'light' ? 'checked' : ''}> <span>${tr('Light <small>(the default)</small>')}</span></label>
          <label class="radio"><input type="radio" name="theme" value="dark" ${themeMode(p) === 'dark' ? 'checked' : ''}> <span>${tr('Dark')}</span></label>
          <label class="radio"><input type="radio" name="theme" value="auto" ${themeMode(p) === 'auto' ? 'checked' : ''}> <span>${tr('Automatic <small>(follows this device\'s setting)</small>')}</span></label>
          <small class="hint">${tr('The {icon} button on the front page switches it too.', { icon: `<span class="theme-icon">${smallThemeIcon()}</span>` })}</small>
        </fieldset>
      </form>
      <div class="form device-more">
        ${installSettingsHTML() ? `<fieldset><legend>${tr('Install')}</legend>
          ${installSettingsHTML()}
        </fieldset>` : ''}
        ${listen.supported() ? `<fieldset><legend>${tr('Reading aloud')}</legend>
          <p class="hint">${store.isBoring(p) ? tr('Eneri listens on this device: nothing is recorded or sent. A one-time download of {mb} MB.', { mb: listen.MB }) : tr('The cat listens on this device: nothing is recorded or sent. A one-time download of {mb} MB.', { mb: listen.MB })}</p>
          <label class="check"><input type="checkbox" id="listen" ${listen.isOn() ? 'checked' : ''}> <span>${store.isBoring(p) ? tr('Read words aloud, in lessons') : tr('Read words aloud to the cat, in lessons')}</span></label>
          <p class="hint listen-status" aria-live="polite"></p>
        </fieldset>` : ''}
        ${remind.supported() ? `<fieldset><legend>${tr('Reminders')}</legend>
          <p class="hint">${tr('On Android, with Eneri installed. Chrome decides exactly when it checks, about once a day.')}</p>
          <label class="check"><input type="checkbox" id="remind" ${remind.isOn() ? 'checked' : ''}> <span>${tr('Remind me in the evening if nobody has played that day')}</span></label>
          <p class="hint remind-status"></p>
        </fieldset>` : ''}
        <fieldset><legend>${tr('Google Drive sync')}</legend>
          ${driveSettingsHTML()}
        </fieldset>
        <fieldset><legend>${tr('Backup')}</legend>
          <p class="hint">${tr('Progress is saved in this browser only. Save a backup to keep it safe or to move it to another device. On a phone, <b>Save backup</b> opens the share sheet, so you can pick <b>Google Drive</b>; <b>Restore backup</b> can open files from Drive too.')}</p>
          <div class="row">
            <button class="btn" id="export">💾 ${tr('Save backup')}</button>
            <label class="btn">📂 ${tr('Restore backup')}<input type="file" id="import" accept="application/json,.json,text/plain" hidden></label>
          </div>
        </fieldset>
      </div>
      <h2>${tr('Help &amp; feedback')}</h2>
      <p class="hint">${tr('Something not working, a word that’s wrong, or an idea? Tell us: the message starts with a few details about this device, to help find the problem.')}</p>
      <div class="row">
        <a class="btn" href="${esc(reportURL('github', p))}" target="_blank" rel="noopener"><span class="gh-mark" aria-hidden="true">${GITHUB}</span> ${tr('Report on GitHub')}</a>
        <a class="btn" href="${esc(reportURL('email', p))}">✉️ ${tr('Email {address}', { address: 'eneri@behdad.org' })}</a>
      </div>
      <p class="hint">${tr('No mail app?')} <a href="${esc(reportURL('gmail', p))}" target="_blank" rel="noopener">${tr('Open in Gmail')}</a> · <a href="#" id="copy-report">${tr('Copy the message')}</a></p>
      <details class="report-info"><summary>${tr('What the message includes')}</summary><pre translate="no">${esc(deviceInfo(p))}</pre><p class="hint">${tr('No names, photos or email addresses; you can edit it before sending.')}</p></details>
`;
}

function wireDeviceSettings(p) {
  const rm = $('#remind', app);
  if (rm) rm.onchange = async () => {
    const out = $('.remind-status', app);
    out.textContent = '';
    if (!rm.checked) { await remind.turnOff(); popAt(rm.closest('label'), tr('Reminders off')); return; }
    const why = await remind.turnOn();
    if (why) { rm.checked = false; out.textContent = why; return; }
    remind.watch();
    popAt(rm.closest('label'), `🔔 ${tr('Reminders on')}`);
  };
  // The player's own (in their Settings; not on #/device, which once
  // stopped here, and so wired nothing below).
  const pform = $('form.player-form', app);
  if (pform) {
    const refreshTitle = () => { const q = store.current(); $('main h1.title', app).innerHTML = `${avatarHTML(q.avatar)} ${esc(q.name)}`; $('.top .avatar', app) && ($('.top .avatar', app).innerHTML = avatarHTML(q.avatar)); };
    $('input[name=pname]', pform).onchange = e => {
      const name = e.target.value.trim();
      if (!name) { e.target.value = store.current().name; return; }
      const same = nameTaken(name, store.current().id);
      if (same) {
        e.target.setCustomValidity(tr('There’s already a player called {name}. Choose another name, like {name} B.', { name: same.name }));
        e.target.classList.add('taken');
        e.target.reportValidity();
        e.target.addEventListener('input', () => { e.target.setCustomValidity(''); e.target.classList.remove('taken'); }, { once: true });
        return;
      }
      store.update(q => { q.name = name; });
      refreshTitle();
      popAt(e.target, tr('Saved'));
    };
    wireAvatarPicker(pform, a => { store.update(q => { q.avatar = a; }); refreshTitle(); });
    pform.onsubmit = e => e.preventDefault();
    pform.querySelectorAll('.swatch').forEach(b => b.onclick = () => {
      store.update(q => { q.settings.color = b.dataset.color || undefined; });
      pform.querySelectorAll('.swatch').forEach(x => x.classList.toggle('on', x === b));
      applyTheme(store.current());
    });
  }
  const form = $('form.device-settings', app);
  form.onchange = e => {
    const f = new FormData(form);
    sound.setOn(f.has('sound'));
    setThemeMode(f.get('theme'));
    $$('.theme-icon', app).forEach(el => { el.innerHTML = smallThemeIcon(); });
    popAt(e.target, tr('Saved'));
    if (f.get('devlang') && f.get('devlang') !== deviceLang) setLang(f.get('devlang'));
  };
  wireInstall();
  wireListen();
  wireDrive();
  $('#export', app).onclick = async () => {
    const name = `eneri-backup-${store.today()}.json`;
    const blob = new Blob([store.exportJSON()], { type: 'application/json' });
    // Phones: share the file, so it can go to Google Drive, email, chat…
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: tr('Eneri backup') });
        popAt($('#export', app), tr('Backup shared'));
        return;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#import', app).onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      store.importJSON(await file.text());
      toast(tr('Backup restored'));
      go('#/profiles');
    } catch (err) {
      popAt(e.target.closest('label'), tr('That file is not an Eneri backup'));
    }
  };
  $('#copy-report', app).onclick = async e => {
    e.preventDefault();
    const b = e.currentTarget, was = b.innerHTML;
    try { await navigator.clipboard.writeText(`To: eneri@behdad.org\nSubject: Eneri feedback\n\n${reportBody(p)}`); } catch { return popAt(b, tr('Couldn’t copy')); }
    b.innerHTML = `✓ ${tr('Copied')}`;
    setTimeout(() => { b.innerHTML = was; }, 2000);
  };
}

function renderDevice(p) {
  setColor(null);
  app._keyHandler = null;
  app.innerHTML = `
    ${header(null, { back: '#/profiles' })}
    <main class="card narrow">
      <h1 class="title">⚙️ ${tr('Device settings')}</h1>
      <p class="hint center">${tr('For everyone who plays here.')}</p>
      ${deviceSettingsHTML(p, { page: true })}
    </main>
    <footer class="page-foot"><p class="hint foot">${footLinks()}</p></footer>`;
  wireDeviceSettings(p);
}


function renderSettings(p) {
  app._keyHandler = null;
  const st = p.settings;
  app.innerHTML = `
    ${header(p, { back: '#/' })}
    <main class="card narrow">
      <h1 class="title">${avatarHTML(p.avatar)} ${esc(p.name)}</h1>
      <form class="form player-form" autocomplete="off">
        <fieldset><legend>${tr('Player')}</legend>
          <label>${tr('Name')} <input name="pname" maxlength="24" value="${esc(p.name)}"></label>
          ${avatarPickerHTML(p.avatar)}
          <div class="color-pick"><span>${tr('Color:')}</span><span class="swatches">${COLORS.map(c => `<button type="button" class="swatch${(st.color ?? '') === c ? ' on' : ''}" data-color="${c}"></button>`).join('')}</span></div>
          <div class="pin-row">
            <p class="hint">${tr('With a PIN, it’s asked when someone picks {name}, and before deleting.', { name: esc(p.name) })}</p>
            <div class="row">${store.hasPin(p)
              ? `<button type="button" class="btn small" id="pin-change">🔒 ${tr('Change PIN')}</button><button type="button" class="btn small" id="pin-off">${tr('Remove PIN')}</button>`
              : `<button type="button" class="btn small" id="pin-set">🔒 ${tr('Set a PIN')}</button>`}</div>
          </div>
        </fieldset>
      </form>
      <form class="form settings">
        <h2 class="form-head">${tr('Learning')}</h2>
        <fieldset><legend>${tr('Language')}</legend>
          <small class="hint">${tr('The app and the meanings of words.')}</small>
          <select name="lang">${LANGS.map(l => `<option value="${l}" lang="${l}" ${l === langOf(p) ? 'selected' : ''}>${langName(l)}</option>`).join('')}</select>
        </fieldset>
        ${styleFieldHTML(store.isBoring(p))}
        <fieldset><legend>${tr('Show with each word')}</legend>
          <label class="check"><input type="checkbox" name="english" ${st.english ? 'checked' : ''}><span>${tr('English meaning')}</span></label>
          <label class="check"><input type="checkbox" name="pinglish" ${st.pinglish ? 'checked' : ''}><span>${tr('Pinglish spelling')} <small>(naan, khaane…)</small></span></label>
          ${pinglishKeyHTML()}
        </fieldset>
        <fieldset><legend>${tr('Vowel marks')} (اِعراب)</legend>
          <label class="radio"><input type="radio" name="vowels" value="auto" ${(st.vowels ?? 'auto') === 'auto' ? 'checked' : ''}><span>${tr('Automatic <small>(shown in early lessons, then faded out, as in school books)</small>')}</span></label>
          <label class="radio"><input type="radio" name="vowels" value="on" ${st.vowels === 'on' ? 'checked' : ''}><span>${tr('Always')} <small>(سَبَد)</small></span></label>
          <label class="radio"><input type="radio" name="vowels" value="off" ${st.vowels === 'off' ? 'checked' : ''}><span>${tr('Never')} <small>(سبد)</small></span></label>
        </fieldset>
        <fieldset><legend>${tr('Letter style')}</legend>
          <label class="radio"><input type="radio" name="letterStyle" value="naskh" ${(st.letterStyle ?? 'naskh') === 'naskh' ? 'checked' : ''}><span>${tr('Book style')} <span class="fa ff-naskh" lang="fa">نان و پنیر</span> <small>${tr('(Naskh, like handwriting)')}</small></span></label>
          <label class="radio"><input type="radio" name="letterStyle" value="vazir" ${st.letterStyle === 'vazir' ? 'checked' : ''}><span>${tr('Modern')} <span class="fa ff-vazir" lang="fa">نان و پنیر</span> <small>${tr('(Vazirmatn, like phones and signs)')}</small></span></label>
        </fieldset>
        <fieldset><legend>${tr('On-screen keyboard')}</legend>
          <label class="radio"><input type="radio" name="keyboard" value="alpha" ${st.keyboard === 'alpha' ? 'checked' : ''}><span>${tr('Alphabet order <small>(only letters you know)</small>')}</span></label>
          <label class="radio"><input type="radio" name="keyboard" value="isiri" ${st.keyboard === 'isiri' ? 'checked' : ''}><span>${tr('Standard Persian layout <small>(ISIRI 2901, like a real keyboard)</small>')}</span></label>
        </fieldset>
        <fieldset><legend>${tr('Progress')}</legend>
          <small class="hint">${tr('Skip ahead if you already know some letters, or go back.')}</small>
          <label>${tr('Next lesson')}
            <select name="unitsDone">${UNITS.map((u, i) => `<option value="${i}" ${p.unitsDone === i ? 'selected' : ''}>\u200e${i + 1}: \u2067${u.letters.join(' ')}\u2069</option>`).join('')}<option value="${UNITS.length}" ${p.unitsDone >= UNITS.length ? 'selected' : ''}>${tr('All done')}</option></select>
          </label>
        </fieldset>
      </form>
      ${deviceSettingsHTML(p)}
      <h2 class="danger-zone">${tr('Danger zone')}</h2>
      <div class="row"><button class="btn danger" id="delete">${tr('Delete {name}', { name: esc(p.name) })}</button></div>
    </main>
    <footer class="page-foot"><p class="hint foot">${footLinks()}</p></footer>`;
  const form = $('form.settings', app);
  form.onchange = e => {
    const f = new FormData(form);
    store.update(q => {
      q.settings.english = f.has('english');
      q.settings.pinglish = f.has('pinglish');
      q.settings.keyboard = f.get('keyboard');
      q.settings.vowels = f.get('vowels');
      q.settings.letterStyle = f.get('letterStyle');
      if (f.get('style') === 'boring') q.settings.style = 'boring'; else delete q.settings.style;
      if (f.get('lang')) q.settings.lang = f.get('lang');
      const units = Number(f.get('unitsDone'));
      if (units !== q.unitsDone) { q.unitsDone = units; q.unitsSet = Date.now(); q.reviews = { t: Date.now(), n: store.REVIEWS_PER_LESSON }; } // (wins in a sync: store.js mergeUnits; and a grown-up's jump owes no reviews)
    });
    document.body.classList.toggle('style-vazir', store.current()?.settings.letterStyle === 'vazir');
    document.body.classList.toggle('boring', store.isBoring());
    popAt(e.target, tr('Saved')); // (by the box or menu just changed)
    // The player's language (and the device's: the pages without a player
    // follow the latest choice), the page again in it.
    if (f.get('lang') && f.get('lang') !== lang) setLang(f.get('lang'));
  };
  wireDeviceSettings(p);
  const pinNew = async () => {
    const pin = await newPin(p, avatarHTML(p.avatar));
    if (pin) { store.setPin(p.id, pin); setOpen(p.id); route(); popAt($('#pin-change', app), `🔒 ${tr('PIN set')}`); }
  };
  $('#pin-set', app)?.addEventListener('click', pinNew);
  $('#pin-change', app)?.addEventListener('click', async () => { if (await askPin(p, avatarHTML(p.avatar))) pinNew(); });
  $('#pin-off', app)?.addEventListener('click', async () => {
    if (!await askPin(p, avatarHTML(p.avatar))) return;
    store.setPin(p.id, null);
    route();
    popAt($('#pin-set', app), tr('PIN removed'));
  });
  $('#delete', app).onclick = async () => {
    if (!await askPin(p, avatarHTML(p.avatar))) return;
    if (await deleteBox(p, tr('Delete {name} and all their progress?\n\nThis can’t be undone.', { name: esc(p.name) }) + (drive.connected() ? ` ${tr('It’s also removed from Google Drive and your other synced devices.')}` : ''))) {
      store.deleteProfile(p.id);
      go('#/profiles');
    }
  };
}

// ---- Boot ----------------------------------------------------------------------------------

if ('serviceWorker' in navigator && location.protocol !== 'file:' && !/^(localhost|127\.)/.test(location.hostname)) {
  remind.watch();
  // Offline, everything works that this device has loaded online (sw.js
  // keeps it).  What only some lessons or links need, the drawn pictures and
  // About, Privacy, Terms, is fetched ahead, once, for when there's no network.
  const ahead = async () => {
    for (const u of [...PIC_URLS, 'about.html', 'privacy.html', 'terms.html']) {
      if (!(await caches.match(u))) await fetch(u).catch(() => {});
    }
    // The fonts' Latin and Arabic files: a page first seen offline may need
    // one this device hasn't (a weight, the Persian of a title).  (sw.js
    // keeps them; Google's other alphabets are left out.)
    try {
      const css = await (await fetch($('link[rel=stylesheet][href*="fonts.googleapis"]').href)).text();
      for (const part of css.split('/* ').slice(1)) {
        if (!/^(latin|arabic) \*\//.test(part)) continue;
        const u = part.match(/url\((https:[^)]+\.woff2)\)/)?.[1];
        if (u && !(await caches.match(u))) await fetch(u).catch(() => {}); // (CORS, as the page's own: an opaque copy can't serve a font)
      }
    } catch { /* offline, or no fonts: the page's own will do */ }
  };
  navigator.serviceWorker.register('sw.js?v=2b3dc7596a').then(() => {
    if (navigator.serviceWorker.controller) setTimeout(ahead, 4000);
    else navigator.serviceWorker.addEventListener('controllerchange', () => setTimeout(ahead, 4000), { once: true });
  }).catch(() => {});
}
route();
if (drive.connected()) {
  drive.preload();
  drive.sync();
}
// Back online after being offline: get Google's script if it couldn't load,
// and sync.
addEventListener('online', () => {
  if (!drive.connected()) return;
  drive.preload();
  drive.sync();
});
// Updating itself.  Installed, or in a tab left open, Eneri is rarely
// opened afresh: so, opened, come back to, and going to another page, it
// asks whether there's a newer build (index.html's eneri-built), and, if
// there is, loads it at a quiet moment: on "Who's playing?", home or
// progress only, nothing open, typed or celebrated, and no tap in the last
// few seconds.  The page comes back at the same place.
{
  const BUILT = $('meta[name=eneri-built]')?.content, KEY = 'eneri-built', Y = 'eneri-update-y';
  const y = sessionStorage.getItem(Y);
  if (y != null) { sessionStorage.removeItem(Y); scrollTo(0, +y); }
  let newer = false, asked = 0, touched = 0;
  for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'keydown', 'wheel', 'touchmove']) addEventListener(t, () => { touched = Date.now(); }, { capture: true, passive: true });
  const quiet = () => ['', 'profiles', 'progress'].includes((location.hash || '#/').split('/')[1] ?? '')
    && Date.now() - touched > 3000 && !app._picking && !dialogOpen() && !pendingBadges.length
    && !$('.player-menu, .finale, .flair, .flair-anchored, .badge-pop')
    && !document.activeElement?.closest?.('input, textarea, select')
    && !listen.getting() && !drive.busy();
  const update = () => {
    if (!newer || document.hidden || !navigator.onLine || !quiet()) return;
    sessionStorage.setItem(Y, scrollY);
    location.reload();
  };
  const look = async () => {
    if (newer) return update();
    if (document.hidden || !navigator.onLine || Date.now() - asked < 5000) return;
    asked = Date.now(); // (coming back fires more than one of the events below)
    try {
      const page = await (await fetch('index.html', { cache: 'no-store' })).text();
      const built = /<meta name="eneri-built" content="([^"]*)">/.exec(page)?.[1];
      if (newer || !built || !BUILT || built === BUILT) return;
      newer = true;
      setInterval(update, 1000); // (till it's quiet)
      update();
    } catch { /* offline: next time */ }
  };
  document.addEventListener('visibilitychange', look);
  for (const t of ['focus', 'online', 'hashchange']) addEventListener(t, look);
  setTimeout(look, 2000); // (opened: the page may be the device's copy, on a slow connection)
  // "Updated", the first time a newer build is seen here, however it came;
  // not on a first visit.
  if (BUILT) {
    const last = localStorage.getItem(KEY) ?? (store.getState().profiles && Object.keys(store.getState().profiles).length ? '' : BUILT);
    if (BUILT > last) setTimeout(() => toast(tr('Updated')), 600);
    localStorage.setItem(KEY, BUILT);
  }
}

// Badges: check after every change and celebrate new ones.
let awarding = false;
store.onChange(() => {
  if (awarding) return;
  const p = store.current();
  if (!p || !BADGES.some(b => !p.badges?.[b.id] && b.test(p))) return;
  awarding = true;
  let fresh = [];
  store.update(q => { fresh = award(q); });
  awarding = false;
  // After the finishing celebration, so the two don't overlap.
  if (fresh.length) { pendingBadges.push(...fresh); setTimeout(flushBadges, 2400); }
});

// Badges wait while a question is being answered (the pop-up would cover
// it on a phone); they show on the next screen or the lesson's end.
const pendingBadges = [];
function flushBadges() {
  if (!pendingBadges.length) return;
  const midQuestion = $('.lesson .stage') && !$('.done-screen');
  if (midQuestion) return;
  // Not over the lesson's finale or a flair: just after it.
  if ($('.finale, .flair, .flair-anchored')) return setTimeout(flushBadges, 400);
  celebrate(pendingBadges.splice(0));
}

function celebrate(list) {
  const b = list.length === 1 ? list[0]
    : { icon: list.map(x => x.icon).join(''), name: tr('{n} new badges', { n: list.length }), desc: list.map(x => x.name).join(' · ') };
  const el = document.createElement('div');
  el.className = 'badge-pop';
  el.innerHTML = `${store.isBoring() ? '<span class="badge-pop-icon" aria-hidden="true">🏅</span>' : '<img src="icons/cat.svg?v=799ddd03e9" alt="" width="64" height="64">'}<div><small>${list.length === 1 ? tr('New badge!') : tr('New badges!')}</small><b>${b.icon} ${esc(b.name)}</b><span>${esc(b.desc)}</span></div>`;
  document.body.append(el);
  setTimeout(() => el.classList.add('show'), 20);
  if (store.isBoring()) sound.ding(); else sound.meow({ pitch: 1.15 });
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 2400);
}

// Renew an expired Google token on the next tap (needs a user gesture).
// (click and keydown count as user activation on phones too; pointerdown
// only does for a mouse.)
// Google Drive's hourly token is renewed on a tap, which may flash Google's
// popup: only at calm moments, never mid-lesson or mid-puzzle.
function calmMoment() {
  if ($('.done-screen', app)) return true;
  const view = (location.hash || '#/').split('/')[1] ?? '';
  return ['', 'profiles', 'settings', 'progress', 'letters', 'fun'].includes(view);
}
// (Not on Reconnect or the ☁️: they ask Google themselves, and a second
// window in the same tap is one the browser blocks.)
document.addEventListener('click', e => { if (calmMoment() && !e.target.closest?.('.drive-connect, .cloud-btn')) drive.refreshOnGesture(); }, true);
document.addEventListener('keydown', () => { if (calmMoment()) drive.refreshOnGesture(); }, true);
