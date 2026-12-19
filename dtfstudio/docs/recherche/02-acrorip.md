# 02 – AcroRIP (9.x / 10.x / 11) für DTF

Stand: Web-Recherche 12/2026. Quellenlage dünn: Es gibt keine offizielle, frei zugängliche AcroRIP-Doku. Die meisten Angaben stammen aus Händler-Handbüchern (Brildor DTF User Manual, AcroRIP 9), Händler-FAQ (iehk, dtgpro) und Foren. **[unsicher]** = nicht belegt oder nur eine Quelle.

## Versionen und Lizenz
- **9.0x**: alte Win32-Anwendung (`Acro90.exe`, `Acro90W.exe`). Laut Brildor-Handbuch: Virenscanner ausschalten, beide EXEs als Ausnahme eintragen, **Kompatibilitätsmodus „Windows 98/ME“ + „Als Administrator ausführen“**. Daran sieht man, wie alt der Code ist.
- **10.x** („DTGRIP“, 10.2/10.3/10.5/10.7): Windows 7/8/10. Seit 10.5 „RIP BOOST“ (Schnellmodus nur für L1800, laut Händlern 30–40 % schneller). Windows 11 ist laut einigen Händlern „not compatible“, laut anderen geht es, wenn man den Defender abschaltet. V10-Lizenzen lassen sich nicht auf V11 upgraden.
- **11.x** („DTFRIP“, 11.2/11.5): Windows 7–11. Editionen **desktopDTF** (darin „Epson Photo XP-15000“, L1800, L800/805, ET-8550, P400/P600/P700, 1390/1400, R1800–R3000) und **wideDTF** (Stylus Pro, SureColor P-Serie, XP600/I1600/I3200 über Hoson-Boards). Neu: Multi-Image-Layout, „One-pass white and color“, „Custom ink channel settings“, „Channel substitution“, Rollenzufuhr, Paper Cut, Lack (Varnish, nur wideDTF). 15-Tage-Testversion ohne Dongle.
- **Lizenz**: USB-Hardware-Dongle, für jede Edition ein eigener. Läuft immer nur an einem PC, lässt sich umstecken. Weit verbreitet sind gecrackte „dongleless“-Versionen. Diese sind oft der Grund für Virenwarnungen und dafür, dass man Antivirus-Ausnahmen braucht.

## Ansteuerung des Druckers
- Im Reiter **Printer** wählt man ein **Druckermodell** (Engine-Profil) und einen **Port**. Bei AcroRIP 9 musste man für L1800-Umbauten **„Stylus Photo 1390/1400“** wählen. Die L1800 hat dieselbe Engine und wurde nicht direkt unterstützt. Ab v10.2/10.3 gibt es laut Video-Titeln ein eigenes XP-15000-Profil **[unsicher]**.
- Unter „Port“ steht laut Handbuch „your selected printer“. Gemeint ist die **installierte Windows-Druckerwarteschlange des Original-Epson-Treibers**. AcroRIP erzeugt selbst ESC/P2-Rasterdaten und schickt sie roh (RAW) über den Spooler an diese Warteschlange. Der Epson-Treiber muss also installiert sein, sein Rendering wird aber umgangen **[plausibel, nicht offiziell belegt]**. Einen eigenen Porttreiber installiert AcroRIP nicht **[unsicher]**. Bei Hoson-Boards (wideDTF) läuft die Ansteuerung anders, nämlich über deren Controller bzw. COM- oder Netzwerk-Port.
- „**Check paper size** = OFF“ (Brildor): Damit wird die Prüfung des Papierformats in der Druckausgabe abgeschaltet.

