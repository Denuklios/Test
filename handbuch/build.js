#!/usr/bin/env node
// Handbücher als PDF bauen: Bildschirmfotos aus dem echten Programm + Text aus handbuch/<programm>/<sprache>.html
//   node handbuch/build.js                 alle Programme, alle Sprachen
//   node handbuch/build.js fraes de        nur FräsStudio Deutsch
// Ergebnis: <programmordner>/docs/<Name>-Handbuch.pdf (DE), -Manual.pdf (EN), -Vejledning.pdf (DA)
// Braucht Playwright mit Chromium (npm i -D playwright; npx playwright install chromium).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
// Programmordner; StickStudio liegt in einem eigenen Zweig: HB_STICK=<Ordner> zeigt darauf
const progDir = (key) => (key === 'stick' && process.env.HB_STICK) ? path.resolve(process.env.HB_STICK) : path.join(ROOT, PRODUCTS[key].dir);
const PRODUCTS = {
  stick: { name: 'StickStudio', dir: 'stickstudio', code: 'STK', color: '#5f8f6a' },
  fraes: { name: 'FräsStudio', file: 'FraesStudio', dir: 'fraesstudio', code: 'FRS', color: '#2f6fb3' },
  laser: { name: 'LaserStudio', dir: 'laserstudio', code: 'LSR', color: '#d9622b' },
};
const LANGS = {
  de: { suffix: 'Handbuch', locale: 'de-DE', sub: 'Das Handbuch – Schritt für Schritt erklärt', toc: 'Inhalt', page: 'Seite', of: 'von' },
  en: { suffix: 'Manual', locale: 'en-GB', sub: 'The manual – explained step by step', toc: 'Contents', page: 'Page', of: 'of' },
  da: { suffix: 'Vejledning', locale: 'da-DK', sub: 'Vejledningen – forklaret trin for trin', toc: 'Indhold', page: 'Side', of: 'af' },
};

function reliefImage(dir) {
  // kleines Graustufenbild (Stern in Scheibe) für den Dialog „Bild → 3D“, ohne Zusatzbibliothek als SVG → PNG im Browser
  const f = path.join(dir, 'relief.svg');
  fs.writeFileSync(f, `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><radialGradient id="g"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>
    <filter id="b"><feGaussianBlur stdDeviation="3"/></filter></defs><rect width="400" height="400" fill="#fff"/><circle cx="200" cy="200" r="180" fill="url(#g)"/>
    <polygon filter="url(#b)" fill="#1e1e1e" points="200,60 240,170 350,170 260,235 295,345 200,280 105,345 140,235 50,170 160,170"/></svg>`);
  return f;
}

async function screenshots(browser, key, lang, out) {
  const P = PRODUCTS[key];
  const stepsFile = path.join(__dirname, key, 'steps.json');
  if (!fs.existsSync(stepsFile)) return;
  const steps = JSON.parse(fs.readFileSync(stepsFile, 'utf8'));
  const relief = reliefImage(out);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1.5, locale: LANGS[lang].locale });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.goto('file://' + path.join(progDir(key), 'index.html'));
  await page.waitForTimeout(1200);
  const ev = (code) => Promise.race([page.evaluate(code.replace(/LANG/g, lang)), new Promise((r) => setTimeout(r, 4000))]);
  for (const s of steps) {
    try {
      if (s.file) {
        const file = s.file === '@relief' ? relief : path.resolve(__dirname, s.file);
        const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), ev(s.feval)]);
        await fc.setFiles(file);
      }
      if (s.eval) await ev(s.eval);
      if (s.mouse) await page.mouse.click(s.mouse[0], s.mouse[1]);
      if (s.dbl) await page.mouse.dblclick(s.dbl[0], s.dbl[1]);
      if (s.move) await page.mouse.move(s.move[0], s.move[1]);
      if (s.key) await page.keyboard.press(s.key);
      if (s.wait) await page.waitForTimeout(s.wait);
      if (s.shot) {
        const opt = { path: path.join(out, s.shot + '.jpg'), type: 'jpeg', quality: 78 };
        if (s.sel) await page.locator(s.sel).first().screenshot(opt); else await page.screenshot(opt);
      }
    } catch (e) { console.warn(`  [${key}/${lang}] Schritt übersprungen (${s.shot || ''}): ${e.message.split('\n')[0]}`); }
  }
  await ctx.close();

  // Lizenzfenster der Desktop-Programme (mit nachgebildeter Programm-Schnittstelle)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lic-'));
  for (const f of ['license.html', 'license.css', 'license-ui.js']) fs.copyFileSync(path.join(ROOT, 'desktop', f), path.join(tmp, f));
  fs.copyFileSync(path.join(ROOT, 'desktop', 'icons', key + '.png'), path.join(tmp, 'icon.png'));
  const lic = async (file, st) => {
    const c = await browser.newContext({ viewport: { width: 560, height: 640 }, deviceScaleFactor: 1.5 });
    await c.addInitScript(([st, lang, key, name, code]) => {
      const base = { product: key, name, code, machine: '8F3A-21C7-9D0E-44B2', buyUrl: 'x', renewUrl: 'x', server: true, version: '1.0', lang };
      const ok = async () => ({});
      window.desktop = { setLang: async () => lang, onLang: () => {}, license: { info: async () => ({ ...base, ...st }), activate: ok, continue: () => {}, buy: () => {}, renew: () => {}, check: ok, deactivate: ok, offline: ok } };
    }, [st, lang, key, P.name, P.code]);
    const p = await c.newPage();
    await p.goto('file://' + path.join(tmp, 'license.html'));
    await p.waitForTimeout(400);
    await p.locator('.card').screenshot({ path: path.join(out, file), type: 'jpeg', quality: 85 });
    await c.close();
  };
  await lic('lizenz-test.jpg', { status: 'trial', daysLeft: 12 });
  await lic('lizenz-ok.jpg', { status: 'licensed', holder: 'Max Mustermann', key: P.code + '-7K2QX-M9D4T-HB3WN-R8P6C', updatesUntil: Date.now() + 300 * 864e5, lastCheck: Date.now() });
  fs.rmSync(tmp, { recursive: true, force: true });
}

