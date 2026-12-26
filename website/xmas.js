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
    '.wf-hero-logo{position:relative;display:inline-block;line-height:0;--wfg:-2}' +
    '.wf-fount{position:absolute;left:-30%;width:160%;top:-95%;height:195%;pointer-events:none;z-index:8;will-change:transform;contain:strict}' +
    '.wf-tree-hero{position:absolute;right:-34px;bottom:calc(var(--wfg) * 1px);z-index:3;pointer-events:none;animation:fadeUp .9s ease .4s both}' +
    '.wf-tree-hero .wf-tree{height:270px;width:auto;filter:drop-shadow(0 10px 18px rgba(0,0,0,.6))}' +
    '.wf-hero-gift{position:absolute;z-index:3;height:auto;pointer-events:none;filter:drop-shadow(0 5px 8px rgba(0,0,0,.55));animation:fadeUp .9s ease both}' +
    '@media (max-width:600px){.wf-hero-logo{--wfg:12}.wf-tree-hero{right:14px}.wf-tree-hero .wf-tree{height:165px}}' +
    '.wf-lights{position:absolute;left:0;right:0;pointer-events:none;z-index:4;line-height:0}' +
    '.wf-lights svg{display:block;width:100%;overflow:visible}' +
    '.wf-l-a{animation:wfBlink 2.2s ease-in-out infinite}.wf-l-b{animation:wfBlink 2.2s ease-in-out -.75s infinite}.wf-l-c{animation:wfBlink 2.2s ease-in-out -1.5s infinite}' +
    '@keyframes wfBlink{0%,100%{opacity:1}50%{opacity:.2}}' +
    '@media (prefers-reduced-motion:reduce){.wf-l-a,.wf-l-b,.wf-l-c{animation:none}}' +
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
    '.wf-elf{position:fixed;z-index:9997;width:96px;height:122px;transition:transform .7s cubic-bezier(.3,1.4,.5,1);cursor:pointer;transform-origin:50% 50%}' +
    '.wf-elf img{width:100%;height:100%;display:block;filter:drop-shadow(0 4px 10px rgba(0,0,0,.4))}' +
    '.wf-elf .wf-bub{position:absolute;left:50%;top:-38px;transform:translateX(-50%);background:#fff;color:#b3262e;font-weight:700;font-size:.85rem;border-radius:12px;padding:.3rem .6rem;white-space:nowrap;opacity:0;transition:opacity .2s}' +
    '.wf-elf.talk .wf-bub{opacity:1}.wf-elf.flip .wf-bub{transform:translateX(-50%) rotate(180deg)}' +
    '@media (max-width:600px){.wf-elf{width:74px;height:94px}.wf-gift{width:32px}}' +
    '.wf-reward{margin:.2rem 0 1rem;padding:.7rem 1rem;border:1px dashed rgba(242,193,78,.7);border-radius:12px;background:rgba(242,193,78,.1);color:#ffe7a3;font-weight:700;white-space:pre-line}' +
    '.wf-vf input:not([type=checkbox]){display:block;width:100%;box-sizing:border-box;margin:0 0 .5rem;padding:.7rem .9rem;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:#fff;font:inherit}' +
    '.wf-vc{display:flex;gap:.5rem;align-items:flex-start;text-align:left;font-size:.75rem;opacity:.85;margin:.2rem 0 .6rem}.wf-vc input{margin-top:.15rem;accent-color:#c99a1e}' +
    '.wf-vmsg{min-height:1.1em;font-size:.85rem;color:#ffd0d0;margin-bottom:.5rem}' +
    '#wfFw{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998}' +
    '.wf-ny .wf-xmas-box{background:radial-gradient(120% 90% at 50% 0%,#1d2a5a 0%,#10173a 55%,#0a0e24 100%);border-color:rgba(242,193,78,.55)}' +
    '.wf-ny-year{font-family:"Cormorant Garamond",Georgia,serif;font-weight:700;font-size:4.4rem;line-height:1;margin:.2rem 0 .6rem;' +
      'background:linear-gradient(180deg,#fff6c8 0%,#f2c14e 45%,#b9820f 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 18px rgba(242,193,78,.45))}' +
    '.wf-ny .wf-xmas-ok{background:#c99a1e}.wf-ny .wf-xmas-ok:hover{background:#ddb03a}' +
    '.wf-cd{position:relative;z-index:6;margin:0 auto 3.4rem;width:min(560px,calc(100% - 40px));box-sizing:border-box;padding:1rem 1.2rem 1.1rem;border-radius:20px;text-align:center;overflow:visible;' +
    'background:linear-gradient(135deg,rgba(40,14,78,.92),rgba(20,10,44,.92));border:1px solid rgba(255,213,74,.35);box-shadow:0 10px 40px rgba(0,0,0,.5),0 0 30px rgba(168,85,247,.25);animation:fadeUp .8s ease both}' +
    '.wf-cd-conf{position:absolute;inset:0;overflow:hidden;border-radius:20px;pointer-events:none}' +
    '.wf-cd-conf i{position:absolute;width:7px;height:4px;border-radius:1px;opacity:.75}' +
    '.wf-st-w{position:absolute;pointer-events:none;line-height:0;z-index:2}' +
    '.wf-st{display:block}' +
    '.wf-cd-t{position:relative;z-index:3;font:600 clamp(.85rem,2.6vw,1.05rem)/1.3 "Cormorant Garamond",Georgia,serif;letter-spacing:.06em;color:#ffe9a8;margin:0 0 .6rem}' +
    '.wf-cd-n{position:relative;z-index:3;display:flex;justify-content:center;align-items:flex-start;gap:clamp(.15rem,1.2vw,.6rem);max-width:100%}' +
    '@media (max-width:600px){.wf-cd{margin-bottom:1.6rem;padding:.9rem .55rem 1rem;width:calc(100% - 44px)}}' +
    '.wf-cd-b{flex:1 1 0;min-width:0;max-width:92px;padding:.45rem .3rem .35rem;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}' +
    '.wf-cd-b b{display:block;font:700 clamp(1.5rem,7.5vw,2.9rem)/1 system-ui,sans-serif;color:#fff;font-variant-numeric:tabular-nums;text-shadow:0 0 14px rgba(255,213,74,.55)}' +
    '.wf-cd-b small{display:block;margin-top:.25rem;font-size:clamp(.55rem,2.4vw,.75rem);letter-spacing:.06em;text-transform:uppercase;color:#cdb8f5}' +
    '.wf-cd-c{flex:none;font:700 clamp(1.1rem,5vw,2.2rem)/1 system-ui;color:#ffd54a;padding-top:.45rem}' +
    '.wf-cd-ny{font:700 clamp(1.6rem,7vw,2.6rem)/1.1 "Cormorant Garamond",Georgia,serif;color:#ffe9a8;text-shadow:0 0 18px rgba(255,213,74,.6)}' +
    '#wfSnow{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9998;contain:strict}' +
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

  /* ── Geschenkestapel vor dem Logo: untere Reihe steht auf derselben Bodenlinie wie der Baum,
        obere Geschenke liegen genau auf den unteren auf (aus den echten Bildgrößen berechnet) ── */
  var GA = { 1: 100 / 120, 2: 120 / 100, 3: 100 / 120, 4: 120 / 100 };   // Höhe / Breite der Bilder
  function pileGifts(wrap) {
    var row1 = [[1, .105], [4, .075], [3, .12], [2, .085]],  // [Bild, Breite relativ zur Logobreite]
        row2 = [[3, .08, 0], [1, .095, 2]],                   // [Bild, Breite, liegt mittig auf Nr. … der unteren Reihe]
        top  = [4, .055, 1];                                 // liegt mittig auf dem rechten aus Reihe 2
    var els = [];
    function mk(img, z) {
      var im = document.createElement('img'); im.className = 'wf-hero-gift'; im.alt = ''; im.decoding = 'async';
      im.setAttribute('aria-hidden', 'true'); im.src = 'xmas-gift-' + img + '.webp'; im.style.zIndex = z;
      im.style.animationDelay = (0.45 + els.length * 0.08).toFixed(2) + 's'; wrap.appendChild(im); els.push(im); return im;
    }
    var r1 = row1.map(function (g) { return { el: mk(g[0], 4), g: g }; }),
        r2 = row2.map(function (g) { return { el: mk(g[0], 5), g: g }; }),
        r3 = { el: mk(top[0], 6), g: top };
    function layout() {
      var W = wrap.clientWidth; if (!W) return;
      var ground = parseFloat(getComputedStyle(wrap).getPropertyValue('--wfg')) || 0;
      var x = W * 0.40;                                      // Stapel beginnt links vom Baum und reicht bis an den Stamm
      r1.forEach(function (o, i) {
        o.w = W * o.g[1]; o.h = o.w * GA[o.g[0]]; o.x = x - (i ? o.w * 0.12 : 0); o.y = ground;   // leicht ineinander geschoben
        x = o.x + o.w;
      });
      function rest(o, a) {                                  // flach und mittig auf ein größeres Geschenk legen
        o.w = W * o.g[1]; o.h = o.w * GA[o.g[0]];
        o.x = a.x + (a.w - o.w) / 2; o.y = a.y + a.h * 0.97;   // minimal einsinken lassen, damit keine Lücke bleibt
      }
      r2.forEach(function (o) { rest(o, r1[o.g[2]]); });
      rest(r3, r2[r3.g[2]]);
      r1.concat(r2, [r3]).forEach(function (o) {
        o.el.style.cssText += ';left:' + o.x.toFixed(1) + 'px;bottom:' + o.y.toFixed(1) + 'px;width:' + o.w.toFixed(1) + 'px;max-width:none';
      });
    }
    layout(); addEventListener('resize', layout);
  }

  function addTrees() {
    // Großer Baum rechts vor dem großen Logo im Startbereich (statt des kleinen Baums in der Leiste)
    var pic = document.querySelector('.hero > picture');
    if (pic && !document.querySelector('.wf-tree-hero')) {
      var wrap = document.createElement('div'); wrap.className = 'wf-hero-logo';
      pic.parentNode.insertBefore(wrap, pic); wrap.appendChild(pic);
      var ht = document.createElement('span'); ht.className = 'wf-tree-hero'; ht.setAttribute('aria-hidden', 'true');
      ht.innerHTML = treeSVG(); wrap.appendChild(ht);
      // ein paar Geschenke unten vor dem Logo verteilt (nur Deko, nicht Teil der Geschenke-Suche)
      pileGifts(wrap);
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
    var x = c.getContext('2d'), W = 0, H = 0, dpr = 1, flakes = [], wind = 0, windT = 0;

    /* Kristalle einmal fein vorzeichnen (Sprites) – jedes Muster anders verzweigt */
    function crystalSprite(seed) {
      var S = 96, k = document.createElement('canvas'); k.width = k.height = S;
      var g = k.getContext('2d'), R = S * 0.42, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      var br = [0.3 + rnd() * 0.1, 0.52 + rnd() * 0.1, 0.72 + rnd() * 0.08], bl = [0.26 + rnd() * 0.12, 0.2 + rnd() * 0.1, 0.12 + rnd() * 0.08];
      var plate = rnd() < 0.5, fern = rnd() < 0.5;
      g.translate(S / 2, S / 2);
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.shadowColor = 'rgba(190,225,255,.9)'; g.shadowBlur = 4;
      for (var arm = 0; arm < 6; arm++) {
        g.strokeStyle = 'rgba(255,255,255,.95)';
        g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R); g.stroke();
        for (var j = 0; j < 3; j++) {
          var y = -R * br[j], l = R * bl[j];
          g.lineWidth = 1.6 - j * 0.3;
          g.beginPath(); g.moveTo(0, y); g.lineTo(-l * 0.8, y - l); g.moveTo(0, y); g.lineTo(l * 0.8, y - l); g.stroke();
          if (fern && j < 2) {   // feine Nebenäste
            g.lineWidth = 0.8;
            for (var q = 1; q <= 2; q++) { var t = q / 3, px = l * 0.8 * t, py = y - l * t;
              g.beginPath(); g.moveTo(-px, py); g.lineTo(-px, py - l * 0.3); g.moveTo(px, py); g.lineTo(px, py - l * 0.3); g.stroke(); }
          }
        }
        if (plate) { g.lineWidth = 1; g.beginPath(); for (var h = 0; h < 6; h++) { var an = h * Math.PI / 3; g.lineTo(Math.sin(an) * 4, -R + Math.cos(an) * 4); } g.closePath(); g.stroke(); }
        else { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -R, 1.6, 0, 6.3); g.fill(); }
        g.rotate(Math.PI / 3);
      }
      // Sechseck in der Mitte mit leichtem Eis-Schimmer
      g.shadowBlur = 0; g.fillStyle = 'rgba(225,240,255,.55)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.2;
      g.beginPath(); for (var m = 0; m < 6; m++) { var a2 = m * Math.PI / 3 + Math.PI / 6; g.lineTo(Math.cos(a2) * R * 0.16, Math.sin(a2) * R * 0.16); } g.closePath(); g.fill(); g.stroke();
      return k;
    }
    function softSprite(blur) {
      var S = 64, k = document.createElement('canvas'); k.width = k.height = S;
      var g = k.getContext('2d'), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(blur ? 0.15 : 0.35, 'rgba(255,255,255,.9)');
      gr.addColorStop(blur ? 0.6 : 0.6, 'rgba(235,245,255,' + (blur ? .25 : .35) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S); return k;
    }
    var CRY = [1, 7, 13, 29, 41, 57].map(crystalSprite), SOFT = softSprite(false), BOKEH = softSprite(true);

    var mobile = window.innerWidth < 820 || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
    var lastW = -1;
    function resize() {
      // Handy: Adressleiste fährt beim Scrollen rein/raus → nur bei echter Breitenänderung neu anlegen,
      // sonst nur wachsen lassen (kein Neuanlegen der Zeichenfläche bei jedem Scrollen)
      var nw = window.innerWidth, nh = Math.max(window.innerHeight, H);
      if (nw === lastW && nh <= H) return;
      if (nw !== lastW) nh = window.innerHeight + (mobile ? 120 : 0);
      lastW = nw;
      dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);   // Schnee braucht keine Retina-Auflösung
      W = nw; H = nh;
      c.style.height = H + 'px'; c.style.bottom = 'auto';
      c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      var want = Math.round(Math.min(mobile ? 55 : 130, Math.max(30, W * H / (mobile ? 11000 : 9500))) * (reduce ? 0.3 : 1));
      while (flakes.length < want) flakes.push(mk(true));
      flakes.length = want;
    }
    function mk(any) {
      var z = Math.random(), layer = z < 0.5 ? 0 : (z < 0.88 ? 1 : 2);        // 0 hinten, 1 Mitte, 2 vorne
      var crystal = layer > 0 && Math.random() < (layer === 2 ? 0.45 : 0.3);
      var size = crystal ? (layer === 2 ? 16 + Math.random() * 12 : 9 + Math.random() * 7) : [4 + Math.random() * 3, 7 + Math.random() * 4, 16 + Math.random() * 12][layer];
      return { x: Math.random() * W, y: any ? Math.random() * H : -30, s: size, layer: layer, crystal: crystal, img: crystal ? CRY[Math.floor(Math.random() * CRY.length)] : (layer === 2 ? BOKEH : SOFT),
        vy: [0.35, 0.7, 1.25][layer] + Math.random() * 0.35, sw: Math.random() * 6.28, sws: 0.006 + Math.random() * 0.012, amp: [0.25, 0.5, 0.8][layer],
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.012, tilt: Math.random() * 6.28, vt: 0.008 + Math.random() * 0.018,
        o: (crystal ? [0.6, 0.85, 0.8] : [0.7, 0.95, 0.45])[layer] * (0.8 + Math.random() * 0.2) };
    }
    var lastT = 0, step = mobile ? 1000 / 30 : 0;   // Handy: 30 Bilder/s reichen für Schnee
    function frame(now) {
      requestAnimationFrame(frame);
      if (step && now - lastT < step - 2) return;
      var k = step ? Math.min(3, (now - lastT) / 16.7) : 1;   // gleiche Fallgeschwindigkeit bei weniger Bildern
      lastT = now;
      x.clearRect(0, 0, W, H);
      windT += 0.003 * k; wind = Math.sin(windT) * 0.35 + Math.sin(windT * 2.7) * 0.15;   // sanfte Windböen
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i], sp = (reduce ? 0.4 : 1) * k;
        f.sw += f.sws; f.y += f.vy * sp; f.x += (Math.sin(f.sw) * f.amp + wind * (f.layer + 1) * 0.5) * sp; f.rot += f.vr * sp; f.tilt += f.vt * sp;
        if (f.y > H + 30 || f.x < -40 || f.x > W + 40) { flakes[i] = mk(false); if (f.x > W + 40) flakes[i].x = -20; else if (f.x < -40) flakes[i].x = W + 20; continue; }
        x.globalAlpha = f.o;
        if (f.crystal) {
          x.save(); x.translate(f.x, f.y); x.rotate(f.rot); x.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(f.tilt)));   // dreht und kippt beim Fallen
          x.drawImage(f.img, -f.s / 2, -f.s / 2, f.s, f.s); x.restore();
        } else x.drawImage(f.img, f.x - f.s / 2, f.y - f.s / 2, f.s, f.s);
      }
      x.globalAlpha = 1;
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

  /* ── Versteckte Geschenke: jedes Mal zufällig über die ganze Seite verteilt ── */
  var GIFTS = 8;
  function giftHosts() {
    return Array.prototype.slice.call(document.querySelectorAll('section, footer, .usp-card')).filter(function (el) {
      if (el.closest('.wf-xmas-ov') || el.offsetParent === null || el.offsetHeight < 90 || el.offsetWidth < 200) return false;
      var cs = getComputedStyle(el); if (cs.visibility === 'hidden') return false;
      for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {   // nicht in Fenstern/Overlays
        var ps = getComputedStyle(p); if (ps.position === 'fixed' || ps.display === 'none') return false;
      }
      return true;
    });
  }
  function hideGifts() {
    var all = giftHosts();
    if (!all.length) return;
    startPlay();
    // Seite in 8 Höhen-Streifen teilen und pro Streifen eine zufällige Stelle wählen → gut verteilt, trotzdem zufällig
    var top = all.reduce(function (m, e) { return Math.min(m, e.getBoundingClientRect().top + scrollY); }, 1e9);
    var bot = all.reduce(function (m, e) { return Math.max(m, e.getBoundingClientRect().bottom + scrollY); }, 0);
    var band = (bot - top) / GIFTS, placed = [], found = 0;
    for (var i = 0; i < GIFTS; i++) {
      var y = top + band * (i + 0.15 + Math.random() * 0.7);
      var cand = all.filter(function (e) { var r = e.getBoundingClientRect(), t = r.top + scrollY; return y >= t + 20 && y <= t + r.height - 20; });
      if (!cand.length) continue;
      var h = cand[cand.length - 1];             // innerstes Element an dieser Stelle (z. B. eine Karte statt der ganzen Section)
      placed.push({ h: h, y: y - (h.getBoundingClientRect().top + scrollY) });
    }
    var total = placed.length;
    placed.forEach(function (pl, i) {
      var h = pl.h;
      if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
      var g = document.createElement('img');
      g.src = 'xmas-gift-' + (Math.floor(Math.random() * 4) + 1) + '.webp'; g.alt = ''; g.className = 'wf-gift'; g.decoding = 'async';
      var gw = innerWidth <= 600 ? 32 : 40, maxX = Math.max(0, h.clientWidth - gw - 8);
      g.style.left = Math.round(4 + Math.random() * maxX) + 'px';
      g.style.top = Math.round(Math.min(Math.max(pl.y - gw / 2, 4), h.clientHeight - gw - 4)) + 'px';
      g.style.transform = 'rotate(' + Math.round(Math.random() * 36 - 18) + 'deg)';
      g.style.opacity = (0.82 + Math.random() * 0.18).toFixed(2);
      g.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var r = h.getBoundingClientRect(), gr = g.getBoundingClientRect();
        sparks(h, gr.left - r.left + gr.width / 2, gr.top - r.top + gr.height / 2);
        g.classList.add('open'); setTimeout(function () { g.remove(); }, 650);
        found++;
        var l = curLang();
        if (found >= total) setTimeout(allFound, 500);
        else toast(TX.found[l].replace('{n}', found).replace('{t}', total));
      });
      h.appendChild(g);
    });
  }

  /* ── Alle gefunden: Glückwunsch mit Konfetti + 5-%-Gutschein über das Gutschein-System der Spiele ── */
  var VAPI = 'spiele/gutschein_api.php', playTicket = '';
  function startPlay() {
    var b = new URLSearchParams(); b.set('action', 'play_start'); b.set('game', 'xmas');
    fetch(VAPI, { method: 'POST', body: b }).then(function (r) { return r.json(); }).then(function (d) { if (d.ok) playTicket = d.play; }).catch(function () {});
  }
  var VT = {
    de: { t: 'Geschafft! 🎉', s: 'Du hast alle Geschenke gefunden – Du bist ein echter Weihnachts-Detektiv!',
          g: 'Als Dankeschön bekommst Du einen 5-%-Gutschein (ab 300 kr Bestellwert, 30 Tage gültig).',
          n: 'Dein Name', m: 'Deine E-Mail', c: 'Ich möchte den Gutschein per E-Mail erhalten. Name und Adresse werden nur dafür gespeichert – nicht für Werbung.',
          b: 'Gutschein schicken 🎁', ok: 'Der Gutschein ist unterwegs zu {m} – schau auch im Spam-Ordner nach.', x: 'Schließen',
          e: { name_missing: 'Bitte gib Deinen Namen ein.', bad_email: 'Bitte prüfe Deine E-Mail-Adresse.', no_consent: 'Bitte setze das Häkchen.', play_time: 'Du warst ein bisschen zu schnell – lade die Seite neu und such noch einmal.', no_play: 'Bitte lade die Seite neu und such noch einmal.', play_used: 'Für diese Suche wurde schon ein Gutschein angefordert.' }, err: 'Das hat leider nicht geklappt. Schreib uns gern an hej@wunsch-fabrik.dk.' },
    da: { t: 'Du klarede det! 🎉', s: 'Du har fundet alle gaverne – du er en ægte juledetektiv!',
          g: 'Som tak får du et gavekort på 5 % (ved køb over 300 kr, gyldigt i 30 dage).',
          n: 'Dit navn', m: 'Din e-mail', c: 'Jeg vil gerne modtage gavekortet pr. e-mail. Navn og adresse gemmes kun til det – ikke til reklame.',
          b: 'Send gavekort 🎁', ok: 'Gavekortet er på vej til {m} – kig også i spam-mappen.', x: 'Luk',
          e: { name_missing: 'Skriv venligst dit navn.', bad_email: 'Tjek venligst din e-mailadresse.', no_consent: 'Sæt venligst flueben.', play_time: 'Du var lidt for hurtig – genindlæs siden og søg igen.', no_play: 'Genindlæs siden og søg igen.', play_used: 'Der er allerede bestilt et gavekort for denne søgning.' }, err: 'Det lykkedes desværre ikke. Skriv til hej@wunsch-fabrik.dk.' },
    en: { t: 'You did it! 🎉', s: 'You found all the presents – you are a true Christmas detective!',
          g: 'As a thank-you you get a 5 % voucher (orders from 300 kr, valid for 30 days).',
          n: 'Your name', m: 'Your email', c: 'I want to receive the voucher by email. Name and address are only stored for this – not for advertising.',
          b: 'Send voucher 🎁', ok: 'The voucher is on its way to {m} – also check your spam folder.', x: 'Close',
          e: { name_missing: 'Please enter your name.', bad_email: 'Please check your email address.', no_consent: 'Please tick the box.', play_time: 'You were a bit too fast – reload the page and search again.', no_play: 'Please reload the page and search again.', play_used: 'A voucher was already requested for this search.' }, err: 'Sorry, that did not work. Write to us at hej@wunsch-fabrik.dk.' }
  };
  function allFound() {
    var tt = document.getElementById('wfToast'); if (tt) tt.classList.remove('show');
    var l = curLang(), T = VT[l];
    var ov = document.createElement('div'); ov.className = 'wf-xmas-ov'; ov.setAttribute('role', 'dialog');
    ov.innerHTML = '<div class="wf-xmas-box"><button class="wf-xmas-x" aria-label="' + T.x + '">✕</button>' +
      '<img src="xmas-elf.webp" alt="" style="width:96px;height:auto;display:block;margin:0 auto .3rem">' +
      '<div class="wf-xmas-title"></div><div class="wf-xmas-text"></div>' +
      '<form class="wf-vf"><div class="wf-reward"></div><input name="n" autocomplete="name"><input name="m" type="email" autocomplete="email">' +
      '<label class="wf-vc"><input type="checkbox" name="c"><span></span></label><div class="wf-vmsg"></div><button class="wf-xmas-ok" type="submit"></button></form></div>';
    var q = function (s) { return ov.querySelector(s); };
    q('.wf-xmas-title').textContent = T.t; q('.wf-xmas-text').textContent = T.s; q('.wf-reward').textContent = T.g;
    q('[name=n]').placeholder = T.n; q('[name=m]').placeholder = T.m; q('.wf-vc span').textContent = T.c; q('.wf-xmas-ok').textContent = T.b;
    function close() { ov.classList.remove('open'); setTimeout(function () { ov.remove(); }, 350); }
    q('.wf-xmas-x').onclick = close;
    q('.wf-vf').onsubmit = function (e) {
      e.preventDefault();
      var msg = q('.wf-vmsg'), btn = q('.wf-xmas-ok'), b = new URLSearchParams();
      b.set('action', 'claim'); b.set('reward', 'xmas_geschenke'); b.set('play', playTicket); b.set('lang', l);
      b.set('name', q('[name=n]').value.trim()); b.set('email', q('[name=m]').value.trim()); if (q('[name=c]').checked) b.set('consent', '1');
      btn.disabled = true; msg.textContent = '…';
      fetch(VAPI, { method: 'POST', body: b }).then(function (r) { return r.json(); }).then(function (d) {
        btn.disabled = false;
        if (d.ok) { q('.wf-vf').innerHTML = '<div class="wf-reward"></div><button type="button" class="wf-xmas-ok"></button>';
          q('.wf-reward').textContent = T.ok.replace('{m}', b.get('email')); q('.wf-xmas-ok').textContent = T.x; q('.wf-xmas-ok').onclick = close; return; }
        msg.textContent = T.e[d.error] || d.message || T.err;
      }).catch(function () { btn.disabled = false; msg.textContent = T.err; });
    };
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('open'); });
    confetti();
  }
  function confetti() {
    var c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:10001';
    document.body.appendChild(c);
    var x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, P = [], cols = ['#ffd54a', '#ff5a6a', '#7ec8ff', '#a855f7', '#4ade80', '#ffffff'];
    for (var i = 0; i < 160; i++) P.push({ x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.45, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function f(t) {
      x.clearRect(0, 0, W, H);
      P.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.vy += 0.32; p.r += p.vr;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); x.restore(); });
      if (t - t0 < 4200) requestAnimationFrame(f); else c.remove();
    })(t0);
  }

  /* ── Wichtel: guckt ab und zu vom Bildschirmrand herein und verschwindet wieder ── */
  function startElves() {
    var el = document.createElement('div'); el.className = 'wf-elf'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="wf-bub"></span><img src="xmas-elf.webp" alt="" decoding="async">';
    el.style.visibility = 'hidden';
    document.body.appendChild(el);
    var hideT = null, side = 'b', lastSide = '';
    // Wichtel guckt rein: von unten, oben, links oder rechts – Seite, Stelle und Zeitpunkt immer zufällig
    var ROT = { b: 0, l: 90, t: 180, r: -90 }, SHIFT = { b: [0, -1], l: [1, 0], t: [0, 1], r: [-1, 0] };
    function place(show) {
      var h = el.offsetHeight, d = show ? h * 0.8 + 10 : 0, v = SHIFT[side];
      el.style.transform = 'translate(' + (v[0] * d) + 'px,' + (v[1] * d) + 'px) rotate(' + ROT[side] + 'deg)';
    }
    function appear() {
      if (document.hidden || document.querySelector('.wf-xmas-ov') || (document.getElementById('offerPopup') || {}).classList && document.getElementById('offerPopup').classList.contains('open')) return schedule();
      var sides = ['b', 't', 'l', 'r'].filter(function (x) { return x !== lastSide; });
      side = lastSide = sides[Math.floor(Math.random() * sides.length)];
      var w = el.offsetWidth, h = el.offsetHeight, W = innerWidth, H = innerHeight, cx, cy;
      if (side === 'b' || side === 't') { cx = W * (0.1 + Math.random() * 0.8); cy = side === 'b' ? H + h / 2 + 10 : -h / 2 - 10; }
      else { cy = H * (0.2 + Math.random() * 0.6); cx = side === 'r' ? W + h / 2 + 10 : -h / 2 - 10; }
      el.style.transition = 'none'; el.classList.remove('talk');
      el.style.left = (cx - w / 2) + 'px'; el.style.top = (cy - h / 2) + 'px';
      el.classList.toggle('flip', side === 't');
      place(false); el.style.visibility = 'visible';
      void el.offsetWidth; el.style.transition = '';
      place(true);
      hideT = setTimeout(vanish, 3500 + Math.random() * 2500);
    }
    function vanish() { clearTimeout(hideT); place(false); setTimeout(function () { el.style.visibility = 'hidden'; el.classList.remove('talk'); }, 750); schedule(); }
    function schedule() { setTimeout(appear, 15000 + Math.random() * 35000); }
    el.addEventListener('click', function () {
      var l = curLang(), say = TX.elf[l];
      el.querySelector('.wf-bub').textContent = say[Math.floor(Math.random() * say.length)];
      el.classList.add('talk'); clearTimeout(hideT); hideT = setTimeout(vanish, 1300);
    });
    setTimeout(appear, 5000 + Math.random() * 8000);
  }

  /* ── Weihnachtsgrüße-Popup ── */
  function curLang() {
    var cur = ''; try { cur = currentLang; } catch (e) { /* Seite ohne Sprachumschalter */ }
    var l = (typeof cur === 'string' && cur) || localStorage.getItem('wf_lang') || document.documentElement.lang || 'de';
    l = String(l).replace(/[^a-z]/gi, '').slice(0, 2).toLowerCase();
    return ['de', 'da', 'en'].indexOf(l) >= 0 ? l : 'de';
  }
  function nyYear() { var d = new Date(); return d.getMonth() === 0 ? d.getFullYear() : d.getFullYear() + 1; }
  function showGreeting(p, mode) {
    var ny = mode === 'ny', key = ny ? 'wf_ny_seen' : 'wf_xmas_seen', today = new Date().toISOString().slice(0, 10);
    try { var seen = JSON.parse(localStorage.getItem(key) || 'null'); if (seen && seen.date === today && seen.v === p.version) return; } catch (e) { /* zeigen */ }
    var T = ny ? p.ny_texte : p.texte;
    var l = curLang(), g = T[l] || T.de;
    if (!g || (!g.titel && !g.text)) g = T.de;
    var ok = ny ? { de: 'Danke, Dir auch! 🥂', da: 'Tak, i lige måde! 🥂', en: 'Thanks, you too! 🥂' }[l]
                : { de: 'Danke, Dir auch! 🎄', da: 'Tak, i lige måde! 🎄', en: 'Thanks, you too! 🎄' }[l];
    var ov = document.createElement('div'); ov.className = 'wf-xmas-ov' + (ny ? ' wf-ny' : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="wf-xmas-box"><button class="wf-xmas-x" aria-label="Schließen">✕</button>' +
      (ny ? '<div class="wf-ny-year">' + nyYear() + '</div>' : treeSVG()) +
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
    if (ny) startFireworks(true);
    localStorage.setItem(key, JSON.stringify({ date: today, v: p.version }));
  }

  /* ── Feuerwerk: Raketen steigen auf und zerplatzen in Funken (mit Schweif) ── */
  var fwBoost = null;
  function startFireworks(burst) {
    var c = document.getElementById('wfFw');
    if (c) { if (burst && fwBoost) fwBoost(); return; }
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    c = document.createElement('canvas'); c.id = 'wfFw'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
    var x = c.getContext('2d'), W, H, dpr, rockets = [], parts = [], next = 0, extra = burst ? 6 : 0;
    var COLS = [[255, 213, 74], [255, 90, 106], [126, 200, 255], [168, 85, 247], [120, 255, 170], [255, 255, 255], [255, 150, 60]];
    function resize() { dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function midnightRush() { var d = new Date(); return (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() >= 50) || (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 1); }
    function launch() {
      var col = COLS[Math.floor(Math.random() * COLS.length)];
      rockets.push({ x: W * (0.12 + Math.random() * 0.76), y: H + 10, vx: (Math.random() - 0.5) * 1.2, vy: -(H * 0.011 + Math.random() * H * 0.004), col: col,
        top: H * (0.12 + Math.random() * 0.33) });
    }
    function explode(r) {
      var n = 70 + Math.floor(Math.random() * 50), sp = 2.2 + Math.random() * 2.2, two = Math.random() < 0.35 ? COLS[Math.floor(Math.random() * COLS.length)] : null;
      for (var i = 0; i < n; i++) {
        var a = Math.PI * 2 * i / n + Math.random() * 0.1, v = sp * (0.55 + Math.random() * 0.5);
        parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, dec: 0.009 + Math.random() * 0.008, col: two && i % 2 ? two : r.col, tw: Math.random() < 0.3 });
      }
    }
    fwBoost = function () { extra += 6; };
    function frame(t) {
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter';
      if (t > next) {
        var rush = midnightRush();
        launch(); if (extra > 0) { extra--; next = t + 250 + Math.random() * 350; }
        else next = t + (rush ? 300 + Math.random() * 500 : (reduce ? 6000 : 2200 + Math.random() * 2600));
      }
      for (var i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i]; r.x += r.vx; r.y += r.vy; r.vy *= 0.985;
        x.fillStyle = 'rgba(255,220,160,.9)'; x.beginPath(); x.arc(r.x, r.y, 1.8, 0, Math.PI * 2); x.fill();
        if (r.y <= r.top || r.vy > -1.2) { explode(r); rockets.splice(i, 1); }
      }
      for (var j = parts.length - 1; j >= 0; j--) {
        var p = parts[j]; p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.045; p.life -= p.dec;
        if (p.life <= 0) { parts.splice(j, 1); continue; }
        var al = p.life * (p.tw && Math.random() < 0.4 ? 0.2 : 1);
        x.fillStyle = 'rgba(' + p.col[0] + ',' + p.col[1] + ',' + p.col[2] + ',' + al.toFixed(2) + ')';
        x.beginPath(); x.arc(p.x, p.y, 1.6 + p.life * 0.9, 0, Math.PI * 2); x.fill();
      }
      requestAnimationFrame(frame);
    }
    addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
  }

  /* ── Countdown bis Mitternacht / „Frohes neues Jahr“ ── */
  /* ── Silvester-Countdown: fest oben im Startbereich (Shop: unter der Leiste), große Ziffern, Luftschlangen ── */
  var STREAM = ['#ffd54a', '#ff5fa2', '#38e1d0', '#a855f7', '#ff8a3d', '#60a5fa'];
  function streamer(c, w, h, turns, flip) {          // geringelte Luftschlange als SVG
    var d = 'M0,0', n = turns * 14;
    for (var i = 1; i <= n; i++) { var t = i / n; d += ' L' + (Math.sin(t * turns * 2 * Math.PI) * w * (0.45 + 0.25 * t)).toFixed(1) + ',' + (t * h).toFixed(1); }
    return '<svg class="wf-st" width="' + (w * 2) + '" height="' + (h + 6) + '" viewBox="' + (-w) + ' -3 ' + (w * 2) + ' ' + (h + 6) + '"' + (flip ? ' style="transform:scaleX(-1)"' : '') + '>' +
      '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round" transform="translate(-1,-1)"/></svg>';
  }
  function startCountdown() {
    if (document.querySelector('.wf-cd')) return;
    var el = document.createElement('div'); el.className = 'wf-cd'; el.setAttribute('aria-live', 'off');
    var deco = '';
    // [Seite, Abstand vom Rand px, Farbe, Breite, Länge, Ringel, oben px] – hängen außen an den Ecken bzw. liegen kurz auf der Oberkante
    [['left', -22, 0, 10, 86, 4, 6], ['left', -6, 1, 8, 46, 2, -20], ['left', 26, 2, 7, 30, 2, -26],
     ['right', -22, 3, 10, 92, 4, 4], ['right', -4, 4, 8, 50, 2, -20], ['right', 28, 5, 7, 28, 2, -26]].forEach(function (q) {
      deco += '<span class="wf-st-w" style="' + q[0] + ':' + q[1] + 'px;top:' + q[6] + 'px">' + streamer(STREAM[q[2]], q[3], q[4], q[5], q[0] === 'right') + '</span>';
    });
    var conf = ''; for (var i = 0; i < 26; i++) conf += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;background:' + STREAM[i % 6] + ';rotate:' + Math.round(Math.random() * 180) + 'deg"></i>';
    el.innerHTML = '<div class="wf-cd-conf">' + conf + '</div>' + deco +
      '<div class="wf-cd-t"></div><div class="wf-cd-n"></div>';
    var hero = document.querySelector('.hero'), anchor = hero && (hero.querySelector('.wf-hero-logo') || hero.querySelector(':scope > picture'));
    if (anchor) anchor.parentNode.insertBefore(el, anchor);
    else { var nv = document.querySelector('body > nav'); if (nv) { el.style.marginTop = '2.4rem'; nv.after(el); } else document.body.insertBefore(el, document.body.firstChild); }   // Shop: direkt unter der Leiste
    var tt = el.querySelector('.wf-cd-t'), nn = el.querySelector('.wf-cd-n'), iv;
    var W = { de: ['Countdown bis Silvester', 'Tage', 'Std', 'Min', 'Sek', 'Frohes neues Jahr', 'Tag'],
              da: ['Nedtælling til nytår', 'dage', 'timer', 'min', 'sek', 'Godt nytår', 'dag'],
              en: ['Countdown to New Year', 'days', 'hrs', 'min', 'sec', 'Happy New Year', 'day'] };
    function box(v, l) { return '<div class="wf-cd-b"><b>' + v + '</b><small>' + l + '</small></div>'; }
    function tick() {
      var w = W[curLang()] || W.de, now = new Date(), y = nyYear(), ms = new Date(y, 0, 1) - now;
      if (now.getMonth() === 0) {                       // im Januar: Neujahrsgruß bis zum 6.
        if (now.getDate() > 6) { el.remove(); clearInterval(iv); return; }
        tt.textContent = '🥂'; nn.innerHTML = '<div class="wf-cd-ny">' + w[5] + ' ' + now.getFullYear() + '!</div>'; return;
      }
      var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
      var pad = function (x) { return (x < 10 ? '0' : '') + x; };
      var tl = '🎆 ' + w[0] + ' ' + y + ' 🎆'; if (tt.textContent !== tl) tt.textContent = tl;
      var lab = [d === 1 ? w[6] : w[1], w[2], w[3], w[4]], val = [d, pad(h), pad(m), pad(s)], bs = nn.querySelectorAll('.wf-cd-b');
      if (bs.length !== 4) { nn.innerHTML = box(val[0], lab[0]) + '<span class="wf-cd-c">:</span>' + box(val[1], lab[1]) + '<span class="wf-cd-c">:</span>' + box(val[2], lab[2]) + '<span class="wf-cd-c">:</span>' + box(val[3], lab[3]); return; }
      for (var i = 0; i < 4; i++) {                    // nur geänderte Ziffern anfassen (kein Neuaufbau jede Sekunde)
        var bb = bs[i].firstChild, sm = bs[i].lastChild;
        if (bb.textContent !== String(val[i])) bb.textContent = val[i];
        if (sm.textContent !== lab[i]) sm.textContent = lab[i];
      }
    }
    tick(); iv = setInterval(tick, 1000);
  }

  /* ── Lichterketten: Kabel hängt in Bögen durch, bunte Birnchen mit Leuchtschein, drei Gruppen funkeln versetzt ── */
  var GARL = false;   // Silvester: Girlanden statt Lichterketten
  var LCOL = ['#ffd54a', '#ff4d5e', '#4ade80', '#60a5fa', '#c084fc', '#fff4d6'];
  function lightSVG(W, seg, sag, per) {
    var n = Math.max(1, Math.round(W / seg)), w = W / n, H = sag + 18, k = 0;
    var defs = '<defs>' + LCOL.map(function (c, i) {
      return '<radialGradient id="wfg' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".75"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>';
    }).join('') + '</defs>';
    var wire = 'M0,2', bulbs = ['', '', ''];
    for (var i = 0; i < n; i++) {
      var x0 = i * w, x1 = x0 + w, cx = x0 + w / 2, cy = 2 + sag * 2;
      wire += ' Q' + cx.toFixed(1) + ',' + cy + ' ' + x1.toFixed(1) + ',2';
      for (var j = 0; j < per; j++) {
        var t = (j + 0.5) / per, u = 1 - t;
        var bx = u * u * x0 + 2 * t * u * cx + t * t * x1, by = u * u * 2 + 2 * t * u * cy + t * t * 2;
        var ci = k % LCOL.length, g = k % 3, rot = ((t - 0.5) * 50).toFixed(0); k++;
        bulbs[g] += '<g transform="translate(' + bx.toFixed(1) + ',' + by.toFixed(1) + ') rotate(' + rot + ')">' +
          '<circle class="wf-l-' + 'abc'[g] + '" cy="7" r="10" fill="url(#wfg' + ci + ')"/>' +
          '<rect x="-1.6" y="0" width="3.2" height="3" rx=".6" fill="#2b2b2b"/>' +
          '<ellipse cy="7" rx="2.6" ry="4" fill="' + LCOL[ci] + '"/>' +
          '<ellipse cx="-.9" cy="5.6" rx=".7" ry="1.3" fill="#fff" opacity=".7"/></g>';
      }
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" preserveAspectRatio="none" aria-hidden="true">' + defs +
      '<path d="' + wire + '" fill="none" stroke="#1d3b1d" stroke-width="1.3"/>' +
      bulbs[0] + bulbs[1] + bulbs[2] + '</svg>';
  }
  /* ── Silvester-Girlanden: Wimpel in Bögen an einer Schnur, Gold-/Silberkanten; ums Logo ein goldenes Glitzerband ── */
  var GCOL = ['#ffd54a', '#a855f7', '#e5e7eb', '#ff5fa2', '#38e1d0', '#1f1147'];
  function garlandSVG(W, seg, sag, per) {
    var n = Math.max(1, Math.round(W / seg)), w = W / n, H = sag + 22, k = 0, rope = 'M0,2', flags = '';
    for (var i = 0; i < n; i++) {
      var x0 = i * w, x1 = x0 + w, cx = x0 + w / 2, cy = 2 + sag * 2;
      rope += ' Q' + cx.toFixed(1) + ',' + cy + ' ' + x1.toFixed(1) + ',2';
      for (var j = 0; j < per; j++) {
        var t = (j + 0.5) / per, u = 1 - t;
        var bx = u * u * x0 + 2 * t * u * cx + t * t * x1, by = u * u * 2 + 2 * t * u * cy + t * t * 2;
        var dy = 2 * u * (cy - 2) * (1 - 2 * t), ang = Math.atan2(2 * (u * (cy - 2) - t * (cy - 2)), w) * 180 / Math.PI;
        var c = GCOL[k % GCOL.length], fw = Math.min(14, w / per * 0.42); k++;
        flags += '<g transform="translate(' + bx.toFixed(1) + ',' + by.toFixed(1) + ') rotate(' + ang.toFixed(0) + ')">' +
          '<path d="M' + (-fw) + ',0 L' + fw + ',0 L0,' + (fw * 1.7).toFixed(1) + 'Z" fill="' + c + '" stroke="#ffd54a" stroke-width=".8"/>' +
          '<path d="M' + (-fw * .55) + ',1.5 L' + (fw * .1) + ',1.5 L' + (-fw * .25) + ',' + (fw * .9).toFixed(1) + 'Z" fill="#fff" opacity=".25"/></g>';
      }
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + rope + '" fill="none" stroke="#e9d9a6" stroke-width="1.2"/>' + flags + '</svg>';
  }

  function hangLights(host, css, seg, sag, per) {
    if (!host || host.querySelector(':scope > .wf-lights')) return;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var d = document.createElement('div'); d.className = 'wf-lights'; d.style.cssText = css; host.appendChild(d);
    var lw = 0;
    function draw() { var W = Math.round(host.clientWidth); if (W && W !== lw) { lw = W; d.innerHTML = (GARL ? garlandSVG(W, seg * 1.15, sag + 3, per) : lightSVG(W, seg, sag, per)); } }
    draw(); addEventListener('resize', draw);
  }
  /* ── Lichterkette um die Buchstaben des großen Logos gewickelt: das Kabel läuft spiralförmig um jeden Strich,
        der Teil hinter dem Buchstaben liegt unter dem Logo-Bild, der vordere darüber (Koordinaten im 728×401-Logo) ── */
  // Vorberechnet aus den echten Kanten des Logo-Bildes (jede Windung kippt erst hinter der Buchstabenkante nach hinten,
  // Abstand und Spannung wechseln von Windung zu Windung wie von Hand gewickelt)
  var WRAP = {"f": "M85.6,64.9 L77.1,71.4 L69.9,77.1 L64.7,81.6 L60.6,85.6 L59.8,87.8 L61.3,88.3 M148.9,68.4 L148.4,71.3 L143.3,76.5 L136.4,82.6 L126.6,90.0 L115.5,98.0 L100.9,107.6 L86.0,117.0 L79.0,122.0 L80.3,122.5 M163.8,92.1 L155.7,99.3 L136.0,112.1 L114.8,125.3 L107.0,131.4 L100.8,136.6 L95.1,141.4 L93.4,144.1 L94.8,145.5 M180.2,125.0 L178.1,128.7 L172.0,134.5 L163.7,141.4 L152.6,149.6 L140.2,158.4 L128.1,166.8 L116.1,174.9 L110.7,179.3 L111.1,180.2 M193.5,150.3 L185.8,157.3 L169.6,168.7 L149.1,182.0 L132.7,192.7 L122.3,199.9 L120.5,202.9 M204.9,169.6 L196.4,177.2 L176.9,190.6 L155.8,204.5 L151.9,208.9 L148.3,213.1 L145.1,217.0 L142.5,220.6 L140.5,223.9 L139.2,226.7 L138.8,229.0 L139.1,230.9 L139.2,232.0 M229.0,224.5 L229.1,227.0 L227.8,230.3 L226.2,233.7 L223.4,237.9 L219.7,242.5 L215.1,247.6 L210.5,252.7 L205.2,258.1 L199.7,263.7 L194.6,269.0 L189.5,274.2 L184.8,279.1 L180.4,283.9 L176.5,288.3 L174.5,291.6 L172.8,294.7 L171.7,297.4 L171.6,299.5 L172.3,300.4 M220.6,68.4 L221.5,70.2 M314.4,55.7 L309.8,60.0 L299.1,66.4 L284.7,74.0 L267.1,82.6 L258.3,87.8 L253.1,91.8 L248.5,95.4 L244.6,98.7 L242.0,101.5 L240.6,103.9 L240.4,105.8 L241.9,107.3 M341.8,104.5 L341.6,107.0 L338.8,110.4 L333.3,114.8 L325.4,119.9 L316.0,125.6 L305.2,131.6 L293.3,138.0 L284.9,143.1 L274.6,148.6 L268.1,152.4 L266.9,154.3 M357.1,137.4 L342.0,145.3 L313.9,157.4 L290.8,167.4 L282.2,172.1 L277.5,175.1 L277.1,175.9 M368.3,158.2 L352.4,166.4 L322.5,179.0 L298.4,189.1 L296.0,191.9 L294.8,194.3 L293.2,196.7 L292.9,198.8 L293.6,203.5 L292.5,205.7 L293.3,207.3 L293.7,208.3 M436.2,120.4 L440.7,121.1 L445.9,122.3 L450.3,123.1 L454.3,123.7 L455.7,123.6 M432.5,58.5 L435.7,58.0 L439.8,59.0 L445.0,62.1 L450.6,66.7 L456.7,73.0 L462.7,80.4 L469.7,91.9 L476.5,105.6 L481.3,115.9 L483.8,120.5 L484.3,120.5 M482.6,34.8 L485.7,40.2 L489.3,51.4 L493.0,65.9 L496.6,82.8 L499.3,91.0 L501.8,98.7 L504.1,105.6 L506.4,111.7 L508.4,116.1 L510.4,119.1 L512.3,120.4 L514.1,120.3 M543.7,34.4 L545.6,36.3 L547.6,39.0 L549.7,42.9 L551.8,47.8 L554.0,53.6 L556.2,59.8 L558.6,67.1 L561.0,74.2 L564.2,92.1 L567.5,107.3 L570.5,117.2 L573.2,120.6 L574.3,120.5 M580.7,33.2 L583.1,37.2 L586.2,45.6 L589.8,56.8 L593.8,69.8 L597.2,78.8 L600.7,88.1 L604.1,96.6 L607.4,104.0 L610.6,110.6 L613.6,115.8 L616.2,119.0 L618.7,120.9 L620.7,120.3 M640.3,33.8 L642.4,34.7 L644.7,36.2 L647.0,38.1 L649.5,40.9 L652.1,44.2 L654.8,47.8 L657.5,51.4 L660.2,55.2 L663.3,60.8 L667.3,71.4 L671.1,80.5 L674.5,87.6 L677.7,93.3 L680.4,96.9 L682.6,97.3 L684.4,96.1 M437.4,179.5 L439.8,181.2 L442.1,183.1 L444.5,186.6 L446.9,192.2 L449.3,198.9 L451.6,205.2 L454.5,227.3 L457.4,252.6 L459.7,267.2 L461.6,268.8 M472.3,180.9 L474.4,185.6 L476.5,194.3 L478.6,205.1 L480.8,226.2 L482.8,236.4 L484.8,245.7 L486.8,253.9 L488.8,260.7 L490.7,265.9 L492.6,269.4 L494.6,271.1 L496.5,271.1 M534.0,179.8 L536.0,180.5 L538.0,181.3 L540.0,183.2 L541.9,186.5 L543.9,189.4 L545.9,192.8 L547.8,196.4 L549.7,200.2 L551.7,204.2 L553.5,212.3 L555.3,222.6 L557.2,232.6 L559.0,241.3 L560.8,249.5 L562.7,255.7 L564.6,261.2 L566.6,263.9 L568.5,265.3 L570.5,266.1 L571.5,265.1 M373.9,320.1 L371.5,324.8 L370.7,328.1 L371.8,328.6 M448.1,292.8 L448.2,295.9 L447.0,300.1 L444.8,305.3 L441.9,311.3 L438.4,317.7 L434.8,324.3 L426.1,335.9 L415.1,349.7 L407.6,359.8 L405.3,364.6 L405.5,365.6 M468.6,325.6 L467.5,330.1 L464.8,336.1", "b": "M61.3,88.3 L64.6,89.3 L69.7,89.3 L78.3,87.5 L87.7,85.1 L98.0,82.2 L110.8,77.9 L123.6,73.5 L135.0,69.8 L143.2,67.5 L147.8,67.0 L148.9,68.4 M80.3,122.5 L88.7,121.2 L104.9,115.7 L127.4,106.5 L150.4,96.5 L162.2,92.0 L163.8,92.1 M94.8,145.5 L97.7,146.7 L103.1,146.6 L111.1,145.0 L121.0,142.4 L131.1,139.4 L144.9,134.5 L157.5,130.0 L167.8,126.6 L175.6,124.4 L179.3,124.3 L180.2,125.0 M111.1,180.2 L118.5,179.3 L132.2,174.9 L150.6,167.6 L173.1,157.7 L188.6,151.1 L193.5,150.3 M120.5,202.9 L129.8,200.9 L147.0,194.4 L170.2,184.2 L192.4,173.9 L204.5,168.8 L204.9,169.6 M139.2,232.0 L140.9,233.7 L143.4,234.8 L146.7,235.5 L151.1,235.5 L156.0,235.2 L160.7,235.0 L166.4,234.2 L172.3,233.2 L178.4,232.1 L185.9,230.1 L193.5,228.0 L200.6,226.1 L207.3,224.5 L213.4,223.1 L218.6,222.2 L222.6,222.0 L225.5,222.3 L227.8,223.1 L229.0,224.5 M172.3,300.4 L174.3,301.8 L177.5,302.5 L181.7,302.6 L186.8,302.2 L192.7,301.2 L199.2,299.8 L206.3,298.1 L213.5,296.1 L222.2,293.3 L231.9,289.9 L241.6,286.4 L251.3,282.9 L260.9,279.4 L268.9,276.7 L277.0,274.0 L282.9,272.6 L288.4,271.4 L290.3,271.5 M221.5,70.2 L226.6,70.9 L234.9,70.5 L246.5,68.7 L258.7,66.5 L276.0,62.2 L292.2,58.3 L304.4,55.6 L312.8,54.2 L314.4,55.7 M241.9,107.3 L243.6,109.1 L247.3,110.2 L251.1,111.2 L256.1,111.7 L261.7,112.0 L267.4,112.2 L273.5,112.1 L283.3,110.8 L295.9,108.3 L307.8,106.1 L318.3,104.3 L326.8,103.1 L334.2,102.4 L339.0,102.5 L342.0,103.3 L341.8,104.5 M266.9,154.3 L271.0,155.7 L279.6,155.4 L292.2,153.3 L325.0,143.9 L349.1,137.2 L359.1,135.2 L357.1,137.4 M277.1,175.9 L281.9,177.1 L289.8,177.1 L304.6,174.4 L340.1,164.4 L364.0,157.8 L368.3,158.2 M293.7,208.3 L294.7,210.3 L296.7,212.0 L299.8,213.4 L302.9,214.6 L304.9,216.3 L307.4,217.7 L310.2,218.9 L312.9,220.2 L321.6,219.4 L330.4,218.5 L337.3,218.2 L341.8,218.7 L346.9,218.9 L350.5,219.6 L351.3,221.2 L350.3,223.4 L350.7,224.1 M455.7,123.6 L457.5,123.4 L458.0,122.0 L456.1,118.5 L453.0,113.8 L449.9,108.7 L445.5,102.2 L441.5,95.4 L437.8,88.5 L435.0,81.8 L432.3,74.8 L431.0,68.9 L430.9,64.0 L431.6,59.6 L432.5,58.5 M484.3,120.5 L484.4,117.7 L483.0,107.5 L481.1,92.0 L479.4,74.4 L478.7,58.3 L479.0,45.1 L480.2,36.2 L482.6,34.8 M514.1,120.3 L515.9,119.4 L517.6,116.3 L519.3,111.7 L521.0,105.7 L522.7,98.5 L524.5,90.5 L526.2,81.8 L527.9,73.1 L529.7,65.9 L531.5,58.8 L533.4,52.3 L535.2,46.5 L537.0,41.6 L538.9,37.9 L540.8,35.4 L542.7,34.2 L543.7,34.4 M574.3,120.5 L576.0,114.4 L577.1,102.4 L577.4,85.5 L577.4,67.8 L577.6,54.2 L578.1,42.8 L579.1,35.7 L580.7,33.2 M620.7,120.3 L622.5,118.7 L624.2,116.6 L625.4,111.9 L626.3,105.1 L626.9,96.7 L627.4,87.7 L627.7,77.8 L627.8,67.2 L628.6,60.1 L629.7,54.8 L630.9,49.9 L632.1,45.5 L633.5,41.5 L635.0,38.4 L636.6,36.2 L638.3,34.4 L640.3,33.8 M684.4,96.1 L685.9,93.4 L686.5,91.2 M431.2,263.1 L430.3,253.1 L429.1,240.2 L427.9,225.2 L426.9,209.1 L427.8,201.7 L429.1,195.4 L430.6,190.1 L432.3,185.4 L434.3,182.5 L436.3,179.7 L437.4,179.5 M461.6,268.8 L463.0,256.4 L464.3,232.4 L465.6,204.2 L467.4,193.4 L469.3,185.0 L471.3,180.7 L472.3,180.9 M496.5,271.1 L498.4,269.6 L500.4,267.2 L502.4,262.0 L504.3,255.3 L506.4,247.1 L508.4,237.7 L510.5,227.4 L512.5,216.5 L514.6,205.2 L516.7,201.2 L518.7,197.3 L520.8,194.0 L522.8,190.7 L524.9,187.7 L526.9,185.2 L528.9,183.2 L531.0,181.8 L533.0,180.0 L534.0,179.8 M571.5,265.1 L573.6,263.0 L575.7,259.5 L577.8,254.7 L579.9,248.0 L582.1,240.6 L584.2,233.3 L586.3,225.1 L587.4,221.3 M371.8,328.6 L374.4,329.6 L378.8,329.0 L385.3,326.3 L393.5,321.8 L403.0,315.9 L412.9,309.4 L421.2,304.2 L428.3,299.9 L434.6,296.3 L440.0,293.6 L444.0,291.9 L446.8,291.6 L448.1,292.8 M405.5,365.6 L410.9,363.5 L419.6,358.0 L431.8,348.7 L444.8,338.4 L453.2,332.5 L460.1,328.0 L464.9,325.6 L467.6,325.1 L468.6,325.6", "l": [[219.2, 243.0, 187, 0], [149.3, 103.5, 235, 1], [66.1, 80.4, 250, 2], [666.5, 69.3, 125, 3], [495.4, 77.4, 145, 4], [474.4, 101.3, 152, 5], [561.3, 251.1, 146, 0], [455.0, 231.4, 205, 1], [447.3, 122.6, 115, 2], [168.1, 137.7, 213, 3], [325.4, 152.5, 223, 4], [550.6, 45.1, 174, 5], [169.7, 168.6, 253, 0], [488.1, 258.2, 195, 1], [176.6, 288.2, 241, 2], [325.2, 120.0, 272, 3], [133.1, 192.5, 213, 4], [99.0, 108.8, 220, 5], [335.3, 173.6, 269, 0], [133.9, 84.5, 252, 1], [287.7, 72.4, 274, 2], [298.3, 135.3, 221, 3]]};
  function wrapLogo(wrap) {
    if (!wrap || wrap.querySelector('.wf-wrap-lights')) return;
    var pic = wrap.querySelector('picture'); if (pic) { pic.style.position = 'relative'; pic.style.zIndex = 1; }
    var back = '<path d="' + WRAP.b + '"/>', front = '<path d="' + WRAP.f + '"/>', bulbs = ['', '', ''];
    if (GARL) {   // Wimpelgirlande ums Logo: goldene Kordel, Wimpel hängen nach unten (nur vorne sichtbar)
      var NS = 'http://www.w3.org/2000/svg', css0 = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;';
      var sb0 = document.createElementNS(NS, 'svg');
      sb0.setAttribute('viewBox', '0 0 728 401'); sb0.setAttribute('preserveAspectRatio', 'none'); sb0.setAttribute('class', 'wf-wrap-lights'); sb0.style.cssText = css0 + 'z-index:0';
      sb0.innerHTML = '<g fill="none" stroke="#6e5418" stroke-width="3" stroke-linecap="round">' + back + '</g>';
      var sf0 = sb0.cloneNode(false); sf0.style.cssText = css0 + 'z-index:2';
      wrap.insertBefore(sb0, wrap.firstChild); wrap.appendChild(sf0);
      var flags = '', k = 0, tmp = document.createElementNS(NS, 'path'); sf0.appendChild(tmp);
      WRAP.f.split(/(?=M)/).forEach(function (sub) {
        tmp.setAttribute('d', sub); var L = tmp.getTotalLength(), step = 21, n = Math.floor((L - 8) / step);
        for (var j = 0; j < n; j++) {
          var l = 8 + step / 2 + j * step + (L - 8 - n * step) / 2, p0 = tmp.getPointAtLength(l - 3), p1 = tmp.getPointAtLength(l + 3), pc = tmp.getPointAtLength(l);
          var ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI;
          if (ang > 90) ang -= 180; else if (ang < -90) ang += 180;            // Spitze immer nach unten
          var c = GCOL[k++ % 5], sw = 8.5, sh = 17;
          flags += '<g transform="translate(' + pc.x.toFixed(1) + ',' + pc.y.toFixed(1) + ') rotate(' + ang.toFixed(0) + ')">' +
            '<path d="M' + (-sw) + ',0 L' + sw + ',0 L0,' + sh + 'Z" fill="' + c + '" stroke="#b8860b" stroke-width=".9" stroke-linejoin="round"/>' +
            '<path d="M' + (-sw * .6) + ',1.4 L' + (-sw * .05) + ',1.4 L' + (-sw * .3) + ',' + (sh * .55) + 'Z" fill="#fff" opacity=".35"/></g>';
        }
      });
      sf0.removeChild(tmp);
      sf0.innerHTML = '<defs><linearGradient id="wfgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#e8b93a"/><stop offset="1" stop-color="#a8761a"/></linearGradient></defs>' +
        '<g transform="translate(1.5,2.5)" opacity=".45"><g fill="none" stroke="#000" stroke-width="3.6" stroke-linecap="round">' + front + '</g>' + flags.replace(/fill="#[0-9a-f]+"/g, 'fill="#000"') + '</g>' +
        '<g><g fill="none" stroke="url(#wfgold)" stroke-width="3.2" stroke-linecap="round">' + front + '</g>' + flags + '</g>';
      return;
    }
    WRAP.l.forEach(function (q, i) {
      bulbs[i % 3] += '<g transform="translate(' + q[0] + ',' + q[1] + ') rotate(' + q[2] + ') scale(2.4)">' +
        '<circle class="wf-l-' + 'abc'[i % 3] + '" cy="6" r="9" fill="url(#wfw' + q[3] + ')"/><rect x="-1.6" y="-1" width="3.2" height="3" rx=".6" fill="#222"/>' +
        '<ellipse cy="6" rx="2.6" ry="4" fill="' + LCOL[q[3]] + '"/><ellipse cx="-.9" cy="4.6" rx=".7" ry="1.3" fill="#fff" opacity=".7"/></g>';
    });
    var defs = '<defs>' + LCOL.map(function (c, i) {
      return '<radialGradient id="wfw' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".8"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>';
    }).join('') + '</defs>';
    var css = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;';
    var sb = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sb.setAttribute('viewBox', '0 0 728 401'); sb.setAttribute('preserveAspectRatio', 'none'); sb.setAttribute('class', 'wf-wrap-lights');
    sb.setAttribute('aria-hidden', 'true'); sb.style.cssText = css + 'z-index:0';
    sb.innerHTML = '<g fill="none" stroke="#0e220e" stroke-width="3" stroke-linecap="round" opacity=".85">' + back + '</g>';
    var sf = sb.cloneNode(false); sf.style.cssText = css + 'z-index:2';
    sf.innerHTML = defs + '<g fill="none" stroke="#173a17" stroke-width="4" stroke-linecap="round" style="filter:drop-shadow(0 2px 1.5px rgba(0,0,0,.6))">' + front + '</g>' +
      '<g fill="none" stroke="#4f8a4f" stroke-width="1.2" stroke-linecap="round" opacity=".7" transform="translate(-.6,-.8)">' + front + '</g>' +
      bulbs[0] + bulbs[1] + bulbs[2];
    wrap.insertBefore(sb, wrap.firstChild); wrap.appendChild(sf);
  }

  function addLights() {
    var mob = innerWidth < 600;
    hangLights(document.querySelector('nav') || document.querySelector('.top-bar'), 'top:-3px', mob ? 70 : 90, 7, 4);
    var pic = document.querySelector('.hero > picture');
    if (pic && !pic.parentNode.classList.contains('wf-hero-logo')) {   // ohne Bäume trotzdem einen Rahmen ums Logo
      var w = document.createElement('div'); w.className = 'wf-hero-logo'; pic.parentNode.insertBefore(w, pic); w.appendChild(pic);
    }
    wrapLogo(document.querySelector('.wf-hero-logo'));
    hangLights(document.querySelector('.hero-text-backdrop'), 'top:-2px', mob ? 110 : 160, 12, 5);
    hangLights(document.querySelector('footer'), 'top:-2px', mob ? 90 : 130, 10, 5);
  }

  /* ── Silvester-Fontänen: zwei Tischfontänen links und rechts unten am Logo, sprühen goldene Funken ── */
  function startFountains() {
    var pic = document.querySelector('.hero > picture');
    if (pic && !pic.parentNode.classList.contains('wf-hero-logo')) { var w0 = document.createElement('div'); w0.className = 'wf-hero-logo'; pic.parentNode.insertBefore(w0, pic); w0.appendChild(pic); }
    var wrap = document.querySelector('.wf-hero-logo'); if (!wrap || wrap.querySelector('.wf-fount')) return;
    var cv = document.createElement('canvas'); cv.className = 'wf-fount'; wrap.appendChild(cv);
    var ctx = cv.getContext('2d'), mob = innerWidth < 600, dpr = mob ? 1 : Math.min(2, devicePixelRatio || 1), P = [], W = 0, H = 0, lw = 0, vis = true, last = 0;
    var COL = ['255,230,150', '255,200,80', '255,255,255', '255,160,60', '255,215,120'];
    function size() { var r = cv.getBoundingClientRect(); if (Math.round(r.width) === lw && W) return; lw = Math.round(r.width); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function nozzles() {                                  // Position in Canvas-Koordinaten (Canvas ragt seitlich und oben über den Logo-Rahmen)
      var s = wrap.clientHeight / 260, off = (W - wrap.clientWidth) / 2, base = H - (H - wrap.clientHeight) * 0 - 4 * s;
      return { s: s, pts: [[off + (mob ? -22 : -48) * s, base], [off + wrap.clientWidth - (mob ? -22 : -48) * s, base]] };
    }
    var spr = null, sprS = 0;
    function cone(x, y, s) {                              // kleine Fontäne: gestreifte Hülse mit Goldkappe (einmal vorgezeichnet)
      var w = 15 * s, h = 34 * s;
      if (!spr || sprS !== s) {
        sprS = s; spr = document.createElement('canvas'); spr.width = Math.ceil((2 * w + 4) * dpr); spr.height = Math.ceil((h + 8) * dpr);
        var c = spr.getContext('2d'); c.scale(dpr, dpr); c.translate(w + 2, h + 4);
        var g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#5b0f8f'); g.addColorStop(.5, '#b04cff'); g.addColorStop(1, '#3a0a63');
        c.fillStyle = g; c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.lineTo(w * .62, -h); c.lineTo(-w * .62, -h); c.closePath(); c.fill();
        c.strokeStyle = '#ffd54a'; c.lineWidth = 2.2 * s;
        for (var i = 1; i < 4; i++) { var yy = -h * i / 4, ww = w - (w * .38) * i / 4; c.beginPath(); c.moveTo(-ww, yy); c.lineTo(ww, yy); c.stroke(); }
        c.fillStyle = '#e8b93a'; c.beginPath(); c.ellipse(0, -h, w * .64, 3 * s, 0, 0, 7); c.fill();
      }
      ctx.drawImage(spr, x - w - 2, y - h - 4, spr.width / dpr, spr.height / dpr);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,225,150,' + (.35 + Math.random() * .25).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(x, y - h, (9 + Math.random() * 4) * s, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    }
    var scrollT = 0; addEventListener('scroll', function () { scrollT = performance.now(); }, { passive: true });
    function frame(t) {
      requestAnimationFrame(frame);
      if (!vis || document.hidden || t - last < (mob && t - scrollT < 250 ? 66 : 33)) return; last = t; size();
      var nz = nozzles(), s = nz.s, per = mob ? 3 : 6;
      ctx.clearRect(0, 0, W, H);
      nz.pts.forEach(function (q, side) {
        for (var i = 0; i < per; i++) {
          var sp = (9.4 + Math.random() * 2.8) * s, a = -Math.PI / 2 + (Math.random() - .5) * .55 + (side ? -.06 : .06);
          P.push({ x: q[0] + (Math.random() - .5) * 6 * s, y: q[1] - 34 * s, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0, m: 30 + Math.random() * 22, c: COL[(Math.random() * 5) | 0], s: s });
        }
      });
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      var B = {};                                         // nach Farbe und Helligkeit bündeln: wenige stroke()-Aufrufe statt hunderte
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i], ox = p.x, oy = p.y; p.vy += .34 * p.s; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.l++;
        if (p.l > p.m || p.y > H) { P[i] = P[P.length - 1]; P.pop(); continue; }
        var q4 = Math.min(3, ((1 - p.l / p.m) * 4) | 0), key = p.c + '|' + q4;
        (B[key] || (B[key] = [])).push(ox - p.vx * .8, oy - p.vy * .8, p.x, p.y);
      }
      for (var k in B) {
        var kk = k.split('|'), q = +kk[1], arr = B[k];
        ctx.strokeStyle = 'rgba(' + kk[0] + ',' + ((q + 1) / 4).toFixed(2) + ')'; ctx.lineWidth = (1.1 + (q + 1) / 4 * 1.6) * s;
        ctx.beginPath(); for (var j = 0; j < arr.length; j += 4) { ctx.moveTo(arr[j], arr[j + 1]); ctx.lineTo(arr[j + 2], arr[j + 3]); } ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      nz.pts.forEach(function (q) { cone(q[0], q[1], s); });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(wrap);
    requestAnimationFrame(frame);
  }

  function init(p) {
    if (!p) return;
    addCSS();
    if (p.trees) addTrees();
    GARL = !!p.ny_garlands;
    if (p.lights || p.ny_garlands) addLights();
    if (p.gifts) { if (document.readyState === 'complete') hideGifts(); else addEventListener('load', hideGifts); }
    if (p.elves) startElves();
    if (p.snow) startSnow();
    if (p.ny_fireworks) startFireworks(false);
    if (p.ny_countdown) startCountdown();
    if (p.ny_fountains) startFountains();
    // Welche Grüße? Sind beide an, gelten ab dem 27.12. (und im Januar) die Neujahrsgrüße
    var d = new Date(), late = (d.getMonth() === 11 && d.getDate() >= 27) || d.getMonth() === 0;
    var mode = p.popup && p.ny_popup ? (late ? 'ny' : 'xmas') : (p.ny_popup ? 'ny' : (p.popup ? 'xmas' : null));
    if (mode) setTimeout(function () {
      // nicht gleichzeitig mit dem Angebots-Popup öffnen
      var offer = document.getElementById('offerPopup');
      if (offer && offer.classList.contains('open')) {
        var iv = setInterval(function () { if (!offer.classList.contains('open')) { clearInterval(iv); setTimeout(function () { showGreeting(p, mode); }, 600); } }, 800);
      } else showGreeting(p, mode);
    }, p.delay != null ? p.delay : 1800);
  }

  window.wfXmasPreviewNy = function (texte) { localStorage.removeItem('wf_ny_seen'); init({ ny_popup: true, ny_texte: texte, version: 'preview-' + Date.now(), delay: 0 }); setTimeout(function () { localStorage.removeItem('wf_ny_seen'); }, 600); };
  window.wfXmasTree = treeSVG;   // für die Vorschau im Admin
  window.wfXmasInit = init;
  if (window.WF_XMAS_NO_AUTO) return;
  function go() {
    fetch(API).then(function (r) { return r.json(); }).then(function (d) { if (d && d.ok) init(d.xmas); }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
