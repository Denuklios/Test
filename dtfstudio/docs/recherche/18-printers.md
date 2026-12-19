# 18 – Andere DTF-Drucker und eine Abstraktion für Druckerprofile

Stand: Dez. 2026. Werte mit (?) sind nicht von Epson bestätigt. Sie stammen aus Verkäuferseiten oder Community-Quellen und müssen per Düsentest bzw. USB-Mitschnitt geprüft werden.

## 1. Zwei grundverschiedene Druckerklassen

**A) Umgebaute Epson-Desktop- und Fotodrucker (ESC/P2-Raster)**
Dazu gehören XP-15000, L1800, L805, ET-8550/L8050, P400/P600/P800 und Procolored-Geräte mit einem einzelnen L1800/L805-Kopf. Die Original-Elektronik von Epson bleibt drin. Der RIP schickt einen ESC/P2-Datenstrom (Remote-Mode `ESC ( R`, Rasterdaten mit `ESC i` bzw. `ESC . `, Farbwahl, Vorschub) an den Drucker. Zwei Fotofarben-Kanäle werden mit Weiß gefüllt. Mehr Hardware braucht man nicht, Cadlink, AcroRIP und ProRIP arbeiten genau so. Diese Klasse kann unsere Software direkt ansteuern. Gutenprint ist dafür die beste offene Referenz (escp2-Treiber: Kanäle, Düsenzahl, Auflösungen, Punktgrößen).

**B) Industrielle Maschinen mit XP600-, 4720-, i3200- oder i1600-Kopf (kein ESC/P2)**
Beispiele sind DTF-Rollenmaschinen mit 30/60 cm Breite und Procolored F13 Pro (2×XP600). Epson verkauft hier nur den Druckkopf. Mainboard, Kopfplatine, Schrittmotoren und Wellenformen kommen von chinesischen Herstellern wie Hoson, Senyang oder BYHX. Der RIP (Maintop, PhotoPrint, Flexi, neoStampa, Cadlink) erzeugt eine PRN-Datei im Format des Boards. Ein Steuerprogramm des Board-Herstellers schickt sie dann über USB oder Ethernet an die Maschine („PrintExp“/Print Manager bei Hoson, Senyang Control).
Das Protokoll ist proprietär und nicht dokumentiert, oft auch verschlüsselt oder an einen Dongle gebunden. Kopf-Timing, Wellenform, Pass-Masken und Bidirektional-Kalibrierung erledigt das Board. Unsere Software kann diese Klasse also nicht „wie ESC/P2“ ansteuern. Realistisch sind nur zwei Wege: eine Exportschnittstelle mit separierten Halbton-Bitmaps (1/2 Bit pro Kanal als TIFF/PRN, falls das Steuerprogramm Fremd-PRN annimmt) oder später ein SDK, das ein Board-Hersteller lizenziert.

## 2. Übersicht der Geräte

| Drucker | Kanäle original | → Weiß (typisch) | Breite | Protokoll | Düsen |
|---|---|---|---|---|---|
| **XP-15000** (Start) | C, M, Y, PK, Rot, Grau | Rot + Grau → W W | A3+ (329 mm) | ESC/P2 | 180 pro Farbe, 6 Reihen (Epson-Angabe) |
| **L1800** (= R1390/1430-Kopf) | C, M, Y, K, LC, LM | LC + LM → W W | A3+ | ESC/P2 | 90 pro Farbe ×6 (?) |
| **L805** (= R330/P50) | C, M, Y, K, LC, LM | LC + LM → W W | A4 (216 mm) | ESC/P2 | 90 pro Farbe ×6 (?) |
| **ET-8550 / L8180** | C, M, Y, PK, Pigment-K, Grau | meist Grau + PK → W, Pigment-K bleibt K (Belegung variiert!) | A3+ | ESC/P2 | 180 pro Farbe (?) |
| **ET-8500 / L8160** | wie 8550 | wie 8550 | A4 | ESC/P2 | 180 (?) |
| **L8050** (Nachfolger L805) | C, M, Y, K, LC, LM | LC + LM → W | A4 | ESC/P2 | (?) |
| **SC-P400** | PK, MK, C, M, Y, R, O, Gloss | z. B. R + O → W | A3+ | ESC/P2, Chip-Patronen | 180 (?) |
| **SC-P600 / P800** | PK/MK, C, VM, Y, LC, VLM, LK, LLK (9 Patronen, 8 Kanäle) | LC/VLM oder LK/LLK → W | 13″ / 17″ | ESC/P2, Chips (Resetter nötig) | 180 pro Farbe |
| **SureColor F1070 / F2100 / F2270, G6070** | CMYK + W (W auf 2–4 Kanälen) | Weiß ab Werk | A4 bis 24″ | Epson-eigener Dialekt, nur Garment Creator/Edge Print, Firmware prüft Patronen | – |
| **SC-F100/F500 (Sublimation)** | CMYK | kein DTF | – | – | – |
| **XP600-Maschinen** | 6 Reihen × 180 = 1080 Düsen pro Kopf; DTF: CMYK + 2×W oder 1 Kopf CMYK + 1 Kopf W | – | 30–60 cm | Hoson/Senyang-PRN | 1080/Kopf |
| **4720 / i3200-A1** | 8 Reihen × 400 = 3200 Düsen; DTF: 4 Farben × 2 Reihen, Weiß meist eigener Kopf | – | 60 cm | Board-PRN | 3200/Kopf |
| **Procolored F13 Panda/L805-Modelle** | Epson-L1800/L805-Elektronik, ProRIP | LC/LM → W | A3/A4 | ESC/P2 (?) | wie L1800/L805 |
| **Procolored F13 Pro / Dual-XP600** | eigenes Board | – | 33 cm | proprietär | 2×1080 |

