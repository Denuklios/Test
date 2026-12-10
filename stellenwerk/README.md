# Stellenwerk

Erinnerungs-App für Auswahlverfahren in der Personalabteilung (öffentlicher Dienst, Schleswig-Holstein).

- Pro Stelle: Bezeichnung, Kennziffer, Dienstort, intern/extern, Veröffentlichung, Bewerbungsfrist, Notizen
- Fester Ablauf (17 Schritte von Freigabe bis Löschung der Unterlagen), der sich die Fälligkeiten selbst ausrechnet –
  aus Veröffentlichung, Fristende oder dem Erledigt-Datum eines anderen Schritts (z. B. AGG-Frist 2 Monate nach Absage)
- Vorlage in den Einstellungen frei änderbar; jede Stelle kann zusätzlich einzeln angepasst werden
- Tägliche Erinnerung (Uhrzeit einstellbar, Wochenende aus), Vorwarnung, „Erledigt“ direkt aus der Benachrichtigung
- Gespräche/Termine mit Erinnerung vorher
- Keine Bewerberdaten, alles nur auf dem Handy; Sicherung als JSON-Datei
- Automatische Updates von www.wunsch-fabrik.dk/kalender/stellenwerk/

Neue Version: versionCode/versionName in `app/build.gradle.kts` erhöhen, `./release.sh "Was ist neu"`,
mit `[hochladen]` in der Commit-Nachricht committen und pushen.
