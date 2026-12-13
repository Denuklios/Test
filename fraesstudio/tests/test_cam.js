// Prüft Fräsbahnen und G-Code. Aufruf: node tests/test_cam.js
require('../js/core.js'); require('../js/fonts.js'); require('../js/ttf.js'); require('../js/shapes.js');
require('../js/tools.js'); require('../js/importers.js'); require('../js/cam.js'); require('../js/gcode.js'); require('../js/sim.js'); require('../js/camera.js');
const FS = globalThis.FS, S = FS.shapes, G = FS.geo;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEHL ') + m); if (!c) fails++; };
const near = (a, b, t = 0.02) => Math.abs(a - b) <= t;

const tools = FS.tools.DEFAULT_TOOLS;
const stock = { w: 200, h: 150, t: 10, material: 'weichholz', zeroXY: 'll', zeroZ: 'top', safeZ: 5 };
const machine = FS.tools.MACHINES.ttc450;
const sq = S.make('rect', { w: 40, h: 40, r: 0 }); sq.tf = FS.M.translate(50, 50);
const circ = S.make('ellipse', { rx: 10, ry: 10 }); circ.tf = FS.M.translate(120, 50);
const objects = [sq, circ];
const ctx = { objects, tools, stock, machine };
const allXY = (res) => res.chains.flatMap((c) => c.pts);

// Kontur außen: Abstand = Werkzeugradius
let op = FS.cam.makeOp('profile', [sq.id], 't1');
op.depth = 3; op.ramp = false;
let r = FS.cam.compute(op, ctx);
let pts = allXY(r);
let b = G.bounds([pts]);
ok(near(b.w, 40 + 3.175, 0.05), `Kontur außen: Bahnbreite ${b.w.toFixed(3)} = 43,175`);
ok(near(Math.min(...pts.map((p) => p.z)), -3), 'Kontur außen: Endtiefe -3');
ok(r.chains.length === 2 && Math.min(...r.chains[0].pts.map((p) => p.z)) > -0.6, 'Kontur: Ritzgang (0,5 mm) und dann eine Kette mit allen Zustellungen');
const zs = [...new Set(pts.map((p) => +p.z.toFixed(3)))].sort((a, c) => a - c);
ok(zs.length >= 3, `Kontur: ${zs.length - 1} Zustellungen bei 1 mm`);
// Gleichlauf (Spindel im Uhrzeigersinn, Material links der Fahrtrichtung): außen gegen den Uhrzeigersinn
const lvl = pts.filter((p) => near(p.z, -3, 1e-6));
ok(G.signedArea(lvl) > 0, 'Kontur außen im Gleichlauf läuft gegen den Uhrzeigersinn');
{
  const dirOf = (o) => { const rr = FS.cam.compute(o, ctx); const q = rr.chains.flatMap((c) => c.pts).filter((p) => near(p.z, -2, 1e-6)); return G.signedArea(q); };
  const oi = FS.cam.makeOp('profile', [sq.id], 't1'); oi.side = 'inside'; oi.depth = 2; oi.ramp = false;
  ok(dirOf(oi) < 0, 'Kontur innen im Gleichlauf: im Uhrzeigersinn');
  ok(dirOf({ ...oi, direction: 'conventional' }) > 0, 'Kontur innen im Gegenlauf: gegen den Uhrzeigersinn');
  const opk = FS.cam.makeOp('pocket', [sq.id], 't1'); opk.depth = 2; opk.ramp = false;
  ok(dirOf(opk) < 0, 'Tasche im Gleichlauf: Außenrand im Uhrzeigersinn');
  ok(dirOf({ ...opk, strategy: 'raster' }) < 0, 'Tasche (Zeilen): Randbahn im Gleichlauf im Uhrzeigersinn');
}

// Kontur innen
op = FS.cam.makeOp('profile', [circ.id], 't1'); op.side = 'inside'; op.depth = 2; op.ramp = true;
r = FS.cam.compute(op, ctx);
pts = allXY(r);
const rad = Math.max(...pts.map((p) => Math.hypot(p.x - 120, p.y - 50)));
ok(near(rad, 10 - 1.5875, 0.03), `Kontur innen: Radius ${rad.toFixed(3)} = 8,4125`);
ok(pts.some((p, i) => i > 0 && p.z < 0 && pts[i - 1].z > p.z && G.dist(p, pts[i - 1]) > 0.1), 'Kontur innen: schräg eintauchen (Rampe)');

// Haltestege
op = FS.cam.makeOp('profile', [sq.id], 't1'); op.depth = 6; op.tabs = true; op.tabCount = 4; op.tabHeight = 2; op.ramp = false;
r = FS.cam.compute(op, ctx);
pts = allXY(r);
const atTab = pts.filter((p) => near(p.z, -4, 1e-6)).length;
ok(atTab > 4 && r.tabs.length === 4, `Haltestege: 4 Stege, ${atTab} Punkte auf Steghöhe`);

// Tasche
op = FS.cam.makeOp('pocket', [sq.id], 't1'); op.depth = 2;
r = FS.cam.compute(op, ctx);
pts = allXY(r);
b = G.bounds([pts]);
ok(near(b.w, 40 - 3.175, 0.05), `Tasche: äußerste Bahn ${b.w.toFixed(3)} = 36,825`);
ok(r.chains.length <= 4, `Tasche: wenige Ketten (${r.chains.length}), Bahnen werden verbunden`);
op.strategy = 'raster';
r = FS.cam.compute(op, ctx);
ok(r.chains.length > 0 && r.warnings.length === 0, `Tasche Zeilen: ${r.chains.length} Ketten`);
{
  const pf = FS.cam.makeOp('pocket', [sq.id], 't1'); pf.depth = 2; pf.allowance = 0.3; pf.finishPass = true;
  const rf = FS.cam.compute(pf, ctx), last = rf.chains[rf.chains.length - 1].pts;
  const bf = G.bounds([last]);
  ok(near(bf.w, 40 - 3.175, 0.05) && near(Math.min(...last.map((p) => p.z)), -2), `Tasche mit Aufmaß 0,3 + Schlichtgang: Wand auf Endmaß (${bf.w.toFixed(3)})`);
  const bRough = G.bounds([rf.chains.slice(0, -1).flatMap((c) => c.pts)]);
  ok(near(bRough.w, 40 - 3.175 - 0.6, 0.05), `Tasche: Schruppen lässt 0,3 mm stehen (${bRough.w.toFixed(3)})`);
}

// Tasche mit Insel (Text "O")
const txt = S.make('text', { text: 'O', font: 'Archivo Black', size: 40, align: 'left', spacing: 0 });
txt.tf = FS.M.translate(20, 20);
ok(S.rings([txt]).length === 2, 'Text "O": zwei Ringe');
ctx.objects = [sq, circ, txt];

// Bohren
op = FS.cam.makeOp('drill', [circ.id], 't10'); op.depth = 5; op.peck = 2;
r = FS.cam.compute(op, ctx);
pts = allXY(r);
ok(r.chains.length === 1 && pts.every((p) => near(p.x, 120) && near(p.y, 50)) && near(Math.min(...pts.map((p) => p.z)), -5), 'Bohren mit Bohrer: senkrecht, Tiefe 5, Entspänen');
op.toolId = 't1';
r = FS.cam.compute(op, ctx);
pts = allXY(r);
ok(near(Math.max(...pts.map((p) => Math.hypot(p.x - 120, p.y - 50))), 10 - 1.5875, 0.03), 'Bohren 20 mm mit 3,175er: Helix-Fräsen');

