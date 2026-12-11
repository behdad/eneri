// Where's the face?  For the photobooth's cat ears: finds the biggest clear
// face in the middle square of a picture or a video frame, with pico.js
// (js/vendor/pico.js; its 234KB cascade loads the first time it's needed).
// Everything runs on the device.  → { x, y, s } as fractions of the
// square (the face's middle, and its size), or null.
import { unpackCascade, runCascade, clusterDetections } from './vendor/pico.js?v=148744d3b7';

const N = 200; // the square is looked at this big
let classify = null, loading = null;
export function loadFaceFinder() {
  loading ??= fetch(new URL('./vendor/facefinder', import.meta.url))
    .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no cascade'))))
    .then(b => { classify = unpackCascade(new Uint8Array(b)); })
    .catch(() => { loading = null; });
  return loading;
}

const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
let cv = null;
export function findFace(src, w, h, { mirror = false, min = 20 } = {}) {
  if (!classify || !w || !h) return null;
  cv ??= canvas();
  const g = cv.getContext('2d', { willReadFrequently: true }), side = Math.min(w, h);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (mirror) { g.translate(N, 0); g.scale(-1, 1); }
  g.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, N, N);
  const rgba = g.getImageData(0, 0, N, N).data, gray = new Uint8Array(N * N);
  for (let i = 0; i < gray.length; i++) gray[i] = (2 * rgba[4 * i] + 7 * rgba[4 * i + 1] + rgba[4 * i + 2]) / 10;
  const dets = clusterDetections(runCascade({ pixels: gray, nrows: N, ncols: N, ldim: N }, classify,
    { shiftfactor: 0.1, minsize: 40, maxsize: N, scalefactor: 1.1 }), 0.2);
  const best = dets.filter(d => d[3] > min).sort((a, b) => b[2] * Math.min(1, b[3] / 50) - a[2] * Math.min(1, a[3] / 50))[0];
  return best ? { x: best[1] / N, y: best[0] / N, s: best[2] / N, q: best[3] } : null;
}

// The ears' box (fractions of the square; the ears' bases are 27% down it,
// their tips 5%) for a face: on top of the head, about as wide as it, and
// low enough that the tips stay in the picture (a close-up's head reaches
// the edge).  No face: the whole square, as before.
export function earsBox(face) {
  if (!face) return { left: 0, top: 0, k: 1 };
  const k = Math.max(0.35, Math.min(1, face.s * 1.7));
  const top = Math.max(face.y - face.s * 0.4 - 0.27 * k, 0.03 - 0.05 * k);
  return { left: face.x - 0.5 * k, top, k };
}
