# 14 – RAW-Druck unter Windows ohne native Node-Module (XP-15000, ESC/P2)

## 1. Kernidee
Node.js startet `powershell.exe` mit einem Skript, das per `Add-Type` eine kleine C#-Klasse über `winspool.drv` kompiliert (kein Visual Studio, kein node-gyp nötig, läuft auf jedem Windows 10/11 mit .NET Framework 4.x). Datentyp `RAW` bedeutet: der Spooler reicht die Bytes unverändert an den Port weiter, der Druckprozessor/Treiber rendert nichts. Wichtig: Bei Epson-v3-Treibern hängt am Port weiterhin der **Language Monitor** (E_xLMxxx / EPSON Status Monitor), der den Datenstrom in IEEE-1284.4-Pakete verpackt – das ist gewollt und funktioniert, solange unser Strom ein vollständiger, gültiger Job ist.

## 2. PowerShell + C# (vollständig, chunked für große Jobs)
`rawprint.ps1`:
```powershell
param([Parameter(Mandatory)][string]$Printer,
      [Parameter(Mandatory)][string]$File,
      [string]$DocName = "DTF-RIP Job")
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @"
using System; using System.IO; using System.Runtime.InteropServices;
public static class RawPrn {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
  public class DOCINFO { public string pDocName; public string pOutputFile; public string pDataType; }
  [DllImport("winspool.drv",CharSet=CharSet.Unicode,SetLastError=true)]
  static extern bool OpenPrinter(string n, out IntPtr h, IntPtr d);
  [DllImport("winspool.drv",SetLastError=true)] static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv",CharSet=CharSet.Unicode,SetLastError=true)]
  static extern int StartDocPrinter(IntPtr h, int lvl, [In] DOCINFO di);
  [DllImport("winspool.drv",SetLastError=true)] static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv",SetLastError=true)] static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv",SetLastError=true)] static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv",SetLastError=true)]
  static extern bool WritePrinter(IntPtr h, byte[] b, int n, out int w);
  static void Fail(string s){ throw new Exception(s+" failed, Win32="+Marshal.GetLastWin32Error()); }
  public static int Send(string printer, string path, string doc, string dtype) {
    IntPtr h; if(!OpenPrinter(printer.Normalize(), out h, IntPtr.Zero)) Fail("OpenPrinter");
    try {
      var di = new DOCINFO{ pDocName=doc, pDataType=dtype };
      int job = StartDocPrinter(h, 1, di); if(job==0) Fail("StartDocPrinter");
      if(!StartPagePrinter(h)) Fail("StartPagePrinter");
      using(var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 1<<20)) {
        var buf = new byte[1<<20]; int r;
        while((r = fs.Read(buf,0,buf.Length)) > 0) {
          int off = 0;
          while(off < r) {               // WritePrinter darf teilweise schreiben
            byte[] chunk = buf; int w;
            if(off>0){ chunk = new byte[r-off]; Buffer.BlockCopy(buf,off,chunk,0,r-off); }
            if(!WritePrinter(h, chunk, r-off, out w)) Fail("WritePrinter");
            if(w==0) Fail("WritePrinter wrote 0");
            off += w;
          }
        }
      }
      EndPagePrinter(h); if(!EndDocPrinter(h)) Fail("EndDocPrinter");
      return job;
    } finally { ClosePrinter(h); }
  }
}
"@
$drv = (Get-Printer -Name $Printer).DriverName
$v4  = (Get-PrinterDriver -Name $drv -ErrorAction SilentlyContinue).MajorVersion -eq 4
$dtype = if ($v4) { 'XPS_PASS' } else { 'RAW' }
$job = [RawPrn]::Send($Printer, (Resolve-Path $File).Path, $DocName, $dtype)
[pscustomobject]@{ ok=$true; job=$job; datatype=$dtype } | ConvertTo-Json -Compress
```
Aufruf aus Node:
```js
const { spawn } = require('child_process');
function printRaw(printer, file) {
  return new Promise((res, rej) => {
    const p = spawn('powershell.exe', ['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',
      '-File', RAWPRINT_PS1, '-Printer', printer, '-File', file], { windowsHide: true });
    let out = '', err = '';
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('close', c => c === 0 ? res(JSON.parse(out.trim())) : rej(new Error(err || out)));
  });
}
```
Hinweise: `Add-Type` kompiliert bei jedem Aufruf (~0,5–1 s) – akzeptabel; alternativ einmal per `-OutputAssembly` als DLL cachen. Job-Fortschritt/Fehler: `Get-PrintJob -PrinterName X` (JobStatus enthält „Error“, „Offline“, „PaperOut“).

