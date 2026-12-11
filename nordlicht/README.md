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

## Telefon & Nachrichten (ab 3.0, eigene App „Nordlicht Telefon“)
Android lässt Anrufe und SMS nur von einer App erledigen, die als Standard-Telefon/-SMS-App gilt. Deshalb ist das
eine zweite App (`telefon/`, Paket `de.nordlicht.telefon`), die Nordlicht OS beim ersten Antippen von Telefon
oder Nachrichten selbst installiert und danach mit aktualisiert (Server-Ordner `kalender/nordlicht/telefon/`).
- Telefon: Verlauf, Tastenfeld mit T9-Vorschlägen und Wahlwiederholung, Favoriten und Kontakte.
- Anrufbildschirm: Fotos des Anrufers groß über das ganze Display (mehrere wechseln sich ab).
  Kontakt lange drücken → „Fotos für den Anrufer“; dort gibt es eine Anruf-Vorschau mit Ansage.
- Ansage: beim Klingeln wird „Anruf von …“ vorgelesen (Klingelton wird dafür kurz leiser). In den Einstellungen abschaltbar.
- Nachrichten: Unterhaltungen, Blasen, MMS-Bilder empfangen, Antworten direkt aus der Benachrichtigung, optional vorlesen.
- Nicht möglich: RCS-Chat (nur Google Messages), MMS mit Bildern senden.

## Themen-Laden (ab 3.0)
Systemsteuerung → Erscheinungsbild → „Themen-Laden“. Die Liste kommt aus `server/themen/themen.json`
(Farben, optional ein Foto als Hintergrund mit `"image"` und `"rays": false`). Neue Themen: Eintrag + Bild in
`server/themen/` legen, mit `[hochladen]` committen – sie erscheinen sofort im Laden; `version` erhöhen
aktualisiert ein schon geladenes Thema.

## Startbildschirm anpassen (ab 3.3)
- Lange auf freie Fläche tippen → „Startbildschirm anpassen“ (oder Systemsteuerung → Erscheinungsbild).
- Uhr, Datum, Begrüßung, Wetter & Schicht, Termine, Apps und Suche frei untereinander ziehen, mit ✕ ausblenden,
  über „+ Baustein“ zurückholen. „+ Widget“ holt echte Android-Widgets (Höhe wählbar, lange tippen für Menü).
- Apps-Bereich: Schnellfach (fester Bereich mit Seiten, + / Bearbeiten), Ring (dreht sich), Blasen (Mitte groß),
  Bogen (Liste mit Buchstaben-Bogen).
- Überall wegwischen: App-Liste nach unten/am Ende weiter, Zentrale nach oben, Heute nach links, Menüs und Seiten nach unten.
- Themen-Symbole rund oder eckig mit abgerundeten Ecken. Weihnachten: Kugeln mit Schneehaube, Schlittenglöckchen zur
  Startanimation (still bei lautlos).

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

## Jarvis (ab 3.6)
Ab 4.4 mit Ryans Stimme (Qwen3-TTS, wie im PC-JARVIS): Einstellungen → „Jarvis-Stimme Ryan laden“ (ca. 1,3 GB, nur im WLAN,
von Hugging Face `Serveurperso/Qwen3-TTS-GGUF`). Ryan rechnet komplett auf dem Handy (`libnordryan.so`, gebaut mit
`ryan/build-android.sh` aus [qwentts.cpp](https://github.com/ServeurpersoCom/qwentts.cpp), MIT; Modell Apache 2.0).
Gesagte Sätze werden gemerkt und kommen beim nächsten Mal sofort. Antippen der Ryan-Zeile = Tempo messen und probehören.

Ab 4.3 ganz ohne Tippen: Nach „Jarvis“ erscheint nur eine kleine leuchtende Kugel (auch über anderen Apps), er hört zu,
antwortet laut und hört danach noch kurz weiter. Kommt nichts mehr, verschwindet er von selbst; Kugel antippen = sofort weg.
„Jarvis“ während er spricht = still und zuhören.

Ab 4.2 hört Jarvis auch auf seinen Namen: einfach „Jarvis“ sagen (ohne „Hey“), dann öffnet er sich und hört zu.
Die Erkennung läuft komplett auf dem Handy (eigenes kleines Modell in `assets/jarvis_ohr.bin`), nur bei eingeschaltetem
Bildschirm; solange sie aktiv ist, zeigt Android den grünen Mikrofon-Punkt. Hat er sich verhört und es kommt nichts,
schließt er sich still wieder. Abschalten: Einstellungen → „Jarvis hört auf „Jarvis““.
„Guten Abend, Robert“ antippen → Jarvis öffnet sich und hört zu (Kugel antippen = nochmal sprechen, unten kann man auch schreiben).
Er antwortet mit Stimme und versteht z. B.:
- „Wie wird das Wetter morgen?“, „Brauche ich einen Schirm?“
- „Wann arbeite ich morgen?“, „Wann ist meine nächste Schicht?“, „Was steht heute an?“
- „Weck mich um 5 Uhr 30“, „Timer 10 Minuten“, „Licht an / aus“
- „Öffne WhatsApp“, „Ruf Mama an“, „Merk dir Milch kaufen“, „Was habe ich notiert?“
- „Wie spät ist es?“, „Was ist 7 mal 8?“, „Überblick“ – alles andere sucht er im Netz.
Einstellungen → Erscheinungsbild: „Jarvis liest mir morgens den Überblick vor“ (einmal am Tag zwischen 5 und 11 Uhr).

## Das Beste der beliebten Startbildschirme (ab 3.8)
- **Ordner** (alle Launcher): lange auf eine App tippen → „In einen Ordner …“. Ordner antippen = öffnen, Name antippen = umbenennen.
- **Mitteilungspunkte** (Nova/Pixel): Einstellungen → Extras → erlauben. Lange tippen zeigt die Mitteilungen der App (wie Niagara).
- **Kurzbefehle** (Pixel/Nova): lange auf eine App tippen → ⚡-Einträge, z. B. „Neuer Chat“.
- **Symbolpakete** (Nova): beliebiges Paket aus dem Play Store, Einstellungen → Extras → Symbolpaket.
- **Vorschläge** (Pixel): oben in „Alle Apps“ die Apps, die du um diese Uhrzeit meist öffnest.
- **Gesten** (Nova): Doppeltippen und Wischen in alle Richtungen frei belegen (Jarvis, Licht, Kamera, Suche …).
- **Sicherung** (Nova): alle Einstellungen als Datei sichern und wieder einspielen.
