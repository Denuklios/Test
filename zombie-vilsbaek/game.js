const cv = document.getElementById('c'), g = cv.getContext('2d');
const P = WORLD.ppm, K = WORLD.k, W = WORLD.w, H = WORLD.h;
const load = n => Object.assign(new Image(), { src: 'assets/' + n });
const map = load('map.jpg'), mini = load('mini.jpg'), spr = ['held', 'z1', 'z2', 'z3'].map(n => load(n + '.png'));
const WEAPONS = [
  { name: 'Pistole', mag: 12, rate: .25, pellets: 1, spread: .02, dmg: 35, reload: 1 },
  { name: 'Schrotflinte', mag: 6, rate: .7, pellets: 7, spread: .16, dmg: 24, reload: 1.6 }];

// Sperrraster: 1 = Haus, Baum oder Rand
const blocked = new Uint8Array(W * H);
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) != (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
for (const h of WORLD.houses) {
  const xs = h.p.map(q => q[0]), ys = h.p.map(q => q[1]);
  h.north = Math.min(...ys); h.mid = (h.north + Math.max(...ys)) / 2;
  for (let y = Math.max(0, h.north | 0); y <= Math.min(H - 1, Math.max(...ys)); y++)
    for (let x = Math.max(0, Math.min(...xs) | 0); x <= Math.min(W - 1, Math.max(...xs)); x++)
      if (inPoly(x + .5, y + .5, h.p)) blocked[y * W + x] = 1;
}
for (const [x, y] of WORLD.trees) if (x >= 0 && y >= 0 && x < W && y < H) blocked[(y | 0) * W + (x | 0)] = 1;
const solid = (x, y) => x < 2 || y < 4 || x >= W - 2 || y >= H - 2 || blocked[(y | 0) * W + (x | 0)] === 1;
const free = (x, y, r = .45) => !solid(x - r, y - r) && !solid(x + r, y - r) && !solid(x - r, y + r) && !solid(x + r, y + r);
function move(o, dx, dy) { if (free(o.x + dx, o.y)) o.x += dx; if (free(o.x, o.y + dy)) o.y += dy; }

// Wegfindung: Abstand jeder Zelle zum Spieler
const dist = new Int32Array(W * H), queue = new Int32Array(W * H);
function flow() {
  dist.fill(1e9); let a = 0, b = 0;
  const s = (pl.y | 0) * W + (pl.x | 0); dist[s] = 0; queue[b++] = s;
  while (a < b) { const c = queue[a++]; for (const n of [c - 1, c + 1, c - W, c + W]) if (n >= 0 && n < W * H && !blocked[n] && dist[n] > dist[c] + 1) { dist[n] = dist[c] + 1; queue[b++] = n; } }
}

// Ton, komplett im Browser erzeugt
let ac, mute = false;
function tone(f, d, type = 'square', vol = .12, to = f) {
  if (mute || !ac) return;
  const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(a).connect(ac.destination); o.start(); o.stop(t + d);
}
function bang(d, vol) {
  if (mute || !ac) return;
  const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3;
  const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = b; a.gain.value = vol; s.connect(a).connect(ac.destination); s.start();
}

let pl, zombies, shots, drops, parts, corpses, wave, todo, kills, spawnT, flowT, msg, msgT, state = 'menu';
const keys = {}, mouse = { x: 0, y: 0, down: false };
function reset() {
  // Start auf der Straße nahe der Kartenmitte
  let best = WORLD.start, bd = 1e9;
  for (const [a, b, w] of WORLD.roads) for (let i = 0; i <= 20; i++) {
    const x = a[0] + (b[0] - a[0]) * i / 20, y = a[1] + (b[1] - a[1]) * i / 20, d = Math.hypot(x - WORLD.start[0], y - WORLD.start[1]) + (w < 6 ? 15 : 0);
    if (d < bd && free(x, y)) { bd = d; best = [x, y]; }
  }
  pl = { x: best[0], y: best[1], hp: 100, stamina: 1, weapon: 0, ammo: [12, 6], reserve: 60, cool: 0, rel: 0, a: 0, walk: 0, hurt: 0 };
  zombies = []; shots = []; drops = []; parts = []; corpses = []; wave = 0; kills = 0; flowT = 0; nextWave();
}
function nextWave() {
  wave++; todo = 5 + wave * 4; spawnT = 2; say('Welle ' + wave);
  if (wave === 3) { say('Welle 3 – Schrotflinte gefunden! (Taste 2)'); pl.reserve += 18; }
}
const say = t => { msg = t; msgT = 3; };
function spawn() {
  for (let i = 0; i < 300; i++) {
    const q = Math.random() * 7, rr = 26 + Math.random() * 20, x = pl.x + Math.cos(q) * rr, y = pl.y + Math.sin(q) * rr, d = rr;
    if (x < 3 || y < 5 || x > W - 3 || y > H - 3) continue;
    if (d > 24 && d < 45 && free(x, y) && dist[(y | 0) * W + (x | 0)] < 1e9) {
      const fast = wave > 1 && Math.random() < .2, big = wave > 3 && Math.random() < .12;
      zombies.push({ x, y, hp: big ? 220 : 60 + wave * 5, v: big ? 1.8 : fast ? 4.6 : 2 + Math.random() + wave * .08, k: big ? 3 : fast ? 2 : 1, s: big ? 1.4 : 1, a: 0, walk: Math.random() * 4, bite: 0 });
      return true;
    }
  }
}
function shoot() {
  const w = WEAPONS[pl.weapon];
  if (pl.cool > 0 || pl.rel > 0) return;
  if (!pl.ammo[pl.weapon]) return reload();
  pl.ammo[pl.weapon]--; pl.cool = w.rate; bang(pl.weapon ? .3 : .15, pl.weapon ? .6 : .35);
  for (let i = 0; i < w.pellets; i++) { const a = pl.a + (Math.random() - .5) * 2 * w.spread; shots.push({ x: pl.x, y: pl.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, t: pl.weapon ? .3 : .6, dmg: w.dmg }); }
}
function reload() {
  const w = WEAPONS[pl.weapon];
  if (pl.rel > 0 || pl.ammo[pl.weapon] === w.mag) return;
  if (pl.reserve <= 0) { tone(150, .08); if (!pl.ammo[pl.weapon]) say('Keine Munition – Kisten einsammeln!'); return; }
  pl.rel = w.reload; tone(300, .1, 'triangle', .2, 600);
}
function burst(x, y, col, n) { for (let i = 0; i < n; i++) parts.push({ x, y, z: 2, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 8, vz: Math.random() * 6, t: .6, col }); }

function update(dt) {
  let dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const run = (keys.ShiftLeft || keys.ShiftRight) && pl.stamina > .02 && (dx || dy);
  pl.stamina = Math.max(0, Math.min(1, pl.stamina + (run ? -.35 : .2) * dt));
  if (dx || dy) { const l = Math.hypot(dx, dy), v = run ? 8 : 5; move(pl, dx / l * v * dt, dy / l * v * dt); pl.walk += dt * v * 1.4; } else pl.walk = 0;
  const [sx, sy, z] = view();
  pl.a = Math.atan2(((mouse.y / z + sy) / P + 1.4) / K - pl.y, (mouse.x / z + sx) / P - pl.x);
  pl.cool -= dt; pl.hurt -= dt; msgT -= dt;
  if (pl.rel > 0 && (pl.rel -= dt) <= 0) { const n = Math.min(WEAPONS[pl.weapon].mag - pl.ammo[pl.weapon], pl.reserve); pl.ammo[pl.weapon] += n; pl.reserve -= n; }
  if (mouse.down) shoot();
  if ((flowT -= dt) <= 0) { flow(); flowT = .4; }
  if (todo > 0 && (spawnT -= dt) <= 0 && zombies.length < 45 && spawn()) { todo--; spawnT = Math.max(.25, 1.2 - wave * .08); }
  if (!todo && !zombies.length) { pl.hp = Math.min(100, pl.hp + 20); pl.reserve += 12; tone(440, .4, 'triangle', .2, 880); nextWave(); }

  for (const o of zombies) {
    let tx = pl.x, ty = pl.y; const d = Math.hypot(pl.x - o.x, pl.y - o.y);
    if (d > 3) { // der Wegkarte folgen
      const cx = o.x | 0, cy = o.y | 0; let best = dist[cy * W + cx];
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const n = (cy + j) * W + cx + i;
        if (dist[n] < best && !blocked[cy * W + cx + i] && !blocked[(cy + j) * W + cx]) { best = dist[n]; tx = cx + i + .5; ty = cy + j + .5; }
      }
    }
    o.a = Math.atan2(ty - o.y, tx - o.x);
    if (d > 1.1) { const ox = o.x, oy = o.y; move(o, Math.cos(o.a) * o.v * dt, Math.sin(o.a) * o.v * dt); o.walk += dt * o.v * 1.6; if (o.x === ox && o.y === oy) move(o, ((o.x | 0) + .5 - o.x) * dt * 4, ((o.y | 0) + .5 - o.y) * dt * 4); }
    if ((o.bite -= dt) <= 0 && d < 1.5) { o.bite = .9; pl.hp -= o.k === 3 ? 22 : 9; pl.hurt = .3; tone(120, .2, 'sawtooth', .25, 50); }
    for (const q of zombies) { const ex = o.x - q.x, ey = o.y - q.y, e = Math.hypot(ex, ey); if (q !== o && e < .9 && e > 0) move(o, ex / e * dt, ey / e * dt); }
    if (Math.random() < dt * .08 && d < 30) tone(70 + Math.random() * 50, .7, 'sawtooth', .06, 45);
  }
  for (const s of shots) {
    s.t -= dt;
    for (let i = 0; i < 4 && s.t > 0; i++) {
      s.x += s.vx * dt / 4; s.y += s.vy * dt / 4;
      if (solid(s.x, s.y)) s.t = 0;
      const o = zombies.find(o => o.hp > 0 && Math.hypot(o.x - s.x, o.y - s.y) < .8 * o.s);
      if (o && s.t > 0) { o.hp -= s.dmg; s.t = 0; burst(o.x, o.y, '#7bbf3a', 5); move(o, s.vx * .006, s.vy * .006); }
    }
  }
  shots = shots.filter(s => s.t > 0);
  zombies = zombies.filter(o => {
    if (o.hp > 0) return true;
    kills++; corpses.push({ ...o, t: 20 }); tone(200, .25, 'sawtooth', .12, 40); burst(o.x, o.y, '#5a8f2a', 12);
    const r = Math.random();
    if (r < .35 || o.k === 3) drops.push({ x: o.x, y: o.y, med: r < .06 });
    return false;
  });
  if (!pl.reserve && !pl.ammo[pl.weapon] && !drops.some(d => !d.med && Math.hypot(d.x - pl.x, d.y - pl.y) < 20)) drops.push({ x: pl.x + (free(pl.x + 3, pl.y) ? 3 : -3), y: pl.y, med: false });
  drops = drops.filter(d => {
    if (Math.hypot(d.x - pl.x, d.y - pl.y) > 1.4) return true;
    if (d.med) pl.hp = Math.min(100, pl.hp + 35); else pl.reserve += 14;
    tone(600, .15, 'square', .1, 1200); return false;
  });
  for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 20 * dt; }
  parts = parts.filter(p => p.t > 0);
  corpses = corpses.filter(c => (c.t -= dt) > 0).slice(-60);
  if (pl.hp <= 0) end();
}
function end() {
  state = 'menu';
  const best = Math.max(kills, best0()); try { localStorage.setItem('zv_best', best); } catch {}
  document.querySelector('h1').textContent = 'Gebissen!';
  document.getElementById('t').textContent = `Welle ${wave} · ${kills} Zombies erledigt`;
  menu('Nochmal');
}
function menu(label) {
  document.getElementById('best').textContent = 'Rekord: ' + best0() + ' Zombies';
  document.getElementById('go').textContent = label; document.getElementById('m').style.display = 'flex';
}

