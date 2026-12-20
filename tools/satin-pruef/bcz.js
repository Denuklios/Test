// Prüfwerkzeug: jeden Buchstaben in Satinteile zerlegen und zeigen. node bc.js out.png "TEXT" [font] [heightMM] [stitches]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 1000 } })).newPage(); const errs=[];
 p.on('pageerror', (e) => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('BC')) console.log(m.text()); });
 await p.goto('file://' + require('path').resolve(__dirname, '../../index.html') + ''); await p.evaluate(()=>{window.__cell=700}); await p.waitForTimeout(1500);
 const jsonR = process.argv[3].startsWith('json:') ? require('fs').readFileSync(process.argv[3].slice(5),'utf8') : null;
 const imgData = process.argv[3].startsWith('img:') ? 'data:image/png;base64,'+require('fs').readFileSync(process.argv[3].slice(4)).toString('base64') : null;
 const url = await p.evaluate(async ([txt, font, H, stitches, imgData, jsonR]) => {
  await document.fonts.ready; await new Promise(r=>setTimeout(r,500));
  let comps = null;
  if (jsonR) { const all = JSON.parse(jsonR); const seen = new Set(); comps = all.filter((c) => { const k = c[0][0].x.toFixed(3) + c[0][0].y.toFixed(3); if (seen.has(k)) return false; seen.add(k); return true; }); }
  if (imgData) {
    const im = new Image(); im.src = imgData; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const id = x.getImageData(0, 0, c.width, c.height).data; const f = new Float32Array(c.width * c.height);
    for (let i = 0; i < f.length; i++) f[i] = id[i * 4] < 128 ? 1 : 0;
    const mm = H / c.width; // H = Breite des Logos in mm
    const fb = HW.scan.blur(f, c.width, c.height, 0.8);
    const rs = HW.scan.contours(fb, c.width, c.height, 0.5).map((r) => HW.scan.cleanRing(r, { mm, ox: 0, oy: 0, sigma: 0.08, corner: 55, step: 0.08 }).dense).filter((r) => r.length >= 6 && Math.abs(HW.geo.signedArea(r)) > 0.5);
    const outer = rs.filter((r) => !rs.some((o) => o !== r && Math.abs(HW.geo.signedArea(o)) > Math.abs(HW.geo.signedArea(r)) && HW.geo.pointInRings(r[0], [o])));
    comps = outer.map((o) => [o].concat(rs.filter((r) => r !== o && HW.geo.pointInRings(r[0], [o])))).sort((a, b) => (HW.geo.bbox(a[0]).y0 > 30 ? 1000 : 0) + HW.geo.bbox(a[0]).x0 - ((HW.geo.bbox(b[0]).y0 > 30 ? 1000 : 0) + HW.geo.bbox(b[0]).x0));
  }
  const chars = comps ? comps.map((_, i) => String(i)) : [...txt]; const cell = +(window.__cell||260), cols = Math.min(8, chars.length), rows = Math.ceil(chars.length / cols);
  const out = document.createElement('canvas'); out.width = cols * cell; out.height = rows * cell; const o = out.getContext('2d');
  o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height);
  const pal = ['#d33','#36c','#2a2','#c6c','#e80','#0aa','#a60','#55f','#c36','#690'];
  const logs = [];
  chars.forEach((ch, ci) => {
   let rings;
   if (comps) rings = comps[ci]; else {
   const px = 400, c = document.createElement('canvas'); c.width = 600; c.height = 600; const x = c.getContext('2d');
   x.fillStyle = '#000'; x.font = `${px}px "${font}"`; x.textBaseline = 'alphabetic'; x.fillText(ch, 100, 480);
   const id = x.getImageData(0, 0, 600, 600).data; const f = new Float32Array(600 * 600);
   for (let i = 0; i < f.length; i++) f[i] = id[i * 4 + 3] / 255;
   const mm = H / px; // Versalhöhe ~ 0.7*px
   rings = HW.scan.contours(f, 600, 600, 0.5).map((r) => HW.scan.cleanRing(r, { mm, ox: 0, oy: 0, sigma: 0.05, corner: 55, step: 0.08 }).dense).filter((r) => r.length >= 6 && Math.abs(HW.geo.signedArea(r)) > 0.3);
   if (!rings.length) return;
   rings.sort((a, b) => Math.abs(HW.geo.signedArea(b)) - Math.abs(HW.geo.signedArea(a)));
   }
   const bopt = { satinMax: 7, debug: true }; const bc = HW.satinauto.blockColumns(rings, bopt); logs.push('fails '+JSON.stringify(bopt.fails||[]));
   const gx = (ci % cols) * cell, gy = Math.floor(ci / cols) * cell;
   const bb = HW.geo.bbox(rings.flat()); const sc = (cell - 30) / Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0);
   const T = (q) => [gx + 15 + (q.x - bb.x0) * sc, gy + 15 + (q.y - bb.y0) * sc];
   o.fillStyle = '#ddd'; o.beginPath(); for (const r of rings) { r.forEach((q, i) => { const [X, Y] = T(q); i ? o.lineTo(X, Y) : o.moveTo(X, Y); }); o.closePath(); } o.fill('evenodd');
   logs.push(ch + ':' + (bc ? `iou ${bc.iou.toFixed(3)} cuts ${bc.cuts} cols ${bc.columns.length} W ${bc.columns.map(c=>{let m=0;for(let i=0;i<c.length;i+=2)m=Math.max(m,Math.hypot(c[i].x-c[i+1].x,c[i].y-c[i+1].y));return m.toFixed(1)}).join(",")} [${bc.pieces.map(q=>(q.straight?'S':'C')+q.wid.toFixed(1)+'x'+q.len.toFixed(1)+'/'+q.fill.toFixed(2)).join(' ')}]` : 'null'));
   if (!bc) return;
   o.lineWidth=3; for (const c of bc.dbg.cuts) { o.strokeStyle='#000'; o.beginPath(); o.moveTo(...T(c.a)); o.lineTo(...T(c.b)); o.stroke(); }
   o.lineWidth=5; for (const e of bc.dbg.edges) { o.strokeStyle='rgba(255,200,0,0.7)'; o.beginPath(); o.moveTo(...T(e.a)); o.lineTo(...T(e.b)); o.stroke(); }
   logs.push('chains '+JSON.stringify(bc.dbg.chains)+' cuts '+bc.dbg.cuts.map(c=>(c.miter?'M':c.snap?'S':'B')+c.a.x.toFixed(1)+','+c.a.y.toFixed(1)+'>'+c.b.x.toFixed(1)+','+c.b.y.toFixed(1)).join(' '));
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
 }, [process.argv[3], process.argv[4] || 'SS Graduate', +(process.argv[5] || 25), process.argv[6] === 's', imgData, jsonR]);
 require('fs').writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64'));
 console.log('Fehler:', errs.join(';') || 'keine'); await b.close(); })();
