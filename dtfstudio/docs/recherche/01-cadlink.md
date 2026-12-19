# 01 – CADlink / Fiery Digital Factory DTF Edition (v10/v11, Ausblick v12)

Quellenlage: offizielle Spec-Sheets/Brochure (v10, v11), CADlink-Support-Artikel (Choke), Händlerseiten (DTGPro, swingdesign, dtfgears) und ein Hochschul-SOP. Kein Zugriff auf das Handbuch. **[U]** = unsicher/aus Erinnerung/nur Händlerangabe.

## Produkt & Marktstellung
- Hersteller CADlink, seit 2022/23 Teil von EFI/Fiery („Fiery Digital Factory“). v11 erschien im Mai 2023, v12/12.2 ist aktuell.
- Editionen nach Druckerklasse: **Desktop** (Epson-Umbauten wie XP-15000, L1800, L805, ET-8550, P400/P600/P800), **Wide Format** (24"+, chinesische i3200/XP600-Maschinen) und Roland-Edition. Lizenz per Dongle/Code, 15-Tage-Testversion.
- XP-15000-Unterstützung: Händler-Listings nennen Profile „Epson XP-15000 DTF“ und „XP-15000 DTF v2“ (CMYK + W über LC/LM-Kanäle) **[U, Kanalbelegung]**.
- Warum Marktführer: (1) White wird ohne Dateivorbereitung **automatisch aus der Transparenz** erzeugt, (2) fertige, kalibrierte Druckmodi und ICC-Profile pro Drucker/Tinte/Folie (Plug-and-play), (3) Druck direkt aus Photoshop/Illustrator/Corel über Plugin/Druckertreiber, (4) Queue-Workflow mit Hotfolders und Nesting, (5) Tintenkosten-Rechner, (6) großes Händlernetz und weltweit etablierte Profile.

## UI-Aufbau (Queue-zentriert)
- **Mehrere Queues** (je Drucker bzw. Druckmodus). Jede Queue hat Tabs/Listen für **Hold** (Warteschlange), **Print/Active** und **Printed/Archiv** **[U, Tab-Namen]**. Jobs lassen sich duplizieren, zusammenführen (Nest) oder erneut drucken.
- Mitte: **Vorschau** des Layouts auf der Medienbreite mit Lineal. Es gibt eine Ansicht nur der Farbe, nur des Weißkanals und eine Composite-Ansicht **[U]**.
- **Job Properties** (Doppelklick auf einen Job) mit diesen Bereichen:
  - Größe/Skalierung/Rotation/Spiegelung (Spiegeln ist bei DTF Standard)
  - Kopien/Step&Repeat, Abstand
  - Crop
  - Print Mode
  - Color/Easy Color Adjustments: Helligkeit, Kontrast, Sättigung, Farbtöne/Kurven, und einen Bereich **Underbase** mit Choke und Weißmenge
  - Ersetzen/Entfernen von Farben („Color to transparent“/Knockout)
- **Queue Wizard**: druckt Testreihen, z. B. mehrere Choke-Werte nebeneinander (offiziell belegt).
- **Print Mode Manager**: Auflösung (z. B. 1440×1440 / 720×1440 / 1440×720 dpi), Pässe, uni-/bidirektional, Tintenlimits pro Kanal, Weißmenge, Default-Choke und ICC-Profil **[U, genaue Feldnamen]**. Wichtig laut CADlink: Ein in der Queue geänderter Choke **geht beim Wechsel des Druckmodus verloren**. Dauerhaft wird er nur im Print Mode (Processing options) gespeichert.

## Weiß-Generierung (Kernfunktion)
- **Auto-White aus Alpha**: Wo Pixel deckend sind, kommt Weiß darunter, und teiltransparente Pixel bekommen anteilig Weiß (weiche Kanten/Schatten). Keine Spot-Kanäle nötig.
- **Underbase vs. Highlight White**: Das Underbase liegt unter der Farbe, Highlight-Weiß ist zusätzliches Weiß in hellen/weißen Bildbereichen für „echte“ Weißtöne. In v11 neu und patentangemeldet: **Single-Pass Underbase + Highlight** mit getrennten Tintenmengen in einem Durchgang statt zweitem Pass (schneller, weißere Weißtöne).
- **Choke** (Schrumpfen des Weiß an den Kanten, damit es nicht übersteht): per Job (Easy Color Adjustments → Underbase) oder als Default im Print Mode. Typisch sind 1–3 px bei 1440 dpi **[U, Default]**. In v12 kommt laut Händlern zusätzlich „Spread“ hinzu.
- Weißdichte/Opazität und Underbase-Volumen sind getrennt einstellbar. v12 bringt laut Händlern „Underbase Thinning“ (bis −30 % Weiß **[U, Marketing]**) und mehr Detailkontrolle über das Underbase (v12.2).
- **Knockout**: Eine wählbare Farbe (typisch Schwarz für schwarze Shirts, oder Weiß bzw. ein Hintergrund) wird transparent gemacht, damit kein Weiß/keine Tinte darunter liegt und die Shirtfarbe durchscheint. Dazu kommen Toleranz und Hintergrund-Entfernung **[U, genaue Bezeichnung]**. Ein „Smart White“-Feature unter diesem Namen ist **nicht belegt**.

## Produktion
- **Hotfolders** (offiziell): Ein überwachter Ordner wird automatisch einer Queue/einem Druckmodus zugeordnet. v11 bringt **AJS** (Automated Job Submission), das Dateien nach Produktionsanforderung filtert und direkt an Queue/Drucker leitet.
- **Auto-Nesting** von Jobs auf der Rollen- bzw. Blattbreite, dazu Step&Repeat. v12 bringt einen **Gang Sheet Builder** (Bulk-Import, Nesting oder Freiform, Auto-Crop, Labels/Notizen, Vorschau) und Multi-Lane.
- **Tintenkosten-Schätzung**: Ein Ergebnis-Tab zeigt ml je Kanal und Kosten nach hinterlegtem Preis pro ml. Laut SOP gilt das nur pro Bild, bei Nests muss man jedes Bild einzeln rechnen (Schwäche!).
- Farbmanagement: ICC-Input/Output, Rendering Intent, Spot-Farbersetzung und Graubalance. v12.2 warnt, wenn das ICC-Profil nicht zur Tintenkonfiguration passt.
- Eingabeformate: PNG, TIFF, PDF, EPS, JPG, PSD, AI/SVG **[U, Vollständigkeit]**, außerdem Druckertreiber-Port aus Grafikprogrammen.
- Weitere Funktionen: Druckkopfreinigung/Düsentest, Medienvorschub, Schnittmarken und Job-Labels.

## Anforderungen für unsere Software
1. **Auto-White aus Alpha** als Standard: Weiß = f(Alpha), anteilig bei Halbtransparenz. Option „Weiß unter halbtransparenten Pixeln halftonen statt abschneiden“.
2. **Getrennte Regler** für Underbase-Menge (%), Highlight-Weiß (%) mit Schwelle für Helligkeit/L* und Gesamt-Weißlimit. Beides in **einem Pass** drucken (Weiß- und Farbdüsen-Offset), zweiter Pass optional.
3. **Choke in px/mm** (Default 2 px @1440 dpi) plus **Spread**. Der Wert wird im Druckmodus gespeichert, kann pro Job überschrieben werden und geht beim Moduswechsel **nicht** verloren (CADlink-Schwäche vermeiden).
4. **Knockout**: Farbe wählen (Pipette, Toleranz ΔE), Presets „Schwarz ausstanzen“ und „Weißen Hintergrund entfernen“, optional Weiß-Halftone in dunklen Bereichen (Shirtfarbe nutzen).
5. **Vorschau** mit Umschalter Farbe / Weiß / Composite auf simulierter Shirtfarbe sowie Live-Vorschau bei Choke-Änderung.
6. **Queue-Modell**: mehrere Queues (je Drucker/Modus) mit den Zuständen Hold → Drucken → Gedruckt (Archiv, Nachdruck mit einem Klick).
7. **Druckmodus-Presets** für das XP-15000 (z. B. 720×1440 „Schnell“, 1440×1440 „Qualität“), Pässe, Bidirektional, Tintenlimit je Kanal und ICC-Profil. Export/Import der Modi als Datei, damit später weitere Drucker möglich sind.
8. **Testdruck-Assistent** (wie Queue Wizard): Choke-, Weißmengen- und Tintenlimit-Reihen auf einem Streifen.
9. **Hotfolder** je Queue/Preset mit automatischem Import und optionalem Auto-Druck.
10. **Nesting/Gang Sheet**: automatisches Packen auf 330 mm Rollenbreite (Abstand in mm, Rotation erlaubt), Freiform-Verschieben, Step&Repeat, Labels/Schnittmarken und die Anzeige der verbrauchten Folienlänge.
11. **Kostenrechner für das gesamte Gang Sheet** (Fehler von CADlink vermeiden): ml je Kanal aus der tatsächlich gerasterten Tropfenzahl × Tropfenvolumen, Preis/ml je Tinte, Folie/m und Pulver. Ausgabe als Kosten pro Motiv und pro Blatt.
12. Automatisch **spiegeln** im DTF-Modus und Warnungen bei zu niedriger Auflösung (<200 dpi effektiv) oder fehlender Transparenz.
13. Wartung: Düsentest, Kopfreinigung und Vorschub direkt aus der UI.
14. Einfache Farbkorrektur pro Job: Helligkeit, Kontrast, Sättigung, Gamma. Warnung bei einem ICC-Profil, das nicht zum Tinten-Setup passt.

Quellen: cadlink.com/?p=15468 (Choke), marketing.cadlink.com DF11dtf Brochure, CADlink DTF Spec-Sheet (Shopify-CDN), dtgpro.com/cicproduct/cadlink11 und cadlink12, swingdesign.com, printing.org (v11-Release), UNL Innovation Studio SOP, xinflyinggroup.com (v12, unsicher).