// V-Carving: Quadrat mit 90°-V-Fräser -> Mitte tiefste Stelle = halbe Breite / tan(45°)
const small = S.make('rect', { w: 10, h: 10, r: 0 }); small.tf = FS.M.translate(30, 120);
ctx.objects.push(small);
op = FS.cam.makeOp('vcarve', [small.id], 't7');
r = FS.cam.compute(op, ctx);
pts = allXY(r);
const minZ = Math.min(...pts.map((p) => p.z));
ok(near(minZ, -5, 0.15), `V-Carving Quadrat 10 mm, 90°: tiefste Stelle ${minZ.toFixed(2)} ≈ -5`);
ok(pts.every((p) => p.x >= 25 - 1e-6 && p.x <= 35 + 1e-6), 'V-Carving bleibt innerhalb der Form');
op.maxDepth = 2; op.clearToolId = 't1';
r = FS.cam.compute(op, ctx);
ok(near(Math.min(...allXY(r).map((p) => p.z)), -2, 1e-6) && r.clear && r.clear.chains.length > 0, 'V-Carving mit Maximaltiefe 2: flacher Boden wird ausgeräumt');
op = FS.cam.makeOp('vcarve', [txt.id], 't6');
const t0 = Date.now();
r = FS.cam.compute(op, ctx);
ok(r.chains.length === 2 && r.warnings.every((w) => /breiter/.test(w)), `V-Carving Text "O": 2 Ketten in ${Date.now() - t0} ms (Hinweis auf breite Stellen: ${r.warnings.length ? "ja" : "nein"})`);

// Relief: Halbkugel als Höhenbild
const N = 101, f = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i - 50) / 50, y = (j - 50) / 50; f[j * N + i] = Math.sqrt(Math.max(0, 1 - x * x - y * y)); }
const rel = FS.relief.makeRelief('Kuppel', N, N, f, 40, 40, 5);
rel.tf = FS.M.translate(150, 100);
ctx.objects.push(rel);
op = FS.cam.makeOp('relief_finish', [rel.id], 't8');
r = FS.cam.compute(op, ctx);
pts = allXY(r);
ok(r.chains.length === 1 && near(Math.max(...pts.map((p) => p.z)), 0, 0.05) && near(Math.min(...pts.map((p) => p.z)), -5, 0.05), 'Relief schlichten: Höhen 0 bis -5');
op = FS.cam.makeOp('relief_rough', [rel.id], 't1');
r = FS.cam.compute(op, ctx);
pts = allXY(r);
ok(r.chains.length > 0 && Math.min(...pts.map((p) => p.z)) >= -5 + 0.5 - 1e-6, `Relief schruppen: Aufmaß bleibt stehen (${r.chains.length} Ketten)`);

// Relief per Simulation prüfen: nichts zu tief, kein Eilgang durchs Material, Schlichten nah an der Sollfläche
{
  const st = { ...stock, w: 200, h: 150 };
  const c2 = { ...ctx, stock: st };
  const rough = FS.cam.compute(FS.cam.makeOp('relief_rough', [rel.id], 't1'), c2);
  const fin = FS.cam.compute(FS.cam.makeOp('relief_finish', [rel.id], 't8'), c2);
  const g = FS.gcode.build([rough, fin], c2);
  const sim = FS.sim.create(st, 0.25);
  const S0 = FS.cam.reliefSampler(rel);
  FS.sim.run(sim, g.moves.filter((m) => m.op === 0), null, Infinity);
  let gouge = 0, maxRest = 0;
  for (let y = 102 - 15; y <= 102 + 15; y += 0.5) for (let x = 150 - 15; x <= 150 + 15; x += 0.5) {
    const want = S0.at(x, y), h = FS.sim.heightAt(sim, x, y);
    if (want === null) continue;
    if (h < want - 0.05) gouge++;
    maxRest = Math.max(maxRest, h - want);
  }
  ok(gouge === 0 && sim.warnings.size === 0, `Relief schruppen: nichts zu tief, keine Eilgänge im Material (${sim.warnings.size})`);
  FS.sim.run(sim, g.moves, null, Infinity);
  const dev = [];
  let gouge2 = 0;
  for (let y = 100 - 12; y <= 100 + 12; y += 0.5) for (let x = 150 - 12; x <= 150 + 12; x += 0.5) {
    const want = S0.at(x, y), h = FS.sim.heightAt(sim, x, y);
    if (want === null) continue;
    if (h < want - 0.08) gouge2++;
    dev.push(h - want);
  }
  dev.sort((a2, b2) => a2 - b2);
  const med = dev[dev.length >> 1];
  ok(gouge2 === 0 && med < 0.08 && sim.warnings.size === 0, `Relief schlichten: Abweichung Median ${med.toFixed(3)} mm, Rest nach Schruppen max ${maxRest.toFixed(2)} mm`);
}

// Relief mit Trichter und Verlauf (schwarz = tief): kein Eilgang durch stehendes Material
{
  const W = 300, H = 200, f = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 1;
    const d = Math.hypot(x - 90, y - 100);
    if (d < 70) v = d / 70;
    if (x > 180 && x < 280 && y > 40 && y < 160) v = (x - 180) / 100;
    f[y * W + x] = v;
  }
  const o = FS.relief.makeRelief('g', W, H, f, 240, 160, 5);
  o.tf = FS.M.translate(150, 100);
  const st = { ...stock, w: 300, h: 200, t: 18 };
  const c3 = { objects: [o], tools, stock: st, machine };
  const g = FS.gcode.build([FS.cam.compute(FS.cam.makeOp('relief_rough', [o.id], 't1'), c3)], c3);
  const sim = FS.sim.create(st);
  FS.sim.run(sim, g.moves, null, Infinity);
  ok(sim.warnings.size === 0, 'Relief aus Graustufenbild: keine Eilgänge im Material');
}

