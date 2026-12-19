/* DTFStudio – Farbseparation RGB → CMYK (ohne Messprofil gute Grundwerte, später ICC-LUT einsetzbar).
   Läuft im Browser, im Web Worker und in Node (Tests). */
(function (root) {
  'use strict';
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  // Standardwerte (DTF): Gesamtdeckung 240 %, mittlere Schwarzerzeugung
  const DEFAULTS = {
    gcr: 0.6,          // 0 = nur UCR (wenig K), 1 = maximal K
    blackStart: 0.25,  // ab welchem Grauanteil Schwarz erzeugt wird
    tac: 2.4,          // Gesamtfarbauftrag CMYK (2.4 = 240 %)
    colorLimit: 1.0,   // Maximum je Farbkanal (0..1)
    saturation: 1.0,   // Sättigung vor der Separation
    brightness: 0,     // -0.5..0.5
    contrast: 1.0,
    curves: null,      // {c:[...17 Stützwerte], m:..., y:..., k:...} Linearisierung
  };

  function sampleCurve(curve, v) {
    if (!curve) return v;
    const n = curve.length - 1, x = v * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
    return curve[i] + (curve[i + 1] - curve[i]) * f;
  }

  /* Eine Farbe separieren: r,g,b 0..1 → [c,m,y,k] 0..1 */
  function rgbToCmyk(r, g, b, o) {
    // Bildanpassung
    if (o.brightness || o.contrast !== 1) {
      r = clamp01((r - 0.5) * o.contrast + 0.5 + o.brightness);
      g = clamp01((g - 0.5) * o.contrast + 0.5 + o.brightness);
      b = clamp01((b - 0.5) * o.contrast + 0.5 + o.brightness);
    }
    if (o.saturation !== 1) {
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      r = clamp01(l + (r - l) * o.saturation);
      g = clamp01(l + (g - l) * o.saturation);
      b = clamp01(l + (b - l) * o.saturation);
    }
    // Pigment-Näherung: leichte Gamma-Korrektur, damit Mitteltöne nicht zu dunkel drucken
    let c = 1 - r, m = 1 - g, y = 1 - b;
    c = Math.pow(c, 1.15); m = Math.pow(m, 1.15); y = Math.pow(y, 1.15);
    const grey = Math.min(c, m, y);
    // Schwarzerzeugung (GCR) mit Startpunkt
    let k = 0;
    if (grey > o.blackStart) {
      const t = (grey - o.blackStart) / (1 - o.blackStart);
      k = grey * Math.pow(t, 0.8) * o.gcr + (grey >= 0.98 ? (1 - o.gcr) * (grey - 0.98) * 50 * grey : 0);
    }
    k = clamp01(k);
    // Unterfarbe entfernen
    if (k > 0) {
      const d = 1 - k;
      if (d < 1e-4) { c = m = y = 0; } else {
        c = clamp01((c - k) / d * (1 - k * 0.15));
        m = clamp01((m - k) / d * (1 - k * 0.15));
        y = clamp01((y - k) / d * (1 - k * 0.15));
        // reines Schwarz bekommt etwas Farbe unter (sattes Tiefschwarz), begrenzt durch TAC unten
        c = Math.max(c, k * 0.35 * (grey > 0.9 ? 1 : 0));
        m = Math.max(m, k * 0.25 * (grey > 0.9 ? 1 : 0));
        y = Math.max(y, k * 0.25 * (grey > 0.9 ? 1 : 0));
      }
    }
    // Linearisierung je Kanal
    if (o.curves) {
      c = sampleCurve(o.curves.c, c); m = sampleCurve(o.curves.m, m);
      y = sampleCurve(o.curves.y, y); k = sampleCurve(o.curves.k, k);
    }
    // Kanal-Limit
    const L = o.colorLimit;
    c *= L; m *= L; y *= L; k *= L;
    // Gesamtfarbauftrag: zuerst CMY kürzen, K bleibt (Zeichnung)
    const sum = c + m + y + k;
    if (sum > o.tac) {
      const room = Math.max(0, o.tac - k);
      const f = room / Math.max(1e-6, c + m + y);
      c *= f; m *= f; y *= f;
    }
    return [c, m, y, k];
  }

  /* 3D-Tabelle (N³ Punkte, je 4 Werte 0..255) – der RIP rechnet nur noch trilinear. */
  function buildLut(opts, N = 33) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    const lut = new Uint8Array(N * N * N * 4);
    let p = 0;
    for (let ri = 0; ri < N; ri++) for (let gi = 0; gi < N; gi++) for (let bi = 0; bi < N; bi++) {
      const v = rgbToCmyk(ri / (N - 1), gi / (N - 1), bi / (N - 1), o);
      lut[p++] = Math.round(v[0] * 255); lut[p++] = Math.round(v[1] * 255);
      lut[p++] = Math.round(v[2] * 255); lut[p++] = Math.round(v[3] * 255);
    }
    return { N, data: lut };
  }

  /* Trilinear nachschlagen; out = Uint8Array(4) wird befüllt */
  function lookup(lut, r, g, b, out) {
    const N = lut.N, d = lut.data, s = (N - 1) / 255;
    const fr = r * s, fg = g * s, fb = b * s;
    let r0 = fr | 0, g0 = fg | 0, b0 = fb | 0;
    if (r0 >= N - 1) r0 = N - 2; if (g0 >= N - 1) g0 = N - 2; if (b0 >= N - 1) b0 = N - 2;
    const dr = fr - r0, dg = fg - g0, db = fb - b0;
    const N2 = N * N;
    const i000 = ((r0 * N2) + g0 * N + b0) * 4;
    const sR = N2 * 4, sG = N * 4, sB = 4;
    for (let ch = 0; ch < 4; ch++) {
      const i = i000 + ch;
      const c00 = d[i] + (d[i + sR] - d[i]) * dr;
      const c01 = d[i + sB] + (d[i + sR + sB] - d[i + sB]) * dr;
      const c10 = d[i + sG] + (d[i + sR + sG] - d[i + sG]) * dr;
      const c11 = d[i + sG + sB] + (d[i + sR + sG + sB] - d[i + sG + sB]) * dr;
      const c0 = c00 + (c10 - c00) * dg, c1 = c01 + (c11 - c01) * dg;
      out[ch] = (c0 + (c1 - c0) * db + 0.5) | 0;
    }
    return out;
  }

  /* Bildschirm-Vorschau: CMYK zurück nach RGB (einfache Simulation) */
  function cmykToRgb(c, m, y, k) {
    return [255 * (1 - c) * (1 - k), 255 * (1 - m) * (1 - k), 255 * (1 - y) * (1 - k)];
  }

  const api = { DEFAULTS, rgbToCmyk, buildLut, lookup, cmykToRgb, sampleCurve };
  root.DTF = root.DTF || {}; root.DTF.color = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
