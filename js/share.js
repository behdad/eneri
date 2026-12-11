// Share a picture of what you did (a lesson, a badge), to send to family:
// on phones and tablets the share sheet (Messages, WhatsApp…); on a
// computer the picture is copied, to paste into a chat or an email; where
// neither works, it's saved as a file.  The picture is drawn here, on a
// canvas: nothing is uploaded anywhere.

import { isPhoto } from './util.js?v=629645faed';
import { tr } from './i18n.js?v=fade6ed1fd';

const SITE = 'https://behdad.org/eneri/';
const TAG = '#eneri';
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

const mode = () => matchMedia('(pointer: coarse)').matches && navigator.canShare ? 'share'
  : navigator.clipboard?.write && window.ClipboardItem ? 'copy' : 'save';
export const shareLabel = () => ({ share: tr('📤 Share'), copy: tr('📋 Copy picture'), save: tr('⬇️ Save picture') })[mode()];

const load = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });

// Shrink a font until the text fits in w.
function fit(g, text, font, size, w) {
  for (; size > 12; size -= 2) {
    g.font = font(size);
    if (g.measureText(text).width <= w) break;
  }
  return size;
}

// The picture: the cat and the player's avatar, a title, something big
// (Persian letters or an emoji), a line or two, and Eneri's address.
// { title, big, bigFa, line, sub, avatar } → a PNG Blob.
export async function card({ title, big, bigFa = false, line = '', sub = '', avatar }) {
  const S = 1080, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  await Promise.all([
    document.fonts.load('96px Lalezar', title),
    document.fonts.load('200px "Noto Naskh Arabic"', big),
    document.fonts.load('44px "PT Sans"', line),
    document.fonts.load('bold 44px "PT Sans"', line),
  ].map(p => p.catch(() => {})));
  const accent = '#c84e4e', ink = '#333', muted = '#776b6d'; // the light theme's, always

  // Page and card.
  const bg = g.createLinearGradient(0, 0, S, S);
  bg.addColorStop(0, '#fff6f4'); bg.addColorStop(1, '#f6dede');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.save();
  g.shadowColor = 'rgb(0 0 0 / 10%)'; g.shadowBlur = 40; g.shadowOffsetY = 10;
  g.fillStyle = '#fff';
  g.beginPath(); g.roundRect(54, 54, S - 108, S - 108, 48); g.fill();
  g.restore();
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';

  // The cat and the avatar, side by side.
  try { g.drawImage(await load('icons/cat.svg?v=799ddd03e9'), S / 2 - 290, 96, 280, 280); } catch { /* no cat */ }
  const ax = S / 2 + 140, ay = 250, ar = 105;
  if (isPhoto(avatar)) {
    try {
      const img = await load(avatar);
      g.save();
      g.beginPath(); g.arc(ax, ay, ar, 0, Math.PI * 2); g.clip();
      g.drawImage(img, ax - ar, ay - ar, ar * 2, ar * 2);
      g.restore();
      g.lineWidth = 8; g.strokeStyle = '#fff';
      g.beginPath(); g.arc(ax, ay, ar, 0, Math.PI * 2); g.stroke();
    } catch { /* no photo */ }
  } else if (avatar) {
    g.font = `190px ${EMOJI}`;
    g.fillText(avatar, ax, ay + 68);
  }

  // Title.
  g.fillStyle = accent;
  const ts = fit(g, title, n => `${n}px Lalezar, sans-serif`, 104, S - 200);
  g.font = `${ts}px Lalezar, sans-serif`;
  g.fillText(title, S / 2, 520);

  // The big thing.
  // Its ink is centred between the title and the lines, as big as fits.
  {
    const top = 570, bottom = 810;
    const font = bigFa ? n => `${n}px "Noto Naskh Arabic", serif` : n => `${n}px ${EMOJI}`;
    if (bigFa) g.direction = 'rtl';
    let size = bigFa ? 420 : 180, m;
    for (; size > 40; size -= 6) {
      g.font = font(size);
      m = g.measureText(big);
      if (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent <= bottom - top && m.actualBoundingBoxLeft + m.actualBoundingBoxRight <= S - 240) break;
    }
    g.fillStyle = accent;
    const ink = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const x = S / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
    g.fillText(big, x, top + (bottom - top - ink) / 2 + m.actualBoundingBoxAscent);
    g.direction = 'ltr';
  }

  // A line or two.
  g.fillStyle = ink;
  if (line) {
    const ls = fit(g, line, n => `bold ${n}px "PT Sans", sans-serif`, 50, S - 200);
    g.font = `bold ${ls}px "PT Sans", sans-serif`;
    g.fillText(line, S / 2, sub ? 868 : 890);
  }
  if (sub) {
    g.fillStyle = muted;
    const ss = fit(g, sub, n => `${n}px "PT Sans", sans-serif`, 40, S - 220);
    g.font = `${ss}px "PT Sans", sans-serif`;
    g.fillText(sub, S / 2, 926);
  }

  // Eneri, its address and the hashtag.
  g.font = '50px Lalezar, sans-serif';
  const brand = 'Eneri', rest = `   behdad.org/eneri   ${TAG}`;
  const bw = g.measureText(brand).width;
  g.font = '34px "PT Sans", sans-serif';
  const rw = g.measureText(rest).width;
  const x0 = S / 2 - (bw + rw) / 2;
  g.textAlign = 'left';
  g.fillStyle = accent; g.font = '50px Lalezar, sans-serif'; g.fillText(brand, x0, 1000);
  g.fillStyle = muted; g.font = '34px "PT Sans", sans-serif'; g.fillText(rest, x0 + bw, 1000);

  return new Promise(ok => c.toBlob(ok, 'image/png'));
}

// Share (or copy, or save) a picture made with card(); `text` goes with it
// where the share sheet takes text.  Call it from the tap itself: the
// share sheet and the clipboard need the tap's permission.
export async function share(blob, text, toast) {
  const m = mode(), msg = `${text} ${TAG} ${SITE}`;
  try {
    if (m === 'share') {
      const file = new File([await blob], 'eneri.png', { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: msg });
      else await navigator.share({ text: msg });
      return;
    }
    if (m === 'copy') {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': Promise.resolve(blob) })]);
      toast?.(tr('📋 Picture copied: paste it in a message'));
      return;
    }
  } catch (e) {
    if (e?.name === 'AbortError') return; // closed the share sheet
    if (m === 'share') return toast?.(tr('Couldn’t share that'));
  }
  // Save it as a file.
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await blob);
  a.download = 'eneri.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast?.(tr('⬇️ Picture saved'));
}
