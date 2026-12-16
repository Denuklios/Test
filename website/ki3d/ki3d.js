// KI-Büro: 3D-Mitarbeiter am Schreibtisch (Three.js, komplett im Code gebaut).
// createAgentScene(container, {color, shirt, hair, skin, seed}) -> {render(t), start(), stop(), dispose()}
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const UP = new THREE.Vector3(0, 1, 0);

export function createAgentScene(container, opts = {}) {
  const o = Object.assign({ color: '#8B2BE2', shirt: null, hair: '#3a2a22', skin: '#e9b896',
    pants: '#2f3446', seed: 7, pixelRatio: Math.min(2, window.devicePixelRatio || 1) },
    Object.fromEntries(Object.entries(opts).filter(([, v]) => v !== undefined)));
  const accent = new THREE.Color(o.color);
  const rand = rng(o.seed);

  const W = container.clientWidth || 320, H = container.clientHeight || 220;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.capture });
  renderer.setPixelRatio(o.pixelRatio);
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const view = o.view || 0.98, aspect = W / H;
  const cam = new THREE.OrthographicCamera(-view * aspect, view * aspect, view, -view, 0.1, 40);
  cam.position.set(-2.5, 2.35 + ((o.lookY ?? 0.5) - 0.5), 3.1);
  cam.lookAt(0.0, o.lookY ?? 0.5, -0.3);

  // Licht
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2ea, 1.25));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(-1.6, 3.6, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 9 });
  sun.shadow.radius = 4; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xfff1e6, 0.45); fill.position.set(2.5, 1.5, -1); scene.add(fill);

  const M = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const shirtCol = o.shirt ? new THREE.Color(o.shirt) : accent.clone();
  const mat = {
    floor: M(new THREE.Color('#f4f1fa').lerp(accent, 0.06), 0.95),
    floorEdge: M(new THREE.Color('#ddd6ec').lerp(accent, 0.1), 0.9),
    desk: M('#fbfaf8', 0.45), deskEdge: M('#e7e2da', 0.5), metal: M('#9aa0ab', 0.35, 0.6),
    dark: M('#24262d', 0.55), chair: M('#2b2d35', 0.7), plastic: M('#3a3d47', 0.5),
    shirt: M(shirtCol, 0.8), shirtDark: M(shirtCol.clone().multiplyScalar(0.82), 0.8),
    skin: M(o.skin, 0.65), hair: M(o.hair, 0.85), pants: M(o.pants, 0.85), shoe: M('#1d1f24', 0.6),
    accent: M(accent, 0.45), white: M('#ffffff', 0.4), keys: M('#eceef2', 0.5), pot: M('#e9e4dc', 0.7),
    leaf: M('#3f9a5a', 0.7), leaf2: M('#56b46f', 0.7), paper: M('#ffffff', 0.9),
  };
  const add = (geo, m, x = 0, y = 0, z = 0, parent = scene, shadow = true) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z);
    mesh.castShadow = shadow; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const rbox = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);

  // Boden-Kachel (isometrisches Diorama)
  add(rbox(2.3, 0.08, 2.0, 0.035), mat.floorEdge, 0.05, -0.045, -0.25, scene, false).receiveShadow = true;
  add(rbox(2.24, 0.02, 1.94, 0.01), mat.floor, 0.05, 0.0, -0.25, scene, false).receiveShadow = true;

  // Schreibtisch
  const deskY = 0.73, deskZ = -0.56;
  add(rbox(1.36, 0.04, 0.72, 0.012), mat.desk, 0.05, deskY, deskZ);
  for (const [x, z] of [[-0.58, -0.25], [0.68, -0.25], [-0.58, -0.87], [0.68, -0.87]]) {
    add(new THREE.CylinderGeometry(0.018, 0.018, deskY - 0.02, 12), mat.metal, x, (deskY - 0.02) / 2, z);
  }
  add(rbox(0.04, 0.3, 0.6, 0.01), mat.deskEdge, 0.66, deskY - 0.18, deskZ); // Schubladen-Seite
  add(rbox(0.36, 0.34, 0.58, 0.015), mat.deskEdge, 0.5, deskY - 0.2, deskZ);

  // Monitor
  const monZ = -0.8, monY = deskY + 0.02;
  add(new THREE.CylinderGeometry(0.09, 0.1, 0.012, 24), mat.dark, 0.0, monY + 0.006, monZ - 0.02);
  add(rbox(0.04, 0.22, 0.03, 0.01), mat.dark, 0.0, monY + 0.12, monZ - 0.04);
  const monitor = new THREE.Group(); monitor.position.set(0, monY + 0.33, monZ); monitor.rotation.x = -0.06; scene.add(monitor);
  add(rbox(0.66, 0.4, 0.025, 0.012), mat.dark, 0, 0, 0, monitor);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 300;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.363), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.z = 0.0135; monitor.add(screen);
  // Rückseite (zur Kamera hin sieht man von schräg hinten die Front – Monitor schaut zum Mitarbeiter)

  // Tastatur + Maus
  const kbZ = -0.42, kbY = deskY + 0.02;
  add(rbox(0.42, 0.016, 0.14, 0.006), mat.keys, 0, kbY + 0.008, kbZ);
  const keyGeo = new THREE.BoxGeometry(0.022, 0.006, 0.022);
  const keyMeshes = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) {
    const k = add(keyGeo, mat.white, -0.18 + c * 0.0257, kbY + 0.019, kbZ - 0.045 + r * 0.029, scene, false);
    keyMeshes.push(k);
  }
  const mousePos = new THREE.Vector3(0.33, kbY + 0.012, kbZ + 0.01);
  const mouse = add(new THREE.SphereGeometry(0.028, 20, 12), mat.white, mousePos.x, mousePos.y, mousePos.z);
  mouse.scale.set(0.8, 0.45, 1.2);
  add(rbox(0.22, 0.004, 0.2, 0.002), mat.dark, 0.33, kbY + 0.002, kbZ + 0.01, scene, false);

  // Tasse, Notizblock, Pflanze, Lampe
  // Tasse als Gruppe – der Mitarbeiter nimmt sie zwischendurch in die Hand und trinkt
  const mugHome = new THREE.Vector3(-0.44, deskY + 0.065, -0.27);
  const mugG = new THREE.Group(); mugG.position.copy(mugHome); scene.add(mugG);
  add(new THREE.CylinderGeometry(0.035, 0.032, 0.09, 24), mat.accent, 0, 0, 0, mugG);
  add(new THREE.CircleGeometry(0.03, 20), M('#5a3a22', 0.3), 0, 0.04, 0, mugG, false).rotation.x = -Math.PI / 2; // Kaffee
  const handle = add(new THREE.TorusGeometry(0.022, 0.007, 8, 16), mat.accent, -0.035, 0, 0, mugG);
  handle.rotation.y = Math.PI / 2;
  const pad = add(rbox(0.16, 0.012, 0.22, 0.004), mat.paper, -0.36, deskY + 0.026, -0.66); pad.rotation.y = 0.25;
  const pen = add(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 8), mat.accent, -0.3, deskY + 0.038, -0.64);
  pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.9;
  add(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 20), mat.pot, -0.56, deskY + 0.075, -0.8);
  const plant = new THREE.Group(); plant.position.set(-0.56, deskY + 0.13, -0.8); scene.add(plant);
  for (let i = 0; i < 9; i++) {
    const leaf = add(new THREE.SphereGeometry(0.045, 12, 8), i % 2 ? mat.leaf : mat.leaf2, 0, 0, 0, plant);
    const a = i / 9 * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.04, 0.05 + (i % 3) * 0.04, Math.sin(a) * 0.04);
    leaf.scale.set(0.55, 1.5, 0.35); leaf.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6);
  }

  // Bürostuhl
  const chair = new THREE.Group(); chair.position.set(0, 0, 0.1); scene.add(chair);
  add(rbox(0.46, 0.07, 0.44, 0.03), mat.chair, 0, 0.44, 0, chair);
  const back = add(rbox(0.42, 0.34, 0.06, 0.03), mat.chair, 0, 0.72, 0.25, chair); back.rotation.x = -0.12;
  add(rbox(0.05, 0.22, 0.03, 0.01), mat.plastic, 0, 0.53, 0.25, chair);
  add(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 12), mat.metal, 0, 0.26, 0, chair);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.3;
    const arm = add(rbox(0.25, 0.025, 0.04, 0.01), mat.plastic, Math.cos(a) * 0.12, 0.085, Math.sin(a) * 0.12, chair);
    arm.rotation.y = -a;
    add(new THREE.SphereGeometry(0.025, 12, 8), mat.dark, Math.cos(a) * 0.24, 0.03, Math.sin(a) * 0.24, chair);
  }

  // ---------- Mitarbeiter ----------
  const limb = (r, len, m, parent = scene) => add(new THREE.CapsuleGeometry(r, len, 6, 14), m, 0, 0, 0, parent);
  const place = (mesh, a, b) => {
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // Beine (statisch, sitzend)
  for (const s of [-1, 1]) {
    const hip = V(s * 0.095, 0.53, 0.07), knee = V(s * 0.11, 0.55, -0.33), ankle = V(s * 0.12, 0.1, -0.36);
    place(limb(0.068, hip.distanceTo(knee), mat.pants), hip, knee);
    place(limb(0.055, knee.distanceTo(ankle), mat.pants), knee, ankle);
    add(new THREE.SphereGeometry(0.068, 14, 10), mat.pants, knee.x, knee.y, knee.z);
    const shoe = add(rbox(0.09, 0.06, 0.2, 0.025), mat.shoe, ankle.x, 0.045, ankle.z - 0.05);
    shoe.rotation.y = s * -0.05;
  }
  add(new THREE.SphereGeometry(0.13, 18, 12), mat.pants, 0, 0.55, 0.1).scale.set(1.35, 0.7, 1.1); // Gesäß

  // Oberkörper
  const torso = new THREE.Group(); torso.position.set(0, 0.55, 0.1); scene.add(torso);
  const body = add(new THREE.CapsuleGeometry(0.14, 0.26, 8, 18), mat.shirt, 0, 0.24, 0, torso);
  const fem = o.hairStyle === 'long' || o.hairStyle === 'ponytail';
  body.scale.set(fem ? 1.08 : 1.22, 1, fem ? 0.76 : 0.78);
  add(new THREE.SphereGeometry(0.06, 14, 10), mat.shirtDark, 0, 0.45, 0.01, torso).scale.set(1.6, 0.5, 1.2); // Kragen
  const neck = add(new THREE.CylinderGeometry(0.042, 0.048, 0.08, 14), mat.skin, 0, 0.5, 0, torso);
  const head = new THREE.Group(); head.position.set(0, 0.6, -0.005); torso.add(head);
  add(new THREE.SphereGeometry(0.1, 28, 20), mat.skin, 0, 0.0, 0, head).scale.set(0.92, 1.05, 1);
  const hairCap = add(new THREE.SphereGeometry(0.107, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58), mat.hair, 0, 0.012, 0.012, head);
  hairCap.rotation.x = 0.55; hairCap.scale.set(0.95, 1.05, 1);
  add(new THREE.SphereGeometry(0.06, 14, 10), mat.hair, 0, -0.035, 0.065, head).scale.set(1.3, 0.9, 0.6); // Nacken-Haare
  if (o.hairStyle === 'long') { // lange, offene Haare über den Rücken
    add(new THREE.CapsuleGeometry(0.08, 0.13, 6, 14), mat.hair, 0, -0.1, 0.045, head).scale.set(1.25, 1, 0.55);
    for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(0.03, 0.1, 4, 8), mat.hair, s * 0.085, -0.06, 0.0, head);
  } else if (o.hairStyle === 'ponytail') { // Pferdeschwanz
    add(new THREE.SphereGeometry(0.038, 12, 10), mat.hair, 0, 0.03, 0.105, head);
    const tail = add(new THREE.CapsuleGeometry(0.032, 0.12, 4, 10), mat.hair, 0, -0.05, 0.135, head); tail.rotation.x = 0.35;
  }
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.022, 10, 8), mat.skin, s * 0.093, -0.005, 0.005, head).scale.set(0.5, 1, 0.8);
  add(new THREE.SphereGeometry(0.014, 8, 6), mat.skin, 0, -0.01, -0.1, head); // Nase

  const sw = fem ? 0.155 : 0.17;
  const shoulderL = new THREE.Object3D(); shoulderL.position.set(-sw, 0.4, 0.0); torso.add(shoulderL);
  const shoulderR = new THREE.Object3D(); shoulderR.position.set(sw, 0.4, 0.0); torso.add(shoulderR);
  for (const s of [shoulderL, shoulderR]) add(new THREE.SphereGeometry(0.055, 16, 12), mat.shirt, 0, 0, 0, s);

  const UA = 0.27, FA = 0.25;
  function makeArm(side) {
    const upper = limb(0.052, UA, mat.shirt);
    const cuff = limb(0.047, 0.02, mat.shirtDark);
    const fore = limb(0.04, FA, mat.skin);
    const elbow = add(new THREE.SphereGeometry(0.046, 12, 10), mat.skin);
    const hand = new THREE.Group(); scene.add(hand);
    add(rbox(0.075, 0.03, 0.09, 0.013), mat.skin, 0, 0, 0.0, hand);
    const fingers = new THREE.Group(); fingers.position.set(0, -0.004, -0.045); hand.add(fingers);
    for (let i = 0; i < 4; i++) {
      const f = add(new THREE.CapsuleGeometry(0.0085, 0.032, 4, 8), mat.skin, -0.026 + i * 0.0175, -0.006, -0.02, fingers);
      f.rotation.x = Math.PI / 2 + 0.35;
    }
    const thumb = add(new THREE.CapsuleGeometry(0.01, 0.03, 4, 8), mat.skin, -side * 0.04, -0.006, -0.01, hand);
    thumb.rotation.set(Math.PI / 2, 0, side * 0.6);
    return { side, upper, cuff, fore, elbow, hand, fingers, from: V(0, 0, 0), to: V(0, 0, 0), t0: 0, dur: 0.2, mode: 'type', key: null, lastTip: V(0, 0, 0), inCoffee: false };
  }
  const arms = [makeArm(-1), makeArm(1)];

  function ik(S, T, a, b, pole) {
    const d0 = S.distanceTo(T), d = Math.min(Math.max(d0, Math.abs(a - b) + 1e-3), a + b - 1e-3);
    const u = T.clone().sub(S).normalize();
    const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const p = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u))).normalize();
    const E = S.clone().add(u.clone().multiplyScalar(a * cosA)).add(p.multiplyScalar(a * sinA));
    const W = S.clone().add(u.multiplyScalar(d));
    return { E, W };
  }

  // Tasten-Ziele: linke Hand linke Hälfte, rechte Hand rechte Hälfte
  const keyTop = kbY + 0.022;
  function pickKey(arm) {
    const half = keyMeshes.filter(k => (arm.side < 0 ? k.position.x < 0.01 : k.position.x > -0.01));
    const k = half[Math.floor(rand() * half.length)];
    return k;
  }
  function restPoint(arm) { return V(arm.side * 0.1, keyTop + 0.004, kbZ + 0.01); }
  arms.forEach(a => { a.from.copy(restPoint(a)); a.to.copy(a.from); });

  // Bildschirm: Text erscheint Zeichen für Zeichen
  const lineMax = { social: 20, newsletter: 32, offers: 28, ideas: 36 }[o.screen] || 38;
  const nextLen = () => Math.floor(lineMax * (0.45 + rand() * 0.55));
  const lines = []; let curLine = 0, curLen = 0, lineTarget = nextLen();
  function typeChar() {
    if (!lines[curLine]) lines[curLine] = [];
    if (rand() < 0.17 && curLen > 0) lines[curLine].push(-1); else lines[curLine].push(1);
    curLen++;
    if (curLen >= lineTarget) {
      curLine++; curLen = 0; lineTarget = nextLen();
      if (curLine >= 8) { lines.shift(); curLine = 7; }
    }
    drawScreen();
  }
  const hex = '#' + accent.getHexString();
  // Jeder Mitarbeiter hat sein eigenes Programm auf dem Bildschirm; getippte Zeichen erscheinen darin.
  let nowT = 0;
  const rr = (x, y, w, h, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fill(); };
  function typed(x0, y0, lh, cw, maxLines, col, maxChars = 99) {
    const from = Math.max(0, lines.length - maxLines); let x = x0, y = y0;
    for (let l = from; l < lines.length; l++) {
      x = x0; y = y0 + (l - from) * lh;
      for (const c of lines[l].slice(0, maxChars)) { if (c > 0) { ctx.fillStyle = col; ctx.fillRect(x, y, cw * 0.84, lh * 0.42); } x += cw; }
    }
    return [x, y];
  }
  function heart(x, y, r, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); ctx.fill();
  }
  const light = '#' + new THREE.Color('#ffffff').lerp(accent, 0.14).getHexString();
  function drawScreen(blink = true) {
    const kind = o.screen || 'mail';
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 512, 300);
    ctx.fillStyle = hex; ctx.fillRect(0, 0, 512, 34);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(20 + i * 18, 17, 5.5, 0, 7); ctx.fill(); }
    ctx.fillRect(90, 12, 150, 10);
    let cur;
    if (kind === 'social') {
      ctx.fillStyle = '#16141c'; ctx.fillRect(0, 34, 512, 266);
      const g = ctx.createLinearGradient(0, 44, 0, 290); g.addColorStop(0, hex); g.addColorStop(1, '#25f4ee');
      rr(196, 44, 132, 246, 14, g);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.moveTo(250, 145); ctx.lineTo(250, 185); ctx.lineTo(282, 165); ctx.fill();
      rr(206, 250, 80, 8, 4, 'rgba(255,255,255,.8)'); rr(206, 264, 56, 7, 3, 'rgba(255,255,255,.55)');
      heart(346, 160, 9, '#fe2c55'); rr(337, 186, 18, 14, 5, '#fff'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(346, 226, 9, 0, 7); ctx.fill();
      for (let k = 0; k < 4; k++) { const ph = (nowT * 0.45 + k / 4) % 1; ctx.globalAlpha = 1 - ph; heart(346 + Math.sin(ph * 9 + k) * 10, 150 - ph * 100, 6, k % 2 ? '#fe2c55' : '#ff8fab'); }
      ctx.globalAlpha = 1;
      rr(18, 50, 162, 236, 10, '#ffffff');
      rr(30, 62, 60, 9, 4, hex);
      cur = typed(30, 84, 20, 6.6, 9, '#3d3f4a', 21);
      ctx.fillStyle = hex; ctx.globalAlpha = 0.5; rr(372, 60, 120, 10, 4, hex); rr(372, 78, 96, 10, 4, hex); ctx.globalAlpha = 1;
    } else if (kind === 'ideas') {
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 34, 512, 266);
      const cards = ['#fde68a', light, '#fbcfe8'];
      cards.forEach((c, k) => { rr(22 + k * 160, 48, 144, 86, 8, c);
        ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(52 + k * 160, 80, 13, 0, 7); ctx.fill(); rr(46 + k * 160, 93, 12, 8, 2, '#9ca3af');
        rr(76 + k * 160, 70, 74, 8, 3, 'rgba(0,0,0,.25)'); rr(76 + k * 160, 86, 54, 7, 3, 'rgba(0,0,0,.15)'); });
      ctx.strokeStyle = hex; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(400, 170); ctx.lineTo(408, 250); ctx.lineTo(462, 250); ctx.lineTo(470, 170); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(478, 205, 14, -1.4, 1.4); ctx.stroke();
      cur = typed(30, 156, 22, 8, 6, '#4a4e5a', 38);
    } else if (kind === 'offers') {
      rr(26, 46, 460, 244, 6, '#f7f7f9');
      rr(40, 56, 120, 18, 4, hex); rr(370, 58, 100, 8, 3, '#c7cad3'); rr(390, 72, 80, 7, 3, '#d9dbe2');
      rr(40, 90, 432, 18, 3, light);
      const from = Math.max(0, lines.length - 6); let sum = 0;
      for (let l = from; l < lines.length; l++) {
        const y = 118 + (l - from) * 24, n = Math.min(lines[l].length, 30);
        for (let c = 0; c < n; c++) if (lines[l][c] > 0) { ctx.fillStyle = '#4a4e5a'; ctx.fillRect(46 + c * 8, y, 6.5, 9); }
        if (l < lines.length - 1 || lines[l].length > 12) { rr(410, y, 58, 9, 3, '#6b7280'); sum++; }
        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(40, y + 16, 432, 1);
        cur = [46 + n * 8, y - 2];
      }
      if (!cur) cur = [46, 116];
      rr(330, 264, 142, 18, 4, hex); rr(340, 269, 50, 8, 3, 'rgba(255,255,255,.85)');
    } else if (kind === 'newsletter') {
      ctx.fillStyle = '#eef1f7'; ctx.fillRect(0, 34, 512, 266);
      rr(126, 42, 260, 258, 6, '#ffffff');
      rr(126, 42, 260, 40, 6, hex); rr(206, 56, 100, 12, 5, 'rgba(255,255,255,.9)');
      rr(142, 92, 228, 74, 6, light);
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(330, 112, 11, 0, 7); ctx.fill();
      ctx.fillStyle = hex; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(150, 166); ctx.lineTo(210, 116); ctx.lineTo(260, 166); ctx.fill();
      ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(220, 166); ctx.lineTo(285, 126); ctx.lineTo(360, 166); ctx.fill(); ctx.globalAlpha = 1;
      cur = typed(146, 180, 17, 6.4, 5, '#4a4e5a', 34);
      rr(206, 270, 100, 20, 10, hex);
    } else {
      ctx.fillStyle = '#f2eff8'; ctx.fillRect(0, 34, 110, 266);
      for (let i = 0; i < 6; i++) { rr(10, 46 + i * 40, 90, 32, 5, i === 0 ? light : '#fff'); rr(16, 52 + i * 40, 50, 6, 3, '#a1a5b3'); rr(16, 63 + i * 40, 74, 5, 2, '#d1d4dc'); }
      ctx.fillStyle = '#8a8f9c'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText('An:', 126, 56); ctx.fillText('Betreff:', 126, 82);
      rr(160, 46, 160, 12, 4, light); rr(188, 72, 200, 12, 4, '#e5e7eb');
      ctx.fillStyle = '#e5e7eb'; ctx.fillRect(122, 94, 380, 2);
      cur = typed(128, 110, 24, 9, 6, '#4a4e5a', 39);
      rr(420, 268, 76, 22, 6, hex); rr(436, 276, 44, 6, 3, 'rgba(255,255,255,.9)');
    }
    if (blink && cur) { ctx.fillStyle = kind === 'social' ? '#fe2c55' : hex; ctx.fillRect(cur[0] + 2, cur[1] - 3, 3, 15); }
    tex.needsUpdate = true;
  }
  drawScreen();

  // ---------- Animation ----------
  let pauseUntil = 0, nextPause = 4 + rand() * 4, mouseUntil = 0, nextMouse = 7 + rand() * 6, lastT = 0;
  const tmp = V(0, 0, 0), fingerTap = [0, 0];
  function updateArm(arm, t, i) {
    if (arm.side < 0 && coffeeOn(t)) { arm.inCoffee = true; coffeeArm(arm, t); return; }
    if (arm.inCoffee) { arm.inCoffee = false; arm.from.copy(arm.lastTip); arm.to.copy(arm.lastTip); arm.t0 = t; arm.dur = 0.01; arm.key = null; arm.mode = 'rest'; }
    const p = Math.min(1, (t - arm.t0) / arm.dur);
    if (p >= 1) {
      if (arm.mode === 'type' && arm.key) { typeChar(); fingerTap[i] = t; }
      arm.from.copy(arm.to); arm.t0 = t;
      if (t < pauseUntil || coffeeOn(t)) {
        arm.to.copy(restPoint(arm)).add(V(0, 0.03, 0.03)); arm.dur = 0.5; arm.key = null; arm.mode = 'rest';
      } else if (arm.side > 0 && t < mouseUntil) {
        arm.to.copy(mousePos).add(V((rand() - 0.5) * 0.02, 0.022, (rand() - 0.5) * 0.02)); arm.dur = 0.35 + rand() * 0.3; arm.key = null; arm.mode = 'mouse';
      } else {
        const k = pickKey(arm); arm.key = k;
        arm.to.set(k.position.x, keyTop, k.position.z); arm.dur = 0.13 + rand() * 0.11; arm.mode = 'type';
        // Hände wechseln sich ab: leicht versetzt
        if (i === 1 && rand() < 0.3) arm.dur += 0.06;
      }
    }
    const q = Math.min(1, (t - arm.t0) / arm.dur), e = q * q * (3 - 2 * q);
    const lift = arm.mode === 'type' ? 0.022 * Math.sin(Math.PI * q) : 0.01 * Math.sin(Math.PI * q);
    const tip = tmp.copy(arm.from).lerp(arm.to, e); tip.y += lift;
    // Handgelenk etwas hinter und über der Fingerspitze
    const since = t - fingerTap[i];
    poseArm(arm, tip, tip.clone().add(V(arm.side * 0.012, 0.035, 0.075)), arm.mode === 'type' ? -0.25 * Math.exp(-since * 18) : 0);
  }

  function poseArm(arm, tip, wrist, curl, pole) {
    arm.lastTip.copy(tip);
    const S = new THREE.Vector3(); (arm.side < 0 ? shoulderL : shoulderR).getWorldPosition(S);
    const { E, W } = ik(S, wrist, UA, FA, pole || V(arm.side * 0.9, -0.6, 0.55));
    const cuffEnd = E.clone().add(W.clone().sub(E).normalize().multiplyScalar(0.03));
    place(arm.upper, S, E); place(arm.cuff, E, cuffEnd); place(arm.fore, E, W);
    arm.elbow.position.copy(E);
    arm.hand.position.copy(W).add(tip).multiplyScalar(0.5);
    arm.hand.lookAt(W.clone().multiplyScalar(2).sub(tip)); // +z zeigt zum Handgelenk
    arm.fingers.rotation.x = curl;
  }

  // Kaffeepause: greifen, zum Mund, Schluck, abstellen, weitertippen
  const CD = 3.6, grip = mugHome.clone().add(V(-0.042, 0, 0)), coffeeStart = V(0, 0, 0);
  let coffeeT0 = -99, nextCoffee = opts.coffeeAt ?? (4 + rand() * 4);
  const coffeeOn = t => t >= coffeeT0 && t < coffeeT0 + CD;
  const ss = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  function coffeeArm(arm, t) {
    const c = t - coffeeT0;
    const mouth = head.localToWorld(V(0, -0.05, -0.115));
    const gripMouth = mouth.add(V(-0.075, -0.025, -0.03));
    let tip, hold = true, tilt = 0;
    if (c < 0.6) { hold = false; tip = coffeeStart.clone().lerp(grip, ss(c / 0.6)); tip.y += 0.05 * Math.sin(Math.PI * c / 0.6); }
    else if (c < 0.75) tip = grip.clone();
    else if (c < 1.45) tip = grip.clone().lerp(gripMouth, ss((c - 0.75) / 0.7));
    else if (c < 2.45) { tip = gripMouth.clone(); tilt = Math.sin(Math.PI * (c - 1.45)); }
    else if (c < 3.15) tip = gripMouth.clone().lerp(grip, ss((c - 2.45) / 0.7));
    else { hold = false; tip = grip.clone().lerp(restPoint(arm), ss((c - 3.15) / 0.45)); tip.y += 0.03 * Math.sin(Math.PI * (c - 3.15) / 0.45); }
    if (hold) { mugG.position.copy(tip).add(V(0.042, 0, 0)); mugG.rotation.x = 0.55 * tilt; mugG.rotation.z = -0.6 * tilt; }
    else { mugG.position.copy(mugHome); mugG.rotation.set(0, 0, 0); }
    const up = ss((tip.y - grip.y - 0.05) / 0.2);
    poseArm(arm, tip, tip.clone().add(V(-0.06 + 0.03 * up, -0.005 - 0.04 * up, 0.045 - 0.01 * up)), hold ? -0.9 : 0, V(-0.9 + 0.65 * up, -0.6 - 0.4 * up, 0.55 - 0.95 * up));
  }

  function render(t) {
    if (t >= nextPause) { pauseUntil = t + 0.9 + rand() * 1.2; nextPause = t + 5 + rand() * 5; }
    if (t >= nextMouse && t > pauseUntil) { mouseUntil = t + 1.2 + rand() * 1.2; nextMouse = t + 8 + rand() * 6; }
    if (t >= nextCoffee && t > pauseUntil && t > mouseUntil) { coffeeT0 = t; coffeeStart.copy(arms[0].lastTip); nextCoffee = t + 16 + rand() * 10; }
    const paused = t < pauseUntil;
    const cc = t - coffeeT0, sip = cc > 1.25 && cc < 2.65 ? Math.sin(Math.PI * (cc - 1.25) / 1.4) : 0;
    // Atmen, leichtes Wiegen, Kopf schaut zum Bildschirm
    torso.rotation.x = -0.13 + Math.sin(t * 1.6) * 0.008 + (paused ? 0.03 : 0) + 0.05 * sip;
    torso.rotation.z = Math.sin(t * 0.7) * 0.012;
    torso.rotation.y = Math.sin(t * 0.45) * 0.02 + (t < mouseUntil ? -0.04 : 0);
    body.scale.y = 1 + Math.sin(t * 1.6) * 0.012;
    head.rotation.x = 0.16 + Math.sin(t * 2.1) * 0.015 + (paused ? -0.08 : 0) - 0.32 * sip;
    head.rotation.y = Math.sin(t * 0.37) * 0.06 + (paused ? 0.18 * Math.sin(t * 0.8) : 0) + (t < mouseUntil ? -0.1 : 0);
    head.rotation.y = head.rotation.y * (1 - sip) - 0.12 * sip;
    torso.updateMatrixWorld(true);
    arms.forEach((a, i) => updateArm(a, t, i));
    nowT = t;
    if (Math.floor(t * 2) !== Math.floor(lastT * 2) || (o.screen === 'social' && Math.floor(t * 12) !== Math.floor(lastT * 12))) drawScreen(Math.floor(t * 2) % 2 === 0);
    lastT = t;
    renderer.render(scene, cam);
  }

  let raf = 0, start0 = 0, visible = true;
  let lastFrame = 0; const minDt = 1000 / (opts.fps || 60);
  const loop = (now) => { raf = requestAnimationFrame(loop); if (!visible || now - lastFrame < minDt - 2) return; lastFrame = now; render((now - start0) / 1000); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; }) : null;
  if (io) io.observe(container);
  function resize() {
    const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h); const a = w / h;
    cam.left = -view * a; cam.right = view * a; cam.updateProjectionMatrix();
  }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  render(0);
  return {
    render,
    start() { if (!raf) { start0 = performance.now(); raf = requestAnimationFrame(loop); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    dispose() { this.stop(); io && io.disconnect(); ro && ro.disconnect(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
