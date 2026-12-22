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
    '.wf-tree-nav{display:inline-flex;align-items:flex-end;flex:0 0 auto;margin:-8px 0 -6px .1rem}' +
    '.wf-tree-nav .wf-tree{height:52px;width:auto}' +
    '.wf-tree-foot{display:flex;justify-content:center;margin:0 auto 1rem}' +
    '.wf-tree-foot .wf-tree{height:230px;filter:drop-shadow(0 10px 30px rgba(255,213,74,.10))}' +
    '.wf-gift{position:absolute;z-index:5;width:40px;height:auto;cursor:pointer;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45));transition:transform .25s}' +
    '.wf-gift:hover{transform:scale(1.18) rotate(0deg)!important}' +
    '.wf-gift.open{animation:wfGiftOpen .6s ease forwards;pointer-events:none}' +
    '@keyframes wfGiftOpen{0%{transform:scale(1)}40%{transform:scale(1.5) rotate(-8deg)}100%{transform:scale(0) rotate(25deg);opacity:0}}' +
    '.wf-spark{position:absolute;z-index:6;width:8px;height:8px;border-radius:50%;pointer-events:none;animation:wfSpark .9s ease-out forwards}' +
    '@keyframes wfSpark{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}' +
    '.wf-toast{position:fixed;left:50%;bottom:1.6rem;transform:translate(-50%,30px);opacity:0;z-index:10000;background:#0f2a1e;color:#f5f1e8;border:1px solid rgba(242,193,78,.5);' +
      'border-radius:999px;padding:.7rem 1.3rem;font-size:.95rem;box-shadow:0 10px 30px rgba(0,0,0,.45);transition:all .35s;pointer-events:none;white-space:nowrap}' +
    '.wf-toast.show{opacity:1;transform:translate(-50%,0)}' +
    '.wf-elf{position:fixed;z-index:9997;width:96px;height:122px;transition:transform .7s cubic-bezier(.3,1.4,.5,1);cursor:pointer;transform-origin:0 0}' +
    '.wf-elf img{width:100%;height:100%;display:block;filter:drop-shadow(0 4px 10px rgba(0,0,0,.4))}' +
    '.wf-elf .wf-bub{position:absolute;left:50%;top:-38px;transform:translateX(-50%);background:#fff;color:#b3262e;font-weight:700;font-size:.85rem;border-radius:12px;padding:.3rem .6rem;white-space:nowrap;opacity:0;transition:opacity .2s}' +
    '.wf-elf.talk .wf-bub{opacity:1}' +
    '@media (max-width:600px){.wf-elf{width:74px;height:94px}.wf-gift{width:32px}}' +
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
      logo.insertBefore(sp, logo.querySelector('.jingle-tooltip'));   // rechts neben Logo und Schriftzug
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

  var TX = {
    found: { de: '🎁 Du hast ein Geschenk gefunden! ({n} von {t})', da: '🎁 Du har fundet en gave! ({n} af {t})', en: '🎁 You found a present! ({n} of {t})' },
    all:   { de: '🎄 Alle Geschenke gefunden – frohe Weihnachten!', da: '🎄 Alle gaver fundet – glædelig jul!', en: '🎄 All presents found – merry Christmas!' },
    elf:   { de: ['Hohoho! 🎄', 'Psst… 🤫', 'Frohe Weihnachten!', 'Huch, entdeckt!'], da: ['Hohoho! 🎄', 'Psst… 🤫', 'Glædelig jul!', 'Ups, opdaget!'], en: ['Ho ho ho! 🎄', 'Psst… 🤫', 'Merry Christmas!', 'Oops, spotted!'] }
  };
  function toast(msg) {
    var t = document.getElementById('wfToast');
    if (!t) { t = document.createElement('div'); t.id = 'wfToast'; t.className = 'wf-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }
  function sparks(host, x, y) {
    var cols = ['#ffd54a', '#ff5a6a', '#7ec8ff', '#a855f7', '#ffffff'];
    for (var i = 0; i < 14; i++) {
      var sp = document.createElement('span'); sp.className = 'wf-spark';
      var a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 40;
      sp.style.cssText = 'left:' + x + 'px;top:' + y + 'px;background:' + cols[i % cols.length] + ';--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d).toFixed(0) + 'px';
      host.appendChild(sp); setTimeout(function (e) { return function () { e.remove(); }; }(sp), 950);
    }
  }

  /* ── Versteckte Geschenke: in Ecken der Abschnitte, zum Anklicken ── */
  function hideGifts() {
    var hosts = Array.prototype.slice.call(document.querySelectorAll('section, main, footer')).filter(function (el) {
      return el.offsetHeight > 160 && !el.closest('.wf-xmas-ov');
    }).slice(0, 8);
    var spots = [['left', 'bottom'], ['right', 'top'], ['right', 'bottom'], ['left', 'top']];
    var total = hosts.length, found = 0;
    hosts.forEach(function (h, i) {
      if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
      var g = document.createElement('img');
      g.src = 'xmas-gift-' + (i % 4 + 1) + '.webp'; g.alt = ''; g.className = 'wf-gift'; g.decoding = 'async'; g.loading = 'lazy';
      var sp = spots[i % spots.length], off1 = 10 + (i * 37) % 60, off2 = 8 + (i * 13) % 18;
      g.style[sp[0]] = (sp[0] === 'left' ? 2 + (i * 7) % 6 : 2 + (i * 5) % 6) + '%';
      g.style[sp[1]] = off2 + 'px';
      g.style.transform = 'rotate(' + (((i * 29) % 25) - 12) + 'deg)';
      g.title = '🎁';
      g.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var r = h.getBoundingClientRect(), gr = g.getBoundingClientRect();
        sparks(h, gr.left - r.left + gr.width / 2, gr.top - r.top + gr.height / 2);
        g.classList.add('open'); setTimeout(function () { g.remove(); }, 650);
        found++;
        var l = curLang();
        toast(found >= total ? TX.all[l] : TX.found[l].replace('{n}', found).replace('{t}', total));
      });
      h.appendChild(g);
    });
  }

  /* ── Wichtel: guckt ab und zu vom Bildschirmrand herein und verschwindet wieder ── */
  function startElves() {
    var el = document.createElement('div'); el.className = 'wf-elf'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="wf-bub"></span><img src="xmas-elf.webp" alt="" decoding="async">';
    el.style.visibility = 'hidden';
    document.body.appendChild(el);
    var hideT = null, side = 'b';
    function place(show) {
      var w = el.offsetWidth, h = el.offsetHeight, peek = show ? h * 0.8 : 0;
      if (side === 'b') el.style.transform = 'translateY(' + (h - peek + 4) + 'px)';
      else if (side === 'l') el.style.transform = 'translate(' + (peek - 4) + 'px,0) rotate(90deg)';
      else el.style.transform = 'translate(' + (-peek + 4) + 'px,' + w + 'px) rotate(-90deg)';
    }
    function appear() {
      if (document.hidden || document.querySelector('.wf-xmas-ov') || (document.getElementById('offerPopup') || {}).classList && document.getElementById('offerPopup').classList.contains('open')) return schedule();
      var r = Math.random();
      side = r < 0.5 ? 'b' : (r < 0.75 ? 'l' : 'r');
      el.style.transition = 'none'; el.classList.remove('talk');
      el.style.left = el.style.top = el.style.bottom = '';
      if (side === 'b') { el.style.left = (8 + Math.random() * 70) + 'vw'; el.style.bottom = '0'; el.style.top = 'auto'; }
      else if (side === 'l') { el.style.left = '0'; el.style.top = (25 + Math.random() * 45) + 'vh'; }
      else { el.style.left = '100vw'; el.style.top = (25 + Math.random() * 45) + 'vh'; }
      place(false); el.style.visibility = 'visible';
      void el.offsetWidth; el.style.transition = '';
      place(true);
      hideT = setTimeout(vanish, 4200);
    }
    function vanish() { clearTimeout(hideT); place(false); setTimeout(function () { el.style.visibility = 'hidden'; el.classList.remove('talk'); }, 750); schedule(); }
    function schedule() { setTimeout(appear, 30000 + Math.random() * 45000); }
    el.addEventListener('click', function () {
      var l = curLang(), say = TX.elf[l];
      el.querySelector('.wf-bub').textContent = say[Math.floor(Math.random() * say.length)];
      el.classList.add('talk'); clearTimeout(hideT); hideT = setTimeout(vanish, 1300);
    });
    setTimeout(appear, 9000 + Math.random() * 8000);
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
    if (p.snow || p.trees || p.popup || p.gifts || p.elves) addCSS();
    if (p.trees) addTrees();
    if (p.gifts) hideGifts();
    if (p.elves) startElves();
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
