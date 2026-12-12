// Wunsch-Fabrik – gemeinsames Skript für alle Sprachversionen (/, /en/, /da/)
//
// >>> HIER die Kauf-Links eintragen (gilt für alle drei Sprachen) <<<
//   buy: Kauf-Links eines Zahlungsanbieters (Stripe-Zahlungslink https://buy.stripe.com/…) je Programm.
//        Solange ein Link leer ist, öffnet „kaufen“ das eigene Bestellformular: Der Kunde bestellt,
//        du bekommst eine E-Mail, schickst die Rechnung und nach Zahlung in der Lizenzverwaltung
//        (/software/lizenz/ → Bestellungen) mit einem Klick den Schlüssel.
// Die Installer liegen unter /software/download/ (werden vom Ablauf „Programme bauen und hochladen“ gebaut).
const LINKS = {
  buy: { stick: '', fraes: '', laser: '' },
};

// ---- Ab hier nichts mehr ändern ----
(function () {
  const ROOT = (document.querySelector('script[src$="links.js"]').getAttribute('src').startsWith('../') ? '../' : '');
  const DL = ROOT + 'download/';
  const ORDER_API = ROOT + 'lizenz/api/order';
  const lang = (document.documentElement.lang || 'de').slice(0, 2);
  const NAMES = { stick: 'StickStudio', fraes: 'FräsStudio', laser: 'LaserStudio' };
  // Nettopreise in Cent (fest). Jedes Land zahlt seine eigene Mehrwertsteuer obendrauf – in Deutschland ergibt das 299 / 199 / 79 €.
  // Gleiche Werte in lizenz/lib.php (LIC_NET) und als Stripe-Preise („Steuer zusätzlich“).
  const NET = { buy: { stick: 25126, fraes: 16723, laser: 6639 }, renew: { stick: 5798, fraes: 4118, laser: 2437 } };
  // Mehrwertsteuer-Normalsätze (Stand 2026). XX = anderes Land: Nettopreis, ggf. zzgl. örtlicher Steuern.
  const VAT = { AT: 20, BE: 21, BG: 20, HR: 25, CY: 19, CZ: 21, DK: 25, EE: 24, FI: 25.5, FR: 20, DE: 19, GR: 24, HU: 27, IE: 23, IT: 22,
    LV: 21, LT: 21, LU: 17, MT: 18, NL: 21, PL: 23, PT: 23, RO: 21, SK: 23, SI: 22, ES: 21, SE: 25, GB: 20, NO: 25, CH: 8.1, XX: 0 };
  const gross = (net, c) => Math.round(net * (100 + (VAT[c] || 0)) / 100);
  const money = (cents) => {
    const v = cents / 100, whole = cents % 100 === 0;
    const n = v.toLocaleString(lang === 'en' ? 'en-GB' : lang === 'da' ? 'da-DK' : 'de-DE', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
    return lang === 'en' ? '€' + n : n + ' €';
  };
  let regionNames = null;
  try { regionNames = new Intl.DisplayNames([lang], { type: 'region' }); } catch (e) { /* alte Browser */ }
  const cname = (c) => c === 'XX' ? ({ de: 'Anderes Land', en: 'Other country', da: 'Andet land' }[lang] || 'Other') : (regionNames ? regionNames.of(c) : c);
  const countries = Object.keys(VAT).filter((c) => c !== 'XX').sort((a, b) => cname(a).localeCompare(cname(b), lang)).concat('XX');
  function guessCountry() {
    try { const s = localStorage.getItem('wf-country'); if (s && s in VAT) return s; } catch (e) { /* */ }
    for (const l of navigator.languages || [navigator.language || '']) {
      const m = /^[a-z]{2,3}-([A-Z]{2})\b/i.exec(l || '');
      if (m) { const c = m[1].toUpperCase(); return c in VAT ? c : 'XX'; }
    }
    return { de: 'DE', da: 'DK', en: 'GB' }[lang] || 'DE';
  }
  let country = guessCountry();
  const vatNote = (c) => c === 'XX'
    ? ({ de: 'ohne MwSt., ggf. zzgl. örtlicher Steuern', en: 'excl. VAT, local taxes may apply', da: 'uden moms, evt. plus lokale afgifter' }[lang])
    : fmt({ de: 'inkl. {} % MwSt.', en: 'incl. {}% VAT', da: 'inkl. {} % moms' }[lang] || 'incl. {}% VAT', String(VAT[c]).replace('.', lang === 'en' ? '.' : ','));
  const priceOf = (p, kind = 'buy', c = country) => money(gross(NET[kind][p], c));
  function countrySelect(sel, name) {
    return `<select${name ? ` name="${name}"` : ''} data-country>${countries.map((c) => `<option value="${c}"${c === sel ? ' selected' : ''}>${esc(cname(c))}</option>`).join('')}</select>`;
  }
  function showPrices() {
    document.querySelectorAll('[data-price]').forEach((el) => { el.textContent = priceOf(el.dataset.price, el.dataset.kind || 'buy'); });
    document.querySelectorAll('.wf-vatnote').forEach((el) => { el.textContent = vatNote(country); });
  }
  function setCountry(c) {
    if (!(c in VAT)) return;
    country = c;
    try { localStorage.setItem('wf-country', c); } catch (e) { /* */ }
    document.querySelectorAll('select[data-country]').forEach((s) => { s.value = c; });
    showPrices();
  }
  const FILES = { win: (p) => `${p}studio-setup.exe`, mac: (p) => `${p}studio.dmg`, linux: (p) => `${p}studio.AppImage` };
  const OSN = { win: 'Windows 10/11', mac: 'macOS', linux: 'Linux (AppImage)' };

  const T = {
    de: {
      pick: 'Welches Programm möchtest du testen?', dlTitle: '{} kostenlos testen', dlStart: 'Der Download startet …', dlBtn: 'Für {} herunterladen', other: 'Andere Systeme:', otherM: 'Downloads für den Computer:',
      dlFree: '14 Tage mit allen Funktionen, ohne Anmeldung und ohne Zahlungsdaten. Danach einfach einen Lizenzschlüssel eingeben – deine Arbeiten bleiben erhalten.',
      hint: { win: 'Installer öffnen. Falls Windows „Der Computer wurde durch Windows geschützt“ zeigt: auf „Weitere Informationen“ und dann „Trotzdem ausführen“ klicken.',
        mac: '.dmg öffnen und das Programm in „Programme“ ziehen. Beim ersten Start: Rechtsklick auf das Programm → „Öffnen“ → „Öffnen“.',
        linux: 'Datei ausführbar machen (Rechtsklick → Eigenschaften → „Als Programm ausführen“) und starten.' },
      mobile: 'Die Programme laufen auf dem Computer (Windows, Mac, Linux). Öffne diese Seite am Computer, um den Installer zu laden.',
      soon: 'kommt in Kürze', close: 'Schließen',
      buyTitle: '{} kaufen', buyLead: 'Lizenz für 2 Geräte, dauerhaft nutzbar, 1 Jahr Updates inklusive.',
      price: '{} € inkl. MwSt.', name: 'Vor- und Nachname', email: 'E-Mail-Adresse (für Rechnung und Lizenzschlüssel)', company: 'Firma (optional)',
      vat: 'USt-ID / CVR (optional)', address: 'Rechnungsadresse (Straße, PLZ, Ort)', country: 'Land',
      terms: 'Ich habe die <a href="{k}" target="_blank">Kaufbedingungen</a> und die <a href="{w}" target="_blank">Widerrufsbelehrung</a> gelesen.',
      how: 'So geht es weiter: Du bekommst die Rechnung mit den Zahlungsdaten per E-Mail. Nach Zahlungseingang kommt dein Lizenzschlüssel. Bis dahin kannst du das Programm als Testversion voll nutzen.',
      submit: 'Zahlungspflichtig bestellen', sending: 'Wird gesendet …',
      thanks: 'Vielen Dank für deine Bestellung!', thanksTxt: 'Bestellnummer <b>{}</b>. Wir haben dir eine Bestätigung an <b>{e}</b> geschickt. Die Rechnung kommt in der Regel innerhalb eines Werktags.',
      err: { fields: 'Bitte Name, gültige E-Mail-Adresse und Rechnungsadresse ausfüllen.', terms: 'Bitte die Kaufbedingungen bestätigen.', rate: 'Zu viele Bestellungen – bitte später noch einmal versuchen.', net: 'Das hat nicht geklappt. Bitte noch einmal versuchen oder an hej@wunsch-fabrik.dk schreiben.' },
    },
    en: {
      pick: 'Which program would you like to try?', dlTitle: 'Try {} for free', dlStart: 'Your download is starting …', dlBtn: 'Download for {}', other: 'Other systems:', otherM: 'Downloads for your computer:',
      dlFree: '14 days with every feature, no sign-up, no payment details. Afterwards just enter a license key – your work is kept.',
      hint: { win: 'Open the installer. If Windows shows “Windows protected your PC”, click “More info” and then “Run anyway”.',
        mac: 'Open the .dmg and drag the program into “Applications”. On first launch: right-click the program → “Open” → “Open”.',
        linux: 'Make the file executable (right-click → Properties → “Allow executing as program”) and start it.' },
      mobile: 'The programs run on a computer (Windows, Mac, Linux). Open this page on your computer to download the installer.',
      soon: 'coming soon', close: 'Close',
      buyTitle: 'Buy {}', buyLead: 'License for 2 devices, perpetual, 1 year of updates included.',
      price: '€{} incl. VAT', name: 'Full name', email: 'Email address (for invoice and license key)', company: 'Company (optional)',
      vat: 'VAT ID (optional)', address: 'Billing address (street, postcode, city)', country: 'Country',
      terms: 'I have read the <a href="{k}" target="_blank">terms of sale</a> and the <a href="{w}" target="_blank">cancellation policy</a>.',
      how: 'What happens next: you receive the invoice with the payment details by email. Once paid, your license key follows. Until then you can use the full trial.',
      submit: 'Order with obligation to pay', sending: 'Sending …',
      thanks: 'Thank you for your order!', thanksTxt: 'Order number <b>{}</b>. We sent a confirmation to <b>{e}</b>. The invoice usually follows within one business day.',
      err: { fields: 'Please fill in your name, a valid email address and your billing address.', terms: 'Please confirm the terms of sale.', rate: 'Too many orders – please try again later.', net: 'That didn’t work. Please try again or write to hej@wunsch-fabrik.dk.' },
    },
    da: {
      pick: 'Hvilket program vil du prøve?', dlTitle: 'Prøv {} gratis', dlStart: 'Downloaden starter …', dlBtn: 'Hent til {}', other: 'Andre systemer:', otherM: 'Downloads til computeren:',
      dlFree: '14 dage med alle funktioner, uden tilmelding og uden betalingsoplysninger. Bagefter indtaster du bare en licensnøgle – dit arbejde bevares.',
      hint: { win: 'Åbn installationsfilen. Hvis Windows viser „Windows beskyttede din pc“: klik på „Flere oplysninger“ og derefter „Kør alligevel“.',
        mac: 'Åbn .dmg-filen og træk programmet til „Programmer“. Første gang: højreklik på programmet → „Åbn“ → „Åbn“.',
        linux: 'Gør filen eksekverbar (højreklik → Egenskaber → „Tillad at køre som program“) og start den.' },
      mobile: 'Programmerne kører på en computer (Windows, Mac, Linux). Åbn denne side på din computer for at hente installationsfilen.',
      soon: 'kommer snart', close: 'Luk',
      buyTitle: 'Køb {}', buyLead: 'Licens til 2 enheder, permanent, 1 års opdateringer inkluderet.',
      price: '{} € inkl. moms', name: 'For- og efternavn', email: 'E-mailadresse (til faktura og licensnøgle)', company: 'Firma (valgfrit)',
      vat: 'CVR / momsnr. (valgfrit)', address: 'Faktureringsadresse (gade, postnr., by)', country: 'Land',
      terms: 'Jeg har læst <a href="{k}" target="_blank">salgsbetingelserne</a> og <a href="{w}" target="_blank">fortrydelsesvejledningen</a>.',
      how: 'Sådan fortsætter det: Du får fakturaen med betalingsoplysningerne på e-mail. Når betalingen er modtaget, kommer din licensnøgle. Indtil da kan du bruge prøveversionen fuldt ud.',
      submit: 'Bestil med betalingspligt', sending: 'Sender …',
      thanks: 'Tak for din bestilling!', thanksTxt: 'Ordrenummer <b>{}</b>. Vi har sendt en bekræftelse til <b>{e}</b>. Fakturaen kommer som regel inden for en hverdag.',
      err: { fields: 'Udfyld venligst navn, en gyldig e-mailadresse og faktureringsadresse.', terms: 'Bekræft venligst salgsbetingelserne.', rate: 'For mange bestillinger – prøv igen senere.', net: 'Det lykkedes ikke. Prøv igen eller skriv til hej@wunsch-fabrik.dk.' },
    },
  }[lang] || null;
  const L = T || {};
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s, v) => s.replace('{}', v);

  const ua = navigator.userAgent;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) && !/Windows NT/.test(ua);
  const os = /Mac OS X|Macintosh/.test(ua) && !/iPhone|iPad/.test(ua) ? 'mac' : /Linux|X11|CrOS/.test(ua) && !/Android/.test(ua) ? 'linux' : 'win';

  // welche Installer es gibt (version.json vom Bau-Ablauf)
  let avail = null;
  const availP = fetch(DL + 'version.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((j) => { avail = j && j.files ? j.files : null; }).catch(() => {});
  const has = (f) => !!avail && f in avail;   // nur anbieten, was wirklich hochgeladen ist

  // ---- Dialog ----
  const css = `.wfd{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,9,10,.72);opacity:0;transition:opacity .2s}
.wfd.on{opacity:1}.wfd-box{position:relative;width:min(560px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#15171a;color:#ece7df;border:1px solid #2a2d31;border-radius:16px;padding:30px 28px 26px;box-shadow:0 30px 80px rgba(0,0,0,.5);font:16px/1.5 Inter,system-ui,sans-serif}
.wfd h3{margin:0 0 6px;font:400 34px/1.05 Anton,Impact,sans-serif;letter-spacing:.01em;text-transform:uppercase}.wfd p{margin:10px 0;color:#b9b3aa}.wfd .x{position:absolute;top:12px;right:14px;background:none;border:0;color:#8d8880;font-size:26px;cursor:pointer;line-height:1}
.wfd .wfb{display:block;text-align:center;margin:18px 0 8px;padding:15px 20px;border-radius:999px;background:#ff6a1a;color:#111;font-weight:700;text-decoration:none}.wfd .wfb:hover{background:#ff7d36}
.wfd .oth{font-size:14px;color:#8d8880}.wfd .oth a{color:#ece7df;margin-right:14px}.wfd .wfh{font-size:14px;background:#1c1f23;border-radius:10px;padding:10px 12px;color:#c9c3ba}
.wfd label{display:block;margin:10px 0 0;font-size:13px;color:#a39d94}.wfd input[type=text],.wfd input[type=email],.wfd textarea{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:11px 12px;background:#0f1113;border:1px solid #30343a;border-radius:9px;color:#ece7df;font:inherit}
.wfd select{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:11px 12px;background:#0f1113;border:1px solid #30343a;border-radius:9px;color:#ece7df;font:inherit}
.wfd textarea{min-height:68px;resize:vertical}.wfd .two{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.wfd .chk{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:#c9c3ba;margin-top:14px}.wfd .chk input{margin-top:4px}
.wfd .chk a,.wfd p a{color:#ff8a4c}.wfd .pr{font:400 28px Anton,Impact,sans-serif;color:#ff8a4c}.wfd .er{color:#ff7a6b;font-size:14px;min-height:1em}.wfd button.wfb{width:100%;border:0;font:inherit;font-weight:700;cursor:pointer}.wfd button.wfb:disabled{opacity:.6}
.wfd .hp{position:absolute;left:-5000px}@media(max-width:520px){.wfd .two{grid-template-columns:1fr}.wfd-box{padding:26px 18px 20px}.wfd h3{font-size:28px}}`;
  let st;
  function dialog(html) {
    if (!st) { st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }
    const d = document.createElement('div'); d.className = 'wfd'; d.setAttribute('data-lenis-prevent', ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div class="wfd-box"><button class="x" aria-label="${esc(L.close)}">×</button>${html}</div>`;
    const close = () => { d.classList.remove('on'); setTimeout(() => d.remove(), 200); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.x')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('on'));
    return d;
  }

  async function download(p, auto) {
    await Promise.race([availP, new Promise((r) => setTimeout(r, 1500))]);
    const name = NAMES[p];
    const mine = FILES[os](p);
    const ok = !mobile && has(mine);
    const others = Object.keys(FILES).filter((o) => o !== os || mobile)
      .map((o) => has(FILES[o](p)) ? `<a href="${DL + FILES[o](p)}" download>${OSN[o]}</a>` : `<span>${OSN[o]} (${esc(L.soon)})</span>`).join(' ');
    const dlg = dialog(`<h3>${esc(fmt(L.dlTitle, name))}</h3><p>${esc(L.dlFree)}</p>`
      + (mobile ? `<p class="wfh">${esc(L.mobile)}</p>`
        : ok ? `<a class="wfb" href="${DL + mine}" download>${esc(fmt(L.dlBtn, OSN[os]))}</a><p class="wfh">${esc(L.hint[os])}</p>`
          : '')
      + `<p class="oth">${esc(mobile ? L.otherM : L.other)} ${others}</p>`);
    const counted = {};
    const count = (o) => { if (!counted[o]) { counted[o] = 1; track(p, o); } };
    dlg.addEventListener('click', (e) => { const a = e.target.closest('a[download]'); if (a) count(Object.keys(FILES).find((o) => a.getAttribute('href') === DL + FILES[o](p)) || ''); });
    if (ok && auto !== false) setTimeout(() => { count(os); location.href = DL + mine; }, 350);
  }

  // Download zählen (für die Übersicht im Admin): nur Programm, System, Land und Sprache – keine IP, kein Cookie.
  const TZ = { 'Europe/Berlin': 'DE', 'Europe/Busingen': 'DE', 'Europe/Vienna': 'AT', 'Europe/Zurich': 'CH', 'Europe/Copenhagen': 'DK', 'Europe/Oslo': 'NO',
    'Europe/Stockholm': 'SE', 'Europe/Helsinki': 'FI', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE', 'Europe/Luxembourg': 'LU', 'Europe/Paris': 'FR',
    'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Madrid': 'ES', 'Europe/Lisbon': 'PT', 'Europe/Rome': 'IT', 'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ',
    'Europe/Bratislava': 'SK', 'Europe/Budapest': 'HU', 'Europe/Ljubljana': 'SI', 'Europe/Zagreb': 'HR', 'Europe/Bucharest': 'RO', 'Europe/Sofia': 'BG',
    'Europe/Athens': 'GR', 'Europe/Tallinn': 'EE', 'Europe/Riga': 'LV', 'Europe/Vilnius': 'LT', 'Europe/Malta': 'MT', 'Asia/Nicosia': 'CY', 'Europe/Vaduz': 'LI' };
  function visitorCountry() {
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* */ }
    if (TZ[tz]) return TZ[tz];
    for (const l of navigator.languages || [navigator.language || '']) { const m = /^[a-z]{2,3}-([A-Z]{2})\b/i.exec(l || ''); if (m) return m[1].toUpperCase(); }
    return '';
  }
  function track(p, o) {
    const body = JSON.stringify({ product: p, os: o, country: visitorCountry(), lang });
    try { if (navigator.sendBeacon && navigator.sendBeacon(ROOT + 'lizenz/api/dl', body)) return; } catch (e) { /* */ }
    fetch(ROOT + 'lizenz/api/dl', { method: 'POST', body, keepalive: true }).catch(() => {});
  }

  function chooser() {
    const sub = { stick: 'Stickmaschinen', fraes: 'CNC-Fräsen', laser: 'Lasergravierer' };
    const subL = { en: { stick: 'Embroidery machines', fraes: 'CNC routers', laser: 'Laser engravers' }, da: { stick: 'Broderimaskiner', fraes: 'CNC-fræsere', laser: 'Lasergravører' } }[lang] || sub;
    const col = { stick: '#8fb497', fraes: '#5b9be0', laser: '#ee7a3e' };
    const d = dialog(`<h3>${esc(L.pick)}</h3><p>${esc(L.dlFree)}</p>` + Object.keys(NAMES).map((p) =>
      `<a class="wfb" href="#" data-p="${p}" style="background:#1c1f23;color:#ece7df;text-align:left;border:1px solid #30343a;border-left:5px solid ${col[p]};border-radius:12px">${NAMES[p]} <span style="color:#8d8880;font-weight:400"> · ${esc(subL[p])}</span></a>`).join(''));
    d.querySelectorAll('[data-p]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); d.remove(); download(a.dataset.p); }));
  }

  function buy(p) {
    const name = NAMES[p];
    const legal = { k: 'kaufbedingungen.html', w: 'widerruf-kauf.html' };
    const d = dialog(`<h3>${esc(fmt(L.buyTitle, name))}</h3><div class="pr"><span data-price="${p}">${esc(priceOf(p))}</span> <span class="wf-vatnote" style="font:14px Inter,system-ui,sans-serif;color:#a39d94">${esc(vatNote(country))}</span></div><p>${esc(L.buyLead)}</p>
      <form novalidate>
        <label>${esc(L.name)}<input type="text" name="name" autocomplete="name" required></label>
        <label>${esc(L.email)}<input type="email" name="email" autocomplete="email" required></label>
        <div class="two"><label>${esc(L.company)}<input type="text" name="company" autocomplete="organization"></label>
        <label>${esc(L.vat)}<input type="text" name="vat"></label></div>
        <label>${esc(L.address)}<textarea name="address" autocomplete="street-address" required></textarea></label>
        <label>${esc(L.country)}${countrySelect(country, 'country')}</label>
        <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label class="chk"><input type="checkbox" name="terms"> <span>${L.terms.replace('{k}', legal.k).replace('{w}', legal.w)}</span></label>
        <p class="wfh">${esc(L.how)}</p>
        <div class="er"></div>
        <button class="wfb" type="submit">${esc(L.submit)}</button>
      </form>`);
    const f = d.querySelector('form'), er = d.querySelector('.er'), btn = f.querySelector('button');
    f.country.addEventListener('change', () => setCountry(f.country.value));
    setTimeout(() => f.name.focus(), 250);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(f)); v.terms = f.terms.checked; v.product = p; v.lang = lang;
      if (!v.name.trim() || !/^\S+@\S+\.\S+$/.test(v.email) || !v.address.trim()) { er.textContent = L.err.fields; return; }
      if (!v.terms) { er.textContent = L.err.terms; return; }
      er.textContent = ''; btn.disabled = true; btn.textContent = L.sending;
      try {
        const r = await fetch(ORDER_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
        const j = await r.json();
        if (!j.ok) throw new Error(j.error || 'net');
        d.querySelector('.wfd-box').innerHTML = `<button class="x" aria-label="${esc(L.close)}">×</button><h3>${esc(L.thanks)}</h3>
          <p>${fmt(L.thanksTxt, esc(j.order || '')).replace('{e}', esc(v.email))}</p><p class="wfh">${esc(L.how)}</p>
          <a class="wfb" href="#" data-dl="${p}">${esc(fmt(L.dlTitle, name))}</a>`;
        d.querySelector('[data-dl]').addEventListener('click', (ev) => { ev.preventDefault(); d.remove(); download(p); });
      } catch (err) {
        er.textContent = L.err[err.message] || L.err.net; btn.disabled = false; btn.textContent = L.submit;
      }
    });
  }

  // Kauf-/Download-Knöpfe verdrahten
  document.querySelectorAll('[data-buy],[data-download]').forEach((a) => {
    if (a.dataset.buy) {
      let url = LINKS.buy[a.dataset.buy];
      if (url) {
        // Sprache an den Stripe-Kauf übergeben: Kasse und Lizenz-E-Mail kommen dann in dieser Sprache
        if (/buy\.stripe\.com/.test(url)) url += (url.includes('?') ? '&' : '?') + 'client_reference_id=' + lang + '&locale=' + lang;
        a.href = url; a.target = '_blank'; a.rel = 'noopener';
      } else if (T) a.addEventListener('click', (e) => { e.preventDefault(); buy(a.dataset.buy); });
    } else if (T) {
      const p = a.dataset.download;
      if (NAMES[p]) { a.href = DL + FILES[os](p); a.addEventListener('click', (e) => { e.preventDefault(); download(p); }); }
      else if (p === 'all') a.addEventListener('click', (e) => { e.preventDefault(); chooser(); });
    }
  });

  // Preise im gewählten Land anzeigen + Länderauswahl unter der Preis-Überschrift
  const sub = document.querySelector('.pricing .sub');
  if (sub) {
    const box = document.createElement('p');
    box.className = 'wf-country mono';
    box.style.cssText = 'margin-top:14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px';
    box.innerHTML = `<span>${esc({ de: 'Preise für', en: 'Prices for', da: 'Priser for' }[lang] || 'Prices for')}</span>${countrySelect(country)}<span class="wf-vatnote"></span>`;
    const sel = box.querySelector('select');
    sel.style.cssText = 'padding:6px 10px;border-radius:8px;background:#0f1113;color:#ece7df;border:1px solid #30343a;font:inherit';
    sel.addEventListener('change', () => setCountry(sel.value));
    sub.after(box);
  }
  showPrices();

  // Link aus der Lizenz-E-Mail: ?download=stick öffnet direkt den Download
  const q = new URLSearchParams(location.search).get('download');
  if (q && NAMES[q] && T) setTimeout(() => download(q, false), 400);

  // Jahreszahl im Fuß
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Sprachwahl merken, damit die Startseite nicht mehr automatisch umleitet
  document.querySelectorAll('.lang a[hreflang]').forEach((a) => {
    a.addEventListener('click', () => {
      try { localStorage.setItem('wf-lang', a.getAttribute('hreflang')); } catch (e) { /* Speicher gesperrt – egal */ }
    });
  });
})();
