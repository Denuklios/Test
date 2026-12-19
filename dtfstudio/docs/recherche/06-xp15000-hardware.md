# 06 – Epson XP-15000 als DTF-Drucker: Hardware

Legende: [gesichert] = Epson-Datenblatt; [Community] = Umbau-Anbieter, Foren; [unsicher] = nicht verifiziert, vor Umsetzung messen.

## Original-Hardware
- **Tinten (original):** Claria Photo HD, Farbstofftinte (dye), 6 Einzelpatronen: 4x Serie 312 (Black/PK, Cyan, Magenta, Yellow) + 2x 314XL (**Red, Gray**) [gesichert]. Bei DTF wird alles durch Pigment-DTF-Tinte (CMYK + Weiß) in nachfüllbaren Patronen oder CISS ersetzt.
- **Druckkopf:** Epson Micro Piezo, **180 Düsen je Farbe x 6 Kanäle = 1080 Düsen** [gesichert, Epson NZ/EU-Datenblatt]. Ein Kanal = eine Düsenreihe pro Farbe. Wie die Reihen versetzt sind und welchen Düsenabstand sie haben (vermutlich 1/180" je Reihe, also native 180 dpi pro Farbe pro Durchgang), ist [unsicher].
- **Tropfen:** mindestens 1,5 pl, variable Tropfengröße (Variable-Sized Droplet Technology). Der Kopf kann also 3 Graustufen erzeugen: klein, mittel, groß [gesichert für 1,5 pl und VSDT]. Die genauen pl-Werte für mittel und groß sind nicht veröffentlicht [unsicher].
- **Max. Auflösung:** 5760 x 1440 dpi (Treiber) [gesichert]. Für DTF nutzen RIPs eher 720 x 1440 oder 1440 x 1440. Höhere Auflösung bringt bei DTF kaum etwas, kostet aber Zeit und Tinte [Community / unsicher].
- **Druckbreite:** bis A3+ / 13" (329 mm) Bogen, randlos bis 13 x 19" [gesichert]. Laut Epson ist im Treiber eine Länge bis **13 x 44" (330 x 1118 mm)** möglich [gesichert, Händler-Specs]. Längere Drucke („Banner“, Rolle) gehen nur über RIP oder Custom-Größe. Die Grenze kommt dann von Firmware und Treiber [unsicher, testen].
- **Papierwege:** 2 Frontkassetten (Kassette 1 Foto bis 5x7", Kassette 2 bis 13x19") und **hinterer Einzelblatteinzug** für Spezialmedien bis ca. 0,6 mm (23 mil) [gesichert]. Keine Rollenhalterung ab Werk.
- **Keine Weiß-Zirkulation.** Der Drucker hat keine Umwälzung, keine Kapselung für Weiß und keine Wärmeplatte [gesichert, da Consumer-Gerät].

## Typischer DTF-Umbau
- **Weiß-Kanäle:** Üblich ist **Red + Gray → Weiß (W1, W2)**. C, M, Y, K bleiben auf ihren Plätzen [Community, mehrere Quellen: BCH, TurboPrint-Forum, Tinten-Händler]. So stehen 2 Düsenreihen für Weiß zur Verfügung, also doppelte Weiß-Deckung pro Durchgang.
- **Physische Slot-Reihenfolge:** In keiner Quelle eindeutig belegt. Die Kanalreihenfolge im Druckkopf muss die Software konfigurierbar machen und per Düsentest prüfen [unsicher].
- **Firmware/Chips:** Oft wird zuerst eine chiplose Firmware oder ein Aktivierungsschlüssel aufgespielt, danach erfolgt der Umbau. Ohne diese Freischaltung kommen Fehler „Patrone nicht erkannt“ [Community, BCH].
- **Weiß-Handling (DIY):** Weiß-Tinte setzt sich ab (TiO2). Dagegen helfen Rührer bzw. Magnetrührer im CISS-Weißtank, tägliches Schütteln der Patronen, regelmäßige Reinigung oder Spülung nur des Weißkanals und weiße Testmuster vor jedem Job [Community].
- **Mechanik:** Sternräder (Pizza-Räder) werden oft entfernt, weil sie PET-Folie und frische Tinte zerkratzen. Ohne sie wird die Folienführung am Auslauf schlechter [Community, BCH].
- **Folieneinzug:** Meist A3/A3+-Folienbögen über den hinteren Einzug oder Kassette 2, teils Rollen-Umbau mit externem Halter. Transparente Folie wird vom Papiersensor oft nicht erkannt. Abhilfe: Klebeband oder Markierung am Folienrand, gerade und richtig tief einlegen. Steht im RIP der falsche Einzug, kommt die Fehlermeldung „Paper Out in Paper Cassette“ [Community, BCH].
- **Verlust am Rand:** Am Anfang und manchmal am Ende des Bogens gehen ca. 1,5–2" (38–50 mm) Folie verloren, weil der Einzug und die Ränder Platz brauchen [Community].
- **Ablauf:** RIP druckt CMYK und Weiß-Unterleger im selben Durchgang. Weiß und Farbe liegen auf verschiedenen Düsenreihen, die Weiß-Ebene liegt „hinter“ der Farbe. Bei DTF wird **gespiegelt** gedruckt: zuerst Farbe auf die Folie, dann Weiß darüber. Danach folgen Pulver und Aushärten.

## Vergleich mit anderen Spendergeräten (DTF-Sicht)
| Modell | Tinten original | Düsen/Farbe | Breite | DTF-Weiß üblich in | Bemerkung |
|---|---|---|---|---|---|
| **XP-15000** | C M Y PK R Gy (dye) | 180 | A3+ 329 mm | **R + Gy** | billig, Patronen, Standard bei AcroRIP/CADlink |
| **ET-8550** | C M Y PK MK Gy (EcoTank) | 180 [unsicher] | A3+ 329 mm | meist 2 Kanäle, z. B. MK/Gy [unsicher] | Tanks statt Patronen, teurer, All-in-One mit Scanner |
| **L1800** | C M Y K LC LM | **90** | A3+ 329 mm | **LC + LM** | Klassiker, aber langsam (halbe Düsen) |
| **P800** | 9 Farben UltraChrome HD (PK/MK-Umschaltung) | 180 | A2 / 17" (432 mm), Rolle optional | mehrere freie Kanäle [unsicher] | teuer, breiter, kaum DTF-Profile verbreitet |

- Der XP-15000 hat doppelt so viele Düsen pro Farbe wie der L1800 und druckt daher etwa doppelt so schnell. Er ist kompakt und günstig. Nachteile: Patronen bzw. CISS, kein Original-Rolleneinzug, Feed-Probleme mit Folie [Community].

## Anforderungen für unsere Software
1. **Kanal-Mapping frei konfigurierbar:** 6 physische Kanäle. Voreinstellung XP-15000 DTF: K, C, M, Y = Farbe, **Red = W1, Gray = W2**. Die Reihenfolge muss sich umstellen lassen, dazu ein Düsentest-Muster pro Kanal mit Beschriftung.
2. **Druckerprofile als Daten** (JSON) statt fest im Code. Ein Profil enthält Düsen pro Kanal (180 bzw. 90), mögliche Auflösungen, maximale Breite und maximale Länge. So kommen L1800, ET-8550 und P800 später leicht dazu.
3. **Weiß-Steuerung:** Unterleger (Choke/Schrumpfen in px), Weiß-Deckung in %, Weiß auf 1 oder 2 Kanäle verteilen, Weiß nur unter Farbe, Schwarz-Knockout (kein Weiß unter Schwarz oder dunklen Stellen, optional).
4. **Spiegeln standardmäßig an** für DTF. Druckreihenfolge im selben Durchgang: Farbe vor Weiß, gleichzeitige Ausgabe auf getrennten Kanälen.
5. **Auflösungsmodi:** 720x1440 und 1440x1440 als Standard (5760 nicht nötig). Uni- und bidirektional wählbar, Tropfengrößen klein/mittel/groß einzeln steuerbar.
6. **Medien:** Breite höchstens 329 mm, Ränder konfigurierbar. Startverlust ca. 40–50 mm am Folienanfang einplanen und anzeigen. Einzug wählbar (hinten, Kassette 2, Rolle). Längen bis 1118 mm sicher, längere „Banner“ als experimentell kennzeichnen [unsicher].
7. **Nesting** mehrerer Motive auf A3+ bzw. die Rollenlänge, mit Folienverbrauch und Tintenschätzung pro Kanal.
8. **Wartungsfunktionen:** Düsentest, Reinigung nur des Weißkanals (falls über Treiber/ESC-P möglich, sonst einen „Weiß-Spülbogen“ drucken), Erinnerung „Weiß schütteln oder rühren“ beim Start und nach Pausen.
9. **Klare Fehlermeldungen** bei Feed-Problemen, z. B. „Folie nicht erkannt – Klebestreifen am Rand / Einzug im Profil prüfen“.
10. **Offene Punkte zum Messen am echten Gerät:** physische Kanalreihenfolge im Kopf, Düsenabstand und Versatz der Reihen, tatsächliche Längengrenze über den RIP-Weg, pl-Werte der Tropfenstufen.

Quellen: epson.co.nz/products/inkjet/XP-15000_Specs.asp; epson.com.au XP-15000; B&H/Adorama XP-15000 Specs (13x44", 23 mil, 312/314XL-Patronen); bchtechnologies.com (Q&A zu DTF-Umbau, Sternrädern, Folieneinzug, AcroRIP-Feed-Fehler, White-on-black mit R+Gy); turboprint.info Forum „DTF – White in GY R“; winnerjet.com (L1800 als Einsteiger); rtings.com (XP-15000 vs. ET-8550).
