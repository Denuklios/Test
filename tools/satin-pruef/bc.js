// Prüfwerkzeug: jeden Buchstaben in Satinteile zerlegen und zeigen. node bc.js out.png "TEXT" [font] [heightMM] [stitches]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 1000 } })).newPage(); const errs=[];
 p.on('pageerror', (e) => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('BC')) console.log(m.text()); });
 await p.goto('file://' + require('path').resolve(__dirname, '../../index.html') + ''); if (process.env.CELL) await p.evaluate((c)=>{window.__cell=c}, +process.env.CELL); await p.waitForTimeout(1500);
 const url = await p.evaluate(async ([txt, font, H, stitches]) => {
  await document.fonts.ready; await new Promise(r=>setTimeout(r,500));
  const chars = [...txt]; const cell = window.__cell || 260, cols = Math.min(8, chars.length), rows = Math.ceil(chars.length / cols);
  const out = document.createElement('canvas'); out.width = cols * cell; out.height = rows * cell; const o = out.getContext('2d');
  o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height);
  const pal = ['#d33','#36c','#2a2','#c6c','#e80','#0aa','#a60','#55f','#c36','#690'];
  const logs = [];
  chars.forEach((ch, ci) => {
   const px = 400, c = document.createElement('canvas'); c.width = 600; c.height = 600; const x = c.getContext('2d');
   x.fillStyle = '#000'; x.font = `${px}px "${font}"`; x.textBaseline = 'alphabetic'; x.fillText(ch, 100, 480);
   const id = x.getImageData(0, 0, 600, 600).data; const f = new Float32Array(600 * 600);
   for (let i = 0; i < f.length; i++) f[i] = id[i * 4 + 3] / 255;
   const mm = H / px; // Versalhöhe ~ 0.7*px
   const rings = HW.scan.contours(f, 600, 600, 0.5).map((r) => HW.scan.cleanRing(r, { mm, ox: 0, oy: 0, sigma: 0.05, corner: 55, step: 0.08 }).dense).filter((r) => r.length >= 6 && Math.abs(HW.geo.signedArea(r)) > 0.3);
   if (!rings.length) return;
   rings.sort((a, b) => Math.abs(HW.geo.signedArea(b)) - Math.abs(HW.geo.signedArea(a)));
   const bc = HW.satinauto.blockColumns(rings, { satinMax: 7 });
   const gx = (ci % cols) * cell, gy = Math.floor(ci / cols) * cell;
   const bb = HW.geo.bbox(rings.flat()); const sc = (cell - 30) / Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0);
   const T = (q) => [gx + 15 + (q.x - bb.x0) * sc, gy + 15 + (q.y - bb.y0) * sc];
   o.fillStyle = '#ddd'; o.beginPath(); for (const r of rings) { r.forEach((q, i) => { const [X, Y] = T(q); i ? o.lineTo(X, Y) : o.moveTo(X, Y); }); o.closePath(); } o.fill('evenodd');
   logs.push(ch + ':' + (bc ? `iou ${bc.iou.toFixed(3)} cuts ${bc.cuts} cols ${bc.columns.length} [${bc.pieces.map(q=>(q.straight?'S':'C')+q.wid.toFixed(1)+'x'+q.len.toFixed(1)+'/'+q.fill.toFixed(2)).join(' ')}]` : 'null'));
   if (!bc) return;
   bc.columns.forEach((col, k) => {
    const colr = pal[k % pal.length];
    if (stitches) {
      const ob = { type: 'colA', points: col, params: { ...HW.stitch.DEFAULTS.satin, underlay: 'none' } };
      let g = HW.stitch.generate(ob); g = (g.stitches || g);
      o.strokeStyle = colr; o.lineWidth = 0.6; o.beginPath(); g.forEach((s, i) => { const q = s.p || s; const [X, Y] = T(q); i ? o.lineTo(X, Y) : o.moveTo(X, Y); }); o.stroke();
    } else {
      o.strokeStyle = colr; o.lineWidth = 1;
      for (let i = 0; i + 1 < col.length; i += 2) { const [a, b2] = [T(col[i]), T(col[i + 1])]; o.beginPath(); o.moveTo(...a); o.lineTo(...b2); o.stroke(); }
      o.lineWidth = 2; o.beginPath(); for (let i = 0; i < col.length; i += 2) { const [X, Y] = T(col[i]); i ? o.lineTo(X, Y) : o.moveTo(X, Y); } o.stroke();
      o.beginPath(); for (let i = 1; i < col.length; i += 2) { const [X, Y] = T(col[i]); i > 1 ? o.lineTo(X, Y) : o.moveTo(X, Y); } o.stroke();
    }
   });
  });
  console.log('BC ' + logs.join('\nBC '));
  return out.toDataURL('image/png');
 }, [process.argv[3], process.argv[4] || 'SS Graduate', +(process.argv[5] || 25), process.argv[6] === 's']);
 require('fs').writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64'));
 console.log('Fehler:', errs.join(';') || 'keine'); await b.close(); })();
