// Interface language, gettext-style.
//
//   tr('Who’s playing?')                       → 'Wer spielt?'
//   tr('Hi {name}!', { name: esc(p.name) })    → 'Hallo Irene!'
//   trn('{n} lesson', '{n} lessons', n)        → '3 Lektionen'
//
// The key is the English itself; English needs no dictionary.  Each other
// language is one file, js/i18n/<code>.js, with UI (English → translation;
// a plural is { one, other, … } by Intl.PluralRules category) and the
// meanings of the content (WORDS, SENTENCES, TITLES, CATEGORIES), keyed by
// the Persian (or a category's key).  Anything missing shows in English.
//
// Always call tr()/trn() with literal strings: test/i18n.mjs reads them out
// of the code to check every language for missing, unused and mismatched
// entries ({placeholders} and <tags> must match).  Values are put in as
// given, so escape them (esc) as before.
//
// The language belongs to the player (Settings → Learning: it's what the
// meanings are in, and it travels with them through Google Drive), and the
// device has one for the pages without a player and for new players
// (chosen next to the day/night button, or by a ?lang= link; defaulting to
// the browser's).  Switching, or picking a player in another language,
// reloads the page (matchLang), so this module can load the dictionary with a
// top-level await before anything that imports it runs; module-level
// constants may call tr().
//
// 'xx' is a test-only pseudo-language (playtest): every tr() comes back
// wrapped in invisible markers, so text that was never translated shows up.

// English (the original) first, then the others by their own name: Deutsch,
// Français, Nederlands.
export const LANGS = ['en', 'de', 'fr', 'nl'];
const KEY = 'eneri-lang';
const browser = typeof window !== 'undefined';

// A link with ?lang=fr (to share Eneri in a language) chooses it, as the
// menu would, and leaves the address bar without it.
function fromLink() {
  if (!browser) return;
  const u = new URL(location.href), code = u.searchParams.get('lang');
  if (code === null) return;
  if (LANGS.includes(code)) try { localStorage.setItem(KEY, code); } catch {}
  u.searchParams.delete('lang');
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
}

function pick() {
  fromLink();
  let saved = null;
  try { saved = browser && localStorage.getItem(KEY); } catch {}
  if (saved && (LANGS.includes(saved) || saved === 'xx')) return saved;
  for (const l of (browser && navigator.languages) || []) {
    const code = l.toLowerCase().split('-')[0];
    if (LANGS.includes(code)) return code;
  }
  return 'en';
}

// The device's language, and the current player's (read straight from the
// saved progress: store.js's key; this module loads before anything else).
export const deviceLang = pick();
function playerLang() {
  try {
    const s = browser && JSON.parse(localStorage.getItem('eneri-v1') ?? 'null');
    const l = s?.profiles?.[s.current]?.settings?.lang;
    return LANGS.includes(l) ? l : null;
  } catch { return null; }
}
// The pages without a player ("Who's playing?", which the app's plain
// address opens; a new player; This device) are in the device's, even
// with someone picked: app.js route() reloads there if need be.
export const playerless = (h = location.hash) => !h || /^#\/(profiles|new|device)(\/|$)/.test(h);
export const lang = (deviceLang !== 'xx' && browser && !playerless() && playerLang()) || deviceLang;
// A player's language: their own, or (never chosen) the device's.
export const langOf = p => (LANGS.includes(p?.settings?.lang) ? p.settings.lang : deviceLang);
// After switching players (or to none): the page again, in theirs, if it
// isn't already.
export function matchLang(p) {
  if (deviceLang !== 'xx' && langOf(p) !== lang) location.reload();
}
// Whether someone has chosen it (menu, Settings or link), or it's the browser's guess.
export let langChosen = false;
try { langChosen = browser && !!localStorage.getItem(KEY); } catch {}
const LOAD = {
  de: () => import('./i18n/de.js'),
  nl: () => import('./i18n/nl.js'),
  fr: () => import('./i18n/fr.js'),
};
let dict = {};
if (LOAD[lang]) {
  try { dict = await LOAD[lang](); } catch (e) { console.warn('Eneri: no dictionary for', lang, e); }
}
const UI = dict.UI ?? {};
if (browser) document.documentElement.lang = lang === 'xx' ? 'en' : lang;

