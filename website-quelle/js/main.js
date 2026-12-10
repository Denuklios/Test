// Wunsch-Fabrik – Verkaufs-Website, Version 3
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHero } from './hero.js';
import { initStitch } from './stitch.js';
import { initMill } from './mill.js';
import { initLaser } from './laser.js';

gsap.registerPlugin(ScrollTrigger);
const WF = window.WF || { lang: 'de', base: '' };
const B = WF.base || '';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const nf = new Intl.NumberFormat(WF.lang === 'en' ? 'en-GB' : WF.lang === 'da' ? 'da-DK' : 'de-DE');
const html = document.documentElement;

/* ---------- Lader (Referenzfahrt) ---------- */
const loader = $('.loader');
let seen = false;
try { seen = sessionStorage.getItem('wf-homed') === '1'; sessionStorage.setItem('wf-homed', '1'); } catch (e) { /* privat */ }
if (loader) {
  if (seen || reduced) loader.remove();
  else {
    html.classList.add('loading');
    setTimeout(() => { loader.classList.add('out'); html.classList.remove('loading'); }, 1250);
    setTimeout(() => loader.remove(), 2100);
  }
}

/* ---------- weiches Scrollen ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: .11, wheelMultiplier: 1, touchMultiplier: 1.4 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (ev) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = document.getElementById(id.slice(1));
    if (!el) return;
    ev.preventDefault();
    lenis.scrollTo(el, { offset: 0, duration: 1.4 });
    history.replaceState(null, '', id);
  }));
}

/* ---------- Kopfzeile ---------- */
const top = $('.top');
ScrollTrigger.create({ start: 80, end: 'max', onToggle: (s) => top.classList.toggle('solid', s.isActive) });

/* ---------- Fadenkreuz-Cursor mit Koordinaten ---------- */
const cur = $('.cursor');
if (cur && fine && !reduced) {
  html.classList.add('has-cursor');
  const co = $('span', cur);
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; cur.classList.add('on'); }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  document.addEventListener('pointerover', (e) => cur.classList.toggle('hot', !!e.target.closest('a,button,summary,[data-tilt]')));
  let lastTxt = '', frame = 0;
  gsap.ticker.add(() => {
    if (Math.abs(x - cx) < .1 && Math.abs(y - cy) < .1 && (frame++ % 10)) return;
    cx += (x - cx) * .35; cy += (y - cy) * .35;
    cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    const txt = `X ${(cx / innerWidth * 600).toFixed(1).padStart(5, '0')}  Y ${((window.scrollY + cy) / 10).toFixed(1).padStart(5, '0')}`;
    if (txt !== lastTxt) { co.textContent = txt; lastTxt = txt; }
  });
} else if (cur) cur.remove();

/* ---------- Hero ---------- */
const hero = $('.hero');
const hudP = $('.hud-p'), hudX = $('.hud-x'), hudY = $('.hud-y'), hudS = $('.hud-s');
let heroApi = null;
if (hero) {
  const gl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  if (gl) {
    heroApi = initHero({
      root: hero, canvas: $('.hero-gl'), reduced,
      pathsUrl: `${B}media/hero-${WF.lang}.json`, woodUrl: `${B}media/wood.jpg`,
      hud: (p, h) => {
        hudP.textContent = String(Math.round(p * 100)).padStart(3, '0') + '%';
        if (h) { hudX.textContent = (h.x / 5).toFixed(1).padStart(5, '0'); hudY.textContent = (h.y / 5).toFixed(1).padStart(5, '0'); }
        if (p >= 1 && !hero.classList.contains('done')) { hero.classList.add('done'); hudS.textContent = WF.done; }
      },
    });
  }
  if (!heroApi) hero.classList.add('no-gl', 'done');
  // Hero-Text erscheint nach dem Laden
  gsap.from('.hero-bottom > *', { y: 30, opacity: 0, duration: 1, stagger: .1, delay: seen || reduced ? .1 : 1.3, ease: 'power3.out' });
  gsap.to('.hero-ui', { yPercent: -12, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
}

/* ---------- Kapitel mit Szenen ---------- */
function sceneScroll(sec, set, opts = {}) {
  const feats = $$('.feats li', sec);
  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom', scrub: reduced ? false : true,
    onUpdate: (s) => {
      const p = reduced ? 1 : Math.min(1, s.progress / (opts.until || .9));
      set(p);
      feats.forEach((li, i) => li.classList.toggle('lit', p >= i / feats.length * .9));
    },
  });
  if (reduced) { set(1); feats.forEach((li) => li.classList.add('lit')); }
}

