# Prüfwerkzeuge Satin-Buchstaben (nur Entwicklung)
- `node bc.js out.png "ABC" [Schrift] [HöheMM] [s]` – Alphabet in Satinsäulen zerlegen (s = Stiche zeichnen). Zellgröße: `CELL=600`.
- `node bcz.js out.png json:logo.rings.json x 25 [s]` – Logo-Konturen (aus der App) je Buchstabe prüfen, druckt IoU, Breiten, Schnitte.
- `node vilb2.js out.png` – echter App-Lauf (Auto-Digitalisieren) auf vilhi.png, gestickte Vorschau.
Komponenten in logo.rings.json (nach Entdoppeln): 0 S, 1 B, 2 Æ, 3 L, 4 I, 5 K, 6 V, 7 C, danach SINCE 1231.

## Messung gegen Handarbeit
- `node vergleich.js <stickfont-id> "<Schrift>" [Zeichen] [bild.png]` – digitalisiert jede Glyphe der normalen Schrift
  automatisch und vergleicht mit der handdigitalisierten Stickschrift derselben Schrift: Anteil der Fläche, in der die
  Stichrichtung höchstens 20° abweicht, mittlere Abweichung, Säulenzahl (Auto/Hand), Formtreue.
- Paare: `pacificlo "SS Pacifico"` (Schreibschrift), `dejavufont "DejaVu Serif"` (Druckschrift).
- Stand 22.12.: Schreibschrift 54,5 %, Druckschrift 65,6 % (vorher 55,0 / 60,9).
  Größte Baustelle: dicke runde Schreibschrift-Zeichen (8, 9, 6, 3, e) – geschlossene Schleifen fehlen.
