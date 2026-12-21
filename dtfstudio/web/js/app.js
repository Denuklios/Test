/* DTFStudio – Oberfläche */
'use strict';
(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const t = (s, vars) => I18N.t(s, vars);
  const PROFILE = DTF.profiles.XP15000;

  /* ================= Zustand ================= */
  const DEFAULTS = {
    lang: 'de', printer: '', netIp: '', paperPath: 'rear', topMm: 3,
    preset: 'hot-std', mode: PROFILE.defaultMode, sheetType: 'roll', gap: 3, nestMode: 'shape',
    garment: 'dark',
    white: { amount: 100, chokeMm: 0.15, highlight: 0, underBlack: 100, alphaMode: 'halftone', drop: 'mixed', layerSplit: true },
    color: { saturation: 100, brightness: 0, contrast: 100, colorLimit: 100, tac: 240, gcr: 0.6, mirror: true },
    curves: { A: [0, .25, .5, .75, 1], C: [0, .25, .5, .75, 1], M: [0, .25, .5, .75, 1], Y: [0, .25, .5, .75, 1], K: [0, .25, .5, .75, 1] }, colorDrop: 'mixed', bidi: 'auto', cropMarks: false, barOn: false, barText: '', neonBoost: 0, neonAmt: 100, userPresets: {},
    slotUse: {}, calib: { C: 100, M: 100, Y: 100, K: 100, W: 100 }, hotAuto: false, timeFactor: 1,
    inkCap: 20, inkUsed: {}, waste: 0, wasteCap: 500, cleanMl: 3, autoSeen: 0,
    autoMaint: { nozzleOn: false, nozzleH: 72, cleanOn: false, cleanH: 168 },
    reminders: [
      { id: 'cart', label: 'Patronen / Chip zurücksetzen', everyDays: 30, last: 0, on: true },
      { id: 'waste', label: 'Wastetank zurücksetzen', everyDays: 30, last: 0, on: true },
      { id: 'nozzle', label: 'Düsentest drucken', everyDays: 3, last: 0, on: true },
      { id: 'white', label: 'Weiße Tinte schütteln / umwälzen', everyDays: 1, last: 0, on: false },
    ],
    prices: { inkC: 35, inkW: 45, film: 2.0, powder: 20, powderG: 25, inkFactor: 1 },
    jobs: [], maintLog: [], lastWhiteShake: 0, lastPrint: 0,
  };
  let S = structuredClone(DEFAULTS);
  const items = [];       // Motive: {id,name,canvas,srcW,srcH,dpiFile,wMm,hMm,qty,flip,knock,thumb,info}
  let placements = [];    // {uid,itemId,xMm,yMm,rot}
  let selected = null;    // itemId
  let zoom = 0;           // px pro mm (0 = einpassen)
  let busy = false;

  const deep = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deep(a[k], b[k]); else a[k] = b[k]; } return a; };
  let saveTimer = null;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => fetch('/api/state', { method: 'POST', body: JSON.stringify(S) }).catch(() => {}), 400); }

  function banner(msg, kind = 'warn', btn) {
    const b = $('#banner');
    if (!msg) { b.classList.add('hidden'); return; }
    b.className = 'banner' + (kind === 'err' ? ' err' : '');
    b.textContent = msg;
    if (btn) { const x = document.createElement('button'); x.textContent = btn.label; x.onclick = btn.onClick; b.append(x); }
    const close = document.createElement('button'); close.textContent = '×'; close.className = 'small ghost'; close.onclick = () => b.classList.add('hidden'); b.append(close);
  }

  /* ================= Bogen ================= */
  function sheetDims() {
    const usable = PROFILE.maxWidthMm - PROFILE.marginMm.left - PROFILE.marginMm.right;
    const lead = PROFILE.leadMm + (+S.topMm || 0);
    if (S.sheetType === 'a3') return { w: usable, h: Math.floor(483 - lead - 8), fixed: true, lead };
    if (S.sheetType === 'a4') return { w: 210 - PROFILE.marginMm.left - 3, h: Math.floor(297 - lead - 8), fixed: true, lead };
    let L = 0; for (const p of placements) { const b = boxOf(p); L = Math.max(L, p.yMm + b.h); }
    return { w: usable, h: Math.max(100, Math.ceil(L + 5)), fixed: false, lead };
  }
  const itemById = (id) => items.find((i) => i.id === id);
  function boxOf(p) { const it = itemById(p.itemId); const r = p.rot % 180 !== 0; return { w: r ? it.hMm : it.wMm, h: r ? it.wMm : it.hMm }; }

  function syncPlacements() { // Anzahl Kopien an qty anpassen
    for (const it of items) {
      const mine = placements.filter((p) => p.itemId === it.id);
      for (let i = mine.length; i < it.qty; i++) placements.push({ uid: crypto.randomUUID(), itemId: it.id, xMm: 0, yMm: 1e6, rot: 0, fresh: true });
      if (mine.length > it.qty) { const drop = new Set(mine.slice(it.qty).map((p) => p.uid)); placements = placements.filter((p) => !drop.has(p.uid)); }
    }
    placements = placements.filter((p) => itemById(p.itemId));
  }

  function autoNest() {
    syncPlacements();
    if (!items.length) { render(); return; }
    const d = sheetDims(), gap = +S.gap;
    let res;
    if (S.nestMode === 'shape') {
      const cell = Math.max(1.5, Math.min(4, Math.sqrt(items.reduce((a, i) => a + i.wMm * i.hMm * i.qty, 0)) / 60));
      res = DTF.nest.nestShapes(d.w, items.map((it) => ({ id: it.id, w: it.wMm, h: it.hMm, qty: it.qty, mask: shapeMask(it, cell, gap) })), { cell, gap, rotate: true });
    } else res = DTF.nest.nestRects(d.w, items.map((it) => ({ id: it.id, w: it.wMm, h: it.hMm, qty: it.qty })), { gap, rotate: true });
    if (!res) { banner(t('Ein Motiv ist breiter als die Folie. Bitte verkleinern.'), 'err'); return; }
    const byItem = {};
    placements = res.placed.map((p) => {
      const pad = S.nestMode === 'shape' ? (shapeMaskCache.get(p.id)?.pad || 0) * (shapeMaskCache.get(p.id)?.cell || 0) : 0;
      byItem[p.id] = (byItem[p.id] || 0) + 1;
      return { uid: crypto.randomUUID(), itemId: p.id, xMm: p.x + (S.nestMode === 'shape' ? pad : gap / 2) - gap / 2 + gap / 2, yMm: p.y + (S.nestMode === 'shape' ? pad : 0), rot: p.rot ? 90 : 0 };
    });
    // In Bogenformat einpassen prüfen
    if (d.fixed) { const L = Math.max(...placements.map((p) => p.yMm + boxOf(p).h)); if (L > d.h) banner(t('Nicht alles passt auf den Bogen ({n} mm zu lang). Rolle wählen oder Motive verkleinern.', { n: Math.ceil(L - d.h) }), 'err'); }
    render();
  }
  const shapeMaskCache = new Map();
  function shapeMask(it, cell, gap) {
    const key = it.id + '|' + cell + '|' + gap + '|' + it.wMm.toFixed(1) + '|' + it.hMm.toFixed(1) + '|' + (it.knock?.on ? JSON.stringify(it.knock) : '');
    const c = shapeMaskCache.get(it.id);
    if (c && c.key === key) return c;
    const pv = previewData(it, 400);
    const m = DTF.nest.maskFromAlpha(pv.data, pv.w, pv.h, it.wMm, it.hMm, cell, gap);
    // Zellen relativ zur Bildecke: Maske enthält Rand pad → Ergebnis-Position korrigieren
    const res = Object.assign(m, { key, cell });
    shapeMaskCache.set(it.id, res);
    return res;
  }

  /* ================= Motive laden ================= */
  async function readDpi(file) {
    try {
      const buf = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
      if (buf[0] === 0x89 && buf[1] === 0x50) { // PNG pHYs
        for (let i = 8; i < buf.length - 12;) {
          const len = (buf[i] << 24 | buf[i + 1] << 16 | buf[i + 2] << 8 | buf[i + 3]) >>> 0, type = String.fromCharCode(...buf.slice(i + 4, i + 8));
          if (type === 'pHYs') { const ppu = (buf[i + 8] << 24 | buf[i + 9] << 16 | buf[i + 10] << 8 | buf[i + 11]) >>> 0; if (buf[i + 16] === 1 && ppu > 0) return Math.round(ppu * 0.0254); return 0; }
          if (type === 'IDAT') break; i += 12 + len;
        }
      }
      if (buf[0] === 0xff && buf[1] === 0xd8) { // JPEG JFIF
        for (let i = 2; i < buf.length - 16;) {
          if (buf[i] !== 0xff) break; const mk = buf[i + 1], len = buf[i + 2] << 8 | buf[i + 3];
          if (mk === 0xe0 && String.fromCharCode(...buf.slice(i + 4, i + 8)) === 'JFIF') { const unit = buf[i + 11], x = buf[i + 12] << 8 | buf[i + 13]; if (unit === 1 && x > 1) return x; if (unit === 2 && x > 1) return Math.round(x * 2.54); return 0; }
          i += 2 + len;
        }
      }
    } catch { /* egal */ }
    return 0;
  }

  async function addFile(file) {
    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return addPdf(file);
    const dpiFile = await readDpi(file);
    let canvas;
    if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
      const txt = await file.text(); const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt);
      await img.decode();
      const scale = Math.max(1, 3000 / Math.max(img.naturalWidth || 300, img.naturalHeight || 300));
      canvas = document.createElement('canvas'); canvas.width = Math.round((img.naturalWidth || 300) * scale); canvas.height = Math.round((img.naturalHeight || 300) * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return addCanvas(canvas, file.name, 300, true);
    }
    const bmp = await createImageBitmap(file, { premultiplyAlpha: 'none', colorSpaceConversion: 'default' });
    canvas = document.createElement('canvas'); canvas.width = bmp.width; canvas.height = bmp.height;
    canvas.getContext('2d').drawImage(bmp, 0, 0);
    return addCanvas(canvas, file.name, dpiFile);
  }

  function addCanvas(canvas, name, dpiFile, vector) {
    // Transparente Ränder abschneiden
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const id0 = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const tb = DTF.white.trimBox(id0.data, canvas.width, canvas.height);
    if (!tb.empty && (tb.w < canvas.width || tb.h < canvas.height)) {
      const c2 = document.createElement('canvas'); c2.width = tb.w; c2.height = tb.h;
      c2.getContext('2d').putImageData(id0, -tb.x, -tb.y); canvas = c2;
    }
    const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;
    let opaque = 0, semi = 0, transparent = 0;
    for (let i = 3; i < data.length; i += 16) { const a = data[i]; if (a === 0) transparent++; else if (a === 255) opaque++; else semi++; }
    const n = opaque + semi + transparent;
    const dpi = dpiFile >= 72 ? dpiFile : 300;
    let wMm = canvas.width / dpi * 25.4, hMm = canvas.height / dpi * 25.4;
    const maxW = PROFILE.maxWidthMm - 10;
    if (wMm > maxW) { hMm *= maxW / wMm; wMm = maxW; }
    const it = {
      id: crypto.randomUUID(), name: name.replace(/\.[^.]+$/, ''), canvas, srcW: canvas.width, srcH: canvas.height,
      dpiFile, wMm, hMm, qty: 1, flip: false, knock: { on: false, color: '#ffffff', tol: 12, contiguous: true }, rules: [], vector: !!vector,
      info: { hasAlpha: transparent / n > 0.01, semi: semi / n, coverage: (opaque + semi * 0.5) / n },
      thumb: canvas.toDataURL('image/png', 0.6),
    };
    if (!it.info.hasAlpha) banner(t('„{n}“ hat keinen transparenten Hintergrund – es wird als Rechteck mit Weiß gedruckt. Tipp: Hintergrund entfernen im Motiv-Bereich rechts.', { n: it.name }));
    items.push(it); selected = it.id;
    autoNest(); renderItems(); renderProps();
  }

  /* Auftrag aus dem Auftragsprogramm: Motiv + Barcode (Auftragsnummer) als Streifen darunter, Größe und Anzahl aus dem Auftrag */
  async function addAuftrag(blob, name, meta) {
    if (/\.pdf$/i.test(name) || blob.type === 'application/pdf' || /\.svg$/i.test(name)) {
      await addFile(new File([blob], name, { type: blob.type === 'application/octet-stream' ? '' : blob.type }));
    } else {
      const bmp = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
      const id = c.getContext('2d').getImageData(0, 0, c.width, c.height), tb = DTF.white.trimBox(id.data, c.width, c.height);
      const m = tb.empty ? { x: 0, y: 0, w: c.width, h: c.height } : tb;
      const dpiFile = await readDpi(new File([blob], name));
      let wT = meta.wMm || 0;   // Zielbreite: aus dem Auftrag, sonst größtmöglich in „bis a × b cm“
      if (!wT && meta.maxWMm && meta.maxHMm) { const bw = m.w <= m.h ? meta.maxWMm : meta.maxHMm, bh = m.w <= m.h ? meta.maxHMm : meta.maxWMm; wT = Math.min(bw, bh * m.w / m.h); }
      const dpi = wT > 0 ? m.w / (wT / 25.4) : (dpiFile >= 72 ? dpiFile : 300);
      const wd = Math.max(dpi, Math.min(300, 6000 / Math.max(1, m.w / dpi * 25.4 / 25.4))), f = wd / dpi;   // Arbeitsauflösung: mind. ~300 dpi, damit der Barcode scharf bleibt
      const mm = (v) => Math.round(v / 25.4 * wd);
      const mw = Math.round(m.w * f), mh = Math.round(m.h * f);
      const tmp = document.createElement('canvas'); tmp.width = m.w; tmp.height = m.h; tmp.getContext('2d').putImageData(id, -m.x, -m.y, m.x, m.y, m.w, m.h);
      const bc = code128(meta.nr), BW = mm(44), sc = Math.max(1, Math.floor(BW / bc.length)), bw = bc.length * sc, bh = mm(6), th = mm(3.5), gap = mm(3);
      const W = Math.max(mw, bw), out = document.createElement('canvas'); out.width = W; out.height = mh + gap + bh + th;
      const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(tmp, 0, 0, mw, mh);
      g.fillStyle = '#000'; bc.forEach((bar, i) => { if (bar) g.fillRect(i * sc, mh + gap, sc, bh); });
      g.font = 'bold ' + Math.round(th * 0.9) + 'px monospace'; g.textBaseline = 'top'; g.fillText(meta.nr + (meta.kunde ? '  ' + meta.kunde : ''), 0, mh + gap + bh + Math.round(th * 0.1), W);
      addCanvas(out, name, wd, false);
    }
    const it = items[items.length - 1]; if (!it) return;
    it.nr = meta.nr; it.name = meta.nr + (meta.kunde ? ' · ' + meta.kunde : ''); it.qty = meta.qty || 1;
    syncPlacements(); autoNest(); renderItems(); renderProps(); render();
  }

  function testImage() {
    const c = document.createElement('canvas'); c.width = 1800; c.height = 1200;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = 'bold 90px system-ui'; g.fillText('DTFStudio Test', 60, 120);
    const cols = ['#00ffff', '#ff00ff', '#ffff00', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffffff', '#ff8800', '#8844ff'];
    cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(60 + i * 168, 180, 150, 150); });
    for (let i = 0; i <= 10; i++) { const v = Math.round(255 * i / 10); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(60 + i * 152, 370, 140, 100); }
    const grad = g.createLinearGradient(60, 0, 1740, 0); grad.addColorStop(0, '#ff0000'); grad.addColorStop(0.33, '#00ff00'); grad.addColorStop(0.66, '#0000ff'); grad.addColorStop(1, '#ff0000');
    g.fillStyle = grad; g.fillRect(60, 510, 1680, 110);
    for (let i = 0; i < 8; i++) { g.strokeStyle = '#fff'; g.lineWidth = 0.5 + i; g.beginPath(); g.moveTo(60 + i * 60, 660); g.lineTo(60 + i * 60, 900); g.stroke(); }
    g.fillStyle = '#fff'; [8, 12, 16, 24, 36].forEach((s, i) => { g.font = `${s}px system-ui`; g.fillText('Feine Schrift ' + s + 'px', 600, 690 + i * 50); });
    const rg = g.createRadialGradient(1500, 950, 10, 1500, 950, 220); rg.addColorStop(0, 'rgba(255,200,0,1)'); rg.addColorStop(1, 'rgba(255,0,100,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(1500, 950, 220, 0, 7); g.fill();
    addCanvas(c, 'Testbild', 300);
  }

  /* Vorschau-Daten (verkleinert, Knockout angewendet) */
  const pvCache = new Map();
  function previewData(it, maxSide) {
    const key = maxSide + '|' + JSON.stringify(it.knock) + JSON.stringify(it.rules || []);
    const c = pvCache.get(it.id);
    if (c && c.key === key) return c;
    const sc = Math.min(1, maxSide / Math.max(it.srcW, it.srcH));
    const w = Math.max(1, Math.round(it.srcW * sc)), h = Math.max(1, Math.round(it.srcH * sc));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(it.canvas, 0, 0, w, h);
    const id = g.getImageData(0, 0, w, h);
    if (it.knock.on) applyKnock(it, id.data, w, h);
    DTF.white.applyRules(id.data, null, w, h, it.rules, 'color');
    g.putImageData(id, 0, 0);
    const res = { key, w, h, data: id.data, canvas: cv };
    pvCache.set(it.id, res);
    return res;
  }
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return { r: n >> 16, g: (n >> 8) & 255, b: n & 255 }; }
  function applyKnock(it, data, w, h) { DTF.white.knockout(data, w, h, { color: hexRgb(it.knock.color), tolerance: it.knock.tol, soft: 6, contiguous: it.knock.contiguous }); }

  const whiteCache = new Map();
  function whitePreview(it) {
    const pv = previewData(it, 500);
    const key = pv.key + JSON.stringify(S.white) + it.wMm.toFixed(1);
    const c = whiteCache.get(it.id); if (c && c.key === key) return c.canvas;
    const wm = DTF.white.makeWhite(pv.data, pv.w, pv.h, { amount: 100, chokeMm: S.white.chokeMm, highlight: S.white.highlight, alphaMode: S.white.alphaMode, dpi: pv.w / (it.wMm / 25.4) });
    DTF.white.applyRules(pv.data, wm.white, pv.w, pv.h, it.rules, 'white');
    const cv = document.createElement('canvas'); cv.width = pv.w; cv.height = pv.h;
    const g = cv.getContext('2d'); const id = g.createImageData(pv.w, pv.h);
    const ub = S.white.underBlack / 100, amt = Math.min(1.5, S.white.amount / 100);
    for (let i = 0; i < wm.white.length; i++) {
      let v = wm.white[i]; if (!v) continue;
      if (ub < 1) { const p = i * 4, lum = (0.299 * pv.data[p] + 0.587 * pv.data[p + 1] + 0.114 * pv.data[p + 2]) / 255; const tt = Math.min(1, Math.max(0, (lum - 0.06) / 0.3)); v *= ub + (1 - ub) * tt * tt * (3 - 2 * tt); }
      id.data[i * 4] = 235; id.data[i * 4 + 1] = 240; id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = Math.min(255, v * Math.min(1, amt));
    }
    g.putImageData(id, 0, 0);
    whiteCache.set(it.id, { key, canvas: cv });
    return cv;
  }

  /* ================= Zeichnen ================= */
  const cv = $('#sheet'), stage = $('#stage');
  let scale = 1;
  function render() {
    const d = sheetDims();
    scale = zoom || Math.max(0.5, Math.min((stage.clientWidth - 40) / d.w, 4));
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(d.w * scale * dpr); cv.height = Math.round(d.h * scale * dpr);
    cv.style.width = d.w * scale + 'px'; cv.style.height = d.h * scale + 'px';
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const view = $('#viewMode').value;
    g.fillStyle = view === 'shirt' ? $('#shirtColor').value : '#e8ecef'; g.fillRect(0, 0, d.w * scale, d.h * scale);
    if (view !== 'shirt') { // Raster alle 10 mm
      g.strokeStyle = 'rgba(0,0,0,.09)'; g.lineWidth = 1;
      for (let x = 0; x < d.w; x += 10) { g.beginPath(); g.moveTo(x * scale, 0); g.lineTo(x * scale, d.h * scale); g.stroke(); }
      for (let y = 0; y < d.h; y += 10) { g.beginPath(); g.moveTo(0, y * scale); g.lineTo(d.w * scale, y * scale); g.stroke(); }
    }
    for (const p of placements) {
      const it = itemById(p.itemId); if (!it) continue;
      const b = boxOf(p), pv = previewData(it, 900);
      g.save();
      g.translate((p.xMm + b.w / 2) * scale, (p.yMm + b.h / 2) * scale);
      g.rotate(p.rot * Math.PI / 180);
      if (it.flip) g.scale(-1, 1);
      const w = it.wMm * scale, h = it.hMm * scale;
      if (view === 'white' || view === 'composite') {
        const wc = whitePreview(it);
        if (view === 'white') { g.fillStyle = '#20283a'; g.fillRect(-w / 2, -h / 2, w, h); }
        g.drawImage(wc, -w / 2, -h / 2, w, h);
      }
      if (view !== 'white') g.drawImage(pv.canvas, -w / 2, -h / 2, w, h);
      g.restore();
      if (p.itemId === selected) { g.strokeStyle = '#3d8bfd'; g.lineWidth = 2; g.setLineDash([6, 4]); g.strokeRect(p.xMm * scale, p.yMm * scale, b.w * scale, b.h * scale); g.setLineDash([]); }
    }
    if (d.fixed) { const L = placements.length ? Math.max(...placements.map((p) => p.yMm + boxOf(p).h)) : 0; if (L > d.h) { g.fillStyle = 'rgba(239,68,68,.25)'; g.fillRect(0, d.h * scale - 4, d.w * scale, 4); } }
    renderInfo();
  }

  function costEstimate() {
    const d = sheetDims(), P = S.prices;
    let printed = 0; for (const p of placements) { const it = itemById(p.itemId); printed += it.wMm * it.hMm * it.info.coverage / 1e6; }
    const filmM2 = PROFILE.maxWidthMm / 1000 * (d.h + d.lead) / 1000;
    const colorMl = printed * 22 * (S.color.colorLimit / 100) * P.inkFactor, whiteMl = printed * 30 * (S.white.amount / 100) * P.inkFactor;
    const ink = colorMl / 1000 * P.inkC + whiteMl / 1000 * P.inkW;
    const film = filmM2 * P.film, powder = printed * P.powderG / 1000 * P.powder;
    const m = PROFILE.modes.find((x) => x.id === S.mode) || PROFILE.modes[0], Pn = (m.hres / m.headXdpi) * (m.vpasses || 1);
    const F = Math.max(1, Math.floor((S.white.layerSplit ? 90 : 180) / Pn)), passes = (d.h + d.lead) / 25.4 * m.vres / F;
    const seconds = passes * ((d.w / 25.4) / (m.hres * m.vres >= 2073600 ? 6 : 12) + 0.4) * (+S.timeFactor || 1);
    return { seconds, lengthMm: d.h + d.lead, printed, colorMl, whiteMl, ink, film, powder, total: ink + film + powder };
  }
  const eur = (v) => v.toLocaleString(S.lang === 'en' ? 'en-GB' : S.lang === 'da' ? 'da-DK' : 'de-DE', { style: 'currency', currency: 'EUR' });
  function renderInfo() {
    const d = sheetDims(), c = costEstimate();
    $('#sheetInfo').textContent = placements.length
      ? t('{n} Motive · Folie {w} × {h} mm · bedruckt {a} cm² · wird gespiegelt gedruckt · Vorlauf {l} mm', { l: Math.round(d.lead), n: placements.length, w: Math.round(d.w), h: Math.round(d.h), a: Math.round(c.printed * 1e4) })
      : t('Noch keine Motive – Bilder links hinzufügen.');
    $('#costBox').innerHTML = placements.length
      ? `${t('Geschätzte Kosten')}: <b>${eur(c.total)}</b><br><small class="muted">${t('Tinte')} ${eur(c.ink)} · ${t('Folie')} ${eur(c.film)} · ${t('Pulver')} ${eur(c.powder)} · ${t('Folienlänge')} ${Math.round(c.lengthMm)} mm · ${t('Druckzeit')} ca. ${Math.max(1, Math.round(c.seconds / 60))} min</small>`
      : '';
  }

  function dpiBadge(it) {
    const dpi = Math.round(it.srcW / (it.wMm / 25.4));
    const cls = it.vector ? 'g' : dpi >= 250 ? 'g' : dpi >= 150 ? 'y' : 'r';
    return `<span class="badge ${cls}" title="${t('Auflösung bei dieser Größe')}">${it.vector ? 'Vektor' : dpi + ' dpi'}</span>`;
  }
  function renderItems() {
    const jc = $('#jobCount'); if (jc) jc.textContent = items.length;
    const mode = ($('#modeSel').selectedOptions[0] || {}).textContent || '';
    $('#items').innerHTML = items.map((it) => `<li data-id="${it.id}" class="${it.id === selected ? 'sel' : ''}">
      <span class="c1"><img src="${it.thumb}" alt=""><span class="nmt">${escapeHtml(it.name)}</span></span><span>Bereit</span><span class="mt">${escapeHtml(mode)}</span><span>${it.qty}</span><span>${it.wMm.toFixed(0)} × ${it.hMm.toFixed(0)} mm ${dpiBadge(it)}</span></li>`).join('');
    $$('#items li').forEach((li) => li.onclick = () => { selected = li.dataset.id; renderItems(); renderProps(); render(); });
  }
  const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function renderProps() {
    const it = itemById(selected), box = $('#itemProps');
    if (!it) { box.className = 'muted'; box.textContent = t('Kein Motiv gewählt'); $('#knockProps').innerHTML = `<div class="muted">${t('Kein Motiv gewählt')}</div>`; return; }
    box.className = '';
    box.innerHTML = `<div class="propgrid">
      <label>${t('Breite (mm)')}<input type="number" id="pW" step="1" value="${it.wMm.toFixed(1)}"></label>
      <label>${t('Höhe (mm)')}<input type="number" id="pH" step="1" value="${it.hMm.toFixed(1)}"></label>
      <label>${t('Anzahl')}<input type="number" id="pQ" min="1" max="500" value="${it.qty}"></label>
      <label>${t('Auflösung')}<span style="padding-top:6px">${dpiBadge(it)}</span></label>
    </div>
    <div class="muted" style="font-size:12px;margin:4px 0">${it.srcW} × ${it.srcH} px · RGB${it.vector ? ' (Vektor)' : ''} · ${t('Datei')} ${it.dpiFile >= 72 ? it.dpiFile + ' dpi' : '–'} · ${(it.wMm / 25.4).toFixed(1)} × ${(it.hMm / 25.4).toFixed(1)} in</div>
    <div class="row"><button id="pFlip" class="small">${t('Spiegeln')}</button><button id="pDup" class="small">${t('Duplizieren')}</button><button id="pDel" class="small">${t('Entfernen')}</button></div>
    <div class="row"><span>${t('Raster')}</span><span><input type="number" id="gC" value="1" min="1" max="50" style="width:50px"> × <input type="number" id="gR" value="1" min="1" max="50" style="width:50px"> <button id="gGo" class="small">${t('Legen')}</button></span></div>
    `;
    $('#knockProps').innerHTML = `
    <div class="kn">
      <div class="kn-card">
        <div class="kn-h"><b>1 · Farbe entfernen (Knockout)</b><label class="kn-sw"><input type="checkbox" id="kOn" ${it.knock.on ? 'checked' : ''}><span>${t('Aktiv')}</span></label></div>
        <div class="kn-r"><button id="kPick" class="primary">💧 ${t('Pipette')}: Farbe im Bogen anklicken</button><input type="color" id="kCol" value="${it.knock.color}" title="${t('Farbe')}"></div>
        <label class="kn-r"><span>${t('Toleranz')}</span><input type="range" id="kTol" min="1" max="80" value="${it.knock.tol}"><output id="kTolO">${it.knock.tol}</output></label>
        <label class="kn-r"><input type="checkbox" id="kCont" ${it.knock.contiguous ? 'checked' : ''}><span>${t('Nur vom Rand aus')} <small>(Farben im Motiv bleiben stehen)</small></span></label>
      </div>
      <div class="kn-card">
        <div class="kn-h"><b>2 · Farbregeln (Weiß je Farbe)</b></div>
        ${(it.rules || []).map((r, i) => `<div class="row" data-ri="${i}"><input type="color" data-rc value="${r.color}"><select data-ra><option value="noWhite" ${r.action === 'noWhite' ? 'selected' : ''}>${t('ohne Weiß')}</option><option value="white" ${r.action === 'white' ? 'selected' : ''}>${t('als Weiß drucken')}</option><option value="skip" ${r.action === 'skip' ? 'selected' : ''}>${t('nicht drucken')}</option></select><input type="number" data-rt min="1" max="80" value="${r.tol}" style="width:50px"><button data-rd class="small ghost">×</button></div>`).join('')}
        <button id="ruleAdd" class="small">${t('+ Regel (Pipette)')}</button>
    
      </div>
    </div>`;
    const ratio = it.hMm / it.wMm;
    $('#pW').onchange = (e) => { it.wMm = Math.max(5, +e.target.value); it.hMm = it.wMm * ratio; changed(it); };
    $('#pH').onchange = (e) => { it.hMm = Math.max(5, +e.target.value); it.wMm = it.hMm / ratio; changed(it); };
    $('#pQ').onchange = (e) => { it.qty = Math.max(1, Math.min(500, Math.round(+e.target.value))); changed(it); };
    $('#pFlip').onclick = () => { it.flip = !it.flip; render(); };
    $('#pDup').onclick = () => { const c = Object.assign({}, it, { id: crypto.randomUUID(), knock: { ...it.knock }, rules: (it.rules || []).map((r) => ({ ...r })), info: { ...it.info }, name: it.name + ' (2)' }); items.push(c); selected = c.id; changed(c); };
    $('#pDel').onclick = () => { const i = items.indexOf(it); items.splice(i, 1); selected = items[0]?.id || null; changed(); };
    $('#kTol').oninput = (e) => { $('#kTolO').textContent = e.target.value; };
    const k = () => { it.knock = { on: $('#kOn').checked, color: $('#kCol').value, tol: +$('#kTol').value, contiguous: $('#kCont').checked }; pvCache.delete(it.id); whiteCache.delete(it.id); shapeMaskCache.delete(it.id); render(); };
    ['#kOn', '#kCol', '#kTol', '#kCont'].forEach((s) => $(s).onchange = k);
    const redo = () => { pvCache.delete(it.id); whiteCache.delete(it.id); shapeMaskCache.delete(it.id); render(); };
    $$('[data-ri]').forEach((row) => { const r = it.rules[+row.dataset.ri];
      row.querySelector('[data-rc]').onchange = (e) => { r.color = e.target.value; redo(); };
      row.querySelector('[data-ra]').onchange = (e) => { r.action = e.target.value; redo(); };
      row.querySelector('[data-rt]').onchange = (e) => { r.tol = +e.target.value; redo(); };
      row.querySelector('[data-rd]').onclick = () => { it.rules.splice(+row.dataset.ri, 1); renderProps(); redo(); }; });
    $('#ruleAdd').onclick = () => { picking = 'rule'; cv.style.cursor = 'crosshair'; banner(t('Klicke im Bogen auf die Farbe, für die eine Regel gelten soll.')); };
    $('#gGo').onclick = () => {
      const c = Math.max(1, +$('#gC').value), r = Math.max(1, +$('#gR').value), gap = +S.gap;
      if (c * (it.wMm + gap) - gap > sheetDims().w) { banner(t('Das Raster ist breiter als die Folie.'), 'err'); return; }
      it.qty = c * r; syncPlacements();
      const mine = placements.filter((p) => p.itemId === it.id), others = placements.filter((p) => p.itemId !== it.id);
      const y0 = others.length ? Math.max(...others.map((p) => p.yMm + boxOf(p).h)) + gap : 0;
      mine.forEach((p, i) => { p.rot = 0; p.xMm = (i % c) * (it.wMm + gap); p.yMm = y0 + Math.floor(i / c) * (it.hMm + gap); });
      renderItems(); render();
    };
    $('#kPick').onclick = () => { picking = 'knock'; cv.style.cursor = 'crosshair'; banner(t('Klicke im Bogen auf die Farbe, die entfernt werden soll.')); };
  }
  let picking = false;
  function changed(it) { if (it) { shapeMaskCache.delete(it.id); whiteCache.delete(it.id); } autoNest(); renderItems(); renderProps(); }

  /* ================= Maus auf dem Bogen ================= */
  let drag = null;
  function hit(mx, my) {
    for (let i = placements.length - 1; i >= 0; i--) { const p = placements[i], b = boxOf(p); if (mx >= p.xMm && mx <= p.xMm + b.w && my >= p.yMm && my <= p.yMm + b.h) return p; }
    return null;
  }
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / scale, my = (e.clientY - r.top) / scale;
    const p = hit(mx, my);
    if (picking && p) {
      const pm = picking; picking = false; cv.style.cursor = ''; banner('');
      const it = itemById(p.itemId), b = boxOf(p);
      let u = (mx - p.xMm) / b.w, v = (my - p.yMm) / b.h;
      if (p.rot === 90) [u, v] = [v, 1 - u]; else if (p.rot === 180) [u, v] = [1 - u, 1 - v]; else if (p.rot === 270) [u, v] = [1 - v, u];
      if (it.flip) u = 1 - u;
      const px = it.canvas.getContext('2d').getImageData(Math.min(it.srcW - 1, Math.floor(u * it.srcW)), Math.min(it.srcH - 1, Math.floor(v * it.srcH)), 1, 1).data;
      const hex = '#' + [px[0], px[1], px[2]].map((x) => x.toString(16).padStart(2, '0')).join('');
      if (pm === 'rule') (it.rules ||= []).push({ color: hex, tol: 12, action: 'noWhite' }); else { it.knock.color = hex; it.knock.on = true; }
      pvCache.delete(it.id); whiteCache.delete(it.id); shapeMaskCache.delete(it.id); renderProps(); render(); return;
    }
    if (!p) { selected = null; renderItems(); renderProps(); render(); return; }
    selected = p.itemId; renderItems(); renderProps();
    drag = { p, dx: mx - p.xMm, dy: my - p.yMm }; cv.setPointerCapture(e.pointerId); render();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / scale, my = (e.clientY - r.top) / scale;
    const d = sheetDims(), b = boxOf(drag.p);
    drag.p.xMm = Math.max(0, Math.min(d.w - b.w, mx - drag.dx)); drag.p.yMm = Math.max(0, my - drag.dy); render();
  });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('dblclick', (e) => { // Drehen
    const r = cv.getBoundingClientRect(), p = hit((e.clientX - r.left) / scale, (e.clientY - r.top) / scale);
    if (p) { p.rot = (p.rot + 90) % 360; const d = sheetDims(), b = boxOf(p); if (p.xMm + b.w > d.w) p.xMm = Math.max(0, d.w - b.w); render(); }
  });
  window.addEventListener('keydown', (e) => {
    if (e.target.matches('input,select,textarea')) return;
    const it = itemById(selected); if (!it) return;
    if (e.key === 'Delete') { items.splice(items.indexOf(it), 1); selected = null; changed(); }
  });

  /* ================= RIP & Drucken ================= */
  function buildJob() {
    const d = sheetDims();
    const srcCache = new Map();
    const jobItems = [];
    for (const p of placements) {
      const it = itemById(p.itemId);
      if (!srcCache.has(it.id)) {
        // Bildauflösung höchstens 360 dpi bei Druckgröße (der RIP interpoliert hoch)
        const dpi = it.srcW / (it.wMm / 25.4), sc = Math.min(1, 360 / dpi);
        const w = Math.max(1, Math.round(it.srcW * sc)), h = Math.max(1, Math.round(it.srcH * sc));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(it.canvas, 0, 0, w, h);
        const id = g.getImageData(0, 0, w, h);
        if (it.knock.on) applyKnock(it, id.data, w, h);
        srcCache.set(it.id, { rules: (it.rules || []).map((r) => ({ ...r })), rgba: id.data, srcW: w, srcH: h, srcWmm: it.wMm, key: it.id });
      }
      const b = boxOf(p), src = srcCache.get(it.id);
      jobItems.push(Object.assign({ xMm: p.xMm, yMm: p.yMm, wMm: b.w, hMm: b.h, rot: p.rot, flip: it.flip }, src));
    }
    if (S.cropMarks) { // Schnittmarken: L-Ecken (4 mm) 1 mm außerhalb jedes Motivs
      const N = 48, mk = [];
      for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const a = new Uint8ClampedArray(N * N * 4);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const lx = sx ? N - 1 - x : x, ly = sy ? N - 1 - y : y;
          if ((ly >= N - 4 && lx >= 0) || (lx >= N - 4 && ly >= 0)) { const i = (y * N + x) * 4; a[i] = a[i + 1] = a[i + 2] = 0; a[i + 3] = 255; }
        }
        mk.push({ sx, sy, a });
      }
      for (const p of placements) { const b = boxOf(p);
        for (const m of mk) jobItems.push({ xMm: Math.max(0, p.xMm + (m.sx ? b.w + 1 : -5)), yMm: Math.max(0, p.yMm + (m.sy ? b.h + 1 : -5)), wMm: 4, hMm: 4, rot: 0, flip: false, rules: [], rgba: m.a, srcW: N, srcH: N, srcWmm: 4, key: 'mk' + m.sx + m.sy }); }
    }
    if (S.barOn) {
      const txt = (S.barText || '').trim() || new Date().toISOString().slice(0, 16).replace('T', ' ');
      const bc = code128(txt), mod = bc.length, sc = 4, H = 22, wMm = Math.min(60, Math.max(25, mod * 0.33));
      const c = document.createElement('canvas'); c.width = mod * sc; c.height = (H + 10) * 1; const g = c.getContext('2d');
      g.fillStyle = '#000'; bc.forEach((bar, i) => { if (bar) g.fillRect(i * sc, 0, sc, H); });
      g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.fillText(txt, c.width / 2, H + 9, c.width);
      const im = g.getImageData(0, 0, c.width, c.height), hMm = wMm * c.height / c.width;
      const bottom = Math.max(0, ...jobItems.map((j) => j.yMm + j.hMm)) + 3;
      jobItems.push({ xMm: 0, yMm: bottom, wMm, hMm, rot: 0, flip: false, rules: [], rgba: im.data, srcW: c.width, srcH: c.height, srcWmm: wMm, key: 'barcode' });
    }
    const len = d.fixed ? Math.max(...jobItems.map((j) => j.yMm + j.hMm)) + 2 : d.h;
    return {
      bidirectional: S.bidi === 'bi' ? true : S.bidi === 'uni' ? false : undefined, profileId: PROFILE.id, modeId: S.mode, slotUse: S.slotUse, sheetWidthMm: d.w, sheetLengthMm: len, items: jobItems,
      topMm: +S.topMm, media: { path: S.paperPath },
      white: { amount: 100, chokeMm: +S.white.chokeMm, highlight: +S.white.highlight, alphaMode: S.white.alphaMode, minAlpha: 8 },
      settings: {
        mirror: S.color.mirror, whiteCalib: S.calib.W / 100, layerSplit: S.white.layerSplit, whiteAmount: +S.white.amount, whiteDensity: 0.6,
        underBlack: S.white.underBlack / 100, neonAmt: S.neonAmt / 100, whiteDrop: S.white.drop, colorDrop: S.colorDrop,
        color: { saturation: (S.color.saturation + S.neonBoost * 0.6) / 100, brightness: S.color.brightness / 100, contrast: S.color.contrast / 100, colorLimit: S.color.colorLimit / 100, tac: S.color.tac / 100, gcr: S.neonBoost ? Math.min(+S.color.gcr, 0.3) : +S.color.gcr, curves: { c: mkCurve('C'), m: mkCurve('M'), y: mkCurve('Y'), k: mkCurve('K') } },
      },
    };
  }

  /* Kurven: 5 Stützpunkte (Alle × Kanal) × Kalibrierlimit → 17 Werte */
  const lin = (p, x) => { const n = p.length - 1, f = Math.min(n - 1e-9, x * n), i = Math.floor(f); return p[i] + (p[i + 1] - p[i]) * (f - i); };
  function mkCurve(ch) { const lim = S.calib[ch] / 100, o = []; for (let i = 0; i <= 16; i++) o.push(Math.min(1, Math.max(0, lin(S.curves.A, lin(S.curves[ch], i / 16)))) * lim); return o; }
  function drawCurve() {
    const cv = $('#crvCv'), g = cv.getContext('2d'), ch = $('#crvCh').value, p = S.curves[ch], W = 220, P = 14, X = (v) => P + v * (W - 2 * P), Y = (v) => W - P - v * (W - 2 * P);
    g.clearRect(0, 0, W, W); g.strokeStyle = '#2a3350'; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(X(i / 4), Y(0)); g.lineTo(X(i / 4), Y(1)); g.moveTo(X(0), Y(i / 4)); g.lineTo(X(1), Y(i / 4)); g.stroke(); }
    g.strokeStyle = '#3b82f6'; g.lineWidth = 2; g.beginPath(); p.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](X(i / 4), Y(v))); g.stroke();
    g.fillStyle = '#fff'; p.forEach((v, i) => { g.beginPath(); g.arc(X(i / 4), Y(v), 5, 0, 7); g.fill(); });
  }
  function bindCurve() {
    const cv = $('#crvCv'); let drag = -1;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 220, (e.clientY - r.top) / r.height * 220]; };
    cv.onpointerdown = (e) => { const [x, y] = pos(e), p = S.curves[$('#crvCh').value]; let best = 1e9; p.forEach((v, i) => { const d = Math.hypot(14 + i / 4 * 192 - x, 206 - v * 192 - y); if (d < best) { best = d; drag = i; } }); if (best > 18) drag = -1; else cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { if (drag < 0) return; const p = S.curves[$('#crvCh').value], y = pos(e)[1]; let v = Math.min(1, Math.max(0, (206 - y) / 192)); if (drag === 0) v = 0; if (drag > 0) v = Math.max(v, p[drag - 1]); if (drag < 4) v = Math.min(v, p[drag + 1]); p[drag] = +v.toFixed(3); drawCurve(); };
    cv.onpointerup = () => { if (drag >= 0) { drag = -1; save(); } };
    $('#crvCh').onchange = drawCurve; $('#crvReset').onclick = () => { S.curves[$('#crvCh').value] = [0, .25, .5, .75, 1]; drawCurve(); save(); };
    drawCurve();
  }
  const UP_KEYS = ['color', 'white', 'calib', 'curves', 'mode', 'colorDrop', 'bidi', 'preset', 'garment'];
  function renderUP() { const sel = $('#upSel'); sel.innerHTML = Object.keys(S.userPresets).map((n) => `<option>${n.replace(/</g, '&lt;')}</option>`).join('') || '<option value="">–</option>'; }
  function bindUP() {
    renderUP();
    $('#upSave').onclick = () => { const n = $('#upName').value.trim(); if (!n) return; const o = {}; for (const k of UP_KEYS) o[k] = structuredClone(S[k]); S.userPresets[n] = o; $('#upName').value = ''; renderUP(); $('#upSel').value = n; save(); banner(t('Gespeichert: ') + n, 'ok'); };
    $('#upLoad').onclick = () => { const o = S.userPresets[$('#upSel').value]; if (!o) return; for (const k of UP_KEYS) if (o[k] !== undefined) S[k] = structuredClone(o[k]); save(); location.reload(); };
    $('#upDel').onclick = () => { delete S.userPresets[$('#upSel').value]; renderUP(); save(); };
  }

  /* Code 128 (Zeichensatz B) → Array von Balken (1) / Lücken (0) in Modulbreite */
  const C128 = '212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112'.split(',');
  function code128(text) {
    const codes = [104]; let sum = 104;
    [...text].forEach((ch, i) => { const v = Math.max(0, Math.min(94, ch.charCodeAt(0) - 32)); codes.push(v); sum += v * (i + 1); });
    codes.push(sum % 103, 106);
    const out = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const c of codes) { let bar = 1; for (const w of C128[c]) { for (let k = 0; k < +w; k++) out.push(bar); bar ^= 1; } }
    return out.concat([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  }
  window.__code128 = code128;

  /* PDF: jede Seite wird ein Motiv (300 dpi, transparenter Hintergrund bleibt erhalten) */
  async function addPdf(file) {
    if (!window.pdfjsLib) throw new Error('PDF-Modul fehlt');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const n = Math.min(doc.numPages, 20);
    for (let i = 1; i <= n; i++) {
      const pg = await doc.getPage(i), v1 = pg.getViewport({ scale: 1 });           // 1 Einheit = 1/72 Zoll
      const sc = Math.min(300 / 72, 6000 / Math.max(v1.width, v1.height)), vp = pg.getViewport({ scale: sc });
      const c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp, background: 'rgba(0,0,0,0)' }).promise;
      await addCanvas(c, n > 1 ? file.name.replace(/\.pdf$/i, '') + '-' + i + '.pdf' : file.name, c.width / (v1.width / 72), true);
    }
  }

  function runWorker(msg, onProgress) {
    return new Promise((resolve, reject) => {
      const w = new Worker('js/ripworker.js'); const chunks = [];
      w.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'chunk') chunks.push(m.data);
        else if (m.type === 'progress') onProgress && onProgress(m.value);
        else if (m.type === 'done') { w.terminate(); resolve({ blob: new Blob(chunks, { type: 'application/octet-stream' }), result: m.result }); }
        else if (m.type === 'error') { w.terminate(); reject(new Error(m.message)); }
      };
      w.onerror = (e) => { w.terminate(); reject(new Error(e.message || 'Fehler im RIP')); };
      const transfer = [];
      w.postMessage(msg, transfer);
    });
  }
  function target() { return S.netIp ? 'tcp:' + S.netIp.trim() + ':9100' : S.printer; }
  async function sendToPrinter(blob, name, keep) {
    const r = await fetch(`/api/print?printer=${encodeURIComponent(target())}&name=${encodeURIComponent(name)}&keep=${keep ? 1 : 0}`, { method: 'POST', body: blob });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'Druck fehlgeschlagen');
    return j;
  }
  function setProgress(f, label) {
    const pr = $('#progress'); pr.classList.toggle('hidden', f == null);
    if (f == null) return; pr.firstElementChild.style.width = (f * 100).toFixed(0) + '%'; pr.lastElementChild.textContent = label || (Math.round(f * 100) + ' %');
  }

  async function doPrint(saveOnly) {
    if (busy) return;
    if (!placements.length) { banner(t('Bitte zuerst ein Motiv hinzufügen.')); return; }
    if (!saveOnly && !target()) { banner(t('Bitte oben rechts einen Drucker wählen (oder in den Einstellungen eine Netzwerk-IP eintragen).'), 'err'); return; }
    busy = true; $('#printBtn').disabled = true;
    const name = (items[0]?.name || 'Auftrag') + (items.length > 1 ? ` +${items.length - 1}` : '');
    try {
      setProgress(0, t('Rippen …'));
      const t0 = performance.now();
      const { blob, result } = await runWorker({ type: 'rip', job: buildJob() }, (f) => setProgress(f * 0.9, t('Rippen … {p} %', { p: Math.round(f * 100) })));
      const est = costEstimate(), P = S.prices;
      const colorMl = result.ink.filter((i) => i.use !== 'W').reduce((a, i) => a + i.ml, 0) * P.inkFactor * 1.15;
      const whiteMl = result.ink.filter((i) => i.use === 'W').reduce((a, i) => a + i.ml, 0) * P.inkFactor * 1.15;
      const cost = colorMl / 1000 * P.inkC + whiteMl / 1000 * P.inkW + est.film + est.powder;
      if (saveOnly) {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.prn'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      } else {
        setProgress(0.95, t('Sende an Drucker …'));
        const r = await sendToPrinter(blob, name, true);
        S.jobs.unshift({ at: Date.now(), name, lengthMm: Math.round(est.lengthMm), mode: S.mode, colorMl, whiteMl, cost, file: r.saved || '' });
        for (const i of result.ink) S.inkUsed[i.slot] = (S.inkUsed[i.slot] || 0) + i.ml * P.inkFactor * 1.15;
        S.jobs = S.jobs.slice(0, 500); S.lastPrint = Date.now(); renderMaint(); save(); renderJobs();
      }
      setProgress(1, t('Fertig in {s} s · Tinte {c} ml Farbe / {w} ml Weiß · {e}', { s: ((performance.now() - t0) / 1000).toFixed(1), c: colorMl.toFixed(2), w: whiteMl.toFixed(2), e: eur(cost) }));
    } catch (e) {
      setProgress(null); banner(t('Fehler: {m}', { m: e.message }), 'err', { label: t('Als Datei speichern'), onClick: () => doPrint(true) });
    } finally { busy = false; $('#printBtn').disabled = false; }
  }

  /* ================= Aufträge ================= */
  function renderJobs() {
    const loc = S.lang === 'en' ? 'en-GB' : S.lang === 'da' ? 'da-DK' : 'de-DE';
    $('#jobRows').innerHTML = S.jobs.map((j, i) => `<tr><td>${new Date(j.at).toLocaleString(loc)}</td><td>${escapeHtml(j.name)}</td><td>${j.lengthMm} mm</td><td>${j.mode}</td>
      <td>${(j.colorMl || 0).toFixed(2)} / ${(j.whiteMl || 0).toFixed(2)} ml</td><td>${eur(j.cost || 0)}</td>
      <td>${j.file ? `<button class="small" data-re="${i}">${t('Nachdrucken')}</button>` : ''} <button class="small ghost" data-del="${i}">×</button></td></tr>`).join('') || `<tr><td colspan="7" class="muted">${t('Noch keine Aufträge.')}</td></tr>`;
    $$('[data-re]').forEach((b) => b.onclick = async () => {
      const j = S.jobs[+b.dataset.re];
      const r = await (await fetch(`/api/reprint?file=${encodeURIComponent(j.file)}&printer=${encodeURIComponent(target())}`, { method: 'POST' })).json();
      banner(r.ok ? t('Nachdruck gesendet.') : t('Fehler: {m}', { m: r.error }), r.ok ? 'warn' : 'err');
    });
    $$('[data-del]').forEach((b) => b.onclick = async () => {
      const j = S.jobs.splice(+b.dataset.del, 1)[0];
      if (j.file) await fetch(`/api/jobs/delete?file=${encodeURIComponent(j.file)}`, { method: 'POST' });
      save(); renderJobs();
    });
  }
  $('#exportCsv').onclick = () => {
    const rows = [['Datum', 'Name', 'Laenge_mm', 'Modus', 'Farbe_ml', 'Weiss_ml', 'Kosten_EUR'], ...S.jobs.map((j) => [new Date(j.at).toISOString(), j.name, j.lengthMm, j.mode, (j.colorMl || 0).toFixed(3), (j.whiteMl || 0).toFixed(3), (j.cost || 0).toFixed(2)])];
    const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'dtfstudio-auftraege.csv'; a.click();
  };

  /* ================= Wartung ================= */
  const lvl = (slot) => Math.max(0, 1 - (S.inkUsed[slot] || 0) / S.inkCap);
  function afterMaint(kind) {
    if (kind === 'cleanHead') { S.waste = (S.waste || 0) + S.cleanMl; for (const s of PROFILE.slots) S.inkUsed[s.slot] = (S.inkUsed[s.slot] || 0) + S.cleanMl / PROFILE.slots.length; }
    if (kind === 'nozzleCheck') { S.waste = (S.waste || 0) + 0.3; const r = S.reminders.find((x) => x.id === 'nozzle'); if (r) r.last = Date.now(); }
  }
  function renderInk() {
    const names = { K: 'Schwarz', C: 'Cyan', M: 'Magenta', Y: 'Gelb', W: 'Weiß', off: 'aus' };
    const col = { K: '#222', C: '#00b7eb', M: '#e5007d', Y: '#ffe100', W: '#e5e7eb', off: '#666' };
    const wp = Math.min(100, Math.round((S.waste || 0) / S.wasteCap * 100));
    $('#inkBars').innerHTML = PROFILE.slots.map((s) => {
      const use = S.slotUse[s.slot] || s.use, l = lvl(s.slot), pct = Math.round(l * 100);
      return `<div class="inkbar"><span>${t(s.label)}-${t('Schacht')} · ${t(names[use] || use)}</span><div class="bar"><i style="width:${pct}%;background:${l < 0.2 ? '#ef4444' : col[use] === '#222' ? '#8b93a7' : col[use]}"></i></div><b>${pct} %</b><button class="small" data-fill="${s.slot}">${t('Neu gefüllt')}</button></div>`;
    }).join('') + `<div class="inkbar"><span>${t('Wastetank')}</span><div class="bar"><i style="width:${wp}%;background:${wp > 80 ? '#ef4444' : '#f59e0b'}"></i></div><b>${wp} %</b><button class="small" data-wastereset>${t('Zurückgesetzt')}</button></div>`;
    $$('[data-fill]').forEach((b) => b.onclick = () => { S.inkUsed[b.dataset.fill] = 0; logMaint(t('Neu gefüllt') + ': ' + b.dataset.fill); });
    $$('[data-wastereset]').forEach((b) => b.onclick = () => { S.waste = 0; const r = S.reminders.find((x) => x.id === 'waste'); if (r) r.last = Date.now(); logMaint(t('Wastetank zurückgesetzt')); });
  }
  function renderReminders() {
    const now = Date.now();
    $('#remList').innerHTML = S.reminders.map((r, i) => {
      const left = Math.ceil((r.last + r.everyDays * 864e5 - now) / 864e5), due = r.on && left <= 0;
      return `<div class="rem ${due ? 'due' : ''}"><label><input type="checkbox" data-ron="${i}" ${r.on ? 'checked' : ''}> ${t(r.label)}</label><span>${t('alle')} <input type="number" min="1" max="365" value="${r.everyDays}" data-rev="${i}" style="width:60px"> ${t('Tage')}</span><span class="${due ? '' : 'muted'}">${due ? t('fällig!') : t('in {n} Tagen', { n: left })}</span><button class="small" data-rdone="${i}">${t('Erledigt')}</button></div>`;
    }).join('');
    $$('[data-ron]').forEach((e) => e.onchange = () => { S.reminders[+e.dataset.ron].on = e.checked; save(); renderReminders(); });
    $$('[data-rev]').forEach((e) => e.onchange = () => { S.reminders[+e.dataset.rev].everyDays = Math.max(1, +e.value); save(); renderReminders(); });
    $$('[data-rdone]').forEach((b) => b.onclick = () => {
      const r = S.reminders[+b.dataset.rdone]; r.last = Date.now();
      if (r.id === 'waste') S.waste = 0; if (r.id === 'white') S.lastWhiteShake = r.last;
      logMaint(t(r.label)); banner('');
    });
  }
  function checkReminders() {
    const now = Date.now(), due = S.reminders.filter((r) => r.on && now - r.last >= r.everyDays * 864e5).map((r) => t(r.label)), warn = [];
    for (const s of PROFILE.slots) if ((S.slotUse[s.slot] || s.use) !== 'off' && lvl(s.slot) < 0.2) warn.push(t(s.label) + ' ' + Math.round(lvl(s.slot) * 100) + ' %');
    if ((S.waste || 0) / S.wasteCap > 0.8) warn.push(t('Wastetank') + ' ' + Math.round(S.waste / S.wasteCap * 100) + ' %');
    if (!due.length && !warn.length) return;
    banner((due.length ? t('Fällig: ') + due.join(', ') : '') + (warn.length ? (due.length ? ' · ' : '') + t('Füllstand niedrig: ') + warn.join(', ') : ''), 'warn', { label: t('Zur Wartung'), onClick: () => { document.querySelector('[data-tab=maint]').click(); banner(''); } });
  }
  function logMaint(txt) { S.maintLog.unshift({ at: Date.now(), txt }); S.maintLog = S.maintLog.slice(0, 200); save(); renderMaint(); }
  function renderMaint() {
    const loc = S.lang === 'en' ? 'en-GB' : S.lang === 'da' ? 'da-DK' : 'de-DE';
    $('#maintLog').innerHTML = S.maintLog.map((l) => `<li>${new Date(l.at).toLocaleString(loc)} – ${escapeHtml(l.txt)}</li>`).join('') || `<li>${t('Noch keine Einträge.')}</li>`;
    renderInk(); renderReminders();
    const h = S.lastWhiteShake ? Math.round((Date.now() - S.lastWhiteShake) / 36e5) : null;
    $('#whiteInfo').textContent = h == null ? t('Weiße Tinte setzt sich ab. Vor dem Drucken täglich schütteln bzw. umwälzen.') : t('Zuletzt geschüttelt vor {h} Stunden. Empfehlung: täglich.', { h });
  }
  $$('[data-maint]').forEach((b) => b.onclick = async () => {
    if (!target()) { banner(t('Bitte oben rechts einen Drucker wählen (oder in den Einstellungen eine Netzwerk-IP eintragen).'), 'err'); return; }
    try { const { blob } = await runWorker({ type: 'raw', name: b.dataset.maint }); await sendToPrinter(blob, b.dataset.maint, false); afterMaint(b.dataset.maint); logMaint(b.textContent); banner(t('An den Drucker gesendet.')); }
    catch (e) { banner(t('Fehler: {m}', { m: e.message }), 'err'); }
  });
  $('#channelTest').onclick = async () => {
    // Kanaltest = Testbild mit reinen Farbflächen über die normale Pipeline (zeigt Kanalbelegung und Weiß)
    const c = document.createElement('canvas'); c.width = 1800; c.height = 360; const g = c.getContext('2d');
    const cols = [['#00ffff', 'C'], ['#ff00ff', 'M'], ['#ffff00', 'Y'], ['#000000', 'K'], ['#ffffff', 'W']];
    cols.forEach(([col, l], i) => { g.fillStyle = col; g.fillRect(i * 360 + 10, 10, 340, 280); g.fillStyle = col === '#000000' ? '#fff' : '#000'; g.font = 'bold 120px system-ui'; g.fillText(l, i * 360 + 130, 200); });
    g.fillStyle = '#888'; g.font = '40px system-ui'; g.fillText('DTFStudio Kanaltest', 20, 345);
    addCanvas(c, 'Kanaltest', 300);
    document.querySelector('[data-tab=print]').click();
    banner(t('Kanaltest wurde als Motiv hinzugefügt – jetzt „RIP & Drucken“.'));
  };
  $('#regTest').onclick = () => {
    // Feine Linien je Farbe mit Weiß darunter: zeigt, ob Farb- und Weißreihen übereinander liegen
    const c = document.createElement('canvas'); c.width = 1500; c.height = 600; const g = c.getContext('2d');
    ['#00ffff', '#ff00ff', '#ffff00', '#000000'].forEach((col, i) => {
      g.fillStyle = col;
      for (let k = 0; k < 12; k++) { g.fillRect(20 + i * 370, 20 + k * 40, 340, 2 + (k % 3)); g.fillRect(20 + i * 370 + k * 28, 520, 2 + (k % 3), 60); }
    });
    addCanvas(c, 'Passertest', 300);
    S.white.chokeMm = 0; bindInputs(); save();
    document.querySelector('[data-tab=print]').click();
    banner(t('Passertest hinzugefügt (Weiß schrumpfen auf 0 gestellt). Drucken und mit der Lupe prüfen: Weiß muss genau unter den Farblinien liegen. Danach Weiß schrumpfen wieder auf 0,15 mm stellen.'));
  };
  $('#rampTest').onclick = () => {
    const c = document.createElement('canvas'); c.width = 1500; c.height = 800; const g = c.getContext('2d');
    const rows = [['C', (v) => `rgb(${Math.round(255 * (1 - v))},255,255)`], ['M', (v) => `rgb(255,${Math.round(255 * (1 - v))},255)`], ['Y', (v) => `rgb(255,255,${Math.round(255 * (1 - v))})`], ['K', (v) => `rgb(${Math.round(255 * (1 - v))},${Math.round(255 * (1 - v))},${Math.round(255 * (1 - v))})`], ['W', (v) => `rgba(255,255,255,${v})`]];
    g.font = 'bold 34px system-ui';
    rows.forEach(([n, f], r) => { for (let i = 0; i < 10; i++) { g.fillStyle = f((i + 1) / 10); g.fillRect(70 + i * 140, 10 + r * 155, 130, 100); g.fillStyle = '#000'; g.fillText(i + 1, 110 + i * 140, 145 + r * 155); } g.fillStyle = '#000'; g.fillText(n, 15, 70 + r * 155); });
    addCanvas(c, 'Tintenrampe', 300);
    document.querySelector('[data-tab=print]').click();
    banner(t('Tintenrampe hinzugefügt. Drucken, pressen und je Kanal die Stufe notieren, ab der die Farbe nicht mehr satter wird. Dann unter Wartung → Kalibrierung eintragen.'));
  };
  $('#whiteShaken').onclick = () => { S.lastWhiteShake = Date.now(); const rw = S.reminders.find((x) => x.id === 'white'); if (rw) rw.last = Date.now(); logMaint(t('Weiß geschüttelt / umgewälzt')); banner(''); };

  /* ================= Einstellungen ================= */
  const USES = [['C', 'Cyan'], ['M', 'Magenta'], ['Y', 'Gelb'], ['K', 'Schwarz'], ['W', 'Weiß'], ['NP', 'Neon-Pink'], ['NY', 'Neon-Gelb'], ['NG', 'Neon-Grün'], ['NO', 'Neon-Orange'], ['off', 'aus']];
  const SWATCH = { NP: '#ff2d95', NY: '#d8ff00', NG: '#39ff14', NO: '#ff8a00', C: '#00b7eb', M: '#e5007d', Y: '#ffe100', K: '#111', W: '#fff', off: 'transparent' };
  function renderSlots() {
    $('#slotMap').innerHTML = PROFILE.slots.map((s) => {
      const use = S.slotUse[s.slot] || s.use;
      return `<div class="slot"><b>${t(s.label)}</b><i style="background:${SWATCH[use]};border:1px solid #555"></i>
        <select data-slot="${s.slot}">${USES.map(([v, l]) => `<option value="${v}" ${v === use ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></div>`;
    }).join('');
    $$('[data-slot]').forEach((sel) => sel.onchange = () => { S.slotUse[sel.dataset.slot] = sel.value; save(); renderSlots(); });
  }
  function initToolbar() {   // Werkzeugleiste: Knöpfe reichen an die Motiv-Schaltflächen durch
    $('#tbAdd').onclick = () => $('#fileIn').click();
    for (const [id, target] of [['#tbFlip', '#pFlip'], ['#tbDup', '#pDup'], ['#tbDel', '#pDel']]) $(id).onclick = () => { const el = document.querySelector(target); if (el) el.click(); else banner(t('Zuerst ein Motiv wählen.')); };
  }
  function initGrips() {
    const tp = $('#tab-print'), K = 'dtf.layout';
    try { const v = JSON.parse(localStorage.getItem(K) || '{}'); if (v.w) tp.style.setProperty('--leftw', v.w + 'px'); if (v.h) tp.style.setProperty('--dockh', v.h + 'px'); } catch (e) {}
    const save = () => localStorage.setItem(K, JSON.stringify({ w: parseInt(tp.style.getPropertyValue('--leftw')) || 0, h: parseInt(tp.style.getPropertyValue('--dockh')) || 0 }));
    const drag = (el, move) => el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('drag');
      const mv = (ev) => { move(ev); render(); };
      const up = () => { el.classList.remove('drag'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); save(); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
    });
    drag($('#gripV'), (ev) => { const r = tp.getBoundingClientRect(); tp.style.setProperty('--leftw', Math.max(260, Math.min(r.width - 380, ev.clientX - r.left)) + 'px'); });
    drag($('#gripH'), (ev) => { const r = tp.getBoundingClientRect(); tp.style.setProperty('--dockh', Math.max(120, Math.min(r.height - 220, r.bottom - 28 - ev.clientY)) + 'px'); });
    $('#gripV').ondblclick = () => { tp.style.removeProperty('--leftw'); save(); render(); };
    $('#gripH').ondblclick = () => { tp.style.removeProperty('--dockh'); save(); render(); };
  }
  function initColorDlg() {
    const dlg = $('#colorDlg'), tabs = [...document.querySelectorAll('#cdTabs button')], panes = [...document.querySelectorAll('#colorDlg .rt')];
    tabs.forEach((b) => b.onclick = () => { tabs.forEach((x) => x.classList.toggle('on', x === b)); panes.forEach((q) => q.classList.toggle('on', q.dataset.rt === b.dataset.rt)); if (b.dataset.rt === 'kurven') drawCurve(); });
    const open = () => { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); if ($('#cdTabs button.on').dataset.rt === 'kurven') drawCurve(); };
    const close = () => dlg.close ? dlg.close() : dlg.removeAttribute('open');
    $('#colorBtn').onclick = open; $('#colorClose').onclick = close; $('#colorOk').onclick = close;
    $('#gotoQueue').onclick = () => document.querySelector('[data-tab=queue]').click();
  }
  function initAccordion() {   // Reiter der rechten Seite
    const tabs = [...document.querySelectorAll('#rtabs button')], panes = [...document.querySelectorAll('.dock .rt')];
    tabs.forEach((b) => b.onclick = () => { tabs.forEach((x) => x.classList.toggle('on', x === b)); panes.forEach((q) => q.classList.toggle('on', q.dataset.rt === b.dataset.rt)); if (b.dataset.rt === 'kurven') drawCurve(); });
  }
  function bindInputs() {
    const bind = (sel, get, set, fmt) => { const el = $(sel); const out = $(sel + 'O'); const upd = () => { if (out) out.textContent = fmt ? fmt(el.value) : el.value; };
      if (el.type === 'checkbox') el.checked = get(); else el.value = get(); upd();
      el.addEventListener(el.type === 'range' ? 'input' : 'change', () => { set(el.type === 'checkbox' ? el.checked : el.type === 'number' || el.type === 'range' ? +el.value : el.value); upd(); save(); whiteCache.clear(); render(); }); };
    bind('#wAmount', () => S.white.amount, (v) => S.white.amount = v, (v) => v + '%');
    bind('#wChoke', () => S.white.chokeMm, (v) => S.white.chokeMm = v);
    bind('#wHighlight', () => S.white.highlight, (v) => S.white.highlight = v);
    bind('#wUnderBlack', () => S.white.underBlack, (v) => S.white.underBlack = v);
    bind('#wAlpha', () => S.white.alphaMode, (v) => S.white.alphaMode = v);
    bind('#wDrop', () => S.white.drop, (v) => S.white.drop = v);
    bind('#layerSplit', () => S.white.layerSplit, (v) => S.white.layerSplit = v);
    bind('#cSat', () => S.color.saturation, (v) => S.color.saturation = v, (v) => v + '%');
    bind('#cBright', () => S.color.brightness, (v) => S.color.brightness = v);
    bind('#cContrast', () => S.color.contrast, (v) => S.color.contrast = v, (v) => v + '%');
    bind('#cLimit', () => S.color.colorLimit, (v) => S.color.colorLimit = v);
    bind('#cTac', () => S.color.tac, (v) => S.color.tac = v);
    bind('#cGcr', () => String(S.color.gcr), (v) => S.color.gcr = +v);
    bind('#barOn', () => S.barOn, (v) => S.barOn = v);
    bind('#barText', () => S.barText, (v) => S.barText = v);
    bind('#neonBoost', () => S.neonBoost, (v) => S.neonBoost = v, (v) => v + '%');
    bind('#neonAmt', () => S.neonAmt, (v) => S.neonAmt = v, (v) => v + '%');
    bind('#cropMarks', () => S.cropMarks, (v) => S.cropMarks = v);
    bind('#cDrop', () => S.colorDrop, (v) => S.colorDrop = v);
    bind('#bidi', () => S.bidi, (v) => S.bidi = v);
    bind('#mirror', () => S.color.mirror, (v) => S.color.mirror = v);
    bind('#gap', () => S.gap, (v) => { S.gap = v; autoNest(); });
    for (const k of ['C', 'M', 'Y', 'K', 'W']) bind('#cal' + k, () => S.calib[k], (v) => S.calib[k] = Math.max(10, Math.min(100, v)));
    bind('#hotAuto', () => S.hotAuto, (v) => S.hotAuto = v);
    bind('#timeFactor', () => S.timeFactor, (v) => S.timeFactor = v);
    bind('#inkCap', () => S.inkCap, (v) => { S.inkCap = Math.max(1, v); renderInk(); });
    bind('#wasteCap', () => S.wasteCap, (v) => { S.wasteCap = Math.max(10, v); renderInk(); });
    bind('#cleanMl', () => S.cleanMl, (v) => S.cleanMl = v);
    bind('#amNozzleOn', () => S.autoMaint.nozzleOn, (v) => S.autoMaint.nozzleOn = v);
    bind('#amNozzleH', () => S.autoMaint.nozzleH, (v) => S.autoMaint.nozzleH = v);
    bind('#amCleanOn', () => S.autoMaint.cleanOn, (v) => S.autoMaint.cleanOn = v);
    bind('#amCleanH', () => S.autoMaint.cleanH, (v) => S.autoMaint.cleanH = v);
    bind('#netIp', () => S.netIp, (v) => S.netIp = v);
    bind('#paperPath', () => S.paperPath, (v) => S.paperPath = v);
    bind('#topMm', () => S.topMm, (v) => S.topMm = v);
    for (const [id, k] of [['#pInkC', 'inkC'], ['#pInkW', 'inkW'], ['#pFilm', 'film'], ['#pPowder', 'powder'], ['#pPowderG', 'powderG'], ['#pInkFactor', 'inkFactor']]) bind(id, () => S.prices[k], (v) => S.prices[k] = v);
    $('#modeSel').innerHTML = PROFILE.modes.map((m) => `<option value="${m.id}">${t(m.label)}</option>`).join('');
    bind('#modeSel', () => S.mode, (v) => S.mode = v);
    $('#presetSel').innerHTML = MEDIA_PRESETS.map((p) => `<option value="${p.id}">${t(p.name)}</option>`).join('');
    $('#presetSel').value = S.preset;
    $('#presetSel').onchange = () => applyPreset($('#presetSel').value);
    $('#sheetType').value = S.sheetType; $('#sheetType').onchange = () => { S.sheetType = $('#sheetType').value; save(); autoNest(); };
    $('#nestMode').value = S.nestMode; $('#nestMode').onchange = () => { S.nestMode = $('#nestMode').value; save(); autoNest(); };
    $$('#garment button').forEach((b) => { b.classList.toggle('on', b.dataset.g === S.garment); b.onclick = () => applyGarment(b.dataset.g); });
  }
  function applyPreset(id) {
    const p = MEDIA_PRESETS.find((x) => x.id === id); if (!p) return;
    S.preset = id; S.mode = p.mode; S.white.amount = p.white.amount; S.white.chokeMm = p.white.chokeMm; S.color.tac = Math.round(p.color.tac * 100); S.color.colorLimit = Math.round(p.color.colorLimit * 100);
    save(); bindInputs(); whiteCache.clear(); render(); banner(t(p.hint));
  }
  function applyGarment(g) {
    const pr = DTF.white.PRESETS[g]; S.garment = g;
    S.white.amount = g === 'light' ? 60 : Math.max(100, S.white.amount === 60 ? 100 : S.white.amount);
    S.white.underBlack = pr.underBlack; save(); bindInputs(); whiteCache.clear(); render();
  }

  /* ================= Drucker, Updates ================= */
  async function loadPrinters() {
    try {
      const r = await (await fetch('/api/printers')).json();
      const sel = $('#printerSel');
      sel.innerHTML = `<option value="">${t('– Drucker wählen –')}</option>` + r.printers.map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`).join('');
      if (!S.printer) { const guess = r.printers.find((p) => /15000|dtf/i.test(p.name)); if (guess) { S.printer = guess.name; save(); } }
      sel.value = S.printer;
      $('#printerState').className = 'dot ' + (S.printer || S.netIp ? 'ok' : 'err');
      sel.onchange = () => { S.printer = sel.value; save(); $('#printerState').className = 'dot ' + (S.printer ? 'ok' : 'err'); };
    } catch { $('#printerState').className = 'dot err'; }
  }
  async function checkUpdate(manual) {
    $('#updInfo').textContent = t('Suche nach Update …');
    try {
      const c = await (await fetch('/api/update/check')).json();
      if (!c.ok) { $('#updInfo').textContent = c.error; if (manual) banner(c.error, 'err'); return; }
      if (!c.available) { $('#updInfo').textContent = t('Version {v} ist aktuell.', { v: c.current.version }); if (manual) banner(t('Version {v} ist aktuell.', { v: c.current.version })); return; }
      banner(t('Update auf Version {v} wird installiert …', { v: c.remote.version }));
      const a = await (await fetch('/api/update/apply', { method: 'POST' })).json();
      if (!a.ok) { banner(a.error, 'err'); $('#updInfo').textContent = a.error; return; }
      if (a.updated) { await fetch('/api/restart', { method: 'POST' }).catch(() => {}); banner(t('Update installiert – Programm startet neu …')); setTimeout(() => location.reload(), 4000); }
    } catch (e) { $('#updInfo').textContent = t('Update-Prüfung fehlgeschlagen: {m}', { m: e.message }); if (manual) banner($('#updInfo').textContent, 'err'); }
  }

  /* ================= Hotfolder ================= */
  let hotBusy = false;
  async function pollHot() {
    if (hotBusy || busy) return; hotBusy = true;
    try {
      const h = await (await fetch('/api/hotfolder')).json();
      $('#hotInfo').textContent = t('Bilder in diesen Ordner legen, sie erscheinen automatisch: ') + h.path;
      const am = await (await fetch('/api/automaint')).json(); let chg = false;
      for (const e of (am.log || []).slice().reverse()) if (e.at > (S.autoSeen || 0)) { S.autoSeen = e.at; if (!/Fehler/.test(e.txt)) afterMaint(e.kind === 'clean' ? 'cleanHead' : 'nozzleCheck'); S.maintLog.unshift({ at: e.at, txt: e.txt }); chg = true; }
      if (chg) { save(); renderMaint(); }
      if (!h.files.length) return;
      const t0 = Date.now();
      for (const name of h.files) {
        const blob = await (await fetch('/api/hotfolder/file?name=' + encodeURIComponent(name))).blob();
        const meta = await (await fetch('/api/hotfolder/meta?name=' + encodeURIComponent(name))).json().catch(() => ({}));
        try { if (meta.nr) await addAuftrag(blob, name, meta); else await addFile(new File([blob], name, { type: blob.type === 'application/octet-stream' ? '' : blob.type })); } catch (e) { banner(t('„{n}“ konnte nicht geladen werden: {m}', { n: name, m: e.message }), 'err'); }
        await fetch('/api/hotfolder/done?name=' + encodeURIComponent(name), { method: 'POST' });
      }
      if (S.hotAuto && placements.length && target()) {
        await doPrint(false);
        if ((S.jobs[0]?.at || 0) >= t0) { items.length = 0; placements = []; selected = null; renderItems(); renderProps(); render(); }
      }
    } catch { /* Server weg */ } finally { hotBusy = false; }
  }

  /* ================= Hilfe ================= */
  function renderHelp() { $('#tab-help').innerHTML = I18N.help(S.lang); }

  /* ================= Sprache ================= */
  function applyLang() {
    I18N.set(S.lang); document.documentElement.lang = S.lang;
    $$('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    initToolbar(); initAccordion(); initColorDlg(); initGrips(); bindInputs(); bindCurve(); bindUP(); renderSlots(); renderItems(); renderProps(); renderJobs(); renderMaint(); renderHelp(); render();
  }

  /* ================= Start ================= */
  async function init() {
    try { const st = await (await fetch('/api/state')).json(); S = deep(structuredClone(DEFAULTS), st || {}); } catch { /* Standard */ }
    try { const v = await (await fetch('/api/version')).json(); $('#ver').textContent = 'v' + v.version; } catch { /* egal */ }
    $('#lang').value = S.lang; $('#lang').onchange = () => { S.lang = $('#lang').value; save(); applyLang(); };
    $$('.tabs button').forEach((b) => b.onclick = () => {
      $$('.tabs button').forEach((x) => x.classList.toggle('active', x === b));
      $$('.tab').forEach((x) => x.classList.toggle('active', x.id === 'tab-' + b.dataset.tab));
      if (b.dataset.tab === 'print') render();
    });
    const fi = $('#fileIn'), drop = $('#drop');
    fi.onchange = async () => { for (const f of fi.files) { try { await addFile(f); } catch (e) { banner(t('„{n}“ konnte nicht geladen werden: {m}', { n: f.name, m: e.message }), 'err'); } } fi.value = ''; };
    ['dragover', 'dragenter'].forEach((ev) => document.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => document.addEventListener(ev, () => drop.classList.remove('over')));
    document.addEventListener('drop', async (e) => { e.preventDefault(); for (const f of e.dataTransfer.files) { try { await addFile(f); } catch (er) { banner(t('„{n}“ konnte nicht geladen werden: {m}', { n: f.name, m: er.message }), 'err'); } } });
    document.addEventListener('paste', async (e) => { for (const it of e.clipboardData.items) if (it.type.startsWith('image/')) await addFile(it.getAsFile()); });
    $('#addTest').onclick = testImage;
    $('#nestBtn').onclick = autoNest;
    $('#viewMode').onchange = render; $('#shirtColor').oninput = render;
    $('#zoomIn').onclick = () => { zoom = scale * 1.25; render(); };
    $('#zoomOut').onclick = () => { zoom = Math.max(0.3, scale / 1.25); render(); };
    $('#zoomFit').onclick = () => { zoom = 0; render(); };
    $('#printBtn').onclick = () => doPrint(false);
    $('#savePrn').onclick = () => doPrint(true);
    $('#ver').onclick = () => checkUpdate(true);
    $('#updBtn').onclick = () => checkUpdate(true);
    $('#resetBtn').onclick = () => { const keep = { jobs: S.jobs, maintLog: S.maintLog, printer: S.printer }; S = deep(structuredClone(DEFAULTS), keep); save(); applyLang(); };
    window.addEventListener('resize', () => render());
    applyLang();
    loadPrinters();
    checkUpdate(false);
    pollHot(); setInterval(pollHot, 5000);
    // Erinnerungen und Füllstand
    for (const r of S.reminders) if (!r.last) r.last = Date.now();
    save(); checkReminders(); setInterval(checkReminders, 30 * 60 * 1000);
    $('#knockBtn').onclick = () => { const it = itemById(selected) || items[0]; if (!it) { banner(t('Zuerst ein Motiv hinzufügen.')); return; } selected = it.id; renderItems(); renderProps(); document.querySelector('#rtabs [data-rt=knock]').click(); picking = 'knock'; cv.style.cursor = 'crosshair'; banner(t('Klicke im Bogen auf die Farbe, die entfernt werden soll (Knockout).')); };
  }
  init();
})();
