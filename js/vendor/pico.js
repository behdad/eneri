// pico.js, a tiny face finder: a port to an ES module of
// https://github.com/tehnokv/picojs (MIT; Nenad Markus and contributors),
// with its cascade, vendor/facefinder, from https://github.com/nenadmarkus/pico
// (MIT).  Only what Eneri uses; the logic is unchanged.

// The cascade file → classify(r, c, s, pixels, ldim): a score, or -1.
export function unpackCascade(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 8; // version, and data from the learning
  const tdepth = dv.getInt32(p, true); p += 4;
  const ntrees = dv.getInt32(p, true); p += 4;
  const pow2 = 2 ** tdepth;
  const tcodes = new Int8Array(ntrees * 4 * pow2), tpreds = new Float32Array(ntrees * pow2), thresh = new Float32Array(ntrees);
  for (let t = 0; t < ntrees; t++) {
    tcodes.set(new Int8Array(bytes.buffer, bytes.byteOffset + p, 4 * pow2 - 4), t * 4 * pow2 + 4);
    p += 4 * pow2 - 4;
    for (let i = 0; i < pow2; i++) { tpreds[t * pow2 + i] = dv.getFloat32(p, true); p += 4; }
    thresh[t] = dv.getFloat32(p, true); p += 4;
  }
  return (r, c, s, pixels, ldim) => {
    r *= 256; c *= 256;
    let root = 0, o = 0;
    for (let i = 0; i < ntrees; i++) {
      let idx = 1;
      for (let j = 0; j < tdepth; j++) {
        idx = 2 * idx + (pixels[((r + tcodes[root + 4 * idx] * s) >> 8) * ldim + ((c + tcodes[root + 4 * idx + 1] * s) >> 8)]
          <= pixels[((r + tcodes[root + 4 * idx + 2] * s) >> 8) * ldim + ((c + tcodes[root + 4 * idx + 3] * s) >> 8)]);
      }
      o += tpreds[pow2 * i + idx - pow2];
      if (o <= thresh[i]) return -1;
      root += 4 * pow2;
    }
    return o - thresh[ntrees - 1];
  };
}

// Every window, at every scale, that looks like a face: [row, col, size, score].
export function runCascade({ pixels, nrows, ncols, ldim }, classify, { shiftfactor, minsize, maxsize, scalefactor }) {
  const dets = [];
  for (let scale = minsize; scale <= maxsize; scale *= scalefactor) {
    const step = Math.max(shiftfactor * scale, 1) >> 0, offset = (scale / 2 + 1) >> 0;
    for (let r = offset; r <= nrows - offset; r += step) {
      for (let c = offset; c <= ncols - offset; c += step) {
        const q = classify(r, c, scale, pixels, ldim);
        if (q > 0) dets.push([r, c, scale, q]);
      }
    }
  }
  return dets;
}

// Overlapping windows merged into one each (non-maximum suppression).
export function clusterDetections(dets, iou) {
  dets = [...dets].sort((a, b) => b[3] - a[3]);
  const overlap = ([r1, c1, s1], [r2, c2, s2]) => {
    const or = Math.max(0, Math.min(r1 + s1 / 2, r2 + s2 / 2) - Math.max(r1 - s1 / 2, r2 - s2 / 2));
    const oc = Math.max(0, Math.min(c1 + s1 / 2, c2 + s2 / 2) - Math.max(c1 - s1 / 2, c2 - s2 / 2));
    return or * oc / (s1 * s1 + s2 * s2 - or * oc);
  };
  const used = new Array(dets.length).fill(false), out = [];
  for (let i = 0; i < dets.length; i++) {
    if (used[i]) continue;
    let r = 0, c = 0, s = 0, q = 0, n = 0;
    for (let j = i; j < dets.length; j++) {
      if (overlap(dets[i], dets[j]) > iou) { used[j] = true; r += dets[j][0]; c += dets[j][1]; s += dets[j][2]; q += dets[j][3]; n++; }
    }
    out.push([r / n, c / n, s / n, q]);
  }
  return out;
}
