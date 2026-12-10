// Fräsen: ein Holzblock in 3D, der Fräser räumt beim Scrollen Bahn für Bahn die Tasche aus.
import * as THREE from 'three';

const MW = 640, MH = 320;         // Raster der Werkzeugbahn
const HW = 400, HH = 200;          // Höhenkarte (= Netzauflösung)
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

  // Farbkarte in hoher Auflösung (scharfe Kanten), Höhenkarte klein und weichgezeichnet (glatte Wände)
  const W2 = small ? 1024 : 1536, H2 = W2 / 2, K = W2 / MW;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [hC, hX] = mk(HW, HH); hX.fillStyle = '#fff'; hX.fillRect(0, 0, HW, HH);
  const [hR, hRX] = mk(HW, HH);
  const [cC] = mk(W2, H2);
  const [kC, kX] = mk(W2, H2);      // gefräste Fläche (Alpha-Maske)
  const [sC, sX] = mk(W2, H2);
  const [pkC, pkX] = mk(W2, H2);
  const [mHC, mHX] = mk(W2, H2);    // Wort + Rahmen in voller Auflösung
  const [floorC, flX] = mk(W2, H2);
  function makeFloor() {
    flX.fillStyle = '#a8764a'; flX.fillRect(0, 0, W2, H2);
    if (base) { flX.save(); flX.globalAlpha = .35; flX.filter = `blur(${3 * K}px)`; flX.drawImage(base, 0, 0, W2, H2); flX.restore(); }
    flX.fillStyle = 'rgba(110,62,25,.13)';
    for (let y = 0; y < H2; y += 4 * K) flX.fillRect(0, y, W2, 1.4 * K);   // Fräsrillen der Zickzack-Bahn
  }
  const hTex = new THREE.CanvasTexture(hC); hTex.colorSpace = THREE.NoColorSpace; hTex.image = hR;
  const cTex = new THREE.CanvasTexture(cC); cTex.colorSpace = THREE.SRGBColorSpace;
  cTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const topGeo = new THREE.PlaneGeometry(BW, BH, HW, HH);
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
  let ready = false, path = [], pathLen = 0;
  function drawWord(x, W, H, col) {
    x.fillStyle = col; x.strokeStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = H * .62; x.font = `${fs}px Anton, Impact, sans-serif`;
    while (x.measureText(word).width > W * .84 && fs > 20) { fs -= 2; x.font = `${fs}px Anton, Impact, sans-serif`; }
    x.fillText(word, W / 2, H * .53);
    x.lineWidth = H * .035; x.strokeRect(W * .035, H * .07, W * .93, H * .86);   // Rahmen-Nut
  }
  function makeJob() {
    mX.fillStyle = '#000'; mX.fillRect(0, 0, MW, MH); drawWord(mX, MW, MH, '#fff');
    mHX.clearRect(0, 0, W2, H2); drawWord(mHX, W2, H2, '#fff');
    const m = mX.getImageData(0, 0, MW, MH).data;
    // Zeilenweise Taschenbahn (Zickzack), jede Zeile = 4 Pixel Zustellung
    const step = 4;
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
        path.push({ y: y + step / 2, top: y, a, b, t0: pathLen, len });
        pathLen += len;
      }
      dir = -dir;
    }
    ready = true;
  }

  let base = null;
  makeFloor();
  function paintBase(im) {
    base = im; makeFloor();
    carved = -1; carve(want);
  }

  let carved = -1, want = 0;
  function carve(p) {
    if (!ready) return;
    const tNow = p * pathLen;
    let key, row = 0, cut = 0, d = 1;
    if (tNow >= pathLen) key = 'all';
    else {
      let lo = 0, hi = path.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (path[mid].t0 <= tNow) lo = mid; else hi = mid - 1; }
      const s = path[lo]; if (!s) return;
      const f = Math.min(1, Math.max(0, (tNow - s.t0) / s.len));
      row = s.top; cut = s.a + (s.b - s.a) * f; d = s.b >= s.a ? 1 : -1;
      key = row * 10000 + Math.round(cut * 2) * d;
    }
    if (key === carved) return;
    carved = key;
    // gefräste Fläche = Wortmaske ∩ (fertige Zeilen ∪ aktuelle Zeile bis zum Fräser)
    kX.clearRect(0, 0, W2, H2);
    kX.save();
    if (key !== 'all') {
      kX.beginPath(); kX.rect(0, 0, W2, row * K);
      if (d > 0) kX.rect(0, row * K, (cut + .5) * K, 4 * K); else kX.rect((cut - .5) * K, row * K, W2, 4 * K);
      kX.clip();
    }
    kX.drawImage(mHC, 0, 0); kX.restore();
    // Farbkarte: Holz, darüber der dunklere Taschengrund mit Fräsrillen
    const cX = cC.getContext('2d');
    cX.globalCompositeOperation = 'source-over';
    if (base) cX.drawImage(base, 0, 0, W2, H2); else { cX.fillStyle = '#e2c49c'; cX.fillRect(0, 0, W2, H2); }
    pkX.globalCompositeOperation = 'source-over'; pkX.clearRect(0, 0, W2, H2); pkX.drawImage(kC, 0, 0);
    pkX.globalCompositeOperation = 'source-in'; pkX.drawImage(floorC, 0, 0);
    cX.drawImage(pkC, 0, 0);
    // Schatten an der Wand zum Licht hin, Lichtkante an der gegenüberliegenden Wand
    const edge = (dx, dy, col, blur) => {
      sX.globalCompositeOperation = 'source-over'; sX.clearRect(0, 0, W2, H2); sX.drawImage(kC, 0, 0);
      sX.globalCompositeOperation = 'destination-out'; sX.drawImage(kC, dx * K, dy * K);
      sX.globalCompositeOperation = 'source-in'; sX.fillStyle = col; sX.fillRect(0, 0, W2, H2);
      cX.save(); cX.filter = `blur(${blur * K}px)`; cX.drawImage(sC, 0, 0); cX.restore();
    };
    edge(5, -3.5, 'rgba(45,22,6,.62)', .8);
    edge(-1.6, 1.1, 'rgba(255,236,205,.55)', .3);
    // Höhenkarte: weiß = Oberfläche, schwarz = Tasche; weichgezeichnet für glatte, schräge Wände
    hX.globalCompositeOperation = 'source-over'; hX.fillStyle = '#fff'; hX.fillRect(0, 0, HW, HH);
    hX.globalCompositeOperation = 'destination-out'; hX.drawImage(kC, 0, 0, HW, HH);
    hX.globalCompositeOperation = 'destination-over'; hX.fillStyle = '#000'; hX.fillRect(0, 0, HW, HH);
    hRX.filter = 'blur(.9px)'; hRX.drawImage(hC, 0, 0); hRX.filter = 'none';
    cTex.needsUpdate = true; hTex.needsUpdate = true;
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

  const start = () => { makeJob(); carved = -1; carve(want); };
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
