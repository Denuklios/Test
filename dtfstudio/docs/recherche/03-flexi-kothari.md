# 03 – SAi FlexiPRINT DTF / Flexi DTF Pro und Kothari Print Pro (NeoRIP)

Stand: Recherche 19.12.2026 per Websuche. Quellen sind fast nur Händlerseiten und Fachpresse; offizielle Datenblätter waren nicht abrufbar. **[unsicher]** markiert Punkte, die nicht belegt sind.

## SAi Flexi DTF (FlexiPRINT DTF | DTG Edition, „Flexi DTF Pro")
- **Herkunft:** Ableger der großen Schilder-/Großformat-Software SAi Flexi (FlexiSIGN/FlexiPRINT). Unter mehreren Namen verkauft: „FlexiPRINT RIP DTF/DTG Edition", „Flexi PRINT DTG | DTF", „Flexi DTF Pro".
- **Weißgenerierung:**
  - Modi: vollflächig weiß (solid), variables Weiß, Weiß unter Farbe (underbase).
  - Regler für Deckkraft/Dichte, Abdeckung, Choke (Weiß schrumpfen), Bleed, dazu eine Vorschau pro Ebene/Kanal.
  - Weißdichte per Schieberegler im „Production Manager", Vorschau jedes einzelnen Ausgabekanals.
- **„Smart Color Knockout":** Farbe mit der Pipette wählen, Toleranz einstellen, dann wird die Farbe ausgespart (z. B. Shirtfarbe/Hintergrund). Laut Hersteller sauberere Kanten und ein weicherer Druck.
- **Farbmanagement:** ICC-basiert wie im großen Flexi (Produktionsmanager mit Druckprofilen/Medien). Laut einem Händler eigenes Raster, damit die Tintenschicht dünner bleibt und sich weicher anfühlt. Details zu Rendering Intents und Profilerstellung für DTF **[unsicher]**.
- **Nesting/Gang Sheets:** Automatisches Nesting, Vorlagen für Gang Sheets, „automatisierte Jobvorbereitung", alles mit dem Ziel, Folie zu sparen.
- **Jobkosten:** Eine Kostenschätzung pro Job für DTF ist nicht belegt. Das große Flexi hat Tintenverbrauchs- und Kostenberichte, ob die auch in der DTF-Edition stecken, ist **[unsicher]**.
- **Bedienung:** Klassische Flexi-Oberfläche: Design/Layout-Anwendung plus separater Production Manager (Warteschlange, Einstellungen, Vorschau). Mächtig, aber für Einsteiger überladen (Schilder-Erbe).
- **Drucker:** Laut Hersteller „breite Palette an DTF/DTG-Druckern". Eine konkrete Liste mit Epson-Desktopgeräten (XP-15000, L1800, P800, ET-8550) war **nicht zu finden [unsicher]**. Unterstützung hängt laut Händler von Lizenztyp und Gerätekonfiguration ab. Umgebaute Desktop-Epsons sind traditionell eher die Domäne von AcroRIP, CADlink, PrintFab und Colorsun.
- **Preis/Lizenz:** Abo bzw. zeitlich begrenzte Lizenzen über 1, 2, 3 oder 5 Jahre. USCutter nennt 899,99 USD für 1 Jahr Flexi DTF Pro, Support und Updates inklusive.
- **Besonderheit:** Integration in das Flexi-Ökosystem (Vektor-Design, Print & Cut, Großformat). Sinnvoll für Betriebe, die schon Flexi nutzen.

## Kothari Print Pro (NeoRIP)
- **Herkunft:** Kothari Info Tech (Indien), ursprünglich eine DTG-RIP (Partnerschaften mit AnaJet/Ricoh, LogoJET, NeoFlex). DTF kam später auf denselben Geräten dazu (z. B. Epson F2100/F3070, die DTG und DTF können).
- **Weißgenerierung:**
  - Unterbasis wird aus der Transparenz (Alpha) des Bildes erzeugt.
  - Option „Under-base choke".
  - Modus „White Highlights": Spitzlichter werden nur weiß gedruckt, statt CMYK auf Weiß zu legen.
  - Laut Pressemitteilung spart der Highlight-Modus im Schnitt über 44 % Tintenkosten auf schwarzem Shirt gegenüber AnaRIP. Das ist eine DTG-Herstellerangabe.
