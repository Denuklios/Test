# 15 – Bildvorbereitung im Browser-DTF-RIP

## Was gängige DTF-RIPs bieten (Stand der Recherche)
- **CADlink Digital Factory DTF**: Knockout von Schwarz („KnockMeBlackOut“) und von Weiß oder anderen Farben („KnockMeColorOut“), automatisches Trapping (Choke/Spread, auch je Farbebene), Spiegeln und Invertieren, Skalieren und Drehen, Effekte wie „distressed“ und Schärfen, Halbton-Einstellungen. In v12 gibt es laut Händlern eine Weißvorschau und das Ausdünnen der Unterlage. Eine Funktion namens „Halftone Underbase / Soft Edge“ steht in keiner offiziellen Quelle. Gemeint ist in der Praxis: halbtransparente Bereiche werden für Weiß und Farbe in Punkte zerlegt, statt sie als vollflächiges Weiß zu drucken.
- **Caldera DTF**: Knockout per Pipette mit einstellbarer Toleranz, Umwandlung von Sonderfarben, bis zu 12 Tinten.
- **Print Factory**: Halbtonrasterung mit „Input Range“, das steuert, wie empfindlich auf Alpha-Transparenz reagiert wird. Simuliert den Shirt-Hintergrund beim Knockout.
- **ONYX**: Automatisches Zuschneiden (Auto-Trim).
- Allgemeine DTF-Praxis: Verläufe und weiche Kanten sollen zu einem gewollten Punktmuster werden. Weiß wird an weichen Kanten zurückgenommen, damit kein Rand („Halo“) entsteht.

## Import im Browser
| Format | Weg | Bibliothek | Lizenz | Größe (ca.) |
|---|---|---|---|---|
| PNG/JPEG/WebP/AVIF/GIF | `createImageBitmap` / `ImageDecoder` | nativ | – | 0 |
| PNG 16 Bit, pHYs-DPI, ICC | eigener Parser für die Chunks; zum Dekodieren `fast-png` | fast-png (MIT) | MIT | ~30 KB |
| JPEG-DPI (JFIF/EXIF), CMYK-JPEG | Header lesen; CMYK mit `jpeg-js` dekodieren | jpeg-js / exifr | BSD-3 / MIT | 40 / 20–60 KB |
| TIFF 8/16 Bit, CMYK, Lab, LZW/Deflate | `geotiff` (`readRasters`, `readRGB`). UTIF.js liefert nur 8-Bit-RGBA | geotiff.js / UTIF.js | MIT / MIT | ~150 KB / ~60 KB |
| PDF/AI (PDF-kompatibel) | Seite mit Ziel-DPI auf ein Canvas mit Transparenz rendern (`background: transparent`) | pdfjs-dist | Apache-2.0 | ~1 MB + Worker ~1 MB (nachladen) |
| SVG | Mit fester Größe in `<img>` laden und dann auf ein OffscreenCanvas rendern (vektorgenau mit Ziel-DPI) | nativ; optional `resvg-wasm` für einheitliche Ergebnisse | MPL-2.0 | ~2.5 MB WASM |
| PSD/PSB | Zusammengesetztes Bild oder einzelne Ebenen (`decodeLayerPixels` erst bei Bedarf) | ag-psd | MIT (LICENSE-Datei prüfen) | ~200 KB min. |
| HEIC (Handyfotos) | optional | libheif-js | LGPL-3.0 | ~1.4 MB |

Hinweise:
- Intern immer mit **Float32- oder Uint16-RGBA mit vorab multipliziertem Alpha** pro Motiv arbeiten. Rechnen in einem Web Worker oder WebGL2/WebGPU, nicht im Haupt-Thread.
- Bei CMYK-Quellen ist für den Farbraum Thema 10/11 (ICC) zuständig. lcms2 kompiliert nach WASM (MIT) leistet das, `readRGB` allein ist zu ungenau.
- Sehr große Bilder (60 cm × 1 m bei 300 dpi ≈ 7000 × 11800 px ≈ 330 MB als RGBA8): in Kacheln verarbeiten und eine verkleinerte Vorschau zeigen.

## DPI- und Auflösungsprüfung
- DPI aus den Metadaten lesen (pHYs, JFIF, EXIF, TIFF XResolution, PSD ResolutionInfo). Fehlt der Wert, 72 dpi annehmen.
- **Effektive DPI = Pixel / gedruckte Größe in Zoll**. Bei jeder Größenänderung neu berechnen.
- Ampel anzeigen: ≥ 250 grün, 150–249 gelb, < 150 rot (Grenzen einstellbar). Warnung am Motiv und im Druckauftrag.
- Zusätzlich prüfen: halbtransparente Pixel (Anteil von Alpha zwischen 1 und 254), sehr dünne Linien unter 0,5 mm, harte weiße Ränder und ein Hintergrund ohne Alpha (JPEG).

