# 07 – ESC/P2 raster protocol as Gutenprint emits it (Epson XP-15000)

Sources: Gutenprint git master, read directly in this session: `src/main/escp2-driver.c` (all the command emitters), `src/main/print-escp2.c`, `src/main/print-util.c` (`stp_send_command`), `src/xml/escp2/model/model_132.xml` (= "Epson XP-15000 Series", driver `escp2-xp15000`), `inks/claria_xp.xml`, `inputslots/rx680.xml`, `model/base/baseline_360.xml`. Facts taken from that source are marked **[src]**. Things I inferred or remember from elsewhere are marked **[inferred]** or **[uncertain]**.

## 0. Encoding conventions [src]
`stp_send_command(cmd, fmt, ...)` writes `cmd` and then the arguments, using these format letters:
- `b` = 16-bit **little-endian byte count** of everything after it
- `c` = 1 byte
- `h` = 16-bit LE
- `l` = 32-bit LE
- `s` = string with no NUL

So `ESC ( X` commands are always `1B 28 X nL nH <params>`. Remote-mode commands use the same layout with a 2-letter ASCII name in place of `ESC ( X`: `'P' 'P' nL nH params`.

## 1. Job start
XP-15000 `preinitSequence` [src]:
```
00 00 00 1B 01 40 45 4A 4C 20 31 32 38 34 2E 34 0A   "\0\0\0 ESC 01 @EJL 1284.4\n"
40 45 4A 4C 20 20 20 20 20 0A                        "@EJL     \n"
1B 40                                                ESC @
```
This takes the printer out of IEEE-1284.4/D4 packet mode and back into plain ESC/P2. Then `escp2_reset_printer` sends **ESC @** (`1B 40`) a second time.

Remote mode (`escp2_set_remote_sequence`) [src]:
```
1B 28 52 08 00 00 'R''E''M''O''T''E''1'     ESC ( R  len=8  00 "REMOTE1"
'S''N' 01 00 00                              preinitRemoteSequence (XP-15000)
[media settings, only if the media XML defines them:]
  SN 03 00 00 04 nn        FeedAdjustment
  SN 03 00 00 05 nn        VacuumIntensity
  DR 04 00 00 00 ms16      ScanDryTime (ms);  DR .. 00 40 ms16 = min dry; DR .. 00 01 s16 = page dry
'P''P' 03 00 00 01 00                        paper path: Rear tray  (01 01 = front cassette, 02 01 = CD)
  MI 04 00 00 01 media size                  PaperMedia / PaperMediaSize (99 = user-defined)
  PH 02 00 00 nn                             PaperThickness
  SN 03 00 00 00 nn                          FeedSequence
  US 03 00 00 01 nn                          PlatenGap
  FP 03 00 00 A0 FF                          only for borderless: -zeroMarginOffset (-96 → 0xFFA0)
  (+ verticalBorderlessSequence "US 03 00 00 00 02" for borderless)
1B 00 00 00                                  exit remote mode
```
The order is job setup (JS), then SN, then paper path, then media [src comment]. Epson's own driver also sends `TI` (timestamp, `TI 08 00 00 YY YY MM DD hh mm ss`) and `JS`. These are optional [inferred]. To find the exact media byte values, use the "Plain/Photo" entries in `escp2/media/claria_xp.xml`.

