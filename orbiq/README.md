# Orbiq (Android, intern „drehfoto“) – Gegenstände rundherum fotografieren, auf der Website drehbar

Download: https://www.wunsch-fabrik.dk/projekte/orbiq/ – danach aktualisiert sich die App selbst
(`./release.sh "Was ist neu"`, Commit mit `[hochladen]`).

## Aufnahme – drei Arten
- **Freehand** (herumgehen): Start drücken, langsam einmal um den Gegenstand gehen. Der Lagesensor misst den Winkel,
  die App löst alle 360°/N automatisch aus. Neigung wird überwacht (Rahmen wird rot), das blasse letzte Bild hilft beim Ausrichten.
- **Spin** (Drehteller von Hand): Handy aufs Stativ. Teller weiterdrehen und loslassen – sobald das Bild ruhig ist, wird fotografiert.
- **Autospin** (Motor-Drehteller): Handy aufs Stativ, Teller an, Start. Die App filmt, erkennt selbst, wann eine Runde voll ist
  (Bild sieht wieder aus wie am Anfang), und holt N gleichmäßig verteilte Bilder aus dem Video. Stopp-Knopf geht immer.

24/36/48/72 Bilder pro Runde. Optional zweite Runde schräg von oben (auf der Website: hoch/runter bzw. Knopf ⤒).
Belichtung und Weißabgleich werden nach dem ersten Bild festgehalten. Lautstärketaste = Auslöser, Antippen = scharf stellen.
Bilder: quadratisch 1400 px, JPEG.

## Website
Die App lädt nach `projekte/orbiq/objekte/<id>/` (Schlüssel: Familienkalender-Code aus `secret.properties`,
geprüft gegen `kalender/data/kalender.sqlite`). Danach gibt es:
- Link: `https://www.wunsch-fabrik.dk/projekte/orbiq/ansicht.html?id=<id>`
- Einbau-Code:
  ```html
  <div class="orbiq" data-id="<id>"></div>
  <script src="https://www.wunsch-fabrik.dk/projekte/orbiq/orbiq.js" defer></script>
  ```
  Optionen: `data-auto="0"` (nicht von selbst drehen), `data-rahmen="0"` (ohne Hintergrund).
- iframe: `ansicht.html?id=<id>&rahmen=0`

Server-Dateien in `server/`: `upload.php` (meta/bild/fertig/liste/loeschen), `orbiq.js`, `ansicht.html`, `index.html`.

## Bauen
`secret.properties` (gitignored) mit `FK_URL`, `FK_CODE` anlegen, `local.properties` mit `sdk.dir`.
Signierschlüssel liegt in `keystore/`, damit Updates sich über die alte Version installieren lassen.

## Automatisch ausrichten (`Align.kt`, getestet in `AlignTest`)
Nach der Aufnahme wird jede Runde ausgerichtet (Originale bleiben in `original/`, Schalter in der Produkt-Ansicht):
- **Umriss** (ruhiger Hintergrund): Gegenstand vom Hintergrund trennen; die Höhe des Umrisses ist beim Drehen konstant →
  Größe/Abstand und Höhe exakt angleichen; Drehachse aus gegenüberliegenden (gespiegelten) Ansichten → mittig; Zittern herausrechnen.
- **Kanten** (unruhiger Hintergrund): Kantenbilder aufeinanderfolgender Bilder per Kreuzkorrelation übereinanderlegen,
  Fehler über die geschlossene Runde verteilen (Stativ: Bildrand = stillstehender Hintergrund).
Bildschirmfotos der Oberfläche: `gradle testReleaseUnitTest --tests '*Screens*'` → `app/build/screens/`.

## Hochladen nur auf Befehl
Nach der Aufnahme wird nur auf dem Handy gespeichert (und ausgerichtet). Auf die Website kommt es erst mit
„Online stellen“; Änderungen (Name, Ausrichten an/aus) zeigen „Geändert“ und gehen mit „Online aktualisieren“ hoch.

## Server-Ordner
Eigener Projektordner `projekte/orbiq/`. Der alte Ordner `kalender/drehfoto/` enthält nur noch eine Weiterleitung
(`umzug/`) plus version.json + APK, damit alte App-Versionen das Update noch finden.

## Orbiq 3D (eigenes 3D-Modell aus den Fotos)
`Modell3D.kt` (reines Kotlin, getestet in `Modell3DTest`): Umriss je Foto (`Align.mask`) → Form schnitzen
(Visual Hull mit Perspektive, Blickwinkel vom Lagesensor je Runde, Drehrichtung über Farbvergleich, jedes Foto
einzeln eingepasst) → „Hütchen“ über flacher Ober-/Unterseite abschneiden → Oberfläche (Surface Nets, geschlossen)
→ Farben aus den Fotos → `modell.glb` (Website/App) und `modell.stl` (3D-Druck, 10 cm hoch).
Betrachter: `server/modell.js` (eigenes WebGL, wird beim Bauen auch als Asset in die App kopiert).
Upload: `upload.php?a=modell`, in meta.json `modell: 1` → in der Website-Ansicht erscheint der Knopf „3D“.
Grenze: Mulden/Öffnungen sind in keinem Umriss sichtbar und bleiben gefüllt.
