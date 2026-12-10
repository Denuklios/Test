// Wunsch-Fabrik – Bewegung auf der Seite: Videos im Maschinenbett, Fadenkreuz mit Koordinaten,
// Einblenden beim Scrollen, Videos nur abspielen, wenn sie zu sehen sind.
(function () {
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Maschinenbett im Kopfbereich ----------
  var vids = [].slice.call(document.querySelectorAll('.hv'));
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  var lines = [].slice.call(document.querySelectorAll('.hl'));
  var cap = document.querySelector('.cap-t');
  var caps = vids.map(function (v) { return v.getAttribute('aria-label'); });
  var cur = 0, heroVisible = true, userPicked = false;

  function show(i) {
    cur = i;
    vids.forEach(function (v, k) {
      v.classList.toggle('on', k === i);
      if (k !== i) { v.pause(); }
    });
    tabs.forEach(function (t, k) { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i); var b = t.querySelector('.bar i'); if (b && k !== i) b.style.width = '0'; });
    lines.forEach(function (l, k) { l.classList.toggle('on', k === i); });
    if (cap) cap.textContent = caps[i] || '';
    var v = vids[i];
    if (v && !reduce && heroVisible) { try { v.currentTime = 0; } catch (e) { /* noch nicht geladen */ } var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    // nächstes Video schon vorladen
    var n = vids[(i + 1) % vids.length]; if (n && n.preload !== 'auto') { n.preload = 'auto'; n.load(); }
  }
  vids.forEach(function (v, k) {
    v.addEventListener('ended', function () { if (k === cur) setTimeout(function () { show((cur + 1) % vids.length); }, 900); });
    v.addEventListener('timeupdate', function () {
      if (k !== cur || !v.duration) return;
      var b = tabs[k] && tabs[k].querySelector('.bar i');
      if (b) b.style.width = (100 * v.currentTime / v.duration) + '%';
    });
  });
  function pick(i) { userPicked = true; show(i); }
  tabs.forEach(function (t, k) { t.addEventListener('click', function () { pick(k); }); });
  lines.forEach(function (l, k) { l.addEventListener('click', function () { pick(k); }); l.addEventListener('mouseenter', function () { if (k !== cur && window.matchMedia('(hover: hover)').matches) pick(k); }); });
  if (vids.length) {
    if (reduce) { vids[0].classList.add('on'); }
    else show(0);
  }

  // Fadenkreuz + Koordinaten (mm, wie im Programm: Ursprung unten links)
  var screen = document.querySelector('.bed-screen');
  var rx = document.querySelector('.rx-v'), ry = document.querySelector('.ry-v');
  function fmt(n) { n = Math.max(0, n); var s = n.toFixed(1); while (s.length < 5) s = '0' + s; return s; }
  if (screen && rx && ry) {
    var W = 300, H = 200; // Arbeitsfeld in mm (3:2)
    var setXY = function (fx, fy) {
      screen.style.setProperty('--cx', (fx * 100) + '%');
      screen.style.setProperty('--cy', (fy * 100) + '%');
      rx.textContent = fmt(fx * W); ry.textContent = fmt((1 - fy) * H);
    };
    screen.addEventListener('pointermove', function (ev) {
      var r = screen.getBoundingClientRect();
      setXY((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
    });
    // ohne Maus: Koordinaten laufen langsam mit (Werkzeugposition angedeutet)
    if (!reduce) {
      var t0 = performance.now(), hovering = false;
      screen.addEventListener('pointerenter', function () { hovering = true; });
      screen.addEventListener('pointerleave', function () { hovering = false; });
      (function loop(t) {
        if (!hovering && heroVisible) {
          var a = (t - t0) / 1000;
          var fx = .5 + .28 * Math.sin(a * .7), fy = .5 + .22 * Math.sin(a * 1.1 + 1);
          rx.textContent = fmt(fx * W); ry.textContent = fmt((1 - fy) * H);
        }
        requestAnimationFrame(loop);
      })(t0);
    }
  }

  // ---------- Sichtbarkeit: Videos nur laufen lassen, wenn man sie sieht ----------
  if ('IntersectionObserver' in window) {
    var hero = document.querySelector('.hero');
    if (hero) new IntersectionObserver(function (en) {
      heroVisible = en[0].isIntersecting;
      var v = vids[cur]; if (!v || reduce) return;
      if (heroVisible) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    }, { threshold: .15 }).observe(hero);

    var loopVids = document.querySelectorAll('.screen video, .final-vids video');
    var vio = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        var v = x.target;
        if (x.isIntersecting && !reduce) {
          if (v.preload === 'none') { v.preload = 'auto'; v.load(); }
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else v.pause();
      });
    }, { rootMargin: '200px 0px', threshold: .2 });
    [].forEach.call(loopVids, function (v) { vio.observe(v); });

    // Einblenden beim Scrollen
    var rio = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); rio.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    [].forEach.call(document.querySelectorAll('.reveal, .track'), function (el) { rio.observe(el); });

    // aktiver Menüpunkt
    var navLinks = [].slice.call(document.querySelectorAll('.nav a'));
    var secs = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var nio = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        var i = secs.indexOf(x.target);
        if (i >= 0 && x.isIntersecting) navLinks.forEach(function (a, k) { a.classList.toggle('on', k === i); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { if (s) nio.observe(s); });
  } else {
    [].forEach.call(document.querySelectorAll('.reveal, .track'), function (el) { el.classList.add('in'); });
  }
})();
