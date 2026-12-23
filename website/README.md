# Verkaufs-Website (One-Page) für wunsch-fabrik.dk

Den ganzen Ordner `website/` auf den Webspace laden, fertig. Die Seite lädt nichts von fremden Servern:
Schriften liegen in `fonts/`, kein Tracking, also auch kein Cookie-Banner nötig.

## Aufbau

```
index.html      Deutsch (Startseite, https://www.wunsch-fabrik.dk/software/)
en/index.html   English (https://www.wunsch-fabrik.dk/software/en/)
da/index.html   Dansk   (https://www.wunsch-fabrik.dk/software/da/)
style.css       Design „Werkstatt hell“ (Papier, Tinte, Logo-Farben grün/blau/orange); Laserfenster dunkel
site.js         Bewegung: Videos im Maschinenbett, Fadenkreuz mit Koordinaten, Einblenden beim Scrollen
links.js        Kauf-/Download-Links (für alle drei Sprachen) + Jahreszahl, Sprachwahl merken
media/          Videos aus den Programmen (MP4) + Standbilder, og.jpg (Vorschaubild für soziale Netze)
fonts/          Anton, Inter, JetBrains Mono (alle frei lizenziert, Lizenzen liegen dabei)
img/            Programmsymbole, favicon.svg
```

## Texte ändern

Die drei `index.html` werden erzeugt – **nicht von Hand ändern**. Texte stehen in
`website-quelle/texte.py` (DE, EN, DA nebeneinander), danach:

```bash
python3 website-quelle/build.py
```

## Testen (Download) und Kaufen

**Kostenlos testen:** Die Knöpfe öffnen ein Fenster und laden den passenden Installer für das Betriebssystem
(Windows `.exe`, Mac `.dmg`, Linux `.AppImage`) aus `/software/download/`. Auf dem Handy erscheint der Hinweis,
die Seite am Computer zu öffnen. Die Installer baut der GitHub-Ablauf **„Programme bauen und hochladen“**
(`.github/workflows/programme-bauen.yml`): von Hand starten oder `[programme]` in die Commit-Nachricht schreiben.
Er nimmt FräsStudio/LaserStudio/Desktop-Hülle vom Zweig `ccr-fcb45d70-uyytid` und das neueste StickStudio vom
Zweig `claude/stick-software-wilkom-hatch-776cwy`.

**Kaufen:** Solange in `links.js` unter `LINKS.buy` kein Link eines Zahlungsanbieters steht, öffnet „kaufen“ das
eigene Bestellformular:
1. Der Kunde bestellt (Name, E-Mail, Rechnungsadresse, Kaufbedingungen bestätigt) und bekommt eine Bestätigung.
2. Du bekommst eine E-Mail an hej@wunsch-fabrik.dk und schickst die Rechnung.
3. Nach Zahlungseingang in der Lizenzverwaltung (`/software/lizenz/` → **Bestellungen**) auf
   **„Bezahlt – Schlüssel senden“** klicken. Die Lizenz wird angelegt und der Schlüssel samt Download-Link verschickt.

Mit Stripe (Managed Payments) trägst du dessen Kauf-Links in `LINKS.buy` ein. Dann gehen die
Knöpfe direkt zur Kasse, der Webhook (`/software/lizenz/webhook.php`) legt die Schlüssel automatisch an.

## Videos

Alle bewegten Bilder sind echte Bildschirmaufnahmen aus StickStudio, FräsStudio und LaserStudio.
Sie spielen nur, wenn sie zu sehen sind, und bleiben stehen, wenn im System „Bewegung reduzieren“ an ist.
Neu aufnehmen: siehe `website-quelle/aufnahme/README.md`.

## Sprachen

- Oben rechts gibt es die Sprachwahl **DE | EN | DA**.
- Jede Seite meldet den Suchmaschinen ihre Sprachfassungen (`hreflang`), außerdem `<html lang>`, Titel,
  Beschreibung und Open-Graph-Angaben je Sprache. Die Adressen lauten auf `https://www.wunsch-fabrik.dk/software/` –
  bei anderer Domain in `website-quelle/build.py` (BASE) und `texte.py` (url) anpassen und neu bauen.
- Beim ersten Besuch der deutschen Startseite leitet ein kleines Skript je nach Browsersprache weiter:
  Dänisch/Norwegisch → `/da/`, Deutsch → bleibt, alles andere → `/en/`. Sobald jemand in der Sprachwahl klickt,
  wird die Wahl gespeichert (`localStorage`, Schlüssel `wf-lang`). Suchmaschinen werden nie umgeleitet.

## Rechtstexte

Impressum, AGB, Datenschutz und Widerruf verlinkt die Seite auf `studio.wunsch-fabrik.dk/legal/…`
(Englisch `?lang=en`, Dänisch `?lang=da`). Die Firmenanschrift im Fuß steht in `texte.py` (`foot_addr`).


## Version 3 (interaktiv)
- Szenen: `website-quelle/js/` (hero.js = Laser auf Holz, stitch.js = echte Stiche aus StickStudio, mill.js = 3D-Fräsen, laser.js = Fotogravur), gebündelt zu `app.js`.
- Neu bauen: in `website-quelle` einmal `npm install`, danach immer `python3 website-quelle/build.py` (baut HTML, Laserbahnen und app.js).
- Oberflächen (Holz, Stoff, Motiv) rechnet `website-quelle/aufnahme/texturen.py`; Stichdaten `media/stitches.json` stammen aus StickStudio (Auto-Digitalisieren des Emblems).
- Bibliotheken: three.js (MIT), GSAP (kostenlose Standardlizenz), Lenis (MIT) – Lizenzhinweise in `app.js.LEGAL.txt`.

## Lizenzserver (`lizenz/`, live unter /software/lizenz/)
- PHP, nutzt die Datenbank des Shops (`db.php`/`db_config.php` im Hauptordner), Tabellen `lic_*`.
- Programme: `licenseServer` = `https://www.wunsch-fabrik.dk/software/lizenz` → `/api/license/activate|check|deactivate`.
- Verwaltung: `/software/lizenz/` (Admin-Login des Shops, Rolle „admin“): Lizenzen anlegen + per E-Mail schicken,
  sperren, Geräte freigeben, +1 Jahr Updates, Offline-Codes.
- Signaturschlüssel (Ed25519) wird beim ersten Aufruf auf dem Server erzeugt und liegt nur in der Datenbank.
  Öffentlicher Schlüssel: `/software/lizenz/pubkey.php` → in `desktop/license-public.pem` der Programme.
- Stripe (optional): Webhook `/software/lizenz/webhook.php`, Geheimnis + Zahlungslinks in der Verwaltung. Rückbuchung/Erstattung sperrt die Lizenz automatisch, gewonnene Rückbuchung gibt sie wieder frei.
