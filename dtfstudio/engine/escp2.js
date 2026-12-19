/* DTFStudio – ESC/P2-Ausgabe (eigener Softweave, 2-Bit-Tropfen, TIFF-PackBits).
   Protokollwerte für den XP-15000 nach der öffentlichen Gutenprint-Druckerbeschreibung (model_132),
   der Code selbst ist eigenständig geschrieben.

   Weave-Prinzip: Düse j trifft in Durchgang k die Zeile w = k·F + j·S (S = Düsenabstand in Zeilen).
   Mit ggT(F, S) = 1 und m = P·F aktiven Düsen wird jede Zeile genau P-mal getroffen (P = Durchgänge je Zeile).
   Die P Treffer einer Zeile liegen in den Durchgängen k0, k0+S, … → Spaltenphase = floor(k/S) mod H.
   "Weiß oben": Farbe nutzt die zuerst druckenden Düsen (hohe j), Weiß die späteren (niedrige j). */
(function (root) {
  'use strict';

  /* ---------- Hilfen ---------- */
  function gcd(a, b) { while (b) { const t = a % b; a = b; b = t; } return a; }

  class ByteSink {
    constructor(onChunk, size = 1 << 20) { this.onChunk = onChunk; this.buf = new Uint8Array(size); this.n = 0; this.total = 0; }
    ensure(k) { if (this.n + k > this.buf.length) { this.flush(); if (k > this.buf.length) this.buf = new Uint8Array(k * 2); } }
    byte(b) { this.ensure(1); this.buf[this.n++] = b & 255; }
    bytes(arr, len = arr.length) { this.ensure(len); this.buf.set(len === arr.length ? arr : arr.subarray(0, len), this.n); this.n += len; }
    str(s) { this.ensure(s.length); for (let i = 0; i < s.length; i++) this.buf[this.n++] = s.charCodeAt(i) & 255; }
    u16(v) { this.byte(v); this.byte(v >> 8); }
    u32(v) { v = v >>> 0; this.byte(v); this.byte(v >> 8); this.byte(v >> 16); this.byte(v >> 24); }
    /* ESC ( X + Länge + Parameter */
    cmd(letter, params) { this.byte(0x1b); this.byte(0x28); this.str(letter); this.u16(params.length); this.bytes(Uint8Array.from(params)); }
    flush() { if (this.n) { this.onChunk(this.buf.slice(0, this.n)); this.total += this.n; this.n = 0; } }
  }
  const le32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];

  /* TIFF-PackBits einer Zeile (src, len) → schreibt in dst ab 0, gibt Länge zurück */
  function packbits(src, len, dst) {
    let i = 0, o = 0;
    while (i < len) {
      // Wiederholung suchen
      let run = 1;
      while (i + run < len && run < 128 && src[i + run] === src[i]) run++;
      if (run >= 2) { dst[o++] = 257 - run; dst[o++] = src[i]; i += run; continue; }
      // Literal bis zur nächsten Wiederholung (≥3 gleiche) oder 128
      const start = i; i++;
      while (i < len && i - start < 128) {
        if (i + 2 < len && src[i] === src[i + 1] && src[i] === src[i + 2]) break;
        i++;
      }
      const n = i - start; dst[o++] = n - 1;
      for (let k = 0; k < n; k++) dst[o++] = src[start + k];
    }
    return o;
  }
  function unpackbits(src, pos, outLen, dst) {
    let o = 0;
    while (o < outLen) {
      const c = src[pos++];
      if (c < 128) { for (let k = 0; k <= c; k++) dst[o++] = src[pos++]; }
      else if (c > 128) { const n = 257 - c, v = src[pos++]; for (let k = 0; k < n; k++) dst[o++] = v; }
    }
    return pos;
  }

  /* ---------- Weave-Plan ---------- */
  function planWeave(head, mode, layerSplit) {
    const N = head.nozzles;
    const S = Math.round(head.nozzleSepBase * mode.vres / head.baseSep); // Zeilen zwischen Düsen
    const H = Math.max(1, Math.round(mode.hres / mode.headXdpi));       // horizontale Phasen
    const V = Math.max(1, mode.vpasses || 1);                            // zusätzliche Überdeckung
    const P = H * V;
    const perLayer = layerSplit ? Math.floor(N / 2) : N;
    let F = Math.floor(perLayer / P);
    while (F > 1 && gcd(F, S) !== 1) F--;
    if (F < 1) throw new Error('Druckmodus nicht möglich: zu viele Durchgänge für die Düsenzahl');
    const m = P * F;
    return { N, S, H, V, P, F, m, colorJ0: N - m, whiteJ0: layerSplit ? 0 : N - m };
  }

  /* ---------- Job schreiben ----------
     job = {
       profile, mode, width (px, Druckauflösung), height (px), leftPx, topMm,
       channels: [{code, offsetRows, role:'color'|'white'}]  (Reihenfolge = rowProvider-Index),
       layerSplit (Weiß oben), bidirectional, media: {path:'rear'}, getRow(ch, r) → Uint8Array|null (2 Bit gepackt, Breite width)
       onChunk(Uint8Array), onProgress(frac)
     } */
  function writeJob(job) {
    const P0 = job.profile, mode = job.mode;
    const sink = new ByteSink(job.onChunk);
    const W = job.width, Himg = job.height;
    const wv = planWeave(P0.head, mode, job.layerSplit);
    const { S, H, V, F, m } = wv;
    const vres = mode.vres, hres = mode.hres;
    const chans = job.channels.map((c) => ({ ...c, off: Math.round((c.offset360 || 0) * vres / 360), j0: c.role === 'white' ? wv.whiteJ0 : wv.colorJ0 }));
    const maxOff = Math.max(0, ...chans.map((c) => c.off));
    const T = (wv.N - 1) * S;                         // Vorlauf: ab hier ist jede Zeile voll gedeckt
    const lastW = T + maxOff + Himg - 1;
    const lw = Math.ceil(W / H);                      // Pixel je Durchgangszeile
    const nwidth = 2 * Math.ceil(lw / 8);             // Bytes je Zeile (2 Bit)
    const pageWpt = P0.maxWidthPt;
    const topPt = (job.topMm || 3) / 25.4 * 72;
    const lenPt = topPt + (T + maxOff + Himg + 2 * S) / vres * 72 + 36;

    /* --- Jobanfang --- */
    sink.bytes(Uint8Array.from([0, 0, 0, 0x1b, 0x01])); sink.str('@EJL 1284.4\n@EJL     \n'); sink.bytes(Uint8Array.from([0x1b, 0x40]));
    sink.bytes(Uint8Array.from([0x1b, 0x40]));
    // Remote-Modus
    sink.cmd('R', [0, ...'REMOTE1'.split('').map((c) => c.charCodeAt(0))]);
    sink.str('SN'); sink.bytes(Uint8Array.from([1, 0, 0]));
    const pp = (P0.paperPath && P0.paperPath[job.media?.path || 'rear']) || [1, 0];
    sink.str('PP'); sink.bytes(Uint8Array.from([3, 0, 0, pp[0], pp[1]]));
    if (P0.sendMediaInfo) { sink.str('MI'); sink.bytes(Uint8Array.from([4, 0, 0, 1, job.media?.code ?? 0, 99])); }
    sink.bytes(Uint8Array.from([0x1b, 0, 0, 0]));
    /* --- Seite einrichten --- */
    sink.cmd('G', [1]);
    const us = P0.unitScale;
    sink.cmd('U', [us / vres, us / vres, us / hres, us & 255, us >> 8]);
    sink.cmd('K', [0, 2]);
    sink.cmd('i', [0]);                                // Drucker-Microweave aus (wir weben selbst)
    const uni = job.bidirectional === false || (job.bidirectional == null && hres * vres * wv.P >= 2073600);
    sink.bytes(Uint8Array.from([0x1b, 0x55, uni ? 1 : 0]));
    sink.cmd('e', [0, mode.dotMode]);
    const rs = P0.resolutionScale;
    sink.cmd('D', [rs & 255, rs >> 8, Math.round(rs * P0.head.nozzleSepBase / P0.head.baseSep), Math.round(rs / mode.headXdpi)]);
    const pmu = vres;
    const pageLen = Math.round((lenPt + 24) * pmu / 72);
    sink.cmd('C', le32(pageLen));
    const ivo = Math.round(P0.initialVerticalOffset * pmu / P0.head.baseSep);
    const top = Math.round(pmu * topPt / 72) + ivo, bot = Math.round(pmu * (lenPt - 9) / 72);
    sink.cmd('c', [...le32(top), ...le32(bot)]);
    sink.cmd('S', [...le32(Math.round(pageWpt * pmu / 72)), ...le32(pageLen)]);
    sink.cmd('m', [mode.vres >= 720 ? 0x51 : 0x41]);

    /* --- Zeilenpuffer (Ring) --- */
    const rowBytes = Math.ceil(W / 4);
    const RING = 1 << Math.ceil(Math.log2(wv.N * S + maxOff + 8));
    const ring = chans.map(() => ({ rows: new Array(RING).fill(null), idx: new Int32Array(RING).fill(-1) }));
    let produced = -1;
    const need = (r) => { while (produced < r) { produced++; if (produced >= Himg) continue; for (let c = 0; c < chans.length; c++) { const row = job.getRow(c, produced); const rg = ring[c]; rg.rows[produced & (RING - 1)] = row; rg.idx[produced & (RING - 1)] = produced; } } };
    const rowOf = (c, r) => { if (r < 0 || r >= Himg) return null; const rg = ring[c], s = r & (RING - 1); return rg.idx[s] === r ? rg.rows[s] : null; };

    const line = new Uint8Array(nwidth), comp = new Uint8Array(nwidth * 2 + 16);
    const passBuf = new Uint8Array((nwidth * 2 + 16) * wv.N);
    let lastStart = 0, firstMove = true, k = 0;
    const totalPasses = Math.ceil((lastW + 1) / F) + 1;

    /* Bitmuster der Phase/Überdeckung aus einer Vollzeile holen */
    function extract(src, ph, vsub, r) {
      line.fill(0);
      if (!src) return false;
      let any = false;
      for (let i = 0, x = ph; x < W; i++, x += H) {
        if (V > 1 && ((i + r) % V) !== vsub) continue;
        const d = (src[x >> 2] >> ((3 - (x & 3)) << 1)) & 3;
        if (d) { line[i >> 2] |= d << ((3 - (i & 3)) << 1); any = true; }
      }
      return any;
    }

    for (;; k++) {
      const start = k * F;
      if (start > lastW) break;
      need(start + (wv.N - 1) * S - T);
      const ph = Math.floor(k / S) % H;
      let movedThisPass = false;
      for (let c = 0; c < chans.length; c++) {
        const ch = chans[c];
        let o = 0, anyLine = false;
        for (let j = 0; j < wv.N; j++) {
          let has = false;
          if (j >= ch.j0 && j < ch.j0 + m) {
            const w = start + j * S, r = w - T - ch.off;
            const hit = Math.floor((ch.j0 + m - 1 - j) / F);   // wievielter Treffer dieser Zeile
            has = extract(rowOf(c, r), ph, Math.floor(hit / H), r);
          }
          if (has) { o += packbits(line, nwidth, passBuf.subarray(o)); anyLine = true; }
          else { // Leerzeile
            let rest = nwidth;
            while (rest > 0) { const n = Math.min(128, rest); if (n >= 2) { passBuf[o++] = 257 - n; passBuf[o++] = 0; } else { passBuf[o++] = 0; passBuf[o++] = 0; } rest -= n; }
          }
        }
        if (!anyLine) continue;
        if (!movedThisPass) {
          sink.cmd('v', le32(start - lastStart)); lastStart = start; movedThisPass = true; firstMove = false;
        }
        sink.cmd('$', le32((job.leftPx || 0) + ph));
        sink.byte(0x1b); sink.byte(0x69); sink.byte(ch.code); sink.byte(1); sink.byte(2); sink.u16(nwidth); sink.u16(wv.N);
        sink.bytes(passBuf, o);
        sink.byte(0x0d);
      }
      if (job.onProgress && (k & 15) === 0) job.onProgress(Math.min(1, k / totalPasses));
    }
    /* --- Ende --- */
    sink.byte(0x0c);
    sink.bytes(Uint8Array.from([0x1b, 0x40]));
    sink.cmd('R', [0, ...'REMOTE1'.split('').map((c) => c.charCodeAt(0))]);
    sink.str('LD'); sink.bytes(Uint8Array.from([0, 0]));
    sink.str('JE'); sink.bytes(Uint8Array.from([1, 0, 0]));
    sink.bytes(Uint8Array.from([0x1b, 0, 0, 0]));
    sink.flush();
    if (job.onProgress) job.onProgress(1);
    return { bytes: sink.total, weave: wv, leadRows: T, passes: k };
  }

  /* ---------- Wartung (Remote-Befehle) ---------- */
  function remoteJob(cmds) {
    const out = [];
    const push = (...a) => a.forEach((x) => (typeof x === 'string' ? out.push(...x.split('').map((c) => c.charCodeAt(0))) : out.push(...x)));
    push([0, 0, 0, 0x1b, 0x01], '@EJL 1284.4\n@EJL     \n', [0x1b, 0x40, 0x1b, 0x40]);
    push([0x1b, 0x28, 0x52, 8, 0, 0], 'REMOTE1');
    for (const c of cmds) push(c.name, c.args);
    push([0x1b, 0, 0, 0]);
    return Uint8Array.from(out);
  }
  const maintenance = {
    nozzleCheck: () => remoteJob([{ name: 'NC', args: [2, 0, 0, 0] }]),
    cleanHead: () => remoteJob([{ name: 'CH', args: [2, 0, 0, 0] }]),
  };

  /* ---------- Decoder (Selbsttest): ESC/P2-Strom → Bitmaps je Farbcode ---------- */
  function decode(bytes, opts) {
    const planes = {}; let y = 0, x0 = 0, i = 0;
    const W = opts.width, Hrows = opts.rows, hres = opts.hres, S = opts.S, H = Math.round(hres / opts.headXdpi);
    const stats = { passes: 0, cmds: {} };
    const tmp = new Uint8Array(1 << 16);
    while (i < bytes.length) {
      const b = bytes[i];
      if (b === 0x1b && bytes[i + 1] === 0x28) {
        const L = bytes[i + 3] | (bytes[i + 4] << 8), letter = String.fromCharCode(bytes[i + 2]);
        const p = bytes.subarray(i + 5, i + 5 + L);
        stats.cmds[letter] = (stats.cmds[letter] || 0) + 1;
        if (letter === 'v') y += p[0] | (p[1] << 8) | (p[2] << 16) | (p[3] << 24);
        if (letter === '$') x0 = p[0] | (p[1] << 8) | (p[2] << 16) | (p[3] << 24);
        if (letter === 'R') { // Remote bis ESC 00 00 00 überspringen
          i += 5 + L; while (!(bytes[i] === 0x1b && bytes[i + 1] === 0 && bytes[i + 2] === 0 && bytes[i + 3] === 0)) i++; i += 4; continue;
        }
        i += 5 + L; continue;
      }
      if (b === 0x1b && bytes[i + 1] === 0x69) {
        const code = bytes[i + 2], nw = bytes[i + 5] | (bytes[i + 6] << 8), nl = bytes[i + 7] | (bytes[i + 8] << 8);
        i += 9; stats.passes++;
        const pl = planes[code] || (planes[code] = { data: new Uint8Array(W * Hrows), hits: new Uint8Array(W * Hrows) });
        for (let j = 0; j < nl; j++) {
          i = unpackbits(bytes, i, nw, tmp);
          const row = y + j * S - opts.rowOffset;
          for (let q = 0; q < nw * 4; q++) {
            const d = (tmp[q >> 2] >> ((3 - (q & 3)) << 1)) & 3; if (!d) continue;
            const x = (x0 - (opts.leftPx || 0)) + q * H;
            if (row < 0 || row >= Hrows || x >= W) { stats.outside = (stats.outside || 0) + 1; continue; }
            const p = row * W + x; if (pl.data[p]) stats.double = (stats.double || 0) + 1; pl.data[p] = d; pl.hits[p]++;
          }
        }
        if (bytes[i] === 0x0d) i++;
        continue;
      }
      if (b === 0x1b && bytes[i + 1] === 0x40) { i += 2; continue; }
      if (b === 0x1b && bytes[i + 1] === 0x55) { i += 3; continue; }
      if (b === 0x1b && bytes[i + 1] === 0x01) { i += 2; continue; }
      i++;
    }
    return { planes, stats };
  }

  const api = { planWeave, writeJob, packbits, unpackbits, maintenance, remoteJob, decode };
  root.DTF = root.DTF || {}; root.DTF.escp2 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
