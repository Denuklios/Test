# 09 – Weiß-Unterdruck (Underbase) in DTF/DTG-RIPs

Quellenlage: CADlink, PrintFactory, Caldera und Wasatch dokumentieren ihre Weiß-Logik öffentlich. Für AcroRIP und Kothari gibt es **keine öffentliche Doku** mit Menünamen oder Standardwerten (mehrere Suchen ohne Treffer). Werte für diese beiden sind darum als „Praxis/Community, nicht verifiziert“ markiert. Konvention unten: alle Kanäle 0..1, `A` = Alpha, `C,M,Y,K` = Farbauftrag nach Separation, `W` = Weißauftrag.

## 1. Weiß aus dem Alpha-Kanal (Basis)
PrintFactory: „Der Alpha-Kanal wird für jedes Pixel in den Weißkanal kopiert, wo keine Objekte sind, entsteht kein Weiß.“ Dazu kommen ein Cut-off in Prozent (darunter kein Weiß) und eine „Input Range“-/Bump-Kurve (2 %..98 %), die halbtransparente Bereiche steuert.
```
a = A(x,y)
if a < alphaMin: a = 0                  # Mindest-Opazität, z. B. 3–10 %
a = bump(a, lo=0.02, hi=0.98)           # (a-lo)/(hi-lo), geklemmt
W0 = a
```
Bei JPG/Bildern ohne Alpha: Hintergrund per Farbtoleranz freistellen (siehe 5) oder „Weiß überall“.

## 2. Choke (Weiß schrumpfen)
Das Weiß wird nach innen gezogen, damit es bei Versatz oder Ausbluten nicht als Kante sichtbar wird (CADlink). Angaben aus der Branche:
- PrintFactory: 0,1–0,25 mm, Standard 0,15–0,2 mm
- Allgemeine Leitfäden: 2–5 px, voreingestellt oft 1–2 px
- Gangsheet-Doku: 0,3–1,5 mm (eher grob)

Für den XP-15000 bei 1440 dpi gilt 1 px ≈ 0,0176 mm, also 0,15 mm ≈ 8–9 px. Bei 720 dpi sind es ≈ 4 px. Choke immer **in mm** speichern und in px umrechnen.
```
r = round(choke_mm / 25.4 * dpi)
mask = W0 > 0
W = W0 * erode(mask, disk(r))           # binäre Erosion; Graustufen: Min-Filter
# Alternative (glatter): W = min(W0, minFilter(W0, r))
```
„Smart Choke“ (Caldera): Weißpixel löschen, die nicht von Farbe bedeckt sind. Feine Linien und kleine Schrift bekommen weniger Choke: `if strokeWidth(x) < 2r: r_local = max(0, strokeWidth/2 - 1px)`. Alternativ einen Schalter „Mindestbreite erhalten“, der Strukturen unter 0,3 mm nicht wegerodiert.

## 3. Weißmenge / Dichte (%)
```
W = W * whiteAmount                     # 0..1
```
Typische Werte:
- PrintFactory: Weiß-Limit 50 % auf weißen und 100 % auf farbigen Shirts, etwa 95 % auf schwarzen
- Wasatch: Auto-Weiß 10–100 %
- Dunkle Textilien: 85–100 %

Bei DTF dient das Weiß zugleich als Klebeträger für das Pulver. Darum fast immer **100 % unter dem gesamten Motiv**, wenn auf beliebige Textilfarben gepresst wird. Laut CADlink-Leitfaden reichen auf hellen Textilien auch 10 % oder gar kein Weiß. Zusätzlich gibt es ein Dichte-Limit in der Druckmaske/den Durchgängen (Weiß wird oft doppelt gedruckt, siehe 9).

