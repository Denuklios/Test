/* Wunsch-Fabrik.dk – Weihnachts-Deko (im Admin unter „Weihnachten“ an/aus)
 * Schnee über der ganzen Seite, Tannenbaum neben dem Logo und im Footer,
 * Weihnachtsgrüße-Popup (einmal pro Tag, erneut wenn der Text geändert wurde). */
(function () {
  'use strict';
  var API = 'xmas_api.php?action=get';

  /* ── Tannenbaum: fein gemaltes Bild (tausende Nadeln mit Raureif, Glanzkugeln, Stern,
        Geschenke). Die Lichter liegen auf zwei eigenen Ebenen und funkeln abwechselnd. ── */
  function treeSVG(opts) {
    if (opts && opts.mini) {
      return '<img class="wf-tree wf-tree-mini" src="xmas-tree-mini.webp" width="33" height="52" alt="" decoding="async">';
    }
    return '<span class="wf-tree wf-tree-big" role="img" aria-label="Weihnachtsbaum">' +
      '<img src="xmas-tree.webp" alt="" decoding="async">' +
      '<img class="wf-la" src="xmas-lights-a.webp" alt="" decoding="async">' +
      '<img class="wf-lb" src="xmas-lights-b.webp" alt="" decoding="async"></span>';
  }

  var CSS = '' +
    '.wf-tree{display:block}' +
    '.wf-tree-big{position:relative;aspect-ratio:600/954}' +
    '.wf-tree-big img{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '.wf-tree-big .wf-la{animation:wfTwinkle 2.6s ease-in-out infinite}' +
    '.wf-tree-big .wf-lb{animation:wfTwinkle 2.6s ease-in-out -1.3s infinite}' +
    '@keyframes wfTwinkle{0%,100%{opacity:1}50%{opacity:.15}}' +
    '.wf-tree-nav{display:inline-flex;align-items:flex-end;flex:0 0 auto;margin:-8px 0 -6px}' +
    '.wf-tree-nav .wf-tree{height:52px;width:auto}' +
    '.wf-tree-foot{display:flex;justify-content:center;margin:0 auto 1rem}' +
    '.wf-tree-foot .wf-tree{height:230px;filter:drop-shadow(0 10px 30px rgba(255,213,74,.10))}' +
    '#wfSnow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998}' +
    '.wf-xmas-ov{position:fixed;inset:0;background:rgba(5,8,20,.72);backdrop-filter:blur(3px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:1.2rem;opacity:0;transition:opacity .35s}' +
    '.wf-xmas-ov.open{opacity:1}' +
    '.wf-xmas-box{position:relative;max-width:440px;width:100%;text-align:center;color:#f5f1e8;border-radius:22px;padding:2rem 1.8rem 1.8rem;' +
      'background:radial-gradient(120% 90% at 50% 0%,#1d4a33 0%,#0f2a1e 55%,#0a1a14 100%);border:1px solid rgba(242,193,78,.45);' +
      'box-shadow:0 30px 80px rgba(0,0,0,.55),inset 0 0 0 4px rgba(242,193,78,.08);transform:translateY(14px) scale(.97);transition:transform .35s}' +
    '.wf-xmas-ov.open .wf-xmas-box{transform:none}' +
    '.wf-xmas-box .wf-tree{height:190px;margin:-.6rem auto .5rem}' +
    '.wf-xmas-title{font-family:"Cormorant Garamond",Georgia,serif;font-size:2rem;font-weight:700;color:#f2c14e;line-height:1.15;margin-bottom:.7rem}' +
    '.wf-xmas-text{font-size:.98rem;line-height:1.65;white-space:pre-line;color:#efe9dc}' +
    '.wf-xmas-ok{margin-top:1.3rem;background:#b3262e;color:#fff;border:0;border-radius:999px;padding:.7rem 1.8rem;font-weight:600;font-size:.95rem;cursor:pointer;box-shadow:0 6px 18px rgba(179,38,46,.35)}' +
    '.wf-xmas-ok:hover{background:#cc2f38}' +
    '.wf-xmas-x{position:absolute;top:.7rem;right:.8rem;background:none;border:0;color:rgba(255,255,255,.6);font-size:1.3rem;cursor:pointer}' +
    '.wf-xmas-x:hover{color:#fff}' +
    '@media (prefers-reduced-motion:reduce){.wf-tree-big .wf-la,.wf-tree-big .wf-lb{animation:none}}';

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
