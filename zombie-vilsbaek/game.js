const cv = document.getElementById('c'), g = cv.getContext('2d');
const P = WORLD.ppm, K = WORLD.k, W = WORLD.w, H = WORLD.h;
const load = n => Object.assign(new Image(), { src: 'assets/' + n });
const map = load('map.jpg'), mini = load('mini.jpg'), spr = ['held', 'z1', 'z2', 'z3'].map(n => load(n + '.png'));
const radImg = load('rad.png'), fahrerImg = load('radfahrer.png'), gunImg = load('waffen.png');
const WEAPONS = [
  { name: 'Pistole', wave: 1, mag: 12, rate: .25, pellets: 1, spread: .02, dmg: 35, reload: 1, speed: 60, life: .6, pack: 0 },
  { name: 'Maschinenpistole', wave: 2, mag: 32, rate: .075, pellets: 1, spread: .07, dmg: 20, reload: 1.3, speed: 60, life: .55, pack: 60 },
  { name: 'Schrotflinte', wave: 3, mag: 6, rate: .7, pellets: 8, spread: .17, dmg: 24, reload: 1.6, speed: 55, life: .3, pack: 18 },
  { name: 'Sturmgewehr', wave: 4, mag: 30, rate: .11, pellets: 1, spread: .03, dmg: 38, reload: 1.7, speed: 75, life: .7, pack: 60 },
  { name: 'Jagdgewehr', wave: 5, mag: 5, rate: .9, pellets: 1, spread: 0, dmg: 190, reload: 2, speed: 110, life: .7, pierce: 5, pack: 15 },
  { name: 'Granatwerfer', wave: 6, mag: 4, rate: .8, pellets: 1, spread: .02, dmg: 260, reload: 2.4, speed: 24, life: .7, blast: 5, pack: 8 }];

