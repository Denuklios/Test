# Regeln für Claude in diesem Projekt

## Sprache – IMMER DEUTSCH

- **Antworte Robert ausschließlich auf Deutsch.** Jede Nachricht, jede Zwischenmeldung, jede Zusammenfassung, jede Rückfrage.
- Das gilt auch nach einer Kontext-Zusammenfassung, in neuen Sitzungen und wenn Werkzeuge, Logs oder Systemtexte englisch sind.
- Code-Kommentare, Commit-Nachrichten und Texte in der App ebenfalls auf Deutsch (App-Oberfläche zusätzlich Dänisch/Englisch über `i18n.js`).
- Beschreibungen von Bash-Befehlen auf Deutsch.

## Vor Rückfragen

- Erst in anderen Chats/Sitzungen und im Repo nachsehen, ob die Antwort dort steht. Erst dann fragen.

## Gassirunde (Ordner `gassi-app/`)

- Betreiberin: Wunsch-Fabrik.dk, Inhaberin Jeannine Fuhlbrügge, Teglgård 1, Vilsbæk, 6330 Padborg, DK, CVR 46733428, hej@wunsch-fabrik.dk.
- App ist kostenlos, ohne fremde Werbung und ohne Tracking. Erlaubt ist nur Eigenwerbung der Wunsch-Fabrik (`public/js/wf-ad.js`).
- Hochladen: Commit mit `[hochladen]` auf `claude/dog-walking-routes-ounny2` (Workflow `gassi-hochladen.yml`).
- Signierschlüssel der Android-App: verschlüsselt in `gassi-app/android/keystore/gassirunde.jks.enc`, Passwort hat Robert. Niemals unverschlüsselt committen (Repo ist öffentlich).
