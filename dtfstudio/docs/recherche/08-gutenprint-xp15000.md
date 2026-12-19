# 08 – Gutenprint printer definition for the Epson XP-15000

Source: Gutenprint git HEAD (5.3.6-pre, commit 63d1118, Dec 2026), cloned from
`https://git.code.sf.net/p/gimp-print/source` into
`/tmp/claude-0/s/640220157936/scratchpad/gp/src`. All values below are read from the files, not guessed.
The XP-15000 has been supported since 5.3.3 (NEWS: "Epson Expression XP-15000 Series" added). It is **not**
marked EXPERIMENTAL (the SC-P400/P600/P800 are).

## 1. Registration
`src/xml/printers/escp2.xml` line 99:
```
name="Epson XP-15000 Series" driver="escp2-xp15000" model="132" parameters="standard_params"
deviceid="MFG:EPSON;CMD:ESCPL2,BDC,ESCPR7,END4,GENEP;MDL:XP-15000 Series;..."
```
It has its own model: **`src/xml/escp2/model/model_132.xml`**. No other model uses its ink group
(`claria_xp.xml` is used only by model 132), so it is a dedicated definition, not an alias of the P400 / Artisan 1430.

## 2. Model XML (model_132.xml), key values
| Field | Value | Meaning |
|---|---|---|
| base | `escp2/model/base/baseline_360.xml` → `baseSeparation 360` | nozzle and offset units are 1/360" |
| media | `escp2/media/claria_xp.xml` | paper types + PrintMethod |
| inputSlots | `escp2/inputslots/rx680.xml` | Rear / Front / CD |
| inkGroup | `escp2/inks/claria_xp.xml` | see §3 |
| qualityPresets / mediaSizes | `standard.xml` / `standard.xml` | |
| commandSet | `2000` | "advanced command set": remote mode, ESC(S, ESC(m, long ESC(c |
| `supportsVariableDropsizes` | yes | → uses `ESC i` raster + `ESC ($` positioning + extended commands |
| `hasFastGraymode` | yes | sends `ESC(K` |
| `sendZeroAdvance` | yes | sends `ESC(v` even for a 0 advance on a new pass |
| `supportsD4Mode` | yes | flag `MODEL_PACKET_MODE_YES` (only shown as the "SupportsPacketMode" parameter; the driver itself does **not** speak D4) |
| `hasInterchangeableInkCartridges` | yes | |
| borderless | Yes; `zeroMarginOffset 96`; `verticalBorderlessSequence` = `US 03 00 00 00 02` | |
| headConfiguration default | **Nozzles 180, MinNozzles 1, FirstNozzle 0, NozzleSeparation 2** | 180 nozzles/row at 2/360" = **180 dpi pitch** |
| black-only head config | none (same 180 nozzles for black) | |
| physicalChannels | **6** | |
| resolutionScale | 14400 | used in `ESC(D` |
| min / max resolution | 360x180 / **5760x2880** | |
| extraVerticalFeed 0, separationRows 1 | | |
| microLeftMargin 42, initialVerticalOffset −15 | | |
| minHorizontalAlignment 1, baseHorizontalAlignment 180 | | |
| bidirectionalAutoUpperLimit | 2073600 | hres×vres×passes ≥ this → unidirectional |
| min media | 144x144 pt (2"x2") | |
| max media / imageable | 936 x 86400 pt (13" x 1200") | A3+ width |
| margins (all 4 combos soft/printer × sheet/roll) | 9 9 9 9 pt (1/8") | left right bottom top |
| extraBottom | 24 | |
| CDOffset 201 162, CDMediaSize 595 842 | | CD tray (not present on real XP-15000) |

Init/exit strings (exact):
```
preinitSequence      = \000\000\000\033\001@EJL\0401284.4\012@EJL\040\040\040\040\040\012\033@
                       (00 00 00 1B 01 "@EJL 1284.4\n@EJL     \n" ESC @ – "exit packet mode")
preinitRemoteSequence = SN\001\000\000     (SN 01 00 00, sent right after ESC(R..REMOTE1)
postinitRemoteSequence= JE\001\000\000     (JE 01 00 00, sent at end in remote mode, after LD)
```
So: **yes, it needs the packet-mode-exit preamble** (the 1284.4 EJL string) at the start of every job.

ChannelNames: LightBlack, Black, Cyan, Magenta, Yellow, Red.

## 3. Inks (`src/xml/escp2/inks/claria_xp.xml`)
ESC/P2 colour code = `color | (subchannel << 4)` as sent in `ESC i` (driver: `escp2-driver.c` flush_pass).

| Ink | color | subchannel | **ESC i code** | headOffset (1/360") |
|---|---|---|---|---|
| Black (K / PK) | 0 | 0 | **0x00** | 0 |
| Gray ("LightBlack") | 0 | 1 | **0x10** | 2 |
| Magenta | 1 | 0 | **0x01** | 1 |
| Cyan | 2 | 0 | **0x02** | 2 |
| Yellow | 4 | 0 | **0x04** | 0 |
| Red | 7 | 0 | **0x07** | 1 |

headOffset is converted to rows by `offset * vres / 360` (`setup_head_offset`, print-escp2.c:3719) – e.g. at 720 dpi
vertical: C and Gray +4 rows, M and R +2 rows. (These offsets are what Gutenprint ships; verify on hardware.)

InkList "None" (EPSON Standard Inks), shades: K channel = 2 shades (1.0, 0.25 → Gray is treated as 25 % black).
InkNames (= user "InkType"):
- `CMYKk` "Six Color Photo" (InkID OTHER): K+Gray, C, M, Y, Red (Red via hue curves `cmykrRed`, C/M/Y hue curves included).
- `PhotoCMYKk` "Five Color Photo": K+Gray, C, M, Y.
- `CMYK` "Four Color Standard".
- `RGB` "Three Color Composite".
- **`PhysicalCMYKkR` "Six Color Raw" (InkID `Extended`)**: 6 independent channels in this order:
  0 Black(0x00), 1 LightBlack/Gray(0x10), 2 Cyan(0x02), 3 Magenta(0x01), 4 Yellow(0x04), 5 Red(0x07).
  This is the raw/DeviceN mode (use with Gutenprint "PrintingMode=Color", "InkType=PhysicalCMYKkR",
  input as 6-channel raw / `InputImageType=Raw`). It is the cleanest way to get a per-channel test print
  (e.g. for a DTF white-ink mapping where a channel is refilled with white).

## 4. Resolutions and drop sizes (model_132.xml `<resolutions>`)
All are softweave ("sw"; no printer-weave command, Gutenprint sends `ESC(i 01 00 00`). escp2_bits = 2 everywhere
(2-bit dots: values 1/2/3 = small/medium/large).

| name | physical | density | ink_type (→ `ESC(e 02 00 00 nn`) | base_res (head x dpi) | DropSize1/2/3 |
|---|---|---|---|---|---|
| 360x180sw | 360x180 | 4.0 | 16 (0x10) | 360 | 0.36 / 0.60 / 1.0 |
| 360sw | 360x360 | 4.0 | 16 | 360 | 0.36 / 0.60 / 1.0 |
| 720x360sw | 720x360 | 2.45 | 16 | 360 | 0.36 / 0.60 / 1.0 |
| 720sw | 720x720 | 1.55 | 18 (0x12) | 720 | 0.13 / 0.44 / 1.0 |
| 1440x720sw | 1440x720 | 0.775 | 18 | 720 | 0.13 / 0.44 / 1.0 |
| 1440x1440ov | 2880x1440 phys, printed 1440x1440 | 0.387 | 19 (0x13) | 720 | 0.13 / 0.44 / 1.0 |
| 2880x1440sw | 2880x1440 | 0.1935 | 19 | 720 | 0.13 / 0.44 / 1.0 |
| 5760x1440sw | 5760x1440 | 0.09675 | 19 | 720 | 0.13 / 0.44 / 1.0 |
| 2880x2880sw | 2880x2880 | 0.09675 | 19 | 720 | 0.13 / 0.44 / 1.0 |
| 5760x2880sw | 5760x2880 | 0.10994 | 19 | 720 | 0.295454 / 1.0 (2 sizes only) |

Drop sizes are relative (large = 1.0); absolute pL are not in Gutenprint. ink_type 16/18/19 is the
variable-dot "dot size" mode byte sent with `ESC ( e`. Horizontal passes = printed_hres / base_res
(e.g. 1440x720 → 2 passes per line at 720 dpi head).

Weave (softweave, `stp_initialize_weave`): nozzles 180, separation in rows = `2 * vres / 360`
(720 dpi → 4, 1440 → 8, 2880 → 16), patterns selectable via "Weave": None(=zigzag default), Alternate,
Ascending, Descending, Ascending2X, Staggered. "BandEnhancement" multiplies vertical passes by 2^n.

## 5. Media / PrintMethod (`media/claria_xp.xml`)
PaperMedia (remote `MI`) codes: Plain 0, BrightWhite 0, Inkjet 1, PresentationMatte/Coated 3, Postcard/Matte/
MatteHeavy/Ilford 5, Photo 6, **GlossyFilm 7**, **Transparency 9**, Envelope 9, BackFilm 10, GlossyPhoto 11,
Semigloss 12, Luster 13, GlossyPaper 19, ColorLife 23, UltraGlossy/UltraLuster 38, CD 91.
PrintMethod (`ESC(m 01 00 nn`) for Plain/Film/Transparency: 0x10 at ≤360 dpi, 0x41 at 720x360, **0x51 at ≥720x720**.
Ink defaults for "None": Density 0.54, SubchannelCutoff 0.25, BlackTrans 0.75, GCR 0.1–0.5, M/Y balance 0.7.

Input slots (`inputslots/rx680.xml`, remote `PP`): Rear `PP 03 00 00 01 00`, Front `PP 03 00 00 01 01`,
CD `PP 03 00 00 02 01`. (rx680 template; XP-15000's real rear single-sheet slot should be verified with a
USB capture of the Epson driver – likely the right choice for DTF film.)

## 6. Resulting command stream (escp2-driver.c, `stpi_escp2_init_printer`), e.g. 1440x720 colour
```
00 00 00 1B 01 "@EJL 1284.4\n@EJL     \n" 1B 40        preinit (packet-mode exit) + ESC @
1B 40                                                  ESC @
1B 28 52 08 00 00 "REMOTE1"                            enter remote
  SN 01 00 00                                          preinitRemote
  PP 03 00 00 01 00                                    paper path (rear)
  MI 04 00 00 01 <PaperMedia> <size|99>                media
  [FP 03 00 00 <-96 as u16>  US 03 00 00 00 02]        only if FullBleed
1B 00 00 00                                            exit remote
1B 28 47 01 00 01                                      ESC(G graphics mode
1B 28 55 05 00 08 08 04 80 16                          ESC(U P=5760/720 V=8 H=5760/1440=4, base 5760
1B 28 4B 02 00 00 02                                   ESC(K colour (01 = mono)
1B 28 69 01 00 00                                      ESC(i no printer weave
1B 55 00|01                                            ESC U bidi/uni (auto via 2073600 limit)
1B 28 65 02 00 00 12                                   ESC(e dot size mode 18
1B 28 44 04 00 40 38 50 14                             ESC(D 14400, y=14400*2/360=80, x=14400/720=20
1B 28 43 04 00 <page len u32>                          ESC(C in 1/720 (page units = vres)
1B 28 63 08 00 <top u32> <bottom u32>                  ESC(c
1B 28 53 08 00 <width u32> <height u32>                ESC(S
1B 28 6D 01 00 51                                      ESC(m PrintMethod
per pass/colour:
1B 28 76 04 00 <advance u32>                           ESC(v (vertical units)
1B 28 24 04 00 <x u32>                                 ESC($ abs. horizontal pos (1/1440 here)
1B 69 <color> 01 02 <bytes/line u16> <lines u16>       ESC i, RLE(TIFF packbits)=1, 2 bits/pixel
<data> 0D
end: 0C ; 1B 40 ; 1B 28 52 08 00 00 "REMOTE1" ; LD 00 00 ; JE 01 00 00 ; 1B 00 00 00
```
Lines below MinNozzles are padded; empty leading nozzles filled with packbits zero runs (`send_extra_data`).
Unidirectional is forced at ≥ 2073600 (e.g. 2880x1440, 1440x1440ov, 5760x...): `ESC U 01` (+`ESC(s 01 00 02` if hres > head dpi).

## 7. Relevance for the DTF RIP
- Nozzle geometry to use: 6 rows x 180 nozzles, 180 dpi pitch; recommended production modes 1440x720 (ESC(e 0x12,
  2 h-passes) or 720x720; 2-bit variable dots.
- Raw 6-channel mode exists in Gutenprint (`PhysicalCMYKkR`), so a reference .prn per channel can be generated
  with `escputil`/CUPS for byte-diffing against our own output.
- Caveats: headOffset values and the rx680 input-slot codes are inherited/approximate; confirm with a USB capture
  of the official Epson driver. Gutenprint never puts the printer in D4 mode; plain USB raw writes are fine.