## Kanäle / Weiß beim XP-15000
- Das XP-15000 hat 6 Farben: **Bk, C, M, Y, Rot, Grau**. Beim DTF-Umbau kommt **Weiß in die Rot- und Grau-Schächte** (Chipless-CISS). CMYK bleibt, wo es ist (BCH Technologies und Forum).
- AcroRIP-Einstellung „**Ink Channel**“ im Reiter Color Management: Das ist eine Auswahlliste mit festen Kanal-Reihenfolgen. Für die 1390/L1800 (6 Kanäle C, M, Y, K, LC, LM) schreibt Brildor **„YKWWMC“** vor. Dabei landet Weiß in den LC/LM-Düsenreihen, und die Zeichenkette beschreibt die Düsenreihen in physischer Reihenfolge. Andere Listeneinträge haben die Form „CMYKWW“, „WWCMYK“ usw. Welcher Eintrag für die Rot/Grau-Reihen des XP-15000 richtig ist, ist **[unsicher]** und wird meist vom Händler vorgegeben.
- **Channel substitution** (v11): Eine Farbe lässt sich auf einen anderen Kanal umlegen, zum Beispiel Gelb in einen Weiß-Schacht, wenn eine Düsenreihe verstopft ist.

## Weiß-Einstellungen (Reiter „White Ink Control“ bzw. „White“)
- **White layer generation** (Modi, belegt durch das Brildor-Handbuch für v9):
  - **Spot Color (TIFF RGB)**: Ein Volltonkanal aus Photoshop (TIFF mit Zusatzkanal, schwarz gefüllt) wird als Weißmaske gelesen.
  - **100% White under any colored pixel**: Weiß unter allem außer reinem Schwarz und Transparenz.
  - **Gradient White under any colored pixel**: Die Weißmenge richtet sich nach der Helligkeit.
  - **White Gradient (Negative)** und **(Positive)**: selektives Weiß, invertiert bzw. normal, inklusive Hintergrund.
- **Decrease** = Choke: Verkleinert die Weißebene um **0–10 px**. Die Einheit ist Pixel, nicht mm.
- **View**: Vorschau von Weißebene, Farbebene und Komposit, wählbar ist auch die Farbe des Materials.
- **Dot size für Weiß**: „Same Dot Size“ (deckende Basis) oder „Large Dot Size“ (Weiß als Raster, „dilate“) (iehk-FAQ, Scribd-Handbuch).
- **Weiß-Volumen und -Dichte** lassen sich getrennt einstellen, ebenso die **Reihenfolge Weiß vor oder nach Farbe**.
- **Druckoptionen**: **„Print Color First“** und **„Color+White“** müssen für DTF beide aktiv sein: erst Farbe, dann Weiß obendrauf, gespiegelt. Für reinen Weißdruck beide ausschalten. Ab v11 gibt es **One-pass**: Weiß und Farbe in einem Durchgang, mit versetzten Düsenreihen.
- Begriffe wie „White on top“ oder „Under color“ sind in AcroRIP nicht belegt. Sie stammen aus PrintFab und Caldera.

## Farbe / Tintenlimit
- **Ink limit** gilt gesamt und **pro Kanal**. Brildor empfiehlt als Start **40 % Farbe / 50 % Weiß**. BCH (L1800, v10.7, 1440×720) nennt **Farbe 50–60 %, Weiß 60–130 %, typisch 70–100 %**. Weiß über 100 % ist also möglich, die Skala ist relativ.
- CMYK-Pegel liegen standardmäßig bei 100 %. Mitgeliefert wird ein generisches **CMYK.icc**. Eigene ICC-Profile lassen sich laden.

## Druckmodi
- **Getrennte Auflösung für Weiß und Farbe**. Standard ist **1440×720**. Für deckenderes Weiß wird das Weiß höher gestellt, z. B. **1440×1440**. Uni- oder bidirektional ist wählbar. Ein Nutzer berichtet, dass nur 1440×1440 bidirektional brauchbare Fotos ergibt.
- Microweave bzw. Interlace ist einstellbar, die genaue Bezeichnung ist **[unsicher]**. Eine Pass-Zahl wird nicht direkt angezeigt, sie ergibt sich aus Auflösung und Modus **[unsicher]**. RIP BOOST ist ein Schnellmodus nur für L1800.
- Reiter **Layout**: Spiegeln (Pflicht bei DTF), Papierformat, Kopien, Wiederholungen, Ränder. Ab v11 mehrere Bilder.