// Sticken
const cStick = $('.c-stick');
if (cStick) {
  const m = $('[data-meter="stick"]', cStick);
  const n = $('.m-n', m), tot = $('.m-t', m), sw = $('.sw', m), tn = $('.tn', m), segs = $('.segs', m);
  let built = false;
  const st = initStitch({
    canvas: $('.cv-stitch', cStick), dataUrl: `${B}media/stitches.json`, fabricUrl: `${B}media/fabric.jpg`,
    onProgress: (k, S, col, thread) => {
      n.textContent = nf.format(k); tot.textContent = nf.format(S);
      if (col) { sw.style.background = col.base; tn.textContent = col.name.replace('Madeira Polyneon ', 'Polyneon '); }
      if (!built && thread.length) {
        built = true;
        segs.innerHTML = thread.map((t, i) => `<i style="flex:${(i + 1 < thread.length ? thread[i + 1].at : S) - t.at}"><b></b></i>`).join('');
        fetch(`${B}media/stitches.json`).then((r) => r.json()).then((d) => $$('i', segs).forEach((el, i) => el.style.setProperty('--c', d.pal[thread[i].c][0])));
      }
      $$('i', segs).forEach((el, i) => {
        const a = thread[i].at, b = i + 1 < thread.length ? thread[i + 1].at : S;
        el.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, (k - a) / (b - a)))})`;
      });
    },
  });
  sceneScroll(cStick, (p) => st.set(p));
  addEventListener('resize', () => st.resize());
}

// Fräsen
const cFraes = $('.c-fraes');
if (cFraes) {
  const cv = $('.cv-mill', cFraes);
  const m = $('[data-meter="fraes"]', cFraes);
  const n = $('.m-n', m), gx = $('.gx', m), gy = $('.gy', m), gz = $('.gz', m);
  const mill = initMill({
    root: $('.stage', cFraes), canvas: cv, woodUrl: `${B}media/wood.jpg`, word: cv.dataset.word || 'WERKSTATT',
    onProgress: (p, tp) => {
      n.textContent = Math.round(p * 100);
      gx.textContent = (tp.x / 640 * 220).toFixed(1); gy.textContent = ((320 - tp.y) / 320 * 110).toFixed(1);
      gz.textContent = p > .001 && p < .999 ? '-7.0' : '5.0';
    },
  });
  if (mill) sceneScroll(cFraes, (p) => mill.set(p));
  else cFraes.classList.add('no-gl');
}

// Lasern
const cLaser = $('.c-laser');
if (cLaser) {
  const m = $('[data-meter="laser"]', cLaser);
  const n = $('.m-n', m), tot = $('.m-t', m), bar = $('.bar i', m);
  const la = initLaser({
    canvas: $('.cv-laser', cLaser), motifUrl: `${B}media/motif.png`, woodUrl: `${B}media/wood.jpg`,
    onProgress: (p, row, rows) => { n.textContent = nf.format(row); tot.textContent = nf.format(rows); bar.style.transform = `scaleX(${p})`; },
  });
  sceneScroll(cLaser, (p) => la.set(p));
  addEventListener('resize', () => la.resize());
}

/* ---------- Echte Aufnahmen: seitlich durchfahren ---------- */
const proof = $('.proof');
if (proof) {
  const reels = $('.reels', proof);
  const vids = $$('video', proof);
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    const v = en.target;
    if (en.isIntersecting && !reduced) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }), { threshold: .35 });
  vids.forEach((v) => io.observe(v));
  // versetzt untereinander: beim Scrollen gleiten die Fenster leicht gegeneinander (kein Festhalten)
  if (!reduced && matchMedia('(min-width: 900px)').matches) {
    $$('.reel', reels).forEach((el, i) => gsap.fromTo(el, { y: 30 + i * 20 }, {
      y: -(10 + i * 20), ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
    }));
  }
}

/* ---------- Überschriften: Wort für Wort ---------- */
$$('.split').forEach((h) => {
  const words = h.textContent.split(' ');
  h.innerHTML = words.map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
  if (reduced) return;
  gsap.from($$('.w > span', h), { yPercent: 110, rotate: 4, duration: 1, ease: 'power4.out', stagger: .06, scrollTrigger: { trigger: h, start: 'top 85%' } });
});
if (!reduced) {
  $$('.cgrid li, .track li, .spec, .faq details, .proof-head > *, .sec-head .sub, .final p, .final .cta').forEach((el) => {
    gsap.from(el, { y: 40, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  $$('.plate-p').forEach((el, i) => gsap.from(el, { y: 70, opacity: 0, duration: 1, ease: 'power3.out', delay: matchMedia('(min-width: 901px)').matches ? i * .12 : 0, clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 88%' } }));
}

/* ---------- Typenschilder kippen mit der Maus ---------- */
if (fine && !reduced) {
  $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--rx', `${-py * 10}deg`); el.style.setProperty('--ry', `${px * 12}deg`);
      el.style.setProperty('--gx', `${(px + .5) * 100}%`); el.style.setProperty('--gy', `${(py + .5) * 100}%`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}

/* ---------- Spur des Lasers im Schluss ---------- */
const fin = $('.final');
if (fin && fine) {
  fin.addEventListener('pointermove', (e) => {
    const r = fin.getBoundingClientRect();
    fin.style.setProperty('--mx', `${e.clientX - r.left}px`); fin.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}

/* ---------- aktive Navigation ---------- */
const navA = $$('.nav a');
navA.forEach((a) => {
  const el = document.getElementById(a.getAttribute('href').slice(1));
  if (el) ScrollTrigger.create({ trigger: el, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('on', s.isActive) });
});

addEventListener('load', () => ScrollTrigger.refresh());
if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
