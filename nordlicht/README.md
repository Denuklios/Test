# Nordlicht OS (Android)

Ein eigenes „Betriebssystem“ fürs Handy: Nordlicht übernimmt Startbildschirm, Statusleiste, Schnellbereich,
App-Übersicht, Suche, Dialoge und Sperrbildschirm-Bild – alles selbst gezeichnet, nichts sieht mehr nach Android aus.
Technisch ist es ein Startbildschirm (Launcher); dafür muss nichts entsperrt oder gelöscht werden.

Download: https://www.wunsch-fabrik.dk/kalender/nordlicht/ – danach aktualisiert sich Nordlicht selbst
(bei jedem Öffnen des Startbildschirms und täglich im Hintergrund).

## Bedienung

| Was | Wie |
|---|---|
| **Universum** (alle Apps) | nach oben wischen – Reiter „Alle“ mit Buchstabenleiste, „Gruppen“ (automatisch sortiert), „Oft benutzt“ |
| **Suche** | Suchfeld unten antippen: Apps (auch „gm“ → Google Maps, Umlaute egal), Kontakte mit Anruf-Knopf, Rechner („12,5*4“), Timer („timer 10“), Befehle („wlan“, „lampe“, „akku“, „update“ …), Webseiten, Websuche, „Als Notiz merken“. Enter startet den ersten Treffer |
| **Zentrale** | nach unten wischen – WLAN, Mobilfunk, Bluetooth, Lampe, Ruhe, Klang (Ton/Vibration/Lautlos), Drehen, Standort, Flugmodus, Hotspot, Anzeige, Energie; Regler für Helligkeit, Medien, Klingelton; Ringe für Akku, Speicher, Arbeitsspeicher. Lange auf eine Kachel = genaue Einstellungen. Glocke = Mitteilungen |
| **Heute** | nach rechts wischen oder Datum antippen – Wetter mit 5-Tage-Vorschau, Schichtwoche, alle Termine, Notizen, Wecker/Timer |
| **App-Menü** | lange auf eine App: in die Leiste, auf die Startseite, verschieben, umbenennen, ausblenden, App-Info, deinstallieren |
| **Anpassen** | lange auf eine freie Stelle: Thema, Uhr, Symbolstil, Systemsteuerung |
| **Lichtwelle** | doppelt tippen |

## Eingebaute Nordlicht-Apps (ab 2.0)
Alle im gleichen Look, ohne Android-Oberfläche:
- **Uhr**: Wecker (mit Wochentagen, Schlummern, Wischen zum Ausschalten, auch bei gesperrtem Handy), Timer, Stoppuhr mit Runden, Weltzeit
- **Rechner** mit Verlauf · **Notizen** (auch „Teilen → Notizen“ aus anderen Apps)
- **Kamera** (Camera2: Blitz, 1×/2×/5×, Frontkamera) – auch für „Foto aufnehmen“ aus WhatsApp & Co.
- **Galerie** (Alle/Alben/Videos, Zoomen, Wischen, Teilen, Löschen, als Hintergrund)
- **Kontakte** (Suche, Favoriten, Anrufen, Nachricht, neu anlegen, löschen)
- **Netz** – eigener Browser mit Adressleiste unten, Lesezeichen, Verlauf, Downloads
- **Musik** mit Wiedergabe im Hintergrund · **Kalender** (Monat mit Schichten aus dem Familienkalender) · **Wetter**

Andere Apps landen ebenfalls hier: Wecker/Timer stellen, Foto aufnehmen, Bilder ansehen und Links öffnen.
Die Android-Originale (Google Kamera, Fotos, Uhr, Chrome …) blendet Nordlicht im Universum aus. Die Suche findet sie trotzdem.
Unter Systemsteuerung → Nordlicht-Apps lässt sich „Netz“ als Standard-Browser festlegen.
Telefon und SMS folgen als eigene App, weil Android diese Rechte bei selbst installierten Apps besonders streng prüft.

## Eigenes Aussehen

- **Lebender Himmel**: wehende Nordlicht-Strahlen und funkelnde Sterne (ca. 30 Bilder/s, nur solange sichtbar)
- **Themen**: Nordlicht, Tiefsee, Glut, Fjordwald, Mitternacht, Polartag – oder „Automatisch“ nach Tageszeit
- **Symbole**: Glaskugel (Original im leuchtenden Glas), Einheitlich (alle Apps einfarbig im Thema), Rund pur
- **Uhr**: hauchdünn, kräftig oder mit Zeigern
- **Eigene Statusleiste** (Netz, WLAN, Akku, Ruhe), eigene Dialoge, Menüs und Hinweise
- **Startanimation** nach dem Einschalten, **Lichtwelle** beim Entsperren
- **Ganzes Handy**: setzt das Nordlicht als Bild für Start- und Sperrbildschirm; Nothing OS übernimmt daraus die Systemfarben
- Systembausteine heißen anders: „Systemsteuerung“, „App-Laden“, „Netz“, „Post“ … (pro App änderbar)

## Daten

- **Familienkalender** fest verbunden (Person „Robert“), Schichten Früh/Spät/Nacht werden erkannt, Uhrzeiten aus dem Schicht-Pinsel
- Handy-Kalender (abschaltbar), Wetter von Open-Meteo (Standort oder fester Ort)

## Bauen und veröffentlichen

1. `secret.properties` anlegen (nicht im Repository): `FK_URL`, `FK_CODE`, `FK_ME` wie beim SchichtWecker
2. In `app/build.gradle.kts` `versionCode` und `versionName` erhöhen
3. `./release.sh "Was ist neu"` – baut die APK nach `server/`
4. Commit mit `[hochladen]` in der Nachricht → GitHub Action `nordlicht-hochladen.yml` lädt nach `kalender/nordlicht/`

Signiert wird immer mit `keystore/nordlicht.jks`, damit Updates über die alte Version passen.
`gradle testReleaseUnitTest` prüft Suche/Rechner und zeichnet Vorschaubilder nach `app/build/screens/`.

## Grenzen (ohne Root nicht möglich)

Androids eigener Benachrichtigungsbereich, die Navigationsgeste und der Sperrbildschirm selbst lassen sich ohne Root
nicht ersetzen. Benachrichtigungs-Zugriff ist bewusst nicht eingebaut, weil Play Protect solche Apps aus dem Browser blockiert.
