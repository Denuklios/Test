# DTFStudio – Druckdaten unverändert (RAW) an einen Windows-Drucker schicken.
# Aufruf: powershell -NoProfile -ExecutionPolicy Bypass -File rawprint.ps1 -Printer "Name" -File "job.prn"
param([Parameter(Mandatory)][string]$Printer,
      [Parameter(Mandatory)][string]$File,
      [string]$DocName = "DTFStudio")
$ErrorActionPreference = 'Stop'
try {
Add-Type -TypeDefinition @"
using System; using System.IO; using System.Runtime.InteropServices;
public static class DtfRawPrn {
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
  static extern bool WritePrinter(IntPtr h, IntPtr b, int n, out int w);
  static void Fail(string s){ throw new Exception(s+" fehlgeschlagen (Windows-Fehler "+Marshal.GetLastWin32Error()+")"); }
  public static int Send(string printer, string path, string doc, string dtype) {
    IntPtr h; if(!OpenPrinter(printer, out h, IntPtr.Zero)) Fail("OpenPrinter");
    try {
      var di = new DOCINFO{ pDocName=doc, pDataType=dtype };
      int job = StartDocPrinter(h, 1, di); if(job==0) Fail("StartDocPrinter");
      if(!StartPagePrinter(h)) Fail("StartPagePrinter");
      var buf = new byte[1<<20];
      var pin = GCHandle.Alloc(buf, GCHandleType.Pinned);
      try {
        using(var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 1<<20)) {
          int r;
          while((r = fs.Read(buf,0,buf.Length)) > 0) {
            int off = 0;
            while(off < r) {
              int w;
              if(!WritePrinter(h, pin.AddrOfPinnedObject() + off, r-off, out w)) Fail("WritePrinter");
              if(w<=0) Fail("WritePrinter (0 Bytes)");
              off += w;
            }
          }
        }
      } finally { pin.Free(); }
      EndPagePrinter(h); if(!EndDocPrinter(h)) Fail("EndDocPrinter");
      return job;
    } finally { ClosePrinter(h); }
  }
}
"@
$dtype = 'RAW'
try {
  $drv = (Get-Printer -Name $Printer -ErrorAction Stop).DriverName
  if ((Get-PrinterDriver -Name $drv -ErrorAction SilentlyContinue).MajorVersion -eq 4) { $dtype = 'XPS_PASS' }
} catch {}
$job = [DtfRawPrn]::Send($Printer, (Resolve-Path $File).Path, $DocName, $dtype)
[pscustomobject]@{ ok=$true; job=$job; datatype=$dtype } | ConvertTo-Json -Compress
} catch {
  [pscustomobject]@{ ok=$false; error=$_.Exception.Message } | ConvertTo-Json -Compress
}
