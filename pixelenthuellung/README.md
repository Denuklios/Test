# Pixel-Enthüllung

Deckt ein Bild im TikTok-LIVE Feld für Feld auf: **jedes Like = ein Pixel** (Ziel z. B. 1.000.000 Likes).

1. `start.bat` doppelklicken (beim ersten Mal wird automatisch eingerichtet, Node.js muss installiert sein).
2. Im Browser (http://localhost:7777) TikTok-Namen eintragen, Bild hineinziehen, Ziel wählen.
3. In TikTok LIVE Studio / OBS eine Browser-Quelle `http://localhost:7777/overlay` (1080×1920) hinzufügen.
4. Live gehen – das Programm verbindet sich von selbst und zählt die Likes. Der Stand bleibt gespeichert (Ordner `data`).

Updates: Bei jedem Start und täglich wird `https://www.wunsch-fabrik.dk/kalender/pixelenthuellung/version.json` geprüft
und eine neue Version automatisch installiert (nie während eines laufenden LIVE). Versionsnummer antippen = sofort prüfen.

Hinweis: Die Like-Zählung nutzt das inoffizielle Paket `tiktok-live-connector`. Ändert TikTok etwas, kann sie
vorübergehend ausfallen – dann hilft meist ein Update des Pakets.

Neue Ausgabe: `./release.sh 1.1 "Was ist neu"`, dann mit `[hochladen]` committen.