## 3. Drucker auflisten
```powershell
Get-Printer | Select Name,DriverName,PortName,PrinterStatus,Type | ConvertTo-Json
Get-PrinterPort | Select Name,PrinterHostAddress,PortNumber,Protocol   # TCP-Ports -> IP
Get-PrinterDriver | Select Name,MajorVersion                            # 3 = v3, 4 = v4
```
Fallback ohne PrintManagement-Modul: `Get-CimInstance Win32_Printer | Select Name,DriverName,PortName,WorkOffline,PrinterStatus`. USB-Ports heißen `USB001…`, WSD-Ports `WSD-<guid>`, Standard-TCP `IP_192.168.x.y`, Epson-eigene Ports `EP…`/`EpsonNet Print Port`.

## 4. v3 vs. v4 / XPS-Treiber – und der „Generic / Text Only“-Trick
- v4-Treiber (XPS-basiert, z. B. „Epson … Class Driver“/Microsoft IPP Class Driver) liefern bei `RAW` laut Microsoft einen 0-Byte-Spool oder verwerfen den Job; korrekt ist dann `XPS_PASS` (Prüfung über DRIVER_INFO_8 / `PRINTER_DRIVER_XPS` bzw. `MajorVersion`). Auch damit gibt es Treiber, die Daten anfassen – daher **nicht auf v4 verlassen**.
- Der XP-15000 hat einen klassischen Epson-v3-Treiber („EPSON XP-15000 Series“) – diesen installieren lassen; RAW funktioniert dort.
- Robustester Weg: zweite Warteschlange **„DTF-RAW“** mit Treiber **„Generic / Text Only“** auf demselben Port (USB001 bzw. derselbe TCP-Port) anlegen. Dann gibt es keinen Epson-Language-Monitor und kein Rendering. Einrichtung (Admin, einmalig):
  ```powershell
  Add-PrinterDriver -Name "Generic / Text Only"
  Add-Printer -Name "DTF-RAW" -DriverName "Generic / Text Only" -PortName "USB001"
  ```
  Achtung: Ohne Language Monitor ist der Drucker evtl. noch im 1284.4-Paketmodus. Unser Job muss daher mit der bekannten Exit-Packet-Mode-Sequenz beginnen (wie Gutenprint): `00 00 00 1B 01 40 45 4A 4C 20 31 32 38 34 2E 34 0A 40 45 4A 4C 20 20 20 20 20 0A` (= `\0\0\0 ESC 1 @EJL 1284.4\n@EJL     \n`), danach `ESC @`, Remote-Mode-Befehle (`ESC ( R … REMOTE1`) und ESC/P2-Rasterdaten.
- USB-Port kann wechseln (USB002…), wenn der Drucker an einen anderen Anschluss kommt → Port beim Start aus der Epson-Queue übernehmen und DTF-RAW ggf. per `Set-Printer -PortName` nachziehen.

## 5. Netzwerk: TCP 9100 direkt aus Node
Epson-Netzwerkdrucker bieten RAW/Port 9100 (in Web Config aktivierbar), außerdem LPR 515 und IPP 631. Kein Spooler nötig:
```js
const net = require('net'), fs = require('fs');
function send9100(host, file, port = 9100) {
  return new Promise((res, rej) => {
    const s = net.connect({ host, port }, () => {
      const rs = fs.createReadStream(file, { highWaterMark: 1 << 20 });
      rs.pipe(s);                        // Backpressure automatisch
      rs.on('end', () => s.end());
    });
    s.setTimeout(120000, () => s.destroy(new Error('timeout')));
    s.on('error', rej); s.on('close', h => h ? rej(new Error('closed with error')) : res());
  });
}
```
Hinweise: Druckkopf-Pausen können lange TCP-Stillstände erzeugen → großzügiger Timeout. Ein Job pro Verbindung; Verbindung erst nach Ende schließen. Kein Exit-Packet-Mode nötig, schadet aber nicht.