## Hintergrund entfernen und Knockout
1. **Farbschlüssel / Flood-Fill**: Mit der Pipette eine Farbe wählen. Toleranz als ΔE in Lab (besser als RGB-Abstand). Modi: „zusammenhängend“ (Flood-Fill von den Rändern oder dem Klickpunkt aus, schneller Scanline-Algorithmus) oder „global“ (jede Farbe im Bild).
2. **Weiche Kante**: Statt alles oder nichts eine Alpha-Rampe zwischen tol und tol+feather. Danach optional **Entfärben (Defringe)**: den Hintergrundanteil aus den Kantenpixeln herausrechnen, um Halos zu vermeiden. Formel: C = (C_obs − (1−α)·BG)/α.
3. **Knockout Schwarz/Weiß/Farbe** (wie KnockMeBlackOut): Pixel nahe der Shirtfarbe bekommen kein Weiß und keine Farbe. Das Shirt scheint durch, spart Tinte und gibt einen weicheren Griff. Option „teilweise“: der Abstand zur Farbe ergibt den Alpha-Wert.
4. **KI-Freistellung (optional)**: `@imgly/background-removal` (ONNX, WebGPU) mit Modellen von 42, 84 oder 168 MB. **AGPL**, für ein kommerzielles Closed-Source-Produkt also nur mit gekaufter Lizenz. Alternativen: RMBG-1.4 über `transformers.js` (Apache-2.0, aber das Modell ist nur nicht-kommerziell lizenziert, prüfen), MODNet/U²-Net-Varianten (Apache-2.0/MIT) über `onnxruntime-web` (MIT, ~10 MB WASM). Nur auf Abruf nachladen.

## Geometrie
- **Auto-Trim**: Begrenzungsrahmen aller Pixel mit α > Schwelle (z. B. 8/255, gegen Staubpixel) plus einstellbarer Rand. Schnell über Zeilen- und Spaltenscan im Worker.
- **Spiegeln**: Bei DTF wird normalerweise *nicht* gespiegelt, weil von vorne auf die Folie gedruckt wird. Trotzdem als Schalter pro Motiv und Auftrag anbieten, z. B. für Sublimation oder Rückseitendruck.
- **Skalieren in mm, cm und Zoll** mit Kettensymbol für das Seitenverhältnis, Eingabe der Breite oder Höhe und Prozentwert. Eine Einheit für das ganze Programm. Die Pixel werden erst beim RIP neu berechnet (Lanczos-3 oder Mitchell). Die Vorschau zeigt die Transformation, ohne das Bild neu zu berechnen.
- **Drehen**: 90/180/270° verlustfrei, freie Winkel bilinear oder bicubic. Danach Auto-Trim. Beim Anordnen auf dem Bogen (Thema Nesting) automatisch um 90° drehen.

## Halbton für weiche Bereiche („Soft-Edge / Distress“)
Problem: Halbtransparentes Weiß und Farbe ergeben auf Folie mit Pulver einen grauen, „milchigen“ Rand und eine harte Klebefläche.
Umsetzung:
- Alpha (und optional die Helligkeit) in **eine binäre oder mehrstufige Punktmaske** umwandeln. Verfahren wählbar: AM-Raster (runde Punkte, LPI 25–65, Winkel 22,5°/45°), FM bzw. Error Diffusion (Floyd-Steinberg, blaues Rauschen) oder Linien.
- Die Maske wirkt **auf das Weiß und auf die Farbe**. Danach ist jeder Pixel entweder voll oder leer.
- Parameter: Bereich, ab dem gerastert wird (α_min…α_max, wie „Input Range“ bei Print Factory), Punktgröße und LPI, Mindestpunkt (Pulver braucht etwa 0,3 mm), nur Kanten oder ganze Verläufe, Distress-Textur (Rauschen oder eine Grunge-Maske aus einer Bibliothek).
- Läuft auf der GPU als Fragment-Shader (AM-Raster mit Schwellwertmatrix) und im Worker für Error Diffusion. Ergebnis immer in der Vorschau mit Zoom auf 100 % prüfbar.

