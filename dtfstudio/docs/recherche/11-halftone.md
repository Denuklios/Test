# 11 – Rasterung (Halftoning) für den DTF-RIP (XP-15000, 3 Tropfengrößen, 2 Bit/Pixel)

## 1. Ausgangslage und Datenmenge
A3 (297x420 mm) bei 1440x1440 dpi ergibt etwa 16 840 x 23 800 px, also rund 400 Mpx pro Kanal. Bei 6 Kanälen (CMYK + 2x Weiß oder CMYK+LC/LM, je nach Belegung) sind das rund 2,4 Milliarden Pixelentscheidungen. Als 16-Bit-Ebenen wären das 4,8 GB. Daraus folgt: **in Bändern streamen** (z. B. 128–512 Zeilen). Ein Band wird farbgewandelt, gerastert, auf 2 Bit gepackt und weitergereicht, nie die ganze Seite als Kontone im Speicher halten. Ausgabe: 2 Bit/Pixel (00 = kein Tropfen, 01 = S, 10 = M, 11 = L), gepackt 4 px pro Byte. Für A3 x 6 Kanäle sind das rund 600 MB, ebenfalls bandweise.

## 2. Verfahren im Überblick
**Fehlerdiffusion (ED)**
- *Floyd–Steinberg* (7,3,5,1/16): schnell, aber Wurm-Artefakte in Lichtern und Mustern bei 1/2 und 1/3 Deckung.
- *Jarvis-Judice-Ninke* (12 Nachbarn /48) und *Stucki* (/42): glatter, aber etwa dreimal so viele Operationen und grobere Struktur.
- *Serpentin* (Laufrichtung abwechselnd pro Zeile) entfernt die Richtungs-Würmer weitgehend und kostet nichts. Immer verwenden.
- *Ostromoukhov (2001)*: FS-ähnlicher 3-Nachbar-Kern mit Koeffizienten, die vom Eingangswert abhängen (Tabelle mit 256 Einträgen). Fast so schnell wie FS, mit nahezu Blue-Noise-Qualität. *Zhou-Fang (2003)* ergänzt Schwellwert-Modulation und wird für Inkjet sehr empfohlen.
- Nachteil von ED: die Berechnung ist pro Kanal von Zeile zu Zeile seriell (Parallelität nur über Kanäle oder per Wavefront). Die Fehler wandern über Bandgrenzen, also muss der Fehlerpuffer zwischen Bändern erhalten bleiben. ED reagiert empfindlich auf Tropfenzuwachs (Dot Gain).

**Schwellwertmasken (geordnetes Dithering mit Blue Noise)**
- *Void-and-Cluster* (Ulichney 1993): eine Gauß-gefilterte Energiefunktion (Sigma ca. 1,5) liefert iterativ „größte Lücke“ und „dichtesten Cluster“. Daraus entsteht eine Rangmatrix (z. B. 256x256, jeder Wert 0..65535 genau einmal). Erzeugung einmalig offline (Sekunden bis Minuten), Auslieferung als Binärdatei mit 128 KB.
- Vorteile: pro Pixel nur Vergleiche, keine Datenabhängigkeit, also beliebig parallel (Bänder, Kacheln, Worker), deterministisch, nahtlos kachelbar. Qualität für Inkjet bei 1440 dpi praktisch gleichwertig mit ED, oft sogar robuster, weil das Muster stabil ist und sich kalibrieren lässt.
- Nachteil: leichte Periodizität bei großen, flachen Flächen. Mit einer 256er-Maske bei 1440 dpi (4,5 mm Periode) ist das kaum sichtbar.

**Mehrstufige Rasterung mit 3 Tropfengrößen**
- Gutenprint (dither-main.c, dither-*.c) teilt den Tonwertbereich in Segmente auf. In jedem Segment wird zwischen zwei „Dot-Typen“ (z. B. S→M, M→L) gerastert. Wichtig ist der Hinweis, für die Entscheidung „Punkt ja/nein“ und „welche Größe“ **verschiedene Matrizen** zu nutzen, damit die beiden Entscheidungen nicht korrelieren. Die Algorithmen dort: *Adaptive Hybrid* (ED in Mitteltönen, Matrix in Lichtern; laut Doku der beste Allrounder), *Hybrid/Random ED* (Schwelle per Matrix bzw. Zufall gestört), *EvenTone/UniTone* (Raph Levien, ED mit Abstandsfunktion für gleichmäßig verteilte Lichterpunkte; experimentell, fällt bei Seitenverhältnis > 2 auf Adaptive Hybrid zurück).
- In Literatur und Patenten gibt es zwei Muster: (a) ein Schwellwert-Array pro Tropfengröße oder (b) **eine** Blue-Noise-Maske, deren *kumulative* Tropfenmuster Blue Noise bleiben („Stacking“: L belegt die niedrigsten Schwellen, darüber M, darüber S). Variante (b) ist einfacher und garantiert, dass sich große und kleine Tropfen nicht unkontrolliert überlagern.
- Übergänge der Tropfengrößen (typische Inkjet-Praxis): Lichter nur mit S bis ca. 40–60 % Flächendeckung, dann S durch M ersetzen (überlappend, damit es keine Tonwertsprünge gibt), dann M durch L. Ab etwa 50 % Deckung mit S bringt mehr S kaum noch Dichte (Patent zum Drop-Size-Switching). Die Übergänge sind pro Tinte als Tabellen einstellbar und werden über Messkeile kalibriert.

