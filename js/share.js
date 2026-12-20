// Share a picture of what you did (a lesson, a badge), to send to family,
// through the system's share sheet (Messages, WhatsApp…).  On a computer
// (a mouse, no touch) the same Share button copies the picture instead, to
// paste into a chat: the Mac share sheet's Copy put it on the clipboard
// twice.
// Where there's neither, no button.  The picture is drawn here, on a
// canvas: nothing is uploaded anywhere.

import { isPhoto, popAt } from './util.js';
import { tr } from './i18n.js';

const SITE = 'https://behdad.org/eneri/';
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

const desktop = () => matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(any-pointer: coarse)').matches;
const canCopy = () => !!(navigator.clipboard?.write && window.ClipboardItem);
const copying = () => desktop() && canCopy();
export const canShare = () => copying() || !!navigator.canShare;
export const shareLabel = () => tr('📤 Share');

// The player's color (app.js setColor: html[data-color]), in its light
// theme's shades, always (a picture is sent on, to be seen anywhere):
// [accent, the page's wash from, to, a tile].  Red, Eneri's own, by default.
const PALETTES = {
  '': ['#c84e4e', '#fff6f4', '#f6dede', '#fbeeee'],
  pink: ['#c2477f', '#fff6fa', '#f6deea', '#fbeef5'],
  purple: ['#8a55b0', '#fbf7fe', '#ebe0f4', '#f4eef9'],
  blue: ['#4a5bb5', '#f7f8ff', '#e1e5f7', '#eff1fa'],
  green: ['#3a7a52', '#f6fbf7', '#dcece2', '#eef5f0'],
};
const palette = () => PALETTES[document.documentElement.dataset.color ?? ''] ?? PALETTES[''];
const wash = (g, w, h) => {
  const [, from, to] = palette(), bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, from); bg.addColorStop(1, to);
  return bg;
};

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
// (Persian letters or an emoji; or, with stats, up to four numbers in
// tiles, as on Progress: [[n, of, label]…]), a line or two, and Eneri's
// address; the cat in what it has on (outfit: wardrobe.js outfitURL).
// { title, big, bigFa, stats, line, sub, avatar, outfit } → a PNG Blob.
export async function card({ title, big = '', bigFa = false, stats = null, line = '', sub = '', avatar, outfit = null }) {
  const S = 1080, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  await Promise.all([
    document.fonts.load('96px Lalezar', title),
    document.fonts.load('200px "Noto Naskh Arabic"', big),
    document.fonts.load('44px "PT Sans"', line),
    document.fonts.load('bold 44px "PT Sans"', line),
  ].map(p => p.catch(() => {})));
  const [accent, , , tile] = palette(), ink = '#333', muted = '#776b6d'; // the light theme's, always

  // Page and card.
  g.fillStyle = wash(g, S, S); g.fillRect(0, 0, S, S);
  g.save();
  g.shadowColor = 'rgb(0 0 0 / 10%)'; g.shadowBlur = 40; g.shadowOffsetY = 10;
  g.fillStyle = '#fff';
  g.beginPath(); g.roundRect(54, 54, S - 108, S - 108, 48); g.fill();
  g.restore();
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';

  // The cat and the avatar, side by side.
  try { g.drawImage(await load('icons/cat.svg?v=799ddd03e9'), S / 2 - 290, 96, 280, 280); } catch { /* no cat */ }
  if (outfit) try { g.drawImage(await load(outfit), S / 2 - 290, 96, 280, 280); } catch { /* as it is */ }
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
  g.fillText(title, S / 2, 500);

  // The numbers: two by two, each in a tile (the number, "/ of" smaller,
  // and its label under it).
  if (stats) {
    const tw = 400, th = 120, gap = 20, x0 = S / 2 - tw - gap / 2, y0 = line ? 548 : 578; // (lower, alone)
    stats.slice(0, 4).forEach(([n, of, label], i) => {
      const x = x0 + (i % 2) * (tw + gap), y = y0 + Math.floor(i / 2) * (th + gap), cx = x + tw / 2;
      g.fillStyle = tile;
      g.beginPath(); g.roundRect(x, y, tw, th, 26); g.fill();
      g.font = 'bold 62px "PT Sans", sans-serif';
      const nw = g.measureText(String(n)).width;
      g.font = '34px "PT Sans", sans-serif';
      const rest = of != null ? ` / ${of}` : '', rw = g.measureText(rest).width;
      g.textAlign = 'left';
      g.fillStyle = accent; g.font = 'bold 62px "PT Sans", sans-serif';
      g.fillText(String(n), cx - (nw + rw) / 2, y + 66);
      g.fillStyle = muted; g.font = '34px "PT Sans", sans-serif';
      g.fillText(rest, cx - (nw + rw) / 2 + nw, y + 66);
      g.textAlign = 'center';
      g.fillStyle = ink;
      const ls = fit(g, label, k => `${k}px "PT Sans", sans-serif`, 32, tw - 30);
      g.font = `${ls}px "PT Sans", sans-serif`;
      g.fillText(label, cx, y + 104);
    });
  }

  // The big thing.
  // Its ink is centred between the title and the lines, as big as fits.
  if (big) {
    const top = 548, bottom = 772;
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
    g.fillText(line, S / 2, sub ? 830 : 856);
  }
  if (sub) {
    g.fillStyle = muted;
    const ss = fit(g, sub, n => `${n}px "PT Sans", sans-serif`, 40, S - 220);
    g.font = `${ss}px "PT Sans", sans-serif`;
    g.fillText(sub, S / 2, 884);
  }

  foot(g, S, 982);

  return new Promise(ok => c.toBlob(ok, 'image/png'));
}