// Rampe darf zwischen den Ebenen nicht quer durchs Teil schneiden (Kreis r=3, Rechteck)
{
  for (const o of [S.make('ellipse', { rx: 3, ry: 3 }), sq]) {
    if (o !== sq) o.tf = FS.M.translate(150, 100);
    const pr = FS.cam.makeOp('profile', [o.id], 't1'); pr.depth = 3; pr.ramp = true; pr.rampLen = 10;
    const rr = FS.cam.compute(pr, { ...ctx, objects: o === sq ? objects : [...objects, o] });
    const rings = S.rings([o]);
    let worst = Infinity;
    for (const c of rr.chains) for (let i = 1; i < c.pts.length; i++) {
      const a = c.pts[i - 1], b = c.pts[i];
      if (b.z > -0.01) continue;
      for (let k = 0; k <= 8; k++) {
        const p = G.lerp(a, b, k / 8);
        let d = Infinity;
        for (const ring of rings) for (let j = 0; j < ring.length; j++) d = Math.min(d, G.segDist(p, ring[j], ring[(j + 1) % ring.length]));
        worst = Math.min(worst, G.pointInPoly(p, rings[0]) ? -d : d);
      }
    }
    ok(worst > 1.5875 - 0.03, `Kontur mit Rampe: Fräsermitte bleibt ${worst.toFixed(3)} mm vom Teil (≥ Radius 1,5875)`);
  }
}
// Haltestege: Schlichtgang setzt sie an dieselbe Stelle; zu kleine Teile werden gemeldet
{
  const ot = FS.cam.makeOp('profile', [circ.id], 't1'); ot.depth = 6; ot.tabs = true; ot.allowance = 0.5; ot.finishPass = true; ot.score = false;
  const rt = FS.cam.compute(ot, ctx);
  const mid = (sg) => ({ x: (sg[0].x + sg[1].x) / 2, y: (sg[0].y + sg[1].y) / 2 });
  const half = rt.tabs.length / 2, roughT = rt.tabs.slice(0, half).map(mid), finT = rt.tabs.slice(half).map(mid);
  ok(half === 4 && finT.every((q) => roughT.some((p) => G.dist(p, q) < 1.5)), `Schlichtgang: Stege an denselben Stellen wie beim Schruppen (${rt.tabs.length} Stege)`);
  const tiny = S.make('ellipse', { rx: 3, ry: 3 }); tiny.tf = FS.M.translate(150, 120);
  const ot2 = FS.cam.makeOp('profile', [tiny.id], 't1'); ot2.depth = 6; ot2.tabs = true; ot2.tabCount = 4; ot2.tabWidth = 6;
  const rt2 = FS.cam.compute(ot2, { ...ctx, objects: [tiny] });
  ok(rt2.tabs.length < 4 && (rt2.tabs.length > 0 || rt2.warnings.some((w) => /Haltestege/.test(w))), `Kleines Teil: Stege reduziert (${rt2.tabs.length}) oder Warnung`);
}

// Dogbones: Fräser erreicht die Ecken einer eckigen Tasche (Fräsermitte bis auf Radius an die Ecke)
{
  const dp = FS.cam.makeOp('pocket', [sq.id], 't1'); dp.depth = 2; dp.dogbone = true;
  const pts2 = FS.cam.compute(dp, ctx).chains.flatMap((c) => c.pts);
  const corners = [[30, 30], [70, 30], [70, 70], [30, 70]].map(([x, y]) => Math.min(...pts2.map((p) => Math.hypot(p.x - x, p.y - y))));
  ok(corners.every((d) => Math.abs(d - 1.5875) < 0.03), `Dogbones Tasche: Fräser reicht in alle 4 Ecken (Abstand Mitte–Ecke ${corners.map((d) => d.toFixed(2)).join(', ')})`);
  const dn = FS.cam.compute({ ...dp, dogbone: false }, ctx).chains.flatMap((c) => c.pts);
  ok(Math.min(...dn.map((p) => Math.hypot(p.x - 30, p.y - 30))) > 2.2, 'Ohne Dogbones bleibt die Ecke rund (Radius)');
  const di = FS.cam.makeOp('profile', [sq.id], 't1'); di.side = 'inside'; di.depth = 2; di.dogbone = true;
  const pi2 = FS.cam.compute(di, ctx).chains.flatMap((c) => c.pts);
  ok(Math.abs(Math.min(...pi2.map((p) => Math.hypot(p.x - 70, p.y - 70))) - 1.5875) < 0.03, 'Dogbones Kontur innen: Ecke erreicht');
  const dout = FS.cam.makeOp('profile', [sq.id], 't1'); dout.depth = 2; dout.dogbone = true;
  const po = FS.cam.compute(dout, ctx).chains.flatMap((c) => c.pts);
  const minD = Math.min(...po.map((p) => Math.min(...[[30, 30], [70, 70]].map(([x, y]) => Math.hypot(p.x - x, p.y - y)))));
  ok(minD > 1.5, 'Dogbones Kontur außen: konvexe Ecken bleiben unangetastet (kein Einschnitt ins Teil)');
}

// Vorritzen: flacher Gleichlauf-Schnitt auf der Endkontur vor dem tiefen Fräsen
{
  const o1 = FS.cam.makeOp('profile', [sq.id], 't1'); o1.depth = 3; o1.score = true; o1.tabs = true;
  const r1 = FS.cam.compute(o1, ctx), r0 = FS.cam.compute({ ...o1, score: false }, ctx);
  const zmin = (c) => Math.min(...c.pts.map((p) => p.z));
  ok(r1.chains.length === r0.chains.length + 1, 'Vorritzen: zusätzlicher Durchgang');
  ok(near(zmin(r1.chains[0]), -0.5, 0.001), `Vorritzen: erster Durchgang nur 0,5 mm tief (${zmin(r1.chains[0]).toFixed(2)})`);
  ok(near(zmin(r1.chains[1]), -3, 0.001) && r1.chains[0].pts.every((p) => p.z <= 0 && p.z >= -0.5 - 1e-9), 'Vorritzen: danach volle Tiefe, Ritzgang ohne Haltestege');
}

// G-Code
const res = [FS.cam.compute(FS.cam.makeOp('profile', [sq.id], 't1'), ctx), FS.cam.compute(FS.cam.makeOp('vcarve', [small.id], 't7'), ctx)];
const gc = FS.gcode.build(res, { ...ctx, name: 'Test' });
ok(/^G21 G90 G94 G17$/m.test(gc.text) && /M3 S\d+/.test(gc.text) && /M0/.test(gc.text) && /M2\s*$/.test(gc.text), 'G-Code: Kopf, Spindel, Werkzeugwechsel (M0), Ende');
ok(!/[^\x00-\x7f]/.test(gc.text), 'G-Code enthält nur ASCII');
ok(gc.time > 10, `Laufzeit geschätzt: ${FS.gcode.fmtTime(gc.time)}`);
const back = FS.gcode.parse(gc.text);
const cutBack = back.filter((m) => !m.rapid);
ok(cutBack.some((m) => near(m.x, 50 - 20 - 1.5875, 0.002) && near(m.z, -3, 0.002)), 'G-Code einlesen: Koordinaten stimmen');
const st2 = { ...stock, zeroXY: 'c', zeroZ: 'bottom' };
const gc2 = FS.gcode.build(res, { ...ctx, stock: st2 });
const back2 = FS.gcode.parse(gc2.text).filter((m) => !m.rapid);
ok(back2.some((m) => near(m.x, 50 - 20 - 1.5875 - 100, 0.002) && near(m.z, 10 - 3, 0.002)), 'Nullpunkt Mitte / Tisch wird eingerechnet');
ok(FS.gcode.parse('G0 X0 Y0\nG2 X10 Y0 I5 J0\n').length > 4, 'G2-Bögen werden aufgelöst');
{
  // erste Fahrt gibt immer X und Y aus (Maschine steht irgendwo)
  const firstG0 = gc.text.split('\n').find((l) => /^G0 .*[XY]/.test(l));
  ok(/X/.test(firstG0) && /Y/.test(firstG0), `Erste Fahrt enthält X und Y („${firstG0}“)`);
  // gleiche Fräse, andere Drehzahl in der zweiten Bahn: neuer S-Wert
  const a1 = FS.cam.makeOp('pocket', [sq.id], 't1'); a1.depth = 1;
  const a2 = FS.cam.makeOp('profile', [sq.id], 't1'); a2.depth = 1; a2.rpm = 4000;
  const g2 = FS.gcode.build([FS.cam.compute(a1, ctx), FS.cam.compute(a2, ctx)], ctx);
  ok((g2.text.match(/M3 S\d+/g) || []).length === 2 && /M3 S500/.test(g2.text), 'Andere Drehzahl bei gleichem Werkzeug wird mit neuem S-Wert ausgegeben');
}
{
  // schief aufgelegtes Werkstück: Bahnen werden um den Nullpunkt gedreht
  const rot = (10 * Math.PI) / 180;
  const gr = FS.gcode.build(res, { ...ctx, name: 'Test', rot });
  const a = FS.gcode.parse(gc.text).filter((m) => !m.rapid), b2 = FS.gcode.parse(gr.text).filter((m) => !m.rapid);
  ok(a.length === b2.length && /Gedreht um 10 Grad/.test(gr.text), 'Drehung: gleiche Anzahl Schnitte, Kommentar vorhanden');
  const worst = a.reduce((w, m, i) => Math.max(w, Math.hypot(m.x * Math.cos(rot) - m.y * Math.sin(rot) - b2[i].x, m.x * Math.sin(rot) + m.y * Math.cos(rot) - b2[i].y)), 0);
  ok(worst < 0.002, `Drehung um 10°: jeder Punkt stimmt (Abweichung ${worst.toFixed(4)} mm)`);
  ok(Math.abs(gr.time - gc.time) < 1, 'Laufzeit durch Drehung unverändert');
}

