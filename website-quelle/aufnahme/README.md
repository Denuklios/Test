# Videos für die Website neu aufnehmen

Die bewegten Bilder auf der Website sind echte Aufnahmen aus den Programmen (Stichsimulation,
3D-Vorschau, Laser-Vorschau). Die Skripte hier steuern das jeweilige Programm im Browser (Playwright),
halten die Uhr an und speichern Bild für Bild – dadurch laufen die Videos flüssig mit 30 Bildern/s.

Voraussetzung: Node.js mit Playwright und ffmpeg. Die Programme liegen als Ordner mit `index.html` vor
(StickStudio: Zweig `claude/stick-software-wilkom-hatch-776cwy`, FräsStudio/LaserStudio: ihre Zweige).

```bash
cd website-quelle/aufnahme
# StickStudio: Motiv emblem.png automatisch digitalisieren, Stichsimulation aufnehmen
K=6 ZO=1 node stick.js /pfad/stickstudio/index.html /tmp/stF "$PWD/emblem.png" 300 560
# LaserStudio: Beispiel → Vorschau abspielen
node laser.js /pfad/laserstudio/index.html /tmp/laF 37 600
# FräsStudio: Beispiel → 3D-Vorschau abspielen (dauert ohne Grafikkarte lange)
node fraes.js /pfad/fraesstudio/index.html /tmp/frF 12 2 700

# Videos + Standbilder erzeugen (Ausschnitt fürs „Maschinenbett“ oben: Breite:Höhe:x:y)
./enc.sh /tmp/stF stick 840:560:190:190 ../../website/media
./enc.sh /tmp/laF laser 1065:710:0:82 ../../website/media
./enc.sh /tmp/frF fraes 1065:710:20:88 ../../website/media
```

Die Zahl nach dem Ausgabeordner ist die Abspielgeschwindigkeit im Programm (kleiner = langsamer = längeres Video).