- **Farbmanagement:** Eigene Farbprofile, die auf sparsamen Weißverbrauch abgestimmt sind. Herstellerangabe für die F2000-Edition: ca. 30 % weniger CMYK und ca. 20 % weniger Weiß (Produkt eingestellt).
- **Ink Cost Calculator und Abrechnung:** Kostenrechner für Tinte plus „Job tracing and accounting". Wichtig: Der Rechner funktioniert nur bei Druckern, die Kothari über **eigene Treiber mit direkter Düsensteuerung** ansteuert. Genau darin liegt die Stärke: Kothari kennt die Tropfenzahl exakt.
- **Nesting:** In den Quellen nicht klar beschrieben **[unsicher]**. Der Fokus liegt auf Einzeljobs bzw. Plattendruck (DTG).
- **Drucker:** Belegt sind Epson SureColor F2000/F2100/F3070, Ricoh Ri 1000/Ri 3000 und NeoFlex (auf P800-Basis). **XP-15000 und L1800 sind nicht belegt.** Kothari zielt auf Industrie-/Profigeräte, nicht auf umgebaute Desktopdrucker.
- **Preis:** Uneinheitlich, je nach Druckermodell. Ein US-Händler nennt 2.400 USD für Print Pro NeoRIP F3070, für Ricoh Ri 3000 sind 100 USD gelistet (vermutlich gebündelt oder Upgrade), ein älteres Angebot lag bei 695 USD. Dazu kostenpflichtige Upgrades und Profil-Updates. Lizenz pro Druckermodell (Dongle/Treiber) **[teilweise unsicher]**.
- **Besonderheit:** Lizenzen pro Druckermodell mit maßgeschneiderten Treibern und Profilen, sehr gute Tintenkostenabrechnung, Weißspar-Modi.

## Vergleich und Lehren
- Beide werben vor allem mit **Weißkontrolle** (Choke, Dichte, Highlight, Knockout) und **Tintensparen**. Das sind die Kernargumente im Markt.
- Flexi steht für das Ökosystem und Nesting, Kothari für exakte Tintenkosten durch die eigene Treiber-/Düsensteuerung.
- Keiner der beiden belegt Unterstützung für die Epson XP-15000. In dieser Nische gibt es eine echte Marktlücke für eine einfache, günstige Software für umgebaute Desktopgeräte.
- Beide Oberflächen wirken altmodisch und Windows-nativ, mit getrennter Design- und Produktionsanwendung. Eine schlanke Browser-Oberfläche wäre ein Unterscheidungsmerkmal.

## Anforderungen für unsere Software
- Weißgenerierung mit Modi **Unterbasis aus Alpha**, **vollflächig**, **variabel (aus Helligkeit)** und **Spitzlichter nur weiß**, dazu Choke in px/mm, Weißdichte-Regler und Mindest-Alpha-Schwelle.
- **Farb-Knockout** per Pipette mit Toleranz (Shirtfarbe aussparen) und Kantenglättung.
- **Kanal-/Ebenenvorschau:** CMYK, Weiß und Kombination auf simuliertem Shirt- bzw. Folienhintergrund.
- **Automatisches Nesting/Gang Sheet** auf Rollen- bzw. A3+-Breite (XP-15000: 13"), mit Abstand, Drehung, Duplikaten und Folienverbrauch in cm.
- **Tintenkostenrechner pro Job:** Weil wir die Raster selbst erzeugen, können wir wie Kothari Tropfen bzw. Pixeldeckung pro Kanal zählen. Dazu Folie, Pulver und Preis pro Job und pro Stück; Tintenpreise einstellbar.
- **Jobprotokoll/Abrechnung:** Historie mit Kosten, Datum und Kunde, exportierbar (CSV).
- **ICC-Farbmanagement** mit Eingangsprofil sRGB/Adobe RGB, wählbarem Rendering Intent und eigenem Profil pro Tinte/Folie, dazu Tintenlimit pro Kanal (weicher Griff).
- **Druckerprofile als Plugins:** zuerst XP-15000 umgebaut (Kanalzuordnung White statt LC/LM o. ä.), später weitere Modelle ohne Neulizenz.
- Einfache Ein-Fenster-Oberfläche im Browser (Laden, Weiß, Layout, Drucken) statt Design-App plus Production Manager.
- Einmalpreis bzw. kein Abo, das wäre ein Abgrenzungsmerkmal zu Flexi (rund 900 USD pro Jahr) und Kothari (bis 2.400 USD pro Modell).

## Quellen
- https://uscutter.com/sai-flexi-dtf-pro-annual-subscription
- https://uscutter.com/flexi-print-dtg-dtf-annual-subscription
- https://www.airmark.com/products/sai-flexi-dtf-pro-software
- https://signwarehouse.com/products/flexi-dtf-pro
- https://www.signafrica.com/?p=113890
- https://www.digitalprintermag.co.uk/?p=73777
- https://dtgpro.com/cicproduct/dtfpro-flexx-22
- https://aaprintsupplyco.com/products/kothari-print-pro-for-epson-f3070-neo-rip-f3070-software
- https://aaprintsupplyco.com/pages/kothari-rip-software-for-dtg-printer
- https://knowledge.aaprintsupplyco.com/neo-rip-software
- https://impressionsmagazine.com/news/digital-decorating/anajet-kothari-partner-to-release-rip-software/
- https://cdn.shopify.com/s/files/1/0077/1404/6034/files/LogoJET-Kothari-Brochure.pdf
- https://cadlink.com/?p=14111 (Vergleich Desktop-DTF-Unterstützung)
- https://www.turboprint.info/phpwcms/en_support_dtf.phtml (XP-15000-DTF bei PrintFab)
