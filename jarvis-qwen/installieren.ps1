# JARVIS (Qwen-Stimme) einrichten: Python, Pakete, Modelle, Verknüpfungen. Mehrfach ausführen schadet nicht.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
Write-Host "=== JARVIS wird eingerichtet ===" -ForegroundColor Cyan

# 1) Python 3.12 (3.11 geht auch)
$py = $null
foreach ($v in "3.12", "3.11") { try { & py -$v -c "print(1)" *> $null; if ($LASTEXITCODE -eq 0) { $py = @("py", "-$v"); break } } catch {} }
if (-not $py) {
  Write-Host "Python 3.12 wird installiert ..." -ForegroundColor Yellow
  winget install -e --id Python.Python.3.12 --scope user --accept-package-agreements --accept-source-agreements
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "User") + ";" + [Environment]::GetEnvironmentVariable("Path", "Machine")
  $py = @("py", "-3.12")
}

# 2) Eigene Umgebung .venv
if (-not (Test-Path ".venv\Scripts\python.exe")) { & $py[0] $py[1] -m venv .venv }
$P = Join-Path $Root ".venv\Scripts\python.exe"
& $P -m pip install -q --upgrade pip
$env:PIP_NO_CACHE_DIR = "1"   # kein Zwischenspeicher: spart mehrere GB auf C:
$frei = [math]::Round((Get-PSDrive ($Root.Substring(0,1))).Free / 1GB, 1)
if ($frei -lt 14) {
  Write-Host "Achtung: Nur $frei GB frei. JARVIS braucht etwa 10 bis 12 GB (Programme + Stimme + Spracherkennung)." -ForegroundColor Yellow
  Write-Host "Wenn es abbricht: Platz schaffen (z. B. Datenträgerbereinigung) und installieren.bat erneut starten." -ForegroundColor Yellow
}

# 3) torch + torchaudio IMMER zusammen aus derselben Quelle (sonst startet die Stimme nicht)
$gpu = $false
try { nvidia-smi *> $null; if ($LASTEXITCODE -eq 0) { $gpu = $true } } catch {}
if ($gpu) { $idx = "https://download.pytorch.org/whl/cu128"; Write-Host "NVIDIA-Grafikkarte gefunden: schnelle Stimme" -ForegroundColor Green }
else { $idx = "https://download.pytorch.org/whl/cpu"; Write-Host "Keine NVIDIA-Grafikkarte: Stimme läuft auf dem Prozessor" -ForegroundColor Yellow }
& $P -m pip install -q torch torchaudio --index-url $idx
& $P -m pip install -q -r requirements.txt
# qwen-tts kann eine unpassende torchaudio-Version nachziehen -> zur Sicherheit erneut passend installieren
& $P -m pip install -q --force-reinstall --no-deps torch torchaudio --index-url $idx
& $P -m pip cache purge *> $null

# 4) .env anlegen
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }

# 5) Modelle vorab laden (Stimme Ryan, Whisper, Wake-Word) – dauert beim ersten Mal einige Minuten
Write-Host "Modelle werden geladen (einmalig, mehrere GB) ..." -ForegroundColor Cyan
& $P app\vorbereiten.py

# 6) Verknüpfungen: Desktop + Autostart
$ws = New-Object -ComObject WScript.Shell
$target = Join-Path $Root ".venv\Scripts\pythonw.exe"
foreach ($lnk in @([Environment]::GetFolderPath("Desktop") + "\JARVIS.lnk", [Environment]::GetFolderPath("Startup") + "\JARVIS.lnk")) {
  $s = $ws.CreateShortcut($lnk); $s.TargetPath = $target; $s.Arguments = "`"$Root\app\main.py`""
  $s.WorkingDirectory = $Root; $s.IconLocation = "$Root\app\jarvis.ico"; $s.Description = "J.A.R.V.I.S."; $s.Save()
}
Write-Host "=== Fertig. JARVIS startet jetzt und ab sofort bei jedem Windows-Start. ===" -ForegroundColor Green
Start-Process $target -ArgumentList "`"$Root\app\main.py`"" -WorkingDirectory $Root