// What Eneri is, and where, in one line centred on a picture S wide (its
// baseline at y): "Eneri · learn to read Persian · behdad.org/eneri", as
// big as fits, to be read in a chat's thumbnail.
function foot(g, S, y) {
  const [accent] = palette(), ink = '#333', muted = '#776b6d';
  const parts = [
    ['Eneri', accent, k => `${50 * k}px Lalezar, sans-serif`],
    [` · ${tr('learn to read Persian')} · `, muted, k => `${38 * k}px "PT Sans", sans-serif`],
    ['behdad.org/eneri', ink, k => `bold ${40 * k}px "PT Sans", sans-serif`],
  ];
  const width = k => parts.reduce((w, [t, , f]) => { g.font = f(k); return w + g.measureText(t).width; }, 0);
  const k = Math.min(1, (S - 160) / width(1));
  let x = S / 2 - width(k) / 2;
  g.textAlign = 'left';
  for (const [t, color, f] of parts) {
    g.fillStyle = color; g.font = f(k);
    g.fillText(t, x, y);
    x += g.measureText(t).width;
  }
  g.textAlign = 'center';
}

// A picture of a scene (the wardrobe's window, with the cat in it: an SVG
// document, `w`×`h` in its units), on the page and card of card()'s
// pictures, with a line under it (whose cat it is) and Eneri's address,
// and nothing else.
export async function scene(svg, w, h, caption = '') {
  const S = 1080, pad = 90, iw = S - 2 * pad, ih = Math.round(iw * h / w), H = pad + ih + (caption ? 250 : 170);
  const c = document.createElement('canvas');
  c.width = S; c.height = H;
  const g = c.getContext('2d');
  await Promise.all([document.fonts.load('50px Lalezar', 'Eneri'), document.fonts.load('bold 40px "PT Sans"', 'behdad'), document.fonts.load('38px "PT Sans"', 'learn'), document.fonts.load('bold 54px "PT Sans"', caption)].map(p => p.catch(() => {})));
  g.fillStyle = wash(g, S, H); g.fillRect(0, 0, S, H);
  g.save();
  g.shadowColor = 'rgb(0 0 0 / 10%)'; g.shadowBlur = 40; g.shadowOffsetY = 10;
  g.fillStyle = '#fff';
  g.beginPath(); g.roundRect(44, 44, S - 88, H - 88, 48); g.fill();
  g.restore();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try { g.drawImage(await load(url), pad, pad, iw, ih); } catch { /* just the address */ }
  URL.revokeObjectURL(url);
  if (caption) {
    g.textAlign = 'center'; g.fillStyle = '#333';
    const cs = fit(g, caption, n => `bold ${n}px "PT Sans", ${EMOJI}`, 54, S - 200);
    g.font = `bold ${cs}px "PT Sans", ${EMOJI}`;
    g.fillText(caption, S / 2, pad + ih + 96);
  }
  foot(g, S, pad + ih + (caption ? 172 : 96));
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}

// Share (or, on a computer, copy) a picture made with card(); `text` goes
// with it where the share sheet takes text; what happened shows by `btn`,
// the button tapped.  Call it from the tap itself: the share sheet and the
// clipboard need the tap's permission.
export async function share(blob, text, btn) {
  const msg = `${text} ${SITE}`;
  if (copying()) {
    try {
      // (The picture as a promise, so Safari still counts it as the tap's.)
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': Promise.resolve(blob) })]);
      popAt(btn, tr('Picture copied: paste it to share'), { above: true });
    } catch {
      popAt(btn, tr('Couldn’t copy'), { above: true });
    }
    return;
  }
  try {
    const file = new File([await blob], 'eneri.png', { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: msg });
    else await navigator.share({ text: msg });
  } catch (e) {
    if (e?.name !== 'AbortError') popAt(btn, tr('Couldn’t share that'), { above: true }); // (AbortError: closed the share sheet)
  }
}
