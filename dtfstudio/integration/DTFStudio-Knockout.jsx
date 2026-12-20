#target photoshop
/*
  DTFStudio – Knockout mit scharfen Kanten (Photoshop)
  Entfernt bis zu 6 Farben (oder alle Farbaufnahme-Punkte) vom aktuellen Motiv, ohne Halo und ohne weiche Kanten,
  und schickt das Ergebnis auf Wunsch gleich als PNG an DTFStudio.
  Start: Datei > Skripten > Durchsuchen…  (oder Datei in Photoshop/Presets/Scripts legen, dann im Menü Skripten).
*/
var HOT = "__HOT__";   // Hotfolder von DTFStudio (wird beim Download eingesetzt)

function cT(s) { return charIDToTypeID(s); }
function hexToRgb(h) { h = String(h).replace(/[^0-9a-fA-F]/g, ""); if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2); if (h.length !== 6) return null; return { r: parseInt(h.substr(0, 2), 16), g: parseInt(h.substr(2, 2), 16), b: parseInt(h.substr(4, 2), 16) }; }
function toHex(c) { function p(n) { var s = Math.round(n).toString(16); return s.length < 2 ? "0" + s : s; } return (p(c.rgb.red) + p(c.rgb.green) + p(c.rgb.blue)).toUpperCase(); }

/* Farbbereich um eine Farbe wählen (Lab, wie Auswahl > Farbbereich mit Pipette) */
function selectColor(rgb, fuzz) {
  var sc = new SolidColor(); sc.rgb.red = rgb.r; sc.rgb.green = rgb.g; sc.rgb.blue = rgb.b;
  var lab = new ActionDescriptor();
  lab.putDouble(cT("Lmnc"), sc.lab.l); lab.putDouble(cT("A   "), sc.lab.a); lab.putDouble(cT("B   "), sc.lab.b);
  var d = new ActionDescriptor();
  d.putInteger(cT("Fzns"), fuzz);
  d.putObject(cT("Mnm "), cT("LbCl"), lab);
  d.putObject(cT("Mxm "), cT("LbCl"), lab);
  d.putInteger(stringIDToTypeID("colorModel"), 0);
  executeAction(cT("ClrR"), d, DialogModes.NO);
}
function hasSelection(doc) { try { var b = doc.selection.bounds; return b[2].value - b[0].value > 0; } catch (e) { return false; } }

/* Auswahl hart machen: Kanal anlegen, Schwellenwert 128, wieder laden → keine halbtransparenten Kanten */
function hardenSelection(doc) {
  var ch = doc.channels.add(); ch.kind = ChannelType.SELECTEDAREA; ch.name = "dtf_hart";
  doc.selection.store(ch, SelectionType.REPLACE);
  doc.activeChannels = [ch];
  var t = new ActionDescriptor(); t.putInteger(cT("Lvl "), 128); executeAction(cT("Thrs"), t, DialogModes.NO);
  doc.selection.load(ch, SelectionType.REPLACE);
  ch.remove();
  doc.activeChannels = doc.componentChannels;
}

var G = { cols: [], doc: null, fuzz: 40, px: 1, hard: true, done: 0 };   // global, damit suspendHistory sie sieht
function work() {
  var cols = G.cols, doc = G.doc;
  for (var i = 0; i < cols.length; i++) {
    doc.selection.deselect();
    try { selectColor(cols[i], G.fuzz); } catch (e) { continue; }
    if (!hasSelection(doc)) continue;
    if (G.hard) hardenSelection(doc);
    if (G.px > 0) doc.selection.expand(G.px); else if (G.px < 0) doc.selection.contract(-G.px);
    doc.selection.clear(); G.done++;
  }
  doc.selection.deselect();
}

function run() {
  if (!app.documents.length) { alert("Bitte zuerst ein Bild öffnen."); return; }
  var src = app.activeDocument;

  var w = new Window("dialog", "DTFStudio – Knockout (scharfe Kanten)");
  w.orientation = "column"; w.alignChildren = "fill";
  var g = w.add("panel", undefined, "Zu entfernende Farben (Hex, z. B. 00FF00)"); g.alignChildren = "left";
  var fields = [];
  for (var i = 0; i < 6; i++) {
    var row = g.add("group"); row.add("statictext", undefined, (i + 1) + ".");
    var e = row.add("edittext", undefined, ""); e.characters = 9; fields.push(e);
    var b = row.add("button", undefined, "Vordergrundfarbe");
    (function (ed) { b.onClick = function () { ed.text = toHex(app.foregroundColor); }; })(e);
  }
  var useSamp = g.add("checkbox", undefined, "Alle Farbaufnahme-Punkte (Farbaufnahme-Werkzeug, bis 10) zusätzlich verwenden");
  var o = w.add("panel", undefined, "Optionen"); o.alignChildren = "left";
  var r1 = o.add("group"); r1.add("statictext", undefined, "Toleranz (0–200):"); var tol = r1.add("edittext", undefined, "40"); tol.characters = 5;
  var r2 = o.add("group"); r2.add("statictext", undefined, "Kante nach innen/außen (Pixel, −3…+3):"); var grow = r2.add("edittext", undefined, "1"); grow.characters = 4;
  var hard = o.add("checkbox", undefined, "Harte Kanten (kein Verlauf, kein Halo)"); hard.value = true;
  var copy = o.add("checkbox", undefined, "Original behalten (Kopie bearbeiten)"); copy.value = true;
  var send = o.add("checkbox", undefined, "Danach als PNG an DTFStudio senden"); send.value = true;
  var bt = w.add("group"); bt.alignment = "right"; bt.add("button", undefined, "Abbrechen", { name: "cancel" }); bt.add("button", undefined, "Knockout", { name: "ok" });
  if (w.show() !== 1) return;

  var cols = [];
  for (var k = 0; k < fields.length; k++) { var c = hexToRgb(fields[k].text); if (c) cols.push(c); }
  if (useSamp.value) { for (var s = 0; s < src.colorSamplers.length; s++) { var sc = src.colorSamplers[s].color; cols.push({ r: sc.rgb.red, g: sc.rgb.green, b: sc.rgb.blue }); } }
  if (!cols.length) { alert("Keine Farbe angegeben."); return; }
  var fuzz = Math.max(0, Math.min(200, parseInt(tol.text, 10) || 0)), px = Math.max(-3, Math.min(3, parseInt(grow.text, 10) || 0));

  var doc = copy.value ? src.duplicate(src.name.replace(/\.[^.]+$/, "") + "-knockout", true) : src;
  app.activeDocument = doc;
  if (doc.mode !== DocumentMode.RGB) doc.changeMode(ChangeMode.RGB);
  var lay = doc.activeLayer;
  if (lay.isBackgroundLayer) lay.isBackgroundLayer = false;
  lay.allLocked = false; lay.transparentPixelsLocked = false;

  G.cols = cols; G.doc = doc; G.fuzz = fuzz; G.px = px; G.hard = hard.value; G.done = 0;
  doc.suspendHistory("DTFStudio Knockout", "work()");
  var done = G.done;
  if (!done) { alert("Keine passenden Pixel gefunden. Toleranz erhöhen oder Farbe prüfen."); return; }

  if (send.value) {
    var f = new File(HOT + "/" + doc.name.replace(/\.[^.]+$/, "") + ".png");
    var po = new PNGSaveOptions(); po.interlaced = false; doc.saveAs(f, po, true, Extension.LOWERCASE);
    alert(done + " Farbe(n) entfernt und an DTFStudio gesendet:\n" + f.name);
  } else alert(done + " Farbe(n) entfernt.");
}
run();
