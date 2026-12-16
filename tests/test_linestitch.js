// Linien-Sticharten: Rückstich, Stielstich, Langettenstich, Motivlauf, Knötchen
require('../js/geometry.js'); require('../js/stitchgen.js'); require('../js/fills.js'); require('../js/photostitch.js'); require('../js/threadpaint.js');
const HW = globalThis.HW, S = HW.stitch, G = HW.geo;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; };
const line = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 60, y: 20 }];
const gen = (pr) => S.generate({ type: 'run', points: line, params: { ...S.DEFAULTS.run, ...pr } });
const maxSeg = (st) => { let m = 0; for (let i = 1; i < st.length; i++) m = Math.max(m, G.dist(st[i], st[i - 1])); return m; };
const maxOff = (st) => Math.max(...st.map((q) => { let d = Infinity; for (let i = 1; i < line.length; i++) d = Math.min(d, G.distToSeg(q, line[i - 1], line[i]).d); return d; }));
const cases = [['back', {}], ['stem', { rw: 2 }], ['blanket', { rw: 3 }], ['candle', { knotGap: 4, knotSize: 1.2 }]];
for (const m of ['wave', 'zigzag', 'diamond', 'scallop', 'loop', 'heart', 'cross']) cases.push(['motif', { motif: m, rw: 3, len: 5 }]);
for (const [style, pr] of cases) {
  const st = gen({ style, len: 2.5, ...pr });
  const w = pr.rw || (pr.knotSize || 0);
  ok(st.length > 20 && !st.some((q) => q.j), `${style}${pr.motif ? ' ' + pr.motif : ''}: ${st.length} Stiche, keine Sprünge`);
  ok(maxSeg(st) <= 5.1, `${style}${pr.motif ? ' ' + pr.motif : ''}: längster Stich ${maxSeg(st).toFixed(2)} mm`);
  ok(maxOff(st) <= Math.max(0.3, w) + 0.3, `${style}${pr.motif ? ' ' + pr.motif : ''}: bleibt in der Breite (${maxOff(st).toFixed(2)} mm von der Linie)`);
  const end = st[st.length - 1];
  ok(G.dist(end, line[line.length - 1]) < Math.max(1, w), `${style}${pr.motif ? ' ' + pr.motif : ''}: endet am Linienende`);
}
// Knötchen: Anzahl der Knoten passt zum Abstand
const kn = gen({ style: 'candle', knotGap: 4 });
const L = G.polyLength(line), centers = kn.filter((q, i) => i > 0 && G.dist(q, kn[i - 1]) > 1.1 && G.dist(q, kn[i - 1]) < 1.3).length;
ok(centers > (L / 4) * 10, `Knötchen: ${centers} Sternstiche für ${Math.round(L / 4) + 1} Knoten`);
// Erhöhter Satin: Polster bleibt innerhalb der Säule, mehr Lagen = mehr Stiche, keine Sprünge
{
  const pts = [{ x: 0, y: 0 }, { x: 0, y: 5 }, { x: 40, y: 2 }, { x: 40, y: 7 }];
  let prev = 0;
  for (const r of ['0', '1', '2', '3']) {
    const st = S.generate({ type: 'colA', points: pts.map((q) => ({ ...q })), params: { ...S.DEFAULTS.satin, raised: r } });
    const outside = st.filter((q) => q.y < -0.4 || q.y > 7.4 || q.x < -0.4 || q.x > 40.4).length;
    ok(st.length > prev && outside === 0 && !st.some((q) => q.j), `Erhöhter Satin ${r} Lagen: ${st.length} Stiche, alle in der Säule`);
    prev = st.length;
  }
}
// Handstich: unregelmäßige Längen, bleibt nah an der Linie
{
  const st = gen({ style: 'hand', len: 2.5 });
  const L = []; for (let i = 1; i < st.length; i++) L.push(G.dist(st[i], st[i - 1]));
  ok(Math.max(...L) - Math.min(...L.slice(0, -1)) > 0.4 && maxOff(st) < 0.2, `Handstich: Längen ${Math.min(...L).toFixed(2)}–${Math.max(...L).toFixed(2)} mm, Abweichung ${maxOff(st).toFixed(2)} mm`);
}
// Motivfüllung: alle Stiche in der Fläche, keine Sprünge in einem Kreis
{
  const circ = Array.from({ length: 60 }, (_, i) => ({ x: 25 * Math.cos((i / 60) * 6.283), y: 25 * Math.sin((i / 60) * 6.283), c: true }));
  for (const m of ['heart', 'wave', 'diamond', 'loop']) {
    const st = S.generate({ type: 'fill', points: circ, holes: [], params: { ...S.DEFAULTS.fill, fillType: 'motif', motif: m, underlay: 'none' } });
    ok(st.length > 200 && !st.some((q) => q.j) && st.every((q) => Math.hypot(q.x, q.y) < 25.3), `Motivfüllung ${m}: ${st.length} Stiche, alle im Kreis, keine Sprünge`);
  }
}
// PhotoStitch: dunkle Hälfte bekommt breite Zickzacks, helle Hälfte keine Stiche
{
  const W = 40, H = 20, data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4, v = x < W / 2 ? 255 : 0; data[k] = data[k + 1] = data[k + 2] = v; data[k + 3] = 255; }
  const st = HW.photostitch.stitches({ width: W, height: H, data }, { x: 0, y: 0, w: 40, h: 20 }, { row: 1, pitch: 0.5 });
  const left = st.filter((q) => q.x < 19).length, right = st.filter((q) => q.x > 21).length;
  let amp = 0; for (let i = 1; i < st.length; i++) if (!st[i].j && st[i].x > 25) amp = Math.max(amp, Math.abs(st[i].y - st[i - 1].y));
  ok(left === 0 && right > 500 && amp > 0.8, `PhotoStitch: hell ${left} Stiche, dunkel ${right} Stiche, Zickzack ${amp.toFixed(2)} mm`);
}
// PhotoStitch mehrfarbig: Rot und Blau werden als eigene Lagen gefunden, Weiß (Stoff) bleibt frei
{
  const W = 60, H = 20, data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; const c = x < 20 ? [255, 255, 255] : x < 40 ? [220, 20, 30] : [20, 40, 200]; data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255; }
  const r = HW.photostitch.layers({ width: W, height: H, data }, { x: 0, y: 0, w: 60, h: 20 }, { colors: 3, fabric: '#ffffff', row: 1, pitch: 0.5 });
  const red = r.layers.find((l) => parseInt(l.hex.slice(1, 3), 16) > 150 && parseInt(l.hex.slice(5, 7), 16) < 100);
  const blue = r.layers.find((l) => parseInt(l.hex.slice(5, 7), 16) > 150 && parseInt(l.hex.slice(1, 3), 16) < 100);
  const inWhite = r.layers.reduce((t, l) => t + l.stitches.filter((q) => q.x < 19).length, 0);
  ok(red && blue && red.stitches.every((q) => q.x > 19 && q.x < 41) && blue.stitches.every((q) => q.x > 39) && inWhite === 0, `PhotoStitch mehrfarbig: ${r.layers.length} Lagen (${r.colors.join(' ')}), Stoffweiß frei`);
}
// Fadenmalerei: zwei Farbflächen mit Streifen -> zwei Lagen, Stiche bleiben im Bild, Striche folgen den Streifen
{
  const W = 120, H = 80, data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; const stripe = Math.floor((x + y) / 4) % 2; const c = x < 60 ? (stripe ? [200, 80, 20] : [170, 60, 15]) : (stripe ? [235, 230, 220] : [210, 205, 195]); data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255; }
  const L = HW.threadpaint.paint({ width: W, height: H, data }, { x: 0, y: 0, w: 60, h: 40 }, { colors: 2, spacing: 0.4, maxLen: 8, len: 2.5, double: true });
  const all = L.flatMap((l) => l.stitches);
  const base = L.filter((l) => !l.detail);
  ok(base.length === 2 && all.length > 500 && all.every((q) => q.x >= -0.6 && q.x <= 60.6 && q.y >= -0.6 && q.y <= 40.6), `Fadenmalerei: ${base.length} Farblagen (+${L.length - base.length} Linienlagen), ${all.length} Stiche, alle im Bild`);
}
// Skizzenstich: Verlauf hell->dunkel -> dunkle Seite bekommt mehr Schraffur-Lagen (mehr Stiche), 2 Garne
{
  const W = 120, H = 60, data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; const inside = x > 10 && x < 110 && y > 10 && y < 50; const v = inside ? 230 - x * 2 : 250; data[k] = data[k + 1] = data[k + 2] = v; data[k + 3] = 255; }
  const L = HW.threadpaint.sketch({ width: W, height: H, data }, { x: 0, y: 0, w: 60, h: 30 }, { colors: 2, details: false });
  const all = L.flatMap((l) => l.stitches);
  const left = all.filter((q) => q.x < 25).length, right = all.filter((q) => q.x > 35).length;
  ok(L.length === 2 && right > left * 1.5 && all.every((q) => q.x >= 4 && q.x <= 56 && q.y >= 4 && q.y <= 26), `Skizzenstich: ${L.length} Garne, hell ${left} / dunkel ${right} Stiche, nur im Motiv`);
}
// Skizzenstich farbig: zwei Farbflächen -> je Farbe eine Lage
{
  const W = 120, H = 60, data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; const inside = x > 10 && x < 110 && y > 10 && y < 50; const c = !inside ? [250, 250, 250] : x < 60 ? [200, 60, 40] : [40, 90, 200]; data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255; }
  const L = HW.threadpaint.sketch({ width: W, height: H, data }, { x: 0, y: 0, w: 60, h: 30 }, { colors: 3, details: false });
  ok(L.length >= 2 && L.every((l) => l.stitches.length > 50), `Skizzenstich farbig: ${L.length} Farblagen`);
}
// Doppelzickzack: Rückweg kreuzt den Hinweg (gegenläufig), einfacher Zickzack nur einmal von Kante zu Kante
{
  const P = [{ x: 0, y: 0 }, { x: 0, y: 6 }, { x: 40, y: 0 }, { x: 40, y: 6 }];
  const gen2 = (ul) => S.generate({ type: 'colA', points: P.map((q) => ({ ...q })), params: { ...S.DEFAULTS.satin, underlay: ul, spacing: 0.4 } });
  const n0 = gen2('none').length;
  const ulOf = (ul) => { const a = gen2(ul); return a.slice(0, a.length - n0); };
  const edgeHits = (u) => u.filter((q) => q.y < 1 || q.y > 5).length;
  const dz = ulOf('zigzag'), sz = ulOf('zigzag1');
  // bei gleichem x liegen Hin- und Rückweg auf verschiedenen Kanten
  const mid = dz.slice(0, Math.floor(dz.length / 2)), back = dz.slice(Math.floor(dz.length / 2));
  let crossed = 0, tested = 0;
  for (const q of mid) { if (q.y > 1 && q.y < 5) continue; const r = back.find((w) => Math.abs(w.x - q.x) < 0.3 && (w.y < 1 || w.y > 5)); if (r) { tested++; if ((r.y > 3) !== (q.y > 3)) crossed++; } }
  ok(edgeHits(dz) > edgeHits(sz) * 1.6 && tested > 10 && crossed / tested > 0.9, `Doppelzickzack: ${edgeHits(dz)} Kantenpunkte (einfach ${edgeHits(sz)}), Rückweg gegenläufig ${crossed}/${tested}`);
}
if (fails) { console.log(fails + ' Fehler'); process.exit(1); }
