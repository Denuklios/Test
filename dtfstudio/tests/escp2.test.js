/* Weave-Selbsttest: jedes Pixel genau einmal, an der richtigen Stelle, in jedem Druckmodus. */
'use strict';
const assert = require('assert');
const E = require('../engine/escp2');
const P = require('../engine/profiles');

function run(modeId, layerSplit, W, Himg) {
  const prof = P.XP15000, mode = prof.modes.find((m) => m.id === modeId);
  const chans = P.channelsFor(prof);
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  const rowBytes = Math.ceil(W / 4);
  const img = chans.map(() => Array.from({ length: Himg }, (_, r) => {
    if (r % 37 === 5) return null; // leere Zeilen
    const a = new Uint8Array(rowBytes); for (let i = 0; i < rowBytes; i++) a[i] = (rnd() * 256) | 0;
    if (W % 4) a[rowBytes - 1] &= 0xff << ((4 - (W % 4)) * 2) & 0xff;
    return a;
  }));
  const chunks = [];
  const res = E.writeJob({ profile: prof, mode, width: W, height: Himg, channels: chans, layerSplit, getRow: (c, r) => img[c][r], onChunk: (b) => chunks.push(b) });
  const bytes = Buffer.concat(chunks);
  const wv = res.weave;
  const maxOff = Math.max(...chans.map((c) => Math.round(c.offset360 * mode.vres / 360)));
  const dec = E.decode(bytes, { width: W, rows: Himg + maxOff, hres: mode.hres, headXdpi: mode.headXdpi, S: wv.S, rowOffset: res.leadRows });
  assert(!dec.stats.double, 'doppelt gedruckt: ' + dec.stats.double);
  assert(!dec.stats.outside, 'außerhalb: ' + dec.stats.outside);
  chans.forEach((ch, c) => {
    const off = Math.round(ch.offset360 * mode.vres / 360);
    const pl = dec.planes[ch.code];
    let bad = 0, n = 0;
    for (let r = 0; r < Himg; r++) for (let x = 0; x < W; x++) {
      const src = img[c][r]; const want = src ? (src[x >> 2] >> ((3 - (x & 3)) << 1)) & 3 : 0;
      const got = pl ? pl.data[(r + off) * W + x] : 0;
      if (want !== got) bad++; if (want) n++;
    }
    assert.strictEqual(bad, 0, `${modeId} split=${layerSplit} Kanal ${ch.slot}: ${bad} falsche Pixel von ${n}`);
  });
  return { bytes: bytes.length, passes: dec.stats.passes, wv };
}

for (const m of ['720', '1440x720', '1440', '1440hq']) for (const split of [false, true]) {
  const r = run(m, split, 203, 1500);
  console.log('ok', m, split ? 'Weiß oben' : 'simultan', 'F=' + r.wv.F, 'Düsen=' + r.wv.m, r.bytes + ' Bytes');
}
// PackBits Hin und zurück
const src = Uint8Array.from([0, 0, 0, 1, 2, 3, 3, 3, 3, 9, ...new Array(300).fill(5), 1]);
const dst = new Uint8Array(1000), back = new Uint8Array(src.length);
const n = E.packbits(src, src.length, dst); E.unpackbits(dst, 0, src.length, back);
assert.deepStrictEqual(back, src); console.log('ok packbits');
