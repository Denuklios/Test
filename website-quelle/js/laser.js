// Lasern: ein Graustufenbild wird gerastert (Fehlerverteilung) und Zeile für Zeile ins Sperrholz gebrannt.
export function initLaser({ canvas, motifUrl, woodUrl, onProgress }) {
  const small = matchMedia('(max-width: 760px)').matches;
  const cx = canvas.getContext('2d');
  const work = document.createElement('canvas'), wx = work.getContext('2d');
  let dots = null, DW = 0, DH = 0, size = { w: 0, h: 0 }, cell = 2, ox = 0, oy = 0;
  let wood = null, rows = 0, done = 0, target = 0;

  const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const ready = Promise.all([load(motifUrl), load(woodUrl)]).then(([m, w]) => {
    wood = w;
    if (!m) return;
    DW = small ? 300 : 460; DH = Math.round(DW * m.height / m.width);
    const c = document.createElement('canvas'); c.width = DW; c.height = DH;
    const x = c.getContext('2d'); x.drawImage(m, 0, 0, DW, DH);
    const px = x.getImageData(0, 0, DW, DH).data;
    const g = new Float32Array(DW * DH);
    for (let i = 0; i < DW * DH; i++) g[i] = Math.pow(px[i * 4] / 255, 1.7);
    // Jarvis-Fehlerverteilung -> Punktmuster wie im LaserStudio „Foto (Raster)“
    dots = new Uint8Array(DW * DH);
    const K = [[1, 0, 7], [2, 0, 5], [-2, 1, 3], [-1, 1, 5], [0, 1, 7], [1, 1, 5], [2, 1, 3], [-2, 2, 1], [-1, 2, 3], [0, 2, 5], [1, 2, 3], [2, 2, 1]];
    for (let y = 0; y < DH; y++) for (let xx = 0; xx < DW; xx++) {
      const i = y * DW + xx, o = g[i], n = o < .5 ? 0 : 1, e = o - n;
      dots[i] = n ? 0 : 1;
      for (const [dx, dy, w8] of K) {
        const X = xx + dx, Y = y + dy;
        if (X >= 0 && X < DW && Y < DH) g[Y * DW + X] += e * w8 / 48;
      }
    }
    rows = DH;
    layout();
  });

  function layout() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    size = { w: Math.min(2400, Math.round(r.width * dpr) || 800), h: Math.min(1800, Math.round(r.height * dpr) || 600) };
    canvas.width = work.width = size.w; canvas.height = work.height = size.h;
    if (!dots) return;
    cell = Math.min(size.w * .84 / DW, size.h * .76 / DH);
    ox = (size.w - DW * cell) / 2; oy = (size.h - DH * cell) / 2;
    done = 0; wx.clearRect(0, 0, size.w, size.h);
    paint();
  }

  function burnRow(y, x0, x1) {
    wx.fillStyle = 'rgba(48,22,8,.88)';
    const d = cell * 1.05;
    for (let x = x0; x < x1; x++) if (dots[y * DW + x]) wx.fillRect(ox + x * cell, oy + y * cell, d, d);
  }

  let headX = 0, headY = 0, fumes = [];
  function paint() {
    if (!dots) return;
    const pos = target * rows;                    // Zeilen inkl. Bruchteil
    const full = Math.floor(pos);
    if (full < done) { wx.clearRect(0, 0, size.w, size.h); done = 0; }
    for (; done < full && done < rows; done++) burnRow(done, 0, DW);
    cx.clearRect(0, 0, size.w, size.h);
    // Sperrholzplatte
    const pw = DW * cell + 60, ph = DH * cell + 60;
    const px = (size.w - pw) / 2, py = (size.h - ph) / 2;
    cx.save();
    cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 40; cx.shadowOffsetY = 18;
    if (wood) { const sh = Math.min(wood.height, wood.width * ph / pw), sw = sh * pw / ph; cx.drawImage(wood, 0, 0, sw, sh, px, py, pw, ph); } else { cx.fillStyle = '#d8b88c'; cx.fillRect(px, py, pw, ph); }
    cx.restore();
    cx.drawImage(work, 0, 0);
    // laufende Zeile
    const y = Math.min(rows - 1, full), frac = pos - full;
    const dir = y % 2 ? -1 : 1;
    if (target > 0 && target < 1) {
      const xe = Math.round(frac * DW);
      cx.save(); cx.beginPath(); cx.rect(0, 0, size.w, size.h); cx.clip();
      const tmp = wx.fillStyle;
      cx.fillStyle = 'rgba(48,22,8,.88)';
      const a = dir > 0 ? 0 : DW - xe, b = dir > 0 ? xe : DW;
      for (let x = a; x < b; x++) if (dots[y * DW + x]) cx.fillRect(ox + x * cell, oy + y * cell, cell * 1.05, cell * 1.05);
      wx.fillStyle = tmp; cx.restore();
      headX = ox + (dir > 0 ? xe : DW - xe) * cell; headY = oy + (y + .5) * cell;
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
    onProgress && onProgress(target, Math.min(rows, Math.max(0, full + 1)), rows);
    if (fumes.length) { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
  }

  let raf = 0;
  return {
    ready,
    set(p) { target = Math.max(0, Math.min(1, p)); cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); },
    resize() { if (dots) layout(); },
  };
}