// Bögen: G2/G3 statt vieler kurzer Geraden – gleiche Bahn, GRBL-taugliche Radien
for (const rot of [0, 0.3]) {
  const rs2 = [FS.cam.compute(FS.cam.makeOp('profile', [circ.id], 't1'), ctx), FS.cam.compute(FS.cam.makeOp('pocket', [circ.id], 't1'), ctx), FS.cam.compute(FS.cam.makeOp('vcarve', [small.id], 't7'), ctx)];
  const lin = FS.gcode.build(rs2, { ...ctx, arcs: false, rot }), arc = FS.gcode.build(rs2, { ...ctx, rot });
  const nArc = (arc.text.match(/^G[23] /gm) || []).length;
  ok(nArc > 5 && FS.gcode.lineCount(arc.text) < FS.gcode.lineCount(lin.text) * 0.7, `Bögen${rot ? ' (gedreht)' : ''}: ${nArc} G2/G3, ${FS.gcode.lineCount(arc.text)} statt ${FS.gcode.lineCount(lin.text)} Zeilen`);
  // Radius am Start und Ende gleich (sonst GRBL-Fehler 33)
  let px = 0, py = 0, worstR = 0;
  for (const l of arc.text.split('\n')) {
    const w = (k) => { const mm = new RegExp(k + '(-?[\\d.]+)').exec(l); return mm ? +mm[1] : null; };
    if (/^G[23] /.test(l)) { const cx = px + w('I'), cy = py + w('J'); worstR = Math.max(worstR, Math.abs(Math.hypot(px - cx, py - cy) - Math.hypot(w('X') - cx, w('Y') - cy))); }
    if (/^G[0123] /.test(l)) { if (w('X') !== null) px = w('X'); if (w('Y') !== null) py = w('Y'); }
  }
  ok(worstR < 0.004, `Bögen: Radius Start/Ende stimmt (max. Abweichung ${worstR.toFixed(4)} mm)`);
  // jede Bogenbahn liegt auf der ursprünglichen Bahn
  const A = FS.gcode.parse(arc.text).filter((m2) => !m2.rapid), B = FS.gcode.parse(lin.text).filter((m2) => !m2.rapid);
  let worst = 0, bi = 0;
  for (const q of A) {
    let d = Infinity;
    for (let k = Math.max(1, bi - 50); k < Math.min(B.length, bi + 4000); k++) {
      if (Math.abs(B[k].z - q.z) > 1e-6 || Math.abs(B[k - 1].z - q.z) > 1e-6) continue;
      const dd = G.segDist(q, B[k - 1], B[k]);
      if (dd < d) { d = dd; if (dd < 1e-3) { bi = k; break; } }
    }
    if (d < Infinity) worst = Math.max(worst, d);
  }
  ok(worst < 0.02, `Bögen: Abweichung von der Bahn max. ${worst.toFixed(4)} mm`);
}

// Höhenkarte: Oberfläche ist schräg (0 links, +1 mm rechts) – Bahnen folgen ihr
{
  const map = { x0: 0, y0: 0, dx: 100, dy: 100, nx: 3, ny: 2, z: [[0, 1, 2], [0, 1, 2]] };
  ok(near(FS.gcode.heightAt(map, 50, 30), 0.5, 1e-9) && near(FS.gcode.heightAt(map, 250, 0), 2, 1e-9) && near(FS.gcode.heightAt(map, -9, 0), 0, 1e-9), 'Höhenkarte: Zwischenwerte und Ränder');
  const lv = FS.gcode.level('G21 G90\nG0 X0 Y0 Z5\nG1 Z-1 F100\nG1 X100 Y0\nG2 X120 Y20 I0 J20\nG0 Z5\n', map);
  const mv = FS.gcode.parse(lv).filter((m2) => !m2.rapid);
  const bad = mv.filter((m2) => Math.abs(m2.z - (-1 + FS.gcode.heightAt(map, m2.x, m2.y))) > 0.002);
  ok(mv.length > 50 && bad.length === 0, `Höhenkarte: alle ${mv.length} Schnittpunkte folgen der Oberfläche`);
  let threw = false; try { FS.gcode.level('G91\nG1 X10\n', map); } catch (e) { threw = true; }
  ok(threw, 'Höhenkarte: relatives Programm wird abgelehnt');
}

// Inlay: Tasche und (gespiegelter) Einleger simulieren, Einleger umdrehen und einsetzen – er muss passen
{
  const st3 = { w: 120, h: 80, t: 10, material: 'weichholz', zeroXY: 'll', zeroZ: 'top', safeZ: 5 };
  const tx = S.make('text', { text: 'Ab', font: 'Archivo Black', size: 40, align: 'left', spacing: 0 }); tx.tf = FS.M.translate(20, 25);
  const c3 = { objects: [tx], tools, stock: st3, machine };
  const simOf = (role) => {
    const o = FS.cam.makeOp('inlay', [tx.id], 't6'); o.role = role; o.depth = 3; o.gap = 0.5; o.clearToolId = 't1';
    const rr = FS.cam.compute(o, c3), gg = FS.gcode.build([rr], { ...c3, arcs: false });
    const sm = FS.sim.create(st3, 0.15); FS.sim.run(sm, gg.moves, null, Infinity); return sm;
  };
  const Fs = simOf('female'), Ms = simOf('male');
  const bb3 = G.bounds(S.rings([tx])), cx3 = (bb3.x0 + bb3.x1) / 2, cl = Fs.cell;
  const Mv = (x, y) => { const i = Math.round(x / cl), j = Math.round(y / cl); return i < 0 || j < 0 || i >= Ms.nx || j >= Ms.ny ? 99 : -Ms.h[j * Ms.nx + i]; };
  let c0 = Infinity, wallMax = 0;
  // nur im Bereich, den der ausgesägte Einleger (Form + 6 mm Rand) überdeckt
  const inArea = (i, j) => i * cl > bb3.x0 - 6 && i * cl < bb3.x1 + 6 && j * cl > bb3.y0 - 6 && j * cl < bb3.y1 + 6;
  for (let j = 0; j < Fs.ny; j++) for (let i = 0; i < Fs.nx; i++) if (inArea(i, j)) c0 = Math.min(c0, -Fs.h[j * Fs.nx + i] + Mv(2 * cx3 - i * cl, j * cl));
  for (let j = 0; j < Fs.ny; j++) for (let i = 0; i < Fs.nx; i++) { const v = -Fs.h[j * Fs.nx + i]; if (v > 0.3 && v < 2.3) wallMax = Math.max(wallMax, v + Mv(2 * cx3 - i * cl, j * cl) - c0); }
  ok(c0 > 2.5 - 0.35 && c0 <= 2.5 + 0.05, `Inlay: Einleger taucht ${c0.toFixed(2)} mm ein (geplant 2,5 = Tiefe − Leimspalt)`);
  ok(wallMax < 0.6, `Inlay: Fuge an den Wänden höchstens ${wallMax.toFixed(2)} mm`);
}

