// Messung: Auto-Digitalisieren gegen handdigitalisierte Stickschrift derselben Schrift.
// node vergleich.js <stickfont-id> "<Schriftname im Browser>" [Zeichen] [bild.png]
// Je Glyphe: Anteil der Fläche, in der unsere Stichrichtung höchstens 20° von der Handarbeit abweicht,
// mittlere Abweichung, Anzahl Säulen (wir / Hand), Formtreue (IoU).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [fontId, fontName, chars0, png] = process.argv.slice(2);
  const chars = chars0 || 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../../index.html')); await p.waitForTimeout(1200);
  const res = await p.evaluate(async ([fontId, fontName, chars, wantImg]) => {
    await document.fonts.ready;
    const f = await HW.loadInkFont(fontId);
    await document.fonts.load(`400px "${fontName}"`);
    const out = [], imgs = [];
    const pip = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], bb = poly[j]; if ((a.y > pt.y) !== (bb.y > pt.y) && pt.x < ((bb.x - a.x) * (pt.y - a.y)) / (bb.y - a.y) + a.x) c = !c; } return c; };
    const unit = (a, b2) => { const l = Math.hypot(b2.x - a.x, b2.y - a.y) || 1; return { x: (b2.x - a.x) / l, y: (b2.y - a.y) / l }; };
    // Stichrichtung an Punkt pt aus Säulen (Liste von Stichpaar-Listen): Viereck zwischen zwei Stichpaaren
    const dirAt = (cols, pt) => {
      for (const c of cols) for (let k = 1; k < c.length; k++) {
        const r0 = c[k - 1], r1 = c[k];
        if (!pip(pt, [r0[0], r1[0], r1[1], r0[1]])) continue;
        const u0 = unit(r0[0], r0[1]), u1 = unit(r1[0], r1[1]);
        const s = u0.x * u1.x + u0.y * u1.y < 0 ? -1 : 1;
        return unit({ x: 0, y: 0 }, { x: u0.x + s * u1.x, y: u0.y + s * u1.y });
      }
      return null;
    };
    for (const ch of chars) {
      const gl = f.glyphs[ch]; if (!gl) continue;
      const ref = gl.filter((e) => e.t === 'colA').map((e) => { const r = []; for (let i = 0; i + 3 < e.p.length; i += 4) r.push([{ x: e.p[i], y: e.p[i + 1] }, { x: e.p[i + 2], y: e.p[i + 3] }]); return r; }).filter((r) => r.length >= 2);
      if (!ref.length) continue;
      const refPts = ref.flat(2);
      const rb = HW.geo.bbox(refPts);
      // Glyphe der normalen Schrift rastern
      const px = 400, W = 700, c = document.createElement('canvas'); c.width = W; c.height = W; const x = c.getContext('2d');
      x.fillStyle = '#000'; x.font = `${px}px "${fontName}"`; x.textBaseline = 'alphabetic'; x.fillText(ch, 120, 520);
      const id = x.getImageData(0, 0, W, W).data, fl = new Float32Array(W * W);
      for (let i = 0; i < fl.length; i++) fl[i] = id[i * 4 + 3] / 255;
      let rings = HW.scan.contours(fl, W, W, 0.5).map((r) => r.map((q) => ({ x: q.x, y: q.y }))).filter((r) => r.length >= 6);
      if (!rings.length) continue;
      const gb = HW.geo.bbox(rings.flat());
      const sc = (rb.y1 - rb.y0) / (gb.y1 - gb.y0);
      rings = rings.map((r) => r.map((q) => ({ x: rb.x0 + (q.x - gb.x0) * sc, y: rb.y0 + (q.y - gb.y0) * sc })));
      rings = rings.map((r) => HW.scan.cleanRing(r.map((q) => ({ x: (q.x - rb.x0) / 0.05, y: (q.y - rb.y0) / 0.05 })), { mm: 0.05, ox: rb.x0, oy: rb.y0, sigma: 0.05, corner: 55, step: 0.08 }).dense).filter((r) => r.length >= 6 && Math.abs(HW.geo.signedArea(r)) > 0.05);
      rings.sort((a, bb) => Math.abs(HW.geo.signedArea(bb)) - Math.abs(HW.geo.signedArea(a)));
      // Feinausrichtung: Glyphe so verschieben/skalieren, dass möglichst viele Hand-Stichmitten darin liegen
      {
        const mids = ref.flatMap((col) => col.map((r) => ({ x: (r[0].x + r[1].x) / 2, y: (r[0].y + r[1].y) / 2 }))).filter((_, k) => k % 2 === 0);
        const cx = (rb.x0 + rb.x1) / 2, cy = (rb.y0 + rb.y1) / 2;
        const tf = (q, s2, dx, dy) => ({ x: cx + (q.x - cx) * s2 + dx, y: cy + (q.y - cy) * s2 + dy });
        let best = [1, 0, 0], bs = -1;
        for (const s2 of [0.92, 0.96, 1, 1.04, 1.08]) for (let dx = -2; dx <= 2; dx += 0.25) for (let dy = -1.5; dy <= 1.5; dy += 0.25) {
          let k = 0; for (const m of mids) if (HW.geo.pointInRings({ x: cx + (m.x - cx - dx) / s2, y: cy + (m.y - cy - dy) / s2 }, rings)) k++;
          if (k > bs) { bs = k; best = [s2, dx, dy]; }
        }
        rings = rings.map((r) => r.map((q) => tf(q, best[0], best[1], best[2])));
        var match = mids.length ? bs / mids.length : 0;
      }
      if (match < 0.85) { out.push({ ch, skip: true, match }); continue; }
      const t0 = performance.now();
      const bc = HW.satinauto.blockColumns(rings, { satinMax: 7 });
      const ms = performance.now() - t0;
      if (!bc) { out.push({ ch, fail: true }); continue; }
      const ours = bc.columns.map((col) => { const r = []; for (let i = 0; i + 1 < col.length; i += 2) r.push([col[i], col[i + 1]]); return r; });
      // Raster in der Glyphe
      let n = 0, agree = 0, sum = 0, miss = 0;
      for (let yy = rb.y0; yy <= rb.y1; yy += 0.25) for (let xx = rb.x0; xx <= rb.x1; xx += 0.25) {
        const pt = { x: xx, y: yy };
        if (!HW.geo.pointInRings(pt, rings)) continue;
        const dr = dirAt(ref, pt); if (!dr) continue;
        const dO = dirAt(ours, pt);
        n++;
        if (!dO) { miss++; continue; }
        const a = (Math.acos(Math.min(1, Math.abs(dr.x * dO.x + dr.y * dO.y))) * 180) / Math.PI;
        sum += a; if (a <= 20) agree++;
      }
      out.push({ ch, n, agree: n ? agree / n : 0, mean: n - miss ? sum / (n - miss) : 0, miss: n ? miss / n : 0, colsOurs: ours.length, colsRef: ref.length, iou: bc.iou, ms: Math.round(ms) });
      if (wantImg) imgs.push({ ch, rings, ref, ours, rb });
    }
    let url = null;
    if (wantImg && imgs.length) {
      const cell = 220, cols = Math.min(10, imgs.length), rows = Math.ceil(imgs.length / cols);
      const cv = document.createElement('canvas'); cv.width = cols * cell * 2; cv.height = rows * cell; const o = cv.getContext('2d');
      o.fillStyle = '#fff'; o.fillRect(0, 0, cv.width, cv.height);
      const pal = ['#d33', '#36c', '#2a2', '#c6c', '#e80', '#0aa', '#a60', '#55f'];
      imgs.forEach((g, i) => {
        const gx = (i % cols) * cell * 2, gy = Math.floor(i / cols) * cell, s = (cell - 20) / Math.max(g.rb.x1 - g.rb.x0, g.rb.y1 - g.rb.y0);
        for (const [dx, set] of [[0, g.ref], [cell, g.ours]]) {
          const T = (q) => [gx + dx + 10 + (q.x - g.rb.x0) * s, gy + 10 + (q.y - g.rb.y0) * s];
          o.fillStyle = '#e4e4e4'; o.beginPath(); for (const r of g.rings) { r.forEach((q, k) => { const [X, Y] = T(q); k ? o.lineTo(X, Y) : o.moveTo(X, Y); }); o.closePath(); } o.fill('evenodd');
          set.forEach((col, k) => { o.strokeStyle = pal[k % pal.length]; o.lineWidth = 0.7; col.forEach((r, j) => { if (j % 2) return; o.beginPath(); o.moveTo(...T(r[0])); o.lineTo(...T(r[1])); o.stroke(); }); });
        }
        o.fillStyle = '#000'; o.font = '14px sans-serif'; o.fillText(g.ch + '  Hand | Auto', gx + 6, gy + cell - 4);
      });
      url = cv.toDataURL('image/png');
    }
    return { out, url };
  }, [fontId, fontName, chars, !!png]);
  if (png && res.url) require('fs').writeFileSync(png, Buffer.from(res.url.split(',')[1], 'base64'));
  const ok = res.out.filter((r) => !r.fail && !r.skip && r.n > 20);
  const avg = (k) => ok.reduce((s, r) => s + r[k], 0) / (ok.length || 1);
  for (const r of res.out) console.log(r.skip ? `${r.ch}: andere Form (${(r.match * 100).toFixed(0)}%), nicht gewertet` : r.fail ? `${r.ch}: FEHLER` : `${r.ch}: Richtung ${(r.agree * 100).toFixed(0)}% (Ø ${r.mean.toFixed(0)}°, fehlt ${(r.miss * 100).toFixed(0)}%) Säulen ${r.colsOurs}/${r.colsRef} IoU ${r.iou.toFixed(3)}`);
  console.log(`GESAMT ${fontId}: Richtung ${(avg('agree') * 100).toFixed(1)}%  Ø ${avg('mean').toFixed(1)}°  fehlt ${(avg('miss') * 100).toFixed(1)}%  Säulen ${avg('colsOurs').toFixed(2)}/${avg('colsRef').toFixed(2)}  IoU ${avg('iou').toFixed(3)}  (${ok.length} Glyphen)`);
  if (errs.length) console.log('Fehler:', errs.join('; '));
  await b.close();
})();
