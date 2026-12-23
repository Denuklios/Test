// Hero: Holzplatte in WebGL, ein Laser brennt die drei Wörter ein – danach brennt die Maus (oder der Finger).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const TW = 2048, TH = 1024;           // Brenn-Textur
const PW = 2000, PH = 1000;           // Plattenkoordinaten der Bahnen

export function initHero({ root, canvas, pathsUrl, woodUrl, reduced, hud }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  const small = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0c0d);
  const cam = new THREE.PerspectiveCamera(30, 2, 1, 100);

  // ---- Brenn- und Hitze-Leinwand ----
  const burn = document.createElement('canvas'); burn.width = TW; burn.height = TH;
  const bx = burn.getContext('2d');
  bx.fillStyle = '#000'; bx.fillRect(0, 0, TW, TH);
  const heat = document.createElement('canvas'); heat.width = TW / 2; heat.height = TH / 2;
  const hx = heat.getContext('2d');
  hx.fillStyle = '#000'; hx.fillRect(0, 0, TW / 2, TH / 2);
  const burnTex = new THREE.CanvasTexture(burn);
  const heatTex = new THREE.CanvasTexture(heat);
  [burnTex, heatTex].forEach((t) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; });

  const woodTex = new THREE.TextureLoader().load(woodUrl, () => { needs = 2; });
  woodTex.colorSpace = THREE.SRGBColorSpace;
  woodTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      wood: { value: woodTex }, burnT: { value: burnTex }, heatT: { value: heatTex },
      head: { value: new THREE.Vector2(-1, -1) }, power: { value: 0 }, time: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      uniform sampler2D wood, burnT, heatT; uniform vec2 head; uniform float power, time; varying vec2 vUv;
      void main(){
        vec2 uv = vUv; vec2 tuv = uv;
        vec3 w = texture2D(wood, uv).rgb;
        float b = texture2D(burnT, tuv).r;
        float h = texture2D(heatT, tuv).r;
        // Rand der Platte etwas dunkler (Holzkante), leichte Licht-Kuppel
        float edge = smoothstep(0., .012, uv.x)*smoothstep(0., .012, 1.-uv.x)*smoothstep(0., .024, uv.y)*smoothstep(0., .024, 1.-uv.y);
        float dome = .86 - .3*length((uv-vec2(.45,.6))*vec2(1.,.8));
        vec3 col = w * mix(.55, 1., edge) * dome;
        // verkohlt: dunkelbraun mit schwarzem Kern
        vec3 charC = mix(vec3(.36,.2,.1), vec3(.07,.035,.02), smoothstep(.35, .95, b));
        col = mix(col, charC, smoothstep(.02, .6, b));
        // Hitze: Glut
        vec3 glow = vec3(1.,.32,.06)*h*1.5 + vec3(1.,.8,.5)*pow(h,4.)*2.5;
        // Brennfleck unter dem Kopf
        vec2 d = (uv-head)*vec2(2.,1.);
        float spot = exp(-dot(d,d)*90000.)*power;
        col += glow + vec3(1.,.9,.75)*spot*7. + vec3(1.,.4,.1)*exp(-dot(d,d)*4000.)*power*.5;
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 1, 1), mat);
  scene.add(plate);
  // Plattenkante (Dicke)
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0x6b4a2c });
  const side = new THREE.Mesh(new THREE.BoxGeometry(2, 1, .03), [edgeMat, edgeMat, edgeMat, edgeMat, new THREE.MeshBasicMaterial({ color: 0 }), edgeMat]);
  side.position.z = -.0155; scene.add(side);
  // Schatten unter der Platte
  const sh = document.createElement('canvas'); sh.width = sh.height = 128;
  const sx = sh.getContext('2d'); const g = sx.createRadialGradient(64, 64, 10, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = g; sx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.position.z = -.06; scene.add(shadow);

  // Laserstrahl (von oben, nur sichtbar durch die Schräglage) und Kopf
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: .0, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.rotation.x = Math.PI / 2; scene.add(beam);
  // Funken
  const NS = 500;
  const sp = new Float32Array(NS * 3), sv = new Float32Array(NS * 3), sl = new Float32Array(NS);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sGeo.setAttribute('life', new THREE.BufferAttribute(sl, 1));
  const sMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { px: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float life; varying float vL; uniform float px;
      void main(){ vL=life; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=(2.+life*5.)*px*(2.2/-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vL; void main(){ if(vL<=0.) discard; vec2 c=gl_PointCoord-.5; float a=smoothstep(.5,.0,length(c));
      gl_FragColor=vec4(vec3(1.,.55+vL*.4,.2+vL*.5)*a*vL*1.8, a*vL); }`,
  });
  scene.add(new THREE.Points(sGeo, sMat));
  let sIdx = 0;
  function spark(x, y, n) {
    for (let k = 0; k < n; k++) {
      const i = sIdx = (sIdx + 1) % NS;
      sp[i * 3] = x; sp[i * 3 + 1] = y; sp[i * 3 + 2] = .002;
      const a = Math.random() * Math.PI * 2, v = .15 + Math.random() * .5;
      sv[i * 3] = Math.cos(a) * v; sv[i * 3 + 1] = Math.sin(a) * v; sv[i * 3 + 2] = .3 + Math.random() * .8;
      sl[i] = .6 + Math.random() * .4;
    }
  }
  // Rauch
  const smk = document.createElement('canvas'); smk.width = smk.height = 64;
  const mx = smk.getContext('2d'); const mg = mx.createRadialGradient(32, 32, 0, 32, 32, 32);
  mg.addColorStop(0, 'rgba(200,190,180,.5)'); mg.addColorStop(1, 'rgba(200,190,180,0)'); mx.fillStyle = mg; mx.fillRect(0, 0, 64, 64);
  const smokeTex = new THREE.CanvasTexture(smk);
  const smokes = [];
  for (let i = 0; i < 40; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }));
    s.userData = { life: 0 }; scene.add(s); smokes.push(s);
  }
  let smIdx = 0;
  function smoke(x, y) {
    const s = smokes[smIdx = (smIdx + 1) % smokes.length];
    s.position.set(x, y, .01); s.scale.setScalar(.03); s.userData.life = 1;
    s.userData.v = new THREE.Vector3((Math.random() - .5) * .03, (Math.random() - .2) * .03, .12 + Math.random() * .08);
  }

  // ---- Nachbearbeitung ----
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 256), .9, .5, .9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- Größe / Kamera ----
  let vw = 0, vh = 0, fitW = 2.25;
  function resize() {
    const r = root.getBoundingClientRect();
    vw = r.width; vh = r.height;
    renderer.setSize(vw, vh, false);
    composer.setSize(vw, vh);
    cam.aspect = vw / vh;
    // Platte füllt die Breite (Desktop) bzw. die Höhe (hochkant)
    const portrait = vw / vh < 1.1;
    fitW = portrait ? 2.1 : 2.3;          // Platte im Laserfenster möglichst groß
    const fov = cam.fov * Math.PI / 180;
    const distW = (fitW / 2) / Math.tan(fov / 2) / cam.aspect;
    const distH = (portrait ? 1.25 : 1.4) / 2 / Math.tan(fov / 2);
    camDist = portrait ? distW : Math.max(distW, distH);
    const shift = portrait ? vh * .06 : vh * .02;
    cam.setViewOffset(vw, vh, 0, shift, vw, vh);
    cam.updateProjectionMatrix();
    needs = 2;
  }
  let camDist = 4;

  // ---- Laserbahnen ----
  let jobs = [];           // [{x0,y0,x1,y1,len,w}]
  let jobLen = 0, done = 0, jobI = 0, jobOff = 0;
  const SPEED_AUTO = small ? 11000 : 15000;   // Einheiten / Sekunde
  fetch(pathsUrl).then((r) => r.json()).then((d) => {
    for (const l of d.l) {
      for (const c of l.o) {
        for (let i = 2; i < c.length; i += 2) jobs.push(seg(c[i - 2], c[i - 1], c[i], c[i + 1], 2.6, 1));
      }
      for (const h of l.h) jobs.push(seg(h[0], h[1], h[2], h[3], 6.4, 0));
    }
    for (const c of d.k || []) for (let i = 2; i < c.length; i += 2) jobs.push(seg(c[i - 2], c[i - 1], c[i], c[i + 1], 16, 1));
    jobLen = jobs.reduce((a, j) => a + j.len, 0);
    if (reduced) { while (jobI < jobs.length) burnSeg(jobs[jobI++], 0, 1, false); burnTex.needsUpdate = true; autopilot = false; needs = 2; hud && hud(1); }
  });
  function seg(x0, y0, x1, y1, w, o) { return { x0, y0, x1, y1, w, o, len: Math.hypot(x1 - x0, y1 - y0) }; }
  const K = TW / PW;
  function burnSeg(j, a, b, hot) {
    const ax = j.x0 + (j.x1 - j.x0) * a, ay = j.y0 + (j.y1 - j.y0) * a;
    const bxp = j.x0 + (j.x1 - j.x0) * b, byp = j.y0 + (j.y1 - j.y0) * b;
    bx.strokeStyle = j.o ? 'rgba(255,0,0,.95)' : 'rgba(235,0,0,.82)';
    bx.lineWidth = j.w * K; bx.lineCap = 'round';
    bx.beginPath(); bx.moveTo(ax * K, ay * K); bx.lineTo(bxp * K, byp * K); bx.stroke();
    if (hot) {
      hx.strokeStyle = '#f00'; hx.lineWidth = j.w * K * .9; hx.lineCap = 'round';
      hx.beginPath(); hx.moveTo(ax * K / 2, ay * K / 2); hx.lineTo(bxp * K / 2, byp * K / 2); hx.stroke();
    }
    return [bxp, byp];
  }

  // ---- Zeiger ----
  let autopilot = !reduced, pointer = null, lastP = null, power = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function toPlate(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObject(plate)[0];
    return hit ? { x: hit.uv.x * PW, y: (1 - hit.uv.y) * PH } : null;
  }
  root.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch' && !ev.isPrimary) return;
    pointer = toPlate(ev.clientX, ev.clientY);
    wakeT = performance.now(); if (visible && !raf_on()) { last = performance.now(); loop(); }
    if (autopilot && pointer && ev.pointerType !== 'touch') { /* während des Autopiloten nur Ziel anzeigen */ }
  }, { passive: true });
  root.addEventListener('pointerleave', () => { pointer = null; lastP = null; });

  // ---- Schleife ----
  let needs = 2, last = performance.now(), visible = true, t = 0, wakeT = performance.now(), running = false;
  const raf_on = () => running;
  let head = { x: PW / 2, y: PH / 2 };
  const tilt = { x: 0, y: 0 };
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) { last = performance.now(); loop(); } }, { threshold: 0 });
  io.observe(root);
  addEventListener('resize', resize);
  resize();

  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf); running = false;
    if (!visible || document.hidden) return;
    raf = requestAnimationFrame(loop); running = true;
    const now = performance.now();
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    let burning = false;

    if (autopilot && jobs.length) {
      let budget = SPEED_AUTO * dt;
      while (budget > 0 && jobI < jobs.length) {
        const j = jobs[jobI];
        const rest = j.len * (1 - jobOff);
        const use = Math.min(rest, budget);
        const a = jobOff, b = j.len ? jobOff + use / j.len : 1;
        const p = burnSeg(j, a, b, true);
        head.x = p[0]; head.y = p[1];
        budget -= use; done += use;
        if (b >= 1) { jobI++; jobOff = 0; } else jobOff = b;
      }
      burning = true;
      hud && hud(done / jobLen, head);
      if (jobI >= jobs.length) { autopilot = false; hud && hud(1, head); root.classList.add('free'); }
    } else if (!autopilot && pointer) {
      // freies Brennen mit der Maus
      if (lastP) {
        const j = seg(lastP.x, lastP.y, pointer.x, pointer.y, 4.5, 1);
        if (j.len > .5) { burnSeg(j, 0, 1, true); burning = true; }
      }
      head.x += (pointer.x - head.x) * .6; head.y += (pointer.y - head.y) * .6;
      lastP = { ...pointer };
      hud && hud(1, head);
    }
    if (burning) burnTex.needsUpdate = true;

    // Hitze abklingen lassen
    hx.globalCompositeOperation = 'source-over';
    hx.fillStyle = 'rgba(0,0,0,.075)'; hx.fillRect(0, 0, TW / 2, TH / 2);
    heatTex.needsUpdate = true;

    power += ((burning ? 1 : (pointer && !autopilot ? .35 : 0)) - power) * .25;
    const hxp = head.x / PW, hyp = 1 - head.y / PH;
    mat.uniforms.head.value.set(hxp, hyp);
    mat.uniforms.power.value = power;
    mat.uniforms.time.value = t;
    const wx = (hxp - .5) * 2, wy = (hyp - .5) * 1;
    beam.position.set(wx, wy, .04); beam.scale.y = .08; beam.material.opacity = power * .9;

    if (burning && Math.random() < .9) spark(wx, wy, small ? 2 : 4);
    if (burning && Math.random() < .25) smoke(wx, wy);
    for (let i = 0; i < NS; i++) {
      if (sl[i] <= 0) continue;
      sv[i * 3 + 2] -= 2.6 * dt;
      sp[i * 3] += sv[i * 3] * dt; sp[i * 3 + 1] += sv[i * 3 + 1] * dt; sp[i * 3 + 2] += sv[i * 3 + 2] * dt * .3;
      if (sp[i * 3 + 2] < 0) { sp[i * 3 + 2] = 0; sv[i * 3 + 2] *= -.3; sv[i * 3] *= .5; sv[i * 3 + 1] *= .5; }
      sl[i] -= dt * 1.6;
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.life.needsUpdate = true;
    for (const s of smokes) {
      const u = s.userData; if (u.life <= 0) { s.material.opacity = 0; continue; }
      u.life -= dt * .5; s.position.addScaledVector(u.v, dt); s.scale.setScalar(.03 + (1 - u.life) * .22);
      s.material.opacity = Math.max(0, u.life) * .22;
    }

    // Kamera: leichte Schräglage, folgt sanft der Maus
    const tx = pointer ? (pointer.x / PW - .5) : 0, ty = pointer ? (pointer.y / PH - .5) : 0;
    tilt.x += (tx - tilt.x) * .04; tilt.y += (ty - tilt.y) * .04;
    const ang = -.32 + tilt.y * .06;
    cam.position.set(tilt.x * .22, Math.sin(ang) * camDist, Math.cos(ang) * camDist);
    cam.lookAt(tilt.x * .05, -.02, 0);
    cam.up.set(0, 1, 0);
    composer.render();
    // Leerlauf (Autopilot fertig, keine Maus, Funken/Rauch verglüht) → anhalten, Maus weckt
    if (!autopilot && !pointer && power < .01 && !burning && now - wakeT > 2500) {
      let alive = false; for (let i = 0; i < NS; i++) if (sl[i] > 0) { alive = true; break; }
      if (!alive && !smokes.some((m) => m.userData.life > 0)) cancelAnimationFrame(raf), running = false;
    }
  }
  loop();
  return { burnAll() { autopilot = false; } };
}