## 2. Page/graphics setup (`stpi_escp2_init_printer`, in this order) [src]
| Command | Bytes | Meaning |
|---|---|---|
| ESC ( G | `1B 28 47 01 00 01` | Select graphics mode |
| ESC ( U (extended) | `1B 28 55 05 00 P V H mL mH` | Units. Base = unit_scale = max(max_hres,max_vres) = 5760 for XP-15000. P/V/H = 5760/page_mgmt_units, 5760/vertical_units, 5760/horizontal_units. Example at 1440×720: `08 08 04 80 16` [computed]. |
| ESC ( K | `1B 28 4B 02 00 00 m` | Mono/colour (1 = black-only parameters, 2 = colour, 3 = "fast 360"). Sent only if the model has a gray mode. |
| ESC ( i | `1B 28 69 01 00 00` | **Printer microweave OFF** (Gutenprint softweave). `01` = printer weave on. |
| ESC U | `1B 55 01` / `1B 55 00` | Unidirectional / bidirectional. Auto-unidirectional when hres·vres·passes ≥ 2 073 600. With uni and hres > physical xdpi Gutenprint also sends `ESC ( s 01 00 02`. |
| ESC ( e | `1B 28 65 02 00 00 d` | Dot-size/"ink type" mode. For XP-15000, d = `escp2_ink_type`: 0x10 (360 dpi modes), 0x12 (720, 1440×720), 0x13 (1440×1440 and up). These are the variable-dot modes. |
| ESC ( D | `1B 28 44 04 00 sL sH y x` | Raster/nozzle resolution: s = 14400 (resolutionScale), y = 14400·nozzleSep/baseSep = 14400·2/360 = **80** (nozzle pitch 1/180"), x = 14400/physical_xdpi (720 → **20**, 360 → 40). Example: `1B 28 44 04 00 40 38 50 14` |
| ESC ( C | `1B 28 43 04 00 l32` | Page length in page_management_units (= vertical dpi), (page_height + extraBottom 24pt)·units/72 |
| ESC ( c | `1B 28 63 08 00 top32 bot32` | Page format (command set 2000 + extended uses 32-bit fields; otherwise `04 00 top16 bot16`). top includes initialVerticalOffset (-15/360"). |
| ESC ( S | `1B 28 53 08 00 w32 h32` | Paper dimensions (advanced command set) |
| ESC ( m | `1B 28 6D 01 00 n` | Print method (from media "PrintMethod"; only if defined) |

`ESC ( g` (cutter) is sent only for roll-only models, so it does not apply here.

## 3. Per-pass raster data (`stpi_escp2_flush_pass`) [src]
For each pass, and for each colour that has data in it:
1. **Vertical move**: `ESC ( v 04 00 adv32` (relative, in vertical_units). The XP-15000 has `sendZeroAdvance`, so the command is sent at each new pass even when adv = 0. The first move also adds `printing_initial_vertical_offset`. (The 16-bit form `ESC ( v 02 00 adv16` is for non-extended mode.)
2. **Horizontal position**: for variable-dot printers this is `ESC ( $ 04 00 pos32`, absolute, in micro_units (= horizontal dpi). pos = left·dpi/72 + microoffset, where microoffset = (subpass mod horizontal_passes) selects which interleaved column set this pass prints. The start is aligned to `baseHorizontalAlignment` (180) units. Older printers use `ESC ( \ 04 00 unit16 pos16` or `ESC \ pos16`.
3. **Print raster**: `ESC i c z b nL nH lL lH`
   - c = colour code (table below)
   - z = 1 for TIFF/PackBits compression, 0 for raw
   - b = bits per pixel = **2**
   - n = **bytes per line** = 2·ceil(lwidth/8). lwidth = ceil(image_width_px / horizontal_passes) is the width in pixels.
   - l = number of lines (≤ 180 nozzles)

   After this header come l compressed lines, one after another. Then a **CR (0x0D)**.
   - If fewer lines than `MinNozzles` (1) are present, blank lines are padded. If `nozzle_start` > 0, blank lines are added before the data. A blank line in PackBits is `81 00` (repeat 0x00 128 times) repeated as needed, plus `(257-rest) 00` for the remainder.
4. Colour is selected inside `ESC i` itself. The old `ESC r` / `ESC ( r` commands are **not** used in extended mode.

**2-bit pixel format** [src + inferred]: 4 pixels per byte, MSB first. Each pixel's 2 bits: 00 = no dot, 01 = small, 10 = medium, 11 = large drop. Relative drop volumes on XP-15000 at 720/1440 modes are 0.13 / 0.44 / 1.0; at 360 modes they are 0.36 / 0.60 / 1.0 [src]. Gutenprint dithers into two bit planes and folds them into this format (`stp_fold`) [inferred].

**TIFF/PackBits** (`stp_pack_tiff`): control byte n.
- 0…127: n+1 literal bytes follow.
- 129…255 (i.e. −127…−1): repeat the next byte 257−n times (2…128).
- 128: no-op.

Each raster line is compressed separately and concatenated.

**Colour codes** (`ESC i` c = color | subchannel<<4) [src, from the escp2 ink XMLs]:
| Ink | code |
|---|---|
| Black | 0x00 |
| Magenta | 0x01 |
| Cyan | 0x02 |
| Yellow | 0x04 |
| Light black / Gray | 0x10 |
| Light magenta | 0x11 |
| Light cyan | 0x12 |
| Light-light black | 0x30 |
| (Matte black variant) | 0x40 |
| Red | 0x07 |
| Blue | 0x08 |
| Gloss optimizer | 0x09 |
| **Orange** | **0x0A** |
| Green | 0x0B |

**XP-15000 (claria_xp, 6 channels)**: Black 0x00, Gray ("LightBlack") 0x10, Cyan 0x02, Magenta 0x01, Yellow 0x04, Red 0x07. If a DTF conversion fills the Red and Gray slots with white (a common setup, but check against the actual conversion [uncertain]), white goes out as 0x07 and/or 0x10.

**Head offsets** [src]: each colour's nozzle column is offset vertically, in 1/360" units: Y 0, M 1, C 2, Red 1, Black 0, Gray 2. Gutenprint converts this to rows as offset·vres/360. The weave engine then delays each colour's data by that many rows. A DTF RIP must do the same, or the colour planes will be out of register vertically.

## 4. End of page / job [src]
- Page: if nothing was printed, send `0A` first. Then **FF `0C`** to eject.
- Job (`stpi_escp2_deinit_printer`):
```
1B 40                                   ESC @
1B 28 52 08 00 00 REMOTE1
'L''D' 00 00                            load NVRAM defaults
'J''E' 01 00 00                         postinitRemoteSequence (job end), XP-15000
1B 00 00 00                             exit remote
```

## 5. Example: A4, 1440×720 dpi, softweave, rear tray, plain paper
```
00 00 00 1B 01 "@EJL 1284.4" 0A "@EJL" 20 20 20 20 20 0A 1B 40
1B 40
1B 28 52 08 00 00 "REMOTE1"  "SN" 01 00 00  "PP" 03 00 00 01 00  1B 00 00 00
1B 28 47 01 00 01                       graphics
1B 28 55 05 00 08 08 04 80 16           units 720/720/1440, base 5760
1B 28 69 01 00 00                       microweave off
1B 55 00                                bidirectional
1B 28 65 02 00 00 12                    VSD mode 0x12
1B 28 44 04 00 40 38 50 14              14400; 180 dpi nozzle pitch; 720 dpi fire
1B 28 43 04 00 D4 21 00 00              page length 8660 (= (842+24)*10)
1B 28 63 08 00 <top32> <bot32>
1B 28 53 08 00 3E 17 00 00 D4 21 00 00  5950 x 8660
-- pass k --
1B 28 76 04 00 <adv32>                  ESC ( v
1B 28 24 04 00 <pos32>                  ESC ( $ (pos odd/even = column set)
1B 69 04 01 02 <n16> <l16> <PackBits lines...> 0D    Yellow
1B 28 24 04 00 <pos32>
1B 69 01 01 02 <n16> <l16> ... 0D                     Magenta
... (02 Cyan, 00 Black, 07 Red, 10 Gray)
-- next passes --
0C
1B 40 1B 28 52 08 00 00 "REMOTE1" "LD" 00 00 "JE" 01 00 00 1B 00 00 00
```
The ESC ( U, top and bottom values here are worked out from Gutenprint's formulas. Before relying on them, check them against a real Gutenprint dump, for example `escputil`, or a CUPS print-to-file with the `gutenprint` XP-15000 PPD, read with `parse_escp2` from Gutenprint's `test/` tools [uncertain].

## 6. Softweave / interleave: what the host must do when microweave is off
- The head has **180 nozzles per colour at 1/180" pitch** (Nozzles=180, NozzleSeparation=2 at baseSeparation 360) [src]. One pass therefore prints rows that are S = 720/180 = **4 rows apart** at 720 dpi vertical. At 1440 dpi it is 8 rows apart.
- **Vertical interleave.** To fill every row, S passes must each be shifted by a different residue mod S. With N nozzles, the paper advance per pass is chosen so that over S passes every row is hit exactly once (or `vertical_passes` times when oversampling). The classic rule: if gcd(N, S) = 1, advance N rows per pass. Otherwise use fewer nozzles (e.g. 177 or 179) until N and S are coprime. Gutenprint's `weave.c` (`stp_initialize_weave(nozzles, sep, h_passes, v_passes, …)`) computes this, including start-up and end passes where only part of the head is used. It supports the ZIGZAG/Ascending/Descending/Staggered patterns [src for API; exact jet-reduction algorithm uncertain].
- **Horizontal interleave.** The head fires at most at `physical_xdpi` (= escp2_base_res = 720 at 720+ modes) [src]. For 1440 or 2880 or 5760 dpi horizontally, horizontal_passes = hres/720. Each pass sends only every k-th column (lwidth = width/k). It is offset by `ESC ( $` = base + (subpass mod k) units.
- **Head offsets** (section 3) are applied on top of this.
- In every `ESC i` block, line *i* is nozzle *i*, top to bottom, and **always uses the same nozzle-to-row mapping**. The host sends the image rows that land under each nozzle in this pass: rows r0, r0+S, r0+2S, … Blank padding is used where the image has no row.
- Advantages: banding is hidden because each row gets dots from different nozzles and passes, and the RIP can control overlap or feathering itself, which is useful for DTF white underbase. The alternative is to turn `ESC ( i 01 00 01` on and send rows in plain order, letting the printer weave. This is simpler, but the printer then picks the passes and ESC ( D/ESC i line semantics change [uncertain for XP-15000].
