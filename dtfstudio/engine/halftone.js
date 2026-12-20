/* DTFStudio – Rastern mit Blue-Noise-Maske und 3 Tropfengrößen (2 Bit: 0 = kein, 1 = klein, 2 = mittel, 3 = groß).
   Gestapelte Schwellen: groß zuerst, dann mittel, dann klein. Pro Pixel 3 Vergleiche. */
(function (root) {
  'use strict';
  const BN = (root.DTF && root.DTF.bluenoise) || (typeof require !== 'undefined' ? require('./bluenoise') : null);

  /* Tabelle Tonwert (0..255) → drei kumulative Schwellen (0..65535)
     dropVol: relatives Volumen [klein, mittel, groß] z. B. [0.25, 0.55, 1]
     mode: 'mixed' | 'large' | 'medium' (nur eine Tropfengröße) */
  function buildDropTable(dropVol, mode) {
    const [s, m] = dropVol;
    const t = new Uint16Array(256 * 3);
    for (let v = 0; v < 256; v++) {
      const x = v / 255;
      let cl = 0, cm = 0, cs = 0;
      if (mode === 'large') cl = x;
      else if (mode === 'medium') cm = Math.min(1, x / m);
      else if (mode === 'small') cs = Math.min(1, x / s);
      else if (x <= s) cs = x / s;
      else if (x <= m) { cm = (x - s) / (m - s); cs = 1 - cm; }
      else { cl = (x - m) / (1 - m); cm = 1 - cl; }
      t[v * 3] = Math.round(cl * 65535);
      t[v * 3 + 1] = Math.round((cl + cm) * 65535);
      t[v * 3 + 2] = Math.round((cl + cm + cs) * 65535);
    }
    return t;
  }

  /* Ein Kanal-Raster: hält Maske, Versatz und Tabelle */
  function createScreen(opts) {
    const size = BN.size, mask = BN.mask;
    const ch = opts.channelIndex || 0;
    // Versatz je Kanal, damit Kanäle nicht Punkt auf Punkt liegen
    const ox = (ch * 47) % size, oy = (ch * 83) % size, inv = ch % 2 === 1;
    const table = buildDropTable(opts.dropVol || [0.25, 0.55, 1], opts.dropMode || 'mixed');
    return {
      /* Zeile rastern: src Uint8Array (Tonwerte) → packed 2-Bit-Zeile (4 Pixel/Byte, MSB zuerst).
         Liefert Anzahl gesetzter Tropfen je Größe in counts[1..3]. */
      row(src, width, y, packed, counts) {
        packed.fill(0);
        const my = ((y + oy) % size) * size;
        let any = false;
        for (let x = 0; x < width; x++) {
          const v = src[x]; if (v === 0) continue;
          let th = mask[my + ((x + ox) % size)]; if (inv) th = 65535 - th;
          const ti = v * 3;
          let d = 0;
          if (th < table[ti]) d = 3; else if (th < table[ti + 1]) d = 2; else if (th < table[ti + 2]) d = 1;
          if (d) { packed[x >> 2] |= d << ((3 - (x & 3)) << 1); counts[d]++; any = true; }
        }
        return any;
      },
    };
  }

  /* 2-Bit-Zeile auf 1 Bit reduzieren (für Drucker ohne variable Tropfen) */
  function to1bit(packed2, width, out) {
    out.fill(0);
    for (let x = 0; x < width; x++) if ((packed2[x >> 2] >> ((3 - (x & 3)) << 1)) & 3) out[x >> 3] |= 0x80 >> (x & 7);
    return out;
  }

  const api = { buildDropTable, createScreen, to1bit };
  root.DTF = root.DTF || {}; root.DTF.halftone = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
