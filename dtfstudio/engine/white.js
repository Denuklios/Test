/* DTFStudio – Weiß-Unterleger und Bildvorbereitung auf Bildauflösung.
   Reihenfolge (fest): Alpha → Knockout → Mindest-Deckkraft → Choke (mm) → Weißmenge/Highlight.
   Ergebnis: pro Bildpixel ein Weißwert 0..255 (Uint8Array) + ggf. angepasste Farb-Alphas. */
(function (root) {
  'use strict';

  const PRESETS = {
    // Shirtfarbe bestimmt die Grundwerte (umschaltbar in der Oberfläche)
    dark:  { amount: 100, chokeMm: 0.15, minAlpha: 8, underBlack: 100, highlight: 0 },
    light: { amount: 60,  chokeMm: 0.10, minAlpha: 8, underBlack: 100, highlight: 0 },
    black: { amount: 100, chokeMm: 0.15, minAlpha: 8, underBlack: 0,   highlight: 0 },
  };

  /* Exakte euklidische Distanztransformation (Felzenszwalb & Huttenlocher), 1D */
  function edt1d(f, n, d, v, z) {
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s;
      while (true) {
        const p = v[k];
        s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p);
        if (s <= z[k]) { k--; if (k < 0) { k = 0; break; } } else break;
      }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      const p = v[k];
      d[q] = (q - p) * (q - p) + f[p];
    }
  }

  /* Quadrat-Abstand jedes Pixels zum nächsten "leeren" Pixel (mask==0) */
  function distanceToEmpty(mask, w, h) {
    const INF = 1e20, n = Math.max(w, h);
    const out = new Float32Array(w * h);
    const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) f[y] = mask[y * w + x] ? INF : 0;
      edt1d(f, h, d, v, z);
      for (let y = 0; y < h; y++) out[y * w + x] = d[y];
    }
    for (let y = 0; y < h; y++) {
      const o = y * w;
      for (let x = 0; x < w; x++) f[x] = out[o + x];
      edt1d(f, w, d, v, z);
      for (let x = 0; x < w; x++) out[o + x] = d[x];
    }
    return out;
  }

  /* Farbabstand (einfaches gewichtetes RGB, ausreichend für Knockout-Pipette) */
  function colorDist(r1, g1, b1, r2, g2, b2) {
    const rm = (r1 + r2) / 2, dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
    return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db) / 3;
  }

  /* Knockout / Hintergrund entfernen: Pixel nahe der Farbe werden transparent.
     contiguous=true → nur vom Rand bzw. Startpunkt aus zusammenhängend (Flood-Fill). */
  function knockout(rgba, w, h, opt) {
    const { r, g, b } = opt.color, tol = opt.tolerance ?? 12, soft = opt.soft ?? 6;
    const n = w * h;
    const hit = new Uint8Array(n); // 0 = nein, sonst Abstufung
    const test = (i) => {
      const p = i * 4; if (rgba[p + 3] === 0) return 255;
      const dd = colorDist(rgba[p], rgba[p + 1], rgba[p + 2], r, g, b);
      if (dd <= tol) return 255;
      if (dd <= tol + soft) return Math.round(255 * (1 - (dd - tol) / soft));
      return 0;
    };
    if (opt.contiguous) {
      const stack = [];
      const seed = (i) => { if (!hit[i]) { const t = test(i); if (t) { hit[i] = t; stack.push(i); } } };
      if (opt.seed) seed(opt.seed.y * w + opt.seed.x);
      else { for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); } for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); } }
      while (stack.length) {
        const i = stack.pop(); if (hit[i] < 128) continue; // weiche Kante stoppt die Ausbreitung
        const x = i % w, y = (i / w) | 0;
        if (x > 0) seed(i - 1); if (x < w - 1) seed(i + 1); if (y > 0) seed(i - w); if (y < h - 1) seed(i + w);
      }
    } else for (let i = 0; i < n; i++) hit[i] = test(i);
    for (let i = 0; i < n; i++) if (hit[i]) rgba[i * 4 + 3] = Math.round(rgba[i * 4 + 3] * (1 - hit[i] / 255));
    return rgba;
  }

  /* Weißmaske berechnen.
     opt: { amount (0..200 %), chokeMm, minAlpha (0..255), highlight (0..100 %), dpi (Bild-dpi), alphaMode 'halftone'|'threshold' } */
  function makeWhite(rgba, w, h, opt) {
    const n = w * h, white = new Uint8Array(n);
    const minA = opt.minAlpha ?? 8;
    const thr = opt.alphaMode === 'threshold';
    const mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let a = rgba[i * 4 + 3];
      if (a < minA) a = 0;
      if (thr) a = a >= 128 ? 255 : 0;
      white[i] = a; mask[i] = a >= 128 ? 1 : 0;
    }
    // Choke: Weiß um chokeMm schrumpfen (Distanz zum nächsten leeren Pixel)
    const chokePx = (opt.chokeMm || 0) / 25.4 * (opt.dpi || 300);
    if (chokePx > 0.05) {
      const d2 = distanceToEmpty(mask, w, h);
      const r = chokePx, r2 = r * r, r1 = (r + 1) * (r + 1);
      for (let i = 0; i < n; i++) {
        if (!white[i]) continue;
        const dd = d2[i];
        if (dd <= r2) white[i] = 0;
        else if (dd < r1) white[i] = Math.round(white[i] * (Math.sqrt(dd) - r)); // weicher Übergang 1 px
      }
    }
    // Spread (negativer Choke): Weiß um chokeMm größer als das Motiv
    const spreadPx = -(opt.chokeMm || 0) / 25.4 * (opt.dpi || 300);
    if (spreadPx > 0.05) {
      const inv = new Uint8Array(n); for (let i = 0; i < n; i++) inv[i] = mask[i] ? 0 : 1;
      const d2 = distanceToEmpty(inv, w, h), r2 = spreadPx * spreadPx;
      for (let i = 0; i < n; i++) if (!white[i] && d2[i] <= r2) white[i] = 255;
    }
    // Menge und Highlight (mehr Weiß unter hellen Farben, weniger unter dunklen)
    const amount = (opt.amount ?? 100) / 100, hl = (opt.highlight || 0) / 100;
    for (let i = 0; i < n; i++) {
      if (!white[i]) continue;
      let f = amount;
      if (hl > 0) {
        const p = i * 4, lum = (0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]) / 255;
        f *= (1 - hl) + hl * lum;
      }
      white[i] = Math.min(255, Math.round(white[i] * Math.min(1, f)));
    }
    // Menge über 100 % wird als Faktor an den RIP gegeben (Doppelweiß/2. Kanal)
    return { white, boost: Math.max(1, amount) };
  }

  /* Transparente Ränder abschneiden → {x,y,w,h} */
  function trimBox(rgba, w, h, minA = 8) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] >= minA) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return { x: 0, y: 0, w, h, empty: true };
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  /* Farbregeln: Pixel einer Farbe (±Toleranz) → 'noWhite' (kein Weiß darunter), 'white' (als Weiß drucken), 'skip' (nicht drucken).
     mode: 'color' ändert nur rgba, 'white' nur die Weißmaske, 'both' beides. */
  function applyRules(rgba, white, w, h, rules, mode) {
    if (!rules || !rules.length) return;
    const rs = rules.map((r) => { const v = parseInt(String(r.color).slice(1), 16); return { r: v >> 16, g: (v >> 8) & 255, b: v & 255, tol: r.tol ?? 12, a: r.action }; });
    const m = mode || 'both';
    for (let i = 0, n = w * h; i < n; i++) {
      const p = i * 4; if (rgba[p + 3] === 0) continue;
      for (const q of rs) {
        if (colorDist(rgba[p], rgba[p + 1], rgba[p + 2], q.r, q.g, q.b) > q.tol) continue;
        if (q.a === 'skip') { if (white && m !== 'color') white[i] = 0; if (m !== 'white') rgba[p + 3] = 0; }
        else if (q.a === 'noWhite') { if (white && m !== 'color') white[i] = 0; }
        else if (q.a === 'white' && m !== 'white') { rgba[p] = rgba[p + 1] = rgba[p + 2] = 255; }
        break;
      }
    }
  }

  const api = { PRESETS, makeWhite, applyRules, knockout, trimBox, distanceToEmpty, colorDist };
  root.DTF = root.DTF || {}; root.DTF.white = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
