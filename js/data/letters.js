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
export const ALPHABET_32 = new Set('ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی');
export const lettersLearned = unitsDone => UNITS.slice(0, unitsDone).flatMap(u => u.letters).filter(l => ALPHABET_32.has(l)).length;

export const UNITS = [
  // (ا before آ, its long-aa form at the start of a word: the plain letter first.)
  { letters: ['ا', 'آ', 'ب'], book: 'آب · بابا', note: 'ا says “aa” in the middle or at the end of a word (بابا). At the start, the long “aa” is written آ, ا with a hat (aa baa kolaah). ب has one dot below.' },
  { letters: ['ن'], book: 'نان', note: 'ن has one dot above. At the end of a word it is a deep bowl.' },
  { letters: ['د'], book: 'داد', note: 'د never joins the letter after it, just like ا. New mark: the small stroke above a letter, ـَ, is the short vowel “a” (دَندان dandaan). Beginners’ books show these marks; later they disappear.' },
  { letters: ['ر'], book: 'بار · باران · آرد', note: 'ر dips below the line and never joins the letter after it. At the start of a word, a plain ا is usually the short vowel “a” (as in اَنار).' },
  { letters: ['م'], book: 'بادام · مادر · من', note: 'م has a small round head. New mark: the small stroke below a letter, ـِ, is the short vowel “e” (مِداد medaad).' },
  { letters: ['س'], book: 'داس · سبد · اسب', note: 'س has three little teeth.' },
  { letters: ['ت'], book: 'دست · تاب', note: 'ت looks like ب but has two dots above.' },
  { letters: ['و'], book: 'توت · او', note: 'و can say “v”, “oo” or “o”. It never joins the letter after it. New mark: the little و-shaped curl above a letter, ـُ, is the short vowel “o” (اُتوبوس otoboos).' },
  { letters: ['ی'], book: 'سیب · سینی · این', note: 'ی says “i” or “y”. At the start or middle it has two dots below; at the end it has none.' },
  { letters: ['ز'], book: 'سوزن', note: 'ز is ر with one dot.' },
  { letters: ['ک'], book: 'نمک · اردک', note: 'ک is tall with a little stroke inside. A plain ا at the start can also be the short vowel “o” (as in اُردک).' },
  { letters: ['پ'], book: 'توپ · پا', note: 'پ is ب with three dots below.' },
  { letters: ['ه'], book: 'سه · نامه', note: 'ه says “h”. At the end of a word it often just says “e”. A plain ا at the start can also be “e” (as in اِمروز).' },
  { letters: ['ش'], book: 'آش · کشک', note: 'ش is س with three dots.' },
  { letters: ['ف'], book: 'کیف · دفتر', note: 'ف has one dot above.' },
  { letters: ['خ'], book: 'میخ · تخته', note: 'خ has one dot above.' },
  { letters: ['چ'], book: 'پیچ · آچار', note: 'چ has three dots below. New mark: the small w-shape above a letter, ـّ (tashdid), means the letter is said twice (بَچّه bachche).' },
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

export const SOUND_GROUPS = [
  ['س', 'ص', 'ث'],
  ['ز', 'ذ', 'ض', 'ظ'],
  ['ت', 'ط'],
  ['ه', 'ح'],
  ['ق', 'غ'],
  ['ع', 'ء', 'ئ', 'أ', 'ؤ'],
];

export const ALPHABET_ORDER = 'آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی'.split('');
