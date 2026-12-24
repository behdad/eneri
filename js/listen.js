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
// offline after that.  The 5.8 MB script is loaded only once it's on.
//
// The download itself (getArchive) goes on away from Eneri: a phone stops
// a page that isn't in front, and the first try on Markéta's broke off as
// she switched apps.  Where the browser can (Background Fetch: Chrome,
// Android's too), the browser downloads it, with its own notification,
// app closed or not; else this page does, 2 MB at a time, each piece kept,
// so a break carries on from where it stopped.  Either way into a cache
// of its own ("eneri-speech"), which sw.js serves Vosk from; once Vosk has
// it unpacked, that copy goes.  Tapped Yes and not done yet (KEY
// 'getting'): it carries on when Eneri's opened again (app.js).  Without
// a service worker (the first visit, a test), Vosk downloads it itself.

import { tr } from './i18n.js';
import { SPEAKABLE } from './data/speakable.js';

const KEY = 'eneri-listen'; // 'on' (downloaded and allowed) | 'getting' (allowed, downloading) | 'no' (Not now)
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
export const getting = () => localStorage.getItem(KEY) === 'getting' && supported();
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

// ---- The download ----
const SPEECH = 'eneri-speech', PIECE = 2 << 20;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const visible = () => document.hidden ? new Promise(r => document.addEventListener('visibilitychange', function f() { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } })) : null;
// The archive, into SPEECH (onProgress(fraction)).
async function getArchive(onProgress) {
  const url = new URL(MODEL, location.href).href, cache = await caches.open(SPEECH);
  if (await cache.match(url)) return onProgress?.(1);
  const total = await fetch(url, { method: 'HEAD' }).then(r => +r.headers.get('content-length') || 0, () => 0);
  const reg = await navigator.serviceWorker.ready;
  if (reg.backgroundFetch) {
    try { return await inBackground(reg, url, total, cache, onProgress); } catch { /* here, then */ }
  }
  await inPieces(url, total, cache, onProgress);
}
async function inBackground(reg, url, total, cache, onProgress) {
  const bg = await reg.backgroundFetch.get(SPEECH) ?? await reg.backgroundFetch.fetch(SPEECH, [url], {
    title: `Eneri · ${tr('Reading aloud')}`,
    icons: [{ src: new URL('icons/icon-192.png?v=1b1b7bdfbc', location.href).href, sizes: '192x192', type: 'image/png' }],
    ...(total ? { downloadTotal: total } : {}),
  });
  await new Promise((res, rej) => {
    const tick = () => {
      if (total) onProgress?.(bg.downloaded / total);
      if (bg.result === 'success') res();
      else if (bg.result === 'failure') rej(new Error(bg.failureReason || 'failed'));
    };
    bg.addEventListener('progress', tick);
    tick();
  });
  // (sw.js puts it in the cache, as it finishes.)
  for (let i = 0; i < 600; i++) { if (await cache.match(url)) return; await sleep(100); }
  throw new Error('not cached');
}
async function inPieces(url, total, cache, onProgress) {
  const key = i => `${url}&piece=${i}`;
  const get = async (from, to) => {
    for (let tries = 0; ; tries++) {
      try {
        const r = await fetch(url, { headers: { range: `bytes=${from}-${to}` }, cache: 'no-store' });
        if (r.ok) return r;
        throw new Error(r.status);
      } catch (e) {
        if (document.hidden) await visible(); // (stopped for being away: on when back)
        else if (tries >= 2) throw e;
        else await sleep(2000);
      }
    }
  };
  let n = total ? Math.ceil(total / PIECE) : Infinity, done = 0;
  for (let i = 0; i < n; i++) {
    let r = await cache.match(key(i));
    if (!r) {
      const got = await get(i * PIECE, (i + 1) * PIECE - 1);
      if (got.status === 200) { await cache.put(url, got); return onProgress?.(1); } // (no pieces where it isn't served in pieces: the whole)
      total ||= +got.headers.get('content-range')?.split('/')[1] || 0;
      if (!total) throw new Error('size');
      n = Math.ceil(total / PIECE);
      await cache.put(key(i), new Response(await got.blob()));
      r = await cache.match(key(i));
    }
    done += +(r.headers.get('content-length') || (await r.clone().blob()).size);
    onProgress?.(total ? done / total : 0);
  }
  const parts = [];
  for (let i = 0; i < n; i++) parts.push(await (await cache.match(key(i))).blob());
  await cache.put(url, new Response(new Blob(parts), { headers: { 'content-type': 'application/gzip' } }));
  for (let i = 0; i < n; i++) await cache.delete(key(i));
}

