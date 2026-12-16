/* Sicherheitshinweise und Haftung – für StickStudio, FräsStudio und LaserStudio gleich (Quelle: desktop/safety.js,
   wird in jeden Programmordner als js/safety.js kopiert).
   WFSafety.ensure()  → vor dem ersten Maschinenlauf: Fenster mit allen Hinweisen, Haken „gelesen“ ist Pflicht,
                        „Nicht mehr anzeigen“ wahlweise. Jede Bestätigung wird lokal und auf dem Lizenzserver protokolliert.
   WFSafety.show()    → Hinweise und lokales Protokoll jederzeit ansehen.
   Ändert sich der Text (TEXT_VERSION), erscheint das Fenster wieder – auch bei „Nicht mehr anzeigen“. */
(function () {
  'use strict';
  const TEXT_VERSION = '2026-12-11';
  const SERVER = 'https://www.wunsch-fabrik.dk/software/lizenz';
  const NAMES = { stick: 'StickStudio', fraes: 'FräsStudio', laser: 'LaserStudio' };
  const KEY = 'wf-safety';

  const T = {
    de: {
      title: 'Sicherheitshinweise und Haftung',
      lead: 'Bitte vor dem ersten Maschinenlauf vollständig lesen.',
      common: [
        ['Du bist verantwortlich für die Maschine', 'Das Programm berechnet die Bahnen aus deinen Eingaben. Ob Maschine, Werkzeug, Material und alle Einstellungen dazu passen, musst du vor jedem Lauf selbst prüfen – das kann keine Software für dich übernehmen.'],
        ['Vorschau prüfen', 'Sieh dir vor jedem Lauf die Vorschau bzw. Simulation an. Prüfe Nullpunkt, Größe, Position und Laufzeit. Im Zweifel erst mit einem Probestück oder ohne Werkzeug/Leistung testen.'],
        ['Nie unbeaufsichtigt', 'Bleib während des ganzen Laufs bei der Maschine. Der Not-Aus bzw. Netzschalter muss jederzeit erreichbar sein.'],
        ['Herstellerangaben gehen vor', 'Beachte die Bedienungsanleitung und die Sicherheitsvorschriften deiner Maschine. Das Programm ersetzt keine Schutzeinrichtung (Gehäuse, Abdeckung, Endschalter, Not-Aus).'],
        ['Kinder und Tiere fernhalten', 'Die Maschine nur von eingewiesenen Personen bedienen lassen.'],
      ],
      laser: [
        ['Augen schützen', 'Laserstrahlung kann sofort und dauerhaft die Augen schädigen – auch reflektiertes oder gestreutes Licht. Immer eine zur Wellenlänge passende Laserschutzbrille tragen, auch Zuschauer.'],
        ['Brandgefahr', 'Material kann sich entzünden. Feuerlöscher (CO₂ oder passend) griffbereit halten, Luftunterstützung nutzen, brennbare Reste regelmäßig entfernen.'],
        ['Rauch und Dämpfe', 'Nur mit Absaugung oder guter Lüftung arbeiten. Kein PVC, Vinyl, Kunstleder mit Chlor, PTFE/Teflon oder unbekannte Kunststoffe lasern – dabei entstehen giftige und ätzende Gase.'],
        ['Leistung und Fokus', 'Leistung, Geschwindigkeit und Fokus mit einem Materialtest ermitteln. Rahmen fahren, bevor du startest.'],
      ],
      fraes: [
        ['Rotierendes Werkzeug', 'Fräser sind scharf und drehen schnell. Hände, Haare, Kleidung und Schmuck fernhalten, nie in die laufende Spindel greifen.'],
        ['Werkstück sicher spannen', 'Werkstück fest einspannen, Spannmittel außerhalb der Fräsbahnen. Lose Teile können weggeschleudert werden.'],
        ['Werkzeug und Drehzahl', 'Werkzeug, Drehzahl, Vorschub und Zustellung müssen zum Material passen. Werkzeuglänge und Z-Nullpunkt vor jedem Lauf prüfen.'],
        ['Augen, Ohren, Staub', 'Schutzbrille und Gehörschutz tragen, Absaugung verwenden. Holz- und Kunststoffstaub kann gesundheitsschädlich und brennbar sein.'],
      ],
      stick: [
        ['Nadel und bewegte Teile', 'Während des Stickens nicht in den Nadelbereich oder unter den Rahmen greifen. Rahmen und Stoff fest einspannen.'],
        ['Datei prüfen', 'Prüfe Größe, Rahmen, Farben und Stichzahl in der Vorschau, bevor du die Datei an die Maschine gibst. Im Zweifel erst ein Probestück sticken.'],
      ],
      liab: ['Haftung', 'Für Schäden durch falsche Maschinen-, Werkzeug- oder Materialeinstellungen, Bedienfehler, ungeeignetes Material oder fehlende Aufsicht und Schutzmaßnahmen haftet Wunsch-Fabrik.dk nicht, soweit gesetzlich zulässig. Die gesetzliche Haftung bei Vorsatz, grober Fahrlässigkeit, Verletzung von Leben, Körper und Gesundheit sowie nach dem Produkthaftungsrecht bleibt unberührt. Es gelten die Kaufbedingungen (§ 9).'],
      log: 'Deine Bestätigung wird mit Datum, Uhrzeit, Programmversion und Lizenz- bzw. Gerätekennung gespeichert – auf diesem Gerät und bei Wunsch-Fabrik.dk.',
      check: 'Ich habe die Sicherheitshinweise gelesen und verstanden und befolge sie. Ich bin für die Einstellungen und den sicheren Betrieb meiner Maschine verantwortlich.',
      again: 'Nicht mehr anzeigen (erscheint wieder, wenn sich die Hinweise ändern)',
      ok: 'Bestätigen', cancel: 'Abbrechen', close: 'Schließen', need: 'Bitte zuerst den Haken setzen.',
      hist: 'Protokoll auf diesem Gerät', none: 'Noch keine Bestätigung.', sent: 'an Server übertragen', notSent: 'noch nicht übertragen',
    },
    en: {
      title: 'Safety notes and liability',
      lead: 'Please read everything before running your machine for the first time.',
      common: [
        ['You are responsible for the machine', 'The program calculates paths from your input. You must check before every run that machine, tool, material and all settings fit together – no software can do that for you.'],
        ['Check the preview', 'Look at the preview or simulation before every run. Check origin, size, position and run time. If in doubt, test with a scrap piece or without tool/power first.'],
        ['Never unattended', 'Stay with the machine for the whole run. The emergency stop or power switch must be within reach at all times.'],
        ['Manufacturer’s instructions come first', 'Follow the manual and safety rules of your machine. The program does not replace any safety device (enclosure, cover, limit switches, emergency stop).'],
        ['Keep children and pets away', 'Only trained persons may operate the machine.'],
      ],
      laser: [
        ['Protect your eyes', 'Laser radiation can damage eyes instantly and permanently – including reflected or scattered light. Always wear laser safety glasses for your wavelength, spectators too.'],
        ['Fire hazard', 'Material can catch fire. Keep a fire extinguisher (CO₂ or suitable) at hand, use air assist, remove flammable debris regularly.'],
        ['Smoke and fumes', 'Only work with extraction or good ventilation. Never laser PVC, vinyl, chlorinated faux leather, PTFE/Teflon or unknown plastics – they release toxic, corrosive gases.'],
        ['Power and focus', 'Find power, speed and focus with a material test. Run the frame before you start.'],
      ],
      fraes: [
        ['Rotating tool', 'Router bits are sharp and spin fast. Keep hands, hair, clothing and jewellery away, never reach into the running spindle.'],
        ['Clamp the workpiece', 'Clamp the workpiece firmly, clamps outside the toolpaths. Loose parts can be thrown.'],
        ['Tool and speed', 'Tool, spindle speed, feed and depth of cut must suit the material. Check tool length and Z zero before every run.'],
        ['Eyes, ears, dust', 'Wear safety glasses and hearing protection, use dust extraction. Wood and plastic dust can be harmful and flammable.'],
      ],
      stick: [
        ['Needle and moving parts', 'Do not reach into the needle area or under the hoop while stitching. Hoop the fabric firmly.'],
        ['Check the file', 'Check size, hoop, colours and stitch count in the preview before sending the file to the machine. If in doubt, stitch a test piece first.'],
      ],
      liab: ['Liability', 'Wunsch-Fabrik.dk is not liable for damage caused by wrong machine, tool or material settings, operating errors, unsuitable material or missing supervision and protective measures, as far as permitted by law. Statutory liability for intent, gross negligence, injury to life, body or health and under product liability law remains unaffected. The terms of sale (§ 9) apply.'],
      log: 'Your confirmation is stored with date, time, program version and license or device ID – on this device and at Wunsch-Fabrik.dk.',
      check: 'I have read and understood the safety notes and will follow them. I am responsible for the settings and the safe operation of my machine.',
      again: 'Don’t show again (shown again if the notes change)',
      ok: 'Confirm', cancel: 'Cancel', close: 'Close', need: 'Please tick the box first.',
      hist: 'Log on this device', none: 'No confirmation yet.', sent: 'sent to server', notSent: 'not sent yet',
    },
    da: {
      title: 'Sikkerhedsanvisninger og ansvar',
      lead: 'Læs venligst det hele, før maskinen kører første gang.',
      common: [
        ['Du har ansvaret for maskinen', 'Programmet beregner banerne ud fra dine indtastninger. Du skal selv kontrollere før hver kørsel, at maskine, værktøj, materiale og alle indstillinger passer sammen – det kan intet program gøre for dig.'],
        ['Kontrollér forhåndsvisningen', 'Se forhåndsvisningen eller simuleringen før hver kørsel. Kontrollér nulpunkt, størrelse, placering og køretid. Test i tvivlstilfælde først på et prøvestykke eller uden værktøj/effekt.'],
        ['Aldrig uden opsyn', 'Bliv ved maskinen under hele kørslen. Nødstop eller afbryder skal altid være inden for rækkevidde.'],
        ['Producentens anvisninger går forud', 'Følg maskinens brugsanvisning og sikkerhedsregler. Programmet erstatter ikke sikkerhedsudstyr (kabinet, afdækning, endestop, nødstop).'],
        ['Hold børn og dyr væk', 'Kun instruerede personer må betjene maskinen.'],
      ],
      laser: [
        ['Beskyt øjnene', 'Laserstråling kan skade øjnene øjeblikkeligt og varigt – også reflekteret eller spredt lys. Bær altid laserbeskyttelsesbriller til din bølgelængde, også tilskuere.'],
        ['Brandfare', 'Materialet kan antændes. Hav en ildslukker (CO₂ eller egnet) klar, brug luftassistance, fjern brændbare rester jævnligt.'],
        ['Røg og dampe', 'Arbejd kun med udsugning eller god ventilation. Lasér aldrig PVC, vinyl, kunstlæder med klor, PTFE/teflon eller ukendt plast – der dannes giftige og ætsende gasser.'],
        ['Effekt og fokus', 'Find effekt, hastighed og fokus med en materialetest. Kør rammen, før du starter.'],
      ],
      fraes: [
        ['Roterende værktøj', 'Fræsere er skarpe og drejer hurtigt. Hold hænder, hår, tøj og smykker væk, grib aldrig ind i den kørende spindel.'],
        ['Spænd emnet fast', 'Spænd emnet godt fast, spændejern uden for fræsebanerne. Løse dele kan slynges væk.'],
        ['Værktøj og omdrejninger', 'Værktøj, omdrejninger, tilspænding og skæredybde skal passe til materialet. Kontrollér værktøjslængde og Z-nulpunkt før hver kørsel.'],
        ['Øjne, ører, støv', 'Bær sikkerhedsbriller og høreværn, brug udsugning. Træ- og plaststøv kan være sundhedsskadeligt og brændbart.'],
      ],
      stick: [
        ['Nål og bevægelige dele', 'Grib ikke ind i nåleområdet eller under rammen under broderingen. Spænd stoffet godt fast i rammen.'],
        ['Kontrollér filen', 'Kontrollér størrelse, ramme, farver og antal sting i forhåndsvisningen, før filen gives til maskinen. Brodér i tvivlstilfælde først et prøvestykke.'],
      ],
      liab: ['Ansvar', 'Wunsch-Fabrik.dk hæfter ikke for skader som følge af forkerte maskin-, værktøjs- eller materialeindstillinger, betjeningsfejl, uegnet materiale eller manglende opsyn og beskyttelse, i det omfang loven tillader det. Det lovbestemte ansvar ved forsæt, grov uagtsomhed, skade på liv, legeme og helbred samt efter produktansvarsreglerne berøres ikke. Salgsbetingelserne (§ 9) gælder.'],
      log: 'Din bekræftelse gemmes med dato, klokkeslæt, programversion og licens- eller enhedsnøgle – på denne enhed og hos Wunsch-Fabrik.dk.',
      check: 'Jeg har læst og forstået sikkerhedsanvisningerne og følger dem. Jeg har ansvaret for indstillingerne og den sikre drift af min maskine.',
      again: 'Vis ikke igen (vises igen, hvis anvisningerne ændres)',
      ok: 'Bekræft', cancel: 'Annuller', close: 'Luk', need: 'Sæt venligst flueben først.',
      hist: 'Protokol på denne enhed', none: 'Ingen bekræftelse endnu.', sent: 'sendt til server', notSent: 'ikke sendt endnu',
    },
  };

  const product = () => {
    const p = (document.documentElement.dataset.wfProduct || '').toLowerCase();
    if (NAMES[p]) return p;
    const t = document.title.toLowerCase();
    return t.includes('laser') ? 'laser' : (t.includes('fräs') || t.includes('fraes')) ? 'fraes' : 'stick';
  };
  const lang = () => { const l = (document.documentElement.lang || 'de').slice(0, 2); return T[l] ? l : 'de'; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* Speicher gesperrt */ } };
  function installId() {
    const d = load();
    if (!d.install) { d.install = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); save(d); }
    return d.install;
  }

  async function info() {
    try { if (window.desktop && window.desktop.license) return await window.desktop.license.info(); } catch (e) { /* Browser-Version */ }
    return {};
  }

  /** Bestätigung an den Lizenzserver schicken; was nicht ankommt, wird beim nächsten Mal nachgeschickt */
  async function flush() {
    const d = load(); const open = (d.log || []).filter((x) => !x.sent);
    if (!open.length) return;
    for (const x of open) {
      try {
        const r = await fetch(SERVER + '/api/license/ack', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(x) });
        const j = await r.json();
        if (j && j.ok) { x.sent = true; x.id = j.id; }
      } catch (e) { return; }   // offline: später erneut
    }
    const cur = load(); cur.log = (cur.log || []).map((y) => (open.find((x) => x.at === y.at) || y)); save(cur);
  }

  function html(p, L, withForm) {
    const sec = (list) => list.map(([h, t]) => `<div class="wfs-i"><b>${esc(h)}</b><span>${esc(t)}</span></div>`).join('');
    return `<div class="wfs-b" role="dialog" aria-modal="true" aria-labelledby="wfs-h">
      <h2 id="wfs-h">⚠ ${esc(L.title)} – ${NAMES[p]}</h2><p class="wfs-l">${esc(L.lead)}</p>
      <div class="wfs-s">${sec(L[p])}${sec(L.common)}<div class="wfs-i wfs-h"><b>${esc(L.liab[0])}</b><span>${esc(L.liab[1])}</span></div>
      <p class="wfs-n">${esc(L.log)}</p></div>
      ${withForm ? `<label class="wfs-c"><input type="checkbox" class="wfs-ok"> <span>${esc(L.check)}</span></label>
      <label class="wfs-c wfs-m"><input type="checkbox" class="wfs-again"> <span>${esc(L.again)}</span></label><div class="wfs-e"></div>` : `<details class="wfs-p"><summary>${esc(L.hist)}</summary>${histHtml(L)}</details>`}
      <div class="wfs-f">${withForm ? `<button class="wfs-x">${esc(L.cancel)}</button><button class="wfs-y">${esc(L.ok)}</button>` : `<button class="wfs-y">${esc(L.close)}</button>`}</div></div>`;
  }
  function histHtml(L) {
    const log = (load().log || []).slice().reverse();
    if (!log.length) return `<p class="wfs-n">${esc(L.none)}</p>`;
    return '<ul>' + log.map((x) => `<li>${esc(new Date(x.at).toLocaleString())} · ${esc(NAMES[x.product] || x.product)} ${esc(x.version || '')} · ${esc(x.textVersion)}${x.dontShow ? ' · ✓' : ''} · <i>${esc(x.sent ? L.sent : L.notSent)}</i></li>`).join('') + '</ul>';
  }
  const CSS = `.wfs{position:fixed;inset:0;z-index:2147483000;background:rgba(10,11,13,.72);display:flex;align-items:center;justify-content:center;padding:16px;font:14px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}
.wfs-b{width:min(720px,100%);max-height:calc(100vh - 32px);display:flex;flex-direction:column;background:#17191c;color:#ece8e1;border:1px solid #33373d;border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.55);padding:22px 24px 18px}
.wfs h2{margin:0 0 4px;font-size:20px;color:#ffb35c}.wfs-l{margin:0 0 12px;color:#a9a399}.wfs-s{overflow:auto;padding-right:6px;flex:1;min-height:120px;border-top:1px solid #2b2f34;border-bottom:1px solid #2b2f34;padding-top:6px}
.wfs-i{display:grid;grid-template-columns:200px 1fr;gap:12px;padding:8px 0;border-bottom:1px dashed #2b2f34}.wfs-i b{color:#fff}.wfs-i span{color:#cfc9bf}.wfs-h b{color:#ffb35c}
.wfs-n{color:#8f8a82;font-size:12.5px;margin:10px 0}.wfs-c{display:flex;gap:10px;align-items:flex-start;margin-top:12px;cursor:pointer}.wfs-c input{margin-top:3px;width:17px;height:17px;flex:none}.wfs-m{color:#a9a399;font-size:13px;margin-top:8px}
.wfs-e{color:#ff8070;min-height:18px;font-size:13px;margin-top:6px}.wfs-f{display:flex;justify-content:flex-end;gap:10px;margin-top:10px}.wfs-f button{font:inherit;padding:9px 18px;border-radius:9px;border:1px solid #3a3f45;background:#23262a;color:#ece8e1;cursor:pointer}
.wfs-f .wfs-y{background:#ff7a1a;border-color:#ff7a1a;color:#111;font-weight:700}.wfs-p{margin-top:10px;color:#cfc9bf}.wfs-p ul{margin:6px 0 0;padding-left:18px;max-height:150px;overflow:auto;font-size:12.5px}
@media(max-width:600px){.wfs-i{grid-template-columns:1fr;gap:2px}}`;
  function open(inner) {
    if (!document.getElementById('wfs-css')) { const s = document.createElement('style'); s.id = 'wfs-css'; s.textContent = CSS; document.head.appendChild(s); }
    const d = document.createElement('div'); d.className = 'wfs'; d.innerHTML = inner; document.body.appendChild(d);
    return d;
  }

  let pending = null, sessionOk = false;   // ohne „nicht mehr anzeigen“: bis zum nächsten Programmstart gültig
  const WFSafety = {
    TEXT_VERSION,
    /** true, wenn die aktuelle Fassung bestätigt und „nicht mehr anzeigen“ gewählt wurde */
    accepted() { const d = load(); return sessionOk || d.skip === TEXT_VERSION; },
    /** Vor einem Maschinenlauf aufrufen: zeigt das Fenster, wenn nötig. Ergebnis true = darf starten. */
    ensure() {
      flush();
      if (WFSafety.accepted()) return Promise.resolve(true);
      if (pending) return pending;
      const p = product(), L = T[lang()];
      pending = new Promise((resolve) => {
        const d = open(html(p, L, true));
        const done = (v) => { d.remove(); pending = null; resolve(v); };
        d.querySelector('.wfs-x').onclick = () => done(false);
        d.querySelector('.wfs-y').onclick = async () => {
          if (!d.querySelector('.wfs-ok').checked) { d.querySelector('.wfs-e').textContent = L.need; return; }
          const again = d.querySelector('.wfs-again').checked;
          const inf = await info();
          const entry = { at: Date.now(), product: p, version: inf.version || (window.APP_VERSION || ''), textVersion: TEXT_VERSION, lang: lang(),
            key: inf.key || '', machine: inf.machine || '', install: installId(), status: inf.status || (window.desktop ? '' : 'web'), dontShow: again };
          const s = load(); s.log = (s.log || []).concat(entry).slice(-200); if (again) s.skip = TEXT_VERSION; else delete s.skip; save(s);
          sessionOk = true; flush();
          done(true);
        };
        d.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(false); });
        setTimeout(() => { const b = d.querySelector('.wfs-ok'); b && b.focus(); }, 50);
      });
      return pending;
    },
    /** Hinweise und Protokoll ansehen (ohne Bestätigung) */
    show() {
      const d = open(html(product(), T[lang()], false));
      d.querySelector('.wfs-y').onclick = () => d.remove();
      d.addEventListener('click', (e) => { if (e.target === d) d.remove(); });
    },
  };
  window.WFSafety = WFSafety;
  // nicht übertragene Bestätigungen beim Start nachschicken
  setTimeout(flush, 4000);
})();
