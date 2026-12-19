# 13 – Job-/Warteschlangen-Verwaltung und Kostenrechnung (DTF-RIP, Epson XP-15000)

## 1. Wie professionelle RIPs Jobs verwalten
Vorbilder sind CADlink Digital Factory DTF, Flexi/SAi, AcroRIP, Cobra/Maintop und Neostampa. Was sie gemeinsam haben:
- **Warteschlange (Queue)** mit den Zuständen *Neu → Wird gerippt → Bereit/Halten → Druckt → Fertig/Fehler*. Jobs lassen sich per Drag-and-drop umsortieren. Gedruckt wird automatisch oder manuell ("Auto-Scheduling vs. Manual"). Ein angehaltener Job ist schon gerippt und lässt sich ohne neues Rippen starten.
- **Halten / Drucken / Nachdrucken**: Nachdruck aus der Historie mit Anzahl-Kopien. Optional nur ein Ausschnitt, zum Beispiel die letzten 20 cm nach einem Folienriss oder einem Banding-Problem.
- **Job-Historie / Archiv** mit Datum, Datei, Vorschaubild, Profil, Maße, Folienlänge, Tinte pro Kanal, Kosten, Druckzeit und Status (abgebrochen bei x %). Die Historie lässt sich nach Kunde und Datum durchsuchen und als CSV exportieren. Die DF-Spezifikation nennt dafür "job archiving, history, print status and job logs".
- **Hot Folders**: überwachte Ordner, jeder mit einer festen Job-Vorlage (Profil, Weiß-Einstellungen, Spiegeln, Nesting). Eine abgelegte PNG/PDF/TIFF wird automatisch gerippt und je nach Vorlage gehalten oder gedruckt. Das ist praktisch für Gangsheets aus Webshops.
- **Job-Vorlagen / Presets** bündeln Medium, Auflösung, Passes, Weißmodus (Unterleger, Choke, Weiß-Dichte), Farbprofil, Tintenlimit, Spiegelung, Ränder und Kopien. Sie sind benannt, z. B. "Dunkles Shirt – Hohe Qualität", "Helles Shirt – ohne Weiß" oder "Schnell".
- **Kostenrechnung**: DF hat ein Werkzeug, das Tinte in Litern abrechnet. Eingegeben werden Preise pro Tank oder Liter, angezeigt werden die Kosten pro Job. Viele chinesische RIPs zeigen die Tinte als "ink statistics" pro Kanal nach dem Rippen.

## 2. Formeln für den Tintenverbrauch
Der RIP kennt nach dem Rastern jeden Punkt mit seiner Tropfengröße. Daraus folgt:

```
ml_kanal = Σ_größe ( Anzahl_Punkte[größe] × pl[größe] ) × 1e-9      (1 pl = 1e-9 ml)
ml_kanal_real = ml_kanal × (1 + Zuschlag_Wartung)                   (Reinigung, Weiß-Zirkulation: 10–20 %)
```
- XP-15000: Mindesttropfen 1,5 pl (variabel), 180 Düsen pro Farbe. Bei DTF-Umbauten sind die 6 Kanäle meist als C, M, Y, K, W, W belegt.
- Ein Rastergitter von 1440×1440 dpi hat (1440/0,0254)² ≈ **3,2 Mrd. Punktpositionen pro m²**. Bei 100 % Deckung und durchschnittlich 3 pl ergibt das rund 9,6 ml/m² pro Kanal.
- Die Volumina für kleine, mittlere und große Tropfen (S/M/L) gibt Epson nicht an. Als **Startwerte** nehmen wir S = 1,5 pl, M ≈ 4 pl und L ≈ 8 pl. Sie sind in den Einstellungen änderbar und werden über die Kalibrierung angepasst: Füllstand vorher und nachher messen und die Testfläche durch die gemessene ml teilen. Der Faktor wird pro Kanal gespeichert.
- **Vorschau vor dem Druck**: Aus der gerasterten Vorschau, oder schneller aus der Deckung pro Kanal × Tintenlimit × ml/m² bei 100 %, wird eine Schätzung in ml pro Kanal berechnet. Sie wird als Balken pro Kanal angezeigt, dazu eine Heatmap der Weiß-Deckung.

