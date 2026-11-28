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
  var W = 0, H = 0, dpr = 1, flakes = [], slides = [], ledges = [], swirl = 0, t0 = performance.now();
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
      var cs = win.getComputedStyle(el);
      if (cs.visibility === "hidden" || +cs.opacity < 0.5) return;
      var key = el.__snowId || (el.__snowId = "s" + (++measure.n));
      var old = keep[key], n = Math.max(2, Math.ceil(r.width / BIN));
      var l = old && old.bins.length === n ? old : { id: key, el: el, bins: new Float32Array(n), fresh: !old };
      if (old && old !== l) for (var i = 0; i < n; i++) l.bins[i] = old.bins[Math.min(old.bins.length - 1, Math.floor(i * old.bins.length / n))];
      l.x0 = r.left + sx; l.x1 = r.right + sx; l.top = r.top + sy; l.w = r.width;
      l.cap = Math.min(11, 4 + r.width * 0.022);
      if (l.fresh) {                              // gleich zu Beginn liegt schon etwas Schnee
        l.fresh = false;
        var base = l.cap * (0.25 + Math.random() * 0.2), ph = Math.random() * 6;
        for (var q = 0; q < n; q++) l.bins[q] = Math.min(capAt(l, q), base * (0.75 + 0.25 * Math.sin(q * 0.21 + ph) + 0.12 * Math.sin(q * 0.63)));
        l.has = true;
      }
      list.push(l); id++;
    });
    ledges = list;
  }
  measure.n = 0;

  function capAt(l, i) {                          // zu den Enden hin weniger Schnee – er rutscht dort ab
    var d = Math.min(i, l.bins.length - 1 - i) * BIN;
    return l.cap * Math.min(1, d / (l.cap * 2.2 + 4));
  }
  function addSnow(l, x, amount) {
    var c = Math.round((x - l.x0) / BIN);
    for (var k = -4; k <= 4; k++) {
      var i = c + k; if (i < 0 || i >= l.bins.length) continue;
      var v = l.bins[i] + amount * (1 - Math.abs(k) / 5), cap = capAt(l, i);
      l.bins[i] = Math.min(cap, v);
    }
    l.has = true;
  }

  function shake(power) {
    var sy = win.scrollY, sx = win.scrollX;
    ledges.forEach(function (l) {
      if (!l.has) return;
      var top = l.top - sy;
      if (top > -20 && top < H + 20) {
        for (var i = 0; i < l.bins.length; i += 2) {
          var h = l.bins[i]; if (h < 0.4) continue;
          var x = l.x0 - sx + i * BIN, dir = i < l.bins.length / 2 ? -1 : 1;
          slides.push({ x: x, y: top - h * Math.random(), vx: dir * (0.6 + Math.random() * 2.2) * power + (Math.random() - 0.5), vy: -Math.random() * 1.6 * power,
                        r: 0.9 + Math.min(2.4, h * 0.25) * Math.random(), a: 0.9 });
        }
      }
      l.bins.fill(0); l.has = false;
    });
    if (slides.length > 900) slides.splice(0, slides.length - 900);
    swirl = Math.min(1.6, swirl + 0.9 * power);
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
      var l = ledges[j], top = l.top - sy;
      if (top > -30 && top < H + 10) vis.push({ l: l, top: top, x0: l.x0 - sx, x1: l.x1 - sx });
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
          var surf = v.top - v.l.bins[bi];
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

    /* abrutschender Schnee nach dem Schütteln */
    for (var s = slides.length - 1; s >= 0; s--) {
      var q = slides[s];
      q.vy += 0.14 * dt; q.vx *= Math.pow(0.99, dt);
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.y > H + 10 || q.x < -20 || q.x > W + 20) { slides.splice(s, 1); continue; }
      ctx.globalAlpha = q.a;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.2832); ctx.fill();
    }

    /* liegender Schnee auf den Kanten */
    ctx.globalAlpha = 1;
    for (var m = 0; m < vis.length; m++) {
      var e = vis[m], L = e.l;
      if (!L.has) continue;
      var b = L.bins, n = b.length, any = false;
      for (var z = 0; z < n; z++) if (b[z] > 0.3) { any = true; break; }
      if (!any) continue;
      ctx.beginPath();
      ctx.moveTo(e.x0, e.top + 0.5);
      for (var i = 0; i < n; i++) {
        var hh = b[i], hp = i > 0 ? b[i - 1] : hh, hn = i < n - 1 ? b[i + 1] : hh;
        ctx.lineTo(e.x0 + i * BIN, e.top + 0.5 - (hp + 2 * hh + hn) / 4);
      }
      ctx.lineTo(e.x1, e.top + 0.5);
      ctx.closePath();
      ctx.fillStyle = "#fffdf8";
      ctx.shadowColor = "rgba(70,90,125,.55)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
      ctx.fill();
      ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = "#ffffff";
    }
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
