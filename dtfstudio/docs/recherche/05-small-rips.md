# 05 – Kleinere/günstige DTF-RIPs und Treiber für das Epson XP-15000

Stand der Recherche: Dez. 2026. Quellen sind überwiegend Hersteller- und Händlerseiten und Foren. Mit (?) markierte Punkte sind nicht unabhängig bestätigt.

## Kommerzielle kleine RIPs/Treiber

- **PrintFab Pro XL (ZEDOnet, Hersteller von TurboPrint)**: Das XP-15000 steht ausdrücklich auf der offiziellen DTF-Liste. Weiß ersetzt dabei die Kanäle **Grau (GY) und Rot (R)**. PrintFab ist ein eigener Druckertreiber und erzeugt die Druckdaten selbst. Es setzt also nicht auf den Epson-Treiber auf.
  - Weiß-Einstellungen im „PrintFab Composer“: Modus (Weiß aus dem Alphakanal ODER per Helligkeitsschwelle, also Weiß nur unter Farben, die dunkler als die Schwelle sind), Weiß-Intensität getrennt für helle und dunkle Farben, „White on top“ (Weiß als letzte Schicht), Wahl der Patronen für Weiß (Ausweichen, wenn eine Düse verstopft ist oder Tinte fehlt).
  - ZEDOnet begründet das so: Nur bei Epson lassen sich einzelne Düsen direkt ansteuern. Das ist nötig, damit Weiß vor bzw. nach der Farbe kommt. Laut ZEDOnet funktioniert DTF mit Weiß deshalb derzeit nur mit Epson-Druckern.
  - Verfügbar ab PrintFab für Windows 3.0, für Mac als PrintFab 3 Beta. Vorher gab es eine Beta auf Anfrage (2024). Die Linux-Version TurboPrint hat laut Forum (?) kein DTF. Ein Preis steht nicht auf der DTF-Seite.
  - Für das ET-8550 gibt es eine eigene Treibervariante „RIP“ (Weiß → BK/PB-Tanks, Schwarz → GY-Tank). Das zeigt: Die Kanalzuordnung hängt vom Umbau ab und muss frei einstellbar sein.
- **AcroRIP (früher als EKprint vermarktet, V10.x/V11.x, ca. 300–400 USD, USB-Dongle)**: Das in der Bastlerszene am weitesten verbreitete RIP für umgebaute Epsons. Händler nennen Medienvorgaben für XP-15000/ET-8500/ET-8550 (V10.7). Die Weiß-Zuordnung erfolgt über einen Kanal-String, z. B. „YKWWMC“ (Brildor-Handbuch). Beim umgebauten XP-15000 liegt Weiß laut Forum meist auf den zwei verbleibenden Kanälen (?). Technisch arbeitet AcroRIP mit eigenen Rohdaten (ESC/P2) und umgeht den Epson-Treiber (?, nicht offiziell dokumentiert).
- **EKprint Studio (DTG Pro u. a.)**: Ein Textil-RIP. Die Lizenz wird an das Druckermodell gebunden: Der Händler muss das Modell beim Entwickler freischalten lassen. BCH beschreibt das Einrichten des XP-15000 („Configuration > Printer Setup“). Eine offizielle Liste der unterstützten Drucker gibt es nicht (?).
- **Maintop DTF RIP (6.x/7.x)**: Weit verbreitet bei chinesischen DTF-Maschinen mit Epson-Köpfen (L1800/XP600/i3200). Eine offizielle Bestätigung für das XP-15000 habe ich nicht gefunden. Selbst BCH kennt nicht einmal für das ET-8550 eine verlässliche Bestätigung. Maintop steuert meist die Boards von Hoson/Senyang an und weniger Epson-Desktop-USB (?).
- **RIIN RIP**: Kein Treffer zu RIIN mit XP-15000. Das ist ein chinesisches RIP für Industrie-DTF/UV mit eigenen Boards (?). Für Desktop-Epsons vermutlich irrelevant.
- **Colorsun/Ennovor „DTF RIP V11.2“ (USB-Key, ca. 170 USD, Windows 7/10)**: Laut Händlerangaben (Newegg/eBay) kompatibel mit XP-15000, ET-8550/8500, L1800, L800/805, R1390. Nach den Versionsnummern ist es sehr wahrscheinlich ein umgelabeltes AcroRIP (?).
- **DTF Station (Prestige-Drucker)**: Kein eigenes RIP. Mitgeliefert wird **DigiRIP** (Prestige A4 = L805-Kopf, A3+, A+ R; Version 11, 15 Tage Testversion) bzw. **neoStampa** (Prestige R1 = F1080-Kopf). neoStampa „Delta DTF Station Edition“ kostet ca. 1000 USD. DigiRIP wird auch für XP-15000-Umbauten genannt (?). Es basiert wahrscheinlich auf AcroRIP/EKprint (?).
- **Digital Factory (CADlink/Fiery) als Referenz nach oben**: Führt „XP-15000 DTF“ und „XP-15000 DTF v2“ als eigene Druckertreiber. Daneben gibt es einen „Epson DTF Printer Driver“ für 250 USD als Zusatz zur Basislizenz.
- **Weitere günstige Namen**: WhiteRIP, PrintExp (AliExpress-Board-Software), ProRIP DTF (DTG Pro), Gallery DTF RIP (USCutter). Keiner davon ist für das XP-15000 seriös dokumentiert. Zu „Cobra DTF RIP“ gab es keinen Treffer.