**Richtwerte aus der Praxis** (bezogen auf die bedruckte Fläche, nicht die Folienfläche):
- CMYK zusammen: ca. 50–75 ml/m² (5–7 ml/ft²)
- Weiß (Unterleger 100 %): ca. 35–90 ml/m², teils über 100. Weiß macht 40–60 % der gesamten Tinte aus.
- Ein britisches Kostenbeispiel rechnet pauschal mit 40 ml/m² Tinte. Herstellerangaben zur Reichweite wie "1 L = 70–90 m²" sind deutlich zu optimistisch.
- **Standardwert unserer Software ohne Kalibrierung**: Farbe 12 ml/m² pro Kanal bei 100 % Deckung, Weiß 60 ml/m² bei 100 % Unterleger.

## 3. Verbrauch von Folie und Pulver
```
Folie_m²   = Rollenbreite_m × verbrauchte_Länge_m   (inkl. Vor-/Nachlauf, Abstand zwischen Jobs)
Pulver_g   = bedruckte_Fläche_m² × g_pro_m²          (Pulver haftet nur auf nasser Tinte)
```
- Pulververbrauch: ein Praxisbeispiel nennt ca. 24 g/m². **Standardwert: 25 g/m² bedruckte Fläche** plus 10 % Schwund.
- Die bedruckte Fläche ist die Anzahl der Pixel mit Weiß oder Farbe × Pixelfläche. Der RIP kennt sie exakt aus der Weiß-Maske.

## 4. Standardpreise (EUR, Endkunde Deutschland 2026, alle in den Einstellungen änderbar)
| Material | Standardpreis | Spanne laut Recherche |
|---|---|---|
| DTF-Farbtinte CMYK | **35 €/L** | 25–60 €/L |
| DTF-Weißtinte | **45 €/L** | 35–70 €/L (500 ml ab ca. 25 €) |
| DTF-Folie 30–33 cm × 100 m | **60 €/Rolle → ca. 1,90 €/m²** (2,00 €/m² bei 30 cm) | 45–100 €/Rolle; 60 cm × 100 m ab 75 € |
| Schmelzpulver | **20 €/kg** | 18–35 €/kg (Ausreißer bis 120 €) |
| Strom (Drucker + Ofen/Presse) | 0,35 €/kWh, pauschal 0,05 €/m² | |
| Optional: Arbeitszeit, Aufschlag/Marge | 0 € / 0 % | |

**Beispiel für 1 m² Folie bei 60 % bedruckter Fläche** (0,6 m², Weiß 100 %, CMYK durchschnittlich 50 % pro Kanal):
Weiß 0,6 × 60 = 36 ml → 1,62 € · CMYK 0,6 × 4 × 12 × 0,5 = 14 ml → 0,50 € · Folie 2,00 € · Pulver 0,6 × 25 g = 15 g → 0,30 € · Zuschlag Wartung 15 % auf Tinte → 0,32 € ⇒ **ca. 4,75 €/m², bei 30 cm Breite ca. 1,40 € pro laufendem Meter**. Das passt zu den Preisen am Markt (DTF-Meterware 10–16 €/m Verkauf).

## 5. Schätzung der Druckzeit
```
Bandhöhe_mm   = 180 Düsen / Düsen-dpi × 25,4 / Passes          (XP-15000: 180 dpi Düsenabstand → 25,4 mm / Passes)
Anzahl_Bahnen = Joblänge_mm / Bandhöhe_mm
Zeit_s        = Anzahl_Bahnen × (Bahnzeit_s(Druckbreite, uni/bidirektional)) + Vorschub + Reinigungspausen
```
- Die Bahnzeit wird pro Modus einmal kalibriert: Testdruck mit Stoppuhr, oder die Software misst das automatisch beim ersten echten Job und speichert den Mittelwert.
- Startwerte: ca. 1,0 s pro Bahn bei voller A3+-Breite in bidirektionalem Druck. In Erfahrungsberichten braucht ein A3-Druck mit Weiß in hoher Qualität 4–8 min, Entwurf ca. 2–3 min.
- Nach jedem gedruckten Job wird die Formel mit der gemessenen Zeit nachgeschärft (gleitender Mittelwert pro Preset).

