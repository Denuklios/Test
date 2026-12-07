// Teilt ein Bild in ~ziel Felder (z. B. 1.000×1.000 = 1 Mio.) und deckt sie in fester, zufälliger Reihenfolge auf.
// Gleicher seed = gleiche Reihenfolge, also nach jedem Neustart exakt derselbe Stand.
window.PixelReveal = {
  raster(ziel, aspect) {
    const cols = Math.max(1, Math.round(Math.sqrt(ziel * aspect)));
    const rows = Math.max(1, Math.round(ziel / cols));
    return { cols, rows };
  },
  create(img, ziel, seed) {
    const { cols, rows } = this.raster(ziel, img.naturalWidth / img.naturalHeight);
    const n = cols * rows;
    // Bild auf das Raster verkleinern: jedes Feld = Durchschnittsfarbe
    const src = document.createElement('canvas'); src.width = cols; src.height = rows;
    const sx = src.getContext('2d', { willReadFrequently: true });
    sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
    sx.drawImage(img, 0, 0, cols, rows);
    const farben = new Uint32Array(sx.getImageData(0, 0, cols, rows).data.buffer);
    // Reihenfolge (Fisher-Yates mit festem Startwert)
    let a = seed >>> 0;
    const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ordnung = new Uint32Array(n);
    for (let i = 0; i < n; i++) ordnung[i] = i;
    for (let i = n - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = ordnung[i]; ordnung[i] = ordnung[j]; ordnung[j] = t; }
    // Verdeckte Felder: dunkles Rauschen
    const canvas = document.createElement('canvas'); canvas.width = cols; canvas.height = rows;
    const cx = canvas.getContext('2d');
    const bild = cx.createImageData(cols, rows);
    const px = new Uint32Array(bild.data.buffer);
    const verdeckt = new Uint32Array(n);
    for (let i = 0; i < n; i++) { const g = 18 + ((rnd() * 22) | 0); verdeckt[i] = (255 << 24) | ((g + 10) << 16) | (g << 8) | (g + 4); }
    px.set(verdeckt);
    let gezeigt = 0;
    function zeige(anteil) {
      const soll = Math.max(0, Math.min(n, anteil >= 1 ? n : Math.floor(anteil * n)));
      if (soll === gezeigt) return;
      if (soll > gezeigt) for (let i = gezeigt; i < soll; i++) { const k = ordnung[i]; px[k] = farben[k] | 0xff000000; }
      else for (let i = soll; i < gezeigt; i++) { const k = ordnung[i]; px[k] = verdeckt[k]; }
      gezeigt = soll;
      cx.putImageData(bild, 0, 0);
    }
    zeige(0); cx.putImageData(bild, 0, 0);
    return { canvas, zeige, felder: n, cols, rows };
  },
};
