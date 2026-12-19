# 16 – Wartung aus der Software: Düsentest, Reinigung, Status, DTF-Pflege (Epson XP-15000 DTF)

Quelle Hauptteil: Gutenprint `src/escputil/escputil.c` (zitiert aus dem aktuellen Quelltext), plus Erfahrungswerte aus DTF-RIPs (AcroRIP, CADlink Digital Factory, Flexi/PrintFactory DTF-Module, Forenberichte). Unsichere Punkte sind als **[prüfen]** markiert – vor Nutzung mit USB-Mitschnitt (USBPcap/Wireshark) des Epson-Treibers bzw. Epson Printer Utility gegen den echten XP-15000 abgleichen.

## 1. Grundbausteine (Byte-Sequenzen)

**a) Packet-Modus (IEEE 1284.4 / D4) verlassen** – neuere Epsons (alle ab ca. 2003, sicher der XP-15000) starten im D4-Paketmodus, wenn ein Treiber/Statusmonitor zuletzt gesprochen hat. Vor jedem Rohkommando senden:
```
00 00 00 1B 01 40 45 4A 4C 20 31 32 38 34 2E 34 0A 40 45 4A 4C 20 20 20 20 20 0A 1B 40
= "\0\0\0" ESC 01 "@EJL 1284.4\n@EJL     \n" ESC "@"
```
(escputil `exit_packet_mode_old`). Das `ESC 01 @EJL` ist der Wechsel in EJL; die fünf Leerzeichen sind Pflicht.

**b) Remote-Mode-Rahmen** (escputil `remote_hdr` / `remote_trailer`):
```
Start:  1B 40 1B 28 52 08 00 00 52 45 4D 4F 54 45 31     ESC @ ESC ( R 08 00 00 "REMOTE1"
Befehl: <2 ASCII-Zeichen> <Länge LSB> <Länge MSB> <Argumente…>
Ende:   1B 00 00 00                                       (Remote-Mode verlassen)
        1B 00 ... bzw. danach ESC @ als Reset
```
Escputil hängt `1B 00 00 00 1B 00` an. Mehrere Befehle dürfen zwischen Start und Ende hintereinander stehen.

**c) Düsentest (escputil -n)**
```
<exit packet mode>
1B 40 1B 28 52 08 00 00 "REMOTE1"
56 49 02 00 00 00        "VI" 02 00 00 00   (nur manche Modelle, escputil sendet es optional)
4E 43 02 00 00 10        "NC" 02 00 00 10   (neues Muster, Modelle mit "nozzle_check new")
   oder
4E 43 02 00 00 00        "NC" 02 00 00 00   (klassisch)
1B 00 00 00
```
Der Drucker zieht Medium ein und druckt sein internes Muster. Für DTF: Folie A4/A3 einlegen. Für den XP-15000 zuerst `NC 00 10` probieren, sonst `NC 00 00` **[prüfen]**.

**d) Kopfreinigung (escputil -c)**
```
<exit packet mode> + Remote-Start
43 48 02 00 00 00        "CH" 02 00 00 00   = Reinigung aller Farben
1B 00 00 00
```
Gruppenreinigung: Das zweite Argumentbyte wählt bei neueren Modellen die Düsengruppe (00 = alle; andere Werte modellabhängig, z. B. 01/02… pro Farbpaar, 0x10/0x11 = „Power/Strong Cleaning“) **[prüfen per Mitschnitt]**. Beim XP-15000 (6 Farben C, M, Y, K, LC, LM – im DTF-Umbau meist C, M, Y, K + 2× Weiß auf LC/LM) wäre eine reine Weiß-Reinigung ideal; existiert sie nicht, muss „alle“ benutzt werden (kostet ca. 1–2 ml pro Zyklus und füllt die Restfarbpads).

