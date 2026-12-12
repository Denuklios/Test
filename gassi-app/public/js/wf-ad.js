// Eigenwerbung der Wunsch-Fabrik (Betreiberin der App).
// Bewusst ohne Werbenetzwerk, ohne Tracking und ohne Klickzählung: nur ein normaler Link zur Website.

export const WF_URL = 'https://www.wunsch-fabrik.dk/';

const ADS = {
  de: [
    { h: 'Dein Hund auf dem Hoodie?', p: 'Die Wunsch-Fabrik bestickt und bedruckt Halstücher, Leinen-Taschen, Hoodies und mehr mit dem Namen oder Foto deines Hundes.', b: 'Zur Wunsch-Fabrik' },
    { h: 'Gassi im Partnerlook', p: 'Halstuch für den Hund, Mütze für dich: individuell bestickt in der Wunsch-Fabrik in Vilsbæk bei Padborg.', b: 'Ideen ansehen' },
    { h: 'Ein Geschenk für Hundefreunde', p: 'Napf-Unterlage mit Lasergravur, Kissen mit Pfotenabdruck oder Jacke mit Hundename: die Wunsch-Fabrik macht es möglich.', b: 'Jetzt stöbern' },
  ],
  da: [
    { h: 'Din hund på hoodien?', p: 'Wunsch-Fabrik broderer og trykker halstørklæder, poser, hoodies og meget mere med din hunds navn eller billede.', b: 'Til Wunsch-Fabrik' },
    { h: 'Gåtur i makkerlook', p: 'Halstørklæde til hunden, hue til dig: individuelt broderet hos Wunsch-Fabrik i Vilsbæk ved Padborg.', b: 'Se idéer' },
    { h: 'En gave til hundevenner', p: 'Laser-graveret skålunderlag, pude med poteaftryk eller jakke med hundens navn: Wunsch-Fabrik gør det muligt.', b: 'Kig nærmere' },
  ],
  en: [
    { h: 'Your dog on a hoodie?', p: 'Wunsch-Fabrik embroiders and prints bandanas, treat bags, hoodies and more with your dog’s name or photo.', b: 'Visit Wunsch-Fabrik' },
    { h: 'Matching walk outfits', p: 'A bandana for the dog, a beanie for you: custom embroidered by Wunsch-Fabrik in Vilsbæk near Padborg.', b: 'See ideas' },
    { h: 'A gift for dog lovers', p: 'Laser-engraved bowl mat, paw-print cushion or a jacket with your dog’s name: Wunsch-Fabrik makes it happen.', b: 'Have a look' },
  ],
};

const LABEL = { de: 'Von den Machern der App', da: 'Fra holdet bag appen', en: 'From the makers of this app' };

let turn = Math.floor(Math.random() * 3);

/** HTML einer kleinen Werbekarte. Jeder Aufruf zeigt die nächste Variante. */
export function wfAdHtml(lang) {
  const list = ADS[lang] || ADS.de;
  const a = list[turn++ % list.length];
  return `<aside class="wf-ad" data-no-i18n>
    <img src="img/wf-logo.png" alt="" width="58" height="32">
    <div class="wf-ad-text">
      <span class="wf-ad-label">${LABEL[lang] || LABEL.de}</span>
      <b>${a.h}</b>
      <p>${a.p}</p>
      <a href="${WF_URL}" target="_blank" rel="noopener">${a.b} ›</a>
    </div>
  </aside>`;
}