// V-Carving-Genauigkeit: erreichte Tiefe gegen ideale Tiefe (Abstand zum Rand / tan, begrenzt) – auch an Abzweigungen
{
  const st4 = { w: 110, h: 70, t: 10, material: 'weichholz', zeroXY: 'll', zeroZ: 'top', safeZ: 5 };
  const tv = S.make('text', { text: 'AHk', font: 'Archivo Black', size: 30, align: 'left', spacing: 0 }); tv.tf = FS.M.translate(10, 25);
  const c4 = { objects: [tv], tools, stock: st4, machine };
  const ov = FS.cam.makeOp('vcarve', [tv.id], 't6'); ov.maxDepth = 2; ov.clearToolId = 't1';
  const gv = FS.gcode.build([FS.cam.compute(ov, c4)], { ...c4, arcs: false });
  const sv = FS.sim.create(st4, 0.15); FS.sim.run(sv, gv.moves, null, Infinity);
  const rings = S.rings([tv]), tn = Math.tan(Math.PI / 6);
  let worst = 0, over = 0;
  for (let j = 0; j < sv.ny; j += 2) for (let i = 0; i < sv.nx; i += 2) {
    const q = { x: i * sv.cell, y: j * sv.cell }, A = -sv.h[j * sv.nx + i];
    let inside = 0; for (const rg of rings) if (G.pointInPoly(q, rg)) inside ^= 1;
    let d = Infinity; for (const rg of rings) for (let k = 0; k < rg.length; k++) d = Math.min(d, G.segDist(q, rg[k], rg[(k + 1) % rg.length]));
    if (!inside) { if (d > 0.3) over = Math.max(over, A); continue; }
    worst = Math.max(worst, Math.min(d / tn, 2) - A);
  }
  ok(worst < 0.7, `V-Carving: höchstens ${worst.toFixed(2)} mm zu flach (vorher bis 2 mm an Abzweigungen und in Ecken)`);
  ok(over < 0.15, `V-Carving: außerhalb der Form nichts weggefräst (max. ${over.toFixed(2)} mm)`);
}

// Unterschneidung (Kerning): „AV“ sitzt enger als A und V einzeln
{
  const w = (t, f) => G.bounds(FS.ttf.textRings(t, { font: f, size: 40 })).w;
  for (const f of ['Montserrat', 'Archivo Black', 'Lato', 'Playfair Display']) ok(w('AV', f) < w('A', f) + w('V', f) - 0.5, `Kerning ${f}: AV ${w('AV', f).toFixed(1)} mm statt ${(w('A', f) + w('V', f)).toFixed(1)} mm`);
  ok(FS.ttf.names().length >= 57, `${FS.ttf.names().length} Schriften eingebaut`);
}

// V-Carving: keine „Fransen“ (kurze Ausreißer der Bahn zum Rand) an glatten Kurven
{
  let spikes = 0;
  for (const font of ['Cinzel', 'Playfair Display', 'Lora']) {
    const ts = S.make('text', { text: 'AS', font, size: 40, align: 'left', spacing: 0 }); ts.tf = FS.M.translate(10, 10);
    const rs = FS.cam.compute(FS.cam.makeOp('vcarve', [ts.id], 't7'), { ...ctx, objects: [ts] });
    for (const c of rs.chains) for (let i = 1; i < c.pts.length - 1; i++) {
      const a = c.pts[i - 1], b = c.pts[i], d = c.pts[i + 1];
      if (a.rapid || d.rapid || b.z === 0) continue;
      const da = G.dist(a, b), db = G.dist(b, d);
      if (da > 0.3 && db > 0.3 && G.dist(a, d) < 0.5 * (da + db)) spikes++;
    }
  }
  ok(spikes === 0, `V-Carving an Kurven ohne Fransen (${spikes} Ausreißer in Cinzel, Playfair, Lora)`);
}

// Simulation
const sim = FS.sim.create(stock, 0.5);
FS.sim.run(sim, gc.moves, null, Infinity);
const hz = FS.sim.heightAt(sim, 50, 50 + 20 + 1.5875);
ok(near(hz, -3, 0.3), `Simulation: Material an der Konturbahn auf ${hz.toFixed(2)} abgetragen`);
ok(near(FS.sim.heightAt(sim, 50, 50), 0, 1e-6), 'Simulation: Teil bleibt stehen');

// Importe
const dxf = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LINE', '10', '0', '20', '0', '11', '10', '21', '0', '0', 'LINE', '10', '10', '20', '0', '11', '10', '21', '10', '0', 'LINE', '10', '10', '20', '10', '11', '0', '21', '0', '0', 'CIRCLE', '10', '5', '20', '5', '40', '2', '0', 'LWPOLYLINE', '90', '2', '70', '1', '10', '20', '20', '0', '42', '1', '10', '30', '20', '0', '42', '1', '0', 'ENDSEC', '0', 'EOF'].join('\n');
const dl = FS.importers.parseDXF(dxf);
ok(dl.filter((l) => l.closed).length === 3, `DXF: Dreieck aus Linien geschlossen, Kreis, Polylinie mit Bögen (${dl.length} Züge)`);
const pl = dl.find((l) => l.closed && l.pts.some((p) => p.x > 19));
ok(pl && near(Math.abs(G.signedArea(pl.pts)), Math.PI * 25, 0.3), 'DXF: Bögen (bulge) ergeben Kreis mit r = 5');
const pd = FS.importers.parsePathD('M0 0 L10 0 L10 10 Z M20 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0z');
ok(pd.length === 2 && pd.every((p) => p.closed) && near(Math.abs(G.signedArea(pd[1].pts)), Math.PI * 25, 0.3), 'SVG-Pfad: Linien und Bögen');
const bin = new Uint8Array(20 * 20); for (let j = 5; j < 15; j++) for (let i = 5; i < 15; i++) bin[j * 20 + i] = 1;
const tr = FS.importers.traceBinary(bin, 20, 20);
ok(tr.length === 1 && near(Math.abs(G.signedArea(tr[0])), 100, 15), 'Nachzeichnen: Quadrat erkannt');
const stl = new ArrayBuffer(84 + 50); const dv = new DataView(stl); dv.setUint32(80, 1, true);
[0, 0, 0, 10, 0, 0, 0, 10, 5].forEach((v, k) => dv.setFloat32(84 + 12 + k * 4, v, true));
const ras = FS.importers.rasterSTL(FS.importers.parseSTL(stl), 50);
ok(ras.nx > 40 && near(ras.zr, 5), 'STL: Dreieck gerastert');

