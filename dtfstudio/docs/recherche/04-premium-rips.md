# 04 – Premium-/Industrie-RIPs mit DTF-Modus (Ergosoft, NeoStampa, Wasatch, Caldera)

Recherche-Stand: Dez. 2026, Websuche. (?) = nicht eindeutig belegt.

## Ergosoft (TexPrint / PosterPrint / Roland-Edition)
- **Weißgenerierung**: „Generate White Channel“ legt Weiß automatisch überall dort unter, wo Farbe vorhanden ist. Alternativ wird Weiß aus Bildfläche oder Transparenz (Alpha) erzeugt, ohne dass die Datei vorbereitet sein muss.
- **Weiß aus der Datei**: Eine benannte Volltonfarbe wie „Spot_White1“ in PDF/EPS wird über „Named Color“ auf den Weißkanal gelegt. Möglich ist das auch über Spot Color Replacement.
- **Dichte des Weißkanals**: wählbar, z. B. die gemessene Dichte des Schwarzkanals oder der RIP-Standard.
- **Farbersetzung**: automatische Spot-Color-Replacement-Funktion, Farbbibliotheken und Hintergrundfarbe entfernen (Background Color Removal).
- **Step & Repeat / Nesting**: Rechteck-Nesting (auch im Hotfolder), automatisches Kacheln, Wiederholmodi „mit Lücke“ und „ohne Lücke“.
- **Kostenrechnung (stark)**: Kostenfaktoren für Tinte, Medium und Druckerzeit. Die Vorab-Schätzung berücksichtigt Kopien, Repeat-Modus, Material und den Leerrand bei der Medienbreite. Das Fenster „Production Data“ teilt die Kosten auf (Tinte, Drucker, Material), Export als .txt-Produktionsbericht, HTML-Job-Ticket, 25 Währungen. Einschränkung: Bei Contone-Druckern ist keine tropfengrößenbasierte Tintenkalkulation möglich.
- **Ergolytics**: Produktionsstatistik und -analyse.
- Ein eigenes DTF-Produkt mit Choke und Highlight-White habe ich nicht gefunden (?). Die DTF-Funktionen laufen offenbar über die allgemeinen Weißfunktionen.

## Inèdit neoStampa (Delta)
- **Weißmodi**: automatisch oder „White mode Off“. Bei Off wird Weiß nur gedruckt, wenn eine Spot-Farbe im Bild steht. Das ist gut für XML-Layouts.
- **Weiß aus dem Alpha-Kanal**: GCR-Preset „copy from extra channel“.
- **„Dynamic White“ und „Highlight White“** sind als Hilfethemen gelistet, Details habe ich nicht verifiziert (?).
- **Automatische Weißanpassung unter halbtransparenten Bereichen**: Laut Hersteller spart das bis zu 50 % Weiß (Marketingangabe, unbelegt).
- **Kalibrier-Assistent** in fester Reihenfolge:
  1. absolutes Gesamttintenlimit (Total Ink Limit) per Chart
  2. Single Ink Cut, also das Limit pro Kanal, plus Linearisierung. Der Assistent berechnet den Ink Cut nach dem Messen automatisch.
  3. Re-Linearisierung (laut Inèdit bei DTF meist unnötig)
  4. ICC-Profilierung
- Eigene DTF-Kalibrieranleitung, XML-Layouts und Hotfolder, PDF-Print-Engine.

## Wasatch SoftRIP TX
- **Weiß bei DTF**: Weiß wird über der Farbe gedruckt, im selben Durchgang. Modi:
  - „Auto-generate from transparency channel“, auch für Gang Sheets
  - „No Auto-Generation“, wenn Weiß aus der Datei oder aus der Spot-Ersetzung kommt
- **Choke**: Seit 2023 deutlich schnelleres Rippen bei starkem Weiß-Choke. Choke ist also ein zentraler DTF-Parameter.
- **Step & Repeat**: Endlos-Rapport wird einmal geript und beim Druck wiederholt, ohne Riesendateien. Rotation, Spiegeln und Versatz laut Drittquelle (?).
- **Spot-Farben**: Farbdatenbank für Hausfarben, Color-Swatch-Werkzeuge zum Abmusterndrucken, Spot-Ersetzung auch für Weiß.
- **Cost Estimator**: Kostenschätzung pro Job.

## Caldera (Direct-to-Film RIP, V1/V2)
- **Automatische Unterlage** mit vielen Reglern:
  - *White amount* 0–100 % je nach Pixel-Transparenz (halbtransparent = anteilig)
  - *White highlight* (ab v2.2): Weißwert für Pixel ohne Farbe, also Weiß als Druckfarbe im Motiv
  - *Highlight-Schwelle* und *Transparenzschwelle*: Mindest-Tintenmenge, ab der Unterlage erzeugt wird
  - *White as transparency*: hat Vorrang vor Highlight
  - *Choke* (Weiß schrumpfen) und *Spread* (Weiß erweitern)