## Muster: Wie das XP-15000 angesteuert wird

- Alle ernsthaften Lösungen bringen einen **eigenen Treiber bzw. eigene Rohdaten** mit. Der Epson-Originaltreiber kann weder Weiß noch eine freie Kanalbelegung.
- Das XP-15000 hat 6 Farben (C, M, Y, K, R, GY). Beim Umbau werden 2 Kanäle zu Weiß. Bei PrintFab sind das R und GY, bei anderen Umbauten teils andere Kanäle. CMYK bleibt erhalten.
- Typische Funktionen: Weiß-Unterlage aus Alpha/Schwelle, Weiß-Intensität, Weiß zuletzt drucken (Film wird von der Rückseite gesehen), Spiegeln, Weiß-/Farbschicht getrennt oder gleichzeitig, Düsenausfall-Ersatz, Druckkopfreinigung und Düsentest.

## Open Source (Ergebnis: es gibt praktisch nichts)

- **GutenRIP** (SourceForge, nicht GitHub): https://sourceforge.net/projects/gutenrip/. Ändert Gutenprint-Definitionsdateien für Weiß-Unterlage plus 3-Farb-Komposit (ursprünglich DTG). Es gibt einen Windows-Build v0.0.0.8 und ein angekündigtes GIMP-Plugin für 2 Ebenen. Wirkt alt bzw. eingeschlafen (?).
- **pyToneRIP** (GPL-3.0): https://github.com/dfoxelf/pyToneRIP. Open-Source-RIP für Epson unter Windows, aber nur Schwarzweiß-Foto. Enthält Python/Cython-Raster-Engine, Druckerkatalog (Expression, EcoTank, SureColor), „Print Support App“ und schickt RAW an die Epson-Warteschlange. Kein Weiß und kein DTF, aber eine **gute Architekturvorlage** (Erzeugung von Druckerbefehlen und RAW-Versand unter Windows).
- **Gutenprint** (ESC/P2-Treiber, GPL): https://gimp-print.sourceforge.io/. Kennt die ESC/P2-Rasterbefehle und Epson-Fotomodelle. Das XP-15000 wird laut Gutenprint-Listen unterstützt (?), die Daten müssen gegen den aktuellen Stand geprüft werden. Laut eigener Doku ist die ESC/P2-Referenz „nicht immer korrekt und sicher nicht vollständig“. Das ist trotzdem die wichtigste offene Quelle für Düsenanordnung, Mikroweave und Tropfengrößen.
- **„OpenDTF“**: existiert nicht. Treffer betreffen nur „OpenTDF“, ein Verschlüsselungsprojekt. Auf GitHub ließ sich kein DTF-RIP finden.

## Anforderungen für unsere Software

1. **Eigene ESC/P2-Rohdaten erzeugen** und RAW an USB/Spooler schicken, ohne den Epson-Treiber. Gutenprint (escp2-Modelldaten) und pyToneRIP (Windows-RAW-Pfad) als Referenz nutzen, GPL-Lizenz beachten.
2. **Freie Kanalzuordnung pro Druckerprofil**, z. B. XP-15000: Weiß = R+GY (Standard wie PrintFab), umschaltbar. So kommen später weitere Drucker (ET-8550, L1800, XP600) einfach als Profil dazu.
3. **Automatische Weiß-Unterlage**: aus dem Alphakanal oder per Helligkeitsschwelle, Intensität getrennt für helle und dunkle Bereiche, Choke (Weiß schmaler als Farbe), Weiß ausfiltern, wo das Motiv selbst weiß ist.
4. **DTF-Standards ohne Nachdenken**: automatisch spiegeln, Farbe zuerst und Weiß zuletzt bzw. darüber, Weiß-Kanäle einzeln abschaltbar (verstopfte Düse).
5. **Wartung eingebaut**: Düsentest, Reinigung, Weiß-Umwälzung bzw. Erinnerung an Weiß-Spülung, denn Weiß setzt sich ab.
6. **Einfach statt Profi-Dialoge**: ein Knopf „Drucken“ mit gutem Standardprofil, Einstellungen nur bei Bedarf. Die Konkurrenz ist teuer (170–1000 USD, Dongle, an Modell gebundene Lizenz) und kompliziert. Das ist unser Vorteil.
7. **Keine Dongle- oder Lizenzbindung**, Windows zuerst. Am Ende soll das Programm wie die anderen Windows-Programme über Projekte\_bau gebaut werden.
