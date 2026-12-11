// The photobooth: the front camera in a circle; tap the shutter, 3-2-1,
// flash, and keep the picture or take it again.  Or upload a picture, or
// paste one.  photobooth() resolves to a small JPEG data: URL (the middle
// square, 160×160; camera shots mirrored as the player saw themselves), or
// null if they closed it.  The camera stream never leaves the device, and
// stops when the booth closes.

import * as sound from './sound.js?v=d7d01099b3';

export const hasCamera = () => !!navigator.mediaDevices?.getUserMedia;

// Cat ears, to wear in the photo: drawn over the circle, and into the
// picture when it's kept.
const EARS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="320" height="320">
  <g stroke="#fff" stroke-width="1.4" stroke-linejoin="round">
    <path d="M20 37 Q21 21 29 12 Q37 17 42 25 Z" fill="#1d1a1b"/><path d="M80 37 Q79 21 71 12 Q63 17 58 25 Z" fill="#1d1a1b"/>
  </g>
  <path d="M24.5 32 Q25.5 23 30 18 Q35 21 37.5 26 Z" fill="#f2a5b4"/><path d="M75.5 32 Q74.5 23 70 18 Q65 21 62.5 26 Z" fill="#f2a5b4"/>
</svg>`;
let ears = false; // remembered while the page is open
const load = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
async function withEars(url, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.drawImage(await load(url), 0, 0, size, size);
  g.drawImage(await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(EARS)), 0, 0, size, size);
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
        <div class="row center booth-keep" hidden>
          <button type="button" class="btn booth-again">↺ Again</button>
          <button type="button" class="btn primary booth-use">✓ Use it</button>
        </div>
      </div>`;
    document.body.append(o);
    const $ = s => o.querySelector(s);
    const video = $('video'), still = $('.booth-still'), count = $('.booth-count'), msg = $('.booth-msg');
    let stream = null, shot = null, busy = false;

    const close = url => {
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
    const show = url => {
      shot = url;
      still.src = url;
      still.hidden = false;
      video.hidden = true;
      o.classList.add('has-shot');
      msg.textContent = 'Keep this one?';
      $('.booth-take').hidden = true;
      $('.booth-keep').hidden = false;
    };
    const take = async file => {
      try { show(await fromFile(file, size)); } catch { msg.textContent = 'That isn’t a picture Eneri can read. Try another one.'; }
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
      show(square(video, video.videoWidth, video.videoHeight, size, true)); // mirrored, as seen
      busy = false;
    };
    $('.booth-again').onclick = () => {
      shot = null;
      still.hidden = true;
      video.hidden = false;
      o.classList.remove('has-shot');
      msg.textContent = o.classList.contains('failed') ? 'Upload a picture, or paste one.' : 'Look at the camera and smile!';
      $('.booth-take').hidden = false;
      $('.booth-keep').hidden = true;
    };
    const earsBtn = $('.booth-ears');
    const setEars = on => { ears = on; o.classList.toggle('ears', on); earsBtn.setAttribute('aria-pressed', String(on)); };
    setEars(ears);
    earsBtn.onclick = () => { setEars(!ears); if (ears) $('.booth-ears-on').animate?.([{ transform: 'translateY(-18%) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }); };
    $('.booth-use').onclick = async () => {
      if (!ears) return close(shot);
      try { close(await withEars(shot, size)); } catch { close(shot); }
    };
  });
}
