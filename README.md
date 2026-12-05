# Wunsch-Fabrik – Programme

Jedes Programm liegt in einem eigenen Ordner und lässt sich einzeln benutzen und verkaufen.

| Ordner | Inhalt |
|---|---|
| `stickstudio/` | StickStudio – Stickprogramm (Browser, `index.html`); Handbuch in `docs/` |
| `fraesstudio/` | FräsStudio – CNC-CAD/CAM mit Kamera für GRBL-Fräsen |
| `laserstudio/` | LaserStudio – Laserprogramm mit Kamera für GRBL-Laser (Mecpow X5 22 W) |
| `website/` | Verkaufs-Seite (Deutsch, Englisch, Dänisch); Kauf-Links in `links.js` |
| `server/`, `site/`, `legal/`, `deploy/`, `Dockerfile` | Server für Lizenzen, Online-Konto, Verwaltung und die Rechtstexte (DE/EN/DA) |
| `desktop/` | Desktop-Hülle (Electron) mit Lizenzprüfung und Skripte für die Installer (Windows, Mac, Linux) |

Alle drei Programme gibt es auf Deutsch, Englisch und Dänisch (Umschaltung DE/EN/DA, Standard ist die Systemsprache).

Jedes Programm hat eine eigene `README.md` in seinem Ordner (`stickstudio/README.md`, `fraesstudio/README.md`, `laserstudio/README.md`, `desktop/README.md`).

## Starten und testen

- Programme im Browser: `index.html` im jeweiligen Ordner öffnen.
- Server lokal (Anmeldung, Verwaltung, Lizenzen): `start-lokal.bat` (Windows) bzw. `start-lokal.command` (Mac/Linux).
- Tests: `npm test` (Server und StickStudio); `laserstudio/tests/` und `fraesstudio/tests/` je Programm.
- Online-Version bauen: `npm run build` (schreibt `stickstudio/dist/`).
- Installer: `cd desktop && node build.js stick|fraes|laser`, oder auf GitHub unter „Actions → Desktop-Installer bauen“.
