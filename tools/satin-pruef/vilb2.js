const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 })).newPage(); const errs = [];
 p.on('console', m => m.text().startsWith('IOU') && console.log(m.text())); p.on('pageerror', (e) => errs.push(e.message));
 await p.goto('file://' + require('path').resolve(__dirname, '../../index.html') + ''); await p.waitForTimeout(1000);
 await p.evaluate(() => { const de = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'DE'); if (de) de.click(); });
 await p.evaluate(async (txt) => {
   const src = txt; const img = new Image(); img.src = src; await img.decode();
   HWApp.st.bg = { src: img.src, _img: img, x: -60, y: -27, w: 120, h: 54, opacity: 0.4, visible: true };
   window.__bcLog=[]; HWApp.commands.autoDigitize();
 }, 'data:image/png;base64,'+require('fs').readFileSync(require('path').join(__dirname, 'vilhi.png')).toString('base64'));
 await p.waitForTimeout(500);
 if (process.argv[3] === 'txt') await p.evaluate(() => { document.querySelector('#aTxt').checked = true; });
 await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Digitalisieren' && x.offsetParent).click());
 await p.waitForTimeout(6000);
 const info = await p.evaluate(() => { window.__rings = (window.__bcLog||[]).filter(Boolean).map(q=>q.rings); console.log('IOU', JSON.stringify((window.__bcLog||[]).map(q=>q&&{iou:q.iou,p95:q.p95,x:q.x}))); const t = {}; HWApp.st.objects.forEach((o) => t[o.type] = (t[o.type]||0)+1); return JSON.stringify(t) + ' glyph:' + HWApp.st.objects.filter(o=>o.glyph).map(o=>o.glyph).join(''); });
 await p.evaluate(() => { HWApp.select([]); const bt = document.querySelector('[data-cmd="toggleImage"]'); bt && bt.click(); HWApp.commands.zoomFit && HWApp.commands.zoomFit(); });
 await p.waitForTimeout(1200);
 await p.screenshot({ path: process.argv[2], clip: { x: 74, y: 114, width: 1076, height: 750 } });
 require('fs').writeFileSync(process.argv[2]+'.rings.json', await p.evaluate(()=>JSON.stringify(window.__rings))); console.log(info, '| Fehler:', errs.join(';') || 'keine'); await b.close(); })();
