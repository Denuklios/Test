# Prüfwerkzeuge Satin-Buchstaben (nur Entwicklung)
- `node bc.js out.png "ABC" [Schrift] [HöheMM] [s]` – Alphabet in Satinsäulen zerlegen (s = Stiche zeichnen). Zellgröße: `CELL=600`.
- `node bcz.js out.png json:logo.rings.json x 25 [s]` – Logo-Konturen (aus der App) je Buchstabe prüfen, druckt IoU, Breiten, Schnitte.
- `node vilb2.js out.png` – echter App-Lauf (Auto-Digitalisieren) auf vilhi.png, gestickte Vorschau.
Komponenten in logo.rings.json (nach Entdoppeln): 0 S, 1 B, 2 Æ, 3 L, 4 I, 5 K, 6 V, 7 C, danach SINCE 1231.