## 6. Kostenbericht pro Job
Inhalt: Vorschaubild, Maße, Folienlänge/-fläche, bedruckte Fläche, ml pro Kanal (C, M, Y, K, W), Pulver in g und die Kosten je Position. Dazu Summe, Kosten pro Stück (bei Nesting: pro Motiv anteilig nach Fläche), Druckzeit geschätzt und tatsächlich, Verkaufspreis-Vorschlag (Kosten × Aufschlag) sowie PDF- oder CSV-Export. Monatsübersicht: verbrauchte Tinte, Folie und Pulver sowie eine Warnung bei niedrigem Tankfüllstand (Verbrauch seit dem letzten "Tank gefüllt").

Quellen: [CADlink DF DTF Specs](https://cdn.shopify.com/s/files/1/0224/5205/files/Digital_Factory_CADlink_DTF_RIP_Software_Specs.pdf), [Sublimet DF v10](https://www.sublimet.com/en/software-rip-cadlink-digital-factory-v10-dtf/), [Epson XP-15000 Specs](https://www.epson.com.au/products/inkjet/XP-15000.asp), [programminginsider DTF ink guide](https://programminginsider.com/dtf-printer-ink-complete-guide-for-print-shops-in-2026/), [eazydtf ink consumption](https://eazydtf.com/blogs/blog/how-to-reduce-ink-consumption-and-dtf-printing-costs), [m8d.io UK cost per shirt](https://m8d.io/en/best-dtf-printer-uk/), [procolored cost estimate](https://procolored.com/blogs/news/how-to-estimate-and-reduce-dtf-printing-cost), [tissus-print price](https://www.tissus-print.com/en/blog/dtf-printing-price-the-real-cost-explained-with-our-profitability-calculator), eBay.de- und atlantavinylstore-Angebote für Tinte, Folie und Pulver.

## Anforderungen für unsere Software
1. **Warteschlange** mit den Zuständen Neu/Rippen/Halten/Druckt/Fertig/Fehler, Umsortieren per Drag-and-drop und einem Schalter "Automatisch drucken" (an/aus). Ein angehaltener Job ist schon gerippt und startet sofort.
2. **Nachdruck** aus der Historie mit Kopienzahl und optional nur einem Teilbereich (ab y cm). Abgebrochene Jobs zeigen den Fortschritt in %.
3. **Historie/Archiv** mit Vorschaubild, allen Einstellungen, Verbrauch, Kosten und Zeit. Suche, Filter nach Datum und Kunde, CSV-Export. Die Daten werden NIE bei Updates überschrieben.
4. **Hot Folders**: beliebig viele überwachte Ordner, jedem ist ein Preset zugeordnet (Aktion: Halten oder Drucken). Fertige Dateien wandern in einen Unterordner "erledigt".
5. **Presets** (benannt, mit Werkseinstellungen für hell, dunkel und schnell), die mit einem Klick auf einen Job angewendet werden. Einfach halten: die Standardauswahl genügt für 90 % der Fälle.
6. **Tintenberechnung** aus der echten Punktzählung pro Tropfengröße × pl, mit Kalibrierfaktor pro Kanal und Wartungszuschlag (Standard 15 %). Schnelle Schätzung schon vor dem Rippen.
7. **Verbrauchsvorschau**: ml pro Kanal als Balken, bedruckte Fläche, Folienlänge, Pulver in g, Kosten in € und Druckzeit. Alles sichtbar, BEVOR "Drucken" gedrückt wird.
8. **Preiseinstellungen** mit diesen Standardwerten: Farbe 35 €/L, Weiß 45 €/L, Folie 60 €/100 m bei 33 cm, Pulver 20 €/kg bei 25 g/m², Strom 0,05 €/m², Aufschlag 0 %. Preise pro Rolle, Flasche oder kg eingeben, die Software rechnet sie um.
9. **Druckzeit-Schätzung** aus Bahnen × Bahnzeit pro Modus, die nach jedem Druck mit der gemessenen Zeit selbst lernt.
10. **Kostenbericht** als PDF/CSV pro Job (Kosten pro Motiv anteilig bei Gangsheets, Verkaufspreis-Vorschlag) und eine Monatsübersicht. Dazu ein Füllstand-Zähler pro Tank mit einem Knopf "Tank aufgefüllt" und einer Warnung bei niedrigem Füllstand.
