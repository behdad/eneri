// Sound effects, synthesized with Web Audio (no files): a ding for right
// answers, a soft bonk for wrong ones, a meow and a little fanfare for
// finishing.  On or off for the whole device (Settings → Device settings),
// like the phone's own mute: a quiet room is quiet for everyone.  (The
// same switch, "Sounds", keeps the words said aloud quiet: speak.js.)

let ctx = null;
const KEY = 'eneri-sound';
export function isOn() {
  try { return localStorage.getItem(KEY) !== '0'; } catch { return true; }
}
export function setOn(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
}
// Not while the page is hidden or in the background (another tab or
// window in front): the cat's visitors come and go by themselves, and
// shouldn't meow from nowhere.  A tap always brings the page to the front.
const away = () => document.hidden || !document.hasFocus();
function audio() {
  if (away()) return null;
  if (!isOn()) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(a, { freq, type = 'sine', start = 0, dur = 0.15, vol = 0.2, to = null }) {
  const t = a.currentTime + start;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Say a word out loud (the browser's voice), under the same switch.
export function say(text, { rate = 1, pitch = 1, lang = 'en-US' } = {}) {
  if (away()) return;
  if (!isOn()) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    Object.assign(u, { rate, pitch, lang });
    // (No cancel(): Chrome may drop a speak() that comes right after one.
    // Just don't pile up more than one waiting.)
    if (speechSynthesis.pending) return;
    speechSynthesis.speak(u);
  } catch { /* no speech here */ }
}

// iPhones let only a tap start speech; once it has, later speech (from a
// timer) works too.  Call from the tap.
let spoke = false;
export function unlockSpeech() {
  if (spoke) return;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); spoke = true; } catch { /* no speech */ }
}

export function ding() {
  const a = audio(); if (!a) return;
  tone(a, { freq: 880, dur: 0.12, vol: 0.12 });
  tone(a, { freq: 1318.5, start: 0.08, dur: 0.22, vol: 0.12 });
}

export function bonk() {
  if (isOn()) {
    try { navigator.vibrate?.(40); } catch { /* ignore */ }
  }
  const a = audio(); if (!a) return;
  tone(a, { freq: 220, to: 140, type: 'triangle', dur: 0.22, vol: 0.18 });
}

// Where a meow comes from, in stereo: the screen's left and right are the
// sound's.  `at`: a screen x, or an element (its middle); else where the
// last tap or drag was, if just now (a tap on the cat is on the cat); else
// the page's cat (the window's, or the one by Continue: its visitors); else
// the middle.
let lastX = null, lastAt = 0;
if (typeof addEventListener === 'function') {
  ['pointerdown', 'pointermove'].forEach(e => addEventListener(e, ev => { lastX = ev.clientX; lastAt = performance.now(); }, { capture: true, passive: true }));
}
const middle = el => { const r = el.getBoundingClientRect(); return r.width ? r.left + r.width / 2 : null; };
function panner(a, at) {
  if (!a.createStereoPanner || typeof innerWidth !== 'number') return null;
  let x = typeof at === 'number' ? at : at?.getBoundingClientRect ? middle(at) : null;
  if (x == null && performance.now() - lastAt < 1500) x = lastX;
  if (x == null) { const cat = document.querySelector('.sill .mascot-btn, .start-cat'); if (cat) x = middle(cat); }
  if (x == null) return null;
  const p = a.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, x / innerWidth * 2 - 1)) * 0.85;
  return p;
}

// A cat's "mee-ow": a buzzy source through a moving formant filter, pitch
// rising then falling, with a little vibrato; from where it is (panner).
export function meow({ delay = 0, pitch = 1, at = null } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay, d = 0.62;
  const o = a.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(520 * pitch, t);
  o.frequency.linearRampToValueAtTime(780 * pitch, t + 0.18);
  o.frequency.linearRampToValueAtTime(640 * pitch, t + 0.4);
  o.frequency.linearRampToValueAtTime(430 * pitch, t + d);
  const vib = a.createOscillator(), vg = a.createGain();
  vib.frequency.value = 7; vg.gain.value = 9 * pitch;
  vib.connect(vg).connect(o.frequency);
  // "ee" → "ow": the formant slides from bright to dark.
  const f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter();
  f1.type = 'bandpass'; f1.Q.value = 5;
  f1.frequency.setValueAtTime(1500, t);
  f1.frequency.linearRampToValueAtTime(1900, t + 0.18);
  f1.frequency.linearRampToValueAtTime(800, t + d);
  f2.type = 'lowpass'; f2.frequency.value = 3000;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.06);
  g.gain.setValueAtTime(0.5, t + 0.38);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  const p = panner(a, at);
  o.connect(f1).connect(f2).connect(g).connect(p ?? a.destination);
  p?.connect(a.destination);
  o.start(t); vib.start(t);
  o.stop(t + d + 0.05); vib.stop(t + d + 0.05);
}

// An owl's "hoo, hoo-hoo": soft and low, a sine with a little rise and fall
// on each, the first one long (the owl outside the window, picked up; lower
// and slower when it stares).
export function hoot({ at = null, pitch = 1, slow = 1 } = {}) {
  const a = audio(); if (!a) return;
  const p = panner(a, at);
  for (let [start, d, f] of [[0, 0.42, 1], [0.58, 0.16, 1.04], [0.8, 0.36, 0.98]]) {
    start *= slow; d *= slow; f *= pitch;
    const t = a.currentTime + start, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
    o.type = 'sine';
    o.frequency.setValueAtTime(360 * f, t);
    o.frequency.linearRampToValueAtTime(400 * f, t + d * 0.3);
    o.frequency.linearRampToValueAtTime(330 * f, t + d);
    lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32, t + 0.05);
    g.gain.setValueAtTime(0.32, t + d * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp).connect(g).connect(p ?? a.destination);
    o.start(t); o.stop(t + d + 0.03);
  }
  p?.connect(a.destination);
}

