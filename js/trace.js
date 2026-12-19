// Tracing: write a letter or word with a finger (or mouse) over a faint
// guide.  Scoring compares the drawn strokes with the glyph's pixels:
//   coverage  = how much of the glyph the strokes passed over
//   precision = how much of the drawing stayed near the glyph
// Both are forgiving; this is practice, not a test.  The drawing may be a
// little off to one side: it's scored where it fits the guide best; or
// anywhere, bigger or smaller, if its shape is right: its outline is fitted
// to the word's.  The marks (dots, hamze, madda) are left out of that, and
// each needs only a mark of the drawing nearby, on the same side of the
// line (ب's below, ن's above): a dot a little off is still a dot.

import { tr } from './i18n.js';

const FONT = '"Noto Naskh Arabic"';

export async function mountTrace(root, text, { guide = true, onResult, fitScreen = false } = {}) {
  if (text === 'ه') text = '\uFEE9'; // the round ه (see alone() in persian.js)
  root.innerHTML = `
    <div class="trace">
      <canvas class="trace-canvas"></canvas>
      <div class="row center trace-actions">
        <button class="btn clear" type="button">${tr('Clear')}</button>
        <button class="btn primary done" type="button">${tr('Done')}</button>
      </div>
    </div>`;
  const canvas = root.querySelector('canvas');
  const wide = [...text].length > 1;
  const cssW = Math.min(root.clientWidth || 360, wide ? 460 : 320);
  // fitScreen (a lesson): no taller than leaves room for Clear and Done on screen
  // (a small phone, with a long German hint above).
  const room = fitScreen ? innerHeight - (root.getBoundingClientRect().top + scrollY) - 90 : Infinity;
  const cssH = Math.max(180, Math.min(wide ? Math.round(cssW * 0.62) : cssW, room));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  const ctx = canvas.getContext('2d');

  try { await document.fonts.load(`100px ${FONT}`, text); } catch { /* use fallback */ }

  // Fit the text into the canvas.
  const W = canvas.width, H = canvas.height;
  let size = H * (wide ? 0.62 : 0.7);
  ctx.font = `${size}px ${FONT}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  let m = ctx.measureText(text);
  const fit = Math.min(1, (W * 0.86) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
    (H * 0.86) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
  size *= fit;
  const font = `${size}px ${FONT}`;
  ctx.font = font;
  m = ctx.measureText(text);
  const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  // Centre the ink box.
  const x = (W - gw) / 2 + m.actualBoundingBoxLeft;
  const y = (H - gh) / 2 + m.actualBoundingBoxAscent;
  const strokeW = Math.max(10, size * 0.085);

  function drawGlyph(c, style, extra = 0) {
    c.font = font;
    c.direction = 'rtl';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = style;
    c.strokeStyle = style;
    c.lineJoin = 'round';
    c.fillText(text, x, y);
    if (extra) { c.lineWidth = extra; c.strokeText(text, x, y); }
  }

  // Glyph masks for scoring.
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const octx = off.getContext('2d', { willReadFrequently: true });
  drawGlyph(octx, '#000');
  const glyph = octx.getImageData(0, 0, W, H).data;
  octx.clearRect(0, 0, W, H);
  drawGlyph(octx, '#000', strokeW * 2.2);
  const near = octx.getImageData(0, 0, W, H).data;

  // Where to start: Persian is written right to left, so the pen starts at
  // the top right of the rightmost piece of the word (dots ignored).  Find
  // connected pieces of ink on a coarse grid, pick the rightmost sizable
  // one, then the topmost cell in its rightmost band.
  let start = null;
  let pieces = [], firstBox = null;
  const cell = Math.max(2, Math.round(strokeW / 3));
  const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  // The connected pieces of ink (alpha > 128) on a coarse grid.
  function components(m) {
    const ink = new Uint8Array(cols * rows);
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      if (m[(y * W + x) * 4 + 3] > 128) ink[Math.floor(y / cell) * cols + Math.floor(x / cell)] = 1;
    }
    const seen = new Int32Array(cols * rows).fill(-1);
    const comps = [];
    for (let i = 0; i < ink.length; i++) {
      if (!ink[i] || seen[i] >= 0) continue;
      const comp = [], stack = [i];
      seen[i] = i;
      while (stack.length) {
        const k = stack.pop(); comp.push(k);
        const cx = k % cols, cy = (k / cols) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const n = ny * cols + nx;
          if (ink[n] && seen[n] < 0) { seen[n] = i; stack.push(n); }
        }
      }
      comps.push(comp);
    }
    return comps;
  }
  // A piece's box, in pixels: [x0, y0, x1, y1].
  const boxOf = c => {
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (const k of c) { const cx = k % cols, cy = (k / cols) | 0; x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy); }
    return [x0 * cell, y0 * cell, (x1 + 1) * cell, (y1 + 1) * cell];
  };
  // A mark (a dot or two or three, a hamze, a madda), not a letter: small,
  // and at most 3 strokes high (the smallest letter, د, is over 4 each way;
  // پ's three dots are 3.5 × 2.5, آ's madda 3.7 × 1).  k: how much bigger
  // than the guide's (a drawing, a little rougher).
  const isMark = (b, k = 1) => b[2] - b[0] <= 4 * strokeW * k && b[3] - b[1] <= 3 * strokeW * k;
  {
    let best = null;
    const comps = components(glyph);
    // Ignore small pieces (dots); of the rest, the pen starts on the one
    // that reaches furthest right (the first letter of the word).
    const biggest = Math.max(0, ...comps.map(c => c.length));
    const right = c => Math.max(...c.map(k => k % cols));
    for (const c of comps) {
      if (c.length < biggest * 0.2) continue;
      if (!best || right(c) > right(best)) best = c;
    }
    if (best) {
      // Within the rightmost band of that piece (about two stroke widths),
      // the topmost point: the ب tip in با, the top of ل's stem, ع's hook.
      const band = right(best) - Math.ceil((strokeW * 2.2) / cell);
      let pick = best[0], score = -Infinity;
      for (const k of best) {
        if (k % cols < band) continue;
        const sc = -((k / cols) | 0) * 10 + (k % cols);
        if (sc > score) { score = sc; pick = k; }
      }
      start = [((pick % cols) + 0.5) * cell, (((pick / cols) | 0) + 0.5) * cell];
      // The first letter is that piece and whatever's above or below it
      // (آ's madda, drawn after the stem but reaching further right: the
      // stem was taken for the wrong place to start).
      const left = c => Math.min(...c.map(k => k % cols));
      const letter = comps.filter(c => c.length >= biggest * 0.2 && left(c) <= right(best) && right(c) >= left(best)).flat();
      const xs = letter.map(k => k % cols), ys = letter.map(k => (k / cols) | 0);
      firstBox = [Math.min(...xs) * cell, Math.min(...ys) * cell, (Math.max(...xs) + 1) * cell, (Math.max(...ys) + 1) * cell];
    }
    const big = comps.find(c => c.length === biggest);
    pieces = comps.map(c => ({ cells: c, box: boxOf(c), dot: c !== big && isMark(boxOf(c)) }));
  }
  // The guide's marks, in clusters (ت's two dots, apart on the grid, are
  // one), each above or below the line; and the letters' ink without them.
  const marks = [];
  for (const p of pieces.filter(p => p.dot)) {
    const m = marks.find(m => p.box[0] <= m.box[2] + strokeW && p.box[2] >= m.box[0] - strokeW && p.box[1] <= m.box[3] + strokeW && p.box[3] >= m.box[1] - strokeW);
    if (m) { m.cells.push(...p.cells); m.box = [Math.min(m.box[0], p.box[0]), Math.min(m.box[1], p.box[1]), Math.max(m.box[2], p.box[2]), Math.max(m.box[3], p.box[3])]; }
    else marks.push({ cells: [...p.cells], box: [...p.box] });
  }
  // (Above or below: more than a stroke from the line; on it, as ج's dot
  // can be, either side will do.)
  for (const m of marks) { const c = (m.box[1] + m.box[3]) / 2; m.side = c < y - strokeW ? -1 : c > y + strokeW ? 1 : 0; m.flat = m.box[2] - m.box[0] >= 2 * (m.box[3] - m.box[1]); }
  const letters = pieces.filter(p => !p.dot);
  const bodyBox = letters.length && [Math.min(...letters.map(p => p.box[0])), Math.min(...letters.map(p => p.box[1])), Math.max(...letters.map(p => p.box[2])), Math.max(...letters.map(p => p.box[3]))];
  const body = new Uint8Array(W * H); // (the letters' ink: what coverage counts)
  {
    const markCell = new Uint8Array(cols * rows);
    for (const m of marks) for (const k of m.cells) markCell[k] = 1;
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      if (glyph[(yy * W + xx) * 4 + 3] > 128 && !markCell[Math.floor(yy / cell) * cols + Math.floor(xx / cell)]) body[yy * W + xx] = 1;
    }
  }

  const strokes = [];
  let cur = null;

  function paint(feedback) {
    ctx.clearRect(0, 0, W, H);
    // The guides in the player's color (css --trace-line, --trace-glyph).
    const cs = getComputedStyle(canvas), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    // Baseline guide.
    ctx.strokeStyle = v('--trace-line', '#ead3d3');
    ctx.lineWidth = Math.max(1, dpr);
    ctx.setLineDash([6 * dpr, 6 * dpr]);
    ctx.beginPath(); ctx.moveTo(W * 0.04, y); ctx.lineTo(W * 0.96, y); ctx.stroke();
    ctx.setLineDash([]);
    if (guide || feedback) drawGlyph(ctx, v('--trace-glyph', '#f4dede'));
    // No start dot: where the pen starts depends on the letter (ف from its
    // head, ج from the left end of its top stroke, ...), and a rule of thumb
    // got some wrong.  Better none than a wrong one.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = feedback === 'bad' ? '#c84e4e' : feedback === 'good' ? '#3f8f4e' : '#333'; // the writing is what's marked
    drawStrokes(ctx);
  }

  // Each stroke, with a round blob where it starts: a tap is a dot.  (A
  // near-zero-length line with round caps, the obvious way, shows nothing
  // in Safari, so a tapped dot neither showed nor counted.)
  function drawStrokes(c, list = strokes) {
    c.fillStyle = c.strokeStyle;
    for (const s of list) {
      c.beginPath();
      c.arc(s[0][0], s[0][1], c.lineWidth / 2, 0, Math.PI * 2);
      c.fill();
      if (s.length < 2) continue;
      c.beginPath();
      s.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.stroke();
    }
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)];
  }
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    cur = [pos(e)];
    strokes.push(cur);
    paint();
  });
  canvas.addEventListener('pointermove', e => {
    if (!cur) return;
    e.preventDefault();
    cur.push(pos(e));
    paint();
  });
  const end = () => { cur = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  // The score, with the drawing slid by (dx, dy) over the guide: a good
  // trace a little off to one side (a finger hides what it's on) counts
  // where it fits best, within SLIDE (never more: it's still the guide
  // that's traced), but then it must fit closely (BAR_SLID): slid, a rough
  // V found a place on ب.  Failing that, the drawing's letters fitted to
  // the guide's, box to box (no more than 1.6 times bigger or smaller,
  // each way), and slid again: the right shape, anywhere.
  const SLIDE = strokeW * 2.5, NEAR_MARK = strokeW * 4;
  const BAR = { coverage: 0.6, precision: 0.65 }, BAR_SLID = { coverage: 0.8, precision: 0.8 };
  const passes = s => s.coverage >= s.bar.coverage && s.precision >= s.bar.precision && !s.missingLetters && !s.missingDots && s.startOk;
  const len = st => st.reduce((sum, pt, i) => i ? sum + Math.hypot(pt[0] - st[i - 1][0], pt[1] - st[i - 1][1]) : 0, 0);
  const canvasOf = () => { const d = document.createElement('canvas'); d.width = W; d.height = H; const c = d.getContext('2d', { willReadFrequently: true }); c.lineCap = 'round'; c.lineJoin = 'round'; return c; };

  // The drawing's own pieces: its letters and its marks (small, as the
  // guide's are, for the drawing's size).  Each stroke is in one piece.
  function split() {
    const c = canvasOf();
    c.lineWidth = strokeW;
    drawStrokes(c);
    const comps = components(c.getImageData(0, 0, W, H).data).map(cells => ({ cells, box: boxOf(cells) }));
    if (!comps.length) return null;
    const all = [Math.min(...comps.map(p => p.box[0])), Math.min(...comps.map(p => p.box[1])), Math.max(...comps.map(p => p.box[2])), Math.max(...comps.map(p => p.box[3]))];
    const gAll = [Math.min(...pieces.map(p => p.box[0])), Math.min(...pieces.map(p => p.box[1])), Math.max(...pieces.map(p => p.box[2])), Math.max(...pieces.map(p => p.box[3]))];
    const k = Math.min(1.6, Math.max(0.6, (all[3] - all[1]) / (gAll[3] - gAll[1])));
    const big = comps.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
    for (const p of comps) p.mark = p !== big && isMark(p.box, k * 1.15);
    const owner = new Int32Array(cols * rows).fill(-1);
    comps.forEach((p, i) => { for (const q of p.cells) owner[q] = i; });
    const of = st => {
      const [px, py] = st[0], cx = Math.min(cols - 1, Math.max(0, Math.floor(px / cell))), cy = Math.min(rows - 1, Math.max(0, Math.floor(py / cell)));
      return comps[owner[cy * cols + cx]] ?? big;
    };
    const lettersDrawn = comps.filter(p => !p.mark);
    return {
      comps, body: strokes.filter(st => !of(st).mark), markComps: comps.filter(p => p.mark), all, gAll,
      box: [Math.min(...lettersDrawn.map(p => p.box[0])), Math.min(...lettersDrawn.map(p => p.box[1])), Math.max(...lettersDrawn.map(p => p.box[2])), Math.max(...lettersDrawn.map(p => p.box[3]))],
    };
  }

  // The drawing scored with its letters moved by `fit` (null: as drawn),
  // then slid where they fit best.
  function scoreWith(d, fit, slide) {
    const tf = fit ? ([px, py]) => [(px - fit.from[0]) * fit.sx + fit.to[0], (py - fit.from[1]) * fit.sy + fit.to[1]] : p => p;
    const bodyStrokes = d.body.map(st => st.map(tf));
    const c = canvasOf();
    // Drawn strokes, thick, for coverage of the glyph.
    c.lineWidth = strokeW * 2.4;
    drawStrokes(c, bodyStrokes);
    const thick = c.getImageData(0, 0, W, H).data;
    c.clearRect(0, 0, W, H);
    c.lineWidth = strokeW;
    drawStrokes(c, bodyStrokes);
    const thin = c.getImageData(0, 0, W, H).data;
    // The drawing at (x, y), slid by (dx, dy): what was drawn at (x - dx, y - dy).
    const at = (m, x, y, dx, dy) => { const sx = x - dx, sy = y - dy; return sx >= 0 && sy >= 0 && sx < W && sy < H ? m[(sy * W + sx) * 4 + 3] : 0; };
    const measure = (dx, dy, step) => {
      let g = 0, gc = 0, t = 0, tn = 0;
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
        const i = y * W + x;
        if (body[i]) { g++; if (at(thick, x, y, dx, dy) > 0) gc++; }
        if (at(thin, x, y, dx, dy) > 128) { t++; if (near[i * 4 + 3] > 0) tn++; }
      }
      return { coverage: g ? gc / g : 0, precision: t ? tn / t : 0, ink: t };
    };
    // Where it fits best: coarsely (every 4th pixel, steps of a third of a
    // stroke), then that shift scored in full.
    let best = [0, 0], bestFit = -1;
    const stepS = Math.max(2, Math.round(strokeW / 3)), n = Math.floor(SLIDE / stepS);
    const here = measure(0, 0, 2), fits = (m, bar) => m.coverage >= bar.coverage && m.precision >= bar.precision;
    if (slide && !fits(here, fit ? BAR_SLID : BAR)) for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const dx = i * stepS, dy = j * stepS;
      if (Math.hypot(dx, dy) > SLIDE) continue;
      // (Both, and of equals, the shortest slide: in place, if it fits there.)
      const m = measure(dx, dy, 4), f = m.coverage + m.precision - 0.02 * Math.hypot(dx, dy) / SLIDE;
      if (f > bestFit) { bestFit = f; best = [dx, dy]; }
    }
    const [dx, dy] = best;
    const { coverage, precision, ink } = dx || dy ? measure(dx, dy, 2) : here;
    const bar = dx || dy || fit ? BAR_SLID : BAR;
    const move = p => { const [a, b] = tf(p); return [a + dx, b + dy]; };
    // Every letter of the word must be traced.
    const covered = cells => cells.filter(k => {
      const px = Math.min(W - 1, Math.round(((k % cols) + 0.5) * cell)), py = Math.min(H - 1, Math.round((((k / cols) | 0) + 0.5) * cell));
      return at(thick, px, py, dx, dy) > 0;
    }).length / cells.length;
    const missingLetters = letters.filter(p => covered(p.cells) < 0.45).length;
    // And every mark: a mark of the drawing near it (each its own), on the
    // same side of the line; or traced over, as a letter is (a dot joined
    // to its letter; a madda drawn long, with the alef).  Fitted whole
    // (marks and all), only a madda may be: ب's bowl, squashed onto the
    // whole box, isn't its dot.
    const drawn = d.markComps.map(p => { const [a, b] = move([(p.box[0] + p.box[2]) / 2, (p.box[1] + p.box[3]) / 2]); return { x: a, y: b, used: false }; });
    const gap = (m, q) => Math.hypot(Math.max(m.box[0] - q.x, 0, q.x - m.box[2]), Math.max(m.box[1] - q.y, 0, q.y - m.box[3]));
    const pairs = [];
    const sideOk = (m, q) => !m.side || (m.side < 0 ? q.y < y + strokeW / 2 : q.y > y - strokeW / 2);
    marks.forEach((m, i) => drawn.forEach((q, j) => { if (sideOk(m, q) && gap(m, q) <= NEAR_MARK) pairs.push([gap(m, q), i, j]); }));
    pairs.sort((a, b) => a[0] - b[0]);
    const got = new Set();
    for (const [, i, j] of pairs) if (!got.has(i) && !drawn[j].used) { got.add(i); drawn[j].used = true; }
    const missingDots = marks.filter((m, i) => !got.has(i) && !((!fit?.whole || m.flat) && covered(m.cells) >= 0.3)).length;
    // Persian is written right to left: the first stroke starts on the
    // first (rightmost) piece of the word.
    let startOk = true;
    // The first real stroke (an accidental tap doesn't count).
    const first = strokes.find(st => len(st) >= strokeW) ?? strokes[0];
    if (firstBox && first) {
      const [sx, sy] = move(first[0]), m = strokeW * 1.5;
      startOk = sx >= firstBox[0] - m && sx <= firstBox[2] + m && sy >= firstBox[1] - m && sy <= firstBox[3] + m;
    }
    return {
      coverage, precision, ink, bar, shift: [dx / strokeW, dy / strokeW], // (the shift in strokes, for tests)
      fitted: !!fit, missingLetters, missingDots, startOk,
    };
  }

  function score({ slide = true } = {}) {
    const d = split();
    if (!d) return { coverage: 0, precision: 0, ink: 0, bar: BAR, shift: [0, 0], fitted: false, missingLetters: letters.length, missingDots: marks.length, startOk: true };
    const asDrawn = scoreWith(d, null, slide);
    if (passes(asDrawn) || !slide || !bodyBox || !d.body.length) return asDrawn;
    // Box to box: the letters' (a stray dot doesn't stretch it); or, should
    // a mark have been drawn as big as a letter (a madda, long), all of it.
    const clamp = v => Math.min(1.6, Math.max(1 / 1.6, v));
    const fitOf = (a, b) => ({
      from: [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2], to: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2],
      sx: clamp((b[2] - b[0]) / Math.max(1, a[2] - a[0])), sy: clamp((b[3] - b[1]) / Math.max(1, a[3] - a[1])),
    });
    for (const fit of [fitOf(d.box, bodyBox), { ...fitOf(d.all, d.gAll), whole: true }]) {
      const fitted = scoreWith(d, fit, slide);
      if (passes(fitted)) return fitted;
    }
    return asDrawn;
  }

  root.querySelector('.clear').onclick = () => { strokes.length = 0; paint(); };
  root.querySelector('.done').onclick = () => {
    if (!strokes.length) return;
    const s = score();
    const ok = passes(s);
    s.message = ok ? null
      : s.precision < s.bar.precision ? tr('Stay on the letters')
      : !s.startOk && guide ? tr('Persian starts on the right: begin with the rightmost letter')
      : s.missingLetters ? tr('You missed a part of it')
      : s.missingDots ? tr('Don’t forget the dots!')
      : s.coverage < s.bar.coverage ? tr('Trace over all of it')
      : tr('Persian starts on the right');
    paint(ok ? 'good' : 'bad');
    onResult?.(ok, s);
  };
  paint();
  return root._trace = {
    reset() { strokes.length = 0; paint(); },
    // For tests: fill strokes from the glyph's own pixels (a "perfect"
    // tracing), or from an arbitrary list of points.
    _debug: {
      score, strokes, W, H, strokeW, pieces: () => pieces, cell, cols,
      perfect() {
        strokes.length = 0;
        const step = Math.max(2, Math.round(strokeW / 2));
        for (let yy = 0; yy < H; yy += step) {
          for (let xx = 0; xx < W; xx += step) {
            if (glyph[(yy * W + xx) * 4 + 3] > 128) strokes.push([[xx, yy]]);
          }
        }
        paint();
        return score();
      },
      // A finger-like tracing: dabs along the middle of each horizontal and
      // vertical run of ink, right to left.
      centerline() {
        strokes.length = 0;
        const step = Math.max(2, Math.round(strokeW / 2));
        const pts = [];
        for (let yy = 0; yy < H; yy += step) {
          let run = -1;
          for (let xx = 0; xx <= W; xx++) {
            const on = xx < W && glyph[(yy * W + xx) * 4 + 3] > 128;
            if (on && run < 0) run = xx;
            if (!on && run >= 0) { pts.push([(run + xx - 1) / 2, yy]); run = -1; }
          }
        }
        for (let xx = 0; xx < W; xx += step) {
          let run = -1;
          for (let yy = 0; yy <= H; yy++) {
            const on = yy < H && glyph[(yy * W + xx) * 4 + 3] > 128;
            if (on && run < 0) run = yy;
            if (!on && run >= 0) { pts.push([xx, (run + yy - 1) / 2]); run = -1; }
          }
        }
        pts.sort((a, b) => b[0] - a[0]);
        if (start) pts.unshift(start);
        for (const pt of pts) strokes.push([pt]);
        paint();
        return score();
      },
      scribble(points) { strokes.length = 0; strokes.push(points.map(([a, b]) => [a * W, b * H])); paint(); return score(); },
      // The strokes as they are, moved by (kx, ky) stroke widths: a trace
      // drawn off to one side.
      slide(kx, ky) { for (const st of strokes) for (const pt of st) { pt[0] += kx * strokeW; pt[1] += ky * strokeW; } paint(); return score(); },
    },
  };
}
