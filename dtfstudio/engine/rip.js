/* DTFStudio – RIP-Pipeline: Bogen (platzierte Motive) → Druckzeilen je Kanal (2 Bit) → ESC/P2.
   Zeilenweise (Bänder), damit auch A3+ in 1440 dpi wenig Speicher braucht. */
(function (root) {
  'use strict';
  const D = root.DTF || {};
  const color = D.color || (typeof require !== 'undefined' && require('./color'));
  const halftone = D.halftone || (typeof require !== 'undefined' && require('./halftone'));
  const escp2 = D.escp2 || (typeof require !== 'undefined' && require('./escp2'));

  const DEFAULT_SETTINGS = {
    mirror: true,          // DTF: gespiegelt auf die Folie
    layerSplit: true,      // Weiß nach der Farbe (oben) drucken
    whiteAmount: 100,      // % (wirkt auf die Weißmaske)
    whiteDensity: 0.6,     // Deckung je Weißkanal bei 100 %
    underBlack: 1,         // 1 = Weiß unter Schwarz drucken, 0 = weglassen (schwarzes Textil)
    colorDrop: 'mixed', whiteDrop: 'mixed',
    color: {},             // Optionen für color.buildLut
  };

  /* items: [{xMm, yMm, wMm, hMm, rot, flip, srcW, srcH, rgba, white}]  – wMm/hMm = Maß auf dem Bogen (nach Drehung) */
  function createRipper(job) {
    const s = Object.assign({}, DEFAULT_SETTINGS, job.settings || {});
    const mode = job.mode, hres = mode.hres, vres = mode.vres;
    const W = Math.ceil(job.sheetWidthMm / 25.4 * hres);
    const Himg = Math.ceil(job.sheetLengthMm / 25.4 * vres);
    const lut = job.lut || color.buildLut(s.color);
    const chans = job.channels;
    const nWhite = chans.filter((c) => c.role === 'white').length;
    const screens = chans.map((c, i) => halftone.createScreen({ channelIndex: i, dropVol: mode.dropVol, dropMode: c.role === 'white' ? s.whiteDrop : s.colorDrop }));
    const rowBytes = Math.ceil(W / 4);
    const contone = chans.map(() => new Uint8Array(W));
    const counts = chans.map(() => new Float64Array(4));
    const cmyk = new Uint8Array(4);
    const useIdx = { C: 0, M: 1, Y: 2, K: 3 };
    const NEON = { NP: 330, NY: 62, NG: 125, NO: 25 }; // Farbton-Zentrum (Grad) der Neon-Kanäle
    const neonAmt = s.neonAmt == null ? 1 : s.neonAmt;
    function neonW(r, g, b, hc) {
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 60) return 0;
      const sat = (mx - mn) / mx; if (sat < 0.35) return 0;
      let h; const d = mx - mn;
      if (mx === r) h = 60 * (((g - b) / d + 6) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4);
      let dh = Math.abs(h - hc); if (dh > 180) dh = 360 - dh;
      return Math.max(0, 1 - dh / 45) * Math.min(1, (sat - 0.35) / 0.4);
    }
    let curRow = -1, curOut = null;
    // Tintenbegrenzung je Druckmodus (feinere Modi setzen mehr Tropfen pro Fläche)
    const cLim = mode.inkLimit ?? 1, wLim = (mode.whiteLimit ?? 1) * (s.whiteCalib ?? 1);

    // Vorberechnung je Motiv
    const items = job.items.map((it) => {
      const rot = ((it.rot || 0) % 360 + 360) % 360;
      return Object.assign({}, it, {
        rot,
        x0: Math.floor(it.xMm / 25.4 * hres), x1: Math.ceil((it.xMm + it.wMm) / 25.4 * hres),
        y0: Math.floor(it.yMm / 25.4 * vres), y1: Math.ceil((it.yMm + it.hMm) / 25.4 * vres),
      });
    });

    function sample(it, u, v, out) {
      // u,v 0..1 im Rahmen auf dem Bogen → Quellkoordinate
      let sx, sy;
      switch (it.rot) {
        case 90: sx = v; sy = 1 - u; break;
        case 180: sx = 1 - u; sy = 1 - v; break;
        case 270: sx = 1 - v; sy = u; break;
        default: sx = u; sy = v;
      }
      if (it.flip) sx = 1 - sx;
      const fx = sx * it.srcW - 0.5, fy = sy * it.srcH - 0.5;
      let x0 = Math.floor(fx), y0 = Math.floor(fy);
      const dx = fx - x0, dy = fy - y0;
      const W2 = it.srcW, H2 = it.srcH, d = it.rgba, wm = it.white;
      let r = 0, g = 0, b = 0, a = 0, w = 0;
      for (let k = 0; k < 4; k++) {
        const xx = Math.min(W2 - 1, Math.max(0, x0 + (k & 1))), yy = Math.min(H2 - 1, Math.max(0, y0 + (k >> 1)));
        const wt = ((k & 1) ? dx : 1 - dx) * ((k >> 1) ? dy : 1 - dy);
        if (wt === 0) continue;
        const p = yy * W2 + xx, q = p * 4, al = d[q + 3] * wt;
        r += d[q] * al; g += d[q + 1] * al; b += d[q + 2] * al; a += al; w += (wm ? wm[p] : d[q + 3]) * wt;
      }
      if (a > 0) { out[0] = r / a; out[1] = g / a; out[2] = b / a; } else { out[0] = out[1] = out[2] = 0; }
      out[3] = a; out[4] = w;
      return out;
    }

    const px = new Float64Array(5);
    function computeRow(r) {
      for (const c of contone) c.fill(0);
      let any = false;
      for (const it of items) {
        if (r < it.y0 || r >= it.y1) continue;
        const v = (r + 0.5 - it.yMm / 25.4 * vres) / (it.hMm / 25.4 * vres);
        if (v < 0 || v >= 1) continue;
        const pxPerMmX = hres / 25.4, left = it.xMm * pxPerMmX, span = it.wMm * pxPerMmX;
        for (let x = Math.max(0, it.x0); x < Math.min(W, it.x1); x++) {
          const u = (x + 0.5 - left) / span; if (u < 0 || u >= 1) continue;
          sample(it, u, v, px);
          const a = px[3] / 255; if (a <= 0.003 && px[4] < 1) continue;
          any = true;
          const ox = s.mirror ? W - 1 - x : x;
          color.lookup(lut, px[0], px[1], px[2], cmyk);
          let wv = px[4] / 255;
          if (s.underBlack < 1) {
            const lum = (0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2]) / 255;
            const t = Math.min(1, Math.max(0, (lum - 0.06) / 0.3));
            wv *= s.underBlack + (1 - s.underBlack) * t * t * (3 - 2 * t);
          }
          const wval = Math.min(255, Math.round(wv * (s.whiteAmount / 100) * s.whiteDensity * wLim * 255));
          for (let c = 0; c < chans.length; c++) {
            const ch = chans[c]; let val;
            if (ch.role === 'white') val = wval;
            else if (NEON[ch.use] != null) val = Math.round(neonW(px[0], px[1], px[2], NEON[ch.use]) * neonAmt * a * 255 * cLim);
            else { const idx = useIdx[ch.use]; if (idx == null) continue; val = Math.round(cmyk[idx] * a * cLim); }
            if (val > contone[c][ox]) contone[c][ox] = val; // Überlappung: stärkerer Wert
          }
        }
      }
      const out = chans.map(() => null);
      if (!any) return out;
      for (let c = 0; c < chans.length; c++) {
        const packed = new Uint8Array(rowBytes);
        if (screens[c].row(contone[c], W, r, packed, counts[c])) out[c] = packed;
      }
      return out;
    }

    return {
      width: W, height: Himg, channels: chans, counts,
      getRow(c, r) { if (r !== curRow) { curOut = computeRow(r); curRow = r; } return curOut[c]; },
    };
  }

  /* Kompletter Job: Ripper + ESC/P2 */
  function ripToEscp2(job, onChunk, onProgress) {
    const rp = createRipper(job);
    const res = escp2.writeJob({
      profile: job.profile, mode: job.mode, width: rp.width, height: rp.height, channels: rp.channels,
      layerSplit: (job.settings || {}).layerSplit !== false, bidirectional: job.bidirectional,
      leftPx: Math.round((job.profile.marginMm?.left || 0) / 25.4 * job.mode.hres),
      topMm: job.topMm, media: job.media, getRow: rp.getRow, onChunk, onProgress,
    });
    // Tintenverbrauch (ml) aus den gezählten Tropfen
    const pl = job.profile.dropPl || [1.5, 4, 9];
    const ink = rp.channels.map((ch, i) => ({ slot: ch.slot, use: ch.use, ml: (rp.counts[i][1] * pl[0] + rp.counts[i][2] * pl[1] + rp.counts[i][3] * pl[2]) * 1e-9 }));
    return Object.assign(res, { ink, widthPx: rp.width, heightPx: rp.height });
  }

  const api = { DEFAULT_SETTINGS, createRipper, ripToEscp2 };
  root.DTF = root.DTF || {}; root.DTF.rip = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