**e) Status / Tintenstand (escputil -i / -s)**
Nur bidirektional sinnvoll (USB-Endpoint IN lesen). Zwei Generationen:
- Neu (D4/Paket-Kanal „EPSON-CTRL“): Anfrage `73 74 01 00 01` = `"st" 01 00 01`; Identifikation `"di" 01 00 01`; erweiterte Tintenabfrage `"ii" 02 00 01 01`.
- Alt (Remote-Mode): `"ST" 02 00 00 01` im REMOTE1-Rahmen; Identifikation über `1B 01 "@EJL ID\r\n"` → Antwort enthält `@EJL ID` mit `MDL:`/`CMD:`-Feldern.
- Antwort beginnt mit `@BDC ST2\r\n` (bzw. „st“) + 2-Byte-Länge, dann Blöcke `[Kopf-Byte][Länge][Daten]`:
  - `0x01` Status (00 Fehler, 01 Selbstdruck, 02 beschäftigt, 03 wartet, 04 bereit, 07 Reinigung, 0A Tintenwechsel …)
  - `0x02` Fehlercode (z. B. Papierstau, Tinte leer, **Wartungsfehler/Pads voll**)
  - `0x0F` Tinteninfo: Eintragsgröße (3), dann je Patrone `[Farbcode][Untercode][Füllstand %]`
  - weitere Blöcke (0x10 Seriennr., 0x13 …, 0x37 Wartungsbox bei Modellen mit Box) modellabhängig.
- Altes ASCII-Format: `@BDC ST\r\nST:04;…;IQ:5C5A60…;` (IQ = hex % je Farbe).
- Wichtig: Im echten D4-Modus muss der Host zuerst einen 1284.4-Kanal öffnen (`d4lib`: Init-Transaktion, `OpenChannel` auf Socket „EPSON-CTRL“, Credits). Einfacher Weg: Paketmodus verlassen (1a) und klassische Remote-Abfrage nutzen. Unter Windows liefert der Epson-Spooler/Statusmonitor den Kanal oft schon belegt → eigener USB-Zugriff (WinUSB/libusb) nötig oder Statusmonitor deaktivieren.
- Bei DTF mit Chip-Resettern/Dauerchips ist der Tintenstand **wertlos** (immer 100 % o. ä.) → nur als „Patrone erkannt ja/nein“ nutzen.

## 2. Resttintenzähler (Waste-Ink-Pad)
- Nicht über ESC/P2-Remote lesbar; nur über die Epson-Servicebefehle `"||"` (EEPROM lesen/schreiben, modellabhängiger Schlüssel) – genutzt von reinkpy/WIC/Adjustment-Program. Zähler-Adressen sind modellspezifisch, Schreiben ist riskant/rechtlich grau. Empfehlung: **nur lesen** (optional, Experten-Menü), Fehlercode „Wartung erforderlich“ aus Status-Block 0x02 sauber anzeigen.
- Eigene Software-Schätzung führen: jede Reinigung, Düsentest, Purge-Streifen und Druckfläche (ml) mitzählen → Anzeige „geschätzt X ml im Pad/Abfallflasche“. DTF-Umbauten haben meist externen Abfallschlauch → Erinnerung „Abfallflasche leeren“.

