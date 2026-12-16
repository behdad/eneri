// The Persian alphabet, in the order the 1362 first-grade book
// (فارسی اول دبستان) introduces it.  Each unit becomes one lesson.
//
// join: 'D' = dual-joining (connects on both sides),
//       'R' = right-joining only (never connects to the following letter),
//       'U' = non-joining.

import { meaning } from '../i18n.js';

export const LETTERS = {
  // آ only starts a word (or follows a non-joining letter), so it is only
  // ever seen in its isolated form.
  // (Its name is what children call it, "aa with a hat"; `short`, the
  // Letters page's label, where the whole name doesn't fit.)
  'آ': { name: 'آ با کُلاه', pg: 'aa baa kolaah', short: 'aa', sound: 'aa', join: 'R', isolatedOnly: true,
    about: '“aa” with a hat: the long “aa” at the start of a word' },
  'ا': { name: 'اَلِف', pg: 'alef', sound: 'aa', join: 'R',
    where: {
      start: ['carries a short vowel: a, e or o', [['اَنار', 'anaar'], ['اِمروز', 'emrooz'], ['اُردک', 'ordak']]],
      middle: ['aa', [['بابا', 'baabaa'], ['نان', 'naan']]],
      end: ['aa', [['دانا', 'daanaa'], ['پا', 'paa']]],
    } },
  'ب': { name: 'بِ', pg: 'be', sound: 'b', join: 'D' },
  'پ': { name: 'پِ', pg: 'pe', sound: 'p', join: 'D' },
  'ت': { name: 'تِ', pg: 'te', sound: 't', join: 'D' },
  'ث': { name: 'ثِ', pg: 'se', sound: 's', join: 'D' },
  'ج': { name: 'جیم', pg: 'jim', sound: 'j', join: 'D' },
  'چ': { name: 'چِ', pg: 'che', sound: 'ch', join: 'D' },
  'ح': { name: 'حِ', pg: 'he', sound: 'h', join: 'D' },
  'خ': { name: 'خِ', pg: 'khe', sound: 'kh', join: 'D' },
  'د': { name: 'دال', pg: 'daal', sound: 'd', join: 'R' },
  'ذ': { name: 'ذال', pg: 'zaal', sound: 'z', join: 'R' },
  'ر': { name: 'رِ', pg: 're', sound: 'r', join: 'R' },
  'ز': { name: 'زِ', pg: 'ze', sound: 'z', join: 'R' },
  'ژ': { name: 'ژِ', pg: 'zhe', sound: 'zh', join: 'R' },
  'س': { name: 'سین', pg: 'sin', sound: 's', join: 'D' },
  'ش': { name: 'شین', pg: 'shin', sound: 'sh', join: 'D' },
  'ص': { name: 'صاد', pg: 'saad', sound: 's', join: 'D' },
  'ض': { name: 'ضاد', pg: 'zaad', sound: 'z', join: 'D' },
  'ط': { name: 'طا', pg: 'taa', sound: 't', join: 'D' },
  'ظ': { name: 'ظا', pg: 'zaa', sound: 'z', join: 'D' },
  'ع': { name: 'عِین', pg: 'eyn', sound: "' (a catch in the voice)", join: 'D',
    where: {
      start: ['carries a vowel, like ا', [['عسل', 'asal']]],
      middle: ['a catch in the voice', [['ساعت', "saa'at"]]],
      end: ['a catch, often barely heard', [['شمع', "sham'"]]],
    } },
  'غ': { name: 'غِین', pg: 'gheyn', sound: 'gh', join: 'D' },
  'ف': { name: 'فِ', pg: 'fe', sound: 'f', join: 'D' },
  'ق': { name: 'قاف', pg: 'ghaaf', sound: 'gh', join: 'D' },
  'ک': { name: 'کاف', pg: 'kaaf', sound: 'k', join: 'D' },
  'گ': { name: 'گاف', pg: 'gaaf', sound: 'g', join: 'D' },
  'ل': { name: 'لام', pg: 'laam', sound: 'l', join: 'D' },
  'م': { name: 'میم', pg: 'mim', sound: 'm', join: 'D' },
  'ن': { name: 'نون', pg: 'noon', sound: 'n', join: 'D' },
  'و': { name: 'واو', pg: 'vaav', sound: 'v · oo · o', join: 'R',
    where: {
      start: ['v', [['ورزش', 'varzesh'], ['وقت', 'vaght']]],
      middle: ['v, oo or o; silent in some words after kh', [['دوست', 'doost'], ['زود', 'zood'], ';', ['خواب', 'khaab']]],
      end: ['oo, o or v', [['او', 'oo'], ['تو', 'to'], ['گاو', 'gaav']]],
    } },
  'ه': { name: 'هِ', pg: 'he', sound: 'h · e', join: 'D',
    where: {
      start: ['h', [['هفت', 'haft']]],
      middle: ['h', [['دهان', 'dahaan']]],
      end: ['usually just the vowel e; h after a long vowel', [['نامه', 'naame'], ';', ['ماه', 'maah'], ['کوه', 'kooh']]],
    } },
  'ی': { name: 'یِ', pg: 'ye', sound: 'y · i', join: 'D',
    where: {
      start: ['y', [['یک', 'yek']]],
      middle: ['i or y', [['سیب', 'sib'], ['میمون', 'meymoon']]],
      end: ['i, or y after a vowel', [['سینی', 'sini'], ['چای', 'chaay']]],
    } },
  'ء': { name: 'هَمزه', pg: 'hamze', sound: "'", join: 'U' },
  'ئ': { name: 'هَمزه روی یِ', pg: 'hamze', sound: "'", join: 'D' },
  'أ': { name: 'هَمزه روی اَلِف', pg: 'hamze', sound: "'", join: 'R' },
  'ؤ': { name: 'هَمزه روی واو', pg: 'hamze', sound: "'", join: 'R' },
};

