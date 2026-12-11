// Sound effects, synthesized with Web Audio (no files): a ding for right
// answers, a soft bonk for wrong ones, a meow and a little fanfare for
// finishing.  Off when the player turns Sounds off in Settings.

import * as store from './store.js?v=54ce783302';

let ctx = null;
function audio() {
  if (store.current()?.settings?.sound === false) return null;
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

export function ding() {
  const a = audio(); if (!a) return;
  tone(a, { freq: 880, dur: 0.12, vol: 0.12 });
  tone(a, { freq: 1318.5, start: 0.08, dur: 0.22, vol: 0.12 });
}

export function bonk() {
  if (store.current()?.settings?.sound !== false) {
    try { navigator.vibrate?.(40); } catch { /* ignore */ }
  }
  const a = audio(); if (!a) return;
  tone(a, { freq: 220, to: 140, type: 'triangle', dur: 0.22, vol: 0.18 });
}

// A cat's "mee-ow": a buzzy source through a moving formant filter, pitch
// rising then falling, with a little vibrato.
export function meow({ delay = 0, pitch = 1 } = {}) {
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
  o.connect(f1).connect(f2).connect(g).connect(a.destination);
  o.start(t); vib.start(t);
  o.stop(t + d + 0.05); vib.stop(t + d + 0.05);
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
