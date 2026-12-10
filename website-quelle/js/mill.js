// Fräsen: ein Holzblock in 3D, der Fräser räumt beim Scrollen Bahn für Bahn die Tasche aus.
import * as THREE from 'three';

const MW = 640, MH = 320;         // Auflösung der Höhenkarte
const BW = 2.2, BH = 1.1, BD = .22; // Blockmaße (Welt)
const DEPTH = .03;                 // Frästiefe

export function initMill({ root, canvas, woodUrl, word, onProgress }) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  const small = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 50);

  scene.add(new THREE.HemisphereLight(0xfff3e6, 0x2a2420, .6));
  const sun = new THREE.DirectionalLight(0xfff4e8, 3.4);
  sun.position.set(-1.8, 2.6, 1.9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.2, bottom: -1.2, near: .5, far: 8 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .01;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffb27a, .8); rim.position.set(2, -1, 1.2); scene.add(rim);

  // Höhen- und Farbkarte (werden beim Fräsen Pixel für Pixel geändert)
  const hC = document.createElement('canvas'); hC.width = MW; hC.height = MH;
  const hX = hC.getContext('2d'); hX.fillStyle = '#fff'; hX.fillRect(0, 0, MW, MH);
  const hImg = hX.getImageData(0, 0, MW, MH);
  const cC = document.createElement('canvas'); cC.width = MW; cC.height = MH;
  const sC = document.createElement('canvas'); sC.width = MW; sC.height = MH; const sX = sC.getContext('2d');
  const dC = document.createElement('canvas'); dC.width = MW; dC.height = MH; const dX = dC.getContext('2d');
  const iC = document.createElement('canvas'); iC.width = MW; iC.height = MH; const iX = iC.getContext('2d');
  const pkC = document.createElement('canvas'); pkC.width = MW; pkC.height = MH; const pkX = pkC.getContext('2d');
  const floorC = document.createElement('canvas'); floorC.width = MW; floorC.height = MH; const flX = floorC.getContext('2d');
  function makeFloor() {
    flX.fillStyle = '#a8764a'; flX.fillRect(0, 0, MW, MH);
    if (base) { flX.save(); flX.globalAlpha = .35; flX.filter = 'blur(3px)'; flX.drawImage(base, 0, 0, MW, MH); flX.restore(); }
    flX.fillStyle = 'rgba(110,62,25,.13)';
    for (let y = 0; y < MH; y += 4) flX.fillRect(0, y, MW, 1.4);   // Fräsrillen der Zickzack-Bahn
  }
  const cX = cC.getContext('2d');
  const hTex = new THREE.CanvasTexture(hC); hTex.colorSpace = THREE.NoColorSpace;
  const cTex = new THREE.CanvasTexture(cC); cTex.colorSpace = THREE.SRGBColorSpace;
  cTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const topGeo = new THREE.PlaneGeometry(BW, BH, small ? 240 : 400, small ? 120 : 200);
  const topMat = new THREE.MeshStandardMaterial({
    map: cTex, displacementMap: hTex, displacementScale: DEPTH, displacementBias: -DEPTH,
    roughness: .72, metalness: 0, flatShading: true,
  });
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.z = 0; top.castShadow = false; top.receiveShadow = true;   // Wandschatten stehen in der Farbkarte (günstiger)
  top.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, displacementMap: hTex, displacementScale: DEPTH, displacementBias: -DEPTH });
  const blk = new THREE.Group(); blk.add(top);
  // Seitenwände
  const woodTex = new THREE.TextureLoader().load(woodUrl, (t) => { paintBase(t.image); });
  woodTex.colorSpace = THREE.SRGBColorSpace;
  const sideMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: .8, color: 0xd8b48a });
  // Oberseite des Blocks weglassen – sonst verdeckt sie den Boden der Fräsungen
  const box = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, BD), [sideMat, sideMat, sideMat, sideMat, new THREE.MeshBasicMaterial({ visible: false }), sideMat]);
  box.position.z = -BD / 2 - .0005; box.castShadow = true; box.receiveShadow = true; blk.add(box);
  blk.rotation.x = -Math.PI / 2; scene.add(blk);
  // Maschinentisch (Nutentisch)
  const tC = document.createElement('canvas'); tC.width = 256; tC.height = 256;
  const tX = tC.getContext('2d'); tX.fillStyle = '#2b2f33'; tX.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 32) { tX.fillStyle = '#16181a'; tX.fillRect(0, i + 12, 256, 8); tX.fillStyle = '#3a3f44'; tX.fillRect(0, i + 11, 256, 1); }
  const tT = new THREE.CanvasTexture(tC); tT.wrapS = tT.wrapT = THREE.RepeatWrapping; tT.repeat.set(4, 6); tT.colorSpace = THREE.SRGBColorSpace;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: tT, metalness: .6, roughness: .45 }));
  table.rotation.x = -Math.PI / 2; table.position.y = -BD; table.receiveShadow = true; scene.add(table);

  // Fräser + Spindel
  const tool = new THREE.Group();
  const fl = document.createElement('canvas'); fl.width = 64; fl.height = 256;
  const fX = fl.getContext('2d'); const fg = fX.createLinearGradient(0, 0, 64, 0);
  fg.addColorStop(0, '#6c7177'); fg.addColorStop(.5, '#e6e9ec'); fg.addColorStop(1, '#55595e'); fX.fillStyle = fg; fX.fillRect(0, 0, 64, 256);
  fX.strokeStyle = 'rgba(20,22,25,.75)'; fX.lineWidth = 7;
  for (let i = -256; i < 512; i += 40) { fX.beginPath(); fX.moveTo(0, i); fX.lineTo(64, i + 64); fX.stroke(); }
  const flT = new THREE.CanvasTexture(fl); flT.wrapS = flT.wrapT = THREE.RepeatWrapping; flT.colorSpace = THREE.SRGBColorSpace;
  const bit = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .16, 24), new THREE.MeshStandardMaterial({ map: flT, metalness: .9, roughness: .25 }));
  bit.position.y = .08; bit.castShadow = true;
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .14, 24), new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: .95, roughness: .2 }));
  shank.position.y = .23; shank.castShadow = true;
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(.06, .05, .08, 6), new THREE.MeshStandardMaterial({ color: 0x9ea3a8, metalness: .9, roughness: .3 }));
  nut.position.y = .32; nut.castShadow = true;
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .7, 40), new THREE.MeshStandardMaterial({ color: 0x1d2023, metalness: .5, roughness: .35 }));
  spindle.position.y = .71; spindle.castShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.112, .112, .04, 40), new THREE.MeshStandardMaterial({ color: 0xc8642f, metalness: .3, roughness: .4, emissive: 0x3a1200 }));
  band.position.y = .5;
  tool.add(bit, shank, nut, spindle, band); scene.add(tool);

  // Späne
  const NC = 380;
  const cp = new Float32Array(NC * 3), cv = new Float32Array(NC * 3), cl = new Float32Array(NC);
  const chipGeo = new THREE.BufferGeometry(); chipGeo.setAttribute('position', new THREE.BufferAttribute(cp, 3));
  const chips = new THREE.Points(chipGeo, new THREE.PointsMaterial({ color: 0xe3c08f, size: small ? .012 : .009, sizeAttenuation: true }));
  scene.add(chips);
  let cI = 0;
  function chip(x, z) {
    for (let k = 0; k < 3; k++) {
      const i = cI = (cI + 1) % NC; const a = Math.random() * Math.PI * 2, v = .3 + Math.random() * .9;
      cp[i * 3] = x; cp[i * 3 + 1] = -.02; cp[i * 3 + 2] = z;
      cv[i * 3] = Math.cos(a) * v; cv[i * 3 + 1] = .4 + Math.random() * 1.1; cv[i * 3 + 2] = Math.sin(a) * v; cl[i] = 1;
    }
  }

  // ---- Werkzeugbahn aus dem Wort ----
  const mC = document.createElement('canvas'); mC.width = MW; mC.height = MH;
  const mX = mC.getContext('2d');
  let order = null, path = [], pathLen = 0, total = 0;
  function makeJob() {
    mX.fillStyle = '#000'; mX.fillRect(0, 0, MW, MH);
    mX.fillStyle = '#fff'; mX.textAlign = 'center'; mX.textBaseline = 'middle';
    let fs = MH * .62; mX.font = `${fs}px Anton, Impact, sans-serif`;
    while (mX.measureText(word).width > MW * .84 && fs > 20) { fs -= 4; mX.font = `${fs}px Anton, Impact, sans-serif`; }
    mX.fillText(word, MW / 2, MH * .53);
    // Rahmen-Nut
    mX.strokeStyle = '#fff'; mX.lineWidth = MH * .035; mX.strokeRect(MW * .035, MH * .07, MW * .93, MH * .86);
    const m = mX.getImageData(0, 0, MW, MH).data;
    // Zeilenweise Taschenbahn (Zickzack), jede Zeile = 4 Pixel Zustellung
    const step = 4, list = [];
    path = []; pathLen = 0;
    let dir = 1;
    for (let y = 0; y < MH; y += step) {
      const spans = [];
      let s = -1;
      for (let x = 0; x < MW; x++) {
        let on = false;
        for (let k = 0; k < step && y + k < MH; k++) if (m[((y + k) * MW + x) * 4] > 127) { on = true; break; }
        if (on && s < 0) s = x;
        if ((!on || x === MW - 1) && s >= 0) { spans.push([s, on ? x : x - 1]); s = -1; }
      }
      if (!spans.length) continue;
      const row = dir > 0 ? spans : spans.map(([a, b]) => [b, a]).reverse();
      for (const [a, b] of row) {
        const len = Math.abs(b - a) + 1;
        path.push({ y: y + step / 2, a, b, t0: pathLen, len });
        // Pixel dieser Spanne in Bahnreihenfolge
        const lo = Math.min(a, b), hi = Math.max(a, b);
        for (let x = lo; x <= hi; x++) {
          for (let k = 0; k < step && y + k < MH; k++) {
            const p = (y + k) * MW + x;
            if (m[p * 4] > 127) list.push(p, pathLen + (dir > 0 ? x - lo : hi - x));
          }
        }
        pathLen += len;
      }
      dir = -dir;
    }
    // nach Zeitpunkt sortieren
    const n = list.length / 2, idx = new Uint32Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    idx.sort((i, j) => list[i * 2 + 1] - list[j * 2 + 1]);
    order = new Uint32Array(n); const times = new Float32Array(n);
    for (let i = 0; i < n; i++) { order[i] = list[idx[i] * 2]; times[i] = list[idx[i] * 2 + 1]; }
    order.times = times;
    total = n;
  }

  let base = null;
  makeFloor();
  function paintBase(im) {
    base = im; makeFloor();
    cX.drawImage(im, 0, 0, cC.width, cC.height);
    cTex.needsUpdate = true;
    carved = 0; carve(want);
  }

  let carved = 0, want = 0;
  function carve(p) {
    if (!order) return;
    const tNow = p * pathLen;
    let n = carved;
    const T = order.times;
    if (T.length && tNow >= T[T.length - 1]) n = total;
    else { while (n < total && T[n] <= tNow) n++; while (n > 0 && T[n - 1] > tNow) n--; }
    if (n === carved) return;
    const d = hImg.data;
    const lo = Math.min(n, carved), hi = Math.max(n, carved), v = n > carved ? 0 : 255;
    for (let i = lo; i < hi; i++) { const q = order[i] * 4; d[q] = d[q + 1] = d[q + 2] = v; }
    hX.putImageData(hImg, 0, 0);
    // Farbkarte: Taschengrund dunkler, mit Fräsrillen
    // Tasche (weiß) = Umkehrung der Höhenkarte
    iX.globalCompositeOperation = 'source-over'; iX.fillStyle = '#fff'; iX.fillRect(0, 0, MW, MH);
    iX.globalCompositeOperation = 'difference'; iX.drawImage(hC, 0, 0);
    // Oberfläche: Holz × Höhenkarte (Tasche schwarz)
    cX.save(); cX.globalCompositeOperation = 'source-over';
    if (base) cX.drawImage(base, 0, 0, cC.width, cC.height);
    cX.globalCompositeOperation = 'multiply'; cX.drawImage(hC, 0, 0); cX.restore();
    // Taschengrund: frisch gefrästes, helleres Holz mit Fräsrillen × Tasche, dazuaddieren
    pkX.globalCompositeOperation = 'source-over'; pkX.drawImage(floorC, 0, 0);
    pkX.globalCompositeOperation = 'multiply'; pkX.drawImage(iC, 0, 0);
    cX.save(); cX.globalCompositeOperation = 'lighter'; cX.drawImage(pkC, 0, 0); cX.restore();
    // Schatten der Taschenwände (Licht von links vorn): Taschengrund, dessen Nachbar zum Licht hin noch Oberfläche ist
    sX.globalCompositeOperation = 'source-over'; sX.drawImage(iC, 0, 0);
    sX.globalCompositeOperation = 'multiply'; sX.drawImage(hC, 11, -7); sX.drawImage(hC, 6, -4);
    dX.globalCompositeOperation = 'source-over'; dX.fillStyle = '#fff'; dX.fillRect(0, 0, MW, MH);
    dX.globalCompositeOperation = 'difference'; dX.globalAlpha = .62; dX.drawImage(sC, 0, 0); dX.globalAlpha = 1;
    cX.save(); cX.globalCompositeOperation = 'multiply'; cX.drawImage(dC, 0, 0); cX.restore();
    cTex.needsUpdate = true; hTex.needsUpdate = true;
    carved = n;
  }

  function toolAt(p) {
    const tNow = p * pathLen;
    let lo = 0, hi = path.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (path[mid].t0 <= tNow) lo = mid; else hi = mid - 1; }
    const s = path[lo]; if (!s) return { x: 0, y: 0 };
    const f = Math.min(1, Math.max(0, (tNow - s.t0) / s.len));
    return { x: s.a + (s.b - s.a) * f, y: s.y };
  }

  // ---- Größe / Kamera ----
  function resize() {
    const r = root.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
    const portrait = cam.aspect < 1.1;
    dist = portrait ? 5.2 / Math.max(.6, cam.aspect) : 3.1;
  }
  let dist = 3.1;
  addEventListener('resize', resize); resize();

  let prog = 0, shown = 0, spinA = 0, visible = false, last = performance.now(), down = 0;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) { last = performance.now(); loop(); } });
  io.observe(root);

  const start = () => { makeJob(); carved = 0; carve(want); };
  (document.fonts ? document.fonts.load('80px Anton').then(start, start) : Promise.resolve().then(start));

  let mxp = 0, myp = 0, wake = 0;
  root.addEventListener('pointermove', (e) => { const r = root.getBoundingClientRect(); mxp = (e.clientX - r.left) / r.width - .5; myp = (e.clientY - r.top) / r.height - .5; wake = performance.now(); if (visible) loop(); }, { passive: true });

  let raf = 0, frameN = 0;
  function loop() {
    cancelAnimationFrame(raf);
    if (!visible) return;
    raf = requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
    const prev = shown;
    shown += (prog - shown) * Math.min(1, dt * 8);
    if (Math.abs(prog - shown) < 1e-4) shown = prog;
    // Texturen nur jedes zweite Bild hochladen (oder am Ziel) – spart viel GPU-Zeit
    want = shown; if ((++frameN & 1) === 0 || shown === prog) carve(shown);
    const moving = Math.abs(shown - prev) > 1e-5 && shown > 0 && shown < 1;
    const tp = path.length ? toolAt(shown) : { x: MW / 2, y: MH / 2 };
    const wx = (tp.x / MW - .5) * BW, wz = (tp.y / MH - .5) * BH;
    const working = shown > 0.001 && shown < .999;
    down += ((working ? 1 : 0) - down) * .1;
    tool.position.set(wx, -DEPTH * down + (1 - down) * .25, wz);
    spinA += dt * (working ? 60 : 4); bit.rotation.y = spinA; flT.offset.y = -spinA * .15;
    if (moving) chip(wx, wz);
    for (let i = 0; i < NC; i++) {
      if (cl[i] <= 0) continue;
      cv[i * 3 + 1] -= 4.5 * dt;
      cp[i * 3] += cv[i * 3] * dt * .4; cp[i * 3 + 1] += cv[i * 3 + 1] * dt * .4; cp[i * 3 + 2] += cv[i * 3 + 2] * dt * .4;
      if (cp[i * 3 + 1] < -.03 && Math.abs(cp[i * 3]) < BW / 2 && Math.abs(cp[i * 3 + 2]) < BH / 2) { cp[i * 3 + 1] = -.0; cv[i * 3] = cv[i * 3 + 1] = cv[i * 3 + 2] = 0; }
      cl[i] -= dt * .35; if (cl[i] <= 0) cp[i * 3 + 1] = -99;
    }
    chipGeo.attributes.position.needsUpdate = true;
    // Kamera kreist leicht mit dem Fortschritt + Maus
    const a = -.5 + shown * .9 + mxp * .25;
    const el = .78 - myp * .12;
    cam.position.set(Math.sin(a) * dist * Math.cos(el), Math.sin(el) * dist, Math.cos(a) * dist * Math.cos(el));
    cam.lookAt(0, -.08, 0);
    renderer.render(scene, cam);
    onProgress && onProgress(shown, tp, path.length);
    // Leerlauf: nichts bewegt sich mehr → Schleife anhalten (Maus/Scroll weckt sie wieder)
    let chipsAlive = false; for (let i = 0; i < NC; i++) if (cl[i] > 0) { chipsAlive = true; break; }
    if (shown === prog && !chipsAlive && Math.abs(down - (working ? 1 : 0)) < .01 && now - wake > 600) cancelAnimationFrame(raf);
  }

  return { set(p) { prog = Math.max(0, Math.min(1, p)); wake = performance.now(); if (visible) loop(); }, resize };
}
