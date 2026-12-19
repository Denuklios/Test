/* DTFStudio – Sprachen (Schlüssel = deutscher Text). */
'use strict';
const I18N = (() => {
  let lang = 'de';
  const EN = {
    'Drucken': 'Print', 'Aufträge': 'Jobs', 'Wartung': 'Maintenance', 'Einstellungen': 'Settings', 'Hilfe': 'Help',
    'Motive hinzufügen': 'Add designs', 'Bilder hierher ziehen oder klicken': 'Drop images here or click', 'Testbild hinzufügen': 'Add test image',
    'Anordnen': 'Arrange', 'Automatisch anordnen': 'Auto arrange', 'nach Kontur (spart Folie)': 'by outline (saves film)', 'nach Rechteck (schnell)': 'by rectangle (fast)',
    'Ansicht': 'View', 'Farbe + Weiß': 'Color + white', 'nur Farbe': 'color only', 'nur Weiß': 'white only', 'auf Textil': 'on garment',
    'Motiv': 'Design', 'Kein Motiv gewählt': 'No design selected', 'Folie & Modus': 'Film & mode', 'Voreinstellung': 'Preset', 'Druckmodus': 'Print mode',
    'Bogen': 'Sheet', 'Rolle 33 cm': 'Roll 33 cm', 'A3+ Bogen (329 × 483 mm)': 'A3+ sheet (329 × 483 mm)', 'A4 Bogen (210 × 297 mm)': 'A4 sheet (210 × 297 mm)',
    'Abstand Motive (mm)': 'Spacing (mm)', 'Weiß': 'White', 'dunkles Textil': 'dark garment', 'helles Textil': 'light garment', 'schwarz (Weiß unter Schwarz weg)': 'black',
    'Weißmenge': 'White amount', 'Weiß schrumpfen (mm)': 'White choke (mm)', 'Mehr Weiß-Optionen': 'More white options', 'Highlight-Weiß (%)': 'Highlight white (%)',
    'Weiß unter Schwarz (%)': 'White under black (%)', 'Halbtransparenz': 'Semi-transparency', 'rastern (weich)': 'halftone (soft)', 'hart (50 %)': 'hard (50 %)',
    'Weiß-Tropfen': 'White drops', 'variabel': 'variable', 'groß': 'large', 'mittel': 'medium', 'Weiß nach Farbe (oben)': 'White after color (on top)',
    'Farbe': 'Color', 'Sättigung': 'Saturation', 'Helligkeit': 'Brightness', 'Mehr Farb-Optionen': 'More color options', 'Kontrast': 'Contrast',
    'Farbmenge max. (%)': 'Max ink per channel (%)', 'Gesamtfarbe max. (%)': 'Total ink limit (%)', 'Schwarzaufbau': 'Black generation', 'wenig': 'low', 'viel': 'high', 'Spiegeln': 'Mirror',
    'RIP & Drucken': 'RIP & Print', 'Nur als Druckdatei speichern': 'Save print file only', 'Datum': 'Date', 'Name': 'Name', 'Länge': 'Length', 'Modus': 'Mode', 'Tinte': 'Ink', 'Kosten': 'Cost',
    'Gedruckte Aufträge werden gespeichert und können jederzeit nachgedruckt werden.': 'Printed jobs are saved and can be reprinted any time.', 'Als CSV exportieren': 'Export CSV',
    'Düsentest': 'Nozzle check', 'Düsentest drucken': 'Print nozzle check', 'Kopfreinigung': 'Head cleaning', 'Reinigung starten': 'Start cleaning',
    'Kanaltest auf Folie': 'Channel test on film', 'Kanaltest drucken': 'Print channel test', 'Weiße Tinte': 'White ink', 'Weiß geschüttelt / umgewälzt': 'White ink shaken / circulated',
    'Wartungsprotokoll': 'Maintenance log', 'Kanalbelegung nach dem Umbau': 'Channel mapping after conversion', 'Drucker-Verbindung': 'Printer connection',
    'Netzwerk (IP)': 'Network (IP)', 'Einzug': 'Paper feed', 'hinten (Folie)': 'rear (film)', 'Kassette': 'cassette', 'Oberer Rand (mm)': 'Top margin (mm)',
    'Preise für die Kostenrechnung': 'Prices for costing', 'Farbtinte €/Liter': 'Color ink €/litre', 'Weißtinte €/Liter': 'White ink €/litre', 'Folie €/m²': 'Film €/m²',
    'Pulver €/kg': 'Powder €/kg', 'Pulver g/m² (bedruckt)': 'Powder g/m² (printed)', 'Tinten-Faktor (Kalibrierung)': 'Ink factor (calibration)', 'Programm': 'Program',
    'Nach Update suchen': 'Check for updates', 'Einstellungen zurücksetzen': 'Reset settings', 'Schwarz': 'Black', 'Cyan': 'Cyan', 'Magenta': 'Magenta', 'Gelb': 'Yellow', 'Rot': 'Red', 'Grau': 'Gray', 'aus': 'off',
    'Breite (mm)': 'Width (mm)', 'Höhe (mm)': 'Height (mm)', 'Anzahl': 'Quantity', 'Auflösung': 'Resolution', 'Duplizieren': 'Duplicate', 'Entfernen': 'Remove',
    'Hintergrund / Farbe entfernen': 'Remove background / color', 'Aktiv': 'Active', 'Pipette': 'Eyedropper', 'Toleranz': 'Tolerance', 'Nur vom Rand aus': 'Only from edge',
    'Geschätzte Kosten': 'Estimated cost', 'Folie': 'Film', 'Pulver': 'Powder', 'Folienlänge': 'Film length', 'Nachdrucken': 'Reprint', 'Noch keine Aufträge.': 'No jobs yet.',
    'Noch keine Motive – Bilder links hinzufügen.': 'No designs yet – add images on the left.', '– Drucker wählen –': '– choose printer –', 'Erledigt': 'Done',
    '{n} Motive · Folie {w} × {h} mm · bedruckt {a} cm² · wird gespiegelt gedruckt': '{n} designs · film {w} × {h} mm · printed {a} cm² · printed mirrored',
    'Bitte zuerst ein Motiv hinzufügen.': 'Please add a design first.', 'Rippen …': 'Ripping …', 'Rippen … {p} %': 'Ripping … {p} %', 'Sende an Drucker …': 'Sending to printer …',
    'Fehler: {m}': 'Error: {m}', 'Als Datei speichern': 'Save as file', 'An den Drucker gesendet.': 'Sent to printer.', 'Nachdruck gesendet.': 'Reprint sent.',
    'Fertig in {s} s · Tinte {c} ml Farbe / {w} ml Weiß · {e}': 'Done in {s} s · ink {c} ml color / {w} ml white · {e}',
    'Bitte oben rechts einen Drucker wählen (oder in den Einstellungen eine Netzwerk-IP eintragen).': 'Please choose a printer at the top right (or enter a network IP in settings).',
    'Erinnerung: Weiße Tinte heute schon geschüttelt bzw. umgewälzt?': 'Reminder: white ink shaken / circulated today?',
    'Der letzte Druck ist mehrere Tage her – zuerst einen Düsentest drucken.': 'Last print was days ago – print a nozzle check first.',
    'Version {v} ist aktuell.': 'Version {v} is up to date.', 'Suche nach Update …': 'Checking for updates …', 'Update auf Version {v} wird installiert …': 'Installing update {v} …',
    'Update installiert – Programm startet neu …': 'Update installed – restarting …', 'Update-Prüfung fehlgeschlagen: {m}': 'Update check failed: {m}',
  };
  const DA = {
    'Drucken': 'Udskriv', 'Aufträge': 'Ordrer', 'Wartung': 'Vedligehold', 'Einstellungen': 'Indstillinger', 'Hilfe': 'Hjælp',
    'Motive hinzufügen': 'Tilføj motiver', 'Bilder hierher ziehen oder klicken': 'Træk billeder hertil eller klik', 'Testbild hinzufügen': 'Tilføj testbillede',
    'Anordnen': 'Placér', 'Automatisch anordnen': 'Placér automatisk', 'nach Kontur (spart Folie)': 'efter kontur (sparer film)', 'nach Rechteck (schnell)': 'efter rektangel (hurtig)',
    'Ansicht': 'Visning', 'Farbe + Weiß': 'Farve + hvid', 'nur Farbe': 'kun farve', 'nur Weiß': 'kun hvid', 'auf Textil': 'på tekstil',
    'Motiv': 'Motiv', 'Kein Motiv gewählt': 'Intet motiv valgt', 'Folie & Modus': 'Film & tilstand', 'Voreinstellung': 'Forudindstilling', 'Druckmodus': 'Printtilstand',
    'Bogen': 'Ark', 'Rolle 33 cm': 'Rulle 33 cm', 'Abstand Motive (mm)': 'Afstand (mm)', 'Weiß': 'Hvid', 'dunkles Textil': 'mørkt tekstil', 'helles Textil': 'lyst tekstil', 'schwarz (Weiß unter Schwarz weg)': 'sort',
    'Weißmenge': 'Hvid mængde', 'Weiß schrumpfen (mm)': 'Hvid krympning (mm)', 'Mehr Weiß-Optionen': 'Flere hvid-indstillinger', 'Farbe': 'Farve', 'Sättigung': 'Mætning', 'Helligkeit': 'Lysstyrke',
    'Mehr Farb-Optionen': 'Flere farve-indstillinger', 'Kontrast': 'Kontrast', 'Spiegeln': 'Spejlvend', 'RIP & Drucken': 'RIP & Udskriv', 'Nur als Druckdatei speichern': 'Gem kun printfil',
    'Datum': 'Dato', 'Name': 'Navn', 'Länge': 'Længde', 'Modus': 'Tilstand', 'Tinte': 'Blæk', 'Kosten': 'Pris', 'Düsentest': 'Dysetest', 'Düsentest drucken': 'Udskriv dysetest',
    'Kopfreinigung': 'Hovedrensning', 'Reinigung starten': 'Start rensning', 'Weiße Tinte': 'Hvid blæk', 'Wartungsprotokoll': 'Vedligeholdelseslog', 'Schwarz': 'Sort', 'Gelb': 'Gul', 'Rot': 'Rød', 'Grau': 'Grå', 'aus': 'fra',
    'Breite (mm)': 'Bredde (mm)', 'Höhe (mm)': 'Højde (mm)', 'Anzahl': 'Antal', 'Auflösung': 'Opløsning', 'Duplizieren': 'Duplikér', 'Entfernen': 'Fjern',
    'Geschätzte Kosten': 'Anslået pris', 'Folie': 'Film', 'Pulver': 'Pulver', 'Folienlänge': 'Filmlængde', 'Nachdrucken': 'Genudskriv', 'Noch keine Aufträge.': 'Ingen ordrer endnu.',
    'Noch keine Motive – Bilder links hinzufügen.': 'Ingen motiver endnu – tilføj billeder til venstre.', '– Drucker wählen –': '– vælg printer –', 'Erledigt': 'Udført',
    'Bitte zuerst ein Motiv hinzufügen.': 'Tilføj først et motiv.', 'Fehler: {m}': 'Fejl: {m}', 'Nach Update suchen': 'Søg efter opdatering', 'Einstellungen zurücksetzen': 'Nulstil indstillinger',
    'Version {v} ist aktuell.': 'Version {v} er opdateret.', 'Erinnerung: Weiße Tinte heute schon geschüttelt bzw. umgewälzt?': 'Påmindelse: Er den hvide blæk rystet/cirkuleret i dag?',
  };
  const DICT = { en: EN, da: DA };
  function t(s, vars) {
    let out = (DICT[lang] && DICT[lang][s]) || (lang === 'da' && EN[s] && false) || s;
    if (vars) for (const k of Object.keys(vars)) out = out.split('{' + k + '}').join(vars[k]);
    return out;
  }
  const HELP = {
    de: `<h2>So druckst du mit DTFStudio</h2>
<ol><li><b>Motive hinzufügen:</b> PNG mit transparentem Hintergrund ist ideal (300 dpi in Druckgröße). Grüne Marke = Auflösung gut, gelb = geht, rot = wird unscharf.</li>
<li><b>Anordnen:</b> DTFStudio legt alle Motive automatisch platzsparend auf die Folie. Verschieben mit der Maus, Doppelklick dreht um 90°. Größe und Anzahl rechts.</li>
<li><b>Drucken:</b> Voreinstellung (Folie) wählen, Textilfarbe antippen und „RIP &amp; Drucken“. Der Druck läuft gespiegelt: zuerst Farbe, darüber Weiß.</li></ol>
<h3>Nach dem Druck</h3><p>Pulver auftragen, überschüssiges abschütteln, aushärten (ca. 110–120 °C, 2–3 min). Pressen auf Baumwolle 150–165 °C, 10–15 s; Abziehen je nach Folie heiß oder kalt.</p>
<h3>Probleme schnell lösen</h3><ul>
<li><b>Weißer Rand um das Motiv:</b> „Weiß schrumpfen“ erhöhen (0,2–0,3 mm).</li>
<li><b>Farben blass:</b> Sättigung erhöhen, „Gesamtfarbe max.“ auf 260–280 % stellen.</li>
<li><b>Streifen (Banding):</b> Düsentest drucken, ggf. reinigen; Modus „Qualität“ oder „Fein“ wählen.</li>
<li><b>Druck steif / Pulver klebt überall:</b> Weißmenge und Farbmenge senken.</li>
<li><b>Weiß deckt nicht:</b> Weißmenge erhöhen, weiße Tinte schütteln, Weiß-Tropfen „groß“.</li>
<li><b>Farben vertauscht:</b> Einstellungen → Kanalbelegung prüfen, „Kanaltest drucken“.</li></ul>
<h3>Drucker einrichten (einmalig)</h3><p>Der Epson-Treiber muss installiert sein (Drucker erscheint oben rechts in der Liste). DTFStudio schickt seine Daten direkt und unverändert an den Drucker. Sollte Windows die Daten nicht durchlassen, unter Windows einen zweiten Drucker mit dem Treiber „Generic / Text Only“ am selben USB-Anschluss anlegen und diesen wählen. Netzwerkdrucker: IP in den Einstellungen eintragen.</p>
<p class="muted">Epson und XP-15000 sind Marken der Seiko Epson Corporation. DTFStudio ist ein unabhängiges Programm. Umgebaute Drucker auf eigenes Risiko.</p>`,
    en: `<h2>Printing with DTFStudio</h2><ol><li><b>Add designs</b> (PNG with transparency, 300 dpi at print size).</li><li><b>Arrange:</b> automatic nesting; drag to move, double-click rotates.</li><li><b>Print:</b> choose film preset and garment colour, then “RIP &amp; Print”. Printed mirrored, color first, white on top.</li></ol>
<h3>Troubleshooting</h3><ul><li>White halo: increase white choke.</li><li>Dull colors: more saturation, total ink 260–280 %.</li><li>Banding: nozzle check, clean, use quality mode.</li><li>Wrong colors: check channel mapping, print channel test.</li></ul>
<p class="muted">Epson and XP-15000 are trademarks of Seiko Epson Corporation. DTFStudio is independent software.</p>`,
    da: `<h2>Sådan udskriver du med DTFStudio</h2><ol><li><b>Tilføj motiver</b> (PNG med gennemsigtighed, 300 dpi).</li><li><b>Placér:</b> automatisk; træk for at flytte, dobbeltklik drejer.</li><li><b>Udskriv:</b> vælg film og tekstilfarve, derefter „RIP &amp; Udskriv“. Spejlvendt, farve først, hvid ovenpå.</li></ol>
<h3>Problemer</h3><ul><li>Hvid kant: øg hvid krympning.</li><li>Blege farver: mere mætning.</li><li>Striber: dysetest og rensning.</li></ul>
<p class="muted">Epson og XP-15000 er varemærker tilhørende Seiko Epson Corporation.</p>`,
  };
  return { t, set: (l) => { lang = l; }, help: (l) => HELP[l] || HELP.de };
})();
