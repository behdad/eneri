// Derive vowel marks (اِعراب) for a word from its Pinglish.
//
// Each letter can stand for one of a few Latin spellings (ب = b, و = v/oo/o/w,
// ه = h/e, ا = aa/a/e/o at the start…).  We align letters with the Pinglish
// left to right; any short vowel a/e/o left over between letters becomes a
// mark on the letter before it (fatha/kasra/damma), and a doubled consonant
// becomes a shadda.  If the word doesn't align in exactly one way, we give
// up and return null, so a wrong vowel is never shown.

const FATHA = 'َ', KASRA = 'ِ', DAMMA = 'ُ', SHADDA = 'ّ';
const MARK = { a: FATHA, e: KASRA, o: DAMMA };

// Latin spellings per letter.  Vowel letters list their vowel readings;
// '' means silent.
const SPELL = {
  'ب': ['b'], 'پ': ['p'], 'ت': ['t'], 'ث': ['s'], 'ج': ['j'], 'چ': ['ch'],
  'ح': ['h'], 'خ': ['kh'], 'د': ['d'], 'ذ': ['z'], 'ر': ['r'], 'ز': ['z'],
  'ژ': ['zh'], 'س': ['s'], 'ش': ['sh'], 'ص': ['s'], 'ض': ['z'], 'ط': ['t'],
  'ظ': ['z'], 'ع': ["'", ''], 'غ': ['gh'], 'ف': ['f'], 'ق': ['gh'], 'ک': ['k'],
  'گ': ['g'], 'ل': ['l'], 'م': ['m'], 'ن': ['n'],
  'و': ['v', 'oo', 'o', 'w'], 'ه': ['h', 'e'], 'ی': ['y', 'i'],
  'آ': ['aa'], 'ء': ["'", ''], 'ئ': ["'", 'y'], 'أ': ["'"], 'ؤ': ["'"],
};
// ا: long aa in the middle or at the end; at the start it carries a short vowel
// (or the long i / oo of ای، او, which the next letter supplies).
const ALEF_START = ['a', 'e', 'o', ''];
const ALEF = ['aa'];

const CONS = /^(?:kh|sh|ch|zh|gh|[bptjhdzrsfgklmnvy'])/;

export function vocalize(fa, pg) {
  if (!pg || /\s/.test(pg)) return null;
  const letters = [...fa];
  const results = [];

  // i: letter index, j: position in pg, out: marks per letter
  function go(i, j, marks, prevCons) {
    if (results.length > 1) return;
    if (i === letters.length) {
      // Anything left over must be a short vowel on the last letter.
      const rest = pg.slice(j);
      if (rest === '') results.push(marks.slice());
      else if (/^[aeo]$/.test(rest) && marks[i - 1] === '') {
        const m = marks.slice(); m[i - 1] = MARK[rest]; results.push(m);
      }
      return;
    }
    const l = letters[i];
    const options = l === 'ا' ? (i === 0 ? ALEF_START : ALEF) : SPELL[l];
    if (!options) return;
    for (const sp of options) {
      // Shadda: a doubled consonant, written once.
      if (sp && CONS.test(sp) && sp !== "'" && pg.startsWith(sp + sp, j) && i > 0) {
        tryAfter(i, j + 2 * sp.length, marks, SHADDA, true);
      }
      if (!pg.startsWith(sp, j)) continue;
      // Initial ا carrying a short vowel gets that vowel's mark.
      const extra = l === 'ا' && i === 0 && MARK[sp] ? MARK[sp] : '';
      tryAfter(i, j + sp.length, marks, extra, CONS.test(sp) || (sp === '' && l !== 'ا'));
    }
  }

  // consonantal: the letter was read as a consonant (or silent ع/ء), so a
  // short vowel may follow it; letters read as vowels can't carry one.
  function tryAfter(i, j, marks, extra, consonantal) {
    // Option 1: no short vowel after this letter.
    const m1 = marks.slice(); m1[i] = extra;
    go(i + 1, j, m1);
    // Option 2: a short vowel a/e/o follows, not spelled by any letter.
    const v = pg[j];
    if (consonantal && /[aeo]/.test(v ?? '') && pg[j + 1] !== v && !(v === 'o' && pg[j + 1] === 'o')) {
      const m2 = marks.slice(); m2[i] = extra + MARK[v];
      go(i + 1, j + 1, m2);
    }
  }

  go(0, 0, Array(letters.length).fill(''));
  if (results.length !== 1) return null;
  const m = results[0];
  return letters.map((l, k) => l + m[k]).join('');
}