// Reihenfolge: Buchstabe für Buchstabe fertig (alle Tiefen), dann der nächste – in Leserichtung
{
  const mkText = (text, extra = {}) => { const o = S.make('text', { text, font: 'Archivo Black', size: 40, align: 'left', spacing: 0, lineHeight: 1.3, ...extra }); o.tf = FS.M.translate(10, 150); return o; };
  const shapesOf = (o) => FS.poly.nest(S.rings([o]));
  // zu welchem Buchstaben gehört ein Punkt? (nächster Umriss)
  const letterOf = (shapes, q) => {
    let best = -1, bd = Infinity;
    shapes.forEach((sh, i) => { for (const r of [sh.outer, ...sh.holes]) for (let k = 0; k < r.length; k++) { const d = G.segDist(q, r[k], r[(k + 1) % r.length]); if (d < bd) { bd = d; best = i; } } });
    return best;
  };
  const runs = (shapes, chains) => {
    const seq = [];
    for (const ch of chains) for (const q of ch.pts) { if (q.rapid) continue; const l = letterOf(shapes, q); if (seq[seq.length - 1] !== l) seq.push(l); }
    return seq;
  };
  const cx = (sh) => G.bounds([sh.outer]).x0 + G.bounds([sh.outer]).w / 2;
  const cy = (sh) => G.bounds([sh.outer]).y0 + G.bounds([sh.outer]).h / 2;
  const t1 = mkText('Hallo');
  const sh1 = shapesOf(t1);
  const readOrder1 = sh1.map((_, i) => i).sort((a2, b2) => cx(sh1[a2]) - cx(sh1[b2]));
  const ctx5 = { objects: [t1], tools, stock: { ...stock, w: 300, h: 200, t: 12 }, machine };
  const check = (name, res, shapes, expected) => {
    const seq = runs(shapes, res.chains);
    ok(seq.length === shapes.length && seq.every((v, i) => v === expected[i]), `${name}: ${seq.length} Buchstaben nacheinander, jeder nur einmal, von links nach rechts (${seq.join(',')})`);
  };
  const levelsIn = (res) => new Set(res.chains.flatMap((c) => c.pts.map((q) => +q.z.toFixed(2)))).size;
  let o5 = FS.cam.makeOp('pocket', [t1.id], 't1'); o5.depth = 6; o5.ramp = true;
  let r5 = FS.cam.compute(o5, ctx5);
  ok(r5.chains.flatMap((c) => c.pts).some((q) => near(q.z, -6, 1e-6)), 'Tasche Text: erreicht die volle Tiefe (6 mm)');
  check('Tasche (Spirale)', r5, sh1, readOrder1);
  o5.strategy = 'raster'; r5 = FS.cam.compute(o5, ctx5);
  check('Tasche (Zeilen)', r5, sh1, readOrder1);
  const o6 = FS.cam.makeOp('engrave', [t1.id], 't6'); o6.depth = 1;
  check('Gravieren', FS.cam.compute(o6, ctx5), sh1, readOrder1);
  // V-Carving mit Ausräumen (Ausräum-Abschnitt Buchstabe für Buchstabe)
  const o7 = FS.cam.makeOp('vcarve', [t1.id], 't6'); o7.maxDepth = 2; o7.clearToolId = 't1';
  const r7 = FS.cam.compute(o7, ctx5);
  check('V-Carving', r7, sh1, readOrder1);
  ok(r7.clear && r7.clear.chains.length > 0, 'V-Carving: Ausräumen vorhanden');
  check('V-Carving Ausräumen', { chains: r7.clear.chains }, sh1.filter((sh) => G.bounds([sh.outer]).w > 12), readOrder1.filter((i) => G.bounds([sh1[i].outer]).w > 12).map((i, k, arr) => i).map((i) => sh1.filter((sh) => G.bounds([sh.outer]).w > 12).indexOf(sh1[i])));
  // Kontur außen: Buchstaben auseinander ziehen, damit jeder seine eigene Bahn hat; Löcher vor der Außenkontur
  const t2 = mkText('Hao', { size: 60, spacing: 12 });
  const sh2 = shapesOf(t2);
  const o8 = FS.cam.makeOp('profile', [t2.id], 't1'); o8.depth = 4; o8.ramp = false; o8.tabs = false;
  const r8 = FS.cam.compute(o8, { ...ctx5, objects: [t2] });
  const lettersOfChains = r8.chains.map((ch) => letterOf(sh2, ch.pts[ch.pts.length - 1]));
  const nondecr = lettersOfChains.every((v, i) => i === 0 || v >= lettersOfChains[i - 1]);
  const holesN = sh2.reduce((n, sh) => n + sh.holes.length, 0);
  ok(nondecr && r8.chains.length >= sh2.length + 1, `Kontur: Teil für Teil in Leserichtung (Bahnen je Buchstabe ${lettersOfChains.join(',')}), ${holesN} Löcher`);
  // Reihenfolge jedes Teils: Loch zuerst, Außenkontur zuletzt (Außenbahn ist die größte)
  const sizeOf = (ch) => G.bounds([ch.pts]).w * G.bounds([ch.pts]).h;
  let holeFirst = true;
  sh2.forEach((sh, li) => { const ch = r8.chains.filter((c, i) => lettersOfChains[i] === li); if (ch.length > 1 && sizeOf(ch[ch.length - 1]) < sizeOf(ch[0])) holeFirst = false; });
  ok(holeFirst, 'Kontur: bei Buchstaben mit Loch zuerst das Loch, zuletzt die Außenkontur');
  // zwei Zeilen: erst die obere, dann die untere (Lesereihenfolge)
  const t3 = mkText('Hi\nWo', { size: 35 });
  const sh3 = shapesOf(t3);
  const o9 = FS.cam.makeOp('pocket', [t3.id], 't1'); o9.depth = 3;
  const r9 = FS.cam.compute(o9, { ...ctx5, objects: [t3] });
  const seq3 = runs(sh3, r9.chains);
  const midY = (Math.max(...sh3.map(cy)) + Math.min(...sh3.map(cy))) / 2;
  const rows = seq3.map((i) => (cy(sh3[i]) > midY ? 0 : 1));
  const sorted = rows.every((v, i) => i === 0 || v >= rows[i - 1]);
  const inRow = [0, 1].every((rw) => { const xs = seq3.filter((i) => rows[seq3.indexOf(i)] === rw).map((i) => cx(sh3[i])); return xs.every((v, i) => i === 0 || v >= xs[i - 1]); });
  ok(sorted && inRow && seq3.length === sh3.length, `Zwei Zeilen: obere Zeile zuerst, jede von links nach rechts (${seq3.length} Teile)`);
  // Bohrungen in Leserichtung
  const hs = [[80, 20], [20, 20], [50, 60], [20, 60], [80, 60]].map(([x, y]) => { const e2 = S.make('ellipse', { rx: 2, ry: 2 }); e2.tf = FS.M.translate(x, y); return e2; });
  const rd = FS.cam.compute(FS.cam.makeOp('drill', hs.map((h) => h.id), 't10'), { ...ctx5, objects: hs });
  const order = rd.chains.map((c) => `${Math.round(c.pts[0].x)},${Math.round(c.pts[0].y)}`).join(' ');
  ok(order === '20,60 50,60 80,60 20,20 80,20', 'Bohren: obere Reihe zuerst, jede von links nach rechts (' + order + ')');
}

