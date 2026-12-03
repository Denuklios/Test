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
- Immer mit demselben festen Schlüssel signieren und versionCode bei jeder Ausgabe erhöhen
- `release.sh` im App-Ordner baut APK + version.json; jede neue Version mit `[hochladen]` committen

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

## StickStudio: jeden neuen Stand automatisch auf Roberts PC bringen – OHNE Nachfrage
Robert will nach jeder Änderung nichts selbst kopieren, anklicken oder anstoßen müssen.
- Nach JEDEM Commit/Push von StickStudio sofort und ungefragt die PC-Sitzung „PC-Verbindungstest“
  (läuft auf DESKTOP-6TT03N1, per send_message erreichbar) beauftragen:
  1. https://github.com/Denuklios/Test/archive/refs/heads/claude/stick-software-wilkom-hatch-776cwy.zip laden
     (bzw. den Zweig, auf dem gerade gearbeitet wird), nach %TEMP%\stick entpacken,
  2. Inhalt nach C:\Users\rober\Documents\Projekte\StickStudio kopieren und überschreiben – Ordner data NIE anfassen,
  3. vorhandenen Ordner dist dort löschen (sonst zeigt der Server den alten Stand),
  4. Windows-Programme neu bauen wie „Projekte\Programme aktualisieren.bat“ (node build.js stick --win --ordner in Projekte\_bau),
  5. kurz prüfen, ob die neue Funktion im Code steht, temporäre Dateien löschen.
- Robert dann nur noch sagen, ob er StickStudio neu starten muss (Fenster schließen, neu öffnen, im Browser Strg+F5).
- Nicht fragen, ob es geschickt werden soll – einfach machen. Erst wenn etwas fehlschlägt, Bescheid geben.
- Wenn Robert eine Frage stellt: zuerst antworten, dann handeln.
