// Lasern: ein Graustufenbild wird gerastert (Fehlerverteilung) und Zeile für Zeile ins Sperrholz gebrannt.
export function initLaser({ canvas, motifUrl, woodUrl, onProgress }) {
  const cx = canvas.getContext('2d');
  // fertige Gravur (volle Auflösung) und die Platte werden je Größe einmal berechnet
  const full = document.createElement('canvas'), fx = full.getContext('2d');
  const plate = document.createElement('canvas'), plx = plate.getContext('2d');
  let motif = null, wood = null, DW = 0, DH = 0, size = { w: 0, h: 0 }, ox = 0, oy = 0, scale = 1;
  let rows = 0, target = 0, shown = 0, px = 0, py = 0, pw = 0, ph = 0;

  const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const ready = Promise.all([load(motifUrl), load(woodUrl)]).then(([m, w]) => { motif = m; wood = w; if (m) layout(); });

  /** Foto → Jarvis-Raster in echter Laserauflösung (1 Brennpunkt je Gerätepixel, wie 254–318 dpi auf Holz) */
  function engrave() {
    const c = document.createElement('canvas'); c.width = DW; c.height = DH;
    const x = c.getContext('2d'); x.drawImage(motif, 0, 0, DW, DH);
    const px4 = x.getImageData(0, 0, DW, DH).data;
    const g = new Float32Array(DW * DH);
    // helle Flächen bleiben blankes Holz (keine verstreuten Einzelpunkte)
    for (let i = 0; i < DW * DH; i++) { const v = px4[i * 4] / 255; g[i] = v > .85 ? 1 : Math.pow(v / .85, 1.3); }
    const out = fx.createImageData(DW, DH), o = out.data;
    for (let y = 0; y < DH; y++) {
      const r0 = y * DW, r1 = r0 + DW, r2 = r1 + DW, last1 = y + 1 < DH, last2 = y + 2 < DH;
      for (let xx = 0; xx < DW; xx++) {
        const i = r0 + xx, v = g[i], on = v < .5, e = (v - (on ? 0 : 1)) / 48;
        if (on) { const k = i * 4, t = Math.random() * 18; o[k] = 54 + t; o[k + 1] = 27 + t * .5; o[k + 2] = 10; o[k + 3] = 228; }
        if (xx + 1 < DW) g[i + 1] += e * 7; if (xx + 2 < DW) g[i + 2] += e * 5;
        if (last1) { if (xx > 1) g[r1 + xx - 2] += e * 3; if (xx > 0) g[r1 + xx - 1] += e * 5; g[r1 + xx] += e * 7; if (xx + 1 < DW) g[r1 + xx + 1] += e * 5; if (xx + 2 < DW) g[r1 + xx + 2] += e * 3; }
        if (last2) { if (xx > 1) g[r2 + xx - 2] += e; if (xx > 0) g[r2 + xx - 1] += e * 3; g[r2 + xx] += e * 5; if (xx + 1 < DW) g[r2 + xx + 1] += e * 3; if (xx + 2 < DW) g[r2 + xx + 2] += e; }
      }
    }
    full.width = DW; full.height = DH;
    fx.putImageData(out, 0, 0);
  }

  function layout() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    size = { w: Math.min(2400, Math.round(r.width * dpr) || 800), h: Math.min(1800, Math.round(r.height * dpr) || 600) };
    canvas.width = size.w; canvas.height = size.h;
    if (!motif) return;
    const ar = motif.height / motif.width;
    const iw = Math.min(size.w * .86, (size.h * .84) / ar);
    // Gravur-Auflösung: 1 Punkt je Gerätepixel (höchstens 1500 Spalten, damit es schnell bleibt)
    DW = Math.max(200, Math.min(1500, Math.round(iw))); DH = Math.round(DW * ar);
    scale = iw / DW;
    const ew = DW * scale, eh = DH * scale;
    ox = (size.w - ew) / 2; oy = (size.h - eh) / 2;
    const m = Math.round(Math.min(ew, eh) * .06);
    pw = ew + m * 2; ph = eh + m * 2; px = ox - m; py = oy - m;
    rows = DH;
    engrave();
    // Platte mit Schatten zwischenspeichern
    plate.width = size.w; plate.height = size.h;
    plx.save(); plx.shadowColor = 'rgba(0,0,0,.6)'; plx.shadowBlur = 40; plx.shadowOffsetY = 18;
    if (wood) { const sh = Math.min(wood.height, wood.width * ph / pw), sw = sh * pw / ph; plx.drawImage(wood, 0, 0, sw, sh, px, py, pw, ph); } else { plx.fillStyle = '#d8b88c'; plx.fillRect(px, py, pw, ph); }
    plx.restore();
    // feine Brennkante: leicht abgedunkelte Holzfasern unter der Gravur
    plx.fillStyle = 'rgba(120,70,30,.06)'; plx.fillRect(ox, oy, ew, eh);
    paint();
  }

  // Zeilen y0..y1 (Gravur-Koordinaten) auf die Platte bringen
  function blit(y0, y1, x0 = 0, x1 = DW) {
    if (y1 <= y0 || x1 <= x0) return;
    cx.drawImage(full, x0, y0, x1 - x0, y1 - y0, ox + x0 * scale, oy + y0 * scale, (x1 - x0) * scale, (y1 - y0) * scale);
  }

  let headX = 0, headY = 0, fumes = [];
  function paint() {
    if (!motif || !DW) return;
    // weich nachziehen statt springen
    shown += (target - shown) * .22;
    if (Math.abs(target - shown) < .0008) shown = target;
    const pos = shown * rows;
    const done = Math.floor(pos);
    cx.clearRect(0, 0, size.w, size.h);
    cx.drawImage(plate, 0, 0);
    cx.save(); cx.globalCompositeOperation = 'multiply';
    blit(0, Math.min(rows, done));
    const y = Math.min(rows - 1, done), frac = pos - done;
    const dir = y % 2 ? -1 : 1;
    const xe = Math.round(frac * DW);
    if (shown > 0 && shown < 1) blit(y, y + 1, dir > 0 ? 0 : DW - xe, dir > 0 ? xe : DW);
    cx.restore();
    if (shown > 0 && shown < 1) {
      headX = ox + (dir > 0 ? xe : DW - xe) * scale; headY = oy + (y + .5) * scale;
      // Portal (Schiene) quer über die Platte
      cx.fillStyle = 'rgba(20,22,24,.78)'; cx.fillRect(px - 30, headY - 26, pw + 60, 16);
      cx.fillStyle = 'rgba(255,255,255,.08)'; cx.fillRect(px - 30, headY - 26, pw + 60, 2);
      // Kopf
      cx.fillStyle = '#1b1d20'; cx.fillRect(headX - 22, headY - 40, 44, 32);
      cx.fillStyle = '#ff6a1a'; cx.fillRect(headX - 22, headY - 12, 44, 3);
      // Glut + Strahl
      const gr = cx.createRadialGradient(headX, headY, 0, headX, headY, 46);
      gr.addColorStop(0, 'rgba(255,255,235,1)'); gr.addColorStop(.12, 'rgba(255,170,80,.9)'); gr.addColorStop(.5, 'rgba(255,90,20,.25)'); gr.addColorStop(1, 'rgba(255,60,0,0)');
      cx.globalCompositeOperation = 'lighter'; cx.fillStyle = gr;
      cx.beginPath(); cx.arc(headX, headY, 46, 0, Math.PI * 2); cx.fill();
      cx.globalCompositeOperation = 'source-over';
      if (Math.random() < .5) fumes.push({ x: headX, y: headY, r: 8, a: .25 });
    }
    // Rauch
    fumes = fumes.filter((f) => (f.a -= .012) > 0);
    for (const f of fumes) {
      f.y -= 2.2; f.x += (Math.random() - .5) * 3; f.r += 1.3;
      const g = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, `rgba(210,205,200,${f.a})`); g.addColorStop(1, 'rgba(210,205,200,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, Math.PI * 2); cx.fill();
    }
    onProgress && onProgress(shown, Math.min(rows, Math.max(0, done + 1)), rows);
    if (fumes.length || shown !== target) { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
  }

  let raf = 0;
  return {
    ready,
    set(p) { target = Math.max(0, Math.min(1, p)); cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); },
    resize() { if (motif) layout(); },
  };
}
