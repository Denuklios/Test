// Prüft die Block-Satin-Zerlegung von Buchstaben (Innenecken -> Säulen). Aufruf: node tests/test_blocksatin.js
require('../js/geometry.js'); require('../js/scan.js'); require('../js/stitchgen.js'); require('../js/satinauto.js');
const HW = globalThis.HW, G = HW.geo;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; };
const P = (a) => a.map(([x, y]) => ({ x, y }));
function check(name, rings, opt = {}) {
  const r = HW.satinauto.blockColumns(rings, { satinMax: 7 });
  ok(!!r, name + ': Ergebnis');
  if (!r) return null;
  const ws = r.widths.slice().sort((a, b) => a - b);
  ok(r.iou >= 0.95, `${name}: Formtreue ${r.iou.toFixed(3)}`);
  ok(ws[ws.length - 1] <= (opt.maxW || 7.7), `${name}: längster Stich ${ws[ws.length - 1].toFixed(2)} mm`);
  return r;
}
// I mit Serifen (Stamm 3 mm, Serifen 9 x 2 mm, Höhe 25 mm): Serife und Stamm getrennt, Stamm quer gestickt
const I = P([[0, 0], [9, 0], [9, 2], [6, 2], [6, 23], [9, 23], [9, 25], [0, 25], [0, 23], [3, 23], [3, 2], [0, 2]]);
let r = check('I mit Serifen', [I]);
if (r) {
  ok(r.columns.length >= 3, `I: ${r.columns.length} Säulen (Serifen eigene Säulen)`);
  // Stamm-Stiche waagerecht, Serifen-Stiche senkrecht (jeweils quer zur kurzen Seite)
  let bad = 0, n = 0;
  for (const col of r.columns) for (let i = 0; i + 1 < col.length; i += 2) {
    const a = col[i], b = col[i + 1], m = G.lerp(a, b, 0.5), L = G.dist(a, b);
    if (L < 0.5) continue;
    n++;
    const horiz = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
    if (m.y > 4 && m.y < 21 && !horiz) bad++;
    if ((m.y < 1.5 || m.y > 23.5) && horiz && L > 3.5) bad++;
  }
  ok(n >= 6 && bad <= n * 0.05, `I: Stichrichtung (${bad} von ${n} falsch)`);
}
// V (Schenkel 4 mm): keine Fächer, Stiche nicht länger als die Strichbreite + Rand
check('V', [P([[0, 0], [4.2, 0], [9, 19], [13.8, 0], [18, 0], [11, 25], [7, 25]])], { maxW: 7 });
// T
check('T', [P([[0, 0], [16, 0], [16, 3], [9.5, 3], [9.5, 25], [6.5, 25], [6.5, 3], [0, 3]])]);
// Y (Gabel)
check('Y', [P([[0, 0], [4, 0], [9, 10], [14, 0], [18, 0], [10.5, 14], [10.5, 25], [7.5, 25], [7.5, 14]])]);
// Maßstab: dasselbe I 4x größer muss genauso zerlegt werden
const I4 = I.map((p) => ({ x: p.x * 0.4, y: p.y * 0.4 }));
r = check('I klein (10 mm)', [I4]);
if (fails) { console.log(fails + ' Fehler'); process.exit(1); }
console.log('Block-Satin: alle Prüfungen bestanden');