// Kamera: Entzerrung
{
  const C = FS.camera;
  const pts = [{ x: 0.2, y: 0.8 }, { x: 0.85, y: 0.75 }, { x: 0.8, y: 0.2 }, { x: 0.15, y: 0.25 }];
  const H = C.homography([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 50 }], pts);
  const q = C.applyH(H, { x: 100, y: 50 });
  ok(near(q.x, 0.8, 1e-9) && near(q.y, 0.2, 1e-9), 'Kamera: Homographie trifft die Bezugspunkte');
  // Kamerabild: linke Hälfte des Werkstücks schwarz, rechte weiß -> nach dem Entzerren wieder links/rechts
  const sw = 200, sh = 200, data = new Uint8ClampedArray(sw * sh * 4);
  const Hi = C.homography(pts, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 50 }]);
  for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
    const m = C.applyH(Hi, { x: (i + 0.5) / sw, y: (j + 0.5) / sh });
    const v = m.x < 50 ? 0 : 255;
    data.set([v, v, v, 255], (j * sw + i) * 4);
  }
  const w = C.warp({ data, w: sw, h: sh }, pts, { w: 100, h: 50 }, 1);
  const px = (x, y) => w.data[((50 - 1 - y) * w.w + x) * 4];
  ok(w.w === 100 && px(10, 25) < 30 && px(90, 25) > 225 && px(30, 5) < 30 && px(70, 45) > 225, 'Kamera: Bild wird aufs Werkstück entzerrt');
}

// Konischer Kugelfräser: Profil (Kugel geht tangential in den Kegel über)
{
  const tb = tools.find((t) => t.id === 't11');
  const pr = FS.tools.profile(tb);
  const rb = 0.25, a = (15 * Math.PI) / 180, r0 = rb * Math.cos(a);
  ok(pr(0) === 0 && near(pr(r0), rb * (1 - Math.sin(a)), 1e-9) && near(pr(r0 + 0.001) - pr(r0), 0.001 / Math.tan(a), 1e-4) && pr(2) === Infinity, 'Konischer Kugelfräser: Profil stetig, Kegel 15° je Seite, Schaft 3,175');
  ok(FS.tools.effD(tb) === 0.5 && FS.tools.cutParams(tb, 'weichholz', machine).rpm <= machine.maxRpm, 'Konischer Kugelfräser: Überlappung nach Spitze');
}

// 3D-Restmaterial: feine Rillen, die der 3,175er Kugelfräser nicht erreicht
{
  const N = 240, f = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / (N - 1), y = j / (N - 1);
    let v = 0.4 + 0.6 * Math.exp(-((x - 0.5) ** 2 + (y - 0.5) ** 2) * 6);
    if (Math.abs(Math.sin(x * Math.PI * 12)) < 0.35) v -= 0.25; // schmale Rillen (ca. 0,75 mm breit, 1 mm tief)
    f[j * N + i] = Math.max(0, v);
  }
  const rel2 = FS.relief.makeRelief('Rillen', N, N, f, 40, 40, 4);
  rel2.tf = FS.M.translate(60, 60);
  const st = { ...stock, w: 120, h: 120 };
  const c4 = { objects: [rel2], tools, stock: st, machine };
  const fin = FS.cam.compute(FS.cam.makeOp('relief_finish', [rel2.id], 't8'), c4);
  const restOp = FS.cam.makeOp('relief_rest', [rel2.id], 't11'); restOp.refToolId = 't8';
  const t0 = Date.now();
  const rest = FS.cam.compute(restOp, c4);
  ok(rest.chains.length > 0 && rest.warnings.length === 0, `Restmaterial: Bahnen nur in den Rillen (${Date.now() - t0} ms)`);
  const g = FS.gcode.build([fin, rest], c4);
  const sim = FS.sim.create(st, 0.1);
  const S0 = FS.cam.reliefSampler(rel2);
  const err = () => {
    let sum = 0, n = 0, gouge = 0;
    for (let y = 45; y <= 75; y += 0.1) for (let x = 45; x <= 75; x += 0.1) {
      const w = S0.at(x, y), h = FS.sim.heightAt(sim, x, y);
      if (w === null) continue;
      if (h < w - 0.08) gouge++;
      if (Math.abs(Math.sin(((x - 40) / 40) * Math.PI * 12)) < 0.3) { sum += h - w; n++; } // nur in den Rillen
    }
    return { mean: sum / n, gouge };
  };
  FS.sim.run(sim, g.moves.filter((m) => m.op === 0), null, Infinity);
  const e1 = err();
  FS.sim.run(sim, g.moves, null, Infinity);
  const e2 = err();
  // Werkzeugpositionen direkt prüfen (seitliche Toleranz = Rasterweite 0,1 mm, wie bei Höhenkarten-CAM üblich)
  const tool = tools.find((t) => t.id === 't11'), pr = FS.tools.profile(tool), R = tool.d / 2;
  let worst = 0;
  const pts = rest.chains.flatMap((c) => c.pts).filter((q) => !q.rapid);
  for (let k = 0; k < pts.length; k += Math.max(1, Math.floor(pts.length / 800))) {
    const q = pts[k];
    let need = -Infinity;
    for (let dy = -R; dy <= R; dy += 0.025) for (let dx = -R; dx <= R; dx += 0.025) {
      const rr = Math.hypot(dx, dy);
      if (rr + 0.1 > R) continue;
      const h = S0.at(q.x + dx, q.y + dy);
      need = Math.max(need, (h === null ? 0 : h) - pr(rr + 0.1));
    }
    worst = Math.max(worst, need - q.z);
  }
  ok(e2.mean < e1.mean * 0.6 && worst < 0.03 && sim.warnings.size === 0, `Restmaterial: Rest in den Rillen ${e1.mean.toFixed(2)} → ${e2.mean.toFixed(2)} mm, nicht zu tief (${worst.toFixed(3)}), keine Eilgänge im Material`);
}

