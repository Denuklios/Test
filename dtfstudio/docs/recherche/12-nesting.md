# 12 – Nesting und Gang-Sheet-Aufbau (DTF, XP-15000, 329 mm Bogen / Rolle)

## 1. Was die bekannten Gang-Sheet-Builder bieten
- **Drip Apps (Build a Gang Sheet):** getrennte Einstellungen für *Image Margin* (Abstand zwischen Motiven) und *Artboard Margin* (Rand zur Bogenkante), Einheit in/cm/mm wählbar. Auto-Build erzeugt einen oder mehrere Bögen aus den hochgeladenen Motiven. Auflösungsprüfung mit Ziel 300 dpi: Rahmen zeigt die dpi je Motiv, Warnung beim Hochskalieren und eine letzte Abfrage „Trotzdem drucken“ vor der Bestellung.
- **Antigro:** Hintergrund entfernen und transparente Ränder abschneiden (Trim), Auto-Builder gibt druckfertige Dateien im passenden Format für die Drucker der Firma aus.
- **Gangio / SheetCraft / DTF Auto Build / Smart GSB:** Ein-Klick-Auto-Build, „Auto Align for Cutting“, Wahl des kleinsten passenden Bogens bzw. der kürzesten Rollenlänge, Prüfungen auf dpi, Überlappung und Druckbereich, Warnung bei zu dünnen Linien, Ausgabe als PNG mit 300 dpi.
- **CADlink Digital Factory DTF:** Auto-Nesting von Jobs, Rollenmodus, Barcodes und (laut Fachpresse) *True-Shape-Nesting* komplexer Formen wie Schriftzüge. Ein Händler behauptet bis zu 95 % Materialausnutzung gegenüber etwa 70 % bei Handplatzierung. Das ist Werbung und nicht überprüft.
- Branchen-Faustregel: Nesting entlang der echten Kontur statt der Bounding-Box bringt bei gemischten Formen rund **10 Prozentpunkte** mehr Füllgrad.

Standard in allen Tools: Mengen bzw. Kopien je Motiv, Drehen um 90°, Duplizieren, Ausrichten, mehrere Bögen, Live-Anzeige der Länge bzw. des Preises.

## 2. Algorithmen im Überblick
| Verfahren | Qualität | Tempo | Eignung |
|---|---|---|---|
| Shelf (Regal, nach Höhe sortiert) | 70–80 % | sehr schnell | nur Fallback |
| Skyline Bottom-Left | 80–88 % | schnell | gut für Rolle (Streifen) |
| **MaxRects BSSF/BL + Rotation** | 85–92 % | schnell (n < 2000) | **bester Rechteck-Packer** (Jylänki, „A Thousand Ways to Pack the Bin“) |
| Guillotine | etwas schlechter als MaxRects | schnell | wenn die Teile mit geraden Schnitten getrennt werden müssen |
| True Shape mit NFP + GA (SVGnest/Deepnest) | 90–95 % | langsam, Geometrie aufwendig | Vektor, CNC |
| **Raster-True-Shape** (Bitmap-Masken, Bottom-Left) | 88–95 % | mittel, gut parallelisierbar | **ideal für DTF-PNGs mit Alpha** |

DTF-Motive sind Rasterbilder mit Alphakanal. Deshalb ist **rasterbasiertes Nesting** naheliegender als Polygon-NFP: Die Maske entsteht direkt aus dem Alphakanal, der Abstand ist nur eine Dilatation, und eine Kollision ist ein Bit-AND.

