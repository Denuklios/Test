# 20 – Praktische DTF-Prozessparameter und Medien-Presets (XP-15000)

Quellen sind überwiegend Hersteller- und Händlerblogs (BCH, Caldera, HP, Printfactory, Ninja Transfers, xTool, Uninet, DTF Dallas u. a.). Alle Zahlen sind **Startwerte**, die man testen muss. Unabhängige Messreihen gibt es nicht.

## 1. Auflösung / Druckmodus (XP-15000)
- Gängig: **1440×1440 dpi** für Qualität und deckendes Weiß. Ein Nutzerbericht (BCH) nennt dafür: White Drop Medium, Dichte 50, 1440×1440, „mixed mode“ für Weiß. **720×1440** dient als schnellerer Standard- bzw. Entwurfsmodus.
- Laut BCH kommt schwaches Weiß oft von ungleichmäßiger Deckung und nicht von zu wenig Tinte. Eine stabile Y-Auflösung macht das Weiß gleichmäßiger. 1440×1440 lohnt sich vor allem, um Fehler zu verdecken, zum Beispiel bei einem alternden Kopf.
- Bidirektional ist schneller, bringt aber eher Streifen (Banding) und Versatz. Bei Banding empfehlen die Quellen: mehr Durchgänge/Qualität und **bidirektional aus**.
- Für Durchgänge (Passes) und Bi/Uni beim XP-15000 gibt es keine offizielle Vorgabe. Die Software sollte das daher pro Preset einstellbar machen und eine Testvorlage mitbringen.

## 2. Farbtintenlimit
- Für DTF gibt es keinen festen Standard. Der Wert hängt von Tinte, Folie und Presse ab. In der Praxis: **CMYK gesamt ca. 70–100 % bzw. 200–280 % TAC**. Zu viel Tinte führt zu Laufen, schlechtem Trocknen, Pulver haftet an nassen Stellen, Risse.
- Die Software braucht ein Limit pro Kanal und ein Gesamtlimit, dazu einen Stufenkeil als Testausdruck.

## 3. Weiß (Unterlage)
- Menge: meist **100–150 % relativ**, entspricht etwa dem 1,5- bis 2-fachen der Farbmenge bei voller Deckung. Caldera bietet „min/max white coverage“ (Standard 0–100 %). Printfactory nutzt ein automatisches Weißlimit, z. B. 100 % für dunkle Textilien, nach dem Test auf 95 % korrigiert.
- **Weiß abhängig von der Farbe:** unter dunklen, satten Farben mehr Weiß, unter hellen und Pastelltönen weniger (Ricoh „Color Contrast“). Das spart Tinte und macht den Transfer weicher.
- **Choke (Weiß schrumpfen):** typisch **2–5 px** (DTF-Blog), HP empfiehlt als Start 3 px. Pixel hängen von der Auflösung ab (2 px bei 300 dpi = 4 px bei 600 dpi). Deshalb intern in **mm** speichern, zum Beispiel 0,1–0,3 mm. Eine Gang-Sheet-App erlaubt 0,2–1,2 mm. Bei 1440 dpi entsprechen 0,1 mm etwa 5–6 px. Nicht doppelt choken, also nicht in Datei und RIP zugleich.
- Halbtransparente Pixel: Weiß nur ab einer Alpha-Schwelle drucken bzw. weich ausblenden. Sonst entstehen weiße Säume an Schatten und Kantenglättung.
- Optional: Schwarz durch Weglassen von Farbe erzeugen („Black knock-out“, das Textil scheint durch) und Weiß-Highlights.

## 4. Reihenfolge, Spiegeln
- DTF wird **gespiegelt** gedruckt, weil man durch die PET-Folie auf den Druck schaut. Die Farbe kommt zuerst auf die Folie, **danach Weiß darüber**, im selben Durchgang mit Versatz oder als zweiter Durchgang.
- Beim XP-15000-Umbau liegt Weiß meist auf den LC/LM- bzw. Rot/Grau-Kanälen. Die Ebenen-Reihenfolge und eine mögliche Verzögerung zwischen Farbe und Weiß sollten einstellbar sein.

## 5. Pulver, Trocknen, Aushärten
- Pulver auf den noch nassen Druck geben, überschüssiges gründlich abschütteln. Zu viel Pulver erzeugt raue weiße Ränder (Halo) und spröde Kanten.
- Aushärten: die Angaben gehen auseinander. Uninet: **120 °C / 120 s** (A3). Andere: max. 135 °C im Ofen, oder 160–170 °C für 2–3 min. Fürs Preset realistisch: **110–150 °C, 2–4 min** im Ofen, bzw. Presse im Schwebemodus (Hover). Fertig ist es, wenn das Pulver glänzend und „orangenhautartig“ geschmolzen ist.

## 6. Pressen
- Baumwolle: ca. **150–165 °C (300–330 °F), 10–15 s**, mittlerer bis fester Druck.
- Polyester: **ca. 135 °C (275 °F), 10–12 s**, wegen Farbmigration.
- Nachpressen nach dem Abziehen: 5–10 s, optional mit Backpapier.
- **Abziehen:** Heiß (sofort), warm (wenige Sekunden) oder kalt (vollständig auskühlen, laut Quelle ca. 10–15 s Abkühlen oder länger). Das hängt von der **Folie** ab, nicht vom Textil.
- Folientypen: PET 75 µm, Hot-Peel glänzend, Cold-Peel matt (matte Oberfläche), Warm-Peel, Doppelseitig matt (besserer Transport im XP-15000). Glitzer- und Metallic-Folien gibt es als Sonderfall.

