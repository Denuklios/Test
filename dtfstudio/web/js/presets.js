/* DTFStudio – Folien-/Medien-Voreinstellungen (Startwerte aus der Recherche, mit Testdruck anpassen). */
'use strict';
const MEDIA_PRESETS = [
  { id: 'hot-std', name: 'Hot-Peel-Folie – Standard', mode: '1440x720', white: { amount: 100, chokeMm: 0.15 }, color: { tac: 2.4, colorLimit: 1 },
    hint: 'Pulver gleichmäßig auftragen, Aushärten 110–120 °C ca. 2–3 min. Pressen Baumwolle 150–165 °C, 10–15 s, heiß abziehen.' },
  { id: 'hot-hq', name: 'Hot-Peel-Folie – Qualität', mode: '1440', white: { amount: 100, chokeMm: 0.15 }, color: { tac: 2.4, colorLimit: 1 },
    hint: 'Für feine Details und Verläufe. Langsamer, deckt Weiß am besten.' },
  { id: 'cold', name: 'Cold-Peel-Folie matt', mode: '1440x720', white: { amount: 110, chokeMm: 0.2 }, color: { tac: 2.6, colorLimit: 1 },
    hint: 'Nach dem Pressen vollständig abkühlen lassen, dann abziehen. Ergibt matte Oberfläche.' },
  { id: 'poly', name: 'Polyester / Sportware', mode: '1440x720', white: { amount: 120, chokeMm: 0.2 }, color: { tac: 2.4, colorLimit: 0.95 },
    hint: 'Niedrige Presstemperatur ca. 130–140 °C, 10–12 s. Mehr Weiß gegen Farbmigration.' },
  { id: 'fast', name: 'Schnelldruck (Entwurf)', mode: '720', white: { amount: 90, chokeMm: 0.15 }, color: { tac: 2.2, colorLimit: 0.9 },
    hint: 'Für Testdrucke und große Flächen. Sichtbar körniger.' },
];
