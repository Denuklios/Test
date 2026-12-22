# Lina-Stimme

Erzeugt auf Roberts PC die Stimme von Lina für den Website-Chat (Lautsprecher-Knopf im Chatfenster).
Stimme: Klon der Frauenstimme aus Video 034 „Geist in GTA 6“ (Qwen3-TTS 1.7B-Base, Vorlage `stimme/vorlage.wav`,
Seed 34, Tempo ×1,2) – kostenlos, läuft lokal.

- `einrichten.ps1` – einmal ausführen (auch nach jedem Update): sucht/installiert Python mit qwen-tts, legt den
  Autostart an und startet die Stimme unsichtbar im Hintergrund.
- `lina_stimme.ini` – `URL=https://www.wunsch-fabrik.dk/auftraege/tts.php` und `KEY=…` (nicht im Repository).
- `lina_stimme.log` – Protokoll.

Ist der PC aus, zeigt das Chatfenster keinen Lautsprecher-Knopf, und Lina schreibt nur. Im KI-Büro (Lina) zeigt
„🔊 Stimme“ einen grünen/roten Punkt und lässt sich ausschalten.