// Sperrraster: 1 = Haus, Baum oder Rand
const blocked = new Uint8Array(W * H);
const room = new Int16Array(W * H), innen = load('innen.jpg');
function edgeDist(x, y, p) {
  let m = 1e9;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j], dx = p[i][0] - ax, dy = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return m;
}
const houseAt = (x, y) => WORLD.houses[room[(y | 0) * W + (x | 0)] - 1];
function damage(h, d) {
  if (h.hp <= 0 || !h.inn) return;
  if ((h.hp -= d) > 0) return;
  for (const c of h.walls) if (Math.random() < .65) blocked[c] = 0; // Breschen
  const [x, y] = h.p[0]; shake = .6; bang(1.2, 1); tone(60, 1.2, 'sawtooth', .3, 25); burst(x, y, '#a98', 40); say('Haus eingestürzt!');
}
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) != (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
for (const h of WORLD.houses) {
  const xs = h.p.map(q => q[0]), ys = h.p.map(q => q[1]);
  h.north = Math.min(...ys); h.mid = (h.north + Math.max(...ys)) / 2;
  const n = WORLD.houses.indexOf(h), inn = h.inn = INNEN[n];
  h.walls = []; h.hp0 = h.hp = 500 + (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - h.north) * 3;
  for (let y = Math.max(0, (h.north | 0) - 1); y <= Math.min(H - 1, Math.max(...ys) + 1); y++)
    for (let x = Math.max(0, (Math.min(...xs) | 0) - 1); x <= Math.min(W - 1, Math.max(...xs) + 1); x++) {
      const cx = x + .5, cy = y + .5, in_ = inPoly(cx, cy, h.p);
      if (!inn) { if (in_) blocked[y * W + x] = 1; continue; } // Schuppen und Güllebehälter bleiben zu
      if (in_) room[y * W + x] = n + 1;
      if (edgeDist(cx, cy, h.p) < .55 && Math.hypot(cx - inn.d[0], cy - inn.d[1]) > 1.7) { blocked[y * W + x] = 1; h.walls.push(y * W + x); }
    }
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
  pl = { x: best[0], y: best[1], hp: 100, stamina: 1, have: [true], bike: false, dir: 0, weapon: 0, ammo: WEAPONS.map(w => w.mag), res: [Infinity, 0, 0, 0, 0, 0], nades: 3, flash: 0, cool: 0, rel: 0, a: 0, walk: 0, hurt: 0 };
  splats = []; booms = []; nade = []; zombies = []; shots = []; drops = []; parts = []; corpses = []; wave = 0;
  for (const h of WORLD.houses) { h.hp = h.hp0; for (const c of h.walls) blocked[c] = 1;
    if (h.inn && Math.random() < .3) { const x = h.p.reduce((a, q) => a + q[0], 0) / h.p.length, y = h.p.reduce((a, q) => a + q[1], 0) / h.p.length; if (free(x, y)) drops.push({ x, y, med: Math.random() < .4 }); } } kills = 0; flowT = 0; nextWave(); place();
}
function nextWave() {
  wave++; todo = 5 + wave * 4; spawnT = 2; say('Welle ' + wave);
  const i = WEAPONS.findIndex(w => w.wave === wave);
  if (i > 0) { pl.res[i] += WEAPONS[i].pack; pl.have[i] = true; pl.weapon = i; pl.rel = 0; say(`Welle ${wave} – ${WEAPONS[i].name} gefunden! (Taste ${i + 1})`); }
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
  pl.ammo[pl.weapon]--; pl.cool = w.rate; pl.flash = .06; bang(w.blast || w.pierce || w.pellets > 1 ? .35 : .12, w.rate < .2 ? .22 : .5);
  for (let i = 0; i < w.pellets; i++) { const a = pl.a + (Math.random() - .5) * 2 * w.spread; shots.push({ x: pl.x, y: pl.y, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, t: w.life, dmg: w.dmg, pierce: w.pierce || 1, blast: w.blast, hit: new Set() }); }
}
function reload() {
  const w = WEAPONS[pl.weapon];
  if (pl.rel > 0 || pl.ammo[pl.weapon] === w.mag) return;
  if (pl.res[pl.weapon] <= 0) { tone(150, .08); if (!pl.ammo[pl.weapon]) { say('Leer – zurück zur Pistole'); pl.weapon = 0; } return; }
  pl.rel = w.reload; tone(300, .1, 'triangle', .2, 600);
}
function burst(x, y, col, n) { for (let i = 0; i < n; i++) parts.push({ x, y, z: 2, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 8, vz: Math.random() * 6, t: .6, col }); }

let splats = [], booms = [], shake = 0;
const refill = f => WEAPONS.forEach((w, i) => { if (i && pl.have[i]) pl.res[i] += Math.ceil(w.pack * f); });
function splat(x, y, r) { splats.push({ x, y, r: r * (.6 + Math.random() * .6), a: Math.random() * 7 }); if (splats.length > 250) splats.shift(); }
function explode(x, y, r, dmg) {
  booms.push({ x, y, r, t: .4 }); shake = .35; bang(.7, .9); tone(90, .5, 'sawtooth', .3, 30); burst(x, y, '#ffb030', 25);
  for (const h of WORLD.houses) if (h.inn && (inPoly(x, y, h.p) || edgeDist(x, y, h.p) < r)) damage(h, dmg * 1.3);
  for (const o of zombies) { const d = Math.hypot(o.x - x, o.y - y); if (d < r) o.hp -= dmg * (1 - d / r / 2); }
}
let nade = [];
function throwNade() {
  if (pl.nades <= 0 || nade.length > 2) return;
  pl.nades--; const [sx, sy, z] = view(), tx = (mouse.x / z + sx) / P, ty = (mouse.y / z + sy) / P / K, d = Math.min(1, 16 / Math.hypot(tx - pl.x, ty - pl.y));
  nade.push({ x: pl.x, y: pl.y, vx: (tx - pl.x) * d / .8, vy: (ty - pl.y) * d / .8, t: .8 }); tone(500, .2, 'triangle', .1, 200);
}
let guns = [], bikes = [], gunT = 0;
// zufällige freie Stelle am Straßennetz, im Abstand min..max vom Punkt p
function spot(p, min, max) {
  for (let i = 0; i < 500; i++) {
    const [a, b] = WORLD.roads[Math.random() * WORLD.roads.length | 0], t = Math.random(), x = a[0] + (b[0] - a[0]) * t + (Math.random() - .5) * 12, y = a[1] + (b[1] - a[1]) * t + (Math.random() - .5) * 12, d = Math.hypot(x - p[0], y - p[1]);
    if (d >= min && d <= max && x > 3 && y > 5 && x < W - 3 && y < H - 3 && free(x, y, .8)) return { x, y };
  }
  return { x: p[0], y: p[1] };
}
function place() {
  const s = [pl.x, pl.y];
  guns = [1, 2].map((w, i) => ({ w, ...spot(s, 6 + i * 8, 22 + i * 10) }));
  for (const w of [3, 4, 5, 1, 2, 3]) guns.push({ w, ...spot(s, 60, 900) });
  bikes = [{ a: 0, ...spot(s, 3, 9) }];
  for (let i = 0; i < 9; i++) bikes.push({ a: Math.random() * 7, ...spot(s, 30, 900) });
}
function take(d) {
  const w = WEAPONS[d.w], neu = !pl.have[d.w];
  pl.res[d.w] += w.pack; if (neu) { pl.have[d.w] = true; pl.weapon = d.w; pl.rel = 0; }
  say(neu ? `${w.name} gefunden! (Taste ${d.w + 1})` : `Munition: ${w.name}`); tone(400, .2, 'square', .12, 1000);
}
function ride() {
  if (pl.bike) { bikes.push({ x: pl.x, y: pl.y, a: pl.dir }); pl.bike = false; return tone(300, .1, 'triangle', .15); }
  const i = bikes.findIndex(b => Math.hypot(b.x - pl.x, b.y - pl.y) < 2.5);
  if (i >= 0) { pl.dir = bikes[i].a; bikes.splice(i, 1); pl.bike = true; tone(1800, .25, 'triangle', .15); }
}
function update(dt) {
  guns = guns.filter(d => { if (Math.hypot(d.x - pl.x, d.y - pl.y) > 1.6) return true; take(d); return false; });
  if (guns.length < 7 && (gunT -= dt) <= 0) { gunT = 25; guns.push({ w: 1 + (Math.random() * 5 | 0), ...spot([pl.x, pl.y], 30, 200) }); }
  for (const n of nade) { n.t -= dt; if (!solid(n.x + n.vx * dt, n.y + n.vy * dt)) { n.x += n.vx * dt; n.y += n.vy * dt; } if (n.t <= 0) explode(n.x, n.y, 6, 250); }
  nade = nade.filter(n => n.t > 0); booms = booms.filter(b => (b.t -= dt) > 0);
  let dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const run = (keys.ShiftLeft || keys.ShiftRight) && pl.stamina > .02 && (dx || dy);
  if (pl.bike && (dx || dy)) pl.dir = Math.atan2(dy, dx);
  pl.stamina = Math.max(0, Math.min(1, pl.stamina + (run ? -.35 : .2) * dt));
  if (dx || dy) { const l = Math.hypot(dx, dy), v = pl.bike ? (run ? 16 : 11) : run ? 8 : 5; move(pl, dx / l * v * dt, dy / l * v * dt); pl.walk += dt * v * 1.4; } else pl.walk = 0;
  const [sx, sy, z] = view();
  pl.a = Math.atan2(((mouse.y / z + sy) / P + 1.4) / K - pl.y, (mouse.x / z + sx) / P - pl.x);
  pl.cool -= dt; pl.hurt -= dt; pl.flash -= dt; shake = Math.max(0, shake - dt); msgT -= dt;
  if (pl.rel > 0 && (pl.rel -= dt) <= 0) { const n = Math.min(WEAPONS[pl.weapon].mag - pl.ammo[pl.weapon], pl.res[pl.weapon]); pl.ammo[pl.weapon] += n; pl.res[pl.weapon] -= n; }
  if (mouse.down) shoot();
  if ((flowT -= dt) <= 0) { flow(); flowT = .4; }
  if (todo > 0 && (spawnT -= dt) <= 0 && zombies.length < 45 && spawn()) { todo--; spawnT = Math.max(.25, 1.2 - wave * .08); }
  if (!todo && !zombies.length) { pl.hp = Math.min(100, pl.hp + 20); refill(.4); pl.nades = Math.min(6, pl.nades + 1); tone(440, .4, 'triangle', .2, 880); nextWave(); }

  if (pl.bike && (dx || dy)) for (const o of zombies) if (Math.hypot(o.x - pl.x, o.y - pl.y) < 1.3) { o.hp -= 220 * dt; move(o, (o.x - pl.x) * dt * 8, (o.y - pl.y) * dt * 8); }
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
    if (o.k === 3) { const h = WORLD.houses.find(h => h.hp > 0 && h.inn && Math.abs(h.p[0][0] - o.x) < 30 && edgeDist(o.x, o.y, h.p) < 1.4); if (h) damage(h, 60 * dt); } // die Dicken reißen Häuser ein
    if (d > 1.1) { const ox = o.x, oy = o.y; move(o, Math.cos(o.a) * o.v * dt, Math.sin(o.a) * o.v * dt); o.walk += dt * o.v * 1.6; if (o.x === ox && o.y === oy) move(o, ((o.x | 0) + .5 - o.x) * dt * 4, ((o.y | 0) + .5 - o.y) * dt * 4); }
    if ((o.bite -= dt) <= 0 && d < 1.5) { o.bite = .9; pl.hp -= o.k === 3 ? 22 : 9; pl.hurt = .3; tone(120, .2, 'sawtooth', .25, 50); }
    for (const q of zombies) { const ex = o.x - q.x, ey = o.y - q.y, e = Math.hypot(ex, ey); if (q !== o && e < .9 && e > 0) move(o, ex / e * dt, ey / e * dt); }
    if (Math.random() < dt * .08 && d < 30) tone(70 + Math.random() * 50, .7, 'sawtooth', .06, 45);
  }
  for (const s of shots) {
    s.t -= dt;
    for (let i = 0; i < 4 && s.t > 0; i++) {
      s.x += s.vx * dt / 4; s.y += s.vy * dt / 4;
      if (solid(s.x, s.y)) { s.t = 0; for (const h of WORLD.houses) if (h.walls.includes((s.y | 0) * W + (s.x | 0))) damage(h, s.dmg * .15); }
      const o = zombies.find(o => o.hp > 0 && !s.hit.has(o) && Math.hypot(o.x - s.x, o.y - s.y) < .8 * o.s);
      if (o && s.t > 0) { if (s.blast) s.t = 0; else { o.hp -= s.dmg; s.hit.add(o); if (--s.pierce <= 0) s.t = 0; burst(o.x, o.y, '#7bbf3a', 5); splat(o.x, o.y, .5); move(o, s.vx * .006, s.vy * .006); } }
    }
    if (s.blast && s.t <= 0) explode(s.x, s.y, s.blast, s.dmg);
  }
  shots = shots.filter(s => s.t > 0);
  zombies = zombies.filter(o => {
    if (o.hp > 0) return true;
    kills++; splat(o.x, o.y, 1.1); corpses.push({ ...o, t: 20 }); tone(200, .25, 'sawtooth', .12, 40); burst(o.x, o.y, '#5a8f2a', 12);
    const r = Math.random();
    if (r < .35 || o.k === 3) drops.push({ x: o.x, y: o.y, med: r < .06 });
    return false;
  });
    drops = drops.filter(d => {
    if (Math.hypot(d.x - pl.x, d.y - pl.y) > 1.4) return true;
    if (d.med) pl.hp = Math.min(100, pl.hp + 35); else { refill(.25); if (Math.random() < .3) pl.nades = Math.min(6, pl.nades + 1); }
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
  const n = spr[i].width / 5; g.drawImage(spr[i], f * n, d * n, n, n, x * P - size / 2, y * K * P - size / 2 - .75 * P * s, size, size);
}
function ring(x, y, r, col) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.ellipse(x * P, y * K * P, r * P, r * P * K, 0, 0, 7); g.stroke(); }
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const [sx, sy, z] = view(); const j = shake * 30; g.setTransform(z, 0, 0, z, -sx * z + (Math.random() - .5) * j, -sy * z + (Math.random() - .5) * j);
  g.drawImage(map, 0, 0);
  const crop = (h, key) => { const [x, y, w, t] = h.inn.r; g.save(); g.beginPath(); h.hull.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.clip(); g.drawImage(innen, h.inn[key][0], h.inn[key][1], w, t, x, y, w, t); g.restore(); };
  const here = houseAt(pl.x, pl.y);
  for (const h of WORLD.houses) if (h.inn && h.hp <= 0) crop(h, 'u'); else if (h === here) crop(h, 'i');
  g.fillStyle = '#3d6b16b0';
  for (const s of splats) for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse((s.x + Math.cos(s.a + i * 2) * s.r * i * .3) * P, (s.y + Math.sin(s.a + i * 2) * s.r * i * .3) * K * P, s.r * P * (.7 - i * .13), s.r * P * K * (.7 - i * .13), 0, 0, 7); g.fill(); }
  for (const c of corpses) sprite(c.k, c.x, c.y, c.a, 4, c.s);
  for (const d of drops) {
    const x = d.x * P, y = d.y * K * P - 6 - Math.sin(performance.now() / 200) * 3;
    g.fillStyle = d.med ? '#fff' : '#c8862c'; g.fillRect(x - 11, y - 9, 22, 18);
    g.fillStyle = d.med ? '#d22' : '#ffe08a'; g.fillRect(x - 3, y - 7, 6, 14); if (d.med) g.fillRect(x - 7, y - 3, 14, 6);
  }
  const dirOf = a => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
  const bikeAt = (img, x, y, a) => { const s = 4.8 * P; g.drawImage(img, dirOf(a) * 200, 0, 200, 200, x * P - s / 2, y * K * P - s / 2 - .5 * P, s, s); };
  for (const b of bikes) bikeAt(radImg, b.x, b.y, b.a);
  for (const d of guns) {
    const y = d.y * K * P - 8 - Math.sin(performance.now() / 250) * 4;
    ring(d.x, d.y, 1 + Math.sin(performance.now() / 250) * .15, '#ffd257');
    g.drawImage(gunImg, d.w * 128, 0, 128, 128, d.x * P - 1.6 * P, y - 1.6 * P, 3.2 * P, 3.2 * P);
  }
  ring(pl.x, pl.y, .8, '#ffd257');
  // von hinten nach vorn: Figuren, dann Häuser und Baumkronen, die davor stehen
  const hero = () => pl.bike ? bikeAt(fahrerImg, pl.x, pl.y, pl.dir) : sprite(0, pl.x, pl.y, pl.a, pl.walk ? (pl.walk | 0) % 4 : 0);
  const list = [{ y: here ? 1e9 : pl.y, f: hero }];
  for (const o of zombies) { const h = houseAt(o.x, o.y); list.push({ y: h && h !== here && h.hp > 0 ? h.mid - .01 : o.y, f: () => sprite(o.k, o.x, o.y, o.a, (o.walk | 0) % 4, o.s) }); }
  const near = (x, y) => Math.abs(x * P - sx - cv.width / z / 2) < cv.width / z && Math.abs(y * K * P - sy - cv.height / z / 2) < cv.height / z;
  const cut = path => { g.save(); g.beginPath(); path(); g.clip(); g.drawImage(map, 0, 0); g.restore(); };
  for (const h of WORLD.houses) if (h !== here && !(h.inn && h.hp <= 0) && near(h.p[0][0], h.p[0][1])) list.push({ y: h.mid, f: () => cut(() => h.hull.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y))) });
  for (const [x, y] of WORLD.trees) if (near(x, y)) list.push({ y, f: () => cut(() => g.ellipse(x * P, y * K * P - 1.8 * P, 2.6 * P, 2.6 * P, 0, 0, 7)) });
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  g.globalAlpha = .3; hero(); g.globalAlpha = 1; // verdeckt sichtbar
  g.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  glow(pl.x * P, (pl.y * K - 1) * P, 9 * P, '#ffb06020');
  if (pl.flash > 0) glow((pl.x + Math.cos(pl.a) * 1.6) * P, ((pl.y + Math.sin(pl.a) * 1.6) * K - 1.2) * P, 4 * P, '#ffd070d0');
  for (const b of booms) glow(b.x * P, b.y * K * P, b.r * P * (1.6 - b.t), `rgba(255,150,40,${b.t * 2.4})`);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#263'; for (const n of nade) { g.beginPath(); g.arc(n.x * P, (n.y * K - 4 * n.t * (.8 - n.t) * 5 - .5) * P, 7, 0, 7); g.fill(); }
  g.strokeStyle = '#ffe9a0'; g.lineWidth = 3;
  for (const s of shots) { g.beginPath(); g.moveTo(s.x * P, (s.y * K - .9) * P); g.lineTo((s.x - s.vx * .02) * P, ((s.y - s.vy * .02) * K - .9) * P); g.stroke(); }
  for (const p of parts) { g.fillStyle = p.col; g.fillRect(p.x * P, (p.y * K - p.z * .5) * P, 5, 5); }
  for (const o of zombies) if (o.k === 3) { g.fillStyle = '#e33'; g.fillRect(o.x * P - 25, (o.y * K - 3.6) * P, o.hp / 220 * 50, 5); }

  // Straßen- und Ortsnamen
  g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000b';
  for (const [n, [x, y], poi] of WORLD.labels) {
    g.font = `bold ${poi ? 17 : 13}px system-ui`; g.fillStyle = poi ? '#ffd257' : '#fff';
    g.strokeText(n, x * P, (y * K - (poi ? 2 : 0)) * P); g.fillText(n, x * P, (y * K - (poi ? 2 : 0)) * P);
  }
  const hint = !pl.bike && bikes.find(b => Math.hypot(b.x - pl.x, b.y - pl.y) < 2.5);
  if (hint) { g.font = 'bold 15px system-ui'; g.fillStyle = '#fff'; g.strokeText('E – Fahrrad nehmen', hint.x * P, (hint.y * K - 2.2) * P); g.fillText('E – Fahrrad nehmen', hint.x * P, (hint.y * K - 2.2) * P); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  minimap();
  if (pl.hurt > 0) { g.fillStyle = `rgba(200,0,0,${pl.hurt})`; g.fillRect(0, 0, cv.width, cv.height); }
  const vg = g.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * .35, cv.width / 2, cv.height / 2, cv.width * .75);
  vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#05040ecc'); g.fillStyle = vg; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#000a'; g.fillRect(16, 16, 320, 112);
  g.fillStyle = '#d33'; g.fillRect(28, 28, Math.max(0, pl.hp) * 2.9, 16);
  g.fillStyle = '#4ac'; g.fillRect(28, 48, pl.stamina * 290, 6);
  g.fillStyle = '#f4e9d8'; g.font = 'bold 18px system-ui'; g.textAlign = 'left';
  const res = pl.res[pl.weapon];
  g.fillText(`${WEAPONS[pl.weapon].name}: ${pl.rel > 0 ? 'lädt…' : pl.ammo[pl.weapon]} / ${res === Infinity ? '∞' : res}   ● ${pl.nades}`, 28, 82);
  g.fillText(`Welle ${wave} · Erledigt ${kills} · Übrig ${todo + zombies.length}`, 28, 112);
  WEAPONS.forEach((w, i) => {
    const x = 16 + i * 108, y = cv.height - 56, have = pl.have[i];
    g.fillStyle = i === pl.weapon ? '#ff8a3ccc' : '#000a'; g.fillRect(x, y, 102, 40);
    g.fillStyle = have ? '#fff' : '#777'; g.font = 'bold 11px system-ui';
    g.fillText(`${i + 1} ${w.name}`, x + 6, y + 16, 92); g.fillText(have ? '' : 'liegt herum', x + 6, y + 31);
    if (have) g.fillText(`${pl.ammo[i]} / ${pl.res[i] === Infinity ? '∞' : pl.res[i]}`, x + 6, y + 31);
  });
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
  for (const d of guns) dot(d, '#ffd257', 3);
  for (const b of bikes) dot(b, '#4ac8ff', 3);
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
  if (e.code === 'KeyG' || e.code === 'Space') { e.preventDefault(); throwNade(); }
  const i = e.code.startsWith('Digit') ? +e.code[5] - 1 : -1;
  if (pl.have[i]) select(i);
  if (e.code === 'KeyE') ride();
});
function select(i) { if (i !== pl.weapon) { pl.weapon = i; pl.rel = 0; pl.cool = .2; } }
addEventListener('wheel', e => { if (state !== 'play') return; let i = pl.weapon; do i = (i + (e.deltaY > 0 ? 1 : 5)) % 6; while (!pl.have[i]); select(i); });
cv.addEventListener('contextmenu', e => { e.preventDefault(); if (state === 'play') throwNade(); });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
cv.addEventListener('mousedown', e => { if (!e.button) mouse.down = true; });
addEventListener('mouseup', () => mouse.down = false);
menu('Spielen'); requestAnimationFrame(frame);
function best0() { try { return +localStorage.getItem('zv_best') || 0; } catch { return 0; } }
