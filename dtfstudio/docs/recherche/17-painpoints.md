# 17 – Schmerzpunkte bestehender DTF-RIPs und Wunschliste (Fokus Epson XP-15000)

Hinweis zur Quellenlage: Reddit ist für das Suchwerkzeug gesperrt (Fehler „domain not accessible“), Facebook-Gruppen
sind nicht durchsuchbar. Die Belege stammen daher aus Händler-/Support-Blogs (BCH Technologies, DTF Gears, Caldera),
FAQs und Foren (TurboPrint, Adobe Community). Was ich zusätzlich aus bekanntem Branchenwissen ergänze, ist mit
(Erfahrungswissen) markiert.

## 1. Lizenz, Dongle, Raubkopien
- **Dongle = Single Point of Failure.** Forever-Transfer-FAQ: ohne Dongle ist die RIP nicht mehr nutzbar, Ersatz nur
  über den Händler. AcroRIP und Caldera arbeiten mit USB-Dongle bzw. Dongle-Code (Caldera-Helpdesk).
- **Raubkopien überall.** Marktplätze verkaufen „AcroRIP V11.2 – No Dongle Required“ (selar.com), Google-Groups-Spam
  mit „AcroRIP cracked“. Laut einem Beitrag wurde AcroRIP selbst modifiziert und als „Version 10“ weiterverkauft –
  niemand weiß, was echt ist. Gecrackte Software ist ein bekannter Malware-Träger (Avast „Crackonosh“: schaltet
  Virenscanner ab; Infostealer in gecracktem Acrobat). Die meisten günstigen China-Drucker liefern AcroRIP „mit“ –
  oft eine fragwürdige Kopie, ohne Updates und ohne Support (Erfahrungswissen).
- **Preis/Abo.** CADlink Digital Factory V12 Desktop ca. 375–395 USD, Large Format ca. 800 USD, Upgrade V11→V12
  ca. 222 USD; CADlink bietet zusätzlich Monats-/Jahresabos mit automatischer Abbuchung. Für Einsteiger mit einem
  300-€-XP-15000 ist eine RIP, die mehr kostet als der Drucker, ein großer Frust (Erfahrungswissen).

## 2. Plattform
- **Kaum Mac-Support.** ProRip und Forever Transfer RIP: nur Windows, auf dem Mac nur über Parallels/Bootcamp ohne
  Garantie für eine stabile Verbindung. Nativ auf dem Mac laufen nur Caldera (teuer, Dongle) und einzelne Ausnahmen wie Ricoma VividRIP.
  Viele Designer arbeiten aber auf dem Mac.

## 3. Bedienung und Komplexität
- Vergleich AcroRIP und CADlink (BCH): CADlink **versteckt zu viel**, deshalb ist die Fehlersuche schwer; AcroRIP
  bietet mehr Kontrolle, „versteht aber die DTF-Materialphysik nicht“, braucht viel Handarbeit und hat keine
  Produktionsautomatisierung (Händler-Einschätzung).
- AcroRIP-Fallen: Man muss den Kanal „YKWWMC“ korrekt wählen, sonst wird kein Weiß gedruckt (Brildor-Handbuch);
  dazu kommen Tintenlimits pro Kanal, Weißmodi und Durchgänge – Anfänger kämpfen mit kryptischen,
  schlecht übersetzten Menüs (Erfahrungswissen).
- Chipless/umgebaute XP-15000: Man muss das richtige Druckermodell bzw. die richtige Engine und das passende
  ICC-Profil wählen, sonst stimmen die Farben nicht (BCH).

## 4. Bildqualität
- **Matte Farben.** Hauptursachen laut BCH, Inksonic und agoodprinter: ein ICC-Profil, das nicht zu Tinte und Folie
  passt, ein zu niedriges Tintenlimit, eine schlecht passende Weißunterlage. Empfehlung: Dichte 90–120 %,
  Gesamttintenlimit 220–280 %, bei matten Drucken etwa 250 %. Für eigene Profile braucht man IT8-Target und
  Spektralfotometer, was ein kleiner Shop nicht hat.