const fill = (s, vars) => vars ? s.replace(/\{(\w+)\}/g, (m, k) => k in vars ? String(vars[k]) : m) : s;
export const MARK = ['⁣', '⁤']; // (xx) invisible separator … invisible plus
const mark = s => lang === 'xx' ? MARK[0] + s + MARK[1] : s;

export function tr(msg, vars) {
  return mark(fill(UI[msg] ?? msg, vars));
}

const rules = new Intl.PluralRules(lang === 'xx' ? 'en' : lang);
export function trn(one, many, n, vars) {
  const forms = UI[one], cat = rules.select(n);
  const s = forms && typeof forms === 'object' ? forms[cat] ?? forms.other : (n === 1 ? one : many);
  return mark(fill(s, { n, ...vars }));
}

// The content's meanings in this language (falling back to the English).
export const meaning = {
  word: (fa, en) => dict.WORDS?.[fa] ?? en,
  sentence: (fa, en) => dict.SENTENCES?.[fa] ?? en,
  title: (fa, en) => dict.TITLES?.[fa] ?? en,
  category: (key, en) => dict.CATEGORIES?.[key] ?? en,
  note: en => dict.NOTES?.[en] ?? en, // a letter's notes, keyed by the English
};

// How to read Pinglish, for languages whose letters say other sounds than
// English's (German j, z, v…; Dutch oo, sh, g…; French ch, j, h, an…): [spelling, say it like,
// example word]; null
// where Pinglish needs no key.
// For English: Pinglish mostly reads as it's spelled; these are the ones
// an English speaker would get wrong.  (The other languages' are in their
// files.)  [Pinglish, how to say it, an example word]
const EN_PINGLISH = [
  ['aa', 'a long “a”, as in “father”', 'نان'],
  ['a', 'as in “cat”', 'سبد'],
  ['e', 'as in “bed”; at the end of a word too, never silent', 'سه'],
  ['o', 'a short “o”, as in “or”', 'دو'],
  ['oo', 'as in “moon”', 'توپ'],
  ['i', 'as in “ski”', 'سیب'],
  ['ow', 'as in “show”', 'حوله'],
  ['ey', 'as in “day”', 'میمون'],
  ['kh', 'a scrape in the throat, as in Scottish “loch”', 'خانه'],
  ['gh', 'deep in the throat, a little like a French r', 'مرغ'],
  ['zh', 'like the s in “measure”', 'ژاکت'],
  ['g', 'always hard, as in “go”', 'گیلاس'],
  ['r', 'a quick tap of the tongue, as in Spanish', 'در'],
  ['\'', 'a little catch in the voice, as in “uh-oh”', 'ساعت'],
];
export const pinglishKey = dict.PINGLISH ?? (lang === 'en' ? EN_PINGLISH : null);

// The browser translates dates, lists and language names itself.
const loc = lang === 'xx' ? 'en' : lang;
export const fmtDate = (d, opts) => mark(new Intl.DateTimeFormat(loc, opts).format(d));
export const fmtList = (items, type = 'conjunction') => mark(new Intl.ListFormat(loc, { style: 'long', type }).format(items));
export const fmtNum = n => mark(new Intl.NumberFormat(loc).format(n));
// Each language's name in itself: English, Deutsch, Nederlands, Français.
export function langName(code) {
  try {
    const s = new Intl.DisplayNames([code], { type: 'language' }).of(code);
    return s[0].toUpperCase() + s.slice(1);
  } catch { return code; }
}

export function setLang(code) {
  try { localStorage.setItem(KEY, code); } catch {}
  langChosen = true;
  if (code !== lang) location.reload();
}
