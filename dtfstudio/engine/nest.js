/* DTFStudio – Gang-Sheet / Nesting.
   Modus "schnell": MaxRects (Best-Short-Side-Fit) mit Drehung 0/90°, mehrere Sortierungen, kürzestes Ergebnis gewinnt.
   Modus "kontur": Raster-Nesting nach echter Form (Alphamaske, Zellen in mm) – unten links zuerst.
   Maße in mm. items: [{id, w, h, qty, mask?:{cols,rows,cell,data:Uint8Array}, allowRotate}] */
(function (root) {
  'use strict';

  function maxRects(width, items, gap, rotate) {
    // Teile mit Abstand aufblasen; Rolle: Höhe "unendlich"
    const H = 1e7;
    let free = [{ x: 0, y: 0, w: width + gap, h: H }];
    const placed = [];
    for (const it of items) {
      const cands = [[it.w + gap, it.h + gap, false]];
      if (rotate && it.allowRotate !== false && it.w !== it.h) cands.push([it.h + gap, it.w + gap, true]);
      let best = null;
      for (const f of free) for (const [w, h, rot] of cands) {
        if (w <= f.w + 1e-9 && h <= f.h + 1e-9) {
          // Bevorzugt: möglichst weit oben (kurze Rolle), dann links
          const score = f.y + h, tie = f.x;
          if (!best || score < best.score - 1e-9 || (Math.abs(score - best.score) < 1e-9 && tie < best.tie)) best = { x: f.x, y: f.y, w, h, rot, score, tie };
        }
      }
      if (!best) return null;
      placed.push({ id: it.id, x: best.x, y: best.y, rot: best.rot });
      // Freie Rechtecke aufteilen
      const r = best, nf = [];
      for (const f of free) {
        if (r.x >= f.x + f.w || r.x + r.w <= f.x || r.y >= f.y + f.h || r.y + r.h <= f.y) { nf.push(f); continue; }
        if (r.x > f.x) nf.push({ x: f.x, y: f.y, w: r.x - f.x, h: f.h });
        if (r.x + r.w < f.x + f.w) nf.push({ x: r.x + r.w, y: f.y, w: f.x + f.w - r.x - r.w, h: f.h });
        if (r.y > f.y) nf.push({ x: f.x, y: f.y, w: f.w, h: r.y - f.y });
        if (r.y + r.h < f.y + f.h) nf.push({ x: f.x, y: r.y + r.h, w: f.w, h: f.y + f.h - r.y - r.h });
      }
      // Enthaltene entfernen
      free = nf.filter((a, i) => !nf.some((b, j) => j !== i && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h)));
    }
    return placed;
  }

  function expand(items) {
    const out = [];
    for (const it of items) for (let q = 0; q < (it.qty || 1); q++) out.push(Object.assign({}, it, { id: it.id, copy: q }));
    return out;
  }

  function lengthOf(placed, list, gap) {
    let L = 0;
    placed.forEach((p, i) => { const it = list[i]; L = Math.max(L, p.y + (p.rot ? it.w : it.h)); });
    return L;
  }

  /* Schnellmodus */
  function nestRects(sheetW, items, opt = {}) {
    const gap = opt.gap ?? 3, rotate = opt.rotate !== false;
    const list = expand(items);
    const sorts = [
      (a, b) => b.h - a.h, (a, b) => b.w * b.h - a.w * a.h, (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h), (a, b) => b.w - a.w,
    ];
    let best = null;
    for (const s of sorts) {
      const l = list.slice().sort(s);
      const pl = maxRects(sheetW, l, gap, rotate);
      if (!pl) continue;
      const L = lengthOf(pl, l, gap);
      if (!best || L < best.length) best = { length: L, placed: pl.map((p, i) => Object.assign(p, { copy: l[i].copy, w: l[i].w, h: l[i].h })) };
    }
    return best;
  }

  /* Konturmodus (Raster). Jede Maske: Zellen von `cell` mm, 1 = belegt (bereits um gap/2 aufgeblasen) */
  function rotMask(m, rot) {
    if (!rot) return m;
    const { cols, rows, data } = m, out = new Uint8Array(cols * rows);
    // 90° im Uhrzeigersinn: neue Breite = rows
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) out[x * rows + (rows - 1 - y)] = data[y * cols + x];
    return { cols: rows, rows: cols, data: out };
  }

  function nestShapes(sheetW, items, opt = {}) {
    const cell = opt.cell || 2, gap = opt.gap ?? 3;
    const W = Math.floor(sheetW / cell);
    const list = expand(items).sort((a, b) => b.w * b.h - a.w * a.h);
    let rowsCap = 256, grid = new Uint8Array(W * rowsCap);
    const grow = (need) => { if (need <= rowsCap) return; let n = rowsCap; while (n < need) n *= 2; const g = new Uint8Array(W * n); g.set(grid); grid = g; rowsCap = n; };
    const fits = (m, px, py) => {
      for (let y = 0; y < m.rows; y++) { const gr = (py + y) * W + px, mr = y * m.cols; for (let x = 0; x < m.cols; x++) if (m.data[mr + x] && grid[gr + x]) return false; }
      return true;
    };
    const placed = [];
    let maxRow = 0;
    for (const it of list) {
      const base = it.mask || { cols: Math.ceil((it.w + gap) / cell), rows: Math.ceil((it.h + gap) / cell), data: null };
      if (!base.data) base.data = new Uint8Array(base.cols * base.rows).fill(1);
      const rots = (opt.rotate !== false && it.allowRotate !== false) ? [0, 1] : [0];
      let best = null;
      for (const r of rots) {
        const m = rotMask(base, r);
        if (m.cols > W) continue;
        grow(maxRow + m.rows + 1);
        // Unten-links-Strategie: kleinste Endzeile, dann kleinste Spalte
        for (let py = 0; py <= maxRow; py++) {
          if (best && py + m.rows >= best.score) break;
          for (let px = 0; px + m.cols <= W; px++) if (fits(m, px, py)) {
            const score = py + m.rows;
            if (!best || score < best.score) best = { px, py, r, m, score };
            break;
          }
        }
      }
      if (!best) return null;
      const { m, px, py } = best;
      for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) if (m.data[y * m.cols + x]) grid[(py + y) * W + px + x] = 1;
      maxRow = Math.max(maxRow, py + m.rows);
      placed.push({ id: it.id, copy: it.copy, x: px * cell, y: py * cell, rot: !!best.r, w: it.w, h: it.h });
    }
    return { length: maxRow * cell, placed };
  }

  /* Maske aus Alpha erzeugen (Zellen in mm, aufgeblasen um gap/2) */
  function maskFromAlpha(rgba, w, h, widthMm, heightMm, cell, gap) {
    const pad = Math.ceil(gap / 2 / cell);
    const cols = Math.ceil(widthMm / cell) + pad * 2, rows = Math.ceil(heightMm / cell) + pad * 2;
    const core = new Uint8Array(cols * rows);
    const sx = w / widthMm * cell, sy = h / heightMm * cell;
    for (let cy = 0; cy < rows - pad * 2; cy++) for (let cx = 0; cx < cols - pad * 2; cx++) {
      const x0 = Math.floor(cx * sx), x1 = Math.min(w, Math.ceil((cx + 1) * sx)), y0 = Math.floor(cy * sy), y1 = Math.min(h, Math.ceil((cy + 1) * sy));
      let hit = 0;
      for (let y = y0; y < y1 && !hit; y++) for (let x = x0; x < x1; x++) if (rgba[(y * w + x) * 4 + 3] > 8) { hit = 1; break; }
      core[(cy + pad) * cols + cx + pad] = hit;
    }
    // aufblasen
    const out = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (core[y * cols + x])
      for (let dy = -pad; dy <= pad; dy++) for (let dx = -pad; dx <= pad; dx++) {
        const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < rows && xx >= 0 && xx < cols) out[yy * cols + xx] = 1;
      }
    return { cols, rows, cell, data: out, pad };
  }

  const api = { nestRects, nestShapes, maskFromAlpha };
  root.DTF = root.DTF || {}; root.DTF.nest = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