## 6. Status / Tintenstand
- **Netzwerk (einfach):** SNMP v1/v2c, Community `public`, Printer-MIB: `prtMarkerSuppliesDescription` 1.3.6.1.2.1.43.11.1.1.6, `…MaxCapacity` .8, `…Level` .9; `hrPrinterStatus` 1.3.6.1.2.1.25.3.5.1.1. SNMP ist UDP 161 → mit Node-`dgram` und einem kleinen BER-Encoder (≈150 Zeilen) ohne native Module machbar, oder npm `net-snmp` (reines JS). Alternativ Web Config (`http://<ip>/PRESENTATION/HTML/TOP/PRTINFO.HTML`) parsen.
- **USB:** Epson-Status kommt über den Rückkanal im D4/IEEE-1284.4-Modus: `@EJL ID` liefert die Device-ID (enthält `D4`, wenn 1284.4 aktiv), Remote-Befehl `ST` antwortet `@BDC ST2…` mit Status, Fehlercode und Tintenfeld `IQ` (modellspezifisch). Unter Windows nur über bidirektionale Ports mit `ReadPrinter` bzw. über den Epson Status Monitor erreichbar – aufwändig. Pragmatisch: Status über `Get-Printer`/`Win32_Printer` (Offline/Error/PaperOut) + `Get-PrintJob`; Tintenstand bei USB weglassen oder später per D4-Implementierung (Vorbild: `escputil -i` aus Gutenprint).

## 7. Linux / macOS
- Linux: `lp -d <queue> -o raw job.prn` (CUPS-Queue) oder direkt `cat job.prn > /dev/usb/lp0`; Tinte: `escputil -r /dev/usb/lp0 -i`.
- macOS: `lp -d <queue> -o raw job.prn` (raw-Queues sind in CUPS als veraltet markiert, `-o raw` auf bestehender Queue geht weiterhin), Netzwerk über Node-Socket 9100 wie oben.

## Anforderungen für unsere Software
1. Ausgabe-Modul mit zwei Wegen: (a) Spooler-RAW via PowerShell/`winspool.drv` (Skript wie oben, chunked 1 MB, Teil-Writes behandeln, JSON-Rückgabe), (b) direkter TCP-9100-Socket für Netzwerkdrucker.
2. Druckerliste aus `Get-Printer`/`Get-PrinterPort`/`Get-PrinterDriver` (Fallback `Win32_Printer`) inkl. Port, IP, Treiberversion; v4-Treiber erkennen und warnen, `XPS_PASS` nur als Notlösung.
3. Einmaliger Einrichtungsknopf „RAW-Druckwarteschlange anlegen“ (Generic / Text Only auf dem Port der Epson-Queue, mit Admin-Rechten), Port-Wechsel automatisch nachziehen.
4. Jeder Job beginnt mit Exit-Packet-Mode-Sequenz + `ESC @` + Remote-Mode-Init, damit er über alle Wege (Epson-Treiber, Generic, 9100) funktioniert.
5. Status: Spooler-Jobstatus pollen und Fehler sichtbar anzeigen; Tinte/Status per SNMP (Printer-MIB) bei Netzwerk; D4-Status über USB als späteres Feature.
6. Debug-Option „Job als .prn speichern statt drucken“, damit Rohdaten geprüft und erneut gesendet werden können; Linux/macOS über `lp -o raw`.

Quellen: Microsoft KB „V4 print drivers using RAW mode … 0 byte spool file“ (learn.microsoft.com); OpenJDK JDK-8078884; Gutenprint Remote-Mode-Doku (gimp-print.sourceforge.io/reference-html/x952.html); Epson Programming Guides (Device ID / Status Reply ST2, manualslib); Epson FAQ zu RAW Port 9100.
