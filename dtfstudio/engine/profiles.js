/* DTFStudio – Druckerprofile. Neue Drucker = neuer Eintrag (oder JSON-Datei im Ordner data/profiles).
   Werte für den XP-15000 nach der öffentlichen Gutenprint-Beschreibung (model_132, inks claria_xp).
   Kanal-Codes für ESC i: K 0x00, M 0x01, C 0x02, Y 0x04, Rot 0x07, Grau 0x10.
   offset360 = senkrechter Versatz der Düsenreihe in 1/360" (vom Treiber ausgeglichen). */
(function (root) {
  'use strict';

  const XP15000 = {
    id: 'epson-xp15000',
    name: 'XP-15000 (DTF-Umbau)',
    note: 'auch XP-15010 / XP-15080',
    driver: 'escp2',
    maxWidthPt: 936,                // 13" = 330,2 mm
    maxWidthMm: 329,
    marginMm: { left: 3, right: 3 },
    unitScale: 5760,
    resolutionScale: 14400,
    initialVerticalOffset: -15,     // 1/360"
    head: { nozzles: 180, nozzleSepBase: 2, baseSep: 360 },
    paperPath: { rear: [1, 0], front: [1, 1] },
    sendMediaInfo: true,
    // Physische Tintenschächte → Rolle nach dem Umbau (änderbar in den Einstellungen)
    slots: [
      { slot: 'K',  label: 'Schwarz', code: 0x00, offset360: 0, use: 'K' },
      { slot: 'C',  label: 'Cyan',    code: 0x02, offset360: 2, use: 'C' },
      { slot: 'M',  label: 'Magenta', code: 0x01, offset360: 1, use: 'M' },
      { slot: 'Y',  label: 'Gelb',    code: 0x04, offset360: 0, use: 'Y' },
      { slot: 'R',  label: 'Rot',     code: 0x07, offset360: 1, use: 'W' },
      { slot: 'GY', label: 'Grau',    code: 0x10, offset360: 2, use: 'W' },
    ],
    modes: [
      { id: '720',       label: '720 × 720 dpi – Schnell',          hres: 720,  vres: 720,  headXdpi: 720, dotMode: 0x12, vpasses: 1, inkLimit: 1.0, whiteLimit: 1.0, dropVol: [0.13, 0.44, 1] },
      { id: '1440x720',  label: '1440 × 720 dpi – Standard',        hres: 1440, vres: 720,  headXdpi: 720, dotMode: 0x12, vpasses: 1, inkLimit: 0.75, whiteLimit: 0.9, dropVol: [0.13, 0.44, 1] },
      { id: '1440',      label: '1440 × 1440 dpi – Qualität (experimentell)', hres: 1440, vres: 1440, headXdpi: 720, dotMode: 0x13, vpasses: 1, inkLimit: 0.4, whiteLimit: 0.5, dropVol: [0.13, 0.44, 1] },
      { id: '1440hq',    label: '1440 × 1440 dpi – Fein (experimentell)', hres: 1440, vres: 1440, headXdpi: 720, dotMode: 0x13, vpasses: 2, inkLimit: 0.4, whiteLimit: 0.5, dropVol: [0.13, 0.44, 1] },
    ],
    defaultMode: '1440x720',
    // Tropfenvolumen in Pikoliter für die Kostenrechnung (Schätzwerte, kalibrierbar)
    dropPl: [1.5, 4, 9],
  };
  // Vorlauf: erst ab hier ist jede Zeile voll gewebt (Düsenkopf-Länge + Reihenversatz), in mm
  XP15000.leadMm = ((XP15000.head.nozzles - 1) * XP15000.head.nozzleSepBase + 2) / XP15000.head.baseSep * 25.4;

  const PROFILES = [XP15000];
  const byId = (id) => PROFILES.find((p) => p.id === id) || PROFILES[0];

  /* Kanalliste für den RIP aus den Schacht-Rollen */
  function channelsFor(profile, slotUse) {
    const list = [];
    for (const s of profile.slots) {
      const use = (slotUse && slotUse[s.slot]) || s.use;
      if (use === 'off') continue;
      list.push({ slot: s.slot, code: s.code, offset360: s.offset360, use, role: use === 'W' ? 'white' : 'color' });
    }
    return list;
  }

  const api = { PROFILES, byId, channelsFor, XP15000 };
  root.DTF = root.DTF || {}; root.DTF.profiles = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
