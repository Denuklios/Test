# Gremium (5 Experten) – Prüfung DTFStudio 1.0.0, Ergebnis und Umsetzung

Umgesetzt in 1.0.1:
- Tintenbegrenzung je Druckmodus (`inkLimit`/`whiteLimit` in engine/profiles.js, angewendet in engine/rip.js)
- Vorlauf (~25 mm, volle Webung erst ab Kopflänge) in Bogengröße A3/A4, Vorschau-Info, Folienlänge und Kosten berücksichtigt
- Passertest (feine Linien je Farbe mit Weiß darunter) zur Prüfung von `offset360` und Vorzeichen
- 1440×1440-Modi als „experimentell“ markiert (Punktmodus 0x13 bei 1440 dpi waagerecht nicht abgesichert); Standard bleibt 1440×720
- Einrichtungsdruck-Regel korrigiert (hres·vres ≥ 2 073 600 ohne Durchgangsfaktor)

Offen (am echten Drucker bzw. später):
- USB-Mitschnitt des Epson-Treibers oder Gutenprint-PRN (PhysicalCMYKkR) Byte für Byte vergleichen: PP-Code (Einzug), ESC(c top, erster ESC(v
- Start-Durchgänge wie Gutenprint, um den Vorlauf einzusparen
- Tintenrampe auf Folie zum Einstellen von inkLimit; ICC/Linearisierung je Folie
- PRN direkt an den Server streamen statt Blob im Browser; Updates per Prüfsumme absichern
