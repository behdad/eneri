// Words said aloud, on a tap only: the word bubble (lesson intros, the
// Letters page, the recap, the things on the sill), a flashcard turned
// over, and the picture of a word to spell.  Recordings, one small file
// per word (js/data/audio.js; about 4 KB each); a word without one is just
// quiet.  Off with the device's sound effects (sound.js), and never while
// the page is in the background.
//
// Offline: like every file, a recording is cached once it's been fetched
// (sw.js), and a lesson's words are fetched as it starts (prefetch), so
// what you've met plays without a connection too.

import { AUDIO } from './data/audio.js';
import * as sound from './sound.js';

let player = null;
export const hasVoice = fa => !!AUDIO[fa];
// Would a tap say it?  (Else don't offer to.)
export const canSay = fa => hasVoice(fa) && sound.isOn();

// Say the word (bare, without vowel marks): true if it's on its way.
export function say(fa) {
  const src = AUDIO[fa];
  if (!src || !sound.isOn() || document.hidden || typeof Audio === 'undefined') return false;
  player ??= new Audio();
  player.src = src;
  player.play().catch(() => {});
  return true;
}

// Fetch these words' recordings now, quietly (one at a time, low
// priority), so they're cached for later and for offline.
const fetched = new Set();
let queue = Promise.resolve();
export function prefetch(fas) {
  if (!navigator.onLine) return;
  for (const fa of fas) {
    const src = AUDIO[fa];
    if (!src || fetched.has(src)) continue;
    fetched.add(src);
    queue = queue.then(() => fetch(src, { priority: 'low' }).catch(() => fetched.delete(src)));
  }
}
