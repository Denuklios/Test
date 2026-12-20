# DTFStudio als eigenes Fenster (ohne Adresszeile) starten. Schliesst man das Fenster, wird alles beendet.
$ErrorActionPreference = 'SilentlyContinue'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $dir
Add-Type -AssemblyName System.Windows.Forms
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  [System.Windows.Forms.MessageBox]::Show("Node.js fehlt. Bitte einmalig von nodejs.org (LTS) installieren und DTFStudio erneut starten.", "DTFStudio") | Out-Null
  Start-Process "https://nodejs.org"; exit 1
}
$port = 8095
$url = "http://localhost:$port"
$profile = Join-Path $dir "data\fenster"
New-Item -ItemType Directory -Force -Path $profile | Out-Null
$browser = @(
  "$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
while ($true) {
  $srv = Start-Process node -ArgumentList "server\server.js" -WorkingDirectory $dir -WindowStyle Hidden -PassThru
  for ($i = 0; $i -lt 60; $i++) {
    try { (New-Object Net.Sockets.TcpClient('127.0.0.1', $port)).Close(); break } catch { Start-Sleep -Milliseconds 250 }
  }
  if ($browser) {
    $win = Start-Process $browser -ArgumentList "--app=$url", "--user-data-dir=`"$profile`"", "--window-size=1500,920", "--no-first-run" -PassThru
    # warten, bis Fenster zu ist oder der Server sich fuer ein Update beendet
    while (-not $srv.HasExited) {
      $alive = Get-CimInstance Win32_Process -Filter "Name='$([IO.Path]::GetFileName($browser))'" | Where-Object { $_.CommandLine -like "*$profile*" }
      if (-not $alive) { break }
      Start-Sleep -Milliseconds 700
    }
    if ($srv.HasExited -and $srv.ExitCode -eq 3) {
      Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*$profile*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
      continue   # nach Update neu starten
    }
  } else { Start-Process $url; $srv.WaitForExit(); if ($srv.ExitCode -eq 3) { continue } }
  break
}
if (-not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