// Units in book order.  `note` is shown on the lesson's intro card; `book`
// is that lesson's words in the 1362 textbook (a record, not shown).
// The alphabet's 32 letters: what "letters learned" counts (آ and the
// hamze's seats are taught too, but as forms, not more letters).
// The short vowels' marks (and tashdid), taught like letters though they
// aren't any: each gets a card in the lesson that brings it in (a unit's
// `marks`).  `on`: the mark on a few letters known by then, with how each
// sounds.  (Children call the vowels just a, e and o, not by their
// grammarians' names; tashdid is تشدید to them too.)
export const MARKS = {
  'َ': { sound: 'a', vowel: true, on: [['بَ', 'ba'], ['نَ', 'na'], ['دَ', 'da']],
    about: 'A small stroke above a letter: the letter is followed by a short “a”, as in “cat” (دَندان dandaan). Beginners’ books show these marks; later they disappear.' },
  'ِ': { sound: 'e', vowel: true, on: [['بِ', 'be'], ['دِ', 'de'], ['مِ', 'me']],
    about: 'A small stroke below a letter: the letter is followed by a short “e”, as in “bed” (مِداد medaad).' },
  'ُ': { sound: 'o', vowel: true, on: [['بُ', 'bo'], ['تُ', 'to'], ['مُ', 'mo']],
    about: 'A little و-shaped curl above a letter: the letter is followed by a short “o”, as in “go” (اُتوبوس otoboos).' },
  'ّ': { name: 'تَشدید', pg: 'tashdid', on: [],
    about: 'A small w-shape above a letter: the letter is said twice (بَچّه bachche).' },
};
// The marks known after `unitsDone` lessons.
export const marksKnown = unitsDone => UNITS.slice(0, unitsDone).flatMap(u => u.marks ?? []);

export const ALPHABET_32 = new Set('ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی');
export const lettersLearned = unitsDone => UNITS.slice(0, unitsDone).flatMap(u => u.letters).filter(l => ALPHABET_32.has(l)).length;