- **Weißer Rand („White Halo“).** Abhilfe ist Choke (die Weißunterlage einziehen), empfohlen werden je nach Quelle
  1–2 px oder 2–5 px. Caldera bietet „Smart Choke“: Weiß wird nur dort gedruckt, wo Farbe darüber liegt. Weitere
  Ursachen: fast weiße oder halbtransparente Kantenpixel im Motiv, zu dünne Konturen, Versatz zwischen den
  Durchgängen (bestpricedtf, quicktransfers).
- **Steife, „plastikartige“ Transfers.** Eine dicke Weißschicht macht den Transfer deckender, aber härter
  (DTF Dallas). Gewünscht: Weiß nur so viel wie nötig, Weiß unter dunklen Farben reduzieren, Halbtöne im Weiß,
  „Knockout“ der Shirtfarbe (Erfahrungswissen).
- **Banding und schwaches Weiß.** Viele Fälle von „Weiß zu schwach“ sind laut BCH in Wahrheit Mikro-Banding oder
  ungünstiges Dithering bzw. Durchgangsverhalten. 1440×1440 gilt als feinste, aber langsamste Lösung. Beim XP-15000
  helfen unidirektionaler Druck sowie das Reinigen von Encoder-Streifen und -Scheibe.
- **Unscharfe Fotos** bei falscher DPI-/Microweave-Kombination (BCH, L1800 mit AcroRIP 10.7).

## 5. Produktion: Nesting und Tempo
- RIP-eigene Nesting-Funktionen arbeiten meist nur mit Bounding-Boxen (laut Anbieter 78–82 % Ausnutzung);
  Gang-Sheet-Tools werben mit 85–95 % in unter 1 s. Viele Shops nutzen deshalb **zwei Programme** (Gang-Sheet-Builder
  plus RIP), was zusätzliche Kosten und Medienbrüche bedeutet.
- Langsames RIPpen großer Rollen-Gang-Sheets, kein Hotfolder bei Billig-RIPs, keine Tintenkosten pro Auftrag
  (Erfahrungswissen; konkrete Beschwerden ließen sich ohne Reddit nicht belegen).

## 6. Tipps der Nutzer für den XP-15000 (Startwerte, unverifiziert)
- White Drop „Medium“, Weißdichte 50, 1440×1440, Mixed Mode für das Weiß, manueller Einzug (Nutzerbericht über BCH).
- Farb-Tintenlimit 50–60 %, Weiß 60–130 % (meist 70–100 %) – Werte vom L1800, für den XP-15000 nur als grobe
  Richtung (BCH).
- Bei Cyan-Ausfall bzw. Banding: unidirektional drucken, Encoder reinigen, Düsentest vor jedem Job.
- Eigene Dichtekeile bzw. Weißtests drucken, weil Tinte, Folie und Luftfeuchtigkeit die Werte verschieben.
- PrintFab (TurboPrint) hat eine DTF-Beta für den XP-15000, also eine Alternative zu AcroRIP (Forum).

