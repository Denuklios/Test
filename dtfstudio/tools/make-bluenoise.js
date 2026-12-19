/* Erzeugt eine Blue-Noise-Schwellenmaske (Void-and-Cluster, Ulichney) und schreibt engine/bluenoise.js.
   Aufruf: node tools/make-bluenoise.js [Größe=128] */
'use strict';
const fs = require('fs'), path = require('path');
const S = +(process.argv[2] || 128), N = S * S, sigma = 1.9, R = 9;
const ker = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) ker.push([dx, dy, Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma))]);
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const bin = new Uint8Array(N), E = new Float64Array(N);
function add(i, s) { const x = i % S, y = (i / S) | 0; for (const [dx, dy, w] of ker) E[((y + dy + S) % S) * S + ((x + dx + S) % S)] += s * w; }
function tightest() { let b = -1, m = -Infinity; for (let i = 0; i < N; i++) if (bin[i] && E[i] > m) { m = E[i]; b = i; } return b; }
function largestVoid() { let b = -1, m = Infinity; for (let i = 0; i < N; i++) if (!bin[i] && E[i] < m) { m = E[i]; b = i; } return b; }
// Startmuster: 10 % zufällig, dann entklumpen
const ones = Math.round(N * 0.1); let c = 0;
while (c < ones) { const i = (rnd() * N) | 0; if (!bin[i]) { bin[i] = 1; add(i, 1); c++; } }
for (;;) { const t = tightest(); bin[t] = 0; add(t, -1); const v = largestVoid(); if (v === t) { bin[t] = 1; add(t, 1); break; } bin[v] = 1; add(v, 1); }
const rank = new Int32Array(N), proto = bin.slice(), protoE = E.slice();
// Phase 1: absteigend
for (let r = ones - 1; r >= 0; r--) { const t = tightest(); bin[t] = 0; add(t, -1); rank[t] = r; }
bin.set(proto); E.set(protoE);
// Phase 2+3: aufsteigend
for (let r = ones; r < N; r++) { const v = largestVoid(); bin[v] = 1; add(v, 1); rank[v] = r; }
const out = new Uint16Array(N); for (let i = 0; i < N; i++) out[i] = Math.round((rank[i] + 0.5) / N * 65535);
const b64 = Buffer.from(out.buffer).toString('base64');
const js = `/* DTFStudio – Blue-Noise-Maske ${S}x${S} (16 Bit), erzeugt mit tools/make-bluenoise.js. Nicht von Hand ändern. */
(function (root) {
  'use strict';
  const S = ${S}, B64 = '${b64}';
  function decode() {
    let bytes;
    if (typeof Buffer !== 'undefined') bytes = Buffer.from(B64, 'base64');
    else { const s = atob(B64); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); }
    return new Uint16Array(bytes.buffer, bytes.byteOffset, S * S);
  }
  const api = { size: S, mask: decode() };
  root.DTF = root.DTF || {}; root.DTF.bluenoise = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
`;
fs.writeFileSync(path.join(__dirname, '..', 'engine', 'bluenoise.js'), js);
console.log('bluenoise', S, 'ok');