## Kontur / Outline
- Umriss außen (oder innen) mit Breite in mm und Farbe, z. B. ein weißer Rand um ein Motiv für dunkle Shirts. Umsetzung: Alpha-Maske mit **Abstandstransformation** (Felzenszwalb, O(n), auf GPU per Jump-Flooding) und Schwellwert bei der Breite, mit Antialiasing. Gleiches Verfahren für Choke/Spread der Weißunterlage.
- Optional Schneidekontur als Vektor (marching squares + Vereinfachung mit `simplify-js` (BSD-2), Export als SVG/PDF), z. B. für Plotter oder Gang-Sheets.

## Hochskalieren
- Klassisch: Lanczos (`pica`, MIT, ~45 KB, Worker und WASM) für bis zu 2×.
- KI: `UpscalerJS` (MIT, TF.js, Modelle ESRGAN-slim/medium 1–10 MB) oder Real-ESRGAN/realcugan als ONNX mit `onnxruntime-web` und WebGPU. Kachelweise rechnen und den Fortschritt anzeigen. Bei Logos lieber zuerst vektorisieren: `imagetracerjs` (Unlicense) oder `potrace-wasm` (GPL – meiden).
- Empfehlung: Wenn die DPI-Ampel gelb oder rot ist, einen Knopf „Verbessern ×2/×4“ direkt anbieten.

## Weitere Bibliotheken
- `pica` (MIT) – hochwertiges Skalieren
- `culori` (MIT, ~30 KB) – ΔE2000 und Lab für Toleranzen
- `lcms-wasm`/`little-cms` (MIT) – ICC, CMYK→RGB
- `onnxruntime-web` (MIT) – ML-Laufzeit
- `comlink` (Apache-2.0, 1 KB) – Kommunikation mit dem Worker
- `upng-js` (MIT) – PNG-Export mit DPI-Chunk

## Anforderungen für unsere Software
1. Import: PNG (auch 16 Bit), JPEG (auch CMYK), WebP/AVIF, TIFF 8/16 Bit RGB/CMYK (geotiff), PDF (pdfjs-dist, mit DPI und transparentem Hintergrund), SVG (vektorgenau mit Ziel-DPI), PSD (ag-psd, zusammengesetztes Bild und Ebenen). Drag & Drop, mehrere Dateien auf einmal, schwere Decoder nur bei Bedarf nachladen.
2. Intern 16 Bit oder Float mit vorab multipliziertem Alpha. Alle Berechnungen im Worker oder auf der GPU, große Bilder in Kacheln.
3. DPI-Ampel mit effektiver DPI pro Motiv, laufend aktualisiert beim Skalieren. Warnungen für niedrige DPI, fehlendes Alpha, halbtransparente Bereiche und zu feine Linien.
4. Hintergrund entfernen per Pipette: Toleranz in ΔE, zusammenhängend oder global, weiche Kante, Entfärben der Kanten. Knockout von Schwarz, Weiß und eigener Farbe, auch teilweise.
5. Optional KI-Freistellung auf Abruf, nur mit sauberer Lizenz (imgly nur mit kommerzieller Lizenz, sonst ein Modell mit MIT- oder Apache-Lizenz).
6. Auto-Trim mit Alpha-Schwelle und Rand. Spiegeln als Schalter (Standard für DTF: aus). Drehen 90° und frei. Größe in mm/cm/Zoll mit Seitenverhältnis-Sperre, eine Einheit im ganzen Programm.
7. Halbton für weiche Kanten und Verläufe: AM, FM und Linien, LPI, Winkel, Mindestpunkt, Alpha-Bereich, nur Kanten oder ganze Fläche. Wirkt auf Weiß und Farbe gleichermaßen, mit Vorschau in 100 %.
8. Kontur/Outline in mm über Abstandstransformation. Dasselbe Verfahren für Choke/Spread des Weiß. Optional Schneidekontur als SVG.
9. Hochskalieren: Lanczos ×2 sofort, KI ×2/×4 (UpscalerJS oder ONNX Real-ESRGAN) auf Abruf, angeboten direkt bei gelber oder roter Ampel.
10. Jeder Schritt ist umkehrbar (nicht-destruktive Abfolge pro Motiv) und hat eine Vorher/Nachher-Vorschau.

Quellen: cdn.shopify.com (CADlink DTF Specs), marketing.cadlink.com (DF11dtf Brochure), caldera.com (Knockout Tool), support.printfactory.cloud (DTF Image Processing), onyxgfx.com/dtf, npm/unpkg (geotiff, utif, ag-psd, @imgly/background-removal), img.ly Blog (ONNX WebGPU), dtfdallas.com, irisdtf.com.
