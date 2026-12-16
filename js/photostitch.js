/* PhotoStitch: Foto -> Stichreihen. Jede Reihe ist ein Zickzack, dessen Ausschlag der Dunkelheit des Bildes folgt
   (dunkel = breiter, dicht deckender Zickzack, hell = schmale Linie, ganz hell = keine Stiche).
   Ergebnis: Stichliste in mm {x, y, j} – j = 1 Sprung über helle Stellen. */
(function (g) {
  const HW = (g.HW = g.HW || {});

  /**
   * img: ImageData des Bildes, box: {x, y, w, h} in mm (wo das Bild liegt)
   * o: {row (Reihenabstand mm), pitch (Einstichabstand mm), angle (Grad), gamma, contrast, invert, minDark}
   */
  // Mehrfarbig: Hauptfarben des Fotos (k-Means), je Farbe eine Lage Zickzackreihen. Ausschlag = Anteil dieser
  // Farbe an der Stelle (weiche Zuordnung), die Reihen der Farben liegen versetzt zwischeneinander.
  // o: wie stitches, dazu colors (2–8), fabric ('#rrggbb', Farbe des Stoffs: diese Farbe wird nicht gestickt), sharp
  function layers(img, box, o = {}) {
    const k = Math.max(2, Math.min(8, o.colors || 4));
    const W = img.width, H = img.height, D = img.data;
    // Stichprobe der Pixel (deckende)
    const px = [];
    const stepS = Math.max(1, Math.floor(Math.sqrt((W * H) / 6000)));
    for (let y = 0; y < H; y += stepS) for (let x = 0; x < W; x += stepS) {
      const i = (y * W + x) * 4;
      if (D[i + 3] > 128) px.push([D[i], D[i + 1], D[i + 2]]);
    }
    if (!px.length) return { colors: [], layers: [] };
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    // Start: Stoff-/Hellste Farbe zuerst, dann jeweils der am weitesten entfernte Punkt (deterministisch)
    const fab = o.fabric ? [parseInt(o.fabric.slice(1, 3), 16), parseInt(o.fabric.slice(3, 5), 16), parseInt(o.fabric.slice(5, 7), 16)] : [255, 255, 255];
    const C = [fab.slice()];
    while (C.length < k) {
      let best = px[0], bd = -1;
      for (const p of px) { let m = Infinity; for (const c of C) m = Math.min(m, d2(p, c)); if (m > bd) { bd = m; best = p; } }
      C.push(best.slice());
    }
    for (let it = 0; it < 12; it++) {
      const sum = C.map(() => [0, 0, 0, 0]);
      for (const p of px) { let bi = 0, bd = Infinity; C.forEach((c, i) => { const d = d2(p, c); if (d < bd) { bd = d; bi = i; } }); const s2 = sum[bi]; s2[0] += p[0]; s2[1] += p[1]; s2[2] += p[2]; s2[3]++; }
      // Stofffarbe bleibt fest (sie wird ausgespart); die anderen wandern zum Mittel ihrer Pixel
      sum.forEach((s2, i) => { if (i > 0 && s2[3]) C[i] = [s2[0] / s2[3], s2[1] / s2[3], s2[2] / s2[3]]; });
    }
    // weiche Zuordnung: Anteil je Farbe
    const sharp = o.sharp || 3;
    const sig = (() => { let m = Infinity; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) m = Math.min(m, d2(C[i], C[j])); return Math.max(400, m / sharp); })();
    const sample = (u, v) => {
      if (u < 0 || v < 0 || u >= W - 1 || v >= H - 1) return null;
      const i = (Math.floor(v) * W + Math.floor(u)) * 4;
      if (D[i + 3] < 128) return null;
      return [D[i], D[i + 1], D[i + 2]];
    };
    const share = (x, y, ci) => {
      const q = sample(((x - box.x) / box.w) * W, ((y - box.y) / box.h) * H);
      if (!q) return 0;
      let tot = 0, mine = 0;
      C.forEach((c, i) => { const w = Math.exp(-d2(q, c) / sig); tot += w; if (i === ci) mine = w; });
      return tot ? mine / tot : 0;
    };
    // Reihenfolge: hell nach dunkel (dunkle Garne liegen oben und zeichnen die Konturen)
    const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
    const idx = C.map((c, i) => i).filter((i) => i > 0 || o.stitchFabric).sort((a, b) => lum(C[b]) - lum(C[a]));
    const n = idx.length;
    const out = idx.map((ci, li) => ({
      hex: '#' + C[ci].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''),
      stitches: rows(box, { ...o, offset: ((li + 0.5) / n) * (o.row || 1.2) }, (x, y) => {
        const s2 = share(x, y, ci);
        return Math.max(0, Math.min(1, (s2 - 0.15) / 0.75));
      }),
    })).filter((l) => l.stitches.length > 10);
    return { colors: out.map((l) => l.hex), layers: out };
  }

  // Zickzackreihen über das Bild; val(x, y) = 0..1 Ausschlag
  function rows(box, o, val) {
    const row = Math.max(0.5, o.row || 1.0), pitch = Math.max(0.25, o.pitch || 0.4);
    const ang = ((o.angle || 0) * Math.PI) / 180, ca = Math.cos(ang), sa = Math.sin(ang);
    const minDark = o.minDark ?? 0.1;
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const R = Math.hypot(box.w, box.h) / 2 + row;
    const toW = (u, v) => ({ x: cx + u * ca - v * sa, y: cy + u * sa + v * ca });
    const out = [];
    let rowIdx = 0;
    for (let v = -R + (o.offset || 0); v <= R; v += row, rowIdx++) {
      const us = [];
      for (let u = -R; u <= R; u += pitch) us.push(u);
      if (rowIdx % 2) us.reverse();
      let pen = false, k = 0, gapLen = 0;
      for (const u of us) {
        const c = toW(u, v);
        const d = val(c.x, c.y);
        if (d < minDark) { if (pen) gapLen += pitch; if (gapLen > 1.2) pen = false; continue; }
        gapLen = 0;
        const amp = (row / 2) * Math.min(1, d) * 0.95;
        const side = k++ % 2 ? 1 : -1;
        const q = toW(u, v + side * Math.max(0.05, amp));
        out.push({ x: q.x, y: q.y, j: pen ? 0 : 1 });
        pen = true;
      }
    }
    if (out.length) out[0].j = 0;
    return out;
  }

  function stitches(img, box, o = {}) {
    const row = Math.max(0.5, o.row || 1.0), pitch = Math.max(0.25, o.pitch || 0.4);
    const ang = ((o.angle || 0) * Math.PI) / 180, ca = Math.cos(ang), sa = Math.sin(ang);
    const gamma = o.gamma || 1, contrast = o.contrast ?? 1.2, minDark = o.minDark ?? 0.1;
    const W = img.width, H = img.height, D = img.data;
    // Dunkelheit 0..1 an einer Stelle (mm); außerhalb des Bildes 0
    const dark = (x, y) => {
      const u = ((x - box.x) / box.w) * W, v = ((y - box.y) / box.h) * H;
      if (u < 0 || v < 0 || u >= W - 1 || v >= H - 1) return 0;
      // bilinear
      const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0;
      const L = (i, j) => {
        const k = ((y0 + j) * W + (x0 + i)) * 4;
        const a = D[k + 3] / 255;
        const l = (0.299 * D[k] + 0.587 * D[k + 1] + 0.114 * D[k + 2]) / 255;
        // transparente Stellen gelten als hell
        return a * l + (1 - a);
      };
      const lum = L(0, 0) * (1 - fx) * (1 - fy) + L(1, 0) * fx * (1 - fy) + L(0, 1) * (1 - fx) * fy + L(1, 1) * fx * fy;
      let d = o.invert ? lum : 1 - lum;
      d = Math.max(0, Math.min(1, (d - 0.5) * contrast + 0.5));
      return Math.pow(d, gamma);
    };
    // Reihen im gedrehten System über das ganze Bild
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const R = Math.hypot(box.w, box.h) / 2 + row;
    const toW = (u, v) => ({ x: cx + u * ca - v * sa, y: cy + u * sa + v * ca });
    const out = [];
    let rowIdx = 0;
    for (let v = -R; v <= R; v += row, rowIdx++) {
      const us = [];
      for (let u = -R; u <= R; u += pitch) us.push(u);
      if (rowIdx % 2) us.reverse();
      let pen = false, k = 0, gapLen = 0;
      for (const u of us) {
        const c = toW(u, v);
        const d = dark(c.x, c.y);
        if (d < minDark) {
          if (pen) gapLen += pitch;
          if (gapLen > 1.2) pen = false;
          continue;
        }
        gapLen = 0;
        const amp = (row / 2) * Math.min(1, d) * 0.95;
        const side = k++ % 2 ? 1 : -1;
        const q = toW(u, v + side * Math.max(0.05, amp));
        out.push({ x: q.x, y: q.y, j: pen ? 0 : 1 });
        pen = true;
      }
    }
    if (out.length) out[0].j = 0;
    return out;
  }

  HW.photostitch = { stitches, layers };
})(typeof window !== 'undefined' ? window : globalThis);