export const UNITS = [
  // (ا before آ, its long-aa form at the start of a word: the plain letter first.)
  { letters: ['ا', 'آ', 'ب'], book: 'آب · بابا', note: 'ا says “aa” in the middle or at the end of a word (بابا). At the start, the long “aa” is written آ, ا with a hat (aa baa kolaah). ب has one dot below.' },
  { letters: ['ن'], book: 'نان', note: 'ن has one dot above. At the end of a word it is a deep bowl.' },
  { letters: ['د'], book: 'داد', marks: ['َ'], note: 'د never joins the letter after it, just like ا.' },
  { letters: ['ر'], book: 'بار · باران · آرد', note: 'ر dips below the line and never joins the letter after it. At the start of a word, a plain ا is usually the short vowel “a” (as in اَنار).' },
  { letters: ['م'], book: 'بادام · مادر · من', marks: ['ِ'], note: 'م has a small round head.' },
  { letters: ['س'], book: 'داس · سبد · اسب', note: 'س has three little teeth.' },
  { letters: ['ت'], book: 'دست · تاب', note: 'ت looks like ب but has two dots above.' },
  { letters: ['و'], book: 'توت · او', marks: ['ُ'], note: 'و can say “v”, “oo” or “o”. It never joins the letter after it.' },
  { letters: ['ی'], book: 'سیب · سینی · این', note: 'ی says “i” or “y”. At the start or middle it has two dots below; at the end it has none.' },
  { letters: ['ز'], book: 'سوزن', note: 'ز is ر with one dot.' },
  { letters: ['ک'], book: 'نمک · اردک', note: 'ک is tall with a little stroke inside. A plain ا at the start can also be the short vowel “o” (as in اُردک).' },
  { letters: ['پ'], book: 'توپ · پا', note: 'پ is ب with three dots below.' },
  { letters: ['ه'], book: 'سه · نامه', note: 'ه says “h”. At the end of a word it often just says “e”. A plain ا at the start can also be “e” (as in اِمروز).' },
  { letters: ['ش'], book: 'آش · کشک', note: 'ش is س with three dots.' },
  { letters: ['ف'], book: 'کیف · دفتر', note: 'ف has one dot above.' },
  { letters: ['خ'], book: 'میخ · تخته', note: 'خ has one dot above.' },
  { letters: ['چ'], book: 'پیچ · آچار', marks: ['ّ'], note: 'چ has three dots below.' },
  { letters: ['ق'], book: 'قاشق · بشقاب', note: 'ق says “gh” and has two dots above. At the end its bowl dips below the line.' },
  { letters: ['گ'], book: 'سگ · گرگ', note: 'گ is ک with an extra line on top.' },
  { letters: ['ج'], book: 'برنج · جوجه', note: 'ج has one dot inside.' },
  { letters: ['ل'], book: 'گل · لانه', note: 'ل is tall and has a deep bowl at the end.' },
  { letters: ['ژ'], book: 'ژاله', note: 'ژ is ر with three dots. It is rare.' },
  { letters: ['ص'], book: 'صابون', note: 'ص also says “s”. Spelling words with it must be memorised.' },
  { letters: ['ح'], book: 'حوله', note: 'ح also says “h”, like ه.' },
  { letters: ['ط'], book: 'طناب', note: 'ط also says “t”, like ت.' },
  { letters: ['ظ'], book: 'ظهر', note: 'ظ also says “z”. It is ط with a dot.' },
  { letters: ['ع'], book: 'ساعت', note: 'ع is a small catch in the voice; in Pinglish it is often just left out.' },
  { letters: ['غ'], book: 'مرغ · کلاغ', note: 'غ says “gh”, just like ق.' },
  { letters: ['ث'], book: 'مثلث', note: 'ث also says “s”. It is ب’s shape with three dots.' },
  { letters: ['ذ'], book: 'ذرت · کاغذ', note: 'ذ also says “z”. It is د with a dot.' },
  { letters: ['ض'], book: 'ضرب', note: 'ض also says “z”. It is ص with a dot.' },
  { letters: ['ء', 'ئ', 'أ', 'ؤ'], book: 'پاییز', note: 'Hamze (ء) is a small catch in the voice. It can sit alone or on ی, ا or و.' },
];

// `where`: for letters whose sound depends on position, { start, middle, end }
// (a text "A; B" may split its examples with a ';': A's, then B's)
// each [description, [[example, pinglish], …]].  Examples are only shown once
// all their letters are known.

// Letters that make the same sound, for “right sound, wrong letter” feedback.
// The notes in the interface's language (i18n.js).
for (const u of UNITS) u.note = meaning.note(u.note);
for (const L of Object.values(LETTERS)) {
  L.sound = meaning.note(L.sound);
  if (L.about) L.about = meaning.note(L.about);
  for (const w of Object.values(L.where ?? {})) w[0] = meaning.note(w[0]);
}
for (const m of Object.values(MARKS)) m.about = meaning.note(m.about);

export const SOUND_GROUPS = [
  ['س', 'ص', 'ث'],
  ['ز', 'ذ', 'ض', 'ظ'],
  ['ت', 'ط'],
  ['ه', 'ح'],
  ['ق', 'غ'],
  ['ع', 'ء', 'ئ', 'أ', 'ؤ'],
];

export const ALPHABET_ORDER = 'آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی'.split('');