## 3. Empfehlung
Zwei Modi, beide gegen die Rolle als Streifen („Strip Packing“: feste Breite 329 mm minus Rand, Länge minimieren):
1. **Schnell (Standard): MaxRects** mit Bounding-Boxen nach Trim plus Abstand, Rotation 0/90°, mehrere Sortierungen probieren (Fläche, längste Kante, Höhe, Breite) und das kürzeste Ergebnis nehmen. Läuft in Millisekunden.
2. **Optimal: Raster-True-Shape.** Maske mit 2–4 mm Rasterweite (also 1 Zelle = 2 mm), Alpha > Schwelle, um Abstand/Raster dilatiert. Rotationen 0/90/180/270° (optional in 45°-Schritten). Bottom-Left-Fill über eine Belegungs-Bitmap, Reihenfolge per Greedy, danach ein paar Sekunden lokale Suche bzw. einfacher GA (Reihenfolge und Rotation tauschen). Läuft im Web Worker mit Abbruchknopf.
Für A3+-Einzelbögen: Strip-Packing mit maximaler Länge = Bogenlänge. Passt nicht alles, wird der nächste Bogen eröffnet.

### Pseudo-Code (JS)
```js
// ---- Vorbereitung ----
function trimAlpha(img, thr=8){ // gibt {x,y,w,h} des nicht transparenten Bereichs zurück
  let minX=W,minY=H,maxX=-1,maxY=-1;
  for(y..)for(x..) if(a[y*W+x]>thr){minX=min(minX,x);...}
  return {x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};
}
function buildMask(img, cellMm, gapMm, dpi){ // grobe Bitmap, um gap/2 dilatiert
  const s = cellMm*dpi/25.4;                     // Pixel pro Zelle
  const m = grid(ceil(w/s), ceil(h/s));          // Zelle belegt, wenn ein Pixel alpha>thr
  return dilate(m, ceil((gapMm/2)/cellMm));      // beide Teile dilatieren -> Abstand = gap
}
const items = designs.flatMap(d => Array(d.qty).fill(d)); // Kopien

// ---- Modus 1: MaxRects (Streifen) ----
function maxRects(items, W, gap, allowRot){
  let free=[{x:0,y:0,w:W,h:1e9}], placed=[], usedH=0;
  for(const it of items){
    let best=null;
    for(const r of free) for(const rot of allowRot?[0,1]:[0]){
      const w=(rot?it.h:it.w)+gap, h=(rot?it.w:it.h)+gap;
      if(w<=r.w && h<=r.h){
        const score=[r.y+h, r.x];               // Bottom-Left: niedrigste Oberkante, dann links
        if(!best||lex(score,best.score)<0) best={x:r.x,y:r.y,w,h,rot,score};
      }
    }
    placed.push({it,...best}); usedH=max(usedH,best.y+best.h);
    free=splitFree(free,best); free=pruneContained(free); // Standard-MaxRects
  }
  return {placed, length:usedH};
}
function bestOf(items,W,gap){ // mehrere Sortierungen, kürzestes Ergebnis gewinnt
  return [byArea,byMaxSide,byHeight,byWidth,byPerimeter]
    .map(f=>maxRects([...items].sort(f),W,gap,true)).sort((a,b)=>a.length-b.length)[0];
}

// ---- Modus 2: Raster-True-Shape (Bottom-Left-Fill) ----
function rasterNest(items, cols, rotations){
  const occ = new BitGrid(cols, 20000);          // Belegung, wächst nach unten (Rolle)
  const out=[];
  for(const it of items){                        // sortiert nach Fläche absteigend
    let best=null;
    for(const r of rotations){
      const m = it.masks[r];                     // vorberechnet, rotiert, dilatiert
      for(let y=0; y<=(best?best.y:occ.height); y++){      // erst y, dann x = Bottom-Left
        for(let x=0; x+m.w<=cols; x++){
          if(!occ.collides(m,x,y)){              // AND auf 32-Bit-Wörtern
            if(!best || y+m.h < best.y+best.h || (y+m.h===best.y+best.h && x<best.x))
              best={x,y,r,h:m.h};
            break;                               // erste freie x in dieser Zeile genügt
          }
        }
        if(best && y>best.y) break;
      }
    }
    occ.stamp(it.masks[best.r],best.x,best.y); out.push({it,...best});
  }
  return {out, length: occ.maxY()};
}
// Verfeinerung: N Sekunden lang zwei Teile tauschen oder ein Teil drehen, neu nesten, behalten wenn kürzer
```
Optimierungen: Masken als Uint32-Zeilen (Bitshift für x), pro Spalte die „Skyline“ als Untergrenze, damit nicht ab y=0 gesucht wird, Web Worker, Fortschrittsbalken. Auf ~100 Teile wird so in ein paar Sekunden ein Ergebnis erwartet; das ist eine Schätzung, nicht gemessen.

