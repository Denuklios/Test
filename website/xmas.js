/* Wunsch-Fabrik.dk – Weihnachts-Deko (im Admin unter „Weihnachten“ an/aus)
 * Schnee über der ganzen Seite, Tannenbaum neben dem Logo und im Footer,
 * Weihnachtsgrüße-Popup (einmal pro Tag, erneut wenn der Text geändert wurde). */
(function () {
  'use strict';
  var API = 'xmas_api.php?action=get';

  /* ── Tannenbaum als SVG: gezackte Astetagen mit Licht-/Schattenseite, Schnee auf den Ästen,
        Girlande, funkelnde Lichter und ein leuchtender Stern ── */
  var uid = 0;
  function tier(cx, top, bottom, half, tips, droop) {
    // Ast-Etage: Spitze oben, unten gezackte Zweigspitzen, die leicht nach unten hängen
    var d = 'M' + cx + ' ' + top + ' L' + (cx - half) + ' ' + bottom;
    var step = (half * 2) / tips;
    for (var i = 0; i < tips; i++) {
      var x0 = cx - half + i * step, x1 = x0 + step, xm = x0 + step / 2;
      var edge = Math.abs(xm - cx) / half;          // außen hängen die Zweige tiefer
      var up = bottom - droop * (1.1 - edge * 0.5);
      d += ' Q' + (x0 + step * 0.25).toFixed(1) + ' ' + (up + droop * 0.15).toFixed(1) + ' ' + xm.toFixed(1) + ' ' + up.toFixed(1);
      d += ' Q' + (x1 - step * 0.25).toFixed(1) + ' ' + (up + droop * 0.15).toFixed(1) + ' ' + x1.toFixed(1) + ' ' + bottom.toFixed(1);
    }
    return d + ' Z';
  }
  function snowCap(cx, top, bottom, half) {
    // Schneekante entlang der linken und rechten Astflanke (nur oberes Drittel, wellig)
    var y = top + (bottom - top) * 0.42, w = half * 0.42;
    return 'M' + cx + ' ' + top + ' L' + (cx - w).toFixed(1) + ' ' + y.toFixed(1) +
      ' Q' + (cx - w * 0.6).toFixed(1) + ' ' + (y - 2.2).toFixed(1) + ' ' + (cx - w * 0.3).toFixed(1) + ' ' + (y + 0.8).toFixed(1) +
      ' Q' + cx + ' ' + (y - 3).toFixed(1) + ' ' + (cx + w * 0.3).toFixed(1) + ' ' + (y + 0.8).toFixed(1) +
      ' Q' + (cx + w * 0.6).toFixed(1) + ' ' + (y - 2.2).toFixed(1) + ' ' + (cx + w).toFixed(1) + ' ' + y.toFixed(1) + ' Z';
  }
  function star(cx, cy, r) {
    var p = [];
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r;
      p.push((cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2));
    }
    return 'M' + p.join(' L') + ' Z';
  }
  function treeSVG(opts) {
    opts = opts || {};
    var id = 'wft' + (++uid), mini = !!opts.mini;
    var tiers = mini
      ? [[14, 44, 20, 5, 5], [28, 62, 28, 6, 6], [44, 84, 36, 7, 7]]
      : [[12, 40, 18, 5, 4], [24, 56, 26, 6, 5], [38, 74, 34, 7, 6], [52, 94, 42, 8, 7]];
    var cx = 50, s = '';
    s += '<svg class="wf-tree' + (mini ? ' wf-tree-mini' : '') + '" viewBox="0 0 100 112" role="img" aria-label="Weihnachtsbaum" xmlns="http://www.w3.org/2000/svg">';
    s += '<defs>' +
      '<linearGradient id="' + id + 'g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#2f9e57"/><stop offset=".5" stop-color="#1f7a43"/><stop offset="1" stop-color="#0f4d2a"/></linearGradient>' +
      '<linearGradient id="' + id + 'd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>' +
      '<linearGradient id="' + id + 't" x1="0" x2="1"><stop offset="0" stop-color="#8a5a33"/><stop offset="1" stop-color="#4e3019"/></linearGradient>' +
      '<radialGradient id="' + id + 's"><stop offset="0" stop-color="#fff7c2"/><stop offset=".55" stop-color="#ffd54a"/><stop offset="1" stop-color="#e8a317"/></radialGradient>' +
      '<filter id="' + id + 'f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '</defs>';
    // Stamm
    var last = tiers[tiers.length - 1];
    s += '<path d="M44 ' + (last[1] - 4) + ' L43 ' + (last[1] + 12) + ' Q50 ' + (last[1] + 14) + ' 57 ' + (last[1] + 12) + ' L56 ' + (last[1] - 4) + ' Z" fill="url(#' + id + 't)"/>';
    // Etagen von unten nach oben, damit die oberen über den unteren liegen
    for (var i = tiers.length - 1; i >= 0; i--) {
      var t = tiers[i], d = tier(cx, t[0], t[1], t[2], t[4], t[3]);
      s += '<path d="' + d + '" fill="url(#' + id + 'g)"/>';
      s += '<path d="' + d + '" fill="url(#' + id + 'd)"/>';
      // Mittelrippe / Schattenseite rechts
      s += '<path d="M' + cx + ' ' + t[0] + ' L' + cx + ' ' + (t[1] - t[3] * 0.6) + ' L' + (cx + t[2] * 0.95) + ' ' + (t[1] - 0.5) + ' Z" fill="#06331a" opacity=".22"/>';
      // Licht von links: helle Kante an der linken Astflanke
      s += '<path d="M' + cx + ' ' + t[0] + ' L' + (cx - t[2] * 0.98) + ' ' + (t[1] - 0.5) + '" stroke="#7fd39b" stroke-width="1" opacity=".55" fill="none"/>';
      if (i === 0) s += '<path d="' + snowCap(cx, t[0], t[1], t[2]) + '" fill="#f4f8ff" opacity=".95"/>';
    }
    if (!mini) {
      // Goldene Girlanden
      s += '<path d="M33 49 Q50 58 66 47" fill="none" stroke="#f2c14e" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>';
      s += '<path d="M28 67 Q50 78 72 64" fill="none" stroke="#f2c14e" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>';
      s += '<path d="M24 86 Q50 97 78 83" fill="none" stroke="#f2c14e" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>';
      // Funkelnde Lichter entlang der Girlanden
      var lights = [[38, 52, '#ff5a5a'], [50, 53.5, '#ffe27a'], [61, 50.5, '#7ec8ff'],
                    [33, 70.5, '#ffe27a'], [44, 73.5, '#ff5a5a'], [56, 73, '#7ec8ff'], [67, 68, '#ffe27a'],
                    [30, 89.5, '#7ec8ff'], [42, 92.5, '#ffe27a'], [55, 92.5, '#ff5a5a'], [70, 87.5, '#7ec8ff']];
      lights.forEach(function (l, k) {
        var dl = 'animation-delay:' + (k * 0.37 % 2.2).toFixed(2) + 's';
        s += '<circle class="wf-light" style="' + dl + '" cx="' + l[0] + '" cy="' + l[1] + '" r="4" fill="' + l[2] + '" opacity=".25"/>';
        s += '<circle class="wf-light" style="' + dl + '" cx="' + l[0] + '" cy="' + l[1] + '" r="1.7" fill="' + l[2] + '"/>';
      });
    } else {
      s += '<path d="M36 50 Q50 57 63 48" fill="none" stroke="#f2c14e" stroke-width="2" stroke-linecap="round"/>';
      s += '<path d="M28 70 Q50 79 72 67" fill="none" stroke="#f2c14e" stroke-width="2" stroke-linecap="round"/>';
    }
    // Stern
    var sy = tiers[0][0] - 1, sr = mini ? 11 : 9;
    s += '<path class="wf-star" d="' + star(cx, sy, sr) + '" fill="url(#' + id + 's)" stroke="#c98a0c" stroke-width=".6" filter="url(#' + id + 'f)"/>';
    s += '</svg>';
    return s;
  }

  var CSS = '' +
    '.wf-tree{display:block;overflow:visible}' +
    '.wf-tree .wf-light{animation:wfTwinkle 2.2s ease-in-out infinite}' +
    '.wf-tree .wf-star{transform-origin:50% 10%;animation:wfStar 3s ease-in-out infinite}' +
    '@keyframes wfTwinkle{0%,100%{opacity:1}50%{opacity:.25}}' +
    '@keyframes wfStar{0%,100%{opacity:1}50%{opacity:.8}}' +
    '.wf-tree-nav{display:inline-flex;align-items:flex-end;height:40px;width:36px;margin-right:-.15rem;flex:0 0 auto}' +
    '.wf-tree-nav .wf-tree{height:40px;width:auto}' +
    '.wf-tree-foot{display:flex;justify-content:center;margin:0 auto .9rem}' +
    '.wf-tree-foot .wf-tree{height:130px;width:auto;filter:drop-shadow(0 6px 18px rgba(255,213,74,.12))}' +
    '#wfSnow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998}' +
    '.wf-xmas-ov{position:fixed;inset:0;background:rgba(5,8,20,.72);backdrop-filter:blur(3px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:1.2rem;opacity:0;transition:opacity .35s}' +
    '.wf-xmas-ov.open{opacity:1}' +
    '.wf-xmas-box{position:relative;max-width:440px;width:100%;text-align:center;color:#f5f1e8;border-radius:22px;padding:2rem 1.8rem 1.8rem;' +
      'background:radial-gradient(120% 90% at 50% 0%,#1d4a33 0%,#0f2a1e 55%,#0a1a14 100%);border:1px solid rgba(242,193,78,.45);' +
      'box-shadow:0 30px 80px rgba(0,0,0,.55),inset 0 0 0 4px rgba(242,193,78,.08);transform:translateY(14px) scale(.97);transition:transform .35s}' +
    '.wf-xmas-ov.open .wf-xmas-box{transform:none}' +
    '.wf-xmas-box .wf-tree{height:120px;width:auto;margin:-.2rem auto .6rem}' +
    '.wf-xmas-title{font-family:"Cormorant Garamond",Georgia,serif;font-size:2rem;font-weight:700;color:#f2c14e;line-height:1.15;margin-bottom:.7rem}' +
    '.wf-xmas-text{font-size:.98rem;line-height:1.65;white-space:pre-line;color:#efe9dc}' +
    '.wf-xmas-ok{margin-top:1.3rem;background:#b3262e;color:#fff;border:0;border-radius:999px;padding:.7rem 1.8rem;font-weight:600;font-size:.95rem;cursor:pointer;box-shadow:0 6px 18px rgba(179,38,46,.35)}' +
    '.wf-xmas-ok:hover{background:#cc2f38}' +
    '.wf-xmas-x{position:absolute;top:.7rem;right:.8rem;background:none;border:0;color:rgba(255,255,255,.6);font-size:1.3rem;cursor:pointer}' +
    '.wf-xmas-x:hover{color:#fff}' +
    '@media (prefers-reduced-motion:reduce){.wf-tree .wf-light,.wf-tree .wf-star{animation:none}}';

  function addCSS() {
    if (document.getElementById('wfXmasCss')) return;
    var st = document.createElement('style'); st.id = 'wfXmasCss'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function addTrees() {
    var logo = document.querySelector('.nav-logo');
    if (logo && !logo.querySelector('.wf-tree-nav')) {
      var sp = document.createElement('span'); sp.className = 'wf-tree-nav'; sp.setAttribute('aria-hidden', 'true');
      sp.innerHTML = treeSVG({ mini: true });
      logo.insertBefore(sp, logo.firstChild);
    }
    var foot = document.querySelector('footer');
    if (foot && !foot.querySelector('.wf-tree-foot')) {
      var dv = document.createElement('div'); dv.className = 'wf-tree-foot'; dv.setAttribute('aria-hidden', 'true');
      dv.innerHTML = treeSVG();
      foot.insertBefore(dv, foot.firstChild);
    }
  }

  /* ── Schnee: kleine weiche Flocken + größere echte Schneekristalle ── */
  function startSnow() {
    if (document.getElementById('wfSnow')) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var c = document.createElement('canvas'); c.id = 'wfSnow'; c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var x = c.getContext('2d'), W = 0, H = 0, dpr = 1, flakes = [];
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      var want = Math.round(Math.min(160, Math.max(40, W * H / 9000)) * (reduce ? 0.3 : 1));
      while (flakes.length < want) flakes.push(mk(true));
      flakes.length = want;
    }
    function mk(any) {
      var crystal = Math.random() < 0.16;
      return { x: Math.random() * W, y: any ? Math.random() * H : -12, r: crystal ? 3.5 + Math.random() * 3.5 : 0.8 + Math.random() * 2.2,
        vy: 0.35 + Math.random() * 0.9, sw: Math.random() * Math.PI * 2, sws: 0.004 + Math.random() * 0.012,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.01, o: 0.55 + Math.random() * 0.45, crystal: crystal };
    }
    function drawCrystal(f) {
      x.save(); x.translate(f.x, f.y); x.rotate(f.rot);
      x.strokeStyle = 'rgba(255,255,255,' + f.o + ')'; x.lineWidth = 1; x.lineCap = 'round';
      for (var i = 0; i < 6; i++) {
        x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -f.r);
        x.moveTo(0, -f.r * 0.55); x.lineTo(-f.r * 0.28, -f.r * 0.8);
        x.moveTo(0, -f.r * 0.55); x.lineTo(f.r * 0.28, -f.r * 0.8);
        x.stroke(); x.rotate(Math.PI / 3);
      }
      x.restore();
    }
    function frame() {
      x.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.sw += f.sws; f.y += f.vy * (reduce ? 0.4 : 1); f.x += Math.sin(f.sw) * 0.45; f.rot += f.vr;
        if (f.y > H + 10 || f.x < -20 || f.x > W + 20) { flakes[i] = mk(false); continue; }
        if (f.crystal) drawCrystal(f);
        else {
          var g = x.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.8);
          g.addColorStop(0, 'rgba(255,255,255,' + f.o + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = g; x.beginPath(); x.arc(f.x, f.y, f.r * 1.8, 0, Math.PI * 2); x.fill();
        }
      }
      requestAnimationFrame(frame);
    }
    window.addEventListener('resize', resize);
    resize(); requestAnimationFrame(frame);
  }

  /* ── Weihnachtsgrüße-Popup ── */
  function curLang() {
    var cur = ''; try { cur = currentLang; } catch (e) { /* Seite ohne Sprachumschalter */ }
    var l = (typeof cur === 'string' && cur) || localStorage.getItem('wf_lang') || document.documentElement.lang || 'de';
    l = String(l).replace(/[^a-z]/gi, '').slice(0, 2).toLowerCase();
    return ['de', 'da', 'en'].indexOf(l) >= 0 ? l : 'de';
  }
  function showGreeting(p) {
    var key = 'wf_xmas_seen', today = new Date().toISOString().slice(0, 10);
    try { var seen = JSON.parse(localStorage.getItem(key) || 'null'); if (seen && seen.date === today && seen.v === p.version) return; } catch (e) { /* zeigen */ }
    var l = curLang(), g = p.texte[l] || p.texte.de;
    if (!g || (!g.titel && !g.text)) g = p.texte.de;
    var ok = { de: 'Danke, Dir auch! 🎄', da: 'Tak, i lige måde! 🎄', en: 'Thanks, you too! 🎄' }[l];
    var ov = document.createElement('div'); ov.className = 'wf-xmas-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="wf-xmas-box"><button class="wf-xmas-x" aria-label="Schließen">✕</button>' + treeSVG() +
      '<div class="wf-xmas-title"></div><div class="wf-xmas-text"></div><button class="wf-xmas-ok"></button></div>';
    ov.querySelector('.wf-xmas-title').textContent = g.titel || '';
    ov.querySelector('.wf-xmas-text').textContent = g.text || '';
    ov.querySelector('.wf-xmas-ok').textContent = ok;
    function close() { ov.classList.remove('open'); setTimeout(function () { ov.remove(); }, 350); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('.wf-xmas-x').onclick = close;
    ov.querySelector('.wf-xmas-ok').onclick = close;
    document.addEventListener('keydown', esc);
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('open'); });
    localStorage.setItem(key, JSON.stringify({ date: today, v: p.version }));
  }

  function init(p) {
    if (!p) return;
    if (p.snow || p.trees || p.popup) addCSS();
    if (p.trees) addTrees();
    if (p.snow) startSnow();
    if (p.popup) setTimeout(function () {
      // nicht gleichzeitig mit dem Angebots-Popup öffnen
      var offer = document.getElementById('offerPopup');
      if (offer && offer.classList.contains('open')) {
        var iv = setInterval(function () { if (!offer.classList.contains('open')) { clearInterval(iv); setTimeout(function () { showGreeting(p); }, 600); } }, 800);
      } else showGreeting(p);
    }, p.delay != null ? p.delay : 1800);
  }

  window.wfXmasTree = treeSVG;   // für die Vorschau im Admin
  window.wfXmasInit = init;
  if (window.WF_XMAS_NO_AUTO) return;
  function go() {
    fetch(API).then(function (r) { return r.json(); }).then(function (d) { if (d && d.ok) init(d.xmas); }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
