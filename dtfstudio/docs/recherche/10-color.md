# 10 – Farbmanagement-Pipeline für den DTF-RIP (Epson XP-15000, CMYK+W)

## 1. Ausgangslage
Der XP-15000 im DTF-Umbau hat 6 Kanäle (meist C, M, Y, K + 2x Weiß auf den Positionen LC/LM bzw. R/Gy). Der RIP arbeitet ohne Epson-Treiber und erzeugt Raster direkt. Die Farbe muss also komplett bei uns entstehen: RGB-Eingang -> CMYK-Separation -> Kurven pro Kanal -> Tintenlimit -> Rasterung. Weiß wird getrennt erzeugt (Unterleger, Choke) und gehört nicht zur CMYK-Separation. Es braucht aber ein eigenes Limit.

## 2. Eingangsprofile
- **Standard ist sRGB.** PNGs und Web-Grafiken ohne Profil sind praktisch immer sRGB. Das gilt auch für `sRGB`-Chunk und `gAMA`/`cHRM`.
- **Eingebettete Profile müssen gelesen werden:** PNG `iCCP` (zlib-komprimiert), JPEG APP2 `ICC_PROFILE` (kann über mehrere Segmente verteilt sein), TIFF-Tag 34675, PSD-Resource 1039. Häufig kommen Adobe RGB (1998), Display P3 und gelegentlich ProPhoto vor. Bei CMYK-JPEG/TIFF (oft FOGRA39 eingebettet) entweder CMYK->CMYK über Lab oder einfach direkt übernehmen.
- Für Adobe RGB braucht man keine Adobe-Datei. Die Compact-ICC-Profiles (saucecontrol, CC0) liefern lizenzfreie, kompatible Profile wie AdobeCompat-v4 und DisplayP3 von wenigen hundert Bytes. Alternativ baut lcms2 das Profil per `cmsCreateRGBProfile` aus Primärfarben und Gamma selbst.
- Ein CMYK-Referenzprofil wie FOGRA39/PSO Coated v3 (ECI) lassen wir weg. Laut Debian/OpenICC-Notizen braucht das Mitliefern in Software eine Erlaubnis der ECI. Der Nutzer kann es selbst laden.

## 3. Bibliotheken (Browser/Node)
| Bibliothek | Lizenz | Größe | Bewertung |
|---|---|---|---|
| **lcms-wasm** (mattdesl, v1.0.5) | MIT (auch Little CMS selbst MIT) | `lcms.wasm` 316 KB + 41 KB JS | Echte lcms2, schnell, Browser und Node. **Aber nur eine Auswahl an Funktionen ist exportiert:** OpenProfileFromMem, Create_sRGB/Lab4/XYZ, CreateTransform, CreateProofingTransform, DoTransform, ReadTag. Es fehlen u. a. `cmsCreateRGBProfile`, `cmsCreateInkLimitingDeviceLink`, `cmsSaveProfileToMem`, Pipeline/CLUT-Erzeugung und Black-Point-Compensation-Flags (Flags lassen sich wohl übergeben). Letztes Update 2025. |
| **lcms2 selbst per Emscripten bauen** | MIT | ca. 300–400 KB WASM | Empfohlen. build.sh von lcms-wasm als Vorlage nehmen und die Export-Liste erweitern (cmsCreateRGBProfile, cmsCreateInkLimitingDeviceLink, cmsCreateMultiprofileTransform, cmsSaveProfileToMem, cmsDetectBlackPoint, IT8/CGATS-Parser `cmsIT8*` für Messdaten). Volle Kontrolle, keine Lizenzfragen. |
| **jsColorEngine** (glennwilton) | npm 1.7.x: **MPL-2.0** (ältere Versionen GPLv3, also prüfen) | 3,8 MB entpackt | Reines JS, ICC v2/v4, LUT- und Matrix-Profile, Lab/XYZ-PCS, eigene LUT-Beschleunigung. Kein DeviceLink, keine Named Colors. Gute Alternative ohne WASM, aber größer und mit Copyleft auf Dateiebene. |
| `icc` (lovell, Apache-2.0) | nur Parser | klein | Nur zum Auslesen von Header/Beschreibung. |

**Fazit:** lcms2 (MIT) als eigener WASM-Build, im Browser in einem Web Worker. Derselbe Build läuft im Node-Helfer für Batch-Jobs. lcms-wasm kann für den ersten Prototyp direkt genutzt werden.

