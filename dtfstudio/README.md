# DTFStudio – DTF-RIP für den Epson XP-15000 (DTF-Umbau)

Eigenständige RIP-Software für Direct-to-Film: Motive laden → automatisch anordnen → Weiß-Unterleger,
Farbseparation, Rasterung (3 Tropfengrößen) → direkt als ESC/P2 an den Drucker. Kein Dongle, kein Epson-Treiber-Rendering.

## Start (Windows)
Einmalig Node.js (LTS) installieren, dann **`start-dtfstudio.bat`** doppelklicken → Browser öffnet `http://localhost:8095`.
Daten (Einstellungen, Auftragsarchiv) liegen in `data/` und werden bei Updates nie überschrieben.

## Funktionen
- Weiß aus Transparenz: Choke in mm, Weißmenge, Highlight-Weiß, Weiß unter Schwarz weglassen, „Weiß nach Farbe“ (eigene Düsenhälfte → Weiß liegt oben)
- Farbe ohne Messprofil: GCR, Gesamtfarbauftrag (TAC), Kanal-Limit, Sättigung/Helligkeit/Kontrast, Linearisierungskurven vorbereitet
- Rasterung: Blue-Noise-Maske 128², 3 Tropfengrößen, Kanäle gegeneinander versetzt
- Eigener Softweave (180 Düsen, 1/180"), Düsenreihen-Versatz je Farbe, Modi 720², 1440×720, 1440², 1440² fein
- Nesting nach Kontur oder Rechteck, Rolle 33 cm / A3+ / A4, Kopien, Drehen, Hintergrund entfernen (Pipette)
- Kosten vorab (Schätzung) und nach dem RIP (gezählte Tropfen), Auftragsarchiv mit Nachdruck und CSV
- Wartung: Düsentest, Reinigung, Kanaltest, Weiß-Erinnerung, Protokoll
- Druckerwahl Windows (RAW über winspool, PowerShell), Netzwerk (TCP 9100), Linux/Mac (`lp -o raw`)
- Farbregeln je Motiv (Farbe → ohne Weiß / als Weiß drucken / nicht drucken), Weiß vergrößern (Spread: negativer Wert bei „Weiß schrumpfen“)
- Kalibrierung: Tintenrampe drucken, Grenze je Kanal (C, M, Y, K, Weiß) eintragen; Druckzeit-Schätzung mit Zeitfaktor
- Hotfolder (`data/hotfolder`) mit Auto-Druck, Raster-Wiederholung (Spalten × Reihen)
- Kanalbelegung frei (Standard XP-15000: Rot + Grau = Weiß); weitere Drucker = neues Profil in `engine/profiles.js`
- Automatische Updates bei jedem Start von `www.wunsch-fabrik.dk/kalender/dtfstudio/`
- Oberfläche Deutsch / Englisch / Dänisch

## Tests
`node tests/escp2.test.js && node tests/rip.test.js` – prüft u. a., dass jeder Tropfen in jedem Modus genau einmal an der richtigen Stelle landet.

## Noch nicht enthalten (gegenüber Profi-RIPs)
ICC-Profile/Messgerät-Anbindung, Spotfarb-Bibliothek, Schnittmarken/Barcode, Druck direkt aus Photoshop/Illustrator, Mehrfach-Drucker.

## Noch am echten Drucker zu prüfen
Düsenreihen-Versatz, Einzugs-Code (PP) und Tropfenvolumen stammen aus öffentlichen Gutenprint-Daten bzw. Schätzungen.
Erster Test: „Kanaltest drucken“ auf Folie, dann Testbild.

## Neue Version
`version.json` → `versionCode` erhöhen, mit `[hochladen]` in der Commit-Nachricht committen (Workflow `.github/workflows/dtfstudio-hochladen.yml`).

Epson und XP-15000 sind Marken der Seiko Epson Corporation. DTFStudio ist ein unabhängiges Programm.

## Wartung (ab 1.2.0)
- **Füllstand (geschätzt)** je Kanal und Wastetank, „Neu gefüllt“ / „Zurückgesetzt“ setzt den Zähler zurück.
- **Erinnerungen** (Patronen/Chip, Wastetank, Düsentest, Weiß schütteln) mit eigenem Intervall; Banner beim Start.
- **Automatik**: Der Helfer sendet Düsentest/Kopfreinigung im Intervall selbst (nur solange er läuft).
- Die Zähler im Drucker selbst lassen sich nicht aus DTFStudio zurücksetzen.
- **Knockout (Pipette)** als Knopf in der Werkzeugleiste.

## Funktionen nach Vorbild von CADlink / AcroRIP / DevStudio (1.3.0)
Kurveneditor je Kanal (Alle/C/M/Y/K), Farb-Tropfengröße, Druckrichtung (bi/uni), speicherbare Druckeinstellungen, Bildinformation.
Nicht enthalten: ICC-Profile-Import, Hintergrund-adaptive Profile (BGAP).

## 1.4.0
- **Barcode** (Code 128) unter dem Job, Text frei oder Datum/Uhrzeit.
- **Neon**: Schächte können „Neon-Pink/-Gelb/-Grün/-Orange“ bekommen (Tinte muss wirklich eingefüllt sein, ersetzt einen Weiß- oder Farb-Schacht). Dazu „Leuchtfarben-Boost“ (Sättigung, weniger Schwarz).
- **PDF-Import** (pdf.js, lokal in `web/vendor`), jede Seite ein Motiv, Transparenz bleibt erhalten.
- **Photoshop / Illustrator**: Skript unter Einstellungen → Hotfolder laden; exportiert das Dokument als PNG in den Hotfolder.
- **Photoshop-Knockout (scharfe Kanten)**: `integration/DTFStudio-Knockout.jsx`, Download unter Einstellungen → Hotfolder. Bis 6 Farben per Hex/Vordergrundfarbe oder Farbaufnahme-Punkte, Toleranz, harte Kanten, Kante ±3 px gegen Halo, optional direkt an DTFStudio senden. Nicht in Photoshop getestet.
- **Photoshop-Aktionssatz (.atn)**: `integration/DTFStudio-Knockout.atn` (Download wie oben). Doppelklick oder Fenster → Aktionen → Menü → Aktionen laden. Enthält „0 Hintergrund in Ebene wandeln“, „1 Knockout – Farbe mit Pipette wählen (scharf)“ (Farbbereich-Dialog) und feste Aktionen für Weiß, Schwarz, Grün, Magenta, Blau, Rot, Gelb, Cyan. Harte Kanten über Alpha-Kanal + Schwellenwert 128, danach 1 px erweitern gegen Halo. Erzeugt von `tools/make-atn.py` (Prüfung: `tools/check-atn.py`). In Photoshop nicht getestet.

## Start als Programm
`DTFStudio.vbs` doppelklicken (oder `Verknuepfung-auf-Desktop-anlegen.bat` einmal ausführen): DTFStudio öffnet sich als eigenes Fenster ohne Adresszeile, ohne Konsole. Fenster schließen beendet alles. `start-dtfstudio.bat` geht weiterhin (Browser).

## Aufträge aus dem Auftragsprogramm (Wunsch-Fabrik)
Das Auftragsprogramm schickt per Knopf „An DTFStudio senden“ (Auftrag mit DTF-Position) die Druckvorlage an `http://localhost:8095/api/auftrag` (nur von wunsch-fabrik.dk erlaubt). DTFStudio legt sie mit Auftragsnummer, Kunde und Stückzahl in die Job-Liste und hängt einen Barcode (Code 128, Auftragsnummer) als Streifen unter das Motiv. Größe: „bis a × b cm“ aus dem Produktnamen. Den Barcode vor dem Pressen abschneiden. Scannen am Pressplatz: Nummer ins Suchfeld des Auftragsprogramms. Der Knopf-Patch liegt in `integration/auftraege-dtf-knopf.patch`.
