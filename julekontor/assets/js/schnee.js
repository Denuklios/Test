/* Julekontor – Schneekugel.
   Schnee fällt über die ganze Seite und bleibt auf den Oberkanten von Karten, Bildern, Knöpfen usw. liegen.
   Handy schütteln (oder am Computer die Maus schnell hin und her bewegen): der Schnee rutscht von den Kanten
   und wirbelt kurz auf – wie in einer Schneekugel. Bei „Bewegung reduzieren“ oder ausgeschaltetem Schnee passiert nichts. */
(function () {
  "use strict";
  var JK = window.JK || {};
  if (!JK.snow || !window.requestAnimationFrame) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var doc = document, win = window;
  var LEDGES = ".card, .item, .frame, .post, .postcard, .letter, .cart-box, .supplies, .count-unit, .btn, .event, .ev, .door, .cal-day, .ribbon, .filter a, .stat";
  var BIN = 3;                                   // Breite eines Schnee-Abschnitts in px
  var cv = doc.createElement("canvas"), ctx = cv.getContext("2d");
  cv.className = "snowglobe"; cv.setAttribute("aria-hidden", "true");
  doc.body.appendChild(cv);
  /* Liegender Schnee: je Kante ein kleines Bild, das fest in der Seite hängt und beim Scrollen ohne Verzögerung mitwandert */
  var pileBox = doc.createElement("div"); pileBox.className = "snowpiles"; pileBox.setAttribute("aria-hidden", "true");
  doc.body.appendChild(pileBox);
  var W = 0, H = 0, dpr = 1, flakes = [], slides = [], globe = [], ledges = [], swirl = 0, t0 = performance.now();
  var mobile = win.matchMedia("(pointer: coarse)").matches;

  function resize() {
    dpr = Math.min(2, win.devicePixelRatio || 1);
    W = win.innerWidth; H = win.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.max(36, Math.min(mobile ? 80 : 130, Math.round(W * H / 12000)));
    while (flakes.length < want) flakes.push(newFlake(true));
    flakes.length = want;
    measure();
  }
  function newFlake(anywhere) {
    var r = 1.1 + Math.random() * Math.random() * 2.8;
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -6 - Math.random() * 40, r: r,
             vy: 0.25 + r * 0.32 + Math.random() * 0.25, ph: Math.random() * 6.3, sw: 0.3 + Math.random() * 0.7,
             a: 0.55 + Math.random() * 0.45, vx: 0, extra: 0 };
  }

  /* Kanten einsammeln (in Seitenkoordinaten, damit der Schnee beim Scrollen mitwandert) */
  function measure() {
    var sy = win.scrollY, sx = win.scrollX, keep = {};
    ledges.forEach(function (l) { keep[l.id] = l; });
    var list = [], id = 0;
    doc.querySelectorAll(LEDGES).forEach(function (el) {
      if (el.closest(".top, .modal, dialog, .snowglobe")) return;
      var r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 14) return;
      /* schräg gestellte Karten und Bilder: die echte Oberkante ausrechnen */
      var ang = angleOf(el), w = el.offsetWidth || r.width, hgt = el.offsetHeight || r.height;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2, co = Math.cos(ang), si = Math.sin(ang);
      var lx = cx + (-w / 2) * co - (-hgt / 2) * si, ly = cy + (-w / 2) * si + (-hgt / 2) * co;
      var rx = cx + (w / 2) * co - (-hgt / 2) * si, ry = cy + (w / 2) * si + (-hgt / 2) * co;
      if (Math.abs(ang) > 0.35) return;            // stark gedreht: dort bleibt kein Schnee liegen
      var cs = win.getComputedStyle(el);
      if (cs.visibility === "hidden" || +cs.opacity < 0.5) return;
      var key = el.__snowId || (el.__snowId = "s" + (++measure.n));
      var old = keep[key], n = Math.max(2, Math.ceil((rx - lx) / BIN));
      var l = old && old.bins.length === n ? old : { id: key, el: el, bins: new Float32Array(n), fresh: !old };
      if (old && old !== l) for (var i = 0; i < n; i++) l.bins[i] = old.bins[Math.min(old.bins.length - 1, Math.floor(i * old.bins.length / n))];
      l.x0 = lx + sx; l.x1 = rx + sx; l.y0 = ly + sy; l.y1 = ry + sy; l.w = rx - lx; l.ang = ang; l.len = Math.hypot(rx - lx, ry - ly); l.dirty = true;
      l.cap = Math.min(11, 4 + l.w * 0.022);
      /* Tannenzweig in der linken oberen Ecke (Formular, Warenkorb): dort keinen Schnee drüberlegen */
      l.cut = 0;
      var bs = win.getComputedStyle(el, "::before");
      if (bs && bs.content && bs.content !== "none" && bs.content !== "normal" && bs.position === "absolute" && /hjoerne/.test(bs.backgroundImage)) {
        l.cut = Math.max(0, parseFloat(bs.width) + parseFloat(bs.left) + 8);
      }
      if (l.fresh) {                              // gleich zu Beginn liegt schon etwas Schnee
        l.fresh = false;
        var base = l.cap * (0.25 + Math.random() * 0.2), ph = Math.random() * 6;
        for (var q = 0; q < n; q++) l.bins[q] = Math.min(capAt(l, q), base * (0.75 + 0.25 * Math.sin(q * 0.21 + ph) + 0.12 * Math.sin(q * 0.63)));
        l.has = true;
      }
      list.push(l); id++;
    });
    ledges.forEach(function (o) { if (list.indexOf(o) < 0 && o.cv) { o.cv.remove(); o.cv = null; } });
    ledges = list;
  }
  measure.n = 0;
  /* Drehung eines Elements samt Eltern (rotate oder transform), in Bogenmaß */
  function angleOf(el) {
    var a = 0;
    for (var i = 0; el && el !== doc.body && i < 5; i++, el = el.parentElement) {
      var cs = win.getComputedStyle(el);
      if (cs.rotate && cs.rotate !== "none") { var m = /(-?[\d.]+)deg/.exec(cs.rotate); if (m) a += parseFloat(m[1]) * Math.PI / 180; }
      if (cs.transform && cs.transform !== "none") { var t = /matrix\(([^,]+),\s*([^,]+)/.exec(cs.transform); if (t) a += Math.atan2(parseFloat(t[2]), parseFloat(t[1])); }
    }
    return a;
  }
  function surfY(v, i) { return v.y0 + (v.y1 - v.y0) * (i / Math.max(1, v.l.bins.length - 1)); }

  function capAt(l, i) {                          // zu den Enden hin weniger Schnee – er rutscht dort ab
    if (l.cut && i * BIN < l.cut) return 0;
    var d = Math.min(i - (l.cut ? Math.ceil(l.cut / BIN) : 0), l.bins.length - 1 - i) * BIN;
    if (d < 0) return 0;
    return l.cap * Math.min(1, d / (l.cap * 2.2 + 4));
  }
  function addSnow(l, x, amount) {
    var c = Math.round((x - l.x0) / BIN);
    for (var k = -4; k <= 4; k++) {
      var i = c + k; if (i < 0 || i >= l.bins.length) continue;
      var v = l.bins[i] + amount * (1 - Math.abs(k) / 5), cap = capAt(l, i);
      l.bins[i] = Math.min(cap, v);
    }
    l.has = true; l.dirty = true;
  }

  /* Schneehaufen einer Kante zeichnen (nur wenn sich etwas geändert hat) */
  function drawPile(l) {
    l.dirty = false;
    var b = l.bins, n = b.length, any = false;
    for (var z = 0; z < n; z++) if (b[z] > 0.3) { any = true; break; }
    if (!any) { if (l.cv) l.cv.style.display = "none"; return; }
    var PH = Math.ceil(l.cap + 8), PW = Math.ceil(l.len) + 2;
    if (!l.cv) { l.cv = doc.createElement("canvas"); pileBox.appendChild(l.cv); }
    var c = l.cv;
    if (c.width !== Math.round(PW * dpr) || c.height !== Math.round(PH * dpr)) { c.width = Math.round(PW * dpr); c.height = Math.round(PH * dpr); c.style.width = PW + "px"; c.style.height = PH + "px"; }
    c.style.display = "block";
    c.style.transform = "translate(" + l.x0.toFixed(1) + "px," + (l.y0 - PH + 1.5).toFixed(1) + "px) rotate(" + l.ang + "rad)";
    var g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, PW, PH);
    var step = l.len / Math.max(1, n - 1), base = PH - 1.5;
    g.beginPath(); g.moveTo(0, base);
    for (var i = 0; i < n; i++) {
      var hh = b[i], hp = i > 0 ? b[i - 1] : hh, hn = i < n - 1 ? b[i + 1] : hh;
      g.lineTo(i * step, base - (hp + 2 * hh + hn) / 4);
    }
    g.lineTo(l.len, base); g.closePath();
    g.fillStyle = "#fffdf8"; g.shadowColor = "rgba(70,90,125,.55)"; g.shadowBlur = 4; g.shadowOffsetY = 1;
    g.fill();
  }

  function shake(power) {
    var sy = win.scrollY, sx = win.scrollX;
    /* liegender Schnee rutscht von den Kanten */
    ledges.forEach(function (l) {
      if (!l.has) return;
      var v = { l: l, y0: l.y0 - sy, y1: l.y1 - sy };
      if (Math.max(v.y0, v.y1) > -20 && Math.min(v.y0, v.y1) < H + 20) {
        for (var i = 0; i < l.bins.length; i += 2) {
          var h = l.bins[i]; if (h < 0.4) continue;
          var x = l.x0 - sx + i * BIN, dir = i < l.bins.length / 2 ? -1 : 1;
          slides.push({ x: x, y: surfY(v, i) - h * Math.random(), vx: dir * (0.6 + Math.random() * 2.2) * power + (Math.random() - 0.5), vy: -Math.random() * 1.6 * power,
                        r: 0.9 + Math.min(2.4, h * 0.25) * Math.random(), a: 0.9 });
        }
      }
      l.bins.fill(0); l.has = false; l.dirty = true;
    });
    if (slides.length > 900) slides.splice(0, slides.length - 900);
    /* wie in der Schneekugel: viel Schnee wirbelt auf und sinkt dann langsam ab */
    var n = Math.round((mobile ? 380 : 600) * Math.min(1.6, power));
    for (var k = 0; k < n; k++) {
      var r = 0.9 + Math.random() * Math.random() * 3;
      globe.push({ x: Math.random() * W, y: Math.random() * H, r: r, vx: (Math.random() - 0.5) * 7 * power, vy: (Math.random() - 0.7) * 6 * power,
                   ph: Math.random() * 6.3, a: 0.6 + Math.random() * 0.4, age: 0, life: 7000 + Math.random() * 7000, fall: 0.18 + r * 0.12 + Math.random() * 0.15 });
    }
    if (globe.length > 1800) globe.splice(0, globe.length - 1800);
    swirl = Math.min(1.2, swirl + 0.6 * power);
  }

  var last = performance.now(), lastMeasure = 0;
  function frame(now) {
    var dt = Math.min(3, (now - last) / 16.7); last = now;
    if (now - lastMeasure > 900) { measure(); lastMeasure = now; }
    var sy = win.scrollY, sx = win.scrollX, t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    swirl *= Math.pow(0.985, dt);

    /* sichtbare Kanten für diesen Frame */
    var vis = [];
    for (var j = 0; j < ledges.length; j++) {
      var l = ledges[j], y0 = l.y0 - sy, y1 = l.y1 - sy;
      if (Math.max(y0, y1) > -30 && Math.min(y0, y1) < H + 10) vis.push({ l: l, y0: y0, y1: y1, x0: l.x0 - sx, x1: l.x1 - sx });
    }

    /* fallende Flocken */
    ctx.fillStyle = "#ffffff";
    for (var f = 0; f < flakes.length; f++) {
      var p = flakes[f];
      var wind = Math.sin(t * 0.3) * 0.25;
      var vx = Math.sin(t * p.sw + p.ph) * 0.45 + wind + (swirl > 0.05 ? Math.sin(t * 2.3 + p.ph * 3) * swirl * 2.6 : 0);
      var vy = p.vy - (swirl > 0.05 ? (Math.cos(t * 1.7 + p.ph) + 0.6) * swirl * 1.1 : 0);
      var ny = p.y + vy * dt, nx = p.x + vx * dt;
      if (vy > 0 && swirl < 0.3) {
        for (var k = 0; k < vis.length; k++) {
          var v = vis[k];
          if (nx < v.x0 + 2 || nx > v.x1 - 2) continue;
          var bi = Math.max(0, Math.min(v.l.bins.length - 1, Math.round((nx - v.x0) / BIN)));
          var surf = surfY(v, bi) - v.l.bins[bi];
          if (p.y <= surf && ny >= surf) {
            if (Math.random() < 0.8) { addSnow(v.l, nx + sx, 0.7 + p.r * 0.35); ny = -1e9; }
            break;
          }
        }
      }
      if (ny === -1e9 || ny > H + 8) { flakes[f] = newFlake(false); flakes[f].x = Math.random() * W; continue; }
      if (ny < -60) ny = H + 4;
      if (nx < -10) nx = W + 8; else if (nx > W + 10) nx = -8;
      p.x = nx; p.y = ny;
      ctx.globalAlpha = p.a * 0.5; ctx.fillStyle = "#8a9ab4";       // feiner Rand, damit die Flocke auch auf hellem Papier zu sehen ist
      ctx.beginPath(); ctx.arc(p.x, p.y + 0.4, p.r + 0.6, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = p.a; ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }

    /* aufgewirbelter Schnee der Schneekugel */
    for (var gi = globe.length - 1; gi >= 0; gi--) {
      var g = globe[gi];
      g.age += dt * 16.7;
      if (g.age > g.life) { globe.splice(gi, 1); continue; }
      var damp = Math.pow(0.965, dt);
      g.vx = g.vx * damp + Math.sin(t * 1.3 + g.ph) * 0.03 * dt;
      g.vy = g.vy * damp + (g.fall - g.vy) * 0.025 * dt;
      var gx = g.x + g.vx * dt, gy = g.y + g.vy * dt;
      if (g.vy > 0 && g.age > 1200) {
        for (var gk = 0; gk < vis.length; gk++) {
          var gv = vis[gk];
          if (gx < gv.x0 + 2 || gx > gv.x1 - 2) continue;
          var gb = Math.max(0, Math.min(gv.l.bins.length - 1, Math.round((gx - gv.x0) / BIN)));
          var gs = surfY(gv, gb) - gv.l.bins[gb];
          if (g.y <= gs && gy >= gs) { if (Math.random() < 0.45) { addSnow(gv.l, gx + sx, 0.4 + g.r * 0.2); gy = -1e9; } break; }
        }
      }
      if (gy === -1e9 || gy > H + 10) { globe.splice(gi, 1); continue; }
      if (gx < -10) gx = W + 8; else if (gx > W + 10) gx = -8;
      if (gy < -20) { gy = -20; g.vy = Math.abs(g.vy) * 0.3; }
      g.x = gx; g.y = gy;
      var fade = Math.min(1, (g.life - g.age) / 3000, g.age / 250);
      ctx.globalAlpha = g.a * fade * 0.5; ctx.fillStyle = "#8a9ab4";
      ctx.beginPath(); ctx.arc(g.x, g.y + 0.4, g.r + 0.6, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = g.a * fade; ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.2832); ctx.fill();
    }

    /* abrutschender Schnee nach dem Schütteln */
    for (var s = slides.length - 1; s >= 0; s--) {
      var q = slides[s];
      q.vy += 0.14 * dt; q.vx *= Math.pow(0.99, dt);
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.y > H + 10 || q.x < -20 || q.x > W + 20) { slides.splice(s, 1); continue; }
      ctx.globalAlpha = q.a;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.2832); ctx.fill();
    }

    /* liegender Schnee: nur geänderte Haufen neu zeichnen */
    for (var m = 0; m < ledges.length; m++) if (ledges[m].dirty) drawPile(ledges[m]);
    ctx.globalAlpha = 1;
    if (!doc.hidden) raf = requestAnimationFrame(frame);
  }
  var raf = 0;
  function start() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }
  doc.addEventListener("visibilitychange", function () { if (!doc.hidden) start(); });

  /* ---------- Schütteln erkennen ---------- */
  var lastAcc = null, hits = [];
  function onMotion(e) {
    var a = e.accelerationIncludingGravity || e.acceleration;
    if (!a || a.x === null) return;
    if (lastAcc) {
      var d = Math.abs(a.x - lastAcc.x) + Math.abs(a.y - lastAcc.y) + Math.abs(a.z - lastAcc.z);
      var now = Date.now();
      if (d > 24) { hits.push(now); hits = hits.filter(function (h) { return now - h < 700; }); if (hits.length >= 2) { hits = []; shake(Math.min(1.6, d / 30)); } }
    }
    lastAcc = { x: a.x, y: a.y, z: a.z };
  }
  win.addEventListener("devicemotion", onMotion);
  /* iPhone fragt einmal nach Erlaubnis für Bewegungsdaten – beim ersten Antippen */
  if (win.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === "function") {
    var ask = function () { doc.removeEventListener("touchend", ask); DeviceMotionEvent.requestPermission().catch(function () {}); };
    doc.addEventListener("touchend", ask);
  }
  /* Computer: Maus schnell hin und her = schütteln */
  var mx = null, mdir = 0, flips = [];
  win.addEventListener("mousemove", function (e) {
    if (mx !== null) {
      var dx = e.clientX - mx;
      if (Math.abs(dx) > 14) {
        var dir = dx > 0 ? 1 : -1, now = Date.now();
        if (dir !== mdir) { mdir = dir; flips.push(now); flips = flips.filter(function (h) { return now - h < 900; }); if (flips.length >= 5) { flips = []; shake(1); } }
      }
    }
    mx = e.clientX;
  }, { passive: true });

  /* einmaliger Hinweis */
  try {
    if (JK.t && JK.t["snow.hint"] && !sessionStorage.getItem("jk-snow-hint")) {
      setTimeout(function () {
        sessionStorage.setItem("jk-snow-hint", "1");
        var el = doc.createElement("div"); el.className = "cal-tip snow-tip"; el.setAttribute("role", "status");
        el.textContent = JK.t[mobile ? "snow.hint" : "snow.hintPc"] || JK.t["snow.hint"];
        doc.body.appendChild(el); requestAnimationFrame(function () { el.classList.add("on"); });
        setTimeout(function () { el.classList.remove("on"); }, 5200);
      }, 9000);
    }
  } catch (e) {}

  win.addEventListener("resize", function () { clearTimeout(resize.t); resize.t = setTimeout(resize, 150); });
  win.addEventListener("load", measure);
  resize(); start();
  win.JKSnow = { shake: shake };
})();