## 3. DTF-spezifische Wartung in RIPs (Marktüblich)
- **Weiß-Rührerinnerung**: Weiß (TiO2) sedimentiert. RIPs zeigen Hinweis „Weißtank schütteln“ bei Programmstart/nach X Stunden Pause; Hardware-Umbauten haben Rührmotor/Umwälzung. Software: Timer seit letztem Druck + Bestätigungsknopf.
- **Auto-Düsentest vor Job**: Option „vor erstem Job des Tages / nach > N h Pause Düsentest drucken“. Besser als internes NC-Muster: eigenes kleines Testmuster am Folienanfang (Treppenmuster je Kanal, inkl. Weiß), spart Folie.
- **Keep-alive / Wartungsdruck**: geplanter Druck alle 12–48 h (typisch täglich) eines kleinen Farbbalkens CMYK+W (z. B. 5×100 mm), wenn Gerät nicht benutzt; Alternativ automatische Reinigung (teurer). Muss laufen, während PC an ist (Hintergrunddienst/Tray).
- **Purge-/Spülstreifen neben dem Job**: schmaler Streifen (2–5 mm) je Kanal am Rand jeder Bahn bzw. jedes Bogens, damit selten genutzte Düsen (besonders Weiß und Hellkanäle) feuern. Umsetzung im RIP-Raster: zusätzliche Spalte mit 100 % jedes Kanals, auf der Folie neben dem Motiv, wird später weggeschnitten.
- **Weiß-Durchspülen (White Flush)**: in manchen RIPs Funktion, die nur Weiß in vollen Bahnen druckt (Rasterdatei mit 100 % Weiß) – nutzt den normalen Druckweg statt Reinigung, spart Tinte.
- **Feucht-Parken/Capping-Hinweis**: Nach Arbeitsende Kopf in Parkposition prüfen; bei Langpausen (> 3 Tage) Reinigungsflüssigkeit-Hinweis.
- **Wartungsprotokoll**: Datum/Uhrzeit jeder Reinigung, Düsentest-Ergebnis (Foto/Abhaken), Fehlende-Düsen-Kompensation (z. B. AcroRIP „Nozzle compensation“) optional.

## 4. Praxisprobleme
- Nach `CH`/`NC` ist der Drucker 30–90 s beschäftigt; Status 07 abwarten, keine Jobs senden.
- Manche Firmware ignoriert Remote-Befehle, wenn vorher kein `exit packet mode` kam → immer senden.
- Windows: Direktzugriff über den Spooler mit Datentyp RAW (`WritePrinter`) reicht für NC/CH; für Statuslesen braucht es USB-Lesezugriff (Epson-Treiber blockiert ggf.).
- Firmware-Updates des XP-15000 können Remote-Befehle nicht entfernen, aber Chip-Prüfung verschärfen – Firmware-Update in der Software nie anbieten.

## Anforderungen für unsere Software
1. Modul `Wartung` mit Funktionen `duesentest()`, `reinigen(gruppe)`, `status()`; jedes Kommando sendet zuerst die Exit-Packet-Mode-Sequenz und den REMOTE1-Rahmen (Bytes oben, als Konstanten im Code mit Kommentar).
2. Düsentest-Variante wählbar: internes Epson-Muster (`NC 00 10` / Fallback `NC 00 00`) und eigenes Mini-Testmuster inkl. Weiß über den normalen Druckweg.
3. Reinigung: „alle“ (`CH 00 00`) sicher; Gruppen-/Stark-Reinigung erst nach USB-Mitschnitt am echten Gerät freischalten. Vor Reinigung Warnhinweis mit Tintenverbrauch.
4. Statusanzeige (bereit/beschäftigt/Fehler + Fehlertext) per `st 01 00 01` bzw. `ST 00 01`, Parser für `@BDC ST2`-Blöcke 0x01/0x02/0x0F; Tintenstand nur als Info, da Dauerchips. Nach Wartungsbefehlen warten bis Status „bereit“.
5. Fehler immer sichtbar anzeigen (inkl. „Drucker belegt/kein Rückkanal“), Knopf „Erneut versuchen“.
6. DTF-Pflege-Assistent: Weiß-Schüttel-Erinnerung (Timer), Auto-Düsentest nach > N h Pause (Schalter + Stundenzahl), täglicher Keep-alive-Farbbalken zu fester Uhrzeit (ein Schalter, Standard an), optionaler Purge-Streifen neben jedem Job (Schalter + Breite).
7. Wartungsprotokoll und eigener Zähler „geschätzte Abfalltinte“ mit Erinnerung „Abfallflasche leeren“; EEPROM-Pad-Zähler nur lesend und nur im Expertenmenü, nie zurücksetzen.
8. Alles einfach halten: eine Seite „Wartung“ mit drei großen Knöpfen (Düsentest, Reinigen, Weiß spülen) und den Schaltern aus Punkt 6.