Typische Umbau-Belegung: In den Weiß-Kanälen nur Weiß. Die beiden Weiß-Kanäle werden gemeinsam angesteuert, damit sich mehr Weiß übereinander legt. Die Reihenfolge ist entweder „erst Farbe, dann Weiß“ in einem Durchgang mit Versatz, oder zwei Durchgänge. Bei manchen Umbau-Anleitungen wechselt die Belegung (z. B. Gelb auf den K-Platz). Die Zuordnung Kanal → Tinte gehört deshalb in das veränderbare Profil, nicht in den Code.

## 3. ESC/P2-Farbcodes

Epson wählt die Farbe über eine **Farbnummer plus Dichte**: `ESC ( r 02 00 <Dichte> <Farbe>` oder als Farbbyte in `ESC i`. Die Basiswerte stehen in der Gutenprint-Dokumentation: K=0, M=1, C=2, Y=4. Hellmagenta und Hellcyan entsprechen Farbe 1 bzw. 2 mit Dichte 1 (alte Ein-Byte-Form: 17 = 0x11, 18 = 0x12). Grau und Hellschwarz sind K mit Dichte 1 (bzw. 2). Rot ist laut Gimp-Print-Quellen 7. Orange, Matt-/Fotoschwarz und die neueren Modelle müssen aus den aktuellen Gutenprint-Quellen (`src/main/escp2-channels.c`, Modelleinträge in `print-escp2-data.c`) und einem USB-Mitschnitt des Epson-Treibers bestätigt werden. Wichtig für das Design: Im Profil `{color, density}` getrennt speichern. Der Treiber setzt daraus pro Befehlsvariante das Byte zusammen.

## 4. Vorschlag: JSON-Schema für Druckerprofile

```json
{
  "id": "epson-xp15000-dtf",
  "name": "Epson XP-15000 (DTF-Umbau)",
  "driver": "escp2",
  "escp2": { "model": "XP-15000", "remoteInit": true, "rasterCmd": "ESC_i",
             "compression": "tiff_packbits", "usbVid": "04b8", "usbPid": "????" },
  "channels": [
    { "key": "C",  "ink": "cyan",    "role": "cmyk",  "escp2": { "color": 2, "density": 0 }, "head": 0, "row": 0 },
    { "key": "M",  "ink": "magenta", "role": "cmyk",  "escp2": { "color": 1, "density": 0 }, "head": 0, "row": 1 },
    { "key": "Y",  "ink": "yellow",  "role": "cmyk",  "escp2": { "color": 4, "density": 0 }, "head": 0, "row": 2 },
    { "key": "K",  "ink": "black",   "role": "cmyk",  "escp2": { "color": 0, "density": 0 }, "head": 0, "row": 3 },
    { "key": "W1", "ink": "white",   "role": "white", "escp2": { "color": 7, "density": 0 }, "origInk": "red" },
    { "key": "W2", "ink": "white",   "role": "white", "escp2": { "color": 0, "density": 1 }, "origInk": "gray" }
  ],
  "nozzles": { "perChannel": 180, "rows": 6, "pitchDpi": 120, "separationRows": 0,
               "disabled": { "W1": [] } },
  "resolutions": [
    { "id": "prod", "x": 1440, "y": 720,  "passes": 4, "bidirectional": true,  "dotSizes": ["S","M","L"] },
    { "id": "fine", "x": 1440, "y": 1440, "passes": 8, "bidirectional": false, "dotSizes": ["S","M","L"] }
  ],
  "dotSizes": { "bits": 2, "values": { "S": 1, "M": 2, "L": 3 } },
  "media": { "maxWidthMm": 329, "maxLengthMm": 1118, "roll": false,
             "margins": { "leftMm": 3, "rightMm": 3, "topMm": 3, "bottomMm": 14 } },
  "feed": { "unitDpi": 1440, "correction": 1.000, "bidiOffsetDots": 0 },
  "white": { "mode": "underbase", "order": "colorFirst", "channels": ["W1","W2"],
             "maxInk": 1.0, "choke": 2, "secondPass": false },
  "inkLimits": { "totalCmyk": 2.8, "perChannel": 1.0 },
  "maintenance": { "nozzleCheck": true, "cleanCmd": "ESC_CL", "whiteShakeReminderH": 8 }
}
```