## Bekannte Probleme
- Uralter Code: Win98-Kompatibilitätsmodus, Admin-Rechte, Virenscanner-Ausnahmen, Ärger mit Windows 11 und dem Defender.
- Der Dongle ist ein Single Point of Failure. Viele Raubkopien sind mit Malware-Risiko unterwegs.
- Die Kanal-Reihenfolge ist für Anwender kryptisch („YKWWMC“). Falsche Zuordnung bedeutet Weiß im Farbkanal.
- Wird ein weißer Hintergrund in der Datei nicht entfernt, druckt er als Weißtinte. Es gibt keine automatische Freistellung.
- Choke nur in Pixeln und höchstens 10 px. Kaum Hilfe zu den Einstellungen, alles nach Gefühl („make your own tests“).
- Kein offizielles XP-15000-Kanalschema. Anwender sind auf Händler-Videos angewiesen.
- Bei Hoson- bzw. COM-Port-Geräten fällt der USB-Seriell-Treiber aus (CH341/FTDI), Ergebnis: „printer not found“.

## Anforderungen für unsere Software
1. **Kanal-Mapping als visueller Dialog** statt kryptischer Zeichenketten: Die 6 Düsenreihen des XP-15000 (Bk, C, M, Y, R, Gy) werden angezeigt, für jede Reihe wählt man die logische Tinte (C/M/Y/K/W/aus). Voreinstellung XP-15000-DTF: R und Gy auf Weiß. Dazu ein Testdruck „Kanal-Identifikation“, der jede Reihe beschriftet druckt.
2. **Kanal-Ersatz** (Channel substitution) für verstopfte Reihen, umschaltbar pro Auftrag.
3. **Weißmodi** wie bei AcroRIP: Volltonkanal/Maske aus Datei, 100 % unter allem Nicht-Transparenten (Alpha-Schwellwert, optional „reines Schwarz ausnehmen“), Verlauf nach Helligkeit (positiv/negativ), Weiß nur.
4. **Choke in mm** (intern in Pixel umgerechnet), feiner als 1 px und über 10 px hinaus. Dazu Spread (Weiß größer als Farbe) und Schutz für feine Linien.
5. **Getrennte Einstellungen für Weiß und Farbe**: Auflösung (720/1440 × 720/1440), Tintenlimit gesamt und pro Kanal (Weiß bis über 100 % durch Mehrfachdruck oder große Tropfen), Tropfengröße (klein/mittel/groß bzw. „Weiß als Raster“), uni- oder bidirektional, Anzahl der Durchgänge bzw. Weave.
6. **Reihenfolge und Durchgänge**: Standard bei DTF ist erst Farbe, dann Weiß, gespiegelt. Wahlweise zwei getrennte Durchgänge oder One-pass mit versetzten Düsenblöcken. Spiegeln ist bei DTF standardmäßig an.
7. **Ansteuerung**: ESC/P2 roh über den Windows-Spooler an die vorhandene Epson-Warteschlange (Datentyp RAW) oder direkt an den USB-Port. Keine Admin-Rechte, kein Kompatibilitätsmodus, sauber signiert, keine Virenscanner-Ausnahmen nötig.
8. **Automatische Hintergrund-Erkennung** (weiße oder einfarbige Fläche wird transparent), damit kein ungewollter Weißblock entsteht. Vorschau mit Weiß, Farbe, Komposit und frei wählbarer Shirtfarbe.
9. **Profile und Voreinstellungen** pro Drucker, Folie und Tinte als speicherbare Rezepte mit sinnvollen Startwerten (z. B. Farbe 50–60 %, Weiß 80–100 %, 1440×720, Choke ca. 0,1–0,2 mm). ICC-Profil frei ladbar.
10. Kein Dongle. Mehrere Bilder anordnen (Nesting) schon in der ersten Version. Klare Fehlermeldungen, wenn der Drucker nicht gefunden wird.

Quellen: Brildor DTF User Manual (AcroRIP 9, PDF), dtgpro.com/cicproduct/acrorip-v11, iehk.com/acrorip-software-complete-faq-guide, bchtechnologies.com (L1800 v10.7 Q&A; XP-15000 Rot/Grau→Weiß), turboprint.info Forum (XP-15000 DTF).