## 7. Typische Fehler und wie die Software hilft
| Fehler | Ursache | Abhilfe in der Software |
|---|---|---|
| Weißer Rand/Halo | Weiß größer als die Farbe, Pulverreste, halbtransparente Kanten | Choke erhöhen, Alpha-Schwelle, Weiß nicht unter Kantenglättung legen |
| Farbiger Rand ohne Weiß | Choke zu groß | Choke senken (z. B. auf 1–2 px bei 720 dpi) |
| Streifen (Banding) | zu schnell, bidirektional, verstopfte Düsen, abgesetztes Weiß | mehr Durchgänge, unidirektional, Düsentest/Reinigung aus der Software, Weiß vorher schütteln/umwälzen, Vorschub kalibrieren |
| Pulver klebt an Flächen ohne Druck | Druck zu nass, Folie feucht/statisch | Farblimit/Weißmenge senken, Wartezeit vor dem Pulvern |
| Pulver haftet nicht | Weiß zu dünn | Weiß erhöhen, 1440er-Modus |
| Risse beim Dehnen/Waschen | zu viel Tinte/Weiß, Aushärten falsch | Weiß senken, farbabhängiges Weiß, Aushärthinweis im Preset |
| Kanten lösen sich | Druck/Zeit/Abziehen falsch | Pressparameter im Preset als Hinweis anzeigen |
| Farben stumpf | Weiß zu dünn, Farbe zu dünn | Weiß/Farblimit, ICC-Profil pro Folie |

## 8. Was als „Medien-Preset“ gespeichert wird
Ein Preset ist eine Kombination aus Folie, Tinte und Qualität. Beispiele:
- „Standard-Folie Hot Peel – Qualität“ (1440×1440, uni, Weiß 120 %, Choke 0,15 mm)
- „Standard-Folie Hot Peel – Schnell“ (720×1440, bi, Weiß 100 %)
- „Cold Peel matt“
- „Polyester / niedrige Temperatur“
- „Nur Weiß / Test“

Gespeichert werden: Auflösung, Durchgänge, Richtung, Tropfengröße, Farb-ICC, Farblimit gesamt und pro Kanal, Weißmenge, Weißmodus (voll / farbabhängig / Schwarz weglassen), Choke in mm, Alpha-Schwelle, Spiegeln, Reihenfolge Farbe→Weiß, Ränder und Vorschubkorrektur. Dazu als **reiner Prozesshinweis** (wird nur angezeigt, nicht an den Drucker geschickt): Aushärtung °C/min, Presse °C/s/Druck, Abziehart, Nachpressen.

## Anforderungen für unsere Software
1. **Medien-Presets** als JSON: anlegen, kopieren, exportieren/importieren. Vier bis fünf Standard-Presets mitliefern (Hot Peel Qualität/Schnell, Cold Peel matt, Polyester, Weiß-Test).
2. Druckmodi 720×1440 und 1440×1440, Durchgänge und Bi/Uni pro Preset. Standard: Qualität = 1440×1440 uni.
3. **Spiegeln standardmäßig AN**, Reihenfolge Farbe→Weiß fest im DTF-Modus.
4. Weißgenerierung: Weißmenge 0–200 % (Standard 120 %), Modus voll / farbabhängig / Schwarz weglassen, **Choke in mm** (Standard 0,15 mm, Umrechnung in px je nach dpi), Alpha-Schwelle (Standard ca. 50 %), mit Warnung vor doppeltem Choke.
5. Farbtintenlimit gesamt (Standard ca. 240 % TAC) und pro Kanal, Weißlimit getrennt davon.
6. Eingebaute **Testdrucke**: Stufenkeil Farbe/Weiß, Choke-Leiter (0–0,4 mm), Banding-/Durchgangstest, Düsentest.
7. Vorschau mit Weiß-Ebene und Choke-Kante (Halo vorher sichtbar machen).
8. Pro Preset Prozesshinweise (Aushärten, Pressen, Abziehart) auf dem Jobzettel bzw. im Druckdialog anzeigen.
9. Fehlerhilfe: Symptom auswählen (Halo, Banding, Risse, Pulver) und die Software schlägt eine konkrete Änderung am Preset vor.
10. Wartungserinnerung: Weiß umwälzen/schütteln, automatischer Düsentest nach längerer Pause.

### Quellen
- https://helpdesk.caldera.com/hc/en-us/articles/29224655665553--Choke-Settings-and-Color-Management-in-DTF-Printing
- https://lkc.hp.com/blog/hp-latex-white-ink-workflow-how-use-choke
- https://support.printfactory.cloud/portal/en/kb/articles/direct-t
- https://dtfgangsheetapp.pages.dev/blog/white-channel-explained
- https://quicktransfers.com/blogs/dtf/mastering-white-underbase-techniques-in-dtf-printing
- https://bchtechnologies.com/blogs/blog/optimizing-ek-print-studio-with-epson-xp15000-for-dtf-printing
- https://bchtechnologies.com/blogs/questions-and-answers/best-dtf-rip-settings-for-whiter-prints-why-the-ink-fill-maintenance-button-stops-after-5-seconds
- https://cdn.shopify.com/s/files/1/0224/5205/files/Uninet_DTF_Application_Instructions.pdf
- https://ninjatransfers.com/pages/applying-dtf-transfers-with-a-heat-press
- https://www.xtool.com/blogs/xtool-academy/the-ultimate-guide-to-dtf-heat-press-settings-for-flawless-transfers
- https://dtfcenter.com/blogs/dtf-transfer/troubleshooting-dtf-printing-fix-cracking-powder-issues-banding-and-more
- https://dtfdallas.com/blogs/news/dtf-troubleshooting-matrix-30-problems-30-fixes
- https://en.wikipedia.org/wiki/Direct-to-film_printing
