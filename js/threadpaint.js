/* Fadenmalerei: Foto -> viele kurze Laufstich-Striche in mehreren Farben, die der Richtung von Fell, Haaren und
   Kanten folgen (Richtungsfeld aus dem Strukturtensor des Bildes). Jede Garnfarbe ist eine Lage; dicht, wo die
   Farbe stark ist. Ergebnis: [{hex, stitches:[{x,y,j}]}] in mm, in Stickreihenfolge. */
(function (g) {
  const HW = (g.HW = g.HW || {});

  // Farben bestimmen (k-Means, deterministisch); fixed = feste erste Farbe (Stoff)
  function kmeans(px, k, fixed) {
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const C = fixed ? [fixed.slice()] : [px[0].slice()];
    while (C.length < k) {
      let best = px[0], bd = -1;
      for (const p of px) { let m = Infinity; for (const c of C) m = Math.min(m, d2(p, c)); if (m > bd) { bd = m; best = p; } }
      C.push(best.slice());
    }
    for (let it = 0; it < 14; it++) {
      const sum = C.map(() => [0, 0, 0, 0]);
      for (const p of px) { let bi = 0, bd = Infinity; C.forEach((c, i) => { const d = d2(p, c); if (d < bd) { bd = d; bi = i; } }); const s = sum[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
      sum.forEach((s, i) => { if ((!fixed || i > 0) && s[3]) C[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    }
    return C;
  }

  function blur(a, w, h, r) {
    if (r < 1) return a;
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let x = -r; x < w + r; x++) { if (x + r < w) { s += a[y * w + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[y * w + x - r - 1]; n--; } if (x >= 0 && x < w) t[y * w + x] = s / n; } }
    for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = -r; y < h + r; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } if (y >= 0 && y < h) o[y * w + x] = s / n; } }
    return o;
  }

  /**
   * img: ImageData, box {x,y,w,h} mm. o: colors (Anzahl Garne), fabric '#rrggbb', skipFabric, spacing (Strichabstand mm),
   * maxLen (längster Strich mm), len (Stichlänge mm), double (jeder Strich hin und zurück), angle (Grundrichtung °)
   */
  function paint(img, box, o = {}) {
    const W = img.width, H = img.height, D = img.data;
    const res = W / box.w; // Pixel je mm
    const rgb = (i) => [D[i * 4], D[i * 4 + 1], D[i * 4 + 2]];
    // Hintergrund entfernen: vom Bildrand aus zusammenhängende Fläche in Randfarbe (Flutfüllung) wird nicht gestickt
    const bg = new Uint8Array(W * H);
    if (o.removeBg !== false) {
      const border = [];
      for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x);
      for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1);
      const med = [0, 1, 2].map((c) => { const v = border.map((i) => D[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1]; });
      const tol = (o.bgTol ?? 12) ** 2 * 3;
      const near = (i) => D[i * 4 + 3] < 128 || (D[i * 4] - med[0]) ** 2 + (D[i * 4 + 1] - med[1]) ** 2 + (D[i * 4 + 2] - med[2]) ** 2 < tol;
      const stack = border.filter(near);
      stack.forEach((i) => (bg[i] = 1));
      while (stack.length) {
        const i = stack.pop(), x = i % W, y = (i / W) | 0;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !bg[j] && near(j)) { bg[j] = 1; stack.push(j); }
      }
    }
    const alpha = (i) => (bg[i] ? 0 : D[i * 4 + 3]);
    // Farben
    const px = [], st = Math.max(1, Math.floor(Math.sqrt((W * H) / 7000)));
    for (let y = 0; y < H; y += st) for (let x = 0; x < W; x += st) { const i = y * W + x; if (alpha(i) > 128) px.push(rgb(i)); }
    if (!px.length) return [];
    const fab = o.fabric ? [1, 3, 5].map((k) => parseInt(o.fabric.slice(k, k + 2), 16)) : null;
    const k = Math.max(2, Math.min(16, o.colors || 8));
    let C0 = kmeans(px, (o.distinct ? k * 2 : k) + (o.skipFabric && fab ? 1 : 0), o.skipFabric ? fab : null);
    if (o.distinct) {
      // erst doppelt so viele Farben suchen, dann die ähnlichsten zusammenlegen: Schattierungen verschmelzen,
      // kleine, aber deutlich andere Farben (Zunge, Augen, Nase) bleiben erhalten
      const dd = (a2, b2) => (a2[0] - b2[0]) ** 2 + (a2[1] - b2[1]) ** 2 + (a2[2] - b2[2]) ** 2;
      const n = C0.map(() => 0);
      for (const q of px) { let bi = 0, bd = Infinity; C0.forEach((c, i) => { const d = dd(q, c); if (d < bd) { bd = d; bi = i; } }); n[bi]++; }
      let cl = C0.map((c, i) => ({ c, n: n[i], fixed: o.skipFabric && fab && i === 0 })).filter((q) => q.n > 0 || q.fixed);
      const want = k + (o.skipFabric && fab ? 1 : 0);
      while (cl.length > want) {
        let bi = -1, bj = -1, bd = Infinity;
        for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) {
          if (cl[i].fixed && cl[j].fixed) continue;
          const d = dd(cl[i].c, cl[j].c); if (d < bd) { bd = d; bi = i; bj = j; }
        }
        const A2 = cl[bi], B2 = cl[bj], t = A2.n + B2.n || 1;
        const c = A2.fixed ? A2.c : B2.fixed ? B2.c : A2.c.map((v, z) => (v * A2.n + B2.c[z] * B2.n) / t);
        cl.splice(bj, 1); cl[bi] = { c, n: t, fixed: A2.fixed || B2.fixed };
      }
      cl.sort((p2, q2) => (q2.fixed ? 1 : 0) - (p2.fixed ? 1 : 0));
      C0 = cl.map((q) => q.c);
    }
    // fast gleiche Farben zusammenlegen (mehr Garnfarben gewählt als im Bild vorhanden)
    const C = [];
    for (const c of C0) if (!C.some((d) => (d[0] - c[0]) ** 2 + (d[1] - c[1]) ** 2 + (d[2] - c[2]) ** 2 < 300)) C.push(c);
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    let minD = Infinity;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) minD = Math.min(minD, d2(C[i], C[j]));
    const sig = Math.max(300, minD / 2.5);
    // Anteil je Farbe und Pixel (weiche Zuordnung)
    const share = C.map(() => new Float32Array(W * H));
    const lum = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) {
      if (alpha(i) < 128) continue;
      const q = rgb(i);
      lum[i] = 0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2];
      let tot = 0; const w = C.map((c) => { const v = Math.exp(-d2(q, c) / sig); tot += v; return v; });
      for (let c = 0; c < C.length; c++) share[c][i] = w[c] / tot;
    }
    // Eindeutige Zuordnung je Bildpunkt (Anteile leicht geglättet, damit keine Krümel entstehen)
    const rb = Math.max(1, Math.round(res * (o.merge || 1.2)));
    const shareB = share.map((sh) => blur(sh, W, H, rb));
    const label = new Int16Array(W * H).fill(-1);
    for (let i = 0; i < W * H; i++) { if (alpha(i) < 128) continue; let bi = 0, bv = -1; for (let c = 0; c < C.length; c++) if (shareB[c][i] > bv) { bv = shareB[c][i]; bi = c; } label[i] = bi; }
    // Mehrheitsfilter: jeder Punkt bekommt die häufigste Farbe seiner Umgebung (ca. 0,6 mm) – entfernt graue Säume
    // und Krümel, die sonst als eigene Garnfarbe um das Motiv laufen würden
    {
      const rr = Math.max(1, Math.round(res * (o.flatten ?? 0.9)));
      for (let pass = 0; pass < 2; pass++) {
        const nl = label.slice();
        const cnt = new Int32Array(C.length);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = y * W + x; if (label[i] < 0) continue;
          cnt.fill(0);
          for (let yy = Math.max(0, y - rr); yy <= Math.min(H - 1, y + rr); yy += 1) for (let xx = Math.max(0, x - rr); xx <= Math.min(W - 1, x + rr); xx += 1) { const l = label[yy * W + xx]; if (l >= 0) cnt[l]++; }
          let bi = label[i]; for (let c = 0; c < C.length; c++) if (cnt[c] > cnt[bi]) bi = c;
          nl[i] = bi;
        }
        label.set(nl);
      }
    }
    // Abstand zum Hintergrund (Pixel): Detail-Linien nur im Inneren, nicht als Kontur um das Motiv
    const fg = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) fg[i] = label[i] >= 0 ? 1 : 0;
    // Richtungsfeld: Strukturtensor (Gradienten geglättet), Striche laufen quer zum Gradienten (entlang Kanten/Fell)
    const gx = new Float32Array(W * H), gy = new Float32Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      gx[i] = lum[i + 1 - W] + 2 * lum[i + 1] + lum[i + 1 + W] - lum[i - 1 - W] - 2 * lum[i - 1] - lum[i - 1 + W];
      gy[i] = lum[i + W - 1] + 2 * lum[i + W] + lum[i + W + 1] - lum[i - W - 1] - 2 * lum[i - W] - lum[i - W + 1];
    }
    const r = Math.max(1, Math.round(res * (o.flow || 2.5)));
    const Jxx = blur(gx.map((v, i) => v * v), W, H, r), Jyy = blur(gy.map((v) => v * v), W, H, r), Jxy = blur(gx.map((v, i) => v * gy[i]), W, H, r);
    const base = ((o.angle || 45) * Math.PI) / 180;
    const dirAt = (x, y) => {
      const u = Math.max(0, Math.min(W - 1, Math.round(x))), v = Math.max(0, Math.min(H - 1, Math.round(y)));
      const i = v * W + u;
      const a = Jxx[i], b = Jxy[i], c = Jyy[i];
      const coh = Math.hypot(a - c, 2 * b) / (a + c + 1e-6);
      if (a + c < 50 || coh < 0.08) return base; // flache Stellen: Grundrichtung
      return 0.5 * Math.atan2(2 * b, a - c) + Math.PI / 2;
    };
    const sp = Math.max(0.2, o.spacing || 0.35), maxLen = Math.max(2, o.maxLen || 8), len = Math.max(0.8, o.len || 2.5);
    // Reihenfolge der Lagen: ähnlich wie der Stoff zuerst, kontrastreich zuletzt (Lichter/Schatten liegen oben)
    const ref = fab || [255, 255, 255];
    const order = C.map((c, i) => i).filter((i) => !(o.skipFabric && fab && i === 0)).sort((a, b) => d2(C[a], ref) - d2(C[b], ref));
    // Grundfarbe (größter Bereich) zuerst, darüber die anderen
    { const area = C.map(() => 0); for (let i = 0; i < W * H; i++) if (label[i] >= 0) area[label[i]]++; const big = order.slice().sort((a, b) => area[b] - area[a])[0]; order.splice(order.indexOf(big), 1); order.unshift(big); }
    const toMM = (p) => ({ x: box.x + p.x / res, y: box.y + p.y / res });
    const layers = [];
    let seed = 987654321;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (const ci of order) {
      // Stärke der Farbe: im eigenen Bereich 1, daneben weich nach Anteil (Übergänge laufen ineinander)
      const SB = shareB[ci], soft = o.blend ?? 1.4;
      const sAt = (x, y) => { const u = Math.round(x), v = Math.round(y); if (u < 0 || v < 0 || u >= W || v >= H) return 0; const i = v * W + u; return label[i] === ci ? 1 : label[i] < 0 ? 0 : Math.min(0.9, SB[i] * soft); };
      const inCore = (x, y) => { const u = Math.round(x), v = Math.round(y); return u >= 0 && v >= 0 && u < W && v < H && label[v * W + u] === ci; };
      // Belegung (Abstand der Reihen)
      const dsep = sp * res, cell = Math.max(1, dsep), GW = Math.ceil(W / cell) + 1;
      const occ = new Map();
      const key = (x, y) => Math.floor(y / cell) * GW + Math.floor(x / cell);
      const free = (x, y, rad) => {
        const cx = Math.floor(x / cell), cy = Math.floor(y / cell), n = Math.ceil(rad / cell);
        for (let yy = cy - n; yy <= cy + n; yy++) for (let xx = cx - n; xx <= cx + n; xx++) {
          const l = occ.get(yy * GW + xx); if (!l) continue;
          for (const p of l) if ((p.x - x) ** 2 + (p.y - y) ** 2 < rad * rad) return false;
        }
        return true;
      };
      const mark = (p) => { const kk = key(p.x, p.y); if (!occ.has(kk)) occ.set(kk, []); occ.get(kk).push(p); };
      const sepAt = (x, y) => dsep / Math.max(0.4, sAt(x, y));
      const step = res * 0.35;
      // Stromlinie in beide Richtungen, solange die Farbe trägt und Abstand zu vorhandenen Reihen bleibt
      const trace = (x0, y0) => {
        const pts = [{ x: x0, y: y0 }];
        for (const sgn of [1, -1]) {
          let x = x0, y = y0, prev = null, L = 0, over = null; const line = [];
          while (L < (maxLen * res) / 2) {
            const a = dirAt(x, y); let dx = Math.cos(a), dy = Math.sin(a);
            if (prev) { if (dx * prev.x + dy * prev.y < 0) { dx = -dx; dy = -dy; } } else { dx *= sgn; dy *= sgn; }
            const nx = x + dx * step, ny = y + dy * step;
            if (!free(nx, ny, sepAt(nx, ny) * 0.55)) break;
            if (sAt(nx, ny) < 0.35) {
              // Flammenkante: ein Stück weiter in die Nachbarfläche (nicht in den Hintergrund)
              const u = Math.round(nx), v = Math.round(ny);
              if (u < 0 || v < 0 || u >= W || v >= H) break;
              const intoBg = label[v * W + u] < 0;
              if (intoBg && !o.featherBg) break;
              // Fellspitzen: unterschiedlich lange Zacken (viele kurze, einige lange)
              if (over === null) over = rnd() ** (o.featherBg ? 0.7 : 1) * (intoBg ? o.featherBg : (o.feather ?? 1.4)) * res;
              if (over <= 0) break;
              over -= step;
            }
            x = nx; y = ny; prev = { x: dx, y: dy }; L += step; line.push({ x, y });
          }
          if (sgn === 1) pts.push(...line); else pts.unshift(...line.reverse());
        }
        return pts;
      };
      // Startpunkte zuerst neben fertigen Reihen (gleichmäßige Abstände), sonst Raster über die Fläche
      const strokes = [];
      const queue = [];
      const gs = Math.max(1, dsep * 1.5);
      for (let y = gs / 2; y < H; y += gs) for (let x = gs / 2; x < W; x += gs) if (sAt(x, y) >= 0.5) queue.push({ x, y });
      const take = (pts) => {
        let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        if (L < res * 1.2) return false;
        pts.forEach(mark);
        strokes.push(pts);
        return true;
      };
      const seedNear = [];
      while (queue.length || seedNear.length) {
        const s0 = seedNear.length ? seedNear.pop() : queue.shift();
        if (sAt(s0.x, s0.y) < 0.5 || !free(s0.x, s0.y, sepAt(s0.x, s0.y))) continue;
        const pts = trace(s0.x, s0.y);
        if (!take(pts)) continue;
        // neue Startpunkte im Reihenabstand links und rechts der fertigen Reihe
        for (let i = 0; i < pts.length; i += 3) {
          const a = dirAt(pts[i].x, pts[i].y), nx = -Math.sin(a), ny = Math.cos(a), d = sepAt(pts[i].x, pts[i].y) * 1.05;
          seedNear.push({ x: pts[i].x + nx * d, y: pts[i].y + ny * d }, { x: pts[i].x - nx * d, y: pts[i].y - ny * d });
        }
      }
      if (!strokes.length) continue;
      // Wege innerhalb der Farbfläche (grobes Raster, Breitensuche) – statt Sprung und Schnitt
      const gc = Math.max(1, Math.round(res * 0.5)), CW = Math.ceil(W / gc), CH = Math.ceil(H / gc);
      const cellOk = new Uint8Array(CW * CH);
      // Grundfarbe (erste Lage): Wege durch das ganze Motiv erlaubt (die anderen Farben liegen später darüber);
      // spätere Farben laufen durch ihre eigene Fläche und durch Flächen, die danach noch überstickt werden
      const firstLayer = ci === order[0];
      const later = new Set(order.slice(order.indexOf(ci)));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = label[y * W + x]; if (firstLayer ? l >= 0 : later.has(l)) cellOk[Math.floor(y / gc) * CW + Math.floor(x / gc)] = 1; }
      const pathIn = (a, b) => {
        const ca = Math.floor(a.y / gc) * CW + Math.floor(a.x / gc), cb = Math.floor(b.y / gc) * CW + Math.floor(b.x / gc);
        if (!cellOk[ca] || !cellOk[cb]) return null;
        const prev = new Int32Array(CW * CH).fill(-1); prev[ca] = ca;
        const q = [ca]; let h = 0;
        while (h < q.length) {
          const c = q[h++]; if (c === cb) break;
          const cx = c % CW, cy = (c / CW) | 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
            const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) continue;
            const n = ny * CW + nx; if (!cellOk[n] || prev[n] >= 0) continue; prev[n] = c; q.push(n);
          }
          if (q.length > 250000) return null;
        }
        if (prev[cb] < 0) return null;
        const pts = []; for (let c = cb; c !== ca; c = prev[c]) pts.push({ x: (c % CW + 0.5) * gc, y: (((c / CW) | 0) + 0.5) * gc });
        return pts.reverse();
      };
      // Reihenfolge: immer die nächstgelegene Reihe (Anfang oder Ende), dadurch liegen Reihen nebeneinander
      const out = [];
      let rowNo = 0;
      const used = new Array(strokes.length).fill(false);
      let cur = strokes[0][0];
      const near = (pts) => pts.map(toMM);
      for (let left = strokes.length; left; left--) {
        let bi = -1, bd = Infinity, rev = false;
        for (let i = 0; i < strokes.length; i++) {
          if (used[i]) continue;
          const s2 = strokes[i], a = s2[0], b = s2[s2.length - 1];
          const da = (a.x - cur.x) ** 2 + (a.y - cur.y) ** 2, db = (b.x - cur.x) ** 2 + (b.y - cur.y) ** 2;
          if (da < bd) { bd = da; bi = i; rev = false; }
          if (db < bd) { bd = db; bi = i; rev = true; }
        }
        used[bi] = true;
        let s2 = strokes[bi]; if (rev) s2 = s2.slice().reverse();
        // ausgefranste Enden: Anfang/Ende zufällig etwas kürzen (Fellspitzen)
        const cut = (n) => Math.min(n, Math.floor(rnd() * Math.min(4, s2.length / 4)));
        s2 = s2.slice(cut(s2.length), s2.length - cut(s2.length));
        if (s2.length < 2) continue;
        const gap = Math.sqrt(bd) / res;
        if (out.length) {
          if (gap <= 1.6) out.push({ ...toMM(s2[0]), j: 0 });
          else {
            const pth = pathIn(cur, s2[0]);
            if (pth && pth.length * gc / res < gap * 4 + 25) { // Weg durch die eigene Farbfläche (wird von späteren Reihen bedeckt)
              let acc = 0; let last = cur;
              for (const q of pth) { acc += Math.hypot(q.x - last.x, q.y - last.y); last = q; if (acc / res >= 2.5) { out.push({ ...toMM(q), j: 0, tv: 1 }); acc = 0; } }
              out.push({ ...toMM(s2[0]), j: 0 });
            } else out.push({ ...toMM(s2[0]), j: 1 });
          }
        } else out.push({ ...toMM(s2[0]), j: 0 });
        // Stiche entlang der Reihe, Länge leicht schwankend
        rowNo++;
        const phase = ((rowNo * 2) % 5) / 5; // Versatz wie bei Tatami: 0, 0.4, 0.8, 0.2, 0.6 …
        let acc = 0, want = len * (0.25 + phase * 0.75);
        for (let i = 1; i < s2.length; i++) {
          acc += Math.hypot(s2[i].x - s2[i - 1].x, s2[i].y - s2[i - 1].y) / res;
          if (acc >= want || i === s2.length - 1) { out.push({ ...toMM(s2[i]), j: 0 }); acc = 0; want = len * (0.92 + 0.16 * rnd()); }
        }
        if (o.double) for (let i = s2.length - 2; i >= 0; i -= Math.max(1, Math.round((len * res) / step / 1.5))) out.push({ ...toMM(s2[i]), j: 0 });
        cur = o.double ? s2[0] : s2[s2.length - 1];
      }
      void near;
      if (out.length < (o.minStitches ?? 25)) continue; // Farben mit kaum Stichen lohnen keinen Garnwechsel
      layers.push({ hex: '#' + C[ci].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), stitches: out });
    }
    if (o.details !== false) {
      // Feine Linien: Helligkeit minus geglättete Helligkeit (Differenz zweier Weichzeichner)
      const lb = blur(lum, W, H, Math.max(1, Math.round(res * 0.8)));
      const ls = blur(lum, W, H, Math.max(1, Math.round(res * 0.15)));
      const thr = o.detailThr ?? 22;
      // nur Punkte mit mindestens ca. 1 mm Abstand zum Hintergrund
      const inner = new Uint8Array(W * H); { const rr = Math.max(1, Math.round(res * 1)); const fb = blur(Float32Array.from(fg), W, H, rr); for (let i = 0; i < W * H; i++) inner[i] = fb[i] > 0.97 ? 1 : 0; }
      const darkest = C.map((c, i) => i).filter((i) => !(o.skipFabric && fab && i === 0)).sort((a, b) => (C[a][0] + C[a][1] + C[a][2]) - (C[b][0] + C[b][1] + C[b][2]));
      for (const kind of o.detailKinds || ['dark', 'light']) {
        const ci = kind === 'dark' ? darkest[0] : darkest[darkest.length - 1];
        if (ci === undefined) continue;
        const want = (i) => alpha(i) >= 128 && inner[i] && (kind === 'dark' ? lb[i] - ls[i] > thr : ls[i] - lb[i] > thr * 1.6);
        // nur sinnvoll, wenn die Linie sich vom Stoff abhebt
        if (fab && d2(C[ci], fab) < 2500) continue;
        const occ = new Uint8Array(W * H);
        const strokes = [];
        const step = res * 0.3;
        for (let y = 2; y < H - 2; y += 2) for (let x = 2; x < W - 2; x += 2) {
          const i0 = y * W + x;
          if (!want(i0) || occ[i0]) continue;
          const pts = [{ x, y }];
          for (const sgn of [1, -1]) {
            let cx = x, cy = y, prev = null, L = 0; const line = [];
            while (L < res * (o.detailMax || 12)) {
              const a = dirAt(cx, cy); let dx = Math.cos(a), dy = Math.sin(a);
              if (prev) { if (dx * prev.x + dy * prev.y < 0) { dx = -dx; dy = -dy; } } else { dx *= sgn; dy *= sgn; }
              const nx = cx + dx * step, ny = cy + dy * step, u = Math.round(nx), v = Math.round(ny);
              if (u < 1 || v < 1 || u >= W - 1 || v >= H - 1) break;
              const ii = v * W + u;
              if (!want(ii) || occ[ii]) break;
              cx = nx; cy = ny; prev = { x: dx, y: dy }; L += step; line.push({ x: cx, y: cy });
            }
            if (sgn === 1) pts.push(...line); else pts.unshift(...line.reverse());
          }
          // Umgebung als belegt markieren (Linienabstand ca. 0,6 mm)
          const rr = Math.max(1, Math.round(res * 0.3));
          for (const p2 of pts) for (let yy = -rr; yy <= rr; yy++) for (let xx = -rr; xx <= rr; xx++) { const u = Math.round(p2.x) + xx, v = Math.round(p2.y) + yy; if (u >= 0 && v >= 0 && u < W && v < H) occ[v * W + u] = 1; }
          let L = 0; for (let k2 = 1; k2 < pts.length; k2++) L += Math.hypot(pts[k2].x - pts[k2 - 1].x, pts[k2].y - pts[k2 - 1].y);
          if (L >= res * 1.5) strokes.push(pts.map(toMM));
        }
        if (!strokes.length) continue;
        const out = [];
        const used = new Array(strokes.length).fill(false);
        let cur = strokes[0][0];
        for (let left = strokes.length; left; left--) {
          let bi = -1, bd = Infinity, rev = false;
          strokes.forEach((s2, i) => { if (used[i]) return; const a = s2[0], b = s2[s2.length - 1]; const da = (a.x - cur.x) ** 2 + (a.y - cur.y) ** 2, db = (b.x - cur.x) ** 2 + (b.y - cur.y) ** 2; if (da < bd) { bd = da; bi = i; rev = false; } if (db < bd) { bd = db; bi = i; rev = true; } });
          used[bi] = true;
          let s2 = strokes[bi]; if (rev) s2 = s2.slice().reverse();
          const far = Math.sqrt(bd) > 2;
          // feine Linie: einfacher Laufstich mit kurzen Stichen (ca. 1,5 mm)
          let acc = 0;
          s2.forEach((p2, i) => { if (i === 0) { out.push({ x: p2.x, y: p2.y, j: out.length && far ? 1 : 0 }); return; } acc += Math.hypot(p2.x - s2[i - 1].x, p2.y - s2[i - 1].y); if (acc >= 1.5 || i === s2.length - 1) { out.push({ x: p2.x, y: p2.y, j: 0 }); acc = 0; } });
          cur = out[out.length - 1];
        }
        if (out.length >= 20) layers.push({ hex: '#' + C[ci].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), stitches: out, detail: kind });
      }
    }
    return layers;
  }

  /**
   * Skizzenstich: Bild als Bleistiftzeichnung mit 1–2 Garnen. Helligkeit wird zu Tonstufen; jede Stufe ist eine
   * Schraffur aus Laufstich-Linien in eigenem Winkel, dunkle Stellen bekommen mehr gekreuzte Lagen. Konturen als lockere
   * Doppellinie obendrauf. o: colors (1|2), spacing (Linienabstand mm), len (Stichlänge mm), levels, angle, details, removeBg, fabric
   */
  function sketch(img, box, o = {}) {
    const W = img.width, H = img.height, D = img.data, res = W / box.w;
    // Hintergrund (wie paint): vom Rand aus zusammenhängende Randfarbe
    const bg = new Uint8Array(W * H);
    const border = [];
    for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1);
    const med = [0, 1, 2].map((c) => { const v = border.map((i) => D[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1]; });
    if (o.removeBg !== false) {
      const tol = (o.bgTol ?? 14) ** 2 * 3;
      const near = (i) => D[i * 4 + 3] < 128 || (D[i * 4] - med[0]) ** 2 + (D[i * 4 + 1] - med[1]) ** 2 + (D[i * 4 + 2] - med[2]) ** 2 < tol;
      const stack = border.filter(near); stack.forEach((i) => (bg[i] = 1));
      while (stack.length) {
        const i = stack.pop(), x = i % W, y = (i / W) | 0;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !bg[j] && near(j)) { bg[j] = 1; stack.push(j); }
      }
    }
    const fg = new Uint8Array(W * H), lum = new Float32Array(W * H);
    let dk = [0, 0, 0, 0];
    const lumAll = [];
    for (let i = 0; i < W * H; i++) {
      lum[i] = 0.299 * D[i * 4] + 0.587 * D[i * 4 + 1] + 0.114 * D[i * 4 + 2];
      if (!bg[i] && D[i * 4 + 3] >= 128) { fg[i] = 1; lumAll.push(lum[i]); }
    }
    if (lumAll.length < 50) return [];
    lumAll.sort((a, b) => a - b);
    const lo = lumAll[Math.floor(lumAll.length * 0.03)], hi = Math.max(lo + 30, 0.299 * med[0] + 0.587 * med[1] + 0.114 * med[2]);
    for (let i = 0; i < W * H; i++) if (fg[i] && lum[i] <= lo + 8) { dk[0] += D[i * 4]; dk[1] += D[i * 4 + 1]; dk[2] += D[i * 4 + 2]; dk[3]++; }
    const darkC = dk[3] ? [dk[0] / dk[3], dk[1] / dk[3], dk[2] / dk[3]] : [40, 40, 40];
    // Dunkelheit 0..1, geglättet (Schraffur folgt Flächen, nicht einzelnen Pixeln)
    const dark0 = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) dark0[i] = fg[i] ? Math.max(0, Math.min(1, (hi - lum[i]) / (hi - lo))) ** (o.gamma || 0.85) : 0;
    const dark = blur(dark0, W, H, Math.max(1, Math.round(res * 0.5)));
    const N = Math.max(2, Math.min(6, o.levels || 4));
    const sp = Math.max(0.4, o.spacing || 1), len = Math.max(1, o.len || 2), a0 = ((o.angle ?? 40) * Math.PI) / 180;
    const angs = [0, 1.25, 0.6, 1.9, 0.3, 2.3];
    let seed = 13579;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const toMM = (p) => ({ x: box.x + p.x / res, y: box.y + p.y / res });
    const at = (m, x, y) => { const u = Math.round(x), v = Math.round(y); return u >= 0 && v >= 0 && u < W && v < H ? m(v * W + u) : false; };
    // Weg innerhalb einer Maske (grobes Raster, Breitensuche) – statt Sprung
    const pathIn = (ok, a, b) => {
      const gc = Math.max(1, Math.round(res * 0.5)), CW = Math.ceil(W / gc), CH = Math.ceil(H / gc);
      const ca = Math.floor(a.y / gc) * CW + Math.floor(a.x / gc), cb = Math.floor(b.y / gc) * CW + Math.floor(b.x / gc);
      const cOk = (c) => ok(Math.min(H - 1, ((c / CW) | 0) * gc + (gc >> 1)) * W + Math.min(W - 1, (c % CW) * gc + (gc >> 1)));
      if (!cOk(ca) || !cOk(cb)) return null;
      const prev = new Map([[ca, ca]]); const q = [ca]; let h = 0;
      while (h < q.length && !prev.has(cb)) {
        const c = q[h++], cx = c % CW, cy = (c / CW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) continue;
          const n = ny * CW + nx; if (prev.has(n) || !cOk(n)) continue; prev.set(n, c); q.push(n);
        }
        if (q.length > 60000) return null;
      }
      if (!prev.has(cb)) return null;
      const pts = []; for (let c = cb; c !== ca; c = prev.get(c)) pts.push({ x: (c % CW + 0.5) * gc, y: (((c / CW) | 0) + 0.5) * gc });
      return pts.reverse();
    };
    // Striche (Pixel-Punktlisten) der Reihe nach verbinden und in Laufstiche zerlegen
    const stitchStrokes = (strokes, ok, out, sl, wob) => {
      const used = new Array(strokes.length).fill(false);
      let cur = out.length ? { x: (out[out.length - 1].x - box.x) * res, y: (out[out.length - 1].y - box.y) * res } : strokes[0][0];
      for (let left = strokes.length; left; left--) {
        let bi = -1, bd = Infinity, rev = false;
        for (let i = 0; i < strokes.length; i++) {
          if (used[i]) continue;
          const s = strokes[i], a = s[0], b = s[s.length - 1];
          const da = (a.x - cur.x) ** 2 + (a.y - cur.y) ** 2, db = (b.x - cur.x) ** 2 + (b.y - cur.y) ** 2;
          if (da < bd) { bd = da; bi = i; rev = false; }
          if (db < bd) { bd = db; bi = i; rev = true; }
        }
        used[bi] = true;
        const s = rev ? strokes[bi].slice().reverse() : strokes[bi];
        const gap = Math.sqrt(bd) / res;
        if (!out.length) out.push({ ...toMM(s[0]), j: 0 });
        else if (gap <= 1.8) out.push({ ...toMM(s[0]), j: 0 });
        else {
          const pth = gap < 40 ? pathIn(ok, cur, s[0]) : null;
          if (pth && pth.length * 0.5 < gap * 3 + 12) {
            let acc = 0, last = cur;
            for (const q of pth) { acc += Math.hypot(q.x - last.x, q.y - last.y); last = q; if (acc / res >= 2.5) { out.push({ ...toMM(q), j: 0, tv: 1 }); acc = 0; } }
            out.push({ ...toMM(s[0]), j: 0 });
          } else out.push({ ...toMM(s[0]), j: 1 });
        }
        let acc = 0, want = sl * (0.3 + 0.7 * rnd());
        for (let i = 1; i < s.length; i++) {
          acc += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y) / res;
          if (acc >= want || i === s.length - 1) {
            const p = toMM(s[i]);
            out.push({ x: p.x + (rnd() - 0.5) * wob, y: p.y + (rnd() - 0.5) * wob, j: 0 }); acc = 0; want = sl * (0.85 + 0.3 * rnd());
          }
        }
        cur = s[s.length - 1];
      }
    };
    // Richtungsfeld (Strukturtensor): Striche laufen entlang von Formen und Kanten statt als gerades Gitter
    const fL = blur(lum.map((v, i) => (fg[i] ? v : hi)), W, H, Math.max(1, Math.round(res * 0.6)));
    const fgx = new Float32Array(W * H), fgy = new Float32Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; fgx[i] = fL[i + 1] - fL[i - 1]; fgy[i] = fL[i + W] - fL[i - W]; }
    const fr = Math.max(1, Math.round(res * 3));
    const FJxx = blur(fgx.map((v) => v * v), W, H, fr), FJyy = blur(fgy.map((v) => v * v), W, H, fr), FJxy = blur(fgx.map((v, i) => v * fgy[i]), W, H, fr);
    const ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3];
    const flowAt = (x, y, off) => {
      const i = Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)));
      const a = FJxx[i], b = FJxy[i], c = FJyy[i], coh = Math.hypot(a - c, 2 * b) / (a + c + 1e-6);
      // sanft schwankende Grundrichtung (wie von Hand geführt), an deutlichen Formen deren Verlauf
      const mx = x / res, my = y / res;
      const wob = 0.45 * Math.sin(mx / 7 + ph[0]) * Math.cos(my / 9 + ph[1]) + 0.25 * Math.sin((mx + my) / 4 + ph[2]);
      const base = a + c > 4 && coh > 0.15 ? 0.5 * Math.atan2(2 * b, a - c) + Math.PI / 2 : a0;
      return base + off + wob;
    };
    // Striche je Tonstufe: gebogene, unterschiedlich lange Linien im Richtungsfeld, gleichmäßiger Abstand, ausgefranste Enden
    const hatch = (k, okIn, aIn, spIn) => {
      const t = (k + 0.9) / (N + 0.9);
      const ok = okIn || ((i) => fg[i] && dark[i] > t);
      const off = aIn ?? angs[k % angs.length];
      const spk = (spIn || sp * (1 - 0.12 * (k / N))) * res, step = res * 0.3, strokes = [];
      const cell = Math.max(1, spk), GW = Math.ceil(W / cell) + 1, occ = new Map();
      const free = (x, y, rad) => {
        const cx = Math.floor(x / cell), cy = Math.floor(y / cell), n = Math.ceil(rad / cell);
        for (let yy = cy - n; yy <= cy + n; yy++) for (let xx = cx - n; xx <= cx + n; xx++) { const l = occ.get(yy * GW + xx); if (l) for (const p of l) if ((p.x - x) ** 2 + (p.y - y) ** 2 < rad * rad) return false; }
        return true;
      };
      const mark = (p) => { const kk = Math.floor(p.y / cell) * GW + Math.floor(p.x / cell); if (!occ.has(kk)) occ.set(kk, []); occ.get(kk).push(p); };
      const seeds = [];
      for (let y = spk / 2; y < H; y += spk) for (let x = spk / 2; x < W; x += spk) if (at(ok, x, y)) seeds.push({ x: x + (rnd() - 0.5) * spk, y: y + (rnd() - 0.5) * spk });
      for (let i = seeds.length - 1; i > 0; i--) { const j2 = Math.floor(rnd() * (i + 1)); [seeds[i], seeds[j2]] = [seeds[j2], seeds[i]]; }
      for (const s0 of seeds) {
        if (!at(ok, s0.x, s0.y) || !free(s0.x, s0.y, spk * 0.75)) continue;
        const maxL = res * (o.strokeLen || 6) * (0.5 + rnd());
        const pts = [s0];
        for (const sgn of [1, -1]) {
          let x = s0.x, y = s0.y, prev = null, L = 0; const line = [];
          while (L < maxL / 2) {
            const a = flowAt(x, y, off); let dx = Math.cos(a), dy = Math.sin(a);
            if (prev) { if (dx * prev.x + dy * prev.y < 0) { dx = -dx; dy = -dy; } } else { dx *= sgn; dy *= sgn; }
            const nx = x + dx * step, ny = y + dy * step;
            if (!at(ok, nx, ny) || !free(nx, ny, spk * 0.6)) break;
            x = nx; y = ny; prev = { x: dx, y: dy }; L += step; line.push({ x, y });
          }
          if (sgn === 1) pts.push(...line); else pts.unshift(...line.reverse());
        }
        if (pts.length * 0.3 < 1.2) continue;
        pts.forEach(mark);
        strokes.push(pts);
      }
      return { strokes, ok };
    };
    const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
    // farbig: Hauptfarben des Bildes, jede Farbe schraffiert in eigenem Winkel; wo sie stark ist, zweite gekreuzte Lage
    if ((o.colors || 2) > 2) {
      const px = [], stp = Math.max(1, Math.floor(Math.sqrt((W * H) / 7000)));
      for (let y = 0; y < H; y += stp) for (let x = 0; x < W; x += stp) { const i = y * W + x; if (fg[i]) px.push([D[i * 4], D[i * 4 + 1], D[i * 4 + 2]]); }
      const fabC = o.fabric ? [1, 3, 5].map((k) => parseInt(o.fabric.slice(k, k + 2), 16)) : [255, 255, 255];
      const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
      const C = kmeans(px, Math.min(16, o.colors) + 1, fabC).slice(1).filter((c) => d2(c, fabC) > 900);
      let minD = Infinity; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) minD = Math.min(minD, d2(C[i], C[j]));
      const sig = Math.max(300, minD / 2.5), all = [fabC, ...C];
      const share = C.map(() => new Float32Array(W * H));
      for (let i = 0; i < W * H; i++) {
        if (!fg[i]) continue;
        const q = [D[i * 4], D[i * 4 + 1], D[i * 4 + 2]];
        let tot = 0; const w = all.map((c) => { const v = Math.exp(-d2(q, c) / sig); tot += v; return v; });
        for (let c = 0; c < C.length; c++) share[c][i] = w[c + 1] / tot;
      }
      const lumC = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
      const order = C.map((c, i) => i).sort((p, q) => lumC(C[q]) - lumC(C[p])); // hell zuerst, dunkel oben
      const layers = [];
      order.forEach((ci, n) => {
        const sh = blur(share[ci], W, H, Math.max(1, Math.round(res * 0.6)));
        const out = [], ang = n * 2.39996;
        for (const [lv, thr] of [[0, 0.22], [1, 0.5]]) {
          const ok = (i) => fg[i] && sh[i] > thr;
          const { strokes } = hatch(lv, ok, ang + lv * 1.1, sp * (lv ? 1.15 : 1));
          if (strokes.length) stitchStrokes(strokes, ok, out, len, 0.18);
        }
        if (out.length >= 20) layers.push({ hex: hex(C[ci]), stitches: out, ci });
      });
      if (o.details !== false && layers.length) {
        const dk = order[order.length - 1];
        const lines = sketch(img, box, { ...o, colors: 1, levels: 1, onlyLines: true });
        const ln = lines.find((l) => l.lines);
        if (ln) {
          const top = layers[layers.length - 1];
          if (top.ci === dk) { ln.stitches[0].j = 1; top.stitches.push(...ln.stitches); } // Konturen im dunkelsten Garn, kein extra Farbwechsel
          else layers.push({ hex: hex(C[dk]), stitches: ln.stitches, detail: 'dark' });
        }
      }
      return layers;
    }
    const two = (o.colors || 2) >= 2;
    const fabC = o.fabric ? [1, 3, 5].map((k) => parseInt(o.fabric.slice(k, k + 2), 16)) : [255, 255, 255];
    const greyC = darkC.map((v, i) => v * 0.55 + fabC[i] * 0.45);
    const lightOut = [], darkOut = [];
    const split = two ? Math.ceil(N / 2) : 0;
    for (let k = 0; k < N && !o.onlyLines; k++) {
      const { strokes, ok } = hatch(k);
      if (strokes.length) stitchStrokes(strokes, ok, k < split ? lightOut : darkOut, len, 0.12);
    }
    // Konturen: dunkle Linien (Differenz zweier Weichzeichner) und Umriss, als lockere Doppellinie
    if (o.details !== false) {
      const lb = blur(lum, W, H, Math.max(1, Math.round(res * 0.8))), ls = blur(lum, W, H, Math.max(1, Math.round(res * 0.15)));
      const fb = blur(Float32Array.from(fg), W, H, Math.max(1, Math.round(res * 0.25)));
      const thr = o.detailThr ?? 18;
      const want = (i) => fg[i] && (lb[i] - ls[i] > thr || (fb[i] < 0.75 && fb[i] > 0.3));
      // Richtung: Strukturtensor der geglätteten Helligkeit
      const L2 = blur(lum.map((v, i) => (fg[i] ? v : hi)), W, H, Math.max(1, Math.round(res * 0.3)));
      const gx = new Float32Array(W * H), gy = new Float32Array(W * H);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; gx[i] = L2[i + 1] - L2[i - 1]; gy[i] = L2[i + W] - L2[i - W]; }
      const r = Math.max(1, Math.round(res * 0.8));
      const Jxx = blur(gx.map((v) => v * v), W, H, r), Jyy = blur(gy.map((v) => v * v), W, H, r), Jxy = blur(gx.map((v, i) => v * gy[i]), W, H, r);
      const dirAt = (x, y) => { const i = Math.round(y) * W + Math.round(x); return 0.5 * Math.atan2(2 * Jxy[i], Jxx[i] - Jyy[i]) + Math.PI / 2; };
      const occ = new Uint8Array(W * H), strokes = [], step = res * 0.3;
      for (let y = 2; y < H - 2; y += 2) for (let x = 2; x < W - 2; x += 2) {
        const i0 = y * W + x; if (!want(i0) || occ[i0]) continue;
        const pts = [{ x, y }];
        for (const sgn of [1, -1]) {
          let cx = x, cy = y, prev = null, Lx = 0; const line = [];
          while (Lx < res * (o.detailMax || 25)) {
            const a = dirAt(cx, cy); let dx = Math.cos(a), dy = Math.sin(a);
            if (prev) { if (dx * prev.x + dy * prev.y < 0) { dx = -dx; dy = -dy; } } else { dx *= sgn; dy *= sgn; }
            const qx = cx + dx * step, qy = cy + dy * step, u = Math.round(qx), v = Math.round(qy);
            if (u < 1 || v < 1 || u >= W - 1 || v >= H - 1) break;
            const ii = v * W + u; if (!want(ii) || occ[ii]) break;
            cx = qx; cy = qy; prev = { x: dx, y: dy }; Lx += step; line.push({ x: cx, y: cy });
          }
          if (sgn === 1) pts.push(...line); else pts.unshift(...line.reverse());
        }
        const rr = Math.max(1, Math.round(res * 0.35));
        for (const p of pts) for (let yy = -rr; yy <= rr; yy++) for (let xx = -rr; xx <= rr; xx++) { const u = Math.round(p.x) + xx, v = Math.round(p.y) + yy; if (u >= 0 && v >= 0 && u < W && v < H) occ[v * W + u] = 1; }
        if (pts.length * 0.3 >= 1.5) strokes.push(pts.concat(pts.slice(0, -1).reverse().map((p) => ({ x: p.x + (rnd() - 0.5) * res * 0.25, y: p.y + (rnd() - 0.5) * res * 0.25 })))); // hin und leicht versetzt zurück
      }
      if (strokes.length) stitchStrokes(strokes, (i) => fg[i] === 1 && dark[i] > (Math.max(1, split) + 0.9) / (N + 0.9), darkOut, Math.min(len, 1.8), 0.06);
    }
    if (o.onlyLines) return darkOut.length >= 20 ? [{ hex: hex(darkC), stitches: darkOut, lines: true }] : [];
    const layers = [];
    if (lightOut.length >= 20) layers.push({ hex: hex(greyC), stitches: lightOut });
    if (darkOut.length >= 20) layers.push({ hex: hex(darkC), stitches: darkOut });
    return layers;
  }

  HW.threadpaint = { paint, sketch };
})(typeof window !== 'undefined' ? window : globalThis);
