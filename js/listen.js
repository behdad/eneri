// Reading aloud: the cat listens as a word is read, on this device only.
//
// Speech recognition with Vosk in WebAssembly (speech/, built by
// scripts/speech.mjs), listening only for Eneri's words that it's known to
// hear right (js/data/speakable.js, from npm run speakcheck), so a word
// misread as another of them is heard as that one.  The microphone's sound
// stays in memory for the moment it takes, and is never kept or sent.
//
// Opt-in, for this device: the model is a one-time 32 MB download.  Vosk
// keeps it, unpacked, in IndexedDB (its "/vosk" database), so it works
// offline after that; sw.js leaves the archive alone (not a second copy in
// the cache).  The 5.8 MB script is loaded only once it's on.

import { tr } from './i18n.js';
import { SPEAKABLE } from './data/speakable.js';

const KEY = 'eneri-listen'; // 'on' (downloaded and allowed) | 'no' (Not now)
const VOSK = 'speech/vosk.js?v=dddb903eff', MODEL = 'speech/fa.tgz?v=b73caf6b8e';
export const MB = 32;

export const bare = fa => fa.replace(/[\u064B-\u065F\u0670]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').trim();
const HEARD = new Set(SPEAKABLE);
// Can this word be read aloud to the cat?
export const speakable = fa => HEARD.has(bare(fa));

export function supported() {
  return !!(navigator.mediaDevices?.getUserMedia && self.WebAssembly && self.Worker && self.indexedDB
    && (self.AudioContext || self.webkitAudioContext) && self.OfflineAudioContext);
}
export const isOn = () => localStorage.getItem(KEY) === 'on' && supported();
export const declined = () => localStorage.getItem(KEY) === 'no';
export const decline = () => localStorage.setItem(KEY, 'no');

// "Can't speak now": no reading aloud for a while (this tab).
let pausedUntil = 0;
export const pause = (ms = 15 * 60000) => { pausedUntil = Date.now() + ms; };
export const ready = () => isOn() && Date.now() > pausedUntil;

// ---- The model ----
let modelP = null;
function script() {
  if (self.Vosk) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = VOSK; s.onload = res; s.onerror = () => rej(new Error('script'));
    document.head.append(s);
  });
}
// Loads it (the first time, downloads it): onProgress(fraction).
export function load(onProgress) {
  modelP ??= script().then(() => new Promise((res, rej) => {
    const m = new self.Vosk.Model(new URL(MODEL, location.href).href);
    m.on('progress', d => d.total && onProgress?.(d.bytes / d.total));
    m.on('load', d => d.result ? res(m) : rej(new Error('load')));
    m.on('error', d => rej(new Error(d.error || 'error')));
  })).catch(e => { modelP = null; throw e; });
  return modelP;
}

// Turn on: the microphone allowed, then the model downloaded.  Resolves
// to '' or what went wrong.
export async function turnOn(onProgress) {
  if (!supported()) return tr('This browser can’t listen.');
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach(t => t.stop());
  } catch {
    // Blocked for the site: only its settings can undo that.  Else it was
    // a no, or a first ask that fell through (on Android, Chrome may first
    // need the phone's permission, and then the site's request is lost):
    // a second tap asks again.
    const st = await navigator.permissions?.query({ name: 'microphone' }).then(p => p.state, () => null);
    return st === 'prompt' || st === 'granted' ? tr('The microphone wasn’t allowed. Tap Yes to try again.')
      : tr('The microphone isn’t allowed: allow it for Eneri in the browser’s settings, then try again.');
  }
  navigator.storage?.persist?.().catch(() => {}); // (so the browser keeps the model)
  try { await load(onProgress); } catch { return navigator.onLine ? tr('The download didn’t work. Try again?') : tr('You’re offline. Try again when you’re connected.'); }
  localStorage.setItem(KEY, 'on');
  return '';
}
// Off: and the model's space given back.
export function turnOff() {
  localStorage.removeItem(KEY);
  modelP = null;
  try { indexedDB.deleteDatabase('/vosk'); } catch { /* ignore */ }
}

