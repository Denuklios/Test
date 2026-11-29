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

## Wunsch-Fabrik / Instagram (@wunsch_fabrik_dk)
- Standort ist **Vilsbæk** – NIE Padborg schreiben (weder in Bildern noch in Texten oder Hashtags).
- Posts: 1080x1350 (4:5) für Metricool; zum Selbst-Posten in der Instagram-App zusätzlich echte Quadrate 1080x1080 (keine Unschärfe-Ränder), nummeriert 1_…, 2_… Immer eine Stick-Nahaufnahme einbauen.
- Gestaltung: Poppins, dunkles Violett, WF-Logo, Texte erst Deutsch, dann Dänisch, hej@wunsch-fabrik.dk, 5–8 Hashtags.
- Echte Fotos (z. B. Oskar, Hundejacke) sind KEINE KI-Bilder: kein KI-Hinweis, isAiGenerated=false.
- Metricool: Zeitzone Europe/Copenhagen, Standard 12:00 Uhr. Bilder und Text vor dem Einplanen zeigen, außer „direkt posten“.
