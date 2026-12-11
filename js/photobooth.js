// The photobooth: the front camera in a circle; tap the shutter, 3-2-1,
// flash, and keep the picture or take it again.  Or upload a picture, or
// paste one.  photobooth() resolves to a small JPEG data: URL (the middle
// square, 160×160, taken bigger and shrunk at the end; camera shots mirrored as the player saw themselves), or
// null if they closed it.  The camera stream never leaves the device, and
// stops when the booth closes.

import { loadFaceFinder, findFace, earsBox } from './face.js?v=72e8d42d39';
import * as sound from './sound.js?v=37b0d5b36e';

export const hasCamera = () => !!navigator.mediaDevices?.getUserMedia;

// Cat ears, to wear in the photo: drawn over the circle, and into the
// picture when it's kept.  They sit on the head when a face is found
// (face.js), following it live; without one, at the top of the circle.
const EARS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="320" height="320">
  <g stroke="#fff" stroke-width="1.4" stroke-linejoin="round">
    <path d="M22 29 Q23 13 31 5 Q39 9 44 17 Z" fill="#1d1a1b"/><path d="M78 29 Q77 13 69 5 Q61 9 56 17 Z" fill="#1d1a1b"/>
  </g>
  <path d="M26.5 24 Q27.5 15 32 10 Q37 13 39.5 18 Z" fill="#f2a5b4"/><path d="M73.5 24 Q72.5 15 68 10 Q63 13 60.5 18 Z" fill="#f2a5b4"/>