## 4. Separation ohne gemessenes Profil (Standardfall)
lcms2 *erzeugt keine* CMYK-Separation aus dem Nichts. Es braucht ein Ausgabeprofil. Da wir kein frei verteilbares, für DTF passendes CMYK-Profil haben, kommt eine **eigene parametrische Separation** zum Einsatz, in JS/WASM als 3D-LUT (z. B. 33³ RGB -> CMYK, einmal pro Einstellung berechnet, danach trilinear/tetraedrisch interpoliert):

1. Eingang -> sRGB (lcms, falls ein anderes Profil eingebettet ist), Perceptual/Relativ.
2. Naive Umrechnung: C'=1−R, M'=1−G, Y'=1−B. Dazu leichte Korrektur der Farbachsen (Matrix oder Hue-Tabelle), weil echte Pigmente Nebendichten haben.
3. **GCR/Schwarzerzeugung:** Grauanteil g = min(C',M',Y'). K = Kurve(g) mit Startpunkt (z. B. K beginnt bei 20–30 % g) und Stärke (Light/Medium/Heavy). Danach C,M,Y −= K·Faktor (UCR/GCR). Für DTF empfiehlt sich **mittleres bis starkes GCR**: weniger Gesamttinte, stabilere Grautöne, weicherer Druck. In Tiefen K plus etwas CMY für sattes Schwarz („Rich Black“, z. B. 60/50/50/100 begrenzt).
4. **Gesamttintenlimit (TAC):** Übliche DTF-Werte liegen bei **240–280 %**, Hersteller nennen 220–320 %. Standardwert **260 %**. Liegt die Summe darüber, CMY proportional skalieren und K erhalten, mit weichem Übergang (Knie statt hartem Abschneiden), damit keine Abrisse entstehen. Weiß zählt hier nicht mit, hat aber ein eigenes Limit (Unterleger typisch 70–100 %, auf hellem Textil eher 50 %).
5. **Linearisierung pro Kanal** (1D-Kurven, 256 oder 4096 Stufen) *nach* der Separation und *vor* der Rasterung. Zusätzlich ein **Kanallimit** (Max-Tinte pro Kanal, z. B. C 90 %, Y 85 %), weil die Kanäle unterschiedlich stark sättigen.
6. Rasterung (Fehlerdiffusion bzw. Mehrstufen-Dots), siehe andere Berichte.

Reihenfolge wie in kommerziellen RIPs (Wasatch, Caldera, Inedit, PrintFactory): **Kanallimit -> Linearisierung -> Gesamttintenlimit -> Profil**.

## 5. Linearisierung messen
- **Ohne Messgerät (Standard):** Testdruck mit Stufenkeilen 0–100 % in 5- bzw. 10-%-Schritten pro Kanal plus TAC-Feld (200…320 %). Der Nutzer wählt (a) das Kanallimit, also das erste Feld ohne weiteren Dichtezuwachs bzw. ohne Verlaufen, und (b) das höchste TAC-Feld, das sauber trocknet, pudert und ohne Artefakte aufschmilzt (Methode wie bei Wasatch). Optional „visuelle Mitte“: der Nutzer markiert das Feld, das wie 50 % aussieht.
- **Mit Flachbettscanner:** Testchart auf Folie drucken und auf Weiß transferieren bzw. gegen weißes Papier scannen (Scanner-Farbkorrektur aus, fester Modus). Felder automatisch über Passermarken finden, L* bzw. Dichte je Feld bestimmen und daraus die inverse Kurve berechnen (Ziel: linear in ΔE zum Papierweiß oder in L*). Für Linearisierung reicht der Scanner gut aus, für ein absolutes ICC-Profil nicht.
- **Mit Spektralfotometer** (i1Pro, ColorMunki, i1iO): Messwerte als CGATS/IT8-Text importieren. Lineare Kurven daraus, optional ein volles ICC-Profil mit ArgyllCMS (`printtarg`/`chartread`/`colprof`, AGPL, als externes Programm über den Node-Helfer) oder durch Import eines Profils aus i1Profiler.

## 6. Mit Profil (Ausbaustufe)
- Der Nutzer lädt ein **CMYK-Ausgabeprofil** (vom Tintenlieferanten oder selbst erstellt). Dann übernimmt lcms die Separation: `cmsCreateTransform(input, TYPE_RGBA_8, output, TYPE_CMYK_8, intent, cmsFLAGS_BLACKPOINTCOMPENSATION)`. GCR und TAC stecken dann schon im Profil. Unsere Kurven pro Kanal bleiben als **Kalibrierung** davor gültig. Das Profil muss mit genau diesen Kurven erstellt worden sein (also „Kalibrierung einfrieren, dann profilieren“).
- Zur Sicherheit zusätzlich `cmsCreateInkLimitingDeviceLink(cmsSigCmykData, limit)` anhängen (eigener Build nötig).
- Softproof: `cmsCreateProofingTransform` (Ausgabeprofil -> Monitor sRGB) für die Vorschau „so wird es gedruckt“, inklusive Gamut-Warnung.

## 7. Rendering Intents
- **Perceptual** als Standard für Fotos und Verläufe (nur wirksam bei LUT-Profilen. Bei unserer parametrischen Separation entspricht das einer weichen Gamut-Kompression).
- **Relativ farbmetrisch + BPC** für Logos und Volltonfarben. Pro Auftrag umschaltbar, Standard „Auto“: Vektoren/Logos relativ, Fotos perceptual.
- **Saturation** für knallige Grafiken (bei DTF beliebt).
- Absolut nur für Proof-Zwecke.
- Optional: Tabelle für Sonderfarben (Hex -> fester CMYK-Wert), damit Firmenfarben reproduzierbar bleiben.

## Quellen
- lcms-wasm: https://www.npmjs.com/package/lcms-wasm, https://github.com/mattdesl/lcms-wasm (Paket selbst geprüft: Exportliste, Dateigrößen)
- jsColorEngine: https://www.npmjs.com/package/jscolorengine, https://github.com/glennwilton/jsColorEngine
- Little CMS (MIT): https://www.littlecms.com, linkicc-Manpage (Tintenlimit -k): https://manpages.debian.org/bookworm/liblcms2-utils/linkicc.1.en.html
- Compact ICC Profiles (CC0): https://github.com/saucecontrol/Compact-ICC-Profiles
- ECI-Lizenzhinweis: https://wiki.freedesktop.org/www/OpenIcc/ProfilePackages/
- DTF-Kalibrierung/TAC: https://inedit.freshdesk.com/en/support/solutions/articles/14000128586-how-to-calibrate-a-dtf-printer, https://wasatch.com/profilingpss/, https://support.printfactory.cloud/portal/en/kb/articles/dtf-white-control, https://helpdesk.caldera.com/hc/en-us/articles/29224655665553--Best-Practices-and-Tips-for-Color-Management-in-DTF-Printing
- GCR vs. Tintenlimit (Graeme Gill): https://lists.apple.com/archives/colorsync-users/2005/Jun/msg00221.html

## Anforderungen für unsere Software
1. **Farb-Engine:** lcms2 (MIT) als eigener Emscripten-WASM-Build mit erweiterter Exportliste. Läuft im Web Worker und identisch im Node-Helfer. lcms-wasm nur als Startpunkt.
2. **Eingang:** eingebettete ICC aus PNG (iCCP), JPEG (APP2, mehrteilig), TIFF und PSD lesen. Ohne Profil gilt sRGB. Adobe RGB und Display P3 als CC0-Profile mitliefern. CMYK-Dateien direkt oder über Lab übernehmen.
3. **Sofort nutzbar ohne Profil:** eingebaute parametrische RGB->CMYK-Separation als 3D-LUT mit GCR-Regler (Aus/Leicht/Mittel/Stark, Standard Mittel), Rich-Black-Einstellung und TAC-Limit (Standard 260 %, einstellbar 200–320 %) mit weichem Knie.
4. **Pro Kanal:** Max-Tinte (Kanallimit) und 1D-Linearisierungskurve für C, M, Y, K und Weiß. Weiß hat ein eigenes Limit (Standard 80 %, Vorlagen für helles/dunkles Textil).
5. **Kalibrier-Assistent:** Testchart erzeugen (Stufenkeile, TAC-Leiter, Graubalance). Auswertung visuell per Klick, per Scanner-Bild (automatische Felderkennung -> L*-Kurve) oder per CGATS-Import vom Spektralfotometer.
6. **Mit Profil:** CMYK-Ausgabeprofil laden. Dann übernimmt lcms die Separation (Kurven bleiben als Kalibrierung davor), optional mit Ink-Limiting-DeviceLink. ArgyllCMS optional über den Node-Helfer für die eigene Profilerstellung.
7. **Intents:** Perceptual / Relativ+BPC / Saturation pro Auftrag, Standard „Auto“ (Fotos perceptual, Grafiken relativ). Sonderfarben-Tabelle (Hex -> fester CMYK-Wert).
8. **Softproof und Gamut-Warnung** in der Vorschau. Alle Einstellungen als benannte „Druckmodi“ (Profil + Kurven + Limits) speichern und exportieren.
9. **Keine Profile mit Lizenzauflagen mitliefern** (ECI, Adobe-Originale). Der Nutzer lädt sie selbst.