Hinweise:
- `role` = `cmyk` | `white` | `light` | `spot` | `unused`. So lassen sich später Maschinen mit Fotofarben ohne Weiß, mit 4 Weiß-Reihen (i3200) oder mit Lack abbilden.
- `head`/`row` bilden die Düsenlage ab, die für Weave/Masken und mehrere Köpfe nötig ist. Bei Maschinen der Klasse B setzt `driver` sie auf `"export"`.
- Für `nozzles.disabled` gibt es ein Düsen-Ausblenden-Werkzeug: Ausgefallene Düsen werden vom Weave umgangen.
- Profile liegen als Dateien vor (eingebaut + Benutzerordner). Ein Schema-Validator (JSON Schema) prüft sie beim Laden.

## 5. Treiber-Schnittstelle

```ts
interface PrinterDriver {
  readonly id: string;                         // "escp2" | "export-tiff" | "hoson-prn" ...
  capabilities(profile): DriverCaps;           // Weave selbst? Punktgrößen? Status?
  discover(): Promise<PrinterPort[]>;          // USB/Netz/Spooler
  open(port, profile): Promise<PrinterSession>;
}
interface PrinterSession {
  status(): Promise<{ ready: boolean; inkLevels?: Record<string, number>; error?: string }>;
  beginJob(job: { resolution: string; widthDots: number; heightDots: number; copies: number }): Promise<void>;
  sendBand(band: { channelPlanes: Map<string, Uint8Array>;  // gepackte 2-Bit-Ebenen je Kanalschlüssel
                   yDot: number; rows: number; passIndex: number; direction: 1 | -1 }): Promise<void>;
  feed(dots: number): Promise<void>;
  endJob(): Promise<void>;
  nozzleCheck(): Promise<void>;
  clean(channels?: string[]): Promise<void>;
  cancel(): Promise<void>;
  close(): Promise<void>;
}
```

Die Pipeline ist **RIP-Kern** (Farbmanagement → CMYK+W-Separation → Rasterung pro Kanal) → **Weave-Planer** (aus `nozzles`, `resolutions`, `passes`) → **Treiber** (kodiert nur noch Befehle). Der Weave sitzt im Kern und wird aus dem Profil berechnet. Treiber der Klasse B melden `capabilities().weave = "device"` und bekommen ganze Seiten statt Bänder.

## Anforderungen für unsere Software

1. **Profilgesteuert statt fest codiert:** Kanäle, Weiß-Zuordnung, ESC/P2-Farbe + Dichte, Düsenzahl/-reihen, Auflösungen, Punktgrößen, Ränder, Maximalbreite und Vorschubkorrektur kommen aus einer JSON-Datei mit Schema-Prüfung. Erstes Profil: XP-15000 (Rot + Grau → Weiß). L1800/L805 (LC + LM → Weiß) und ET-8550 folgen nur durch neue Profile.
2. **Kanal-Umbelegung in der Oberfläche:** Der Nutzer stellt ein, welcher physische Kanal welche Tinte hat. Die Umbau-Belegungen sind nicht einheitlich.
3. **Treiber-Schnittstelle mit zwei Implementierungen:** `escp2` (direkt über USB, Klasse A) und `export` (separierte 1/2-Bit-TIFFs pro Kanal für Board-Maschinen, Klasse B). Hoson/Senyang-PRN nur, wenn es Doku oder ein SDK gibt.
4. **Weave/Pass-Planer im Kern**, berechnet aus Düsengeometrie. Ausgefallene Düsen im Profil ausblendbar.
5. **Farbcodes verifizieren:** Vor der Implementierung die ESC/P2-Codes für Rot, Grau und Orange sowie die USB-ID des XP-15000 per Gutenprint-Quellen und USB-Mitschnitt bestätigen.
6. **Mehrkopf- und Mehrreihen-Fähigkeit** (`head`, `row`, Versatz) von Anfang an im Schema, damit i3200/XP600-Maschinen später passen.
7. **Weiß-Parameter pro Profil:** Reihenfolge (Farbe zuerst, gespiegelt auf Folie), Choke, Deckkraft, beide Weiß-Kanäle gemeinsam. Dazu Wartung (Düsentest, Reinigung, Weiß-Schüttel-Erinnerung).
8. **Keine Epson-SureColor-F/G-Ansteuerung planen:** Firmware und Patronen sind geschlossen, dafür gibt es nur Epsons eigene Software.

Quellen: Gutenprint/Gimp-Print ESC/P2-Doku (gimp-print.sourceforge.io/reference-html/c463.html, opensource.apple.com gimp_print escp2-channels.c), Epson Australien XP-15000-Datenblatt (180 Düsen pro Farbe), bchtechnologies.com (Umbauten ET-8550/ET-2803), Procolored-Handbücher F13/K13 und Support-Seiten, Händlerangaben Xinflying/Winnerjet/HeatPressNation (i3200 + Hoson, Maintop/PhotoPrint/neoStampa).
