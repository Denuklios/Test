// Linien-Sticharten: Rückstich, Stielstich, Langettenstich, Motivlauf, Knötchen
require('../js/geometry.js'); require('../js/stitchgen.js');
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
if (fails) { console.log(fails + ' Fehler'); process.exit(1); }
