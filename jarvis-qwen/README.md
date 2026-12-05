# J.A.R.V.I.S. mit Qwen3-Stimme „Ryan“

Persönlicher Sprach-Assistent für Windows – wie der erste JARVIS, aber mit der **kostenlosen Qwen3-TTS-Stimme „Ryan“**
(dieselbe wie in den TikTok-Videos). Die Stimme läuft komplett auf dem PC: kein Konto, kein Kontingent.

## Installieren
`installieren.bat` doppelklicken. Das Skript holt Python, alle Pakete und Modelle (einige GB, einmalig),
legt eine Desktop-Verknüpfung an und startet JARVIS ab sofort mit Windows. Beim ersten Start fragt das Fenster
nach dem Claude-API-Schlüssel (für das Gehirn).

## Bedienen
- **„Hey Jarvis“** (oder nur „Jarvis“) sagen, dann die Frage. Danach kann man ein paar Sekunden ohne „Jarvis“ weiterreden.
- Während er spricht: „Jarvis“ rufen = sofort still und zuhören.
- Im Fenster: Kugel antippen / 🎙 / Leertaste = sprechen, ■ = still, unten tippen geht auch.
- Versionsnummer antippen = sofort nach Update suchen.

## Was er kann
Wetter (Open-Meteo), Familienkalender (Schichten/Termine), Timer & Erinnerungen, Dinge merken, Websuche,
Programme öffnen (auch StickStudio & Co.), Webseiten, Musik/Lautstärke, PC sperren/aus, Systemstatus,
Kamera ansehen, Morgenbriefing wenn die Kamera merkt, dass es hell wird, Smart-Home (Tuya/Meross/Alexa) über den
alten JARVIS, sobald er auf demselben Gerät liegt (`ALTER_JARVIS` in `.env`).

## Geschwindigkeit
- Mit NVIDIA-Grafikkarte: größeres Modell (1.7B) mit Sprechstil, Antwort nach ca. 1–2 s.
- Ohne: 0.6B auf dem Prozessor. Satzweises Sprechen, fertige Standardsätze und ein „Einen Moment, Sir“ überbrücken
  die Rechenzeit.

## Aufbau
`app/main.py` Steuerung · `ears.py` openWakeWord + webrtcvad + faster-whisper · `brain.py` Claude mit Werkzeugen
(gestreamt) · `voice.py` Qwen3-TTS · `tools.py` Werkzeuge · `hud.py/hud.html` Oberfläche · `updater.py` Auto-Update.
Daten (Gedächtnis, Erinnerungen, Stimm-Zwischenspeicher, Protokoll `data/jarvis.log`) liegen in `data/`.

## Neue Version ausgeben
`./release.sh 1.0.1 "Was ist neu"` und committen/pushen – JARVIS lädt das Update bei jedem Start und alle 6 Stunden.
