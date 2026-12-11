// On-screen Persian keyboard.  Two arrangements: alphabet order (default,
// locked letters hidden) or the standard ISIRI 2901 layout (locked letters
// dimmed).  Physical keys always type Persian using the ISIRI mapping, the
// same table as behdad.org/editor.

import { ALPHABET_ORDER } from './data/letters.js?v=4922ac41e2';
import { alone } from './persian.js?v=63973f1453';
import { tr } from './i18n.js?v=01096139fa';

// event.code -> [normal, shift]
export const PERSIAN_KEYS = {
  KeyQ: ['ض'], KeyW: ['ص'], KeyE: ['ث'], KeyR: ['ق'], KeyT: ['ف'], KeyY: ['غ'],
  KeyU: ['ع'], KeyI: ['ه'], KeyO: ['خ'], KeyP: ['ح'], BracketLeft: ['ج'], BracketRight: ['چ'],
  KeyA: ['ش', 'ؤ'], KeyS: ['س', 'ئ'], KeyD: ['ی'], KeyF: ['ب'], KeyG: ['ل', 'أ'],
  KeyH: ['ا', 'آ'], KeyJ: ['ت'], KeyK: ['ن'], KeyL: ['م'], Semicolon: ['ک'], Quote: ['گ'],
  KeyZ: ['ظ'], KeyX: ['ط'], KeyC: ['ز', 'ژ'], KeyV: ['ر'], KeyB: ['ذ'], KeyN: ['د'],
  KeyM: ['پ', 'ء'], Comma: ['و'],
};

const ISIRI_ROWS = [
  'ضصثقفغعهخحجچ',
  'شسیبلاتنمکگ',
  'ظطزرذدپو./', // . and / aren't letters: always dimmed, there for the layout
  'آژءئأؤ',
];

function alphaRows(known) {
  const letters = [...ALPHABET_ORDER, 'ء', 'ئ', 'أ', 'ؤ'].filter(l => known.has(l));
  // Balanced rows: at most 11 keys per row, or 8 on a phone-sized screen.
  const max = typeof innerWidth === 'number' && innerWidth < 520 ? 8 : 11;
  const perRow = Math.max(6, Math.ceil(letters.length / Math.ceil(letters.length / max)));
  const rows = [];
  for (let i = 0; i < letters.length; i += perRow) rows.push(letters.slice(i, i + perRow));
  return rows;
}

let active = null;

function onPhysicalKey(e) {
  if (!active || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.key === 'Backspace') { e.preventDefault(); active.onBackspace?.(); return; }
  if (e.key === 'Enter') { e.preventDefault(); active.onEnter?.(); return; }
  const pair = PERSIAN_KEYS[e.code];
  if (!pair) return;
  const ch = (e.shiftKey && pair[1]) || pair[0];
  e.preventDefault();
  if (active.known.has(ch)) {
    active.onKey(ch);
    flash(ch);
  } else {
    flash(ch, true);
  }
}
document.addEventListener('keydown', onPhysicalKey);

function flash(ch, locked) {
  const btn = active?.root.querySelector(`[data-key="${ch}"]`);
  if (!btn) return;
  btn.classList.add(locked ? 'shake' : 'pressed');
  setTimeout(() => btn.classList.remove('pressed', 'shake'), 180);
}

// Mount a keyboard into `root`.  Returns { setState(map), destroy() }.
// `state` maps a letter to 'correct' | 'present' | 'sound' | 'absent'.
// enterKey: false leaves the Enter key off the screen (the page has its
// own button); a computer's Enter still calls onEnter.
export function mountKeyboard(root, { known, layout = 'alpha', onKey, onBackspace, onEnter, enterLabel = tr('Check'), enterKey = true }) {
  const rows = layout === 'isiri' ? ISIRI_ROWS.map(r => [...r]) : alphaRows(known);
  root.innerHTML = '';
  root.className = 'keyboard ' + layout;
  rows.forEach((row, ri) => {
    const div = document.createElement('div');
    div.className = 'krow';
    // ISIRI: the letter rows are staggered as on a real keyboard: the home
    // row starts a quarter of a key right of the top row, the bottom row
    // three quarters (in quarter-key grid columns; see .keyboard.isiri).
    if (layout === 'isiri' && ri < 3) { div.classList.add('staggered'); div.style.setProperty('--start', [1, 2, 4][ri]); }
    if (ri === rows.length - 1 && onEnter && enterKey) div.append(button('enter', enterLabel, onEnter, 'wide'));
    for (const l of row) {
      const locked = !known.has(l);
      const b = button('key', alone(l), () => onKey(l), locked ? 'locked' : '');
      b.dataset.key = l;
      b.disabled = locked;
      div.append(b);
    }
    if (ri === rows.length - 1 && onBackspace) div.append(button('back', '⌦', onBackspace, 'wide', tr('Delete')));
    root.append(div);
  });
  active = { root, known, onKey, onBackspace, onEnter };
  return {
    setState(map) {
      root.querySelectorAll('[data-key]').forEach(b => {
        b.classList.remove('correct', 'present', 'sound', 'absent');
        const s = map[b.dataset.key];
        if (s) b.classList.add(s);
      });
    },
    destroy() {
      if (active?.root === root) active = null;
    },
  };
}

function button(kind, label, fn, extra = '', aria) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `k ${kind} ${extra}`;
  b.textContent = label;
  if (aria) b.setAttribute('aria-label', aria);
  b.addEventListener('click', fn);
  return b;
}