## 4. Schneiden, Marken, Rolle
- **Schnittlinien:** optional eine Haarlinie bzw. ein Rahmen um jedes Motiv oder Gitterlinien zwischen den Reihen. Bei Guillotine-Ausrichtung („Auto Align for Cutting“) sind gerade Schnitte durch den ganzen Bogen möglich.
- **Passermarken:** Eckmarken bzw. Fadenkreuze nur für Plotter mit optischem Sensor (Contour Cut). Als eigene Ebene, damit sie nicht mitgedruckt werden muss.
- **Rolle:** Länge = höchstes Motiv + Endrand, auf ganze mm aufrunden. Optional eine Abrisslinie bzw. Job-Trennung mit Barcode bzw. Text (Kunde, Auftrag, Datum) im Randstreifen. Lange Jobs in Bahnen bzw. Kacheln aufteilen, wenn der Druckertreiber eine Höchstlänge hat.
- **Verschnitt-Anzeige:** `waste% = 1 − Σ(Alpha-Pixelfläche) / (Breite × genutzte Länge)`. Zusätzlich den Füllgrad nach Bounding-Box anzeigen und den Folienverbrauch in m bzw. € schätzen.

## Anforderungen für unsere Software
1. Motive importieren (PNG/TIFF/PDF/SVG) mit **automatischem Trim** transparenter Ränder (Alpha-Schwelle einstellbar) und dpi-Prüfung (Ziel 300 dpi, Warnung unter 150 dpi, „Trotzdem drucken“).
2. **Menge bzw. Kopien** je Motiv, Größe in mm bzw. %, Seitenverhältnis gesperrt, Drehen erlaubt ja/nein je Motiv.
3. Einstellungen: **Motivabstand** (Standard 3 mm), **Bogen- bzw. Rollenrand** (Standard 5 mm), Medium „A3+ Bogen 329×483 mm“ oder „Rolle 329 mm“ (Breite frei wählbar), maximale Rollenlänge.
4. **Auto-Nesting** mit zwei Stufen: „Schnell“ (MaxRects, mehrere Sortierungen, 0/90°) und „Optimal“ (Raster-True-Shape mit Alpha-Masken, 0/90/180/270°, lokale Suche mit Zeitlimit). Läuft im Web Worker mit Fortschritt und Abbrechen.
5. Ergebnis von Hand verschiebbar (Einrasten, keine Überlappung, Kollisionswarnung), erneut nesten nur für die nicht fixierten Teile.
6. Bei Bögen: automatisch weitere Bögen anlegen. Bei der Rolle: Länge auf die genutzte Länge plus Endrand kürzen.
7. Anzeigen: Länge in mm, **Verschnitt %**, Folienverbrauch und Kosten, Tinten- bzw. Weißanteil (Schnittstelle zum Kostenmodul).
8. Optional: Schnitt- bzw. Gitterlinien, Guillotine-Modus, Passermarken als eigene Ebene, Job-Etikett bzw. Barcode im Rand, Abrisslinie zwischen Jobs.
9. Ausgabe des fertigen Layouts als eine Seite an die RIP-Pipeline (Farbe plus Weißunterdruck), Layout als Projektdatei speichern bzw. wieder laden.

Quellen: Drip Apps Help Center (Image/Artboard Margin, 300 dpi), Antigro- / Gangio- / SheetCraft- / Smart-GSB-Einträge im Shopify App Store, CADlink-Datenblatt und PrintWeek (Digital Factory), Jylänki „A Thousand Ways to Pack the Bin“ / github.com/juj/RectangleBinPack, SVGnest/Deepnest (NFP + GA).