function page(key, lang, body, imgDir) {
  const P = PRODUCTS[key], L = LANGS[lang];
  const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
  // Kapitel nummerieren und Inhaltsverzeichnis bauen
  let n = 0, m = 0;
  const toc = [];
  body = body.replace(/<h([23])>(.*?)<\/h\1>/g, (all, lv, t) => {
    if (lv === '2') { n++; m = 0; toc.push({ lv: 2, t: `${n} ${t}`, id: `k${n}` }); return `<h2 id="k${n}"><span class="nr">${n}</span>${t}</h2>`; }
    m++; toc.push({ lv: 3, t: `${n}.${m} ${t}`, id: `k${n}-${m}` }); return `<h3 id="k${n}-${m}">${n}.${m} ${t}</h3>`;
  });
  body = body.replace(/src="bild\//g, `src="file://${imgDir}/`);
  const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'desktop', 'icons', key + '.png')).toString('base64');
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${P.name} – ${L.suffix}</title><style>:root{--c:${P.color}}${css}</style></head><body>
<section class="cover"><img src="${icon}" alt=""><h1>${P.name}</h1><p class="sub">${L.sub}</p><p class="ver">Wunsch-Fabrik · ${new Date().getFullYear()}</p></section>
<section class="toc"><h2 class="toch">${L.toc}</h2>${toc.map((x) => `<a class="t${x.lv}" href="#${x.id}">${x.t}</a>`).join('')}</section>
<main>${body}</main></body></html>`;
}

async function build(browser, key, lang) {
  const P = PRODUCTS[key], L = LANGS[lang];
  const src = path.join(__dirname, key, lang + '.html');
  if (!fs.existsSync(src)) return console.log(`– ${P.name} ${lang}: noch kein Text (${path.relative(ROOT, src)})`);
  const imgDir = fs.mkdtempSync(path.join(os.tmpdir(), `hb-${key}-${lang}-`));
  console.log(`${P.name} ${lang}: Bildschirmfotos …`);
  await screenshots(browser, key, lang, imgDir);
  const html = page(key, lang, fs.readFileSync(src, 'utf8'), imgDir);
  const htmlFile = path.join(imgDir, 'handbuch.html');
  fs.writeFileSync(htmlFile, html);
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto('file://' + htmlFile);
  await p.waitForTimeout(500);
  const out = path.join(progDir(key), 'docs', `${P.file || P.name}-${L.suffix}.pdf`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.pdf({
    path: out, format: 'A4', printBackground: true, displayHeaderFooter: true,
    margin: { top: '16mm', bottom: '18mm', left: '16mm', right: '16mm' },
    headerTemplate: '<span></span>',
    footerTemplate: `<div style="font:8px Helvetica,Arial,sans-serif;color:#888;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>${P.name} – ${L.suffix}</span><span>${L.page} <span class="pageNumber"></span> ${L.of} <span class="totalPages"></span></span></div>`,
  });
  await ctx.close();
  if (process.env.HB_KEEP) { const k = path.join(process.env.HB_KEEP, key + '-' + lang); fs.rmSync(k, { recursive: true, force: true }); fs.cpSync(imgDir, k, { recursive: true }); }
  fs.rmSync(imgDir, { recursive: true, force: true });
  console.log(`  → ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
}

(async () => {
  const [onlyP, onlyL] = process.argv.slice(2);
  const browser = await chromium.launch();
  for (const key of Object.keys(PRODUCTS)) {
    if (onlyP && onlyP !== key) continue;
    for (const lang of Object.keys(LANGS)) if (!onlyL || onlyL === lang) await build(browser, key, lang);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