// Kameraausschnitt in Kartenpixeln: [links, oben, Zoom]
function view() {
  const z = Math.max(cv.width / (68 * P), cv.height / (40 * P));
  const c = (v, size, max) => Math.max(0, Math.min(max - size, v - size / 2));
  return [c(pl.x * P, cv.width / z, W * P), c(pl.y * K * P, cv.height / z, map.height || H * K * P), z];
}
function sprite(i, x, y, a, f, s = 1) {
  const d = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; // 0 = Osten, im Uhrzeigersinn
  const size = 4 * P * s * 1.2;
  // Fußpunkt liegt 1,2 m * cos(48°) unter der Bildmitte
  g.drawImage(spr[i], f * 160, d * 160, 160, 160, x * P - size / 2, y * K * P - size / 2 - .75 * P * s, size, size);
}
function ring(x, y, r, col) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.ellipse(x * P, y * K * P, r * P, r * P * K, 0, 0, 7); g.stroke(); }
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const [sx, sy, z] = view(); g.setTransform(z, 0, 0, z, -sx * z, -sy * z);
  g.drawImage(map, 0, 0);
  for (const c of corpses) sprite(c.k, c.x, c.y, c.a, 4, c.s);
  for (const d of drops) {
    const x = d.x * P, y = d.y * K * P - 6 - Math.sin(performance.now() / 200) * 3;
    g.fillStyle = d.med ? '#fff' : '#c8862c'; g.fillRect(x - 11, y - 9, 22, 18);
    g.fillStyle = d.med ? '#d22' : '#ffe08a'; g.fillRect(x - 3, y - 7, 6, 14); if (d.med) g.fillRect(x - 7, y - 3, 14, 6);
  }
  ring(pl.x, pl.y, .8, '#ffd257');
  // von hinten nach vorn: Figuren, dann Häuser und Baumkronen, die davor stehen
  const list = [{ y: pl.y, f: () => sprite(0, pl.x, pl.y, pl.a, pl.walk ? (pl.walk | 0) % 4 : 0) }];
  for (const o of zombies) list.push({ y: o.y, f: () => sprite(o.k, o.x, o.y, o.a, (o.walk | 0) % 4, o.s) });
  const near = (x, y) => Math.abs(x * P - sx - cv.width / z / 2) < cv.width / z && Math.abs(y * K * P - sy - cv.height / z / 2) < cv.height / z;
  const cut = path => { g.save(); g.beginPath(); path(); g.clip(); g.drawImage(map, 0, 0); g.restore(); };
  for (const h of WORLD.houses) if (near(h.p[0][0], h.p[0][1])) list.push({ y: h.mid, f: () => cut(() => h.hull.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y))) });
  for (const [x, y] of WORLD.trees) if (near(x, y)) list.push({ y, f: () => cut(() => g.ellipse(x * P, y * K * P - 1.8 * P, 2.6 * P, 2.6 * P, 0, 0, 7)) });
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  g.globalAlpha = .3; sprite(0, pl.x, pl.y, pl.a, pl.walk ? (pl.walk | 0) % 4 : 0); g.globalAlpha = 1; // verdeckt sichtbar
  g.strokeStyle = '#ffe9a0'; g.lineWidth = 3;
  for (const s of shots) { g.beginPath(); g.moveTo(s.x * P, (s.y * K - .9) * P); g.lineTo((s.x - s.vx * .02) * P, ((s.y - s.vy * .02) * K - .9) * P); g.stroke(); }
  for (const p of parts) { g.fillStyle = p.col; g.fillRect(p.x * P, (p.y * K - p.z * .5) * P, 5, 5); }
  for (const o of zombies) if (o.k === 3) { g.fillStyle = '#e33'; g.fillRect(o.x * P - 25, (o.y * K - 3.6) * P, o.hp / 220 * 50, 5); }

  // Straßen- und Ortsnamen
  g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000b';
  for (const [n, [x, y], poi] of WORLD.labels) {
    g.font = `bold ${poi ? 17 : 13}px system-ui`; g.fillStyle = poi ? '#ffd257' : '#fff';
    g.strokeText(n, x * P, (y * K - (poi ? 5 : 0)) * P); g.fillText(n, x * P, (y * K - (poi ? 5 : 0)) * P);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  minimap();
  if (pl.hurt > 0) { g.fillStyle = `rgba(200,0,0,${pl.hurt})`; g.fillRect(0, 0, cv.width, cv.height); }
  g.fillStyle = '#000a'; g.fillRect(16, 16, 270, 112);
  g.fillStyle = '#d33'; g.fillRect(28, 28, Math.max(0, pl.hp) * 2.4, 16);
  g.fillStyle = '#4ac'; g.fillRect(28, 48, pl.stamina * 240, 6);
  g.fillStyle = '#f4e9d8'; g.font = 'bold 18px system-ui'; g.textAlign = 'left';
  g.fillText(`${WEAPONS[pl.weapon].name}: ${pl.rel > 0 ? 'lädt…' : pl.ammo[pl.weapon]} / ${pl.reserve}`, 28, 82);
  g.fillText(`Welle ${wave} · Erledigt ${kills} · Übrig ${todo + zombies.length}`, 28, 112);
  // Pfeile zu Zombies außerhalb des Bildes
  if (todo + zombies.length < 8) for (const o of zombies) {
    const x = (o.x * P - sx) * z, y = (o.y * K * P - sy) * z;
    if (x < 0 || y < 0 || x > cv.width || y > cv.height) { g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(Math.max(14, Math.min(cv.width - 14, x)), Math.max(14, Math.min(cv.height - 14, y)), 8, 0, 7); g.fill(); }
  }
  if (msgT > 0) { g.textAlign = 'center'; g.font = 'bold 36px system-ui'; g.fillStyle = '#ffb060'; g.fillText(msg, cv.width / 2, 90); }
}

