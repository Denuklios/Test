/* PhotoStitch: Foto -> Stichreihen. Jede Reihe ist ein Zickzack, dessen Ausschlag der Dunkelheit des Bildes folgt
   (dunkel = breiter, dicht deckender Zickzack, hell = schmale Linie, ganz hell = keine Stiche).
   Ergebnis: Stichliste in mm {x, y, j} – j = 1 Sprung über helle Stellen. */
(function (g) {
  const HW = (g.HW = g.HW || {});

  /**
   * img: ImageData des Bildes, box: {x, y, w, h} in mm (wo das Bild liegt)
   * o: {row (Reihenabstand mm), pitch (Einstichabstand mm), angle (Grad), gamma, contrast, invert, minDark}
   */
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

  HW.photostitch = { stitches };
})(typeof window !== 'undefined' ? window : globalThis);