## 4. Weiß unter Schwarz/Dunkel entfernen
CADlink: „Underbase strength = white under black“, mit einem Assistenten „Black Removal“ und einem Testchart von 0 % bis 100 % Weiß unter Schwarz. Die dunklen Stellen werden vom Shirt geliefert, so wird der Druck weicher und spart Tinte. Wasatch: „Replace black ink with black substrate“, Weiß = Negativ des Schwarzkanals, danach wird Schwarz entfernt.
```
L = luminance(rgb)                      # 0..1
d = smoothstep(darkHi, darkLo, L)       # 1 = sehr dunkel
W = W * (1 - d * (1 - underBlackStrength))
# Standard: darkLo=0.08, darkHi=0.25, underBlackStrength=0..1 (CADlink-Chart)
```
Kurvenform: CADlink bietet statt der Stärke eine „manuelle Kurve“ `W = W * curve(L)`. Achtung DTF: Ohne Weiß haftet an dieser Stelle kein Pulver bzw. nur die CMYK-Schicht. Deshalb ist die Funktion standardmäßig **aus** und als Option „für schwarze Textilien“ gedacht. Optional auch das Schwarz entfernen (echtes Knock-out, Shirt scheint durch).

## 5. Knock-out einer gewählten Textilfarbe
PrintFactory nutzt einen Toleranz-Regler (Beispiel „Chroma 90 Tolerance“ für schwarze Shirts), Caldera hat ein Knockout-Werkzeug.
```
dE = deltaE76(Lab(px), Lab(garment))
k  = 1 - smoothstep(tol, tol + feather, dE)   # 1 = Shirtfarbe
A' = A * (1 - k)                              # Farbe und Weiß weg
```
Standard: tol = 10–20 ΔE, feather = 5 ΔE. Mit Pipette und Vorschau auf der Shirtfarbe.

## 6. Highlight-Weiß
CADlink: Highlight wirkt wie die Underbase, legt aber nur dort Weiß hin, wo im Motiv schon weiße Bildinhalte sind. Dafür gibt es einen eigenen Prozentwert. Caldera: „White Highlight %“ für Pixel, die die Highlight-Bedingung erfüllen. Wasatch: „Pure White Density“, im Beispiel 30 % Grundweiß und 75 % auf reinem Weiß.
```
isHi = (min(R,G,B) > hiThresh)  # z. B. 0.94 bzw. C+M+Y+K < 3 %
W = isHi ? max(W, highlightAmount) : W
```
Bei DTF ist das relevant für „Weiß bleibt weiß“: Reinweiße Bildstellen bekommen kein CMYK und nur Weiß (eventuell 2 Lagen).

## 7. Weißkurve / Gamma
```
W = curve(W)        # Punkte (0,0)…(1,1), oder W = W^gamma
```
Damit lassen sich Verläufe in den Mitteltönen anheben, z. B. gamma 0,7, damit 50 % Alpha nicht zu dünn wird. Linearisierung des Weißkanals über ein Messchart.

## 8. Weiche Kanten: Rastern statt Teilweiß
Teilweises Weiß (z. B. 40 % Tropfendichte) ergibt bei DTF eine löchrige Klebeschicht und Pulver haftet ungleichmäßig. Besser: Alpha **gemeinsam für Farbe und Weiß** binär rastern. Jedes Pixel ist dann entweder volle Farbe + volles Weiß oder gar nichts. PrintFactory hat dafür „DTF Screening“ (Punktform, Winkel, Frequenz, Choke, Bump-Kurve), AcroRIP zeigt Optionen wie „White with halftone printing“.
```
mask = halftone(A, method='AM', lpi=40..60, angle=22.5)   # oder Error Diffusion / Blue Noise
C,M,Y,K *= mask ; W = mask * whiteAmount
```
Sinnvoll ist ein Modus-Schalter: „Halbtransparenz: Rastern (empfohlen) | Weiß reduzieren | Hart abschneiden (Schwelle 50 %)“. Die Bump-Kurve aus 1 gilt vorher, damit fast deckende Pixel (> 98 %) nicht gerastert werden.

## 9. Doppelweiß / Durchgänge
Die CADlink-Anleitung für DTF empfiehlt „2p Colour Production“, damit Farbe und Weiß getrennt trocknen und nicht ineinanderlaufen. Weiß in 2 Lagen erhöht die Deckkraft auf dunklen Textilien. Lage 2 bekommt optional mehr Choke (+1 px), damit keine Kante aufbaut.
```
W1 = W ; W2 = W * secondLayerAmount * erode(mask, r+1)
```