**Dekorrelation der Kanäle (Dot-on-Dot vermeiden)**
- Mit derselben Maske für alle Kanäle landen C, M, Y und K bei gleichem Tonwert exakt aufeinander. Das ergibt Farbsprünge, Körnigkeit und Bleeding.
- Einfach: dieselbe Maske, aber pro Kanal toroidal verschoben (z. B. Versatz (0,0), (128,64), (64,192) …), zusätzlich transponiert oder gespiegelt. Billig und gut.
- Besser für 2 Kanäle: Kanal B nutzt die invertierte Maske (1 − t). Dann liegen die Punkte bis 50+50 % garantiert nebeneinander (Dot-off-Dot).
- Optimal: gemeinsam optimierte Farbmasken (Vektor-Void-and-Cluster) oder „Jointly Blue Noise“-Masken. Das ist später als Upgrade möglich.
- Weiß (DTF-Unterlage) ist unabhängig von den Farbkanälen. Es braucht eine eigene, verschobene Maske und meist eine Unterfarb-Choke/Spread-Logik (Thema eines anderen Berichts).

## 3. Empfehlung
**Standard: mehrstufige Blue-Noise-Maske mit Stacking (Variante b) plus Tropfenaufteilungs-LUT pro Kanal.** Schnell, parallel, deterministisch, kalibrierbar. **Optional: ein Qualitätsmodus mit mehrstufiger Serpentin-ED (Ostromoukhov- oder Zhou-Fang-Koeffizienten)**, ein Worker pro Kanal.

### Pseudocode A – Blue-Noise-Maske mit 3 Tropfengrößen
```
// offline: mask = Uint16Array(256*256) aus Void-and-Cluster (Werte 0..65535)
// pro Kanal: LUT aus Kalibrierung, Eingang v = 0..4095 (12 Bit, linearisierte Tintenmenge)
//   cumL[v], cumM[v], cumS[v] : Uint16 kumulative Schwellen (cumL <= cumM <= cumS)
//   Bedeutung: Anteil Pixel mit L = cumL/65536, mit M = (cumM-cumL)/65536, ...
function buildLUT(v):                       // Beispiel-Übergangskurven (später kalibriert)
  fS, fM, fL = dropSplit(v)                 // Flächenanteile je Größe, Summe <= 1
  cumL = fL; cumM = fL + fM; cumS = fL + fM + fS   // *65535

function screenBand(src /*Uint16 12bit*/, out /*Uint8 gepackt*/, y0, rows, W, ch):
  ox = OFFX[ch]; oy = OFFY[ch]
  for y in 0..rows-1:
    mrow = ((y0 + y + oy) & 255) << 8
    for x in 0..W-1 step 4:
      byte = 0
      for k in 0..3:
        v = src[y*W + x + k]
        t = mask[mrow | ((x + k + ox) & 255)]
        lvl = (t < cumS[v]) + (t < cumM[v]) + (t < cumL[v])   // 0..3 ohne Verzweigung
        byte |= lvl << (6 - 2*k)            // MSB zuerst (an Druckerformat anpassen)
      out[(y*W + x) >> 2] = byte
```
Optimierung: cumL/cumM/cumS verschränkt in einem Uint16Array(4096*3) ablegen. Weiße Flächen (v == 0) zeilenweise überspringen. Die Maskenzeile (256 Werte) pro Zeile in ein vorab verschobenes Array kopieren, das spart das `& 255` in der inneren Schleife.

### Pseudocode B – mehrstufige Fehlerdiffusion (Qualitätsmodus)
```
D = [0, dS, dM, dL]   // gemessene Dichte je Tropfen relativ zu L, z. B. [0, .3, .6, 1]
err = Int32Array((W+2)*2)  // 2 Zeilen, Festkomma (v * 4096)
for y:
  dir = (y & 1) ? -1 : +1;  x-Lauf serpentin
  for x in Laufrichtung:
    v = in(x,y) + errCur[x]
    v += (mask[y&255][x&255] - 32768) * modAmp(v)   // Zhou-Fang-Schwellenmodulation
    lvl = nächster Wert in D (mit Hysterese an Übergängen)
    e = v - D[lvl]
    (a,b,c) = ostroCoef[inputLevel]                 // variable Koeffizienten
    errCur[x+dir] += e*a; errNext[x-dir] += e*b; errNext[x] += e*c
    write lvl
  swap(errCur, errNext); errNext.fill(0)
```
Die Fehlerzeile über Bandgrenzen mitnehmen. Ein Worker pro Kanal, also 6 parallel.

