/* Ende-zu-Ende: Motiv → Weiß → Separation → Raster → ESC/P2 → decodieren und prüfen. */
'use strict';
const assert = require('assert');
const DTF = { color: require('../engine/color'), white: require('../engine/white'), escp2: require('../engine/escp2'),
  profiles: require('../engine/profiles'), rip: require('../engine/rip'), nest: require('../engine/nest') };

// Testmotiv: 600x400 px, Farbverlauf, Kreis mit weicher Kante, schwarzer Balken, transparenter Rand
const w = 600, h = 400, rgba = new Uint8ClampedArray(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const p = (y * w + x) * 4, d = Math.hypot(x - 300, y - 200);
  rgba[p] = x * 255 / w; rgba[p + 1] = y * 255 / h; rgba[p + 2] = 128;
  rgba[p + 3] = d < 170 ? 255 : d < 180 ? Math.round(255 * (180 - d) / 10) : 0;
  if (y > 180 && y < 220 && x > 150 && x < 450) { rgba[p] = rgba[p + 1] = rgba[p + 2] = 0; }
}
const wm = DTF.white.makeWhite(rgba, w, h, { amount: 100, chokeMm: 0.15, dpi: 150 });
// Choke: am Rand kein Weiß, innen voll
assert.strictEqual(wm.white[200 * w + 300], 255);
assert.strictEqual(wm.white[200 * w + 124], 0, 'Choke wirkt nicht');
const trim = DTF.white.trimBox(rgba, w, h);
assert(trim.x >= 119 && trim.x <= 121 && trim.w <= 362, 'Trim ' + JSON.stringify(trim));

const prof = DTF.profiles.XP15000;
for (const modeId of ['1440x720', '1440']) {
  const mode = prof.modes.find((m) => m.id === modeId);
  const chans = DTF.profiles.channelsFor(prof);
  const job = { profile: prof, mode, channels: chans, sheetWidthMm: 120, sheetLengthMm: 80,
    items: [{ xMm: 10, yMm: 5, wMm: 101.6, hMm: 67.7, rot: 0, srcW: w, srcH: h, rgba, white: wm.white }], settings: {} };
  const t0 = Date.now(); const chunks = [];
  const res = DTF.rip.ripToEscp2(job, (b) => chunks.push(b));
  const ms = Date.now() - t0, bytes = Buffer.concat(chunks);
  const maxOff = Math.round(2 * mode.vres / 360);
  const dec = DTF.escp2.decode(bytes, { width: res.widthPx, rows: res.heightPx + maxOff, hres: mode.hres, headXdpi: 720, S: res.weave.S, rowOffset: res.leadRows, leftPx: Math.round(3 / 25.4 * mode.hres) });
  assert(!dec.stats.double && !dec.stats.outside, JSON.stringify(dec.stats));
  // Weiß-Kanäle (Rot 0x07, Grau 0x10) und Farbe haben Daten; Mitte des Kreises: Weiß da
  for (const code of [0, 1, 2, 4, 7, 0x10]) assert(dec.planes[code], 'Kanal ohne Daten: ' + code);
  const mm2 = (mm) => Math.round(mm / 25.4 * mode.hres);
  const cy = Math.round((5 + 67.7 / 2) / 25.4 * mode.vres), cx = res.widthPx - 1 - mm2(10 + 101.6 * 0.5);
  let wdots = 0; for (let x = cx - 50; x < cx + 50; x++) if (dec.planes[7].data[(cy + Math.round(mode.vres / 360)) * res.widthPx + x]) wdots++;
  assert(wdots > 20, 'kein Weiß in der Mitte: ' + wdots);
  console.log('ok', modeId, `${res.widthPx}x${res.heightPx}px`, ms + ' ms', (bytes.length / 1e6).toFixed(2) + ' MB',
    'Tinte ml:', res.ink.map((i) => i.slot + '=' + i.ml.toFixed(4)).join(' '));
}
// Nesting
const r = DTF.nest.nestRects(329, [{ id: 'a', w: 100, h: 60, qty: 5 }, { id: 'b', w: 200, h: 30, qty: 2 }], { gap: 3 });
assert(r && r.placed.length === 7); r.placed.forEach((p) => assert(p.x + (p.rot ? p.h : p.w) <= 329 + 1e-6));
const s = DTF.nest.nestShapes(329, [{ id: 'a', w: 100, h: 60, qty: 5 }], { gap: 3 });
assert(s && s.placed.length === 5);
console.log('ok nesting Länge', r.length.toFixed(1), 'mm /', s.length, 'mm');
