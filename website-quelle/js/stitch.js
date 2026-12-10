// Sticken: die echten Stiche aus StickStudio (Auto-Digitalisieren des Emblems) – Stich für Stich im Stickrahmen.
export function initStitch({ canvas, dataUrl, fabricUrl, onProgress }) {
  let cx = canvas.getContext('2d');
  const work = document.createElement('canvas');   // bereits gestickte Stiche
  const wx = work.getContext('2d');
  let data = null, fabric = null, S = 0, drawn = 0, target = 0, size = 0, scale = 1, ox = 0, oy = 0;
  const thread = [];

  const img = new Image();
  img.src = fabricUrl;
  const ready = Promise.all([
    fetch(dataUrl).then((r) => r.json()),
    new Promise((res) => { img.onload = res; img.onerror = res; }),
  ]).then(([d]) => {
    data = d;
    fabric = img;
    S = d.p.length / 3;
    // Farbwechsel-Positionen für die Anzeige
    let prev = -1;
    for (let i = 0; i < S; i++) {
      const c = d.p[i * 3 + 2] & 3;
      if (c !== prev) { thread.push({ at: i, c }); prev = c; }
    }
    layout();
  });

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  let cols = [];

  function layout() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    size = Math.min(1600, Math.round((r.width || 600) * dpr));
    canvas.width = canvas.height = size;
    work.width = work.height = size;
    if (!data) return;
    const inner = size * .56;
    scale = inner / Math.max(data.w, data.h);
    ox = (size - data.w * scale) / 2; oy = (size - data.h * scale) / 2;
    cols = data.pal.map((p) => ({ base: p[0], hi: shade(p[0], .45), lo: shade(p[0], -.45), name: p[1] }));
    drawn = 0;
    wx.clearRect(0, 0, size, size);
    paint();
  }

  function stitchRange(a, b) {
    const p = data.p;
    const w = Math.max(1.2, 4.2 * scale);           // Garnstärke ~0,4 mm
    wx.lineCap = 'round';
    for (let i = Math.max(1, a); i < b; i++) {
      const f = p[i * 3 + 2];
      if (f & 4) continue;                          // Sprung: kein Faden sichtbar
      const x0 = ox + p[i * 3 - 3] * scale, y0 = oy + p[i * 3 - 2] * scale;
      const x1 = ox + p[i * 3] * scale, y1 = oy + p[i * 3 + 1] * scale;
      const c = cols[f & 3];
      wx.lineWidth = w + 1.1; wx.strokeStyle = 'rgba(0,0,0,.28)';
      wx.beginPath(); wx.moveTo(x0 + .6, y0 + .9); wx.lineTo(x1 + .6, y1 + .9); wx.stroke();
      wx.lineWidth = w; wx.strokeStyle = c.lo;
      wx.beginPath(); wx.moveTo(x0, y0); wx.lineTo(x1, y1); wx.stroke();
      wx.lineWidth = w * .62; wx.strokeStyle = c.base;
      wx.beginPath(); wx.moveTo(x0 - .2, y0 - .25); wx.lineTo(x1 - .2, y1 - .25); wx.stroke();
      wx.lineWidth = w * .2; wx.strokeStyle = c.hi;
      wx.beginPath(); wx.moveTo(x0 - .45, y0 - .55); wx.lineTo(x1 - .45, y1 - .55); wx.stroke();
    }
  }

  let bg = null, bgFab = false, ringCache = null;
  function paint() {
    if (!data) return;
    const n = Math.round(target * S);
    if (n < drawn) { wx.clearRect(0, 0, size, size); drawn = 0; }
    if (n > drawn) { stitchRange(drawn, n); drawn = n; }
    // Stoff im Rahmen
    cx.clearRect(0, 0, size, size);
    const R = size * .39, c = size / 2;
    // Stoff + Licht nur einmal je Größe zeichnen (zwischengespeichert)
    const fab = !!(fabric && fabric.width);
    if (!bg || bg.width !== size || bgFab !== fab) {
      bg = bg || document.createElement('canvas'); bg.width = bg.height = size; bgFab = fab;
      const b = bg.getContext('2d');
      b.save(); b.beginPath(); b.arc(c, c, R, 0, Math.PI * 2); b.clip();
      if (fab) { b.fillStyle = b.createPattern(fabric, 'repeat'); } else b.fillStyle = '#e2dbcc';
      b.fillRect(0, 0, size, size);
      const lg = b.createRadialGradient(c * .8, c * .7, R * .1, c, c, R);
      lg.addColorStop(0, 'rgba(255,255,255,.12)'); lg.addColorStop(.8, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.35)');
      b.fillStyle = lg; b.fillRect(0, 0, size, size); b.restore();
      ringCache = null;
    }
    cx.drawImage(bg, 0, 0);
    cx.save();
    cx.beginPath(); cx.arc(c, c, R, 0, Math.PI * 2); cx.clip();
    cx.drawImage(work, 0, 0);
    // Nadel / Nähfuß
    const i = Math.min(S - 1, Math.max(0, n - 1));
    if (n > 0 && n < S) {
      const x = ox + data.p[i * 3] * scale, y = oy + data.p[i * 3 + 1] * scale;
      const col = cols[data.p[i * 3 + 2] & 3];
      cx.strokeStyle = 'rgba(30,32,34,.55)'; cx.lineWidth = size * .004;
      cx.beginPath(); cx.arc(x, y, size * .028, 0, Math.PI * 2); cx.stroke();
      cx.fillStyle = 'rgba(30,32,34,.12)'; cx.fill();
      const gl = cx.createRadialGradient(x, y, 0, x, y, size * .02);
      gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(.3, col.base); gl.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = gl; cx.beginPath(); cx.arc(x, y, size * .02, 0, Math.PI * 2); cx.fill();
    }
    cx.restore();
    // Stickrahmen (Holz, zwei Ringe + Schraube)
    if (!ringCache || ringCache.width !== size) {
      ringCache = document.createElement('canvas'); ringCache.width = ringCache.height = size;
      const keep = cx; cx = ringCache.getContext('2d'); ring(c, R, size); cx = keep;
    }
    cx.drawImage(ringCache, 0, 0);
    onProgress && onProgress(n, S, cols[thread.reduce((a, t) => (t.at <= Math.max(0, n - 1) ? t.c : a), thread[0] ? thread[0].c : 0)], thread, data.pal);
  }

  function ring(c, R, size) {
    const w = size * .045;
    cx.save();
    cx.shadowColor = 'rgba(0,0,0,.55)'; cx.shadowBlur = size * .04; cx.shadowOffsetY = size * .012;
    const g = cx.createLinearGradient(0, c - R, 0, c + R);
    g.addColorStop(0, '#e9c79b'); g.addColorStop(.5, '#c89462'); g.addColorStop(1, '#9a6a3e');
    cx.strokeStyle = g; cx.lineWidth = w;
    cx.beginPath(); cx.arc(c, c, R + w / 2, 0, Math.PI * 2); cx.stroke();
    cx.restore();
    cx.strokeStyle = 'rgba(255,240,220,.35)'; cx.lineWidth = 1.5;
    cx.beginPath(); cx.arc(c, c, R + w * .82, Math.PI * 1.05, Math.PI * 1.7); cx.stroke();
    cx.strokeStyle = 'rgba(60,35,15,.45)'; cx.lineWidth = 1.5;
    cx.beginPath(); cx.arc(c, c, R + 1, 0, Math.PI * 2); cx.stroke();
    // Spannschraube oben
    const sx = c, sy = c - R - w;
    cx.fillStyle = '#8f949a'; cx.fillRect(sx - w * .55, sy - w * .9, w * 1.1, w * 1.1);
    cx.fillStyle = '#c9cdd1'; cx.fillRect(sx - w * .55, sy - w * .9, w * 1.1, w * .3);
    cx.fillStyle = '#5b5f63'; cx.beginPath(); cx.arc(sx, sy - w * 1.35, w * .5, 0, Math.PI * 2); cx.fill();
  }

  let raf = 0;
  return {
    ready,
    set(p) { target = Math.max(0, Math.min(1, p)); cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); },
    resize() { if (data) layout(); },
  };
}