</svg>`;
let ears = true; // on to start with; remembered while the page is open
const load = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
// The kept picture: the big one shrunk to size (which also smooths an
// effect's hard edges), and the ears on top.
async function finish(url, size, ears, box = earsBox(null)) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(await load(url), 0, 0, size, size);
  if (ears) g.drawImage(await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(EARS)), box.left * size, box.top * size, box.k * size, box.k * size);
  return c.toDataURL('image/jpeg', 0.85);
}
// In the booth the picture is bigger than the one kept, so the big circle
// (and the effects) look sharp.
const BIG = 560;

// Effects, picked after the shot: each maps a pixel's colour (0–255) to a
// new one (Inverted: a photo negative).  Psychedelic:
// light and shade run round the rainbow, swirling out from the middle.
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const hsl = (h, s, l) => {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  return [f(0), f(8), f(4)];
};
const hueOf = (r, g, b) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return 0;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
};
const curve = v => Math.max(0, Math.min(255, (v - 128) * 1.15 + 128)); // a little more contrast
export const EFFECTS = [
  { key: 'none', label: 'Original' },
  { key: 'bw', label: 'Black & white', px: (r, g, b) => { const y = curve(lum(r, g, b)); return [y, y, y]; } },
  { key: 'invert', label: 'Inverted', px: (r, g, b) => [255 - r, 255 - g, 255 - b] },
  { key: 'trippy', label: 'Psychedelic', px: (r, g, b, d) => {
    const y = lum(r, g, b) / 255;
    return hsl((y * 640 + hueOf(r, g, b) * 0.35 + d * 260 + 280) % 360, 0.95, 0.32 + y * 0.4);
  } },
];
let effect = 'none'; // remembered while the page is open
async function withEffect(url, key, size) {
  const fx = EFFECTS.find(e => e.key === key);
  if (!fx?.px) return url;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.drawImage(await load(url), 0, 0, size, size);
  const im = g.getImageData(0, 0, size, size), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const p = i / 4, x = p % size / size - 0.5, y = (p / size | 0) / size - 0.5; // (d: how far from the middle, 0–0.7)
    [d[i], d[i + 1], d[i + 2]] = fx.px(d[i], d[i + 1], d[i + 2], Math.hypot(x, y));
  }
  g.putImageData(im, 0, 0);
  return c.toDataURL('image/jpeg', 0.85);
}

// The middle square of an image (a <video> or <img>), size×size, as a JPEG.
function square(src, w, h, size, mirror) {
  const side = Math.min(w, h), c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  if (mirror) { g.translate(size, 0); g.scale(-1, 1); }
  g.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
  return c.toDataURL('image/jpeg', 0.85);
}
function fromFile(file, size) {
  return new Promise((ok, fail) => {
    const i = new Image(), url = URL.createObjectURL(file);
    i.onload = () => { URL.revokeObjectURL(url); try { ok(square(i, i.naturalWidth, i.naturalHeight, size, false)); } catch (e) { fail(e); } };
    i.onerror = () => { URL.revokeObjectURL(url); fail(new Error('not an image')); };
    i.src = url;
  });
}

export function photobooth({ size = 160 } = {}) {
  return new Promise(resolve => {
    const o = document.createElement('div');
    o.className = 'booth';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-label', 'Take a photo');
    o.innerHTML = `
      <div class="booth-card">
        <div class="booth-view">
          <video playsinline muted autoplay></video>
          <img class="booth-still" alt="" hidden>
          <span class="booth-ears-on" aria-hidden="true">${EARS}</span>
          <span class="booth-count" aria-live="assertive"></span>
          <span class="booth-flash"></span>
        </div>
        <button type="button" class="booth-ears" aria-pressed="false" title="Cat ears">🐱 Ears</button>
        <p class="booth-msg">Look at the camera and smile!</p>
        <div class="row center booth-take">
          <button type="button" class="btn booth-cancel">Cancel</button>
          <button type="button" class="booth-shutter" aria-label="Take the photo" disabled><span></span></button>
          <label class="btn booth-upload" title="Upload a picture (or paste one)">🖼️ Upload<input type="file" accept="image/*" hidden></label>
        </div>
        <p class="booth-paste">You can also paste a picture here.</p>
        <div class="booth-fx" role="radiogroup" aria-label="Effect" hidden>${EFFECTS.map(e => `<button type="button" role="radio" aria-checked="false" data-fx="${e.key}"><img alt=""><span>${e.label}</span></button>`).join('')}</div>
        <div class="row center booth-keep" hidden>
          <button type="button" class="btn booth-again">↺ Again</button>
          <button type="button" class="btn primary booth-use">✓ Use it</button>
        </div>
      </div>`;
    document.body.append(o);
    const $ = s => o.querySelector(s);
    const video = $('video'), still = $('.booth-still'), count = $('.booth-count'), msg = $('.booth-msg');
    let stream = null, shot = null, busy = false, looks = {};
    // The ears' place: `cur` eases toward `goal` (from the live face), and
    // `stillBox` is where they go on the picture taken.
    const HOME = earsBox(null);
    let cur = { ...HOME }, goal = HOME, seen = 0, lastLook = 0, stillBox = null, raf = 0;
    const earsSvg = $('.booth-ears-on svg');
    const placeEars = b => { earsSvg.style.transform = `translate(${(b.left * 100).toFixed(2)}%, ${(b.top * 100).toFixed(2)}%) scale(${b.k.toFixed(3)})`; };
    const track = now => {
      raf = requestAnimationFrame(track);
      if (!ears || shot || busy) return; // (busy: counting down, the ears hold still)
      if (now - lastLook > 90 && video.videoWidth) {
        lastLook = now;
        const f = findFace(video, video.videoWidth, video.videoHeight, { mirror: true });
        if (f) { goal = earsBox(f); seen = now; } else if (now - seen > 1200) goal = HOME;
      }
      for (const k of ['left', 'top', 'k']) cur[k] += (goal[k] - cur[k]) * 0.3;
      placeEars(cur);
    };
    // On a picture: a camera shot keeps the ears where they stopped when the
    // shutter was pressed; an uploaded one gets them on its own face.
    const fitStill = async fromCamera => {
      const url = shot;
      if (fromCamera) { stillBox = { ...cur }; placeEars(stillBox); return; }
      await loadFaceFinder();
      let f = null;
      try { const img = await load(url); f = findFace(img, img.naturalWidth, img.naturalHeight); } catch { /* none */ }
      if (shot !== url) return;
      stillBox = f ? earsBox(f) : HOME;
      placeEars(stillBox);
    };

    const close = url => {
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach(t => t.stop());
      removeEventListener('hashchange', cancel);
      document.removeEventListener('keydown', key);
      document.removeEventListener('paste', paste);
      o.classList.add('out');
      setTimeout(() => o.remove(), 200);
      resolve(url);
    };
    const cancel = () => close(null);
    const key = e => { if (e.key === 'Escape') cancel(); };
    addEventListener('hashchange', cancel);
    document.addEventListener('keydown', key);
    $('.booth-cancel').onclick = cancel;
    o.addEventListener('click', e => { if (e.target === o) cancel(); });

    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } }, audio: false })
      .then(s => {
        if (!o.isConnected) return s.getTracks().forEach(t => t.stop());
        stream = s;
        video.srcObject = s;
        video.play?.().catch(() => {});
        video.addEventListener('loadeddata', () => { $('.booth-shutter').disabled = false; }, { once: true });
      })
      .catch(err => {
        o.classList.add('failed');
        msg.textContent = (err?.name === 'NotAllowedError'
          ? 'To take a photo, allow the camera in your browser. '
          : 'Couldn’t open a camera on this device. ') + 'Or upload a picture, or paste one.';
      });
    if (!hasCamera()) { o.classList.add('failed'); msg.textContent = 'Upload a picture, or paste one.'; }

    // A picture from the camera, a file or the clipboard: show it, keep it?
    const pickFx = key => {
      effect = key;
      $$fx().forEach(b => b.setAttribute('aria-checked', String(b.dataset.fx === key)));
      if (looks[key]) still.src = looks[key];
    };
    const $$fx = () => [...o.querySelectorAll('.booth-fx button')];
    const show = async (url, fromCamera = false) => {
      shot = url;
      stillBox = null;
      if (ears) fitStill(fromCamera); else placeEars(HOME);
      looks = { none: url };
      still.src = url;
      still.hidden = false;
      $('.booth-fx').hidden = false;
      pickFx(effect);
      // Each effect's preview, at the size the picture will be.
      for (const e of EFFECTS) {
        const b = o.querySelector(`.booth-fx [data-fx="${e.key}"]`);
        try { looks[e.key] = await withEffect(url, e.key, Math.max(size, BIG)); } catch { looks[e.key] = url; }
        await new Promise(r => setTimeout(r)); // let the page breathe between effects
        if (shot !== url) return; // taken again meanwhile
        b.querySelector('img').src = looks[e.key];
        if (e.key === effect) still.src = looks[e.key];
      }
      video.hidden = true;
      o.classList.add('has-shot');
      msg.textContent = 'Keep this one?';
      $('.booth-take').hidden = true;
      $('.booth-keep').hidden = false;
    };
    const take = async file => {
      try { show(await fromFile(file, Math.max(size, BIG))); } catch { msg.textContent = 'That isn’t a picture Eneri can read. Try another one.'; }
    };
    const upload = $('.booth-upload input');
    upload.onchange = () => { const f = upload.files?.[0]; upload.value = ''; if (f) take(f); };
    const paste = e => {
      const f = [...(e.clipboardData?.files ?? [])].find(x => x.type.startsWith('image/'))
        ?? [...(e.clipboardData?.items ?? [])].find(x => x.kind === 'file' && x.type.startsWith('image/'))?.getAsFile();
      if (!f) return;
      e.preventDefault();
      take(f);
    };
    document.addEventListener('paste', paste);


    $('.booth-shutter').onclick = async () => {
      if (busy || !video.videoWidth) return;
      busy = true;
      for (const n of [3, 2, 1]) {
        count.textContent = n;
        count.animate?.([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { opacity: 1, offset: .8 }, { opacity: .2 }], { duration: 650 });
        sound.tick();
        await new Promise(r => setTimeout(r, 650));
        if (!o.isConnected) return;
      }
      count.textContent = '';
      sound.shutter();
      $('.booth-flash').animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' });
      show(square(video, video.videoWidth, video.videoHeight, Math.max(size, BIG), true), true); // mirrored, as seen
      busy = false;
    };
    $('.booth-again').onclick = () => {
      shot = null;
      stillBox = null;
      still.hidden = true;
      video.hidden = false;
      o.classList.remove('has-shot');
      msg.textContent = o.classList.contains('failed') ? 'Upload a picture, or paste one.' : 'Look at the camera and smile!';
      $('.booth-take').hidden = false;
      $('.booth-keep').hidden = true;
      $('.booth-fx').hidden = true;
    };
    $$fx().forEach(b => b.onclick = () => pickFx(b.dataset.fx));
    const earsBtn = $('.booth-ears');
    const setEars = on => { ears = on; o.classList.toggle('ears', on); earsBtn.setAttribute('aria-pressed', String(on)); };
    setEars(ears);
    if (ears) loadFaceFinder();
    raf = requestAnimationFrame(track);
    earsBtn.onclick = () => {
      setEars(!ears);
      if (!ears) return;
      loadFaceFinder();
      if (shot && !stillBox) fitStill(false);
      $('.booth-ears-on').animate?.([{ transform: 'translateY(-18%) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3, 1.5, .5, 1)' });
    };
    $('.booth-use').onclick = async () => {
      const pic = looks[effect] ?? shot;
      if (ears && !stillBox) await fitStill(false);
      try { close(await finish(pic, size, ears, stillBox ?? HOME)); } catch { close(await finish(pic, size, false).catch(() => null)); }
    };
  });
}