// A parrot's "rraa-ak": a harsh buzz (a sawtooth, roughened fast) through
// a narrow band, up and down, and a short one after.
export function squawk({ at = null } = {}) {
  const a = audio(); if (!a) return;
  const p = panner(a, at);
  for (const [start, d, f] of [[0, 0.26, 1], [0.34, 0.12, 1.15]]) {
    const t = a.currentTime + start, o = a.createOscillator(), rough = a.createOscillator(), rg = a.createGain();
    const bp = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(700 * f, t);
    o.frequency.linearRampToValueAtTime(1150 * f, t + d * 0.35);
    o.frequency.linearRampToValueAtTime(760 * f, t + d);
    rough.type = 'square'; rough.frequency.value = 72; rg.gain.value = 240 * f;
    rough.connect(rg).connect(o.frequency);
    bp.type = 'bandpass'; bp.frequency.value = 2100; bp.Q.value = 2.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42, t + 0.03);
    g.gain.setValueAtTime(0.42, t + d * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(bp).connect(g).connect(p ?? a.destination);
    o.start(t); rough.start(t); o.stop(t + d + 0.03); rough.stop(t + d + 0.03);
  }
  p?.connect(a.destination);
}

export function fanfare() {
  const a = audio(); if (!a) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(a, { freq: f, type: 'triangle', start: i * 0.09, dur: 0.25, vol: 0.12 }));
  meow({ delay: 0.45 });
}

// A purr: a very low buzz (about 26 Hz) through a soft low-pass filter,
// swelling in and out like a breath.  About 1.3s.
export function purr() {
  const a = audio(); if (!a) return;
  const t = a.currentTime, d = 1.3;
  const o = a.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(25, t);
  o.frequency.linearRampToValueAtTime(28, t + d);
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 420;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.3, t + 0.15);
  g.gain.linearRampToValueAtTime(0.14, t + 0.6);
  g.gain.linearRampToValueAtTime(0.26, t + 0.8);
  g.gain.linearRampToValueAtTime(0.0001, t + d);
  o.connect(f).connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + d + 0.05);
}

// The photobooth: a tick for each count, a camera "click" for the shot.
export function tick() {
  const a = audio(); if (!a) return;
  tone(a, { freq: 990, dur: 0.06, vol: 0.08, type: 'triangle' });
}
export function shutter() {
  const a = audio(); if (!a) return;
  const n = Math.floor(a.sampleRate * 0.09), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = 0.35;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
  tone(a, { freq: 1600, to: 900, start: 0.05, dur: 0.05, vol: 0.05, type: 'square' });
}

// The window: a star's chime (n: its step up a pentatonic scale), a
// shutter's creak, the cat sniffing the basil.
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32];
export function chime(n = 0) {
  const a = audio(); if (!a) return;
  const f = PENTA[Math.max(0, Math.min(PENTA.length - 1, n))];
  tone(a, { freq: f, dur: 0.9, vol: 0.09 });
  tone(a, { freq: f * 2, dur: 0.4, vol: 0.025 });
}
export function creak({ vol = 0.05 } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, d = 0.45;
  const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(95, t);
  o.frequency.linearRampToValueAtTime(150, t + d * 0.6);
  o.frequency.linearRampToValueAtTime(120, t + d);
  lfo.frequency.value = 23; lg.gain.value = 0.03;
  f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 6;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  lfo.connect(lg).connect(g.gain);
  o.connect(f).connect(g).connect(a.destination);
  o.start(t); lfo.start(t); o.stop(t + d + 0.02); lfo.stop(t + d + 0.02);
}
export function sniff() {
  const a = audio(); if (!a) return;
  for (const start of [0, 0.16]) {
    const n = Math.floor(a.sampleRate * 0.08), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.2; g.gain.value = 0.18;
    src.connect(f).connect(g).connect(a.destination);
    src.start(a.currentTime + start);
  }
}

// A clay pot breaking, somewhere below the window: a thud of noise, then shards.
export function crash() {
  const a = audio(); if (!a) return;
  const n = Math.floor(a.sampleRate * 0.45), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.7; g.gain.value = 0.5;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
  tone(a, { freq: 150, to: 70, dur: 0.18, vol: 0.2, type: 'triangle' });
  for (let i = 0; i < 4; i++) tone(a, { freq: 1900 + Math.random() * 1600, start: 0.06 + i * 0.07 + Math.random() * 0.04, dur: 0.07, vol: 0.04, type: 'triangle' });
}

// A drop of meltwater: a little rising plip.
export function drip({ delay = 0 } = {}) {
  const a = audio(); if (!a) return;
  tone(a, { freq: 900, to: 1900, start: delay, dur: 0.07, vol: 0.07 });
}

// Knock knock: two raps on a wooden door, a thud and a click each.
export function knock() {
  const a = audio(); if (!a) return;
  for (const start of [0, 0.34]) {
    const n = Math.floor(a.sampleRate * 0.07), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 6;
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 1.4; g.gain.value = 0.9;
    src.connect(f).connect(g).connect(a.destination);
    src.start(a.currentTime + start);
    tone(a, { freq: 190, to: 95, start, dur: 0.11, vol: 0.32, type: 'triangle' });
  }
}

// A mouse's squeak: two quick, high chirps.
export function squeak() {
  const a = audio(); if (!a) return;
  tone(a, { freq: 2900, to: 3600, dur: 0.06, vol: 0.06 });
  tone(a, { freq: 3100, to: 3900, start: 0.09, dur: 0.07, vol: 0.06 });
}
