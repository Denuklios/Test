# Morphing (Android)

Gesichter aus mehreren Fotos fließend ineinander übergehen lassen.

- Bilder auswählen (oder aus der Galerie hierher teilen). Das **erste Bild ist die Vorlage**.
- Gesichter werden im Gerät erkannt (ML Kit, ohne Internet). Bei mehreren Gesichtern wird automatisch
  das passende gewählt; Bild antippen → „Gesicht wählen“ zum Ändern.
- **„Anpassen“**: bringt das Gesicht auf allen Bildern auf Größe, Lage und Neigung wie im ersten Bild
  (kein Mini- oder Riesenkopf mehr). „Anpassung aufheben“ stellt die Originalgrößen wieder her.
- Erkennt je Bild Gesicht (130 Punkte), Körper (Schultern, Arme, Hüfte …) und Umriss (Haare, Kopf,
  auch Tiere/Gegenstände) und nimmt nur, was im nächsten Bild auch gefunden wird.
- **Punkte selbst setzen** (Pfeil zwischen zwei Bildern oder „Punkte ansehen & selbst setzen“):
  oben Bild A, unten Bild B, Punktpaare in gleicher Farbe (wie FantaMorph). Tippen = neuer Punkt,
  Partner wird geschätzt; Ziehen mit Lupe; zwei Finger = Zoom; Probe-Regler zeigt den Morph sofort.
- Vorschau mit Schieberegler, Tempo einstellbar, „Als Video speichern“ → MP4 in „Filme/Morphing“.
- Automatische Updates von www.wunsch-fabrik.dk/kalender/morphing/ (bei jedem Öffnen + täglich).

Neue Version: `versionCode` in `app/build.gradle.kts` erhöhen, `./release.sh "Was ist neu"`,
mit `[hochladen]` in der Commit-Nachricht pushen.

Test im Emulator (x86): `gradle assembleDebug -Pemulator`