let last = 0;
function minimap() {
  const w = Math.min(330, cv.width * .28), h = w * mini.height / (mini.width || 1) || w / 2, x = cv.width - w - 16, y = cv.height - h - 16, f = w / W;
  g.drawImage(mini, x, y, w, h); g.strokeStyle = '#ffd257'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  const dot = (o, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(x + o.x * f, y + o.y * K * P / (map.height || 1) * h, r, 0, 7); g.fill(); };
  for (const o of zombies) dot(o, '#ff4030', 2.5);
  dot(pl, '#fff', 4);
}
function frame(t) {
  const dt = Math.min(.04, (t - last) / 1000); last = t;
  if (state === 'play') update(dt);
  if (pl) draw();
  requestAnimationFrame(frame);
}
const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
addEventListener('resize', size); size();
function pause() { if (state === 'play') { state = 'pause'; mouse.down = false; for (const k in keys) delete keys[k]; menu('Weiter'); } }
addEventListener('blur', pause);
document.getElementById('go').onclick = e => {
  e.target.blur(); ac = ac || new AudioContext();
  if (state !== 'pause') reset();
  state = 'play'; document.getElementById('m').style.display = 'none';
};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyM') mute = !mute;
  if (e.code === 'KeyP' || e.code === 'Escape') state === 'play' ? pause() : state === 'pause' && document.getElementById('go').click();
  if (state !== 'play') return;
  if (e.code === 'KeyR') reload();
  if (e.code === 'Digit1') { pl.weapon = 0; pl.rel = 0; }
  if (e.code === 'Digit2' && wave >= 3) { pl.weapon = 1; pl.rel = 0; }
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
cv.addEventListener('mousedown', () => mouse.down = true);
addEventListener('mouseup', () => mouse.down = false);
menu('Spielen'); requestAnimationFrame(frame);
function best0() { try { return +localStorage.getItem('zv_best') || 0; } catch { return 0; } }
