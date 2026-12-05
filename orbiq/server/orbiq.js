/*
 * Orbiq \u2013 360\u00b0-Ansicht f\u00fcr die Website.
 * Einbauen:
 *   <div class="orbiq" data-id="ID"></div>
 *   <script src="https://www.wunsch-fabrik.dk/projekte/orbiq/orbiq.js" defer></script>
 * Optionen am div: data-auto="0" (nicht von selbst drehen), data-rahmen="0" (ohne Rahmen/Hintergrund)
 */
(function () {
  'use strict';
  var script = document.currentScript;
  var BASE = script && script.src ? script.src.replace(/[^\/]*(\?.*)?$/, '') : 'https://www.wunsch-fabrik.dk/projekte/orbiq/';

  var css = '' +
    '.orbiq{position:relative;width:100%;max-width:700px;aspect-ratio:1/1;user-select:none;-webkit-user-select:none;touch-action:pan-y;' +
    'background:#fff;border-radius:14px;overflow:hidden;cursor:grab;font-family:system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.orbiq.df-ohne{border-radius:0;background:transparent}' +
    '.orbiq.df-drag{cursor:grabbing}' +
    '.orbiq img.df-bild{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;transform-origin:50% 50%;transition:transform .25s}' +
    '.orbiq .df-lade{position:absolute;left:15%;right:15%;bottom:48%;height:6px;border-radius:3px;background:rgba(0,0,0,.08);overflow:hidden}' +
    '.orbiq .df-lade i{display:block;height:100%;width:0;background:#4FC3F7;transition:width .2s}' +
    '.orbiq .df-tipp{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(16,21,31,.72);color:#fff;' +
    'font-size:13px;padding:7px 14px;border-radius:20px;pointer-events:none;transition:opacity .6s;white-space:nowrap}' +
    '.orbiq .df-knopf{position:absolute;top:10px;width:38px;height:38px;border:0;border-radius:50%;background:rgba(16,21,31,.55);color:#fff;' +
    'font-size:18px;line-height:38px;text-align:center;cursor:pointer;padding:0}' +
    '.orbiq .df-knopf:hover{background:rgba(16,21,31,.8)}' +
    '.orbiq .df-voll{right:10px}.orbiq .df-zoom{right:56px}.orbiq .df-oben{right:102px}' +
    '.orbiq .df-knopf{z-index:3}.orbiq .df-3d{left:10px;width:auto;padding:0 15px;border-radius:19px;font-size:14px;font-weight:600;line-height:38px;background:linear-gradient(135deg,#38BDF8,#818CF8);color:#06121F}' +
    '.orbiq .df-3dbox{position:absolute;inset:0;z-index:2;background:inherit;cursor:grab}' +
    '.orbiq:fullscreen{max-width:none;border-radius:0;background:#fff}' +
    '.orbiq .df-fehler{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#98A2B8;font-size:14px;text-align:center;padding:20px}';

  function addCss() {
    if (document.getElementById('orbiq-css')) return;
    var s = document.createElement('style');
    s.id = 'orbiq-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  function init(box) {
    if (box.__drehfoto) return;
    box.__drehfoto = true;
    box.classList.add('orbiq');
    addCss();
    var id = box.getAttribute('data-id');
    if (box.getAttribute('data-rahmen') === '0') box.classList.add('df-ohne');
    var lade = el('div', 'df-lade', box), bar = el('i', '', lade);
    fetch(BASE + 'upload.php?a=meta&id=' + encodeURIComponent(id))
      .then(function (r) { return r.json(); })
      .then(function (m) {
        if (!m.ok) throw new Error(m.error || 'Nicht gefunden');
        build(box, m, lade, bar);
      })
      .catch(function (e) {
        lade.remove();
        el('div', 'df-fehler', box).textContent = '360\u00b0-Ansicht nicht verf\u00fcgbar (' + e.message + ')';
      });
  }

  function build(box, m, lade, bar) {
    var dir = BASE + 'objekte/' + m.id + '/';
    var rings = m.rings || [];
    var frames = [];   // frames[ring][i] = Image
    var total = 0, loaded = 0;
    rings.forEach(function (n) { total += n; });
    if (!total) return;

    var img = el('img', 'df-bild', box);
    img.alt = m.name || '360\u00b0-Ansicht';
    img.draggable = false;
    var tipp = el('div', 'df-tipp', box);
    tipp.textContent = rings.length > 1 ? '\u2194 Ziehen zum Drehen \u00b7 \u2195 von oben ansehen' : '\u2194 Ziehen zum Drehen';

    var ring = 0, pos = 0, auto = box.getAttribute('data-auto') !== '0', zoom = 1, panX = 0, panY = 0;

    function src(r, i) { return dir + 'r' + r + '_' + ('00' + i).slice(-3) + '.jpg?v=' + (m.v || 0); }

    // erst das erste Bild, dann alle anderen
    rings.forEach(function (n, r) {
      frames[r] = [];
      for (var i = 0; i < n; i++) {
        var im = new Image();
        im.decoding = 'async';
        im.onload = im.onerror = function () {
          loaded++;
          bar.style.width = Math.round(loaded / total * 100) + '%';
          if (loaded >= total) { lade.remove(); }
        };
        frames[r].push(im);
      }
    });
    frames[0][0].src = src(0, 0);
    img.src = src(0, 0);
    setTimeout(function () {
      rings.forEach(function (n, r) { for (var i = 0; i < n; i++) if (!frames[r][i].src) frames[r][i].src = src(r, i); });
    }, 50);

    function show() {
      var n = rings[ring];
      var i = ((Math.round(pos) % n) + n) % n;
      var f = frames[ring][i];
      if (f.complete && f.naturalWidth) img.src = f.src;
      img.style.transform = zoom > 1 ? 'translate(' + panX + 'px,' + panY + 'px) scale(' + zoom + ')' : '';
    }

    // von selbst langsam drehen, bis jemand anfasst
    var last = 0;
    function tick(t) {
      if (auto && loaded >= Math.min(total, rings[0])) {
        if (!last) last = t;
        pos += (t - last) / 1000 * rings[ring] / 8; // eine Runde in 8 s
        show();
      }
      last = t;
      if (auto) requestAnimationFrame(tick);
    }
    if (auto) requestAnimationFrame(tick);

    function stopAuto() {
      auto = false;
      tipp.style.opacity = '0';
    }

    // Ziehen
    var drag = null;
    box.addEventListener('pointerdown', function (e) {
      if (e.target.classList.contains('df-knopf') || (e.target.closest && e.target.closest('.df-3dbox'))) return;
      stopAuto();
      drag = { x: e.clientX, y: e.clientY, pos: pos, panX: panX, panY: panY, ringDone: false, axis: null };
      box.classList.add('df-drag');
      try { box.setPointerCapture(e.pointerId); } catch (_) {}
    });
    box.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (zoom > 1) { panX = drag.panX + dx; panY = drag.panY + dy; show(); return; }
      if (!drag.axis && Math.abs(dx) + Math.abs(dy) > 8) drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'y' && rings.length > 1 && !drag.ringDone && Math.abs(dy) > box.clientHeight * 0.12) {
        setRing(dy > 0 ? 1 : 0);
        drag.ringDone = true; drag.x = e.clientX; drag.pos = pos;
      }
      if (drag.axis === 'x') {
        e.preventDefault();
        pos = drag.pos - dx / box.clientWidth * rings[ring] * 1.1;
        show();
      }
    });
    function end() { drag = null; box.classList.remove('df-drag'); }
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    // waagerechtes Wischen auf dem Handy nicht als Scrollen werten
    box.addEventListener('touchmove', function (e) { if (drag && drag.axis === 'x') e.preventDefault(); }, { passive: false });

    function setRing(r) {
      if (r === ring || r >= rings.length) return;
      var frac = pos / rings[ring];
      ring = r;
      pos = frac * rings[ring];
      show();
    }

    // Tastatur
    box.tabIndex = 0;
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { stopAuto(); pos -= 1; show(); e.preventDefault(); }
      if (e.key === 'ArrowRight') { stopAuto(); pos += 1; show(); e.preventDefault(); }
      if (e.key === 'ArrowUp') { stopAuto(); setRing(1); e.preventDefault(); }
      if (e.key === 'ArrowDown') { stopAuto(); setRing(0); e.preventDefault(); }
    });

    // Kn\u00f6pfe: Vollbild, Zoom, von oben
    function knopf(cls, txt, title, fn) {
      var b = el('button', 'df-knopf ' + cls, box);
      b.type = 'button'; b.textContent = txt; b.title = title;
      b.addEventListener('click', function (e) { e.stopPropagation(); stopAuto(); fn(b); });
      return b;
    }
    if (box.requestFullscreen) knopf('df-voll', '\u26f6', 'Vollbild', function () {
      if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen();
    });
    knopf('df-zoom', '+', 'Vergr\u00f6\u00dfern', function (b) {
      zoom = zoom > 1 ? 1 : 2.2; panX = panY = 0;
      b.textContent = zoom > 1 ? '\u2212' : '+';
      show();
    });
    // Echtes 3D-Modell (Orbiq 3D), falls vorhanden
    if (m.modell) {
      var ansicht3d = null, box3d = null;
      knopf('df-3d', '3D', 'Als 3D-Modell frei drehen', function (b) {
        if (box3d) { ansicht3d.stop(); box3d.remove(); box3d = null; b.textContent = '3D'; return; }
        box3d = el('div', 'df-3dbox', box);
        b.textContent = 'Fotos';
        ladeModellJs(function () { ansicht3d = window.OrbiqModell.zeige(box3d, dir + 'modell.glb?v=' + (m.v || 0)); });
      });
    }
    if (rings.length > 1) knopf('df-oben', '\u2912', 'Von oben / von vorn', function () { setRing(ring ? 0 : 1); });

    box.addEventListener('dblclick', function () {
      stopAuto(); zoom = zoom > 1 ? 1 : 2.2; panX = panY = 0;
      var z = box.querySelector('.df-zoom'); if (z) z.textContent = zoom > 1 ? '\u2212' : '+';
      show();
    });
  }

  var modellJs = null;
  function ladeModellJs(fn) {
    if (window.OrbiqModell) return fn();
    if (!modellJs) {
      modellJs = [];
      var sc = document.createElement('script');
      sc.src = BASE + 'modell.js';
      sc.onload = function () { modellJs.forEach(function (f) { f(); }); };
      document.head.appendChild(sc);
    }
    modellJs.push(fn);
  }

  function initAll() {
    var list = document.querySelectorAll('.orbiq[data-id], .drehfoto[data-id]');
    for (var i = 0; i < list.length; i++) init(list[i]);
  }

  window.Orbiq = window.DrehFoto = { init: init, initAll: initAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll); else initAll();
})();
