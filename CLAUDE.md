# Regeln für alle Apps in diesem Repository

## Jede App bekommt von Anfang an automatische Updates – IMMER, ohne Nachfrage
Schon in der allerersten Version, nie erst auf Nachfrage nachrüsten.
Muster (wie Familienkalender `kalender-app/` und SchichtWecker `schichtwecker/`):
- Server-Ordner der App mit `version.json` ({versionCode, version, file, notes}) + APK + kleiner Download-Seite
- Upload per GitHub Action über SFTP nach `www.wunsch-fabrik.dk/kalender/<app>/` (Secrets FTP_SERVER,
  FTP_USERNAME, FTP_PASSWORD, optional FTP_DIR; Website-Ordner an `db_config.php` erkennen), ausgelöst
  durch `[hochladen]` in der Commit-Nachricht. Vorlage: `.github/workflows/schichtwecker-hochladen.yml`
- In der App: bei JEDEM Öffnen (nicht stündlich drosseln!) und täglich im Hintergrund `version.json` prüfen, APK laden, per
  PackageInstaller installieren (REQUEST_INSTALL_PACKAGES, `setRequireUserAction(NOT_REQUIRED)`), beim
  ersten Mal „Installation erlauben“-Knopf. Fehler immer sichtbar anzeigen + Knopf „Über Browser installieren“,
  Versionsnummer antippen = sofort nach Update suchen. Vorlage: `schichtwecker/app/src/main/java/de/schichtwecker/Updater.kt`
- Am Ende JEDER Antwort zu einer App immer den Download-Link mitgeben
  (z. B. https://www.wunsch-fabrik.dk/kalender/<app>/), auch wenn Robert nicht danach fragt.
- Immer mit demselben festen Schlüssel signieren und versionCode bei jeder Ausgabe erhöhen
- `release.sh` im App-Ordner baut APK + version.json; jede neue Version mit `[hochladen]` committen

## Namen und Design – IMMER peppig und modern, von Anfang an
- App-/Projektnamen: nie langweilig-deutsch-bieder (kein „Stellenwerk“, „XY-Verwaltung“ o. ä.). Etwas Peppiges,
  Flippiges, Modernes wählen, gern Englisch und mit Bezug zum Thema (Beispiel: HireWave für Fristen im Küstenschutz).
- Design schon in der ersten Version modern und „cool“: Farbverläufe, große kräftige Überschriften, Karten mit
  Tiefe, farbige Status-Abzeichen, Fortschrittsringe, kleine Animationen/Haptik, schwebender Hauptknopf,
  eigenes buntes Icon. Nie schlicht, grau oder „Schnarchnase“ – auch wenn Robert nichts zum Aussehen sagt.

## Vor Rückfragen
Erst in den anderen Chats/Sitzungen nachsehen, ob die Antwort dort schon steht.

## SchichtWecker / Apps mit Familienkalender-Zugang
- Persönliche Apps (nur für Robert) fest mit dem Familienkalender verbinden – keine Einladung, kein Setup.
- Server: https://www.wunsch-fabrik.dk/kalender/api.php, Person „Robert“. Den Gruppen-Code NIE committen:
  er steht in `schichtwecker/secret.properties` (gitignored: FK_URL, FK_CODE, FK_ME) und in den Notizen der
  Mailwerk-Sitzung. Fehlt die Datei, vor dem Bauen neu anlegen, sonst ist die App nicht verbunden.

## Selbst mitdenken, einfach halten
- Wie ein normaler Nutzer denken: so einfach wie möglich, keine Listen mit Einzelterminen, wenn ein Schalter reicht
  (Beispiel SchichtWecker: ein Früh-Wecker und ein Spät-Wecker mit fester Uhrzeit, der Kalender schaltet um).
- Naheliegendes von selbst einbauen, nicht erst auf Hinweis. Effizient arbeiten, nicht nachfragen, was man selbst herausfinden kann.

## Play Protect nicht reizen
- Zugangsdaten nie verschleiern (XOR o. ä.) – das wertet Play Protect als Schadsoftware. Klartext in BuildConfig.
- Keine REQUEST_IGNORE_BATTERY_OPTIMIZATIONS-Anfrage, stattdessen die allgemeine Akku-Einstellungsseite öffnen.

## ALLE Projekte automatisch auf Roberts PC bringen – OHNE Nachfrage
Alles, was mit Claude gebaut wird, gehört auf Roberts PC in C:\Users\rober\Documents\Projekte – nicht nur StickStudio:
StickStudio, LaserStudio, FräsStudio (FraesStudio), die Verkaufs-Website (Projekte\Website), die Windows-Programme
(Projekte\Windows-Programme, gebaut über Projekte\_bau) und jedes neue Projekt (eigener Unterordner mit dem Projektnamen).
Robert will nichts selbst kopieren, anklicken, anstoßen oder erlauben müssen.
- Nach JEDEM Commit/Push sofort und ungefragt die PC-Sitzung „PC-Verbindungstest“ (läuft auf DESKTOP-6TT03N1,
  per send_message erreichbar) beauftragen:
  1. Den Stand des gerade bearbeiteten Zweigs laden: https://github.com/Denuklios/Test/archive/refs/heads/<zweig>.zip
     nach %TEMP% entpacken.
  2. Den Projektordner daraus nach C:\Users\rober\Documents\Projekte\<Projekt> kopieren und überschreiben
     (StickStudio = ganzer Repo-Stand von claude/stick-software-wilkom-hatch-776cwy; LaserStudio/FräsStudio/Website/neue
     Projekte = ihr jeweiliger Ordner). Daten-Ordner (data, Kundendaten, Einstellungen) NIE überschreiben oder löschen.
  3. Bei StickStudio einen vorhandenen Ordner dist löschen (sonst zeigt der Server den alten Stand).
  4. Betroffene Windows-Programme neu bauen wie „Projekte\Programme aktualisieren.bat“ (node build.js … in Projekte\_bau).
  5. Kurz prüfen, ob die Änderung angekommen ist; temporäre Dateien löschen.
- Robert danach nur noch sagen, ob er etwas neu starten muss. Nicht fragen, ob es geschickt werden soll – einfach machen.
  Erst wenn etwas fehlschlägt, Bescheid geben.
- Wenn Robert eine Frage stellt: zuerst antworten, dann handeln.
