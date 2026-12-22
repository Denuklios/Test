/* Drehende Satinsäulen aus Flächen: Skelett (Mittellinie) -> Breite je Stelle -> Säule-A-Objekte.
   Wird für Schriften und beim Auto-Digitalisieren verwendet. */
(function (g) {
  const HW = (g.HW = g.HW || {});
  const G = HW.geo;

  /* ---------- Abstandstransformation (exakt, Felzenszwalb) ---------- */
  function edt1d(f, n) {
    const d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    let k = 0;
    v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s;
      do {
        const p = v[k];
        s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
        if (s <= z[k]) k--; else break;
      } while (k >= 0);
      k++;
      v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) ** 2 + f[v[k]];
    }
    return d;
  }
  // Abstand jedes Vordergrundpixels zum nächsten Hintergrund (in Pixeln)
  function distanceTransform(mask, w, h) {
    const INF = 1e12;
    const tmp = new Float64Array(w * h);
    const col = new Float64Array(h);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) col[y] = mask[y * w + x] ? INF : 0;
      const d = edt1d(col, h);
      for (let y = 0; y < h; y++) tmp[y * w + x] = d[y];
    }
    const out = new Float32Array(w * h);
    const row = new Float64Array(w);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) row[x] = tmp[y * w + x];
      const d = edt1d(row, w);
      for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]);
    }
    return out;
  }

  /* ---------- Skelett (Zhang-Suen-Verdünnung) ---------- */
  function thin(mask, w, h) {
    const m = new Uint8Array(mask);
    for (let x = 0; x < w; x++) { m[x] = 0; m[(h - 1) * w + x] = 0; }
    for (let y = 0; y < h; y++) { m[y * w] = 0; m[y * w + w - 1] = 0; }
    let changed = true;
    const del = [];
    while (changed) {
      changed = false;
      for (let step = 0; step < 2; step++) {
        del.length = 0;
        for (let y = 1; y < h - 1; y++)
          for (let x = 1; x < w - 1; x++) {
            const i = y * w + x;
            if (!m[i]) continue;
            const p2 = m[i - w], p3 = m[i - w + 1], p4 = m[i + 1], p5 = m[i + w + 1], p6 = m[i + w], p7 = m[i + w - 1], p8 = m[i - 1], p9 = m[i - w - 1];
            const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
            if (B < 2 || B > 6) continue;
            const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
            let A = 0;
            for (let k = 0; k < 8; k++) if (!seq[k] && seq[k + 1]) A++;
            if (A !== 1) continue;
            if (step === 0 ? p2 * p4 * p6 || p4 * p6 * p8 : p2 * p4 * p8 || p2 * p6 * p8) continue;
            del.push(i);
          }
        if (del.length) { changed = true; for (const i of del) m[i] = 0; }
      }
    }
    return m;
  }

  /* ---------- Skelett -> Pfade ---------- */
  const OFF4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const OFF8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

  function skeletonPaths(sk, w, h, dt) {
    const nb = (i) => {
      const x = i % w, y = (i / w) | 0, r = [];
      for (const [dx, dy] of OFF8) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && sk[yy * w + xx]) r.push(yy * w + xx);
      }
      return r;
    };
    const is4 = (a, b) => Math.abs((a % w) - (b % w)) + Math.abs(((a / w) | 0) - ((b / w) | 0)) === 1;
    const pix = [];
    for (let i = 0; i < w * h; i++) if (sk[i]) pix.push(i);
    // Knoten: Endpunkte und Verzweigungen (Kreuzungszahl)
    const cluster = new Map();
    const kind = new Map();
    for (const i of pix) {
      const x = i % w, y = (i / w) | 0;
      const ring = OFF8.map(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < w && yy < h && sk[yy * w + xx] ? 1 : 0; });
      let cn = 0;
      for (let k = 0; k < 8; k++) if (!ring[k] && ring[(k + 1) % 8]) cn++;
      const deg = ring.reduce((a, b) => a + b, 0);
      if (deg === 0) continue;
      if (cn >= 3) kind.set(i, 'j');
      else if (cn === 1 && deg <= 2) kind.set(i, 'e');
    }
    // benachbarte Verzweigungspixel zu einem Knoten zusammenfassen
    let cid = 0;
    for (const [i, k] of kind) {
      if (cluster.has(i)) continue;
      const id = cid++;
      const st = [i];
      cluster.set(i, id);
      while (st.length) {
        const q = st.pop();
        if (k !== 'j') continue;
        for (const n of nb(q)) if (kind.get(n) === 'j' && !cluster.has(n)) { cluster.set(n, id); st.push(n); }
      }
    }
    const visited = new Uint8Array(w * h);
    const branches = [];
    const pairSeen = new Set();
    const walk = (s, q) => {
      const path = [s, q];
      let prev = s, cur = q;
      const startC = cluster.get(s);
      while (!cluster.has(cur)) {
        visited[cur] = 1;
        let cand = nb(cur).filter((c) => c !== prev && !path.includes(c) && (cluster.has(c) ? !(cluster.get(c) === startC && path.length < 4) : !visited[c]));
        if (!cand.length) {
          const back = nb(cur).filter((c) => c !== prev && cluster.get(c) === startC);
          if (back.length && path.length >= 4) { path.push(back[0]); cur = back[0]; break; }
          break;
        }
        const nodeC = cand.filter((c) => cluster.has(c));
        const c4 = cand.filter((c) => is4(cur, c) && !cluster.has(c));
        const nxt = nodeC.length ? nodeC[0] : c4.length ? c4[0] : cand[0];
        prev = cur; cur = nxt;
        path.push(cur);
      }
      return { px: path, a: startC, b: cluster.has(cur) ? cluster.get(cur) : -1 };
    };
    for (const [s] of cluster) {
      for (const q of nb(s)) {
        if (cluster.has(q)) {
          const ca = cluster.get(s), cb = cluster.get(q);
          if (ca === cb) continue;
          const key = Math.min(s, q) + ':' + Math.max(s, q);
          if (pairSeen.has(key)) continue;
          pairSeen.add(key);
          branches.push({ px: [s, q], a: ca, b: cb });
        } else if (!visited[q]) branches.push(walk(s, q));
      }
    }
    // Ringe ohne Knoten (z. B. "o")
    for (const i of pix) {
      if (visited[i] || cluster.has(i) || !nb(i).length) continue;
      const path = [i];
      visited[i] = 1;
      let prev = -1, cur = i;
      for (;;) {
        const cand = nb(cur).filter((c) => c !== prev && !visited[c]);
        if (!cand.length) break;
        const c4 = cand.filter((c) => is4(cur, c));
        const nxt = c4.length ? c4[0] : cand[0];
        visited[nxt] = 1;
        path.push(nxt);
        prev = cur; cur = nxt;
      }
      if (path.length < 3) continue;
      const closed = nb(cur).includes(i) && path.length > 6;
      branches.push({ px: path, a: -1, b: -1, closed });
    }
    return { branches, cluster, nodeKind: kind, dtAt: (i) => dt[i] };
  }

  function pxLen(px, w) {
    let L = 0;
    for (let i = 1; i < px.length; i++) L += Math.hypot((px[i] % w) - (px[i - 1] % w), ((px[i] / w) | 0) - ((px[i - 1] / w) | 0));
    return L;
  }

  // Seitenäste entfernen und Äste durch Knoten zu durchgehenden Strichen verbinden
  function simplifyGraph(br, w, dt, clusterPix) {
    let branches = br.slice();
    const ends = () => {
      const m = new Map();
      branches.forEach((b, bi) => {
        if (b.closed) return;
        if (b.a >= 0) { if (!m.has(b.a)) m.set(b.a, []); m.get(b.a).push([bi, 'a']); }
        if (b.b >= 0) { if (!m.has(b.b)) m.set(b.b, []); m.get(b.b).push([bi, 'b']); }
      });
      return m;
    };
    // 1) Sporne abschneiden
    for (let pass = 0; pass < 4; pass++) {
      const m = ends();
      const deg = (c) => (c >= 0 && m.has(c) ? m.get(c).length : 0);
      let removed = false;
      branches = branches.filter((b) => {
        if (b.closed) return true;
        const da = deg(b.a), db = deg(b.b);
        const freeA = da <= 1, freeB = db <= 1;
        if (freeA === freeB) return true;
        const jc = freeA ? b.b : b.a;
        const jr = Math.max(...(clusterPix.get(jc) || [0]).map((p) => dt[p] || 0));
        if (pxLen(b.px, w) < jr * 1.6 + 2) { removed = true; return false; }
        return true;
      });
      if (!removed) break;
    }
    // 1b) Gabeln an breiten Strichenden: zwei kurze freie Äste an einem Knoten -> beide weg, Knoten wird freies Ende
    const freed = new Set();
    {
      const m = ends();
      const deg = (c) => (c >= 0 && m.has(c) ? m.get(c).length : 0);
      const drop = new Set();
      for (const [c, list] of m) {
        if (list.length !== 3) continue;
        const jr = Math.max(...(clusterPix.get(c) || [0]).map((p) => dt[p] || 0));
        const short = list.filter(([bi, e]) => {
          const b = branches[bi], other = e === 'a' ? b.b : b.a;
          return deg(other) <= 1 && pxLen(b.px, w) < jr * 3.2 + 3;
        });
        if (short.length === 2) { short.forEach(([bi]) => drop.add(bi)); freed.add(c); }
      }
      branches = branches.filter((_, i) => !drop.has(i));
    }
    // 2) Durch Knoten verbinden
    const dirAt = (b, end) => {
      const px = end === 'a' ? b.px : b.px.slice().reverse();
      const k = Math.min(px.length - 1, Math.max(3, Math.round((dt[px[0]] || 2) * 1.5)));
      const dx = (px[k] % w) - (px[0] % w), dy = ((px[k] / w) | 0) - ((px[0] / w) | 0);
      const l = Math.hypot(dx, dy) || 1;
      return { x: dx / l, y: dy / l };
    };
    for (let guard = 0; guard < 500; guard++) {
      const m = ends();
      let did = false;
      for (const list of m.values()) {
        if (list.length < 2) continue;
        let best = null, bd = list.length === 2 ? 2 : -0.55;
        for (let i = 0; i < list.length; i++)
          for (let j = i + 1; j < list.length; j++) {
            const [bi, ei] = list[i], [bj, ej] = list[j];
            const di = dirAt(branches[bi], ei), dj = dirAt(branches[bj], ej);
            const dot = di.x * dj.x + di.y * dj.y;
            if (dot < bd) { bd = dot; best = [list[i], list[j]]; }
          }
        if (!best) continue;
        const [[bi, ei], [bj, ej]] = best;
        if (bi === bj) { branches[bi].closed = true; branches[bi].a = branches[bi].b = -1; did = true; break; }
        const A = branches[bi], B = branches[bj];
        const pa = ei === 'b' ? A.px : A.px.slice().reverse();
        const pb = ej === 'a' ? B.px : B.px.slice().reverse();
        const na = ei === 'b' ? A.a : A.b, nb2 = ej === 'a' ? B.b : B.a;
        const merged = { px: pa.concat(pb.slice(1)), a: na, b: nb2, junction: (A.junction || 0) + 1 };
        branches = branches.filter((_, k) => k !== bi && k !== bj);
        branches.push(merged);
        did = true;
        break;
      }
      if (!did) break;
    }
    return { branches, freed };
  }

  /* ---------- Strahl gegen Umriss ---------- */
  function rayDist(p, d, rings, maxLen) {
    let best = maxLen;
    for (const r of rings)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[j], b = r[i];
        const ex = b.x - a.x, ey = b.y - a.y;
        const den = d.x * ey - d.y * ex;
        if (Math.abs(den) < 1e-12) continue;
        const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / den;
        const u = ((a.x - p.x) * d.y - (a.y - p.y) * d.x) / den;
        if (t > 1e-6 && t < best && u >= 0 && u <= 1) best = t;
      }
    return best;
  }

  function smoothPts(pts, win, closed) {
    const n = pts.length, h = Math.floor(win / 2);
    return pts.map((p, i) => {
      if (!closed && (i < 1 || i > n - 2)) return p;
      let sx = 0, sy = 0, c = 0;
      for (let k = -h; k <= h; k++) {
        let j = i + k;
        if (closed) j = (j + n) % n; else if (j < 0 || j >= n) continue;
        sx += pts[j].x; sy += pts[j].y; c++;
      }
      return { x: sx / c, y: sy / c };
    });
  }

  /**
   * Fläche -> Säulen.
   * mask/w/h: Pixelmaske der Region, mm: mm pro Pixel, org: {x,y} Ursprung in mm, rings: Umriss+Löcher in mm.
   * Rückgabe: {columns: [[{x,y,c},...]], widths: [mm...]} oder null, wenn die Form dafür ungeeignet ist.
   */
  /* ---------- Bereiche: jedem Strich gehört der Teil der Fläche, der ihm am nächsten liegt ---------- */
  function regionLabels(mask, w, h, seeds) {
    const n = w * h, INF = 1e9;
    const dist = new Float64Array(n).fill(INF), lab = new Int16Array(n).fill(-1);
    let hk = [], hv = [];
    const push = (k, v) => {
      let i = hk.length; hk.push(k); hv.push(v);
      while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; }
      hk[i] = k; hv[i] = v;
    };
    const pop = () => {
      const rk = hk[0], rv = hv[0], k = hk.pop(), v = hv.pop(), n2 = hk.length;
      if (n2) {
        let i = 0;
        for (;;) {
          let c = 2 * i + 1; if (c >= n2) break;
          if (c + 1 < n2 && hk[c + 1] < hk[c]) c++;
          if (hk[c] >= k) break;
          hk[i] = hk[c]; hv[i] = hv[c]; i = c;
        }
        hk[i] = k; hv[i] = v;
      }
      return [rk, rv];
    };
    seeds.forEach((px, li) => { for (const i of px) if (mask[i] && dist[i] > 0) { dist[i] = 0; lab[i] = li; push(0, i); } });
    const D = 1.41421356;
    while (hk.length) {
      const [d, i] = pop();
      if (d > dist[i]) continue;
      const x = i % w, y = (i / w) | 0;
      for (const [dx, dy] of OFF8) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = yy * w + xx;
        if (!mask[j]) continue;
        const nd = d + (dx && dy ? D : 1);
        if (nd < dist[j]) { dist[j] = nd; lab[j] = lab[i]; push(nd, j); }
      }
    }
    return lab;
  }

  // Umriss eines Bereichs (mm) aus der Labelkarte
  function regionRings(lab, li, w, h, mm, org) {
    const SC = HW.scan;
    if (!SC) return null;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (lab[y * w + x] === li) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(w - 1, x1 + 3); y1 = Math.min(h - 1, y1 + 3);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, f = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) f[y * cw + x] = lab[(y + y0) * w + x + x0] === li ? 1 : 0;
    const fb = SC.blur(f, cw, ch, 0.7);
    const co = { mm, ox: org.x + x0 * mm, oy: org.y + y0 * mm, sigma: 0.06, corner: 55, step: 0.1 };
    const rs = SC.contours(fb, cw, ch, 0.5).map((r) => SC.cleanRing(r, co).dense).filter((r) => r.length >= 4);
    return rs.length ? rs : null;
  }

  function shapeToColumns(mask, w, h, mm, org, rings, opts = {}) {
    const dt = distanceTransform(mask, w, h);
    const sk = thin(mask, w, h);
    const g0 = skeletonPaths(sk, w, h, dt);
    const clusterPix = new Map();
    for (const [p, c] of g0.cluster) { if (!clusterPix.has(c)) clusterPix.set(c, []); clusterPix.get(c).push(p); }
    const { branches, freed } = simplifyGraph(g0.branches, w, dt, clusterPix);
    const freeEnd = (c) => c < 0 || freed.has(c) || g0.nodeKind.get((clusterPix.get(c) || [])[0]) === 'e';
    const toMM = (i) => ({ x: org.x + ((i % w) + 0.5) * mm, y: org.y + (((i / w) | 0) + 0.5) * mm });
    const step = 0.4;
    const columns = [], widths = [];
    const jobs = [];
    const rAt = (p) => {
      const x = Math.max(0, Math.min(w - 1, Math.floor((p.x - org.x) / mm))), y = Math.max(0, Math.min(h - 1, Math.floor((p.y - org.y) / mm)));
      return Math.max(0.3, dt[y * w + x] * mm);
    };
    const tangents = (arr) => arr.map((p, i) => {
      const k = 2;
      const a = arr[Math.max(0, i - k)], c = arr[Math.min(arr.length - 1, i + k)];
      const l = Math.hypot(c.x - a.x, c.y - a.y) || 1;
      return { x: (c.x - a.x) / l, y: (c.y - a.y) / l };
    });
    for (const b of branches) {
      if (b.px.length < 2) continue;
      const closed = !!b.closed;
      let pts = smoothPts(b.px.map(toMM), 7, closed);
      pts = smoothPts(pts, 5, closed);
      if (closed) pts = pts.concat([pts[0]]);
      pts = G.resample(pts, step, 181);
      if (pts.length < 2) continue;
      const pieces = [];
      {
        const T = tangents(pts);
        let start = 0;
        for (let i = 3; i < pts.length - 3; i++) {
          const r = rAt(pts[i]);
          const k = Math.max(3, Math.ceil((r * 1.2) / step));
          if (i - k < start + 2 || i + k > pts.length - 1) continue;
          const a = T[i - k], c = T[i + k];
          const ang = Math.acos(Math.max(-1, Math.min(1, a.x * c.x + a.y * c.y)));
          // echte Ecke: Richtungsänderung konzentriert sich auf eine Stelle
          // (bei gleichmäßigen Bögen verdoppelt sich der Winkel mit dem doppelten Fenster)
          const k2 = Math.min(i, pts.length - 1 - i, 2 * k);
          const a2 = T[i - k2], c2 = T[i + k2];
          const ang2 = Math.acos(Math.max(-1, Math.min(1, a2.x * c2.x + a2.y * c2.y)));
          const sharp = k2 < 2 * k ? ang > (75 * Math.PI) / 180 : ang > 0.72 * ang2;
          if (ang > (60 * Math.PI) / 180 && sharp) {
            // lokales Maximum suchen
            let bi = i, bAng = ang;
            for (let j = i + 1; j < Math.min(pts.length - k, i + k); j++) {
              const a2 = T[j - k], c2 = T[j + k];
              const an = Math.acos(Math.max(-1, Math.min(1, a2.x * c2.x + a2.y * c2.y)));
              if (an > bAng) { bAng = an; bi = j; }
            }
            pieces.push({ pts: pts.slice(start, bi + 1), sa: start === 0 ? 'orig' : 'split', sb: 'split' });
            start = bi;
            i = bi + k;
          }
        }
        pieces.push({ pts: pts.slice(start), sa: start === 0 ? 'orig' : 'split', sb: 'orig' });
        if (pieces.length > 1 && closed) {
          // Naht des Rings an die erste Ecke legen
          const f = pieces.shift(), l = pieces.pop();
          pieces.push({ pts: l.pts.concat(f.pts.slice(1)), sa: 'split', sb: 'split' });
        }
      }
      for (const pc of pieces) {
        if (pc.pts.length < 2) continue;
        jobs.push({ P: pc.pts, closed: closed && pieces.length === 1 });
      }
    }
    if (jobs.length > 1) {
      // kurze Stummel (Skelettgabeln an Ecken) gehören zum Nachbarn: Fläche wird von dessen Säule mit abgedeckt
      const lens = jobs.map((jb) => { let L = 0; for (let k = 1; k < jb.P.length; k++) L += G.dist(jb.P[k - 1], jb.P[k]); return L; });
      const rM = jobs.map((jb) => { const rs = jb.P.map(rAt).sort((x, y) => x - y); return rs[Math.floor(rs.length / 2)]; });
      const keepJ = jobs.filter((jb, i) => jb.closed || lens[i] >= rM[i] * 2.2);
      if (keepJ.length && keepJ.length < jobs.length) { jobs.length = 0; keepJ.forEach((j) => jobs.push(j)); }
    }
    // Phase 2: Bereiche bestimmen (jeder Strich bekommt nur „seine“ Fläche -> keine Überlappungen)
    let labs = null;
    if (opts.regions !== false && HW.scan && jobs.length > 1) {
      const seeds = jobs.map((jb) => {
        const px = [];
        const P = jb.P;
        for (let k = 0; k < P.length; k++) {
          const q = k ? P[k - 1] : P[k], n = Math.max(1, Math.ceil(G.dist(q, P[k]) / (mm * 0.5)));
          for (let t = 1; t <= n; t++) {
            const x = Math.floor(((q.x + (P[k].x - q.x) * (t / n)) - org.x) / mm), y = Math.floor(((q.y + (P[k].y - q.y) * (t / n)) - org.y) / mm);
            if (x >= 0 && y >= 0 && x < w && y < h) px.push(y * w + x);
          }
        }
        return px;
      });
      labs = regionLabels(mask, w, h, seeds);
    }
    for (let ji = 0; ji < jobs.length; ji++) {
      const { closed } = jobs[ji];
      let P = jobs[ji].P;
      const jr = labs ? regionRings(labs, ji, w, h, mm, org) : null;
      const rg = jr || rings;
      const inside = (p) => G.pointInRings(p, rg);
      {
        const extendA = !closed, extendB = !closed;
        const extend = (arr, atStart) => {
          const T = tangents(arr);
          const i = atStart ? 0 : arr.length - 1;
          const t = atStart ? { x: -T[i].x, y: -T[i].y } : T[i];
          const p0 = arr[i];
          const lim = rAt(p0) * 3 + 0.5;
          let d = 0;
          while (d < lim && inside({ x: p0.x + t.x * (d + 0.1), y: p0.y + t.y * (d + 0.1) })) d += 0.1;
          const add = [];
          for (let s = step; s < d - 0.1; s += step) add.push({ x: p0.x + t.x * s, y: p0.y + t.y * s });
          if (d > 0.25) add.push({ x: p0.x + t.x * (d - 0.12), y: p0.y + t.y * (d - 0.12) });
          return atStart ? add.reverse().concat(arr) : arr.concat(add);
        };
        const rRef = (() => { const rs = P.map(rAt).sort((x, y) => x - y); return rs[Math.floor(rs.length / 2)]; })();
        if (extendA) P = extend(P, true);
        if (extendB) P = extend(P, false);
        if (P.length < 2) continue;
        const T = tangents(P);
        // Breiten links/rechts
        let W = P.map((p, i) => {
          const n = { x: -T[i].y, y: T[i].x };
          const r = rAt(p), lim = Math.max(r, rRef) * 1.35 + 0.2;
          const wl = rayDist(p, n, rg, lim), wr = rayDist(p, { x: -n.x, y: -n.y }, rg, lim);
          return { wl: wl >= lim ? r : wl, wr: wr >= lim ? r : wr, n };
        });
        W = W.map((x, i) => {
          let sl = 0, sr = 0, c = 0;
          for (let k = -2; k <= 2; k++) { const y = W[i + k]; if (y) { sl += y.wl; sr += y.wr; c++; } }
          return { ...x, wl: Math.min(x.wl, (sl / c) * 1.15), wr: Math.min(x.wr, (sr / c) * 1.15) };
        });
        // Stationen (Punktpaare) wählen
        const st = [0];
        let acc = 0, lastT = T[0], lastW = W[0].wl + W[0].wr;
        for (let i = 1; i < P.length - 1; i++) {
          acc += G.dist(P[i - 1], P[i]);
          const turn = Math.acos(Math.max(-1, Math.min(1, T[i].x * lastT.x + T[i].y * lastT.y)));
          const wi = W[i].wl + W[i].wr;
          if (acc >= (opts.station || 1.4) || turn > ((opts.turnDeg || 8) * Math.PI) / 180 || Math.abs(wi - lastW) > Math.max(0.3, lastW * 0.22)) {
            if (acc >= 0.5) { st.push(i); acc = 0; lastT = T[i]; lastW = wi; }
          }
        }
        st.push(P.length - 1);
        const col = [];
        st.forEach((i, k) => {
          const p = P[i], ww = W[i];
          const c = k > 0 && k < st.length - 1;
          col.push({ x: p.x + ww.n.x * ww.wl, y: p.y + ww.n.y * ww.wl, c }, { x: p.x - ww.n.x * ww.wr, y: p.y - ww.n.y * ww.wr, c });
          widths.push(ww.wl + ww.wr);
        });
        if (!closed && col.length >= 6 && opts.endCut !== false) {
          const reach = Math.max(rRef * 3, 1);
          const fix = (iPrev, iEnd, tdir) => {
            for (const side of [0, 1]) {
              const q = col[iPrev * 2 + side], nrm = W[st[iPrev]].n, sg = side ? 1 : -1;
              // minimal ins Innere versetzt starten, dann entlang der Tangente bis zur Bereichsgrenze
              const o = { x: q.x + nrm.x * sg * 0.03, y: q.y + nrm.y * sg * 0.03 };
              const d = rayDist(o, tdir, rg, reach);
              // nur nach außen verlängern: bei runden Enden oder schrägen Füßen bleibt der weiter
              // reichende bisherige Endpunkt stehen (sonst bleibt an der Ecke eine Lücke)
              const old = col[iEnd * 2 + side];
              const projOld = (old.x - q.x) * tdir.x + (old.y - q.y) * tdir.y;
              if (d < reach && d > 0.02 && d > projOld + 0.05) col[iEnd * 2 + side] = { x: q.x + tdir.x * d, y: q.y + tdir.y * d, c: false };
            }
          };
          const m = st.length - 1;
          fix(m - 1, m, T[P.length - 1]);
          fix(1, 0, { x: -T[0].x, y: -T[0].y });
        }
        if (col.length >= 4) columns.push(col);
      }
    }
    if (!columns.length) return null;
    return { columns, widths };
  }

  // Säule A umdrehen (Paare in umgekehrter Reihenfolge)
  function reverseColA(pts) {
    const out = [];
    for (let i = pts.length - 2; i >= 0; i -= 2) out.push(pts[i], pts[i + 1]);
    return out;
  }

  // Säulen so sortieren und drehen, dass die Wege kurz werden
  function orderColumns(cols, start) {
    const res = [];
    let cur = start;
    const rest = cols.slice();
    while (rest.length) {
      let bi = 0, rev = false, bd = Infinity;
      rest.forEach((c, i) => {
        const s = G.lerp(c[0], c[1], 0.5), e = G.lerp(c[c.length - 2], c[c.length - 1], 0.5);
        const ds = cur ? G.dist(cur, s) : s.x, de = cur ? G.dist(cur, e) : e.x;
        if (ds < bd) { bd = ds; bi = i; rev = false; }
        if (de < bd) { bd = de; bi = i; rev = true; }
      });
      let c = rest.splice(bi, 1)[0];
      if (rev) c = reverseColA(c);
      res.push(c);
      cur = G.lerp(c[c.length - 2], c[c.length - 1], 0.5);
    }
    return res;
  }

  /* ---------- Block-Satin: Zerlegung an Innenecken (wie ein Digitalisierer von Hand) ----------
   * Für Buchstaben und Logos mit Ecken (Serifen, Balken, Blockschrift): An jeder Innenecke wird ein
   * gerader Schnitt zur gegenüberliegenden Kante gelegt. Jedes entstehende Teil wird eine eigene
   * Säule; gerade Teile bekommen Stiche exakt quer zur Teil-Achse mit sauber angeschrägten Enden.
   * Teile, die zusammen einen geraden Strich ergeben, werden wieder vereint.
   * rings: Umriss + Löcher in mm. Rückgabe {columns, widths, pieces} oder null.
   */
  // Maßstabsunabhängig: Form so skalieren, dass die mittlere Strichstärke ~1,8 mm beträgt
  // (alle Ecken-/Schnittschwellen sind darauf abgestimmt), danach zurückskalieren.
  function blockColumns(rings, opts = {}) {
    let A = 0, P = 0;
    for (const r of rings) { A += G.signedArea(r); P += G.polyLength(r.concat([r[0]])); }
    const sw = P > 0 ? (2 * Math.abs(A)) / P : 0;
    if (!(sw > 0)) return blockColumnsRaw(rings, opts);
    const k = Math.max(0.1, Math.min(4, 1.8 / sw));
    if (Math.abs(k - 1) < 0.1) return blockColumnsRaw(rings, opts);
    const sc = (p) => ({ ...p, x: p.x * k, y: p.y * k }), us = (p) => ({ ...p, x: p.x / k, y: p.y / k });
    const o2 = { ...opts, satinMax: (opts.satinMax || 7) * k };
    const r = blockColumnsRaw(rings.map((rg) => rg.map(sc)), o2);
    if (o2.fails) opts.fails = o2.fails;
    if (!r) return r;
    r.columns = r.columns.map((col) => col.map(us));
    r.widths = r.widths.map((x) => x / k);
    r.pieces.forEach((pc) => { pc.len /= k; pc.wid /= k; });
    if (r.dbg) {
      r.dbg.cuts = r.dbg.cuts.map((c) => ({ ...c, a: us(c.a), b: us(c.b) }));
      r.dbg.edges = r.dbg.edges.map((e) => ({ ...e, a: us(e.a), b: us(e.b), mid: us(e.mid) }));
    }
    return r;
  }
  function blockColumnsRaw(rings, opts = {}) {
    if (!rings || !rings.length) return null;
    const all = rings.flat();
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const p of all) { if (p.x < bx0) bx0 = p.x; if (p.y < by0) by0 = p.y; if (p.x > bx1) bx1 = p.x; if (p.y > by1) by1 = p.y; }
    const size = Math.max(bx1 - bx0, by1 - by0);
    const res = opts.res || Math.max(0.03, Math.min(0.06, size / 700));
    const pad = 3;
    const ox = bx0 - pad * res, oy = by0 - pad * res;
    const w = Math.ceil((bx1 - bx0) / res) + 2 * pad, h = Math.ceil((by1 - by0) / res) + 2 * pad;
    if (w * h > 4e6) return null;
    // Raster (Even-Odd-Scanline)
    const shape = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const py = oy + (y + 0.5) * res, xs = [];
      for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[j], b = r[i];
        if ((a.y > py) !== (b.y > py)) xs.push(a.x + ((py - a.y) / (b.y - a.y)) * (b.x - a.x));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = Math.max(0, Math.ceil((xs[k] - ox) / res - 0.5)), xb = Math.min(w - 1, Math.floor((xs[k + 1] - ox) / res - 0.5));
        for (let x = xa; x <= xb; x++) shape[y * w + x] = 1;
      }
    }
    const inS = (p) => { const x = Math.floor((p.x - ox) / res), y = Math.floor((p.y - oy) / res); return x >= 0 && y >= 0 && x < w && y < h && shape[y * w + x] === 1; };
    const satinMax = opts.satinMax || 7;
    const norm2 = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
    // 1) Innenecken finden
    const reflex = [], convex = [], rsRings = [];
    for (const r0 of rings) {
      const r = G.resample(r0.concat([r0[0]]), 0.08, 1e5).slice(0, -1);
      rsRings.push(r);
      const n = r.length;
      if (n < 8) continue;
      const cum = [0];
      for (let i = 1; i < n; i++) cum.push(cum[i - 1] + G.dist(r[i - 1], r[i]));
      const per = cum[n - 1] + G.dist(r[n - 1], r[0]);
      const at = (i, d) => { // Punkt in Bogenlänge d (vor/zurück) ab i
        const step = d > 0 ? 1 : -1; let acc = 0, k = i;
        while (acc < Math.abs(d)) { const k2 = (k + step + n) % n; acc += G.dist(r[k], r[k2]); k = k2; if (k === i) break; }
        return r[k];
      };
      if (per < 1) continue;
      const L = 0.3, turn = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const a = at(i, -L), b = at(i, L), p = r[i];
        const u = { x: p.x - a.x, y: p.y - a.y }, v = { x: b.x - p.x, y: b.y - p.y };
        const lu = Math.hypot(u.x, u.y) || 1, lv = Math.hypot(v.x, v.y) || 1;
        turn[i] = Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / (lu * lv))));
      }
      const win = Math.round(L / 0.08);
      for (let i = 0; i < n; i++) {
        if (turn[i] < (32 * Math.PI) / 180) continue;
        let isMax = true;
        for (let k = -win; k <= win && isMax; k++) if (k && turn[(i + k + n) % n] > turn[i] + 1e-9) isMax = false;
        if (!isMax) continue;
        const a = at(i, -L), b = at(i, L), p = r[i];
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (inS(m)) { convex.push(r[i]); continue; } // Sehne liegt innen -> Außenecke
        const a2 = at(i, -0.7), b2 = at(i, 0.7);
        const li = Math.hypot(p.x - a2.x, p.y - a2.y) || 1, lo = Math.hypot(b2.x - p.x, b2.y - p.y) || 1;
        // Länge der geraden Kanten vor/nach der Ecke (Serifen-Unterkante ist kurz, Stammkante lang)
        const straight = (step) => {
          const q0 = at(i, step * 0.4); const d0 = norm2(q0.x - p.x, q0.y - p.y); let len = 0, k = i;
          for (let g2 = 0; g2 < n && len < 6; g2++) { const k2 = (k + step + n) % n; const dd = norm2(r[k2].x - r[k].x, r[k2].y - r[k].y); if (len > 0.3 && dd.x * d0.x + dd.y * d0.y < Math.cos((20 * Math.PI) / 180)) break; len += G.dist(r[k], r[k2]); k = k2; }
          return len;
        };
        const a3 = at(i, -1.6), a4 = at(i, -0.35), b3 = at(i, 0.35), b4 = at(i, 1.6);
        reflex.push({ p, din: { x: (p.x - a2.x) / li, y: (p.y - a2.y) / li }, dout: { x: (b2.x - p.x) / lo, y: (b2.y - p.y) / lo }, dinL: norm2(a4.x - a3.x, a4.y - a3.y), doutL: norm2(b4.x - b3.x, b4.y - b3.y), lin: straight(-1), lout: straight(1), used: false });
      }
    }
    // 2) Schnitte legen: von jeder Innenecke auf dem kürzesten Weg quer über den Strich
    //    (wie die Winkellinie eines Digitalisierers); liegt dort eine andere Innenecke, wird sie getroffen.
    const march = (p, d, max) => { let t = 0.06; while (t < max && inS({ x: p.x + d.x * t, y: p.y + d.y * t })) t += res * 0.5; return t; };
    const segIn = (a, b) => { const n = Math.ceil(G.dist(a, b) / (res * 0.5)); for (let k = 1; k < n; k++) if (!inS({ x: a.x + (b.x - a.x) * (k / n), y: a.y + (b.y - a.y) * (k / n) })) return false; return true; };
    const cuts = [];
    const maxCut = satinMax * 1.25 + 1;
    // 2a) Gegenüberliegende Innenecken zuerst paarweise verbinden (Serifenansatz, Querbalken, T-Balken):
    //     so wird eine Serife ein Stück und der Stamm endet sauber an ihr
    {
      const bis = (v) => { const x = v.din.x - v.dout.x, y = v.din.y - v.dout.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
      const prs = [];
      for (let i = 0; i < reflex.length; i++) for (let j = i + 1; j < reflex.length; j++) {
        const v = reflex[i], q = reflex[j], L = G.dist(v.p, q.p);
        if (L < 0.4 || L > Math.min(maxCut, satinMax * 1.25)) continue;
        const bend1 = Math.acos(Math.max(-1, Math.min(1, v.din.x * v.dout.x + v.din.y * v.dout.y))), bend2 = Math.acos(Math.max(-1, Math.min(1, q.din.x * q.dout.x + q.din.y * q.dout.y)));
        if (bend1 > (115 * Math.PI) / 180 || bend2 > (115 * Math.PI) / 180) continue; // spitze Ecken: Gehrung/Gabel
        const d = { x: (q.p.x - v.p.x) / L, y: (q.p.y - v.p.y) / L }, b1 = bis(v), b2 = bis(q);
        if (b1.x * d.x + b1.y * d.y < Math.cos((60 * Math.PI) / 180)) continue;
        if (-(b2.x * d.x + b2.y * d.y) < Math.cos((60 * Math.PI) / 180)) continue;
        const sh = (t) => ({ x: v.p.x + (q.p.x - v.p.x) * t + (b1.x + b2.x) * 0.03, y: v.p.y + (q.p.y - v.p.y) * t + (b1.y + b2.y) * 0.03 });
        if (!segIn(sh(0.04), sh(0.96))) continue;
        prs.push({ v, q, L });
      }
      // 2b) Kante gerade weiterführen (wie geschrieben): läuft die lange Kante eines Strichs über die Innenecke
      //     hinaus genau auf eine andere Innenecke zu, endet der kreuzende Strich dort (K: Arm bis in den Stamm,
      //     das Bein setzt am Arm an)
      const ecs = [];
      for (const v of reflex) {
        if (v.used) continue;
        for (const [d0, dL, len] of [[v.din, v.dinL, v.lin], [{ x: -v.dout.x, y: -v.dout.y }, { x: -v.doutL.x, y: -v.doutL.y }, v.lout]]) {
          if (len < 0.3) continue;
          const d = len >= 1.5 ? dL : d0; // lange Kante: Richtung über die ganze Kante, nicht aus der Eckrundung
          for (const q of reflex) {
            // Ziel darf schon Serifenecke sein (Stammkante läuft bis an die Serife)
            if (q === v) continue;
            // kurze Kanten nur, wenn beide Ecken auf derselben Linie liegen (Fußoberkante links und rechts vom Bein)
            if (len < 1.5 && (len < 0.5 || Math.min(q.lin, q.lout) > 1.2)) continue;
            const dx = q.p.x - v.p.x, dy = q.p.y - v.p.y, t = dx * d.x + dy * d.y, off = Math.abs(dx * d.y - dy * d.x);
            if (t < 0.8 || t > maxCut * 1.2 || off > Math.max(0.25, t * 0.1)) continue;
            const L = Math.hypot(dx, dy), nx = -dy / L * 0.1, ny = dx / L * 0.1;
            const sh = (s, sg) => ({ x: v.p.x + dx * s + nx * sg, y: v.p.y + dy * s + ny * sg });
            const inFr = (sg) => { let k = 0, n = 0; for (let f = 0.1; f <= 0.9; f += 0.02, n++) if (inS(sh(f, sg)) || inS(sh(f, 0))) k++; return k / n; };
            if (Math.max(inFr(1), inFr(-1)) < 0.95 || Math.min(inFr(1), inFr(-1)) < 0.6) continue; // nicht an der Kontur entlang
            ecs.push({ v, q, L, off, len: Math.min(len, 6), d: { x: dx / L, y: dy / L } });
          }
        }
      }
      // Schnitte an einer Ecke: höchstens einer geht von ihr aus; weitere dürfen ankommen, wenn sie quer
      // dazu liegen (T-Stoß: Stammkante nach unten, Balkenkante zur Seite)
      const dirsAt = new Map();
      const angOK = (v, d) => (dirsAt.get(v) || []).every((e) => e.x * d.x + e.y * d.y < Math.cos((75 * Math.PI) / 180));
      const addDir = (v, d) => { if (!dirsAt.has(v)) dirsAt.set(v, []); dirsAt.get(v).push(d); };
      // längere Kante zuerst: der durchlaufende Strich (Stamm) hat Vorrang vor dem ansetzenden (Balken)
      ecs.sort((a, b) => (b.len >= 1.5) - (a.len >= 1.5) || b.len - a.len || a.off / a.L - b.off / b.L);
      const targets = [];
      // Schnitte dürfen einander nicht kreuzen (nur an gemeinsamen Ecken treffen)
      const crosses = (a, b) => cuts.some((c) => {
        const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
        const near = (p, q) => G.dist(p, q) < 0.15;
        if (near(a, c.a) || near(a, c.b) || near(b, c.a) || near(b, c.b)) return false;
        return o(a, b, c.a) * o(a, b, c.b) < 0 && o(c.a, c.b, a) * o(c.a, c.b, b) < 0;
      });
      for (const e of ecs) {
        if (e.v.orig || e.v.used) continue;
        const md = { x: -e.d.x, y: -e.d.y };
        if (!angOK(e.v, e.d) || !angOK(e.q, md) || crosses(e.v.p, e.q.p)) continue;
        e.v.orig = e.v.used = true; addDir(e.v, e.d); addDir(e.q, md); targets.push(e.q);
        // läuft die Kante des Ziels geradeaus weiter, geht der Strich dort durch: kein Querschnitt mehr an dieser Ecke
        const cc = Math.cos((15 * Math.PI) / 180), q = e.q;
        if ((q.lin >= 1.5 && md.x * q.dinL.x + md.y * q.dinL.y > cc) || (q.lout >= 1.5 && -(md.x * q.doutL.x + md.y * q.doutL.y) > cc)) q.used = true;
        cuts.push({ a: e.v.p, b: e.q.p, len: e.L, snap: { q: e.q, len: e.L }, pair: true });
      }
      prs.sort((a, b) => a.L - b.L);
      for (const pr of prs) {
        if (pr.v.used || pr.q.used) continue;
        const d = norm2(pr.q.p.x - pr.v.p.x, pr.q.p.y - pr.v.p.y), md = { x: -d.x, y: -d.y };
        if (!angOK(pr.v, d) || !angOK(pr.q, md) || crosses(pr.v.p, pr.q.p)) continue;
        pr.v.used = pr.q.used = true; pr.v.paired = pr.q.paired = true; addDir(pr.v, d); addDir(pr.q, md);
        cuts.push({ a: pr.v.p, b: pr.q.p, len: pr.L, snap: { q: pr.q, len: pr.L }, pair: true });
      }
      for (const q of targets) q.used = true;
    }
    for (const v of reflex) {
      if (v.used) continue;
      // einseitige Serife: kurze Kante (Serifen-Unterseite) über den Stamm verlängern, statt die Serife zu zerschneiden
      {
        let dd = null;
        if (v.lin < 1.2 && v.lout > 2.5 * v.lin) dd = v.din;
        else if (v.lout < 1.2 && v.lin > 2.5 * v.lout) dd = { x: -v.dout.x, y: -v.dout.y };
        const bendV = Math.acos(Math.max(-1, Math.min(1, v.din.x * v.dout.x + v.din.y * v.dout.y)));
        if (dd && bendV > (60 * Math.PI) / 180 && bendV < (115 * Math.PI) / 180) {
          const L = march(v.p, dd, maxCut + 0.5);
          if (L <= Math.min(maxCut, satinMax)) { v.used = true; cuts.push({ a: v.p, b: { x: v.p.x + dd.x * L, y: v.p.y + dd.y * L }, len: L, d: dd }); continue; }
        }
      }
      // Richtungsfächer im Inneren: von der Verlängerung der ankommenden Kante bis zur Verlängerung der abgehenden (rückwärts)
      const a0 = Math.atan2(v.din.y, v.din.x), a1 = Math.atan2(-v.dout.y, -v.dout.x);
      let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      let best = null;
      for (let k = 0; k <= 16; k++) {
        const an = a0 + (da * k) / 16, d = { x: Math.cos(an), y: Math.sin(an) };
        const L = march(v.p, d, maxCut + 0.5);
        if (L <= maxCut && (!best || L < best.len)) best = { a: v.p, b: { x: v.p.x + d.x * L, y: v.p.y + d.y * L }, len: L, d };
      }
      // spitze Innenecke (V, N, Knick): Gehrungsschnitt auf der Winkelhalbierenden zur gegenüberliegenden Außenecke
      const bend = Math.acos(Math.max(-1, Math.min(1, v.din.x * v.dout.x + v.din.y * v.dout.y)));
      if (bend > (100 * Math.PI) / 180) {
        const bd = { x: v.din.x - v.dout.x, y: v.din.y - v.dout.y }, bl = Math.hypot(bd.x, bd.y) || 1;
        let mit = null;
        const bu = { x: bd.x / bl, y: bd.y / bl }, ray = march(v.p, bu, maxCut * 1.8);
        const rayEnd = { x: v.p.x + bu.x * ray, y: v.p.y + bu.y * ray };
        // Richtungsänderung des Umrisses um einen Punkt (±1,1 mm): echte Spitze statt Stufe
        const tipTurn = (pt) => {
          let br = null, bi = -1, bdd = Infinity;
          for (const r of rsRings) r.forEach((q, i) => { const dd = G.dist(q, pt); if (dd < bdd) { bdd = dd; br = r; bi = i; } });
          if (!br || bdd > 0.3) return 0;
          const n = br.length, kk = Math.round(1.1 / 0.08);
          const a = br[(bi - kk + n) % n], a1 = br[(bi - kk + 2 + n) % n], b = br[(bi + kk) % n], b1 = br[(bi + kk - 2 + n) % n];
          const t1 = norm2(a1.x - a.x, a1.y - a.y), t2 = norm2(b.x - b1.x, b.y - b1.y);
          return Math.acos(Math.max(-1, Math.min(1, t1.x * t2.x + t1.y * t2.y)));
        };
        for (const q of convex) {
          if (G.dist(q, rayEnd) > Math.max(0.6, ray * 0.12)) continue; // Winkelhalbierende muss wirklich in der Außenecke ankommen
          const L = G.dist(v.p, q);
          if (L < 0.3 || L > maxCut * 1.15) continue;
          const dq = { x: (q.x - v.p.x) / L, y: (q.y - v.p.y) / L };
          if ((dq.x * bd.x + dq.y * bd.y) / bl < Math.cos((25 * Math.PI) / 180)) continue;
          if (!segIn(v.p, { x: v.p.x + (q.x - v.p.x) * 0.97, y: v.p.y + (q.y - v.p.y) * 0.97 })) continue;
          if (tipTurn(q) < (100 * Math.PI) / 180) continue;
          if (!mit || L < mit.len) mit = { a: v.p, b: q, len: L, d: dq, miter: true };
        }
        if (!mit && bend > (120 * Math.PI) / 180 && ray <= maxCut * 1.15) {
          // stumpfe/abgerundete Spitze: Richtungsänderung des Umrisses um das Strahlende messen
          if (tipTurn(rayEnd) > (70 * Math.PI) / 180) mit = { a: v.p, b: rayEnd, len: ray, d: bu, miter: true };
        }
        if (mit) { v.used = true; cuts.push(mit); continue; }
        // Gabel (Y, K): quer zur Winkelhalbierenden durch die Ecke schneiden -> Stamm und beide Arme getrennt
        const wAt = (f) => { const c = { x: v.p.x + bu.x * ray * f, y: v.p.y + bu.y * ray * f }, pu2 = { x: -bu.y, y: bu.x }; return march(c, pu2, maxCut) + march(c, { x: -pu2.x, y: -pu2.y }, maxCut); };
        const w5 = wAt(0.5), w8 = wAt(0.85);
        const w3 = wAt(0.3), w7 = wAt(0.7);
        if (bend > (115 * Math.PI) / 180 && w8 > w5 * 0.75 && ray > 2.2 * w5 && Math.max(w3, w5, w7) <= 1.35 * Math.min(w3, w5, w7)) {
          const pu = { x: -bu.y, y: bu.x }, nu = { x: bu.y, y: -bu.x };
          const l1 = march(v.p, pu, maxCut), l2 = march(v.p, nu, maxCut);
          if (l1 < maxCut && l2 < maxCut && l1 + l2 <= maxCut * 1.3 && Math.min(l1, l2) > 0.3) {
            v.used = true;
            cuts.push({ a: v.p, b: { x: v.p.x + pu.x * l1, y: v.p.y + pu.y * l1 }, len: l1, d: pu, miter: true });
            cuts.push({ a: v.p, b: { x: v.p.x + nu.x * l2, y: v.p.y + nu.y * l2 }, len: l2, d: nu, miter: true });
            continue;
          }
        }
      }
      if (!best) continue;
      // gegenüberliegende Innenecke in der Nähe des kürzesten Wegs -> genau dorthin schneiden
      let snap = null;
      for (const q of reflex) {
        if (q === v) continue;
        const L = G.dist(v.p, q.p);
        if (L < 0.2 || L > best.len * 1.18 + 0.15) continue;
        const dq = { x: (q.p.x - v.p.x) / L, y: (q.p.y - v.p.y) / L };
        if (dq.x * best.d.x + dq.y * best.d.y < Math.cos((30 * Math.PI) / 180)) continue;
        if (!segIn(v.p, q.p)) continue;
        if (!snap || L < snap.len) snap = { q, len: L };
      }
      const cc = snap ? { a: v.p, b: snap.q.p, len: snap.len, snap } : best;
      v.used = true;
      if (snap) snap.q.used = true;
      cuts.push(cc);
    }
    // 3) Teile: Schnitte als Trennlinien, Zusammenhangskomponenten (4er-Nachbarschaft)
    const sep = new Uint8Array(shape);
    for (const c of cuts) {
      const n = Math.ceil(G.dist(c.a, c.b) / (res * 0.4)) + 1;
      for (let k = 0; k <= n; k++) {
        const x = Math.floor((c.a.x + (c.b.x - c.a.x) * (k / n) - ox) / res), y = Math.floor((c.a.y + (c.b.y - c.a.y) * (k / n) - oy) / res);
        if (x >= 0 && y >= 0 && x < w && y < h) sep[y * w + x] = 0;
      }
    }
    const lab = new Int32Array(w * h).fill(-1);
    let nl = 0;
    const sizes = [];
    for (let i = 0; i < w * h; i++) {
      if (!sep[i] || lab[i] >= 0) continue;
      const st = [i]; lab[i] = nl; let cnt = 0;
      while (st.length) {
        const q = st.pop(); cnt++;
        const x = q % w, y = (q / w) | 0;
        if (x > 0 && sep[q - 1] && lab[q - 1] < 0) { lab[q - 1] = nl; st.push(q - 1); }
        if (x < w - 1 && sep[q + 1] && lab[q + 1] < 0) { lab[q + 1] = nl; st.push(q + 1); }
        if (y > 0 && sep[q - w] && lab[q - w] < 0) { lab[q - w] = nl; st.push(q - w); }
        if (y < h - 1 && sep[q + w] && lab[q + w] < 0) { lab[q + w] = nl; st.push(q + w); }
      }
      sizes.push(cnt); nl++;
    }
    // Schnittpixel und Splitter dem Nachbarn zuordnen
    const minPx = Math.max(4, Math.round((0.35 / res) ** 2));
    const grow = () => {
      let changed = true, guard = 0;
      while (changed && guard++ < 50) {
        changed = false;
        const nxt = lab.slice();
        for (let i = 0; i < w * h; i++) {
          if (!shape[i] || (lab[i] >= 0 && sizes[lab[i]] >= minPx)) continue;
          const x = i % w, y = (i / w) | 0;
          let best = -1;
          for (const j of [i - 1, i + 1, i - w, i + w]) {
            if (j < 0 || j >= w * h || (j === i - 1 && x === 0) || (j === i + 1 && x === w - 1)) continue;
            const l = lab[j];
            if (l >= 0 && sizes[l] >= minPx && (best < 0 || sizes[l] > sizes[best])) best = l;
          }
          if (best >= 0) { if (lab[i] >= 0) sizes[lab[i]]--; nxt[i] = best; sizes[best]++; changed = true; }
        }
        lab.set(nxt);
      }
    };
    grow();
    // 4) Teil-Statistik (Achse per Hauptkomponente, Formtreue des geraden Bandes)
    const stat = (ids) => {
      const set = new Set(ids);
      let n = 0, sx = 0, sy = 0;
      for (let i = 0; i < w * h; i++) if (set.has(lab[i])) { n++; sx += i % w; sy += (i / w) | 0; }
      if (!n) return null;
      const cx = sx / n, cy = sy / n;
      let xx = 0, yy = 0, xy = 0;
      for (let i = 0; i < w * h; i++) if (set.has(lab[i])) { const dx = (i % w) - cx, dy = ((i / w) | 0) - cy; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
      const ang = 0.5 * Math.atan2(2 * xy, xx - yy);
      const d = { x: Math.cos(ang), y: Math.sin(ang) }, nn = { x: -d.y, y: d.x };
      let t0 = Infinity, t1 = -Infinity, s0 = Infinity, s1 = -Infinity;
      for (let i = 0; i < w * h; i++) if (set.has(lab[i])) {
        const dx = (i % w) - cx, dy = ((i / w) | 0) - cy, t = dx * d.x + dy * d.y, s = dx * nn.x + dy * nn.y;
        if (t < t0) t0 = t; if (t > t1) t1 = t; if (s < s0) s0 = s; if (s > s1) s1 = s;
      }
      const len = (t1 - t0 + 1) * res, wid = (s1 - s0 + 1) * res;
      return { n, cx, cy, d, nn, t0, t1, s0, s1, len, wid, fill: n / ((t1 - t0 + 1) * (s1 - s0 + 1)) };
    };
    let groups = [];
    for (let l = 0; l < nl; l++) if (sizes[l] >= minPx) groups.push([l]);
    const adj = (ga, gb) => {
      const A = new Set(ga), B = new Set(gb);
      for (let i = 0; i < w * h; i++) {
        if (!A.has(lab[i])) continue;
        const x = i % w;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const j = i + dy * w + dx;
          if (j >= 0 && j < w * h && x + dx >= 0 && x + dx < w && B.has(lab[j])) return true;
        }
      }
      return false;
    };
    // Vereinen, solange die Vereinigung ein gerades, satin-taugliches Band bleibt
    const straightOK = (s) => s && s.fill >= 0.86 && Math.min(s.wid, s.len) <= satinMax;
    for (let guard = 0; guard < 60; guard++) {
      let best = null;
      for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
        if (!adj(groups[i], groups[j])) continue;
        const s = stat(groups[i].concat(groups[j]));
        if (!straightOK(s)) continue;
        const si = stat(groups[i]), sj = stat(groups[j]);
        // nur in Strichrichtung verlängern (nicht zwei parallele Striche nebeneinander)
        const along = Math.abs(si.d.x * sj.d.x + si.d.y * sj.d.y);
        const score = s.fill + (along > 0.9 ? 0.2 : 0) - Math.abs(s.wid - Math.max(Math.min(si.wid, si.len), Math.min(sj.wid, sj.len))) / satinMax;
        if (Math.min(s.wid, s.len) > Math.max(Math.min(si.wid, si.len), Math.min(sj.wid, sj.len)) * 1.25 + 0.2) continue;
        if (!best || score > best.score) best = { i, j, score };
      }
      if (!best) break;
      groups[best.i] = groups[best.i].concat(groups[best.j]);
      groups.splice(best.j, 1);
    }
    // 5) Säulen erzeugen: Teile über querliegende Schnitte zu durchgehenden Strichen verketten
    const columns = [], widths = [], pieces = [];
    const toMM = (x, y) => ({ x: ox + (x + 0.5) * res, y: oy + (y + 0.5) * res });
    const toPx = (p) => ({ x: (p.x - ox) / res - 0.5, y: (p.y - oy) / res - 0.5 });
    const overlapPx = (opts.overlap ?? 0.12) / res;
    const gOf = new Int32Array(nl).fill(-1);
    groups.forEach((gp, gi) => gp.forEach((l) => { gOf[l] = gi; }));
    const gAt = (x, y) => { const xi = Math.round(x), yi = Math.round(y); if (xi < 0 || yi < 0 || xi >= w || yi >= h) return -1; const l = lab[yi * w + xi]; return l >= 0 ? gOf[l] : -1; };
    const inShapePx = (x, y) => { const xi = Math.round(x), yi = Math.round(y); return xi >= 0 && yi >= 0 && xi < w && yi < h && shape[yi * w + xi] === 1; };
    const S = groups.map((gp) => stat(gp));
    // Stichrichtung eines Teils = quer zur langen Achse
    const stitchDir = (s) => (s.wid > s.len ? s.d : s.nn);
    const ambiguous = (s) => s.fill < 0.75 || Math.max(s.len, s.wid) < 1.6 * Math.min(s.len, s.wid);
    // Schnitte als Kanten zwischen Teilen
    const edges = [], bnd = groups.map(() => []), turnCuts = [];
    // erster Durchgang: wie viele Schnitte grenzen an jedes Teil (Endteil = nur einer)
    const nCut = groups.map(() => 0);
    for (const c of cuts) {
      if (c.miter) continue;
      const pa = toPx(c.a), pb = toPx(c.b), ux = pb.x - pa.x, uy = pb.y - pa.y, L = Math.hypot(ux, uy) || 1, nx = -uy / L, ny = ux / L;
      const seen = new Set();
      for (const sg of [1, -1]) { const g1 = gAt(pa.x + ux * 0.5 + nx * sg * 2.5, pa.y + uy * 0.5 + ny * sg * 2.5); if (g1 >= 0) seen.add(g1); }
      const big = (g1) => { const t = S[g1]; return t && Math.min(t.len, t.wid) >= 1.6 && Math.max(t.len, t.wid) >= 2.5; };
      if (seen.size === 2) { const [g1, g2] = [...seen]; if (big(g2)) nCut[g1]++; if (big(g1)) nCut[g2]++; }
    }
    for (const c of cuts) {
      const pa = toPx(c.a), pb = toPx(c.b);
      const ux = pb.x - pa.x, uy = pb.y - pa.y, L = Math.hypot(ux, uy) || 1;
      const nx = -uy / L, ny = ux / L;
      const cnt = new Map();
      for (const f of [0.3, 0.5, 0.7]) for (const sg of [1, -1]) {
        const g1 = gAt(pa.x + ux * f + nx * sg * 2.5, pa.y + uy * f + ny * sg * 2.5);
        if (g1 >= 0) cnt.set(g1 + ':' + sg, 1);
      }
      const L1 = [...cnt.keys()].filter((k) => k.endsWith(':1')).map((k) => +k.split(':')[0]);
      const L2 = [...cnt.keys()].filter((k) => k.endsWith(':-1')).map((k) => +k.split(':')[0]);
      if (L1.length !== 1 || L2.length !== 1 || L1[0] === L2[0]) continue;
      bnd[L1[0]].push(c); bnd[L2[0]].push(c);
      const u = { x: ux / L, y: uy / L };
      if (c.miter) continue; // Gehrung: beide Seiten enden an der Linie, keine Kette darüber
      // unklares Teil (Serife mit Schrägen) nur verketten, wenn die Stiche entlang des Schnitts nicht zu lang werden
      const extU = (s) => Math.abs(u.x * s.d.x + u.y * s.d.y) * s.len + Math.abs(u.x * s.nn.x + u.y * s.nn.y) * s.wid;
      const across = (gi) => { const s = S[gi]; if (!s) return false; if (ambiguous(s) && Math.max(s.len, s.wid) < 2 * Math.min(s.len, s.wid)) return nCut[gi] > 1 || extU(s) <= satinMax * 0.9; if (nCut[gi] <= 1 && extU(s) > satinMax * 0.9) return false; const sd = stitchDir(s); return Math.abs(sd.x * u.x + sd.y * u.y) > Math.cos((40 * Math.PI) / 180); };
      // Laufrichtung um die Ecke: der Strich läuft am Ende eines Teils in das nächste weiter (L-Fuß in die
      // Serife, B-Dach in den Bauch, S in einem Zug). Der Schnitt muss am Ende des länglichen Teils liegen;
      // ein kompaktes Teil (Serife) muss ganz auf dem Schnitt sitzen – T-Stöße (K-Stamm mitten unter der
      // Serife) bleiben getrennt.
      const endJoin = (gi) => {
        const s = S[gi]; if (!s) return false;
        let ax = s.d, lo = s.t0, hi = s.t1;
        if (s.wid > s.len) { ax = s.nn; lo = s.s0; hi = s.s1; }
        const Lmax = Math.max(s.len, s.wid), Lmin = Math.min(s.len, s.wid);
        if (Lmax >= 1.6 * Lmin) {
          const m = ((pa.x + pb.x) / 2 - s.cx) * ax.x + ((pa.y + pb.y) / 2 - s.cy) * ax.y, f = (m - lo) / Math.max(1, hi - lo);
          const fa = ((pa.x - s.cx) * ax.x + (pa.y - s.cy) * ax.y - lo) / Math.max(1, hi - lo), fb = ((pb.x - s.cx) * ax.x + (pb.y - s.cy) * ax.y - lo) / Math.max(1, hi - lo);
          // der Schnitt muss bis ans Ende reichen; steht der Balken über (Serife links vom L-/B-Stamm), ist es ein
          // Stoß und kein Weiterlaufen
          if (f < 0.35 && Math.min(fa, fb) <= 0.065) return true;
          if (f > 0.65 && Math.max(fa, fb) >= 0.935) return true;
        }
        return L * res >= 0.6 * extU(s);
      };
      if (!across(L1[0]) || !across(L2[0])) {
        // Säulen bleiben getrennt und werden nach dem Sticken an der Ecke zusammengesetzt (siehe joinTurns)
        const wMax = Math.max(...[L1[0], L2[0]].map((g1) => (S[g1] ? Math.min(S[g1].len, S[g1].wid) : 0)));
        const ej1 = endJoin(L1[0]), ej2 = endJoin(L2[0]);
        // stark gebogenes Stück (Bogen einer runden 2/3): immer versuchen, am Stück weiterzusticken
        const bent = (g1) => S[g1] && S[g1].fill < 0.55 && Math.max(S[g1].len, S[g1].wid) >= 4 * L * res;
        const curved = (g1) => S[g1] && S[g1].fill < 0.8 && Math.max(S[g1].len, S[g1].wid) >= 2.6 * L * res;
        // gebogenes Stück (runde 2): dessen Ende prüft joinTurns an der fertigen Säule
        if (L * res <= 1.3 * wMax && ((ej1 && ej2) || (ej1 && curved(L2[0])) || (ej2 && curved(L1[0])) || bent(L1[0]) || bent(L2[0]))) turnCuts.push({ a: c.a, b: c.b, g1: L1[0], g2: L2[0] });
        continue;
      }
      // nicht über einen Knick verketten (K: Arm und Bein sind eigene Säulen, wie beim Digitalisieren von Hand)
      {
        const s1 = S[L1[0]], s2 = S[L2[0]];
        const el = (t) => Math.max(t.len, t.wid) >= 1.6 * Math.min(t.len, t.wid) && t.fill >= 0.5;
        if (!opts.turnChain && s1 && s2 && el(s1) && el(s2)) { const a = stitchDir(s1), b = stitchDir(s2); if (Math.abs(a.x * b.x + a.y * b.y) < Math.cos((55 * Math.PI) / 180)) continue; }
      }
      edges.push({ a: c.a, b: c.b, g1: L1[0], g2: L2[0], mid: G.lerp(c.a, c.b, 0.5) });
    }
    // je Teil höchstens zwei Kanten (die am weitesten auseinanderliegenden = Durchgang)
    const deg = groups.map(() => []);
    edges.forEach((e, ei) => { deg[e.g1].push(ei); deg[e.g2].push(ei); });
    const active = new Set(edges.map((_, i) => i));
    deg.forEach((list) => {
      if (list.length <= 2) return;
      let best = null;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const d2 = G.dist(edges[list[i]].mid, edges[list[j]].mid); if (!best || d2 > best[2]) best = [list[i], list[j], d2]; }
      list.forEach((ei) => { if (ei !== best[0] && ei !== best[1]) active.delete(ei); });
    });
    // Kehre im Teil (Ein- und Ausgang am selben Ende eines länglichen Teils, z. B. Stamm mit Fußserifen): nicht hindurchketten
    deg.forEach((list0, gi) => {
      const list = list0.filter((ei) => active.has(ei));
      if (list.length !== 2) return;
      const s = S[gi]; if (!s) return;
      const Lmax = Math.max(s.len, s.wid), Lmin = Math.min(s.len, s.wid);
      if (Lmax < 1.5 * Lmin) return;
      if (G.dist(edges[list[0]].mid, edges[list[1]].mid) < 0.45 * Lmax) list.forEach((ei) => active.delete(ei));
    });
    const nbr = groups.map(() => []);
    for (const ei of active) { const e = edges[ei]; nbr[e.g1].push(ei); nbr[e.g2].push(ei); }
    // Ketten bilden
    const seen = new Uint8Array(groups.length);
    const chains = [];
    const walkFrom = (g0) => {
      const ch = [{ g: g0, e: null }]; seen[g0] = 1; let cur = g0, prevE = -1;
      for (;;) {
        const nx = nbr[cur].find((ei) => ei !== prevE && active.has(ei));
        if (nx === undefined) break;
        const e = edges[nx], ng = e.g1 === cur ? e.g2 : e.g1;
        if (seen[ng]) { if (ng === g0 && ch.length > 2) ch.closed = nx; break; }
        ch.push({ g: ng, e: nx }); seen[ng] = 1; prevE = nx; cur = ng;
      }
      return ch;
    };
    groups.forEach((_, gi) => { if (!seen[gi] && S[gi] && nbr[gi].length <= 1) chains.push(walkFrom(gi)); });
    groups.forEach((_, gi) => { if (!seen[gi] && S[gi]) chains.push(walkFrom(gi)); }); // Ringe
    // Querschnitt: von Punkt P in Richtung ±u innerhalb Teil gi (mit kleiner Überlappung in die Form)
    const scan = (P, u, gi, seek) => {
      const lim = (satinMax * 1.6) / res;
      if (seek && gAt(P.x, P.y) !== gi) {
        // Mittelpunkt liegt außerhalb (Spitze einer Gehrung): auf der Querlinie das Teil suchen
        let f = null;
        for (let t = 0.5; t < lim && !f; t += 0.5) for (const sg of [1, -1]) if (!f && gAt(P.x + u.x * sg * t, P.y + u.y * sg * t) === gi) f = { x: P.x + u.x * sg * t, y: P.y + u.y * sg * t };
        if (!f) return null;
        P = f;
      }
      const run = (sg) => { let t = 0; while (t < lim && gAt(P.x + u.x * sg * (t + 0.5), P.y + u.y * sg * (t + 0.5)) === gi) t += 0.5; return t; };
      if (gAt(P.x, P.y) !== gi) return null;
      let lo = run(-1), hi = run(1);
      for (let k = 0; k < overlapPx && inShapePx(P.x - u.x * (lo + 0.5), P.y - u.y * (lo + 0.5)) && gAt(P.x - u.x * (lo + 0.5), P.y - u.y * (lo + 0.5)) !== -1; k++) lo += 0.5;
      for (let k = 0; k < overlapPx && inShapePx(P.x + u.x * (hi + 0.5), P.y + u.y * (hi + 0.5)) && gAt(P.x + u.x * (hi + 0.5), P.y + u.y * (hi + 0.5)) !== -1; k++) hi += 0.5;
      if (lo + hi < 1) return null;
      return [toMM(P.x - u.x * (lo + 0.5), P.y - u.y * (lo + 0.5)), toMM(P.x + u.x * (hi + 0.5), P.y + u.y * (hi + 0.5))];
    };
    const norm = (v) => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
    // Teil g mit Stichen parallel zum Schnitt a–b abtasten, vom Schnitt weg (Laufrichtung weg vom Anschluss)
    const scanPar = (g, a, b) => {
      const s = S[g]; if (!s) return null;
      const pa = toPx(a), pb = toPx(b), u = norm({ x: pb.x - pa.x, y: pb.y - pa.y });
      let d = { x: -u.y, y: u.x };
      const m = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 };
      if ((s.cx - m.x) * d.x + (s.cy - m.y) * d.y < 0) d = { x: -d.x, y: -d.y };
      const out = []; let miss = 0;
      for (let t = 0.5; t < (satinMax * 2) / res && miss < 3; t += Math.max(1, Math.round(0.1 / res))) {
        const pr = scan({ x: m.x + d.x * t, y: m.y + d.y * t }, u, g, true);
        if (pr) { out.push(pr); miss = 0; } else if (out.length) miss++;
      }
      return out.length >= 2 ? out : null;
    };
    // Am Stück sticken: Säulen, deren Enden sich treffen (Mittellinien-Säulen eines runden 2, 3, E), zu einer
    // Säule verbinden – an der Stelle, wo sich die Enden am nächsten kommen, überlappende Stiche fallen weg
    const mergeEnds = (cols) => {
      const P = (c) => { const o = []; for (let i = 0; i + 1 < c.length; i += 2) o.push([c[i], c[i + 1]]); return o; };
      const mid = (r) => G.lerp(r[0], r[1], 0.5), wdt = (r) => G.dist(r[0], r[1]);
      let list = cols.map(P).filter((c) => c.length >= 2);
      for (let guard = 0; guard < 8; guard++) {
        let best = null;
        for (let x = 0; x < list.length; x++) for (let y = 0; y < list.length; y++) {
          if (x === y) continue;
          const A = list[x], B = list[y];
          // Ende von A gegen Anfang von B (Richtungen werden unten durch Umdrehen durchprobiert)
          for (const ra of [false, true]) for (const rb of [false, true]) {
            const AA = ra ? A.slice().reverse() : A, BB = rb ? B.slice().reverse() : B;
            const ka = Math.max(0, AA.length - 40), kb = Math.min(BB.length, 40);
            for (let i = ka; i < AA.length; i++) for (let j = 0; j < kb; j++) {
              const d = G.dist(mid(AA[i]), mid(BB[j])), w2 = Math.max(wdt(AA[i]), wdt(BB[j]));
              if (d > 0.6 * w2 + 0.1) continue;
              const ua = norm({ x: AA[i][1].x - AA[i][0].x, y: AA[i][1].y - AA[i][0].y }), ub = norm({ x: BB[j][1].x - BB[j][0].x, y: BB[j][1].y - BB[j][0].y });
              if (Math.abs(ua.x * ub.x + ua.y * ub.y) < Math.cos((60 * Math.PI) / 180)) continue;
              // nur echte Enden: was von A hinter i und von B vor j liegt, muss kurz sein
              const restA = AA.length - 1 - i, restB = j;
              // glatter Weiterlauf zählt: gleiche Stichrichtung, nah beieinander, echte Enden
              const score = d / w2 + 2 * (1 - Math.abs(ua.x * ub.x + ua.y * ub.y)) + 0.02 * (restA + restB);
              if (!best || score < best.score) best = { score, x, y, AA, BB, i, j };
            }
          }
        }
        if (!best) break;
        const m = best.AA.slice(0, best.i + 1).concat(best.BB.slice(best.j + 1));
        for (let k = 1; k < m.length; k++) { const p = m[k - 1], q = m[k]; if (G.dist(p[0], q[1]) + G.dist(p[1], q[0]) < G.dist(p[0], q[0]) + G.dist(p[1], q[1])) m[k] = [q[1], q[0]]; }
        list = list.filter((_, k) => k !== best.x && k !== best.y).concat([m]);
      }
      // kurze Stummel (Mittelarm einer runden 3): Stiche parallel zur Laufrichtung des Nachbarstrichs, also quer
      // zum Arm – sonst laufen sie längs und bilden einen Klumpen
      const cl = (c) => { let L = 0; for (let k = 1; k < c.length; k++) L += G.dist(mid(c[k - 1]), mid(c[k])); return L; };
      list = list.map((c, ci) => {
        const wMax = Math.max(...c.map(wdt));
        if (list.length < 2 || cl(c) >= 1.2 * wMax) return c;
        const cen = c.reduce((a2, r) => { const m2 = mid(r); return { x: a2.x + m2.x / c.length, y: a2.y + m2.y / c.length }; }, { x: 0, y: 0 });
        let bd = Infinity, v = null;
        list.forEach((o, oi) => { if (oi === ci) return; for (let k = 1; k < o.length; k++) { const d = G.dist(mid(o[k]), cen); if (d < bd) { bd = d; v = norm({ x: mid(o[k]).x - mid(o[k - 1]).x, y: mid(o[k]).y - mid(o[k - 1]).y }); } } });
        if (!v) return c;
        const poly = c.map((r) => r[0]).concat(c.map((r) => r[1]).reverse()), n2 = { x: -v.y, y: v.x };
        let lo = Infinity, hi = -Infinity; for (const q of poly) { const t2 = q.x * n2.x + q.y * n2.y; lo = Math.min(lo, t2); hi = Math.max(hi, t2); }
        const out = [];
        for (let t2 = lo + 0.05; t2 <= hi - 0.05; t2 += 0.1) {
          let a3 = Infinity, b3 = -Infinity;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const p0 = poly[j], p1 = poly[i], s0 = p0.x * n2.x + p0.y * n2.y - t2, s1 = p1.x * n2.x + p1.y * n2.y - t2;
            if ((s0 > 0) === (s1 > 0)) continue;
            const X = G.lerp(p0, p1, s0 / (s0 - s1)), u2 = X.x * v.x + X.y * v.y;
            a3 = Math.min(a3, u2); b3 = Math.max(b3, u2);
          }
          if (b3 - a3 < 0.15) continue;
          const base = { x: n2.x * t2, y: n2.y * t2 };
          out.push([{ x: base.x + v.x * a3, y: base.y + v.y * a3 }, { x: base.x + v.x * b3, y: base.y + v.y * b3 }]);
        }
        return out.length >= 2 ? out : c;
      });
      return list.map((c) => c.flatMap((r) => [{ ...r[0], c: false }, { ...r[1], c: false }]));
    };
    // Fächer um Punkt P (mm) durch Teil g: Strahlen ab Richtung dir0, drehend zum Teil hin, bis sie es verlassen –
    // die Stiche drehen um die Innenecke wie beim Schreiben (S-Endserife in den Fuß)
    const fanFrom = (g, P, dir0) => {
      const s = S[g]; if (!s) return null;
      const pp = toPx(P), c = { x: s.cx - pp.x, y: s.cy - pp.y };
      const a0 = Math.atan2(dir0.y, dir0.x);
      const sg = Math.sign(Math.cos(a0) * c.y - Math.sin(a0) * c.x) || 1;
      const out = []; let miss = 0;
      for (let k = 0; k <= 120; k++) {
        const an = a0 + sg * k * (Math.PI / 90), u = { x: Math.cos(an), y: Math.sin(an) };
        let t = 1, inside = false, last = 0;
        for (; t < (satinMax * 1.6) / res; t += 0.5) { const q = gAt(pp.x + u.x * t, pp.y + u.y * t); if (q === g) { inside = true; last = t; } else if (inside) break; }
        if (!inside || last * res < 0.3) { if (out.length && ++miss > 12) break; continue; }
        miss = 0;
        out.push([toMM(pp.x + u.x * last, pp.y + u.y * last), P]);
      }
      return out.length >= 3 ? out : null;
    };
    const thinPairs = (pairs) => {
      if (pairs.length < 3) return pairs;
      const tpar = [0];
      for (let i = 1; i < pairs.length; i++) tpar.push(tpar[i - 1] + G.dist(G.lerp(pairs[i - 1][0], pairs[i - 1][1], 0.5), G.lerp(pairs[i][0], pairs[i][1], 0.5)) + 1e-6);
      const keep = new Array(pairs.length).fill(false); keep[0] = keep[pairs.length - 1] = true;
      pairs.forEach((p, i) => { if (p.fixed) keep[i] = true; });
      const rdp = (i0, i1) => {
        if (i1 <= i0 + 1) return;
        let bi = -1, bd = 0.04;
        for (let i = i0 + 1; i < i1; i++) {
          const f = (tpar[i] - tpar[i0]) / (tpar[i1] - tpar[i0]);
          for (const k of [0, 1]) {
            const ex = pairs[i0][k].x + (pairs[i1][k].x - pairs[i0][k].x) * f, ey = pairs[i0][k].y + (pairs[i1][k].y - pairs[i0][k].y) * f;
            const dd = Math.hypot(pairs[i][k].x - ex, pairs[i][k].y - ey);
            if (dd > bd) { bd = dd; bi = i; }
          }
        }
        if (bi < 0) return;
        keep[bi] = true; rdp(i0, bi); rdp(bi, i1);
      };
      const fx = keep.map((k, i) => (k ? i : -1)).filter((i) => i >= 0);
      for (let k = 1; k < fx.length; k++) rdp(fx[k - 1], fx[k]);
      return pairs.filter((_, i) => keep[i]);
    };
    // Stichrichtung eines Teils: gleichmäßige, kurze Stiche (Parallelogramm/Keil: quer zu den langen Kanten)
    const bestDir = (gi, s) => {
            const px = []; for (let i = 0; i < w * h; i++) if (lab[i] >= 0 && gOf[lab[i]] === gi) px.push([(i % w) - s.cx, ((i / w) | 0) - s.cy]);
      let bestA = null;
      // Richtung der längsten geraden Außenkante (Serife/Fuß: Unterkante) als Kandidat
      let edgeAn = null;
      if (HW.scan) {
        const f = new Float32Array(w * h); for (let i = 0; i < w * h; i++) if (lab[i] >= 0 && gOf[lab[i]] === gi) f[i] = 1;
        const rs = HW.scan.contours(f, w, h, 0.5);
        if (rs.length) {
          let r = rs.sort((a, b) => Math.abs(G.signedArea(b)) - Math.abs(G.signedArea(a)))[0];
          r = G.rdp(r.concat([r[0]]), Math.max(1, 0.12 / res));
          let bl = 0; for (let i = 1; i < r.length; i++) { const L = G.dist(r[i - 1], r[i]); if (L > bl) { bl = L; edgeAn = Math.atan2(r[i].y - r[i - 1].y, r[i].x - r[i - 1].x) + Math.PI / 2; } }
          if (bl * res < 1.5) edgeAn = null;
        }
      }
      const angs = []; for (let k = 0; k < 36; k++) angs.push((k * Math.PI) / 36);
      if (edgeAn !== null) angs.push(((edgeAn % Math.PI) + Math.PI) % Math.PI);
      let edgeA = null;
      for (const an of angs) {
        const ux = Math.cos(an), uy = Math.sin(an);
        let lo = Infinity, hi = -Infinity, tlo = Infinity, thi = -Infinity;
        const bn = new Map();
        for (const [x, y] of px) {
          const v = x * ux + y * uy, t = -x * uy + y * ux; if (v < lo) lo = v; if (v > hi) hi = v; if (t < tlo) tlo = t; if (t > thi) thi = t;
          const tb = Math.round(t), b = bn.get(tb); if (!b) bn.set(tb, [v, v]); else { if (v < b[0]) b[0] = v; if (v > b[1]) b[1] = v; }
        }
        // Kosten: mittlere Stichlänge + Ungleichmäßigkeit (Parallelogramm: quer zu den langen Kanten)
        let sm = 0, sq = 0, nb = 0; for (const [a, b] of bn.values()) { const L = b - a; sm += L; sq += L * L; nb++; }
        const mean = sm / (nb || 1), sd = Math.sqrt(Math.max(0, sq / (nb || 1) - mean * mean));
        const cost = mean + 1.5 * sd;
        const cand = { cost, wd: hi - lo, u: { x: ux, y: uy }, d: { x: -uy, y: ux }, t0: tlo, t1: thi };
        if (an === angs[36]) edgeA = cand;
        if (!bestA || cost < bestA.cost) bestA = cand;
      }
      if (edgeA && edgeA.cost <= bestA.cost * 1.6) return edgeA;
      return bestA;
    };
    // Stiche eines Teils in Richtung u: Pixel in Streifen quer dazu einteilen, je Streifen ein Stich (auch für Keile)
    const binPairs = (gi, u) => {
      const d = { x: -u.y, y: u.x }, stp = Math.max(1, Math.round(0.1 / res)), bins = new Map();
      for (let i = 0; i < w * h; i++) {
        if (lab[i] < 0 || gOf[lab[i]] !== gi) continue;
        const x = i % w, y = (i / w) | 0, t = Math.round((x * d.x + y * d.y) / stp), v = x * u.x + y * u.y;
        const b = bins.get(t); if (!b) bins.set(t, [v, v, 1]); else { if (v < b[0]) b[0] = v; if (v > b[1]) b[1] = v; b[2]++; }
      }
      const ts = [...bins.keys()].sort((a, b) => a - b);
      let solid = 0; const pr = [];
      for (const t of ts) {
        const [lo, hi, n] = bins.get(t), span = (hi - lo + 1) * stp;
        if (n >= span * 0.85) solid++;
        const tt = t * stp, P = (v) => toMM(d.x * tt + u.x * v, d.y * tt + u.y * v);
        pr.push([P(lo - 0.5), P(hi + 0.5)]);
      }
      return { pairs: pr, ok: ts.length >= 2 && solid >= ts.length * 0.93 };
    };
    // Einfacher Strich ohne Innenecken (S, C, 2, J): Umriss in zwei Schienen teilen -> eine durchgehende Säule
    let simpleCol = null;
    if (!cuts.length && rings.length === 1) {
      const R = G.resample(rings[0].concat([rings[0][0]]), 0.1, 1e5).slice(0, -1), n = R.length;
      const dtw = (A, B, full) => {
        const na = A.length, nb = B.length, D = new Float64Array(na * nb), Pp = new Uint8Array(na * nb);
        for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) {
          const c = G.dist(A[i], B[j]); if (!i && !j) { D[0] = c; continue; }
          let b = Infinity, bp = 0;
          if (i && j && D[(i - 1) * nb + j - 1] < b) { b = D[(i - 1) * nb + j - 1]; bp = 0; }
          if (i && D[(i - 1) * nb + j] < b) { b = D[(i - 1) * nb + j]; bp = 1; }
          if (j && D[i * nb + j - 1] < b) { b = D[i * nb + j - 1]; bp = 2; }
          D[i * nb + j] = b + c; Pp[i * nb + j] = bp;
        }
        if (!full) return D[na * nb - 1] / (na + nb);
        const out = []; let i = na - 1, j = nb - 1;
        for (;;) { out.push([A[i], B[j]]); if (!i && !j) break; const bp = Pp[i * nb + j]; if (bp === 0) { i--; j--; } else if (bp === 1) i--; else j--; }
        return out.reverse();
      };
      const arcF = (i, j) => { const o = []; for (let k = i; ; k = (k + 1) % n) { o.push(R[k]); if (k === j) break; } return o; };
      const arcB = (i, j) => { const o = []; for (let k = i; ; k = (k - 1 + n) % n) { o.push(R[k]); if (k === j) break; } return o; };
      const sub = (pl, m) => { const o = []; for (let k = 0; k < m; k++) o.push(pl[Math.round((k * (pl.length - 1)) / (m - 1))]); return o; };
      const step = Math.max(1, Math.floor(n / 70));
      let best = null;
      if (n >= 20) for (let i = 0; i < n; i += step) for (let j = i + step; j < n; j += step) {
        const a = arcF(i, j), b = arcB(i, j), ra = a.length / b.length;
        if (ra < 0.45 || ra > 2.2) continue;
        const c = dtw(sub(a, 28), sub(b, 28), false);
        if (!best || c < best.c) best = { c, i, j };
      }
      if (best) {
        let pr = dtw(arcF(best.i, best.j), arcB(best.i, best.j), true);
        // Fächer an den Enden abnehmen (die Verlängerung deckt die Kappe gerade ab)
        const L = pr.map((q) => G.dist(q[0], q[1])), med = L.slice().sort((a, b) => a - b)[Math.floor(L.length / 2)];
        let a0 = 0, a1 = pr.length - 1; while (a0 < a1 && L[a0] < med * 0.6) a0++; while (a1 > a0 && L[a1] < med * 0.6) a1--;
        pr = pr.slice(a0, a1 + 1);
        const inside = pr.filter((q) => inS(G.lerp(q[0], q[1], 0.5)) && inS(G.lerp(q[0], q[1], 0.25)) && inS(G.lerp(q[0], q[1], 0.75))).length;
        const wmx = Math.max(...pr.map((q) => G.dist(q[0], q[1])));
        if (pr.length >= 4 && inside >= pr.length * 0.97 && wmx <= satinMax) {
          const th = thinPairs(pr), col = [];
          th.forEach((q) => { col.push({ ...q[0], c: false }, { ...q[1], c: false }); widths.push(G.dist(q[0], q[1])); });
          simpleCol = col;
        }
      }
    }
    if (simpleCol) { columns.push(simpleCol); pieces.push({ straight: false, len: 0, wid: 0, fill: 0 }); }
    for (const ch of (simpleCol ? [] : chains)) {
      const gs = ch.map((c) => c.g);
      gs.forEach((gi) => { const s = S[gi]; pieces.push({ straight: s.fill >= 0.8, len: Math.max(s.len, s.wid), wid: Math.min(s.len, s.wid), fill: s.fill }); });
      // Kanten der Kette orientieren: Seite a links der Laufrichtung
      const cutsIn = [];
      for (let k = 1; k < ch.length; k++) {
        const e = edges[ch[k].e];
        const cA = { x: S[ch[k - 1].g].cx, y: S[ch[k - 1].g].cy }, cB = { x: S[ch[k].g].cx, y: S[ch[k].g].cy };
        let a = toPx(e.a), b = toPx(e.b);
        if (!cutsIn.length) {
          const tx = cB.x - cA.x, ty = cB.y - cA.y;
          if (tx * (b.y - a.y) - ty * (b.x - a.x) < 0) [a, b] = [b, a];
        } else {
          // Schienen durchgehend: a an a, b an b (kürzere Zuordnung)
          const pv = cutsIn[cutsIn.length - 1];
          if (Math.hypot(pv.a.x - a.x, pv.a.y - a.y) + Math.hypot(pv.b.x - b.x, pv.b.y - b.y) > Math.hypot(pv.a.x - b.x, pv.a.y - b.y) + Math.hypot(pv.b.x - a.x, pv.b.y - a.y)) [a, b] = [b, a];
        }
        cutsIn.push({ a, b, u: norm({ x: b.x - a.x, y: b.y - a.y }), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } });
      }
      // Umriss eines Teils (mm), Ecken erhalten
      const ringOf = (gi) => {
        if (!HW.scan) return null;
        const f = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) if (lab[i] >= 0 && gOf[lab[i]] === gi) f[i] = 1;
        const rs = HW.scan.contours(f, w, h, 0.5);
        if (!rs.length) return null;
        let r = rs.map((q) => q.map((p) => ({ x: ox + p.x * res, y: oy + p.y * res }))).sort((a, b) => Math.abs(G.signedArea(b)) - Math.abs(G.signedArea(a)))[0];
        r = G.rdp(r.concat([r[0]]), Math.max(0.03, res * 0.9)).slice(0, -1);
        return r.length >= 3 ? r : null;
      };
      const nearCut = (p, c) => G.distToSeg(p, c.A, c.B).d <= Math.max(res * 1.6, 0.07);
      // Lauf der Umrisspunkte, die auf einem Schnitt liegen; liefert Index nach dem Lauf und vor dem Lauf
      const runOf = (r, c) => {
        const n = r.length, on = r.map((p) => nearCut(p, c));
        if (!on.some(Boolean) || on.every(Boolean)) return null;
        let s = -1;
        for (let i = 0; i < n; i++) if (on[i] && !on[(i - 1 + n) % n]) { s = i; break; }
        if (s < 0) return null;
        let e = s; while (on[(e + 1) % n] && (e + 1) % n !== s) e = (e + 1) % n;
        return { first: s, last: e, after: (e + 1) % n, before: (s - 1 + n) % n };
      };
      const arc = (r, from, to) => { const out = []; let i = from; for (let g2 = 0; g2 <= r.length; g2++) { out.push(r[i]); if (i === to) break; i = (i + 1) % r.length; } return out; };
      const fracs = (pl) => { const L = G.polyLength(pl) || 1, out = [0]; let acc = 0; for (let i = 1; i < pl.length; i++) { acc += G.dist(pl[i - 1], pl[i]); out.push(acc / L); } return out; };
      const atF = (pl, f) => G.pointAt(pl, f * G.polyLength(pl));
      // Schienen paaren: monotone Zuordnung mit kürzesten Stichen (DTW) statt Bogenlängen-Anteilen,
      // sonst laufen die Stiche bei ungleich langen Seiten (Außen-/Innenkante) schräg auseinander
      const railPairs = (RA, RB) => {
        const rs = (pl) => { const L = G.polyLength(pl); if (L < 1e-6) return [pl[0]]; const n = Math.max(2, Math.ceil(L / 0.08) + 1), out = []; for (let i = 0; i < n; i++) out.push(G.pointAt(pl, (L * i) / (n - 1))); return out; };
        const A = rs(RA), B = rs(RB), n = A.length, m = B.length;
        const D = new Float64Array(n * m), P = new Uint8Array(n * m);
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
          const c = G.dist(A[i], B[j]);
          if (!i && !j) { D[0] = c; continue; }
          let best = Infinity, bp = 0;
          if (i && j && D[(i - 1) * m + j - 1] < best) { best = D[(i - 1) * m + j - 1]; bp = 0; }
          if (i && D[(i - 1) * m + j] < best) { best = D[(i - 1) * m + j]; bp = 1; }
          if (j && D[i * m + j - 1] < best) { best = D[i * m + j - 1]; bp = 2; }
          D[i * m + j] = best + c; P[i * m + j] = bp;
        }
        const out = []; let i = n - 1, j = m - 1;
        for (;;) { out.push([A[i], B[j]]); if (!i && !j) break; const bp = P[i * m + j]; if (bp === 0) { i--; j--; } else if (bp === 1) i--; else j--; }
        return out.reverse();
      };
      // Eckstück zwischen zwei Schnitten, die sich in der Innenecke treffen (O, C, D, U mit abgeschrägter
      // Ecke): Gehrung statt Fächer. Die Diagonale von der Innenecke zur Außenecke teilt das Stück; bis dorthin
      // bleiben die Stiche parallel zum ankommenden Schnitt, danach parallel zum abgehenden.
      const miterPairs = (RA, RB, E, X) => {
        const la = G.polyLength(RA), lb = G.polyLength(RB);
        if (Math.min(la, lb) > 0.35 || Math.max(la, lb) < 1) return null;
        const aIsP = la <= lb, Q = aIsP ? RB : RA, Pr = aIsP ? RA : RB;
        const P = G.lerp(Pr[0], Pr[Pr.length - 1], 0.5);
        const Ef = aIsP ? E.B : E.A, Xf = aIsP ? X.B : X.A;
        const dE = norm({ x: Ef.x - P.x, y: Ef.y - P.y }), dX = norm({ x: Xf.x - P.x, y: Xf.y - P.y });
        const cosEX = dE.x * dX.x + dE.y * dX.y;
        if (cosEX > Math.cos((50 * Math.PI) / 180) || cosEX < Math.cos((130 * Math.PI) / 180)) return null;
        const bi = norm({ x: dE.x + dX.x, y: dE.y + dX.y });
        let iM = -1, bd = -2;
        for (let i = 1; i < Q.length - 1; i++) { const u = norm({ x: Q[i].x - P.x, y: Q[i].y - P.y }), d = u.x * bi.x + u.y * bi.y; if (d > bd) { bd = d; iM = i; } }
        if (iM < 0 || bd < Math.cos((25 * Math.PI) / 180)) return null;
        const M = Q[iM];
        // Schnitt der Geraden a + s*d mit der Strecke P–M -> Punkt oder null
        const onPM = (a, d) => {
          const ex = M.x - P.x, ey = M.y - P.y, den = d.x * ey - d.y * ex;
          if (Math.abs(den) < 1e-9) return null;
          const u = ((P.x - a.x) * d.y - (P.y - a.y) * d.x) / -den;
          return u >= -0.05 && u <= 1.05 ? { x: P.x + ex * u, y: P.y + ey * u } : null;
        };
        const rs = (pl) => { const L = G.polyLength(pl), n = Math.max(2, Math.ceil(L / 0.08) + 1), o = []; for (let i = 0; i < n; i++) o.push(G.pointAt(pl, (L * i) / (n - 1))); return o; };
        const out = [];
        const half = (pl, d) => { for (const a of rs(pl)) { const b = onPM(a, d); if (!b) return false; out.push(aIsP ? [b, a] : [a, b]); } return true; };
        if (!half(Q.slice(0, iM + 1), dE)) return null;
        out.pop();
        if (!half(Q.slice(iM), dX)) return null;
        if (Math.max(...out.map((q) => G.dist(q[0], q[1]))) > satinMax) return null;
        return out;
      };
      // Punkt p in Ring r einsetzen (an der nächsten Kante), liefert neuen Ring und Index
      const insertPt = (r, p) => {
        let bi = 0, bd = Infinity, bt = 0;
        for (let i = 0; i < r.length; i++) { const q = G.distToSeg(p, r[i], r[(i + 1) % r.length]); if (q.d < bd) { bd = q.d; bi = i; bt = q.t; } }
        const out = r.slice();
        if (bt < 1e-6 && G.dist(r[bi], p) < res * 2) { out[bi] = { x: p.x, y: p.y, sp: 1 }; return out; }
        if (bt > 1 - 1e-6 && G.dist(r[(bi + 1) % r.length], p) < res * 2) { out[(bi + 1) % r.length] = { x: p.x, y: p.y, sp: 1 }; return out; }
        out.splice(bi + 1, 0, { x: p.x, y: p.y, sp: 1 });
        return out;
      };
      // Weg im Ring von Punkt-Objekt pa zu pb in Richtung dir (+1/-1)
      const pathDir = (r, ia, ib, dir) => { const out = []; let i = ia; for (let g2 = 0; g2 <= r.length; g2++) { out.push(r[i]); if (i === ib) return out; i = (i + dir + r.length) % r.length; } return null; };
      // Weg von ia zu ib, der ic NICHT berührt
      const pathAvoid = (r, ia, ib, ic) => { for (const dir of [1, -1]) { const pth = pathDir(r, ia, ib, dir); if (pth && !pth.includes(r[ic])) return pth; } return null; };
      const cutMM = (c) => ({ A: toMM(c.a.x, c.a.y), B: toMM(c.b.x, c.b.y) });
      // Endteil: Schnitt c (A,B) -> Schienen bis zum freien Ende
      const endRails = (gi, c) => {
        let r = ringOf(gi); if (!r) return null;
        r = insertPt(r, c.A); const pA = r.find((q) => q.sp); r = insertPt(r, c.B);
        const iA = r.indexOf(pA), iB = r.findIndex((q) => q.sp && q !== pA);
        if (iA < 0 || iB < 0) return null;
        // Eckstück am Kettenende, dessen zweiter Schnitt (zum Nachbarstrich) in derselben Innenecke beginnt -> Gehrung
        const cm = G.lerp(c.A, c.B, 0.5);
        for (const D of bnd[gi] || []) {
          if (G.dist(G.lerp(D.a, D.b, 0.5), cm) < 0.3) continue;
          const pairsD = [[c.A, D.a], [c.A, D.b], [c.B, D.a], [c.B, D.b]].map(([p, q]) => [p, q, G.dist(p, q)]).sort((x, y) => x[2] - y[2]);
          if (pairsD[0][2] > 0.3) {
            // zweiter Schnitt getrennt (abgeschrägte Innenecke): Stiche drehen von Schnitt zu Schnitt statt Fächer
            const uc = norm({ x: c.B.x - c.A.x, y: c.B.y - c.A.y }), ud = norm({ x: D.b.x - D.a.x, y: D.b.y - D.a.y });
            if (Math.abs(uc.x * ud.x + uc.y * ud.y) < Math.cos((60 * Math.PI) / 180)) continue; // rechtwinklig (Serife über dem Stamm): nicht drehen
            const lc = G.dist(c.A, c.B), ld = G.dist(D.a, D.b);
            if (Math.max(lc, ld) > 1.4 * Math.min(lc, ld)) continue; // zweiter Schnitt längs am Strich entlang (N-Stamm), nicht quer
            const pr = midRails(gi, { A: c.A, B: c.B }, { A: D.a, B: D.b }, true);
            if (pr && pr.length >= 3 && Math.max(...pr.map((q) => G.dist(q[0], q[1]))) <= satinMax) return pr;
            continue;
          }
          const pIsA = pairsD[0][0] === c.A, Dn = pairsD[0][1], Df = Dn === D.a ? D.b : D.a;
          let r2 = ringOf(gi); if (!r2) break;
          for (const q of [c.A, c.B, Dn, Df]) r2 = insertPt(r2, q);
          const ix = (P) => { let bi = -1, bd = Infinity; r2.forEach((q, i) => { if (q.sp) { const d2 = G.dist(q, P); if (d2 < bd) { bd = d2; bi = i; } } }); return bi; };
          const iCf = ix(pIsA ? c.B : c.A), iDf = ix(Df), iP = ix(pIsA ? c.A : c.B);
          if (new Set([iCf, iDf, iP]).size < 3) break;
          const Qm = pathAvoid(r2, iCf, iDf, iP);
          if (!Qm) break;
          const Pp = pIsA ? c.A : c.B, Pr = [Pp, Dn];
          const mp = pIsA ? miterPairs(Pr, Qm, c, { A: Dn, B: Df }) : miterPairs(Qm, Pr, c, { A: Df, B: Dn });
          if (mp) return mp;
          break;
        }
        // Q: von A weg (nicht über B) einmal herum bis B
        let Q = null;
        for (const dir of [1, -1]) { const pth = pathDir(r, iA, iB, dir); if (pth && pth.length >= 3 && (!Q || G.polyLength(pth) > G.polyLength(Q))) Q = pth; }
        if (!Q) return null;
        const u = norm({ x: c.B.x - c.A.x, y: c.B.y - c.A.y });
        const dl = Q.map((p) => Math.abs((p.x - c.A.x) * u.y - (p.y - c.A.y) * u.x));
        let k = 1; for (let i = 1; i < Q.length - 1; i++) if (dl[i] > dl[k]) k = i;
        let k1 = k, k2 = k;
        const segOK = (i, j) => { if (i < 1 || j > Q.length - 2) return false; const sx = Q[j].x - Q[i].x, sy = Q[j].y - Q[i].y, sl = Math.hypot(sx, sy) || 1; return dl[i] > dl[k] * 0.8 && dl[j] > dl[k] * 0.8 && Math.abs((sx * u.x + sy * u.y) / sl) > 0.55; };
        if (segOK(k, k + 1) && (!segOK(k - 1, k) || dl[k + 1] >= dl[k - 1])) k2 = k + 1; else if (segOK(k - 1, k)) k1 = k - 1;
        const RA = Q.slice(0, k1 + 1), RB = Q.slice(k2).reverse();
        return railPairs(RA, RB);
      };
      const cutPair = (c) => { const pr = [c.A, c.B]; pr.fixed = true; return pr; };
      // Mittelteil zwischen zwei Schnitten E und X: Schienen entlang der Seiten, Stiche drehen von Schnitt zu Schnitt
      // gleichmäßig drehende Stiche: beide Schienen nach Bogenlänge anteilig koppeln (Eckstück mit kurzer Innenkante
      // fächert sonst an der Innenecke auf)
      const railPairsProp = (RA, RB) => {
        const la = G.polyLength(RA), lb = G.polyLength(RB), n = Math.max(2, Math.ceil(Math.max(la, lb) / 0.08) + 1), out = [];
        for (let i = 0; i < n; i++) out.push([G.pointAt(RA, (la * i) / (n - 1)), G.pointAt(RB, (lb * i) / (n - 1))]);
        return out;
      };
      const midRails = (gi, E, X, prop) => {
        let r = ringOf(gi);
        if (r) { for (const q of [E.A, E.B, X.A, X.B]) r = insertPt(r, q); }
        const sp = r ? r.filter((q) => q.sp) : [];
        const idx = (P) => { let bi = -1, bd = Infinity; r.forEach((q, i) => { if (q.sp) { const d2 = G.dist(q, P); if (d2 < bd) { bd = d2; bi = i; } } }); return bi; };
        const iEA = r ? idx(E.A) : -1, iEB = r ? idx(E.B) : -1;
        let iXA = r ? idx(X.A) : -1, iXB = r ? idx(X.B) : -1;
        if (!r || sp.length < 3 || new Set([iEA, iEB, iXA, iXB]).size < 4) return null;
        let RA = null, RB = null;
        for (const dir of [1, -1]) {
          const pth = []; let i = iEA, hit = -1;
          for (let g2 = 0; g2 <= r.length; g2++) { pth.push(r[i]); if (i !== iEA && (i === iEB)) break; if (i === iXA || i === iXB) { hit = i; break; } i = (i + dir + r.length) % r.length; }
          if (hit >= 0) { if (hit === iXB) { const t = X.A; X.A = X.B; X.B = t; const ti = iXA; iXA = iXB; iXB = ti; } RA = pth; break; }
        }
        if (RA) RB = pathAvoid(r, iEB, iXB, iEA);
        if (!RA || !RB) return null;
        return prop ? railPairsProp(RA, RB) : railPairs(RA, RB);
      };
      let pairs = [];
      if (ch.length === 1) {
        // einzelnes Teil: gerade -> quer zur Achse; sonst Mittellinien-Säule
        const gi = gs[0], s = S[gi];
        const small = Math.max(s.len, s.wid) <= satinMax * 1.2;
        // Strichstück zwischen genau zwei Schnitten (K-Bein zwischen Arm und Fuß): von Schnitt zu Schnitt
        const ax = s.wid > s.len ? s.nn : s.d, Lax = Math.max(s.len, s.wid);
        const endsOpp = bnd[gi].length === 2 && (() => {
          const [c1, c2] = bnd[gi], m1 = G.lerp(c1.a, c1.b, 0.5), m2 = G.lerp(c2.a, c2.b, 0.5);
          const cr = (c) => { const u = norm2(c.b.x - c.a.x, c.b.y - c.a.y); return Math.abs(u.x * ax.x + u.y * ax.y) < Math.cos((35 * Math.PI) / 180); };
          return Math.abs((m2.x - m1.x) * ax.x + (m2.y - m1.y) * ax.y) >= 0.6 * Lax && cr(c1) && cr(c2);
        })();
        // gerader Strich mit schrägen Enden (Stamm eines O/D an abgeschrägter Ecke): Gehrung – Stiche bleiben
        // quer zum Strich und enden an der Schräge, statt sich zur Schräge hin aufzufächern
        const oblique = endsOpp && s.fill >= 0.86 && bnd[gi].some((c) => { const u = norm2(c.b.x - c.a.x, c.b.y - c.a.y); return Math.abs(u.x * ax.x + u.y * ax.y) > Math.sin((20 * Math.PI) / 180); });
        if (endsOpp && !oblique && Lax >= 1.5 * Math.min(s.len, s.wid)) {
          const E = { A: bnd[gi][0].a, B: bnd[gi][0].b }, X = { A: bnd[gi][1].a, B: bnd[gi][1].b };
          const pr = midRails(gi, E, X, s.fill < 0.86);
          if (pr && pr.length >= 3 && Math.max(...pr.map((q) => G.dist(q[0], q[1]))) <= satinMax) pairs = [cutPair(E)].concat(pr.slice(1, -1), [cutPair(X)]);
        }
        const squat = Lax < 1.5 * Math.min(s.len, s.wid);
        const longCuts = bnd[gi].length === 2 && (G.dist(bnd[gi][0].a, bnd[gi][0].b) + G.dist(bnd[gi][1].a, bnd[gi][1].b)) / 2 >= 0.75 * Lax;
        if (!pairs.length && (squat || longCuts) && bnd[gi].length === 2) {
          // kurzes Stück zwischen zwei Strichen (A-Querbalken im Æ): Stiche laufen wie die Nachbarstriche und
          // drehen von einem Schnitt zum anderen
          const [c1, c2] = bnd[gi], u1 = norm2(c1.b.x - c1.a.x, c1.b.y - c1.a.y), u2 = norm2(c2.b.x - c2.a.x, c2.b.y - c2.a.y);
          const sep = G.dist(G.lerp(c1.a, c1.b, 0.5), G.lerp(c2.a, c2.b, 0.5));
          if (Math.abs(u1.x * u2.x + u1.y * u2.y) > Math.cos((40 * Math.PI) / 180) && sep >= 0.3 * (G.dist(c1.a, c1.b) + G.dist(c2.a, c2.b)) / 2) {
            const E = { A: c1.a, B: c1.b }, X = { A: c2.a, B: c2.b };
            const pr = midRails(gi, E, X, true);
            if (pr && pr.length >= 3 && Math.max(...pr.map((q) => G.dist(q[0], q[1]))) <= satinMax) pairs = [cutPair(E)].concat(pr.slice(1, -1), [cutPair(X)]);
          }
        }
        if (!pairs.length && squat && bnd[gi].length === 1) {
          // kurzer Arm, der ganz am Strich ansetzt (E-Mittelarm): Stiche parallel zum Anschluss, also quer zum Arm
          const c = bnd[gi][0], cu2 = norm2(c.b.x - c.a.x, c.b.y - c.a.y);
          const ext = Math.abs(cu2.x * s.d.x + cu2.y * s.d.y) * s.len + Math.abs(cu2.x * s.nn.x + cu2.y * s.nn.y) * s.wid;
          if (G.dist(c.a, c.b) >= 0.7 * ext) { const sp = scanPar(gi, c.a, c.b); if (sp) pairs = sp; }
        }
        if (pairs.length) { /* fertig */ } else if (s.fill >= 0.8 || Math.min(s.len, s.wid) < 1.2 || small) {
          let d = s.d, u = s.nn, t0 = s.t0, t1 = s.t1;
          if (s.wid > s.len) { d = s.nn; u = { x: -s.d.x, y: -s.d.y }; t0 = s.s0; t1 = s.s1; }
          if (s.fill < 0.8 && small) {
            // kleines unregelmäßiges Teil (Serifen-Ecke, Keil): Stiche in Richtung der geringsten Breite
            const bestA = bestDir(gi, s);
            u = bestA.u; d = bestA.d; t0 = bestA.t0; t1 = bestA.t1;
            const bp = binPairs(gi, u);
            if (bp.ok) { pairs = bp.pairs; t0 = 1; t1 = -1e9; }
          }
          for (let t = Math.floor(t0) - 1; t <= Math.ceil(t1) + 1; t += Math.max(1, Math.round(0.1 / res))) {
            const pr = scan({ x: s.cx + d.x * t, y: s.cy + d.y * t }, u, gi, oblique); if (pr) pairs.push(pr);
          }
        } else {
          // erst einfache Säule entlang der Hauptachse versuchen (I mit runden Serifen, leicht gebogene Striche)
          for (const mode of ['best', 'axis']) {
            if (pairs.length) break;
            let d = s.d, u = s.nn, t0 = s.t0, t1 = s.t1;
            if (s.wid > s.len) { d = s.nn; u = { x: -s.d.x, y: -s.d.y }; t0 = s.s0; t1 = s.s1; }
            if (mode === 'best') {
              const bA = bestDir(gi, s), bp = binPairs(gi, bA.u);
              if (bp.ok && Math.max(...bp.pairs.map((q) => G.dist(q[0], q[1]))) <= satinMax) { pairs = bp.pairs; break; }
              u = bA.u; d = bA.d; t0 = bA.t0; t1 = bA.t1;
            }
            const stp = Math.max(1, Math.round(0.1 / res)), pp = [];
            let covPx = 0, wmax = 0;
            for (let t = Math.floor(t0) - 1; t <= Math.ceil(t1) + 1; t += stp) {
              const pr = scan({ x: s.cx + d.x * t, y: s.cy + d.y * t }, u, gi);
              if (pr) { pp.push(pr); const L = G.dist(pr[0], pr[1]); covPx += (L / res) * stp; if (L > wmax) wmax = L; }
            }
            if (pp.length >= 2 && covPx >= s.n * 0.96 && wmax <= satinMax) { pairs = pp; }
          }
        }
        if (!pairs.length && ch.length === 1) {
          const gi = gs[0], s = S[gi];
          const m = new Uint8Array(w * h);
          for (let i = 0; i < w * h; i++) if (lab[i] >= 0 && gOf[lab[i]] === gi) m[i] = 1;
          let rr = null;
          if (HW.scan) {
            const f = new Float32Array(w * h); for (let i = 0; i < w * h; i++) f[i] = m[i];
            rr = HW.scan.contours(HW.scan.blur(f, w, h, 0.7), w, h, 0.5).map((r) => HW.scan.cleanRing(r, { mm: res, ox, oy, sigma: 0.04, corner: 55, step: 0.08 }).dense).filter((r) => r.length >= 4);
          }
          const sub = rr && rr.length ? shapeToColumns(m, w, h, res, { x: ox, y: oy }, rr, { regions: false, station: 0.8, turnDeg: 6 }) : null;
          if (sub && sub.columns.length > 1 && opts.oneStroke !== false) sub.columns = mergeEnds(sub.columns);
          if (sub) sub.columns.forEach((c) => { c._g = [gi]; });
          if (sub) { sub.columns.forEach((c) => columns.push(c)); sub.widths.forEach((x) => widths.push(x)); continue; }
          let d = s.d, u = s.nn, t0 = s.t0, t1 = s.t1;
          if (s.wid > s.len) { d = s.nn; u = { x: -s.d.x, y: -s.d.y }; t0 = s.s0; t1 = s.s1; }
          for (let t = Math.floor(t0) - 1; t <= Math.ceil(t1) + 1; t += Math.max(1, Math.round(0.1 / res))) { const pr = scan({ x: s.cx + d.x * t, y: s.cy + d.y * t }, u, gi); if (pr) pairs.push(pr); }
        }
      } else {
        const C = cutsIn.map(cutMM);
        let ok = true;
        // Anfangsteil (freies Ende -> erster Schnitt)
        const st0 = endRails(gs[0], C[0]);
        if (opts.debug) (opts.fails = opts.fails || []).push('st0 ' + (st0 ? st0.length + ' ' + JSON.stringify(st0.map((q) => [q[0].x.toFixed(1), q[0].y.toFixed(1), q[1].x.toFixed(1), q[1].y.toFixed(1)])) : 'null'));
        if (st0) pairs = pairs.concat(st0.reverse()); else { ok = false; if (opts.debug) (opts.fails = opts.fails || []).push('start ' + gs[0]); }
        pairs.push(cutPair(C[0]));
        for (let k = 1; k < ch.length - 1 && ok; k++) {
          const E = C[k - 1], X = C[k], gi = gs[k];
          let r = ringOf(gi);
          if (r) { for (const q of [E.A, E.B, X.A, X.B]) r = insertPt(r, q); }
          const sp = r ? r.filter((q) => q.sp) : [];
          const idx = (P) => { let bi = -1, bd = Infinity; r.forEach((q, i) => { if (q.sp) { const d2 = G.dist(q, P); if (d2 < bd) { bd = d2; bi = i; } } }); return bi; };
          const iEA = r ? idx(E.A) : -1, iEB = r ? idx(E.B) : -1;
          let iXA = r ? idx(X.A) : -1, iXB = r ? idx(X.B) : -1;
          if (!r || sp.length < 3 || new Set([iEA, iEB, iXA, iXB]).size < 4) { ok = false; if (opts.debug) (opts.fails = opts.fails || []).push('mid ' + gi); break; }
          // Schiene A: von E.A zum nächsten X-Punkt, ohne E.B zu berühren
          let RA = null, RB = null;
          for (const dir of [1, -1]) {
            const pth = []; let i = iEA, hit = -1;
            for (let g2 = 0; g2 <= r.length; g2++) { pth.push(r[i]); if (i !== iEA && (i === iEB)) break; if (i === iXA || i === iXB) { hit = i; break; } i = (i + dir + r.length) % r.length; }
            if (hit >= 0) { if (hit === iXB) { const t = X.A; X.A = X.B; X.B = t; const ti = iXA; iXA = iXB; iXB = ti; } RA = pth; break; }
          }
          if (RA) RB = pathAvoid(r, iEB, iXB, iEA);
          if (!RA || !RB) { ok = false; if (opts.debug) (opts.fails = opts.fails || []).push('midR ' + gi); break; }
          const pr = miterPairs(RA, RB, E, X) || (S[gi].fill < 0.86 ? railPairsProp(RA, RB) : railPairs(RA, RB));
          pairs = pairs.concat(pr.slice(1, -1));
          pairs.push(cutPair(X));
        }
        if (ok) {
          const en = endRails(gs[gs.length - 1], C[C.length - 1]);
          if (en) pairs = pairs.concat(en.slice(1)); else { ok = false; if (opts.debug) (opts.fails = opts.fails || []).push('end ' + gs[gs.length - 1]); }
        }
        if (!ok) { pairs = []; for (const gi of gs) { const s = S[gi]; let d = s.d, u = s.nn, t0 = s.t0, t1 = s.t1; if (s.wid > s.len) { d = s.nn; u = { x: -s.d.x, y: -s.d.y }; t0 = s.s0; t1 = s.s1; } const pp = []; for (let t = Math.floor(t0) - 1; t <= Math.ceil(t1) + 1; t += Math.max(1, Math.round(0.1 / res))) { const q = scan({ x: s.cx + d.x * t, y: s.cy + d.y * t }, u, gi); if (q) pp.push(q); } const th = thinPairs(pp); if (th.length >= 2) { const col = []; th.forEach((q) => { col.push({ ...q[0], c: false }, { ...q[1], c: false }); widths.push(G.dist(q[0], q[1])); }); col._g = [gi]; col._raw = pp.map((q) => [q[0], q[1]]); columns.push(col); } } continue; }
      }
      const rawPairs = pairs.map((q) => [q[0], q[1]]);
      pairs = thinPairs(pairs);
      if (opts.debug) (opts.fails = opts.fails || []).push('chain ' + gs.join(',') + ' -> ' + pairs.length);
      if (pairs.length < 2) continue;
      const col = [];
      pairs.forEach((pr) => { col.push({ ...pr[0], c: false }, { ...pr[1], c: false }); widths.push(G.dist(pr[0], pr[1])); });
      col._g = gs; col._raw = rawPairs;
      columns.push(col);
    }
    if (!columns.length) return null;
    // Laufrichtung um die Ecke: zwei Säulen, die sich an einem Eck-Schnitt treffen, zu EINER Säule verbinden.
    // a) beide enden am Schnitt (abgeschrägte Ecke) -> einfach aneinanderhängen
    // b) der Schnitt liegt seitlich am Ende von Säule A (L-Fuß unter der Serife) -> Gehrung: A endet an der
    //    Diagonale Innenecke–Außenecke, danach laufen die Stiche parallel zum Schnitt weiter in Säule B
    function joinTurns() {
      const P2 = (col) => { if (col._raw && col._raw.length >= 2) return col._raw.map((r) => [r[0], r[1]]); const o = []; for (let i = 0; i + 1 < col.length; i += 2) o.push([col[i], col[i + 1]]); return o; };
      const unit = (v) => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
      const onCut = (r, a, b) => Math.min(G.dist(r[0], a) + G.dist(r[1], b), G.dist(r[0], b) + G.dist(r[1], a));
      const orient = (prs) => { for (let k = 1; k < prs.length; k++) { const p = prs[k - 1], q = prs[k]; if (G.dist(p[0], q[1]) + G.dist(p[1], q[0]) < G.dist(p[0], q[0]) + G.dist(p[1], q[1])) prs[k] = [q[1], q[0]]; } return prs; };
      // Teil g neu abtasten: Stiche parallel zum Schnitt, vom Schnitt weg
      const rescan0 = (g, a, b) => {
        const s = S[g]; if (!s) return null;
        const pa = toPx(a), pb = toPx(b), u = unit({ x: pb.x - pa.x, y: pb.y - pa.y });
        let d = { x: -u.y, y: u.x };
        const m = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 };
        if ((s.cx - m.x) * d.x + (s.cy - m.y) * d.y < 0) d = { x: -d.x, y: -d.y };
        const out = []; let miss = 0;
        for (let t = 0.5; t < (satinMax * 2) / res && miss < 3; t += Math.max(1, Math.round(0.1 / res))) {
          const pr = scan({ x: m.x + d.x * t, y: m.y + d.y * t }, u, g, true);
          if (pr) { out.push(pr); miss = 0; } else if (out.length) miss++;
        }
        return out.length >= 2 ? out : null;
      };
      // ganze Säule so drehen, dass ihr Stich k mit Ende 0 bei Punkt q liegt
      const alignK = (P, k, q) => (G.dist(P[k][0], q) <= G.dist(P[k][1], q) ? P : P.map((r) => [r[1], r[0]]));
      const rescan = (g, a, b) => scanPar(g, a, b);
      const toCol = (m, gs) => { const th = thinPairs(m.map((r) => [r[0], r[1]])); const c = th.flatMap((r) => [{ ...r[0], c: false }, { ...r[1], c: false }]); c._g = gs; c._raw = m; return c; };
      const segD = (r, a, b) => Math.min(G.distToSeg(r[0], a, b).d, G.distToSeg(r[1], a, b).d, G.distToSeg(G.lerp(r[0], r[1], 0.5), a, b).d);
      const angC = (r, cu) => { const u = unit({ x: r[1].x - r[0].x, y: r[1].y - r[0].y }); return Math.abs(u.x * cu.x + u.y * cu.y); };
      const todo = turnCuts.slice();
      for (let pass = 0; pass < 3; pass++) for (let ti = todo.length - 1; ti >= 0; ti--) {
        const t = todo[ti];
        const pick = (g) => { let bi = -1, bd = Infinity; columns.forEach((c, k) => { if (!c || !c._g || !c._g.includes(g) || c.length < 4) return; const n = c.length; const d = Math.min(G.distToSeg(G.lerp(c[0], c[1], 0.5), t.a, t.b).d, G.distToSeg(G.lerp(c[n - 2], c[n - 1], 0.5), t.a, t.b).d); if (d < bd) { bd = d; bi = k; } }); return bi; };
        const ia = pick(t.g1), ib = pick(t.g2);
        if (ia < 0 || ib < 0 || ia === ib) continue;
        const cu = unit({ x: t.b.x - t.a.x, y: t.b.y - t.a.y }), cn = { x: -cu.y, y: cu.x };
        const sideC = (q) => (q.x - t.a.x) * cn.x + (q.y - t.a.y) * cn.y;
        // Säule mit dem Ende am Schnitt nach hinten (A) bzw. vorn (B) drehen
        const prep = (i, atEnd) => {
          const P = P2(columns[i]); if (P.length < 2) return null;
          const d0 = segD(P[0], t.a, t.b), d1 = segD(P[P.length - 1], t.a, t.b);
          if (Math.min(d0, d1) > 1.2) return null;
          if ((d0 < d1) === atEnd) P.reverse();
          return P;
        };
        const gsAB = [...new Set([...(columns[ia]._g || []), ...(columns[ib]._g || [])])];
        let res = null, why = '';
        // nur kleine, kompakte Endstücke (Serifen) dürfen neu abgetastet werden
        const compact = (i) => { const g = columns[i]._g; if (!g || g.length !== 1 || !S[g[0]]) return false; const q = S[g[0]]; return bnd[g[0]].length <= 1 && Math.max(q.len, q.wid) < 2.5 * Math.min(q.len, q.wid) && Math.max(q.len, q.wid) <= 1.8 * G.dist(t.a, t.b); };
        for (const mode of [1, 2, 3, 4]) for (const [iA, iB] of [[ia, ib], [ib, ia]]) {
          if (res) break;
          const A = prep(iA, true); let B = prep(iB, false);
          if (!A || !B) { why += 'fern '; continue; }
          why += 'w' + angC(A[A.length - 1], cu).toFixed(2) + '/' + angC(B[0], cu).toFixed(2) + ' ';
          const angA = angC(A[A.length - 1], cu);
          const aPar = mode === 1 ? angA > 0.8 : mode >= 3 ? angA >= 0.5 : false, aPerp = mode === 2 && angA < 0.5;
          // Stufe 4: beide Enden schräg zum Schnitt (runde Ziffern) – trotzdem am Stück, die Stiche drehen über den Schnitt
          let bPar = angC(B[0], cu) > 0.8 || (mode === 4 && angC(B[0], cu) >= 0.5);
          if (mode === 1 && !bPar) continue;
          if (aPar) {
            if (!bPar) {
              // kleines Endstück (S-Endserife): Stiche drehen um die Innenecke vom Schnitt bis zum Ende des Stücks
              const g = columns[iB]._g;
              if (!compact(iB)) continue;
              let cx = 0, cy = 0; for (const r of A) { cx += r[0].x + r[1].x; cy += r[0].y + r[1].y; } cx /= 2 * A.length; cy /= 2 * A.length;
              const Pv = G.dist(t.a, { x: cx, y: cy }) < G.dist(t.b, { x: cx, y: cy }) ? t.a : t.b, Po = Pv === t.a ? t.b : t.a;
              const rs = fanFrom(g[0], Pv, unit({ x: Po.x - Pv.x, y: Po.y - Pv.y })) || rescan(g[0], t.a, t.b);
              if (!rs) continue;
              B = rs;
            }
            // a) beide laufen am Schnitt quer an: an der Schnittlinie beschneiden und aneinanderhängen
            // Seiten an Stichen kurz vor dem Schnitt bestimmen (ferne Enden langer Säulen können drüben liegen)
            const refOf = (P, fromEnd) => { const ix = fromEnd ? [...P.keys()].reverse() : [...P.keys()]; for (const k of ix) if (segD(P[k], t.a, t.b) > Math.max(0.6, G.dist(t.a, t.b) * 0.5)) return P[k]; return fromEnd ? P[0] : P[P.length - 1]; };
            const rA = refOf(A, true), rB = refOf(B, false);
            const sA = Math.sign(sideC(G.lerp(rA[0], rA[1], 0.5))), sB = Math.sign(sideC(G.lerp(rB[0], rB[1], 0.5)));
            if (!sA || sA === sB) { why += 'seite '; continue; }
            const nearC = (r) => { const m = G.lerp(r[0], r[1], 0.5), tp = (m.x - t.a.x) * cu.x + (m.y - t.a.y) * cu.y, cl2 = G.dist(t.a, t.b); return tp > -0.3 * cl2 && tp < 1.3 * cl2 && Math.abs(sideC(m)) < 1.2 * cl2; };
            const Ak = A.filter((r) => !nearC(r) || sideC(G.lerp(r[0], r[1], 0.5)) * sA > 0), Bk = B.filter((r) => !nearC(r) || sideC(G.lerp(r[0], r[1], 0.5)) * sB > 0);
            if (Ak.length < 2 || Bk.length < 2) { why += 'kurz' + Ak.length + '/' + Bk.length + ' '; continue; }
            const Aa = alignK(Ak, Ak.length - 1, G.dist(Ak[Ak.length - 1][0], t.a) + G.dist(Ak[Ak.length - 1][1], t.b) <= G.dist(Ak[Ak.length - 1][0], t.b) + G.dist(Ak[Ak.length - 1][1], t.a) ? Ak[Ak.length - 1][0] : Ak[Ak.length - 1][1]);
            const Ae = Aa[Aa.length - 1], ta = G.dist(Ae[0], t.a) <= G.dist(Ae[0], t.b) ? t.a : t.b, tb = ta === t.a ? t.b : t.a;
            const Ba = Bk.map((r) => r);
            const Bb = G.dist(Ba[0][0], ta) + G.dist(Ba[0][1], tb) <= G.dist(Ba[0][1], ta) + G.dist(Ba[0][0], tb) ? Ba : Ba.map((r) => [r[1], r[0]]);
            res = { iA, iB, mode, m: Aa.concat([[ta, tb]], Bb) };
            break;
          }
          if (!aPerp) continue;
          // b) Gehrung: A läuft mit Stichen quer zum Schnitt bis in die Ecke unter dem Schnitt
          const lastA = A[A.length - 1];
          // Bezugsstich kurz vor der Ecke (der letzte Stich ist an abgeschrägten Ecken kurz und schief)
          let ref = A[0];
          for (let k = A.length - 1; k >= 0; k--) if (segD(A[k], t.a, t.b) > Math.max(1.2, G.dist(t.a, t.b) * 0.8)) { ref = A[k]; break; }
          const lineD = (q) => Math.abs(sideC(q));
          const cIdx = lineD(ref[0]) < lineD(ref[1]) ? 0 : 1, oIdx = 1 - cIdx;
          const C = G.dist(lastA[cIdx], t.a) < G.dist(lastA[cIdx], t.b) ? t.a : t.b, I = C === t.a ? t.b : t.a;
          if (G.dist(lastA[cIdx], C) > 1.2) continue;
          // Außenpunkt O der Gehrung: Winkelhalbierende von I zwischen Schnittrichtung und Stichrichtung von A,
          // geschnitten mit der Außenkante von A (trifft bei abgeschrägter Ecke die Mitte der Schräge)
          const d1 = unit({ x: C.x - I.x, y: C.y - I.y }), d2 = unit({ x: ref[oIdx].x - ref[cIdx].x, y: ref[oIdx].y - ref[cIdx].y });
          const bis = unit({ x: d1.x + d2.x, y: d1.y + d2.y });
          let kE = A.length - 1;
          while (kE > 0 && segD(A[kE - 1], t.a, t.b) < Math.max(1.5, G.dist(t.a, t.b) * 1.2)) kE--;
          const outer = A.slice(Math.max(0, kE - 1)).map((r) => r[oIdx]).concat([lastA[cIdx]]);
          let O = lastA[oIdx], oSeg = outer.length - 2, best = Infinity;
          for (let k = 0; k + 1 < outer.length; k++) {
            const a2 = outer[k], b2 = outer[k + 1], ex = b2.x - a2.x, ey = b2.y - a2.y, den = bis.x * ey - bis.y * ex;
            if (Math.abs(den) < 1e-9) continue;
            const tt = ((a2.x - I.x) * ey - (a2.y - I.y) * ex) / den, uu = ((a2.x - I.x) * bis.y - (a2.y - I.y) * bis.x) / den;
            if (tt > 0 && uu >= -0.01 && uu <= 1.01 && tt < best) { best = tt; O = { x: I.x + bis.x * tt, y: I.y + bis.y * tt }; oSeg = k; }
          }
          const triPath = [O].concat(outer.slice(oSeg + 1, -1), [C]);
          if (!bPar) {
            const g = columns[iB]._g;
            if (!compact(iB)) continue;
            const rs = rescan(g[0], t.a, t.b);
            if (!rs) continue;
            B = rs; bPar = true;
          }
          const side = (q) => (O.x - I.x) * (q.y - I.y) - (O.y - I.y) * (q.x - I.x);
          // Körperseite der Diagonale am Bezugsstich (nicht am fernen Säulenanfang)
          const bodyS = Math.sign(side(G.lerp(ref[0], ref[1], 0.5))) || 1;
          const out = [];
          // nur das Ende von A beschneiden: ab dem Referenzstich
          const kRef = A.indexOf(ref);
          for (let k = 0; k < kRef; k++) out.push(A[k]);
          // Ende verdichten: ausgedünnte gerade Stücke haben nur wenige Stützstiche, beim Beschneiden fehlte sonst
          // der Stich an der Innenecke und die Säule liefe schräg zusammen
          const tail = A.slice(Math.max(0, kRef)), dense = [tail[0]];
          for (let k = 1; k < tail.length; k++) {
            const p0 = tail[k - 1], p1 = tail[k], L2 = Math.max(G.dist(p0[0], p1[0]), G.dist(p0[1], p1[1])), m2 = Math.ceil(L2 / 0.12);
            for (let j = 1; j <= m2; j++) dense.push([G.lerp(p0[0], p1[0], j / m2), G.lerp(p0[1], p1[1], j / m2)]);
          }
          if (!opts.cornerMiter) {
            // Stiche drehen mit (wie geschrieben): A läuft bis zur Innenecke I, dann schwenken die Stiche um I herum –
            // außen entlang der Kontur bis C –, bis sie parallel zum Schnitt in B weiterlaufen
            const past = (q) => (q.x - I.x) * d1.x + (q.y - I.y) * d1.y > 0;
            let kStop = dense.length;
            for (let k = 0; k < dense.length; k++) if (past(dense[k][cIdx])) { kStop = k; break; }
            const kept = dense.slice(0, kStop);
            if (out.length + kept.length < 2) continue;
            const Lr = kept.length ? kept[kept.length - 1] : out[out.length - 1];
            const path = [Lr[oIdx]].concat(dense.slice(kStop).map((r) => r[oIdx]), [C]);
            const pl = G.polyLength(path), nf = Math.max(3, Math.ceil(pl / 0.1)), fan = [];
            for (let k = 1; k <= nf; k++) { const f = k / nf, r = []; r[oIdx] = G.pointAt(path, pl * f); r[cIdx] = G.lerp(Lr[cIdx], I, Math.min(1, f * 3)); fan.push(r); }
            const sI2 = Math.sign(sideC(G.lerp(B[B.length - 1][0], B[B.length - 1][1], 0.5)));
            const nearB2 = (r) => { const m = G.lerp(r[0], r[1], 0.5), tp = (m.x - t.a.x) * cu.x + (m.y - t.a.y) * cu.y, cl2 = G.dist(t.a, t.b); return tp > -0.3 * cl2 && tp < 1.3 * cl2 && Math.abs(sideC(m)) < 1.2 * cl2; };
            const Bk2 = B.filter((r) => !nearB2(r) || sideC(G.lerp(r[0], r[1], 0.5)) * sI2 > 0.02);
            if (Bk2.length < 2) continue;
            const mA = out.concat(kept, fan).map((r) => [r[oIdx], r[cIdx]]);
            const Bo2 = G.dist(Bk2[0][0], C) + G.dist(Bk2[0][1], I) <= G.dist(Bk2[0][1], C) + G.dist(Bk2[0][0], I) ? Bk2 : Bk2.map((r) => [r[1], r[0]]);
            res = { iA, iB, mode, m: mA.concat(Bo2) };
            break;
          }
          // nur im Eckbereich (jenseits der Innenecke in Schnittrichtung) beschneiden, die Diagonale nicht verlängern
          const beyond = (q) => (q.x - I.x) * d1.x + (q.y - I.y) * d1.y > -0.05;
          for (const r of dense) {
            const s0 = beyond(r[0]) ? side(r[0]) * bodyS : Math.abs(side(r[0])) + 1e-6, s1 = beyond(r[1]) ? side(r[1]) * bodyS : Math.abs(side(r[1])) + 1e-6;
            if (s0 >= 0 && s1 >= 0) { out.push(r); continue; }
            if (s0 < 0 && s1 < 0) continue;
            const X = G.lerp(r[0], r[1], s0 / (s0 - s1));
            out.push(s0 < 0 ? [X, r[1]] : [r[0], X]);
          }
          if (out.length < 2) continue;
          const hit = (p) => { const dx = I.x - C.x, dy = I.y - C.y, ex = O.x - I.x, ey = O.y - I.y, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) return null; const s2 = ((I.x - p.x) * ey - (I.y - p.y) * ex) / den; return { x: p.x + dx * s2, y: p.y + dy * s2 }; };
          const tl = G.polyLength(triPath), n = Math.max(2, Math.ceil(tl / 0.1)), tri = [];
          for (let k = 1; k <= n; k++) { const P = G.pointAt(triPath, (tl * k) / n), Q = hit(P); if (!Q) { tri.length = 0; break; } tri.push([P, Q]); }
          if (!tri.length) continue;
          // B: Stiche diesseits des Schnitts weglassen, dann anhängen
          const sI = Math.sign(sideC(G.lerp(B[B.length - 1][0], B[B.length - 1][1], 0.5)));
          const nearB = (r) => { const m = G.lerp(r[0], r[1], 0.5), tp = (m.x - t.a.x) * cu.x + (m.y - t.a.y) * cu.y, cl2 = G.dist(t.a, t.b); return tp > -0.3 * cl2 && tp < 1.3 * cl2 && Math.abs(sideC(m)) < 1.2 * cl2; };
          const Bk = B.filter((r) => !nearB(r) || sideC(G.lerp(r[0], r[1], 0.5)) * sI > 0.02);
          if (Bk.length < 2) continue;
          // feste Seiten: Index 0 = Außenkante (über O und C), Index 1 = Innenkante (Diagonale, I)
          const outO = out.map((r) => [r[oIdx], r[cIdx]]);
          const Bo = G.dist(Bk[0][0], C) + G.dist(Bk[0][1], I) <= G.dist(Bk[0][1], C) + G.dist(Bk[0][0], I) ? Bk : Bk.map((r) => [r[1], r[0]]);
          res = { iA, iB, mode, m: outO.concat(tri, Bo) };
          break;
        }
        if (opts.debug) (opts.fails = opts.fails || []).push('JT ' + pass + ' ' + t.g1 + '/' + t.g2 + ' ' + (res ? 'ok' + res.mode + ' ' + why : 'nein ' + why));
        if (!res) continue;
        if (opts.maxJoins !== undefined && (opts._nj = (opts._nj || 0) + 1) > opts.maxJoins) continue;
        todo.splice(ti, 1);
        columns[res.iA] = toCol(res.m, gsAB);
        columns[res.iB] = null;
      }
      for (let k = columns.length - 1; k >= 0; k--) if (!columns[k]) columns.splice(k, 1);
    }
    // Serifen an geraden Stämmen (kleine, runde Schrift findet dort keine Schnitte): springt die Säule am Ende
    // deutlich in die Breite, während die Stiche gerade bleiben, ist das Ende eine Serife (I, N, Fuß der 1) oder
    // ein hochgezogenes Ende (2). Es wird ein eigener Querblock mit Stichen in Laufrichtung des Stamms.
    if (opts.serifSplit !== false) {
      const mid = (r) => G.lerp(r[0], r[1], 0.5), wdt = (r) => G.dist(r[0], r[1]);
      const ru = (r) => norm({ x: r[1].x - r[0].x, y: r[1].y - r[0].y });
      const slice = (rs, v) => {
        const poly = rs.map((r) => r[0]).concat(rs.map((r) => r[1]).reverse()), n2 = { x: -v.y, y: v.x };
        let lo = Infinity, hi = -Infinity; for (const q of poly) { const t2 = q.x * n2.x + q.y * n2.y; lo = Math.min(lo, t2); hi = Math.max(hi, t2); }
        const out = [];
        for (let t2 = lo + 0.04; t2 <= hi - 0.04; t2 += 0.08) {
          let a3 = Infinity, b3 = -Infinity;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const p0 = poly[j], p1 = poly[i], s0 = p0.x * n2.x + p0.y * n2.y - t2, s1 = p1.x * n2.x + p1.y * n2.y - t2;
            if ((s0 > 0) === (s1 > 0)) continue;
            const X = G.lerp(p0, p1, s0 / (s0 - s1)), u2 = X.x * v.x + X.y * v.y;
            a3 = Math.min(a3, u2); b3 = Math.max(b3, u2);
          }
          if (b3 - a3 < 0.12) continue;
          out.push([{ x: n2.x * t2 + v.x * a3, y: n2.y * t2 + v.y * a3 }, { x: n2.x * t2 + v.x * b3, y: n2.y * t2 + v.y * b3 }]);
        }
        return out;
      };
      const extra = [];
      for (let ci = 0; ci < columns.length; ci++) {
        let P = []; const col = columns[ci]; if (col._raw && col._raw.length >= 2) P = col._raw.map((r) => [r[0], r[1]]); else for (let i = 0; i + 1 < col.length; i += 2) P.push([col[i], col[i + 1]]);
        if (P.length < 6) continue;
        // dicht machen, damit der Breitensprung genau gefunden wird
        const D = [P[0]];
        for (let k = 1; k < P.length; k++) { const m2 = Math.max(1, Math.ceil(G.dist(mid(P[k - 1]), mid(P[k])) / 0.08)); for (let j = 1; j <= m2; j++) D.push([G.lerp(P[k - 1][0], P[k][0], j / m2), G.lerp(P[k - 1][1], P[k][1], j / m2)]); }
        const ws = D.map(wdt), sorted = ws.slice(Math.floor(ws.length * 0.2), Math.ceil(ws.length * 0.8)).sort((x, y) => x - y);
        const wm = sorted[Math.floor(sorted.length / 2)] || 0;
        if (!(wm > 0)) continue;
        let changed = false;
        for (const atEnd of [false, true]) {
          const Q = atEnd ? D.slice().reverse() : D;
          // Stammbreite: unteres Viertel der Breiten im vorderen Teil (Serife ist breit, der Stamm dahinter schmal;
          // die runde Spitze ganz vorn ist wieder schmal und wird übersprungen)
          const front = Q.slice(0, Math.ceil(Q.length * 0.45)).map(wdt).sort((x, y) => x - y);
          const back = Q.slice(Math.floor(Q.length * 0.45), Math.ceil(Q.length * 0.9)).map(wdt).sort((x, y) => x - y);
          const wBack = back[Math.floor(back.length / 2)] || wm;
          const f25 = front[Math.floor(front.length * 0.25)] || wm;
          const wA = f25 > 1.3 * wBack ? wBack : f25, wB = front[Math.floor(front.length * 0.12)] || wm;
          for (const tier of (opts.serifB ? ['A', 'B'] : ['A'])) {
          const wl = tier === 'A' ? wA : wB;
          // Grenze Serife/Stamm: stärkster Breitenabfall im vorderen Teil
          let k0 = -1, drop = 0;
          const W = (k) => wdt(Q[Math.max(0, Math.min(Q.length - 1, k))]);
          for (let k = 3; k < Q.length * 0.5; k++) { const dd = W(k - 3) - W(k + 3); if (dd > drop) { drop = dd; k0 = k; } }
          if (k0 < 0) continue;
          // genau an die Kante: bis die Breite fast auf Stammbreite gefallen ist
          const after = Q.slice(k0 + 3, k0 + 3 + 18).map(wdt).sort((x, y) => x - y), wS = after[Math.floor(after.length / 2)] || wl;
          while (k0 < Q.length - 1 && wdt(Q[k0]) > 1.12 * wS) k0++;
          if (drop < 0.25 * wS) continue;
          const wlS = wS;
          const reg = Q.slice(0, k0 + 1);
          // Keil an einer Abzweigung (N oben links) ist keine Serife: Bereich liegt an einer anderen Säule
          {
            const cen = reg.reduce((a2, r) => { const m2 = mid(r); return { x: a2.x + m2.x / reg.length, y: a2.y + m2.y / reg.length }; }, { x: 0, y: 0 });
            const near = columns.some((o, oi) => {
              if (oi === ci || !o || o.length < 4) return false;
              const poly = o.filter((_, i) => i % 2 === 0).concat(o.filter((_, i) => i % 2 === 1).reverse());
              if (G.pointInRings(cen, [poly])) return true;
              for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (G.distToSeg(cen, poly[j], poly[i]).d < 0.9 * wl) return true;
              return false;
            });
            if (near) continue;
          }
          if (Math.max(...reg.map(wdt)) < (tier === 'A' ? 1.45 : 1.4) * wlS) continue;
          let regLen = 0; for (let k = 1; k < reg.length; k++) regLen += G.dist(mid(reg[k - 1]), mid(reg[k]));
          if (regLen < 0.25) continue;
          // gerade: Stichrichtung im Serifenbereich und im Stamm danach gleich (sonst gebogenes Ende -> weiterdrehen)
          const kR = Math.min(Q.length - 1, k0 + Math.max(4, Math.round((tier === 'A' ? 1.2 : 2.0) / 0.08))), uR = ru(Q[kR]);
          const seg = Q.slice(0, kR + 1), bad = seg.filter((r) => Math.abs(ru(r).x * uR.x + ru(r).y * uR.y) < (tier === 'A' ? 0.94 : 0.97)).length;
          if (bad > (tier === 'A' ? 0.15 : 0.03) * seg.length) continue;
          // schon quer gestickte Serife (über einen Schnitt angehängt): nicht noch einmal abtrennen
          if (reg.filter((r) => Math.abs(ru(r).x * uR.x + ru(r).y * uR.y) < 0.94).length > 0.05 * reg.length) continue;
          const v = norm({ x: mid(Q[kR]).x - mid(Q[k0]).x, y: mid(Q[kR]).y - mid(Q[k0]).y });
          // Serife steht beidseitig über den Stamm über; einseitig nur das hochgezogene Ende eines waagerechten
          // Balkens (2-Fuß) – nicht die Fahne der 1 oder die verbreiterte Spitze einer Diagonale
          {
            const st = Q[Math.min(Q.length - 1, k0 + 3)], c0 = mid(st), uS = ru(st), hw = wdt(st) / 2;
            let lo2 = 0, hi2 = 0;
            for (const r of reg) for (const q of r) { const t3 = (q.x - c0.x) * uS.x + (q.y - c0.y) * uS.y; lo2 = Math.min(lo2, t3 + hw); hi2 = Math.max(hi2, t3 - hw); }
            const both = -lo2 > 0.15 * wl && hi2 > 0.15 * wl;
            const flick = !both && Math.abs(uS.y) > 0.9;
            if (!both && !flick) continue;
          }
          const blk = slice(reg, v);
          if (blk.length < 2) continue;
          extra.push(blk);
          const rest = Q.slice(k0);
          if (atEnd) D.splice(0, D.length, ...rest.reverse()); else D.splice(0, D.length, ...rest);
          changed = true;
          break;
          }
        }
        if (changed) { const th = thinPairs(D.map((r) => [r[0], r[1]])); const c2 = th.flatMap((r) => [{ ...r[0], c: false }, { ...r[1], c: false }]); c2._g = col._g; c2._raw = D; columns[ci] = c2; }
      }
      for (const blk of extra) { const th = thinPairs(blk); columns.push(th.flatMap((r) => [{ ...r[0], c: false }, { ...r[1], c: false }])); }
    }
    if (opts.turns !== false && turnCuts.length) joinTurns();
    // Schrägstriche (V, A, X, N, K-Arm) wie beim Handdigitalisieren mit waagerechten Stichen: jedes gerade
    // Stück einer Säule, dessen Achse 12°–42° von der Senkrechten abweicht, wird waagerecht neu geschnitten
    // Schreibschrift/Kursiv (alle Striche gleichsinnig schräg): dort bleibt es bei Stichen quer zum Strich
    const italic = (() => {
      let sw = 0, sl = 0, same = 0;
      for (const col of columns) {
        if (!col) continue;
        for (let i = 4; i + 1 < col.length; i += 2) {
          const m0 = G.lerp(col[i - 4], col[i - 3], 0.5), m1 = G.lerp(col[i], col[i + 1], 0.5), L = G.dist(m0, m1);
          if (L < 1e-6) continue;
          const lean = (Math.atan2(m1.x - m0.x, Math.abs(m1.y - m0.y) || 1e-9) * 180) / Math.PI * Math.sign(m1.y - m0.y || 1);
          if (Math.abs(lean) > 45) continue;
          sw += L; sl += lean * L; same += Math.sign(lean) * L;
        }
      }
      if (!sw) return false;
      const mean = sl / sw;
      return Math.abs(mean) >= 7 && Math.abs(mean) <= 30 && Math.abs(same / sw) > 0.6;
    })();
    if (opts.flatDiagonals !== false && !italic) {
      const mid = (r) => G.lerp(r[0], r[1], 0.5), wdt = (r) => G.dist(r[0], r[1]);
      for (let ci = 0; ci < columns.length; ci++) {
        const col = columns[ci]; if (!col || col.length < 8) continue;
        let P = col._raw && col._raw.length >= 4 ? col._raw.map((r) => [r[0], r[1]]) : (() => { const o = []; for (let i = 0; i + 1 < col.length; i += 2) o.push([col[i], col[i + 1]]); return o; })();
        // dicht machen
        const D = [P[0]];
        for (let k = 1; k < P.length; k++) { const m2 = Math.max(1, Math.ceil(G.dist(mid(P[k - 1]), mid(P[k])) / 0.1)); for (let j = 1; j <= m2; j++) D.push([G.lerp(P[k - 1][0], P[k][0], j / m2), G.lerp(P[k - 1][1], P[k][1], j / m2)]); }
        const n = D.length, wMed = D.map(wdt).sort((x, y) => x - y)[n >> 1];
        const K = Math.max(3, Math.round(0.6 * wMed / 0.1));
        const ok = D.map((r, k) => {
          const a = mid(D[Math.max(0, k - K)]), b2 = mid(D[Math.min(n - 1, k + K)]), L = G.dist(a, b2);
          if (L < 0.5 * wMed) return false;
          const ax = { x: (b2.x - a.x) / L, y: (b2.y - a.y) / L };
          const fromV = (Math.acos(Math.min(1, Math.abs(ax.y))) * 180) / Math.PI;
          if (fromV < 12 || fromV > 42) return false;
          const ru = { x: (r[1].x - r[0].x) / (wdt(r) || 1), y: (r[1].y - r[0].y) / (wdt(r) || 1) };
          return Math.abs(ru.x * ax.x + ru.y * ax.y) < 0.35; // Stich quer zum Strich, also echtes Strichstück
        });
        const runs = [];
        for (let k = 0; k < n; ) { if (!ok[k]) { k++; continue; } let e = k; while (e + 1 < n && ok[e + 1]) e++; runs.push([k, e]); k = e + 1; }
        let changed = false; const repl = [];
        for (const [k0, k1] of runs) {
          const R = D.slice(k0, k1 + 1);
          let L = 0; for (let k = 1; k < R.length; k++) L += G.dist(mid(R[k - 1]), mid(R[k]));
          if (L < 1.8 * wMed) continue;
          // gerade?
          const a0 = mid(R[0]), a1 = mid(R[R.length - 1]), Lc = G.dist(a0, a1), ax = { x: (a1.x - a0.x) / Lc, y: (a1.y - a0.y) / Lc };
          if (R.some((r) => Math.abs((mid(r).x - a0.x) * ax.y - (mid(r).y - a0.y) * ax.x) > 0.12 * wMed)) continue;
          // Stichrichtung im ganzen Stück gleich (im Bogen dreht sie sich)
          const angR = (r) => Math.atan2(r[1].y - r[0].y, r[1].x - r[0].x);
          const aMid = angR(R[R.length >> 1]);
          if (R.some((r) => { let d = Math.abs(angR(r) - aMid) % Math.PI; d = Math.min(d, Math.PI - d); return d > (9 * Math.PI) / 180; })) continue;
          const poly = R.map((r) => r[0]).concat(R.map((r) => r[1]).reverse());
          let lo = Infinity, hi = -Infinity; for (const q of poly) { lo = Math.min(lo, q.y); hi = Math.max(hi, q.y); }
          const sl = [];
          for (let y = lo + 0.03; y <= hi - 0.03; y += 0.08) {
            const xs = [];
            for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const p0 = poly[j], p1 = poly[i]; if ((p0.y > y) !== (p1.y > y)) xs.push(p0.x + ((y - p0.y) / (p1.y - p0.y)) * (p1.x - p0.x)); }
            if (xs.length < 2) continue;
            xs.sort((u, v) => u - v);
            sl.push([{ x: xs[0], y }, { x: xs[xs.length - 1], y }]);
          }
          if (sl.length < 3) continue;
          if (Math.max(...sl.map(wdt)) > Math.min(satinMax, 1.6 * wMed + 0.3)) continue;
          if (a1.y < a0.y) sl.reverse();
          const leftFirst = R[0][0].x <= R[0][1].x;
          repl.push([k0, k1, sl.map((r) => (leftFirst ? r : [r[1], r[0]]))]);
          changed = true;
        }
        if (!changed) continue;
        let out = [], pos = 0;
        for (const [k0, k1, sl] of repl) { out = out.concat(D.slice(pos, k0), sl); pos = k1 + 1; }
        out = out.concat(D.slice(pos));
        const th = thinPairs(out.map((r) => [r[0], r[1]]));
        const c2 = th.flatMap((r) => [{ ...r[0], c: false }, { ...r[1], c: false }]); c2._g = col._g; c2._raw = out;
        columns[ci] = c2;
      }
    }
    // Striche wie geschrieben durchziehen: jedes Säulenende läuft über offene Stoßstellen weiter
    // bis in den Nachbarstrich (Arm bis in den Stamm, Bein bis an den Arm) und überlappt ihn leicht
    const covOf = (cols) => {
      const cv = new Uint8Array(w * h);
      for (const col of cols) {
        const Lr = col.filter((_, i) => i % 2 === 0), Rr = col.filter((_, i) => i % 2 === 1).reverse(), poly = Lr.concat(Rr);
        for (let y = 0; y < h; y++) {
          const py = oy + (y + 0.5) * res, xs = [];
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i]; if ((a.y > py) !== (b.y > py)) xs.push(a.x + ((py - a.y) / (b.y - a.y)) * (b.x - a.x)); }
          xs.sort((p2, q) => p2 - q);
          for (let k = 0; k + 1 < xs.length; k += 2) { const xa = Math.max(0, Math.ceil((xs[k] - ox) / res - 0.5)), xb = Math.min(w - 1, Math.floor((xs[k + 1] - ox) / res - 0.5)); for (let x = xa; x <= xb; x++) cv[y * w + x] = 1; }
        }
      }
      return cv;
    };
    if (opts.extend === true) {
      const ovl = 0.4, stepE = Math.max(res, 0.1);
      const pxOf = (q) => { const x = Math.floor((q.x - ox) / res), y = Math.floor((q.y - oy) / res); return x >= 0 && y >= 0 && x < w && y < h ? y * w + x : -1; };
      // lange (führende) Striche zuerst: sie laufen durch, kürzere setzen an ihnen an
      const colLen = (c) => { let L = 0; for (let i = 2; i < c.length; i += 2) L += G.dist(G.lerp(c[i - 2], c[i - 1], 0.5), G.lerp(c[i], c[i + 1], 0.5)); return L; };
      const order = columns.map((c, i) => [colLen(c), i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
      const done = [];
      for (const ci of order) {
        const col = columns[ci];
        if (col.length < 4) continue;
        // Enden, die schon unter einem führenden Strich liegen (Bein unter dem Arm), abnehmen: kein doppelter Stich
        if (done.length) {
          const cvD = covOf(done.map((j) => columns[j]));
          const covered = (a, b) => { let n = 0, k = 0; for (let t = 0.05; t < 1; t += 0.1, k++) { const ip = pxOf(G.lerp(a, b, t)); if (ip >= 0 && cvD[ip]) n++; } return n / k; };
          for (const end of [0, 1]) {
            while (col.length > 6) { const i0 = end ? col.length - 2 : 0; if (covered(col[i0], col[i0 + 1]) < 0.6) break; col.splice(i0, 2); }
          }
        }
        done.push(ci);
        const others = columns.filter((_, j) => j !== ci), cvO = covOf(others);
        for (const end of [0, 1]) {
          const np = col.length / 2;
          if (np < 2) break;
          const iA = end ? np - 1 : 0, iB = end ? np - 2 : 1;
          let A = col[iA * 2], B = col[iA * 2 + 1];
          let M = G.lerp(A, B, 0.5);
          // Laufrichtung und Stichrichtung aus dem Säulenende (ca. 1,5 mm), nicht aus der schrägen Schnittkante
          const idx = []; { let acc = 0, prev = M; for (let k = 1; k < np; k++) { const ii = end ? np - 1 - k : k; const Mi = G.lerp(col[ii * 2], col[ii * 2 + 1], 0.5); acc += G.dist(prev, Mi); prev = Mi; idx.push(ii); if (acc > 1.5) break; } }
          if (!idx.length) continue;
          const far = idx[idx.length - 1], Mf = G.lerp(col[far * 2], col[far * 2 + 1], 0.5);
          if (G.dist(M, Mf) < 0.3) continue;
          let out = norm2(M.x - Mf.x, M.y - Mf.y);
          let vx = 0, vy = 0; const wl = [];
          for (const ii of [iA].concat(idx)) { const a = col[ii * 2], b = col[ii * 2 + 1]; let dx = b.x - a.x, dy = b.y - a.y; if (dx * -out.y + dy * out.x < 0) { dx = -dx; dy = -dy; } vx += dx; vy += dy; wl.push(G.dist(a, b)); }
          const v = norm2(vx, vy); wl.sort((a, b) => a - b);
          const W = wl[Math.floor(wl.length / 2)];
          if (W < 0.3) continue;
          // schräge Endpaare (Schnittkante) abnehmen, die Verlängerung deckt die Fläche gerade quer ab
          const angOK = (a, b) => { const d = norm2(b.x - a.x, b.y - a.y); return Math.abs(d.x * v.x + d.y * v.y) > Math.cos((15 * Math.PI) / 180); };
          let removed = 0;
          while (col.length > 4 && removed < 1.5) {
            const i0 = end ? col.length - 2 : 0;
            if (angOK(col[i0], col[i0 + 1])) break;
            const Mi = G.lerp(col[i0], col[i0 + 1], 0.5), j0 = end ? col.length - 4 : 2, Mj = G.lerp(col[j0], col[j0 + 1], 0.5);
            removed += G.dist(Mi, Mj); col.splice(i0, 2);
          }
          if (removed > 0) { const i0 = end ? col.length - 2 : 0; A = col[i0]; B = col[i0 + 1]; M = G.lerp(A, B, 0.5); }
          const add = [];
          for (let k = 1; k * stepE <= Math.min(satinMax, W * 2.5); k++) {
            const P = { x: M.x + out.x * k * stepE, y: M.y + out.y * k * stepE }, ip = pxOf(P);
            if (ip < 0 || !shape[ip]) break;
            if (cvO[ip] && k * stepE > ovl) {
              // im Nachbarstrich: nur noch die Überlappung
              let inside = 0; for (let k2 = 1; k2 * stepE <= ovl; k2++) { const P2 = { x: P.x - out.x * k2 * stepE, y: P.y - out.y * k2 * stepE }, i2 = pxOf(P2); if (i2 >= 0 && cvO[i2]) inside++; }
              if (inside * stepE >= ovl - 1e-9) break;
            }
            const half = W / 2;
            const mr = (sg) => { let t = 0; while (t < half * 1.05) { const q = { x: P.x + v.x * sg * (t + res * 0.5), y: P.y + v.y * sg * (t + res * 0.5) }, iq = pxOf(q); if (iq < 0 || !shape[iq]) break; t += res * 0.5; } return t; };
            const lo = mr(-1), hi = mr(1);
            if (lo + hi < W * 0.35) break;
            const qa = { x: P.x - v.x * lo, y: P.y - v.y * lo, c: false }, qb = { x: P.x + v.x * hi, y: P.y + v.y * hi, c: false };
            add.push(G.dist(qa, A) + G.dist(qb, B) <= G.dist(qa, B) + G.dist(qb, A) ? [qa, qb] : [qb, qa]);
          }
          // nur verlängern, wenn dabei offene (unbedeckte) Fläche erreicht wurde oder es eine kurze Überlappung ist
          if (!add.length) continue;
          const keep = add.filter((_, i) => i % Math.max(1, Math.round(0.2 / stepE)) === 0 || i === add.length - 1);
          if (end) { for (const q of keep) { col.push(q[0], q[1]); widths.push(G.dist(q[0], q[1])); } }
          else { for (const q of keep) { col.splice(0, 0, q[0], q[1]); widths.push(G.dist(q[0], q[1])); } }
        }
      }
    }
    // Formtreue: Abdeckung der Säulen gegen die Form
    const cov = new Uint8Array(w * h);
    for (const col of columns) {
      const Lr = col.filter((_, i) => i % 2 === 0), Rr = col.filter((_, i) => i % 2 === 1).reverse(), poly = Lr.concat(Rr);
      for (let y = 0; y < h; y++) {
        const py = oy + (y + 0.5) * res, xs = [];
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i]; if ((a.y > py) !== (b.y > py)) xs.push(a.x + ((py - a.y) / (b.y - a.y)) * (b.x - a.x)); }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) { const xa = Math.max(0, Math.ceil((xs[k] - ox) / res - 0.5)), xb = Math.min(w - 1, Math.floor((xs[k + 1] - ox) / res - 0.5)); for (let x = xa; x <= xb; x++) cov[y * w + x] = 1; }
      }
    }
    // Lücken schließen: nicht abgedeckte Reste (z. B. abgerundete Mittelbalken) als eigene kurze Säulen
    {
      const seen = new Uint8Array(w * h), minB = Math.pow(0.6 / res, 2), ext = 0.15;
      for (let i0 = 0; i0 < w * h; i0++) {
        if (!shape[i0] || cov[i0] || seen[i0]) continue;
        const px = [], st = [i0]; seen[i0] = 1;
        while (st.length) {
          const q = st.pop(); px.push(q); const x = q % w, y = (q / w) | 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const k = yy * w + xx; if (shape[k] && !cov[k] && !seen[k]) { seen[k] = 1; st.push(k); } }
        }
        if (px.length < minB) continue;
        let cx = 0, cy = 0; for (const q of px) { cx += q % w; cy += (q / w) | 0; } cx /= px.length; cy /= px.length;
        let best = null;
        for (let k = 0; k < 36; k++) {
          const an = (k * Math.PI) / 36, ux = Math.cos(an), uy = Math.sin(an);
          let lo = Infinity, hi = -Infinity;
          for (const q of px) { const v = ((q % w) - cx) * ux + (((q / w) | 0) - cy) * uy; if (v < lo) lo = v; if (v > hi) hi = v; }
          if (!best || hi - lo < best.wd) best = { wd: hi - lo, u: { x: ux, y: uy }, d: { x: -uy, y: ux } };
        }
        if (best.wd * res < 0.35) continue; // nur Randsaum, kein eigener Strich
        // gedrungener Rest (Mittelarm einer runden 3): Stiche parallel zur Laufrichtung des nächsten Strichs
        {
          let wdMax = 0;
          for (let k = 0; k < 36; k++) { const an = (k * Math.PI) / 36, ux = Math.cos(an), uy = Math.sin(an); let lo = Infinity, hi = -Infinity; for (const q of px) { const v = ((q % w) - cx) * ux + (((q / w) | 0) - cy) * uy; if (v < lo) lo = v; if (v > hi) hi = v; } wdMax = Math.max(wdMax, hi - lo); }
          if (wdMax < 1.8 * best.wd && columns.length) {
            const cm = toMM(cx, cy); let bd = Infinity, tg = null;
            for (const col of columns) for (let i = 2; i + 1 < col.length; i += 2) { const m0 = G.lerp(col[i - 2], col[i - 1], 0.5), m1 = G.lerp(col[i], col[i + 1], 0.5), d = G.dist(m1, cm); if (d < bd && G.dist(m0, m1) > 1e-6) { bd = d; tg = norm({ x: m1.x - m0.x, y: m1.y - m0.y }); } }
            if (tg) best = { wd: best.wd, u: tg, d: { x: -tg.y, y: tg.x } };
          }
        }
        const bins = new Map(), stp = Math.max(1, Math.round(0.1 / res));
        for (const q of px) {
          const x = (q % w) - cx, y = ((q / w) | 0) - cy, t = Math.round((x * best.d.x + y * best.d.y) / stp), v = x * best.u.x + y * best.u.y;
          const b = bins.get(t); if (!b) bins.set(t, [v, v]); else { if (v < b[0]) b[0] = v; if (v > b[1]) b[1] = v; }
        }
        const ts = [...bins.keys()].sort((a, b) => a - b);
        if (ts.length < 2) continue;
        const col = [], e = ext / res;
        for (const t of ts) {
          const [lo, hi] = bins.get(t), tt = t * stp;
          const P = (v) => toMM(cx + best.d.x * tt + best.u.x * v, cy + best.d.y * tt + best.u.y * v);
          const a = P(lo - e - 0.5), b = P(hi + e + 0.5);
          col.push({ ...a, c: false }, { ...b, c: false }); widths.push(G.dist(a, b));
        }
        columns.push(col);
        for (const q of px) cov[q] = 1;
      }
    }
    let inter = 0, uni = 0;
    for (let i = 0; i < w * h; i++) { if (cov[i] && shape[i]) inter++; if (cov[i] || shape[i]) uni++; }
    return { columns, widths, pieces, iou: uni ? inter / uni : 0, cuts: cuts.length, dbg: opts.debug ? { cuts, edges: [...active].map((i) => edges[i]), chains: chains.map((c) => c.map((x) => x.g)) } : null };
  }

  HW.satinauto = { distanceTransform, thin, shapeToColumns, reverseColA, orderColumns, rayDist, blockColumns };
})(typeof window !== 'undefined' ? window : globalThis);