// ---- Listening ----
// Listens till the reader stops (or stop() is called, or a few seconds
// pass), and resolves to the word heard ('' for none of Eneri's words,
// null for silence); rejects if the microphone gives nothing.  Call it
// from the tap itself: iOS lets sound start only inside one (the
// AudioContext is made and resumed before anything is awaited).
// onStart() when the microphone is on; onLevel(0..1) while listening.
export function listen({ onStart, onLevel } = {}) {
  const AC = self.AudioContext || self.webkitAudioContext;
  const ctx = new AC();
  ctx.resume().catch(() => {});
  let stopNow;
  const stopped = new Promise(r => { stopNow = r; });
  const done = (async () => {
    const chunks = [];
    let stream = null;
    try {
      const model = await load();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      // (Again, now: Chrome lets it start once the microphone is on, even
      // without a tap.  Not waited for: the clock below ends it if it never
      // starts.)
      ctx.resume().catch(() => {});
      const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(2048, 1, 1);
      const block = 2048 / ctx.sampleRate;
      let t = 0, floor = null, spoke = 0, quiet = 0;
      proc.onaudioprocess = e => {
        const x = new Float32Array(e.inputBuffer.getChannelData(0));
        if (!chunks.length) onStart?.();
        chunks.push(x);
        let s = 0; for (const v of x) s += v * v;
        const rms = Math.sqrt(s / x.length);
        t += block;
        onLevel?.(Math.min(1, rms * 8));
        // The room's own noise: the quietest of the first moments (a
        // child may start reading at once); then speech is well above
        // it.  Done after 0.8 s of quiet following speech, or 6 s in all
        // (silence: 5 s).
        if (t < 0.25) { floor = Math.min(floor ?? 1, rms); return; }
        const loud = rms > Math.max(0.015, (floor ?? 0) * 2.5);
        if (loud) { spoke += block; quiet = 0; } else if (spoke) quiet += block;
        if ((spoke > 0.15 && quiet > 0.8) || t > 6 || (!spoke && t > 5)) stopNow();
      };
      src.connect(proc); proc.connect(ctx.destination);
      // (And by the clock, should the sound never come: a context that
      // didn't start, a microphone that gives nothing.)
      setTimeout(stopNow, 7000);
      await stopped;
      proc.onaudioprocess = null;
      if (!chunks.length) throw new Error('no sound from the microphone');
      const n = chunks.reduce((s, c) => s + c.length, 0);
      const all = new Float32Array(n); let o = 0;
      for (const c of chunks) { all.set(c, o); o += c.length; }
      let peak = 0; for (const v of all) peak = Math.max(peak, Math.abs(v));
      if (peak < 0.02) return null;
      // To 16 kHz (the model's), with a little quiet after.
      const off = new OfflineAudioContext(1, Math.ceil((n / ctx.sampleRate + 0.3) * 16000), 16000);
      const buf = off.createBuffer(1, n, ctx.sampleRate); buf.copyToChannel(all, 0);
      const s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start();
      return recognize(model, await off.startRendering());
    } finally {
      stream?.getTracks().forEach(tr => tr.stop());
      ctx.close().catch(() => {});
    }
  })();
  return { done, stop: () => stopNow() };
}

// The word in this sound (an AudioBuffer at 16 kHz), of Eneri's.
export function recognize(model, pcm) {
  const rec = new model.KaldiRecognizer(16000, JSON.stringify([...SPEAKABLE, '[unk]']));
  return new Promise(res => {
    rec.on('result', m => { rec.remove?.(); res(m.result.text.replace(/\[unk\]/g, '').trim()); });
    rec.acceptWaveform(pcm);
    rec.retrieveFinalResult();
  });
}