// 800-W-Fräsmotor mit Drehregler
{
  const m8 = FS.tools.MACHINES.ttc450_800, m80 = FS.tools.MACHINES.ttc450;
  const t1 = tools.find((t) => t.id === 't1');
  const a = FS.tools.cutParams(t1, 'weichholz', m80), b = FS.tools.cutParams(t1, 'weichholz', m8);
  ok(b.stepdown > a.stepdown * 2 && b.stepdown <= t1.d && b.feed > a.feed && b.feed <= m8.maxFeed, `800 W: Zustellung ${a.stepdown} → ${b.stepdown} mm, Vorschub ${a.feed} → ${b.feed} mm/min`);
  ok(b.rpm >= 10000 && b.rpm <= 30000 && FS.tools.cutParams(tools.find((t) => t.id === 't3'), 'weichholz', m8).rpm > b.rpm, `800 W: Drehzahl 3,175 mm = ${b.rpm}, kleine Fräser schneller`);
  ok(FS.tools.dialFor(10000, m8).step === 1 && FS.tools.dialFor(30000, m8).step === 6 && FS.tools.dialFor(18000, m8).step === 3, 'Drehregler: Stufen 1–6 von 10.000 bis 30.000 U/min');
  const c8 = { ...ctx, machine: m8 };
  const g8 = FS.gcode.build([FS.cam.compute(FS.cam.makeOp('profile', [sq.id], 't1'), c8), FS.cam.compute(FS.cam.makeOp('vcarve', [small.id], 't7'), c8)], c8);
  ok(/\(DREHREGLER Stufe \d/.test(g8.text) && /^M3 S1000$/m.test(g8.text) && /WERKZEUGWECHSEL:.*DREHREGLER Stufe/.test(g8.text), 'G-Code 800 W: Motor ein/aus, Reglerstufe als Hinweis und beim Werkzeugwechsel');
}


/* ---------- Kamera: Werkstück erkennen, Nullpunkt links unten ---------- */
(function () {
  require('../js/camera.js');
  const C = FS.camera;
  console.log('\n== Kamera: Werkstück-Erkennung ==');
  const W = 1280, Hh = 720, aspect = W / Hh, k1 = 0.08;
  // „wahre" Kamera: Maschine (mm) -> entzerrtes Bild (0..1) mit Perspektive
  const truth = C.homography([{ x: 0, y: 0 }, { x: 450, y: 0 }, { x: 450, y: 400 }, { x: 0, y: 400 }], [{ x: 0.22, y: 0.93 }, { x: 0.80, y: 0.91 }, { x: 0.74, y: 0.08 }, { x: 0.27, y: 0.10 }]);
  const toRaw = (m) => { const q = C.applyH(truth, m); return C.distort(q.x, q.y, k1, aspect); };
  const fromTruth = C.invert3(truth);
  function render(piece, shift) {
    const data = new Uint8ClampedArray(W * Hh * 4);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const cs = piece ? Math.cos(piece.ang) : 1, sn = piece ? Math.sin(piece.ang) : 0;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const u = C.undistort({ x: (x + 0.5) / W, y: (y + 0.5) / Hh }, k1, aspect);
      const m = C.applyH(fromTruth, u), o = (y * W + x) * 4;
      let col = [176, 140, 96]; // Tisch (MDF)
      if (piece) {
        const dx = m.x - piece.x - (shift || 0), dy = m.y - piece.y;
        const pu = dx * cs + dy * sn, pv = -dx * sn + dy * cs;
        if (pu >= 0 && pu <= piece.w && pv >= 0 && pv <= piece.h) col = [214, 196, 160].map((c) => c - pu * 0.1);
      }
      const n = (rnd() - 0.5) * 10;
      data[o] = col[0] + n; data[o + 1] = col[1] + n; data[o + 2] = col[2] + n; data[o + 3] = 255;
    }
    return { data, w: W, h: Hh };
  }
  // Einmessen: Fräserspitze an 4 Stellen, jeweils im Bild angeklickt
  const spots = [{ x: 40, y: 40 }, { x: 400, y: 50 }, { x: 390, y: 350 }, { x: 50, y: 340 }];
  const pairs = spots.map((m) => { const r = toRaw(m); return { u: r.x, v: r.y, mx: m.x, my: m.y }; });
  const bed = C.bedFromPairs(pairs, k1, aspect);
  ok(!!bed, 'Kamera mit 4 Maschinenpunkten eingemessen');
  const back = C.rawToMachine(bed, toRaw({ x: 200, y: 150 }), k1, aspect);
  ok(Math.hypot(back.x - 200, back.y - 150) < 0.05, `Rückrechnung Bild → Maschine (${back.x.toFixed(2)}, ${back.y.toFixed(2)})`);

  const box = { x0: 0, y0: 0, x1: 450, y1: 400 }, res = 2;
  const piece = { x: 120, y: 90, w: 160, h: 100, ang: (3 * Math.PI) / 180 };
  const top = C.warpBed(render(piece), bed, box, res, k1);
  const det = C.detectRect(top, {});
  ok(!!det, 'Werkstück gefunden');
  const mm = det.corners.map((p) => ({ x: box.x0 + p.x / res, y: box.y1 - p.y / res }));
  const fr = C.frameFromCorners(mm);
  ok(Math.hypot(fr.x - piece.x, fr.y - piece.y) < 1.0, `linke untere Ecke (${fr.x.toFixed(2)}, ${fr.y.toFixed(2)}) statt (${piece.x}, ${piece.y})`);
  ok(Math.abs(fr.ang - piece.ang) < 0.01, `Schräglage ${(fr.ang * 57.296).toFixed(2)}° statt 3°`);
  ok(Math.abs(fr.w - piece.w) < 1.5 && Math.abs(fr.h - piece.h) < 1.5, `Größe ${fr.w.toFixed(1)} × ${fr.h.toFixed(1)} statt ${piece.w} × ${piece.h}`);
  ok(det.fill > 0.97, `Rechteckigkeit ${(det.fill * 100).toFixed(1)} %`);

  // mit Leerbild als Referenz und stark verdrehtem Werkstück (−35°)
  const empty = C.warpBed(render(null), bed, box, res, k1);
  const p2 = { x: 220, y: 160, w: 120, h: 70, ang: (-35 * Math.PI) / 180 };
  const d2 = C.detectRect(C.warpBed(render(p2), bed, box, res, k1), { ref: empty });
  const f2 = C.frameFromCorners(d2.corners.map((p) => ({ x: p.x / res, y: box.y1 - p.y / res })));
  ok(Math.abs(f2.ang - p2.ang) < 0.012 && Math.abs(f2.w - 120) < 1.5, `−35° → ${(f2.ang * 57.296).toFixed(1)}°, ${f2.w.toFixed(1)} × ${f2.h.toFixed(1)}`);

  // Nullpunkt-Rückprojektion: Ecke -> Bild liegt dort, wo das Werkstück sichtbar ist
  const raw = C.machineToRaw(bed, { x: fr.x, y: fr.y }, k1, aspect), want = toRaw({ x: piece.x, y: piece.y });
  ok(Math.hypot((raw.x - want.x) * W, (raw.y - want.y) * Hh) < 2, 'Ecke im Kamerabild an der richtigen Stelle');

  // leerer Tisch: nichts erkannt
  ok(C.detectRect(empty, {}) === null, 'leerer Tisch: kein Werkstück');

  // Maschinen-Versatz nach Neustart (kein Endschalter): Versatz korrigiert Ecke
  const shifted = { ...bed, off: { x: 0, y: 0 } };
  const shiftMM = 7.5;
  // Maschine meldet nach Neustart andere Koordinaten: Spitze steht im Bild an alter Stelle, MPos ist aber um shiftMM größer
  const tip = toRaw({ x: 200, y: 150 }), claimed = { x: 200 + shiftMM, y: 150 };
  const before = C.rawToMachine(shifted, tip, k1, aspect);
  shifted.off = { x: claimed.x - before.x, y: claimed.y - before.y };
  const after = C.rawToMachine(shifted, tip, k1, aspect);
  ok(Math.hypot(after.x - claimed.x, after.y - claimed.y) < 1e-6, 'Versatz-Korrektur mit einem Punkt');
})();
if (fails) { console.log(`\n${fails} Fehler`); process.exit(1); }
console.log('\nAlle Prüfungen bestanden.');