## 10. Druckreihenfolge auf der Folie
Auf der Folie wird zuerst CMYK gedruckt, danach das Weiß obendrauf. Nach dem Pressen ist das Weiß die Unterlage auf dem Textil. Gedruckt wird **gespiegelt**, CADlink spiegelt im DTF-Modus automatisch. Beim XP-15000 (ein Kopf, 6 Farben, Weiß meist in den LC/LM-Kanälen) geht das entweder in einem Durchgang mit Versatz (Farbdüsen zuerst, Weiß-Düsen später im selben Band) oder zeilenweise getrennt in zwei Durchgängen.

## Empfohlene Standardwerte (Synthese)
| Parameter | Standard | Bereich |
|---|---|---|
| Weißquelle | Alpha | Alpha / Farbtoleranz / Alles |
| Mindest-Opazität | 5 % | 0–20 % |
| Bump-Kurve | 2 %/98 % | – |
| Choke | 0,15 mm (≈ 8 px @1440 dpi) | 0–0,5 mm |
| Weißmenge | 100 % | 10–100 % |
| Weiß unter Schwarz | aus (Stärke 100 %) | 0–100 % |
| Highlight-Weiß | aus, 100 % ab min(RGB) > 94 % | – |
| Gamma Weiß | 1,0 | 0,5–2,0 |
| Halbtransparenz | Rastern | – |
| Weiß-Lagen | 1 (2 für dunkle Textilien) | 1–2 |
| Spiegeln | an | – |

AcroRIP/Kothari (nicht verifiziert): Dort stellt man in der Praxis Weißanteil in % und Choke in px ein. AcroRIP übernimmt eine mitgelieferte Weiß-PNG unverändert, ein dort eingebauter Choke wird also mitgedruckt.

## Anforderungen für unsere Software
1. Weiß-Pipeline mit fester Reihenfolge: Alpha bzw. Freistellung → Mindest-Opazität + Bump → Knock-out Textilfarbe → Weiß-unter-Dunkel-Kurve → Highlight → Gamma/Kurve → Menge % → Choke (mm→px je nach dpi) → gemeinsames Rastern mit der Farbe → Lagen → Spiegeln.
2. Choke in mm einstellen (Standard 0,15) und automatisch in px umrechnen. Feine Linien bleiben dabei erhalten (Smart Choke).
3. Halbtransparenz standardmäßig binär rastern (Farbe und Weiß dieselbe Maske), kein dünnes Teilweiß.
4. Ein einfacher Schalter „Textilfarbe: hell / dunkel / schwarz“ setzt die Standards (Weiß 100 %, Weiß unter Schwarz aus/an, Lagen 1/2). Feinwerte liegen unter „Erweitert“.
5. Knock-out per Pipette mit ΔE-Toleranz und Vorschau auf Textilfarbe.
6. Live-Vorschau des Weißkanals (Maske einblenden) und von Folie gespiegelt vs. Textil.
7. Testchart „Weiß unter Schwarz 0–100 %“ und Choke-Treppe 0–0,4 mm drucken (wie beim CADlink-Assistenten).
8. Druckreihenfolge CMYK → Weiß, auto-gespiegelt. Weiß-Kanalzuordnung für XP-15000 (LC/LM → W) und Weiß-Versatz bzw. 2-Pass-Modus konfigurierbar.
9. Weiß-PNG/Spot-Kanal aus der Datei optional übernehmen („Datei-Weiß verwenden“ vs. „generieren“ vs. „kombinieren“, wie bei Caldera blend/overwrite).

Quellen: PrintFactory KB (White Generation, White Document Component, DTF Image Processing, Direct-T, DTF White Control); CADlink Blog/Hilfe (Underbase Strength & Manual Curve, Choke, Black Removal, Highlight); Amaya UK „Digital Factory DTF printing guide“; Caldera Helpdesk (How to create a white underlay, Choke Settings in DTF, Knockout Tool); Wasatch Help (Auto-Generation Options, White and Pure White Example); quicktransfers.com, dtfgangsheetapp, exora-ink (Praxiswerte).