// Turn on: the microphone allowed, then the model downloaded.  Resolves
// to '' or what went wrong.  again: carrying on with a download that
// was started (the microphone was allowed then).
export async function turnOn(onProgress, { again = false } = {}) {
  if (!supported()) return tr('This browser can’t listen.');
  if (!again) try {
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
  localStorage.setItem(KEY, 'getting');
  try {
    const sw = !!(self.caches && navigator.serviceWorker?.controller);
    if (sw) await getArchive(f => onProgress?.(f * 0.97));
    await load(f => onProgress?.(sw ? 0.97 + f * 0.03 : f));
  } catch {
    modelP = null;
    return navigator.onLine ? tr('The download didn’t work. Try again?') : tr('You’re offline. Try again when you’re connected.');
  }
  localStorage.setItem(KEY, 'on');
  self.caches?.delete(SPEECH); // (Vosk has it now)
  return '';
}
// Off: and the model's space given back.
export async function turnOff() {
  localStorage.removeItem(KEY);
  // (Its worker first: while it has the model's database open, the
  // delete waits, and so would turning it on again.)
  modelP?.then(m => m.terminate(), () => {});
  modelP = null;
  try { indexedDB.deleteDatabase('/vosk'); } catch { /* ignore */ }
  self.caches?.delete(SPEECH);
  try { await (await navigator.serviceWorker.getRegistration())?.backgroundFetch?.get(SPEECH).then(b => b?.abort()); } catch { /* ignore */ }
}

// ---- When someone's reading, and when they're done ----
const rms = x => { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); };
// Told how loud each block of sound is (its rms; block: its seconds),
// says when the reader's done.  What's speech is decided afresh over the
// whole recording at every block: the room's noise is its quieter moments,
// so a child who starts at once (their own voice all there is to measure)
// is counted from their first sound, as soon as they pause.
export function ear(block) {
  const levels = [];
  // Which blocks are speech: well above the room.  (The room's noise
  // capped, so a voice from the first moment to the last isn't taken for it.)
  const speech = () => {
    const room = Math.min(0.02, [...levels].sort((a, b) => a - b)[Math.floor(levels.length / 10)] ?? 0);
    return levels.map(l => l > Math.max(0.005, room * 2.5));
  };
  return {
    levels, speech,
    hear(level) {
      levels.push(level);
      let spoke = 0, quiet = 0;
      for (const loud of speech()) if (loud) { spoke += block; quiet = 0; } else quiet += block;
      const t = levels.length * block;
      // Quiet for a second after speech; longer after only a blip (a
      // knock, a first letter sounded out).  Silence: 6 s; 8 s at most.
      if (spoke < 0.1) return t > 6;
      return quiet > (spoke < 0.3 ? 1.6 : 1) || t > 8;
    },
  };
}

// The recording (blocks of sound, and the ear that heard them) as the
// model likes it: 16 kHz, a soft voice made louder (by how loud the speech
// is, not the peak: a tap on the screen would be that), a little quiet
// before and after.  null: silence.
export async function prepare(chunks, rate, { levels, speech }) {
  if (Math.max(...levels) < 0.005) return null;
  const loud = speech(), said = levels.filter((_, i) => loud[i]);
  const gain = Math.min(20, Math.max(1, 0.1 / rms(said.length ? said : levels)));
  const n = chunks.reduce((s, c) => s + c.length, 0);
  const all = new Float32Array(n); let o = 0;
  for (const c of chunks) for (const v of c) all[o++] = Math.max(-1, Math.min(1, v * gain));
  const off = new OfflineAudioContext(1, Math.ceil((n / rate + 0.6) * 16000), 16000);
  const buf = off.createBuffer(1, n, rate); buf.copyToChannel(all, 0);
  const s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start(0.3);
  return off.startRendering();
}

// ---- Listening ----
// Listens till the reader stops (or stop() is called, or a few seconds
// pass), and resolves to the word heard ('' for none of Eneri's words,
// null for silence); rejects if the microphone gives nothing.  Call it
// from the tap itself: iOS lets sound start only inside one (the
// AudioContext is made and resumed before anything is awaited).
// onStart() when the microphone is on (what's said before is lost); onLevel(0..1) while listening.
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
      const e = ear(2048 / ctx.sampleRate);
      proc.onaudioprocess = ev => {
        const x = new Float32Array(ev.inputBuffer.getChannelData(0));
        if (!chunks.length) onStart?.();
        chunks.push(x);
        const level = rms(x);
        onLevel?.(Math.min(1, level * 8));
        if (e.hear(level)) stopNow();
      };
      src.connect(proc); proc.connect(ctx.destination);
      // (And by the clock, should the sound never come: a context that
      // didn't start, a microphone that gives nothing.)
      setTimeout(stopNow, 9000);
      await stopped;
      proc.onaudioprocess = null;
      if (!chunks.length) throw new Error('no sound from the microphone');
      const pcm = await prepare(chunks, ctx.sampleRate, e);
      // (Nothing heard, and no speech in it, only the room: silence.)
      return pcm && (await recognize(model, pcm) || (e.speech().some(Boolean) ? '' : null));
    } finally {
      stream?.getTracks().forEach(tr => tr.stop());
      ctx.close().catch(() => {});
    }
  })();
  return { done, stop: () => stopNow() };
}

// What was heard, the unknown left out; a word read twice ("نان… نان")
// is that word.
const once = text => {
  const words = text.replace(/\[unk\]/g, '').split(/\s+/).filter(Boolean);
  return new Set(words).size === 1 ? words[0] : words.join(' ');
};

// The word in this sound (an AudioBuffer at 16 kHz), of Eneri's.
export function recognize(model, pcm) {
  const rec = new model.KaldiRecognizer(16000, JSON.stringify([...SPEAKABLE, '[unk]']));
  return new Promise(res => {
    rec.on('result', m => { rec.remove?.(); res(once(m.result.text)); });
    rec.acceptWaveform(pcm);
    rec.retrieveFinalResult();
  });
}