- **Weiß aus der Datei**: „Blend (White)“ mischt Datei-Weiß mit generiertem Weiß, „Overwrite (White)“ übernimmt das Datei-Weiß exakt.
- **Layers Preview**: Vorschau der einzelnen Ebenen inklusive Weißunterlage, also eine simulierte Weißansicht.
- **Spot Colors Library** (V2.5): Favoriten-Zuordnungen für Spot-Farben auf „Simulated::Lab“.
- **Ink Channel Configuration** und Import/Export von Spektralfotometer-Daten (DTG-V2.5, vermutlich gemeinsame Basis (?)).
- **Tintenlimit-Assistent**: Limit pro Kanal oder gesamt, mit optionalem Schwarzerhalt. Läuft unter Windows, macOS und Linux.

## Was Premium-RIPs typischerweise mehr können als Desktop-/Billig-RIPs
- Mehrere Methoden der Weißgenerierung: aus Alpha, aus Farbe, Spot-Kanal aus der Datei, Blend oder Overwrite, Highlight-White, Schwellen, Choke/Spread.
- Kalibrierung in Stufen mit Messgerät: Gesamtlimit, dann Limit pro Kanal, dann Linearisierung, dann ICC, assistentengeführt.
- Spot-Farbbibliotheken (Pantone o. ä.), eigene Hausfarben-Datenbank, Farbersetzung (auch „Farbe X → Weiß“ oder „→ kein Druck“), Swatch-Charts.
- Step & Repeat, Nesting und Kacheln, die zur Druckzeit wiederholt werden (speichersparend).
- Ebenenvorschau mit sichtbarem Weiß und simuliertem Ergebnis auf Textil.
- Kostenrechnung vorab und nachträglich, aufgeteilt nach Tinte pro Kanal, Medium und Zeit, mit Berichtsexport.
- Hotfolder, Job-Presets und XML/JDF-Layouts für die Automatisierung.

## Anforderungen für unsere Software
1. **Weiß-Engine mit mehreren Quellen**, pro Job/Preset wählbar:
   - aus Alpha, mit anteiliger Deckung bei Halbtransparenz
   - aus Farbe, mit Schwelle
   - aus benanntem Spot-Kanal („Spot_White“/„White“ in PDF/PSD)
   - Modi Blend und Overwrite
2. **Weiß-Parameter**: Weißmenge %, Highlight-White % (Pixel ohne Farbe), Transparenz- und Farbschwelle, Choke/Spread in px oder mm (schnell, auch bei großen Gang Sheets), optional weniger Weiß unter dunklen Farben bzw. Schwarz als Tinte sparen (Knockout).
3. **Ebenenvorschau**: Farbe, Weiß und Kombination umschaltbar, Vorschau auf wählbarer Textilfarbe, Weiß sichtbar eingefärbt, Choke-Rand prüfbar.
4. **Kalibrier-Assistent**:
   - Gesamttintenlimit per Testchart, dann Limit pro Kanal inklusive W, dann Linearisierung (Messgerät optional, auch visuelle Auswahl am Chart), dann optional ICC.
   - Ergebnis als Medien-/Tintenprofil speichern, export- und importierbar.
5. **Farbersetzung und Spot-Bibliothek**: Farbe X wird zu Farbe Y, zu Weiß oder zu „nicht drucken“ (z. B. Schwarz-Hintergrund raus). Hausfarben-Datenbank, Swatch-/Farbfächer-Chart drucken, Pantone-Import nur bei rechtlich sauberer Quelle (?).
6. **Step & Repeat und Nesting**: Motiv × Anzahl, Abstand, Rotation, Spiegeln. Zum Rippen genügt eine Kachel, die beim Senden wiederholt wird.
7. **Kostenbericht pro Job**:
   - Tinte ml je Kanal (aus Tropfenzahl × Tropfenvolumen, kalibrierbar), Film m², Pulver (Schätzung), Zeit, Preis pro Stück
   - Vorab-Schätzung vor dem Druck und Protokoll danach, CSV-Export, Währung EUR/DKK
8. **Presets und Hotfolder**: Job-Presets (Medium, Weißmodus, Profil, Limits), überwachter Ordner im Node-Helper, Druckerprofile austauschbar für spätere Drucker.
9. **Einfach halten**: Standardmodus „automatisch“ mit sinnvollen Defaults (z. B. Choke 1–2 px bzw. Wert je Auflösung (?)). Profi-Regler nur unter „Erweitert“.

Quellen: ergosoftripsolutions.zohodesk.eu (Printing White Ink, Cost Calculation, Background Color Removal), rolanddg.eu (Ergosoft Roland Edition 3), inedit.freshdesk.com (DTF calibrate, Spot White XML, Release Notes), wasatch.com (Flexible White Ink for DTF, white_on_dark, costEstimator, Textile), dataplot.de (SoftRIP TX Brochure), helpdesk.caldera.com (White underlay, Choke Settings, DTF/DTG V2.0 Changelog).