## Quellen
- https://bchtechnologies.com/blogs/questions-and-answers/acrorip-vs-cadlink-for-desktop-dtf-printing-which-rip-software-is-better-for-troubleshooting-printhead-strikes-smudging-and-output-problems
- https://bchtechnologies.com/blogs/questions-and-answers/best-dtf-rip-settings-for-whiter-prints-why-the-ink-fill-maintenance-button-stops-after-5-seconds
- https://bchtechnologies.com/blogs/questions-and-answers/epson-l1800-dtf-fuzzy-photo-prints-in-acrorip-10-7-best-dpi-microweave-and-ink-limit-settings
- https://bchtechnologies.com/blogs/questions-and-answers/why-do-dtf-prints-look-dull-how-to-improve-color-vibrancy-and-match-your-monitor
- https://bchtechnologies.com/blogs/questions-and-answers/how-to-fix-cyan-fading-and-alignment-issues-on-an-epson-xp-15000-dtf-printer
- https://helpdesk.caldera.com/hc/en-us/articles/29224655665553--Choke-Settings-and-Color-Management-in-DTF-Printing
- https://bestpricedtf.com/blogs/news/transparency-knockouts-and-strokes-in-dtf-artwork-prevent-halos-and-choke-failures
- https://quicktransfers.com/blogs/dtf/mastering-white-underbase-techniques-in-dtf-printing
- https://dtfdallas.com/blogs/news/white-ink-layer-dtf-transfers-cmykw
- https://app1.jpplus.com/resources/forever-transfer-rip-software-faq
- https://www.swingdesign.com/a/answers/5314562/Does-the-Procolored-DTF-printer-software-ProRip-work-with-Mac-computers
- https://dtfgears.com/cadlink-digital-factory-v12-price-where-to-buy-it-in-the-usa/
- https://www.cadlink.com/?p=10032
- https://www.gendigital.com/blog/insights/research/crackonosh-a-new-malware-distributed-in-cracked-software
- https://www.brildor.com/media/upload/downloads/DTF_User_Manual.pdf
- https://www.agoodprinter.com/blog/dtf-color-problems-optimize-rip-software-settings-for-professional-prints.html
- https://dtfgangsheetapp.pages.dev/ai-auto-nesting
- https://www.turboprint.info/support/viewtopic.php?p=17294

## Anforderungen für unsere Software
Priorisiert nach Häufigkeit und Schmerz:

**P1 – Muss**
1. **Kein Dongle, kein Crack-Anreiz:** Online-Aktivierung mit Offline-Toleranz, Lizenz selbst auf einen neuen PC
   umziehen, fairer Einmalpreis (deutlich unter CADlink), signierte Installer und automatische Updates.
2. **Leuchtende Farben ab Werk:** fertiges, getestetes Profil für XP-15000 + DTF-Tinte + Folie, dazu ein einfacher
   Regler „Sättigung/Dichte“ und eine Kalibrierung per Testchart, die man mit Handy oder Scanner einliest, statt ein
   Spektralfotometer zu brauchen.
3. **Automatisches Weiß ohne Halo:** Standard-Choke 1–2 px (bei 1440 dpi), „Smart Choke“ nur unter Farbe,
   Bereinigung halbtransparenter und fast weißer Kantenpixel, Warnung bei zu dünnen Linien.
4. **Weiche Transfers:** variable Weißmenge (weniger Weiß unter dunklen Farben, Halbtöne im Weiß), Knockout der
   Shirtfarbe, Voreinstellung „weich / Standard / maximal deckend“.
5. **Einfache Oberfläche:** ein Assistent („Drucker → Folie → Shirtfarbe → Drucken“), keine Kanal-Fallen wie
   „YKWWMC“, deutsche/englische Texte, Expertenmodus nur auf Wunsch.

**P2 – Sollte**
6. **Gutes Nesting eingebaut:** echtes Konturen-Nesting, Rollen- und A3-Gang-Sheets, Abstand und Schnittmarken,
   damit kein zweites Programm nötig ist.
7. **Banding-Hilfen:** wählbar uni-/bidirektional und Durchgänge, Vorschau des Rasters, Düsentest- und
   Ausrichtungsassistent mit Hinweis „Encoder reinigen“.
8. **Schnell:** RIP im Hintergrund (GPU/mehrere Kerne), Warteschlange, Hotfolder, Druck schon während des RIPpens.
9. **Mac und Windows nativ.**

**P3 – Kann**
10. Tintenverbrauch und Kosten pro Auftrag, Auftragsverlauf und Nachdruck mit einem Klick.
11. Weißdichte- und Tintenlimit-Testdruck mit Auswahl des besten Feldes („Klick auf das schönste Feld“).
12. Tipps zur Wartung im Programm (Erinnerung an Düsentest bzw. Weißtinte schütteln, wenn der Drucker länger stand).