## 4. Performance-Tricks (JS/Node/Worker)
- Nur TypedArrays (Uint16Array, Uint8Array, Int32Array), keine Objekte oder Arrays von Zahlen in Schleifen. Monomorphe, flache Funktionen, Festkomma statt Float in ED.
- Maske 256x256 mit Bitmaske `& 255` statt Modulo. Maske, LUTs und Bänder als SharedArrayBuffer (im Browser braucht das COOP/COEP-Header, in Node worker_threads ohne Einschränkung).
- Arbeitsaufteilung: Masken-Rasterung als Bandstreifen mal Kanäle über `navigator.hardwareConcurrency` Worker. ED pro Kanal ein Worker.
- Grobe Erwartung: Masken-Rasterung ca. 1–3 ns/px in JIT-JS, also 2,4 G px in etwa 3–7 s auf 1 Kern bzw. 1–2 s auf 6 Kernen. ED etwa 3–5-mal langsamer, aber über die Kanäle parallel.
- WASM-SIMD (Rust/C mit 128-Bit `v128`) bringt bei der Masken-Rasterung 16 Vergleiche je Befehl (u16x8, zweimal) und lohnt sich vor allem bei der Farbwandlung (ICC-/3D-LUT-Interpolation, Tetraeder). Der vernünftigste Pfad: zuerst reines JS, WASM nur für die Hotspots, nachdem gemessen wurde.
- Leere Bereiche erkennen (DTF-Motive haben viel Transparenz): pro Band und Kanal eine Bounding-Box, leere Zeilen sofort als 0 ausgeben. Das spart oft 30–70 % der Zeit.
- Die Ausgabe direkt in der Bit-/Byte-Reihenfolge des Druckerformats (ESC/P2 Raster, Mikroweave-Verteilung) erzeugen, damit kein zweiter Umpack-Durchlauf nötig ist.

## Quellen
- Gimp-Print/Gutenprint Dither-Doku: https://linux.die.net/man/7/gimpprint-dithers ; Quellcode dither-main.c: https://opensource.apple.com/source/gimp_print/gimp_print-11/gimp-print/src/main/dither-main.c.auto.html
- Multitone Blue Noise (Univ. Delaware): https://www.eecis.udel.edu/~arce/files/Publications/5-Multitone.pdf
- EPFL, mehrstufiges Inkjet-Halftoning: https://infoscience.epfl.ch/record/99818/files/mlcha.pdf?version=1
- Patente: US 6629739 (Drop-Size-Switching), US 7136189 (Successive Filling), US 9132630 (kumulative Blue-Noise-Matrizen je Tropfengröße)
- Ulichney 1993 „Void-and-cluster method for dither array generation“; Ostromoukhov 2001 „A simple and efficient error-diffusion algorithm“ (SIGGRAPH); Zhou & Fang 2003 „Improving mid-tone quality of variable-coefficient error diffusion using threshold modulation“

## Anforderungen für unsere Software
1. Standard-Raster: Blue-Noise-Maske (Void-and-Cluster, 256x256, 16 Bit, offline erzeugt und als Datei mitgeliefert) mit kumulativem Stacking L < M < S, Ausgabe 2 Bit/Pixel.
2. Pro Tinte eine Tropfenaufteilungs-Tabelle (v → Anteile S/M/L) mit weichen, überlappenden Übergängen. Über Messkeile kalibrierbar, in Profil oder Einstellungen speicherbar.
3. Kanaldekorrelation: pro Kanal eigener Maskenversatz bzw. Transposition, für Komplementpaare optional die invertierte Maske. Weiß bekommt eine eigene Maske.
4. Optionaler Qualitätsmodus: mehrstufige Serpentin-Fehlerdiffusion (Ostromoukhov plus Blue-Noise-Schwellenmodulation), ein Worker pro Kanal, Fehlerpuffer über Bandgrenzen.
5. Bandweises Streaming (kein Ganzseiten-Kontone im RAM), TypedArrays oder SharedArrayBuffer, Worker-Pool, Überspringen leerer Bereiche. Ziel: A3 mit 6 Kanälen in unter 10 s Rasterzeit.
6. Die Ausgabe direkt im Druckerformat packen. Rasterung deterministisch (gleiche Eingabe ergibt gleiches Bitmuster), damit Kalibrierung und Tests reproduzierbar sind.
7. Die Schnittstelle so gestalten, dass Maske, LUTs und Algorithmus austauschbar sind (später gemeinsam optimierte Farbmasken oder WASM-SIMD-Kern).
