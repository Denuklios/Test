'use strict';
const assert = require('assert');
const W = require('../engine/white');
// 20x20: roter Block 6..13, schwarzer Balken, Rest transparent
const w = 20, h = 20, px = new Uint8ClampedArray(w * h * 4);
for (let y = 6; y < 14; y++) for (let x = 6; x < 14; x++) { const p = (y * w + x) * 4; px[p] = 255; px[p + 3] = 255; if (y > 10) { px[p] = 0; } }
// Spread: negativer Choke macht Weiß größer
const sp = W.makeWhite(px, w, h, { amount: 100, chokeMm: -0.5, dpi: 254 }); // 0.5 mm @254dpi = 5 px
assert(sp.white[10 * w + 3] === 255 && sp.white[10 * w + 0] === 0, 'Spread');
const ch = W.makeWhite(px, w, h, { amount: 100, chokeMm: 0.2, dpi: 254 }); // 2 px
assert(ch.white[10 * w + 6] === 0 && ch.white[10 * w + 9] === 255, 'Choke');
// Regeln
const white = Uint8Array.from(ch.white), rgba = Uint8ClampedArray.from(px);
W.applyRules(rgba, white, w, h, [{ color: '#000000', tol: 10, action: 'skip' }, { color: '#ff0000', tol: 10, action: 'noWhite' }], 'both');
assert.strictEqual(rgba[(12 * w + 9) * 4 + 3], 0, 'skip: Farbe weg');
assert.strictEqual(white[12 * w + 9], 0, 'skip: Weiß weg');
assert.strictEqual(white[8 * w + 9], 0, 'noWhite');
assert.strictEqual(rgba[(8 * w + 9) * 4 + 3], 255, 'noWhite: Farbe bleibt');
const r2 = Uint8ClampedArray.from(px); W.applyRules(r2, null, w, h, [{ color: '#ff0000', tol: 10, action: 'white' }], 'color');
assert.deepStrictEqual([...r2.slice((8 * w + 9) * 4, (8 * w + 9) * 4 + 3)], [255, 255, 255], 'als Weiß drucken');
console.log('ok white (spread, choke, rules)');
