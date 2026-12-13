# JARVIS (Qwen-Stimme) einrichten: Python, Pakete, Modelle, Verknüpfungen. Mehrfach ausführen schadet nicht.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
Write-Host "=== JARVIS wird eingerichtet ===" -ForegroundColor Cyan

function Ok($was) { if ($LASTEXITCODE -ne 0) { Write-Host "FEHLER bei: $was" -ForegroundColor Red; Write-Host "Bitte Foto von diesem Fenster an Claude schicken." -ForegroundColor Red; exit 1 } }

# 1) Python 3.12 (x64) – auch auf ARM-Laptops (Snapdragon): dort läuft x64 über die Windows-Emulation,
#    denn Stimme und Spracherkennung gibt es nicht für ARM.
$arm = ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") -or ($env:PROCESSOR_ARCHITEW6432 -eq "ARM64")
if ($arm) { Write-Host "ARM-Prozessor erkannt: JARVIS nutzt x64-Python (Emulation)" -ForegroundColor Yellow }
function IstX64($exe) {
  try { $r = & $exe -c "import sys,sysconfig;print(sys.version_info[:2]>=(3,11) and sys.version_info[:2]<=(3,12) and sysconfig.get_platform()=='win-amd64')" 2>$null; return ($r -eq "True") } catch { return $false }
}
$pyExe = $null
$kandidaten = @("$env:LOCALAPPDATA\Programs\Python\Python312\python.exe", "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe",
                "$env:ProgramFiles\Python312\python.exe", "$env:ProgramFiles\Python311\python.exe")
foreach ($k in $kandidaten) { if ((Test-Path $k) -and (IstX64 $k)) { $pyExe = $k; break } }
if (-not $pyExe) {
  Write-Host "Python 3.12 (x64) wird installiert ..." -ForegroundColor Yellow
  $inst = Join-Path $env:TEMP "python-3.12.10-amd64.exe"
  Invoke-WebRequest "https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe" -OutFile $inst -UseBasicParsing
  $ziel = "$env:LOCALAPPDATA\Programs\Python\Python312"
  Start-Process $inst -ArgumentList "/quiet InstallAllUsers=0 PrependPath=0 Include_launcher=0 Include_test=0 TargetDir=`"$ziel`"" -Wait
  Remove-Item $inst -ErrorAction SilentlyContinue
  $pyExe = "$ziel\python.exe"
  if (-not (IstX64 $pyExe)) { Write-Host "FEHLER: Python 3.12 (x64) konnte nicht installiert werden." -ForegroundColor Red; exit 1 }
}
Write-Host "Python: $pyExe" -ForegroundColor DarkGray

# 2) Eigene Umgebung .venv (eine alte ARM-Umgebung wird ersetzt)
if ((Test-Path ".venv\Scripts\python.exe") -and -not (IstX64 ".venv\Scripts\python.exe")) { Remove-Item ".venv" -Recurse -Force }
if (-not (Test-Path ".venv\Scripts\python.exe")) { & $pyExe -m venv .venv; Ok "Python-Umgebung anlegen" }
$P = Join-Path $Root ".venv\Scripts\python.exe"
& $P -m pip install -q --upgrade pip; Ok "pip aktualisieren"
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
Write-Host "Lade Stimme und Spracherkennung (ca. 1 GB, 10-30 Minuten) ..." -ForegroundColor Cyan
& $P -m pip install --progress-bar on torch torchaudio --index-url $idx; Ok "torch installieren"
& $P -m pip install --progress-bar on -r requirements.txt; Ok "Pakete installieren"
# qwen-tts kann eine unpassende torchaudio-Version nachziehen -> zur Sicherheit erneut passend installieren
& $P -m pip install -q --force-reinstall --no-deps torch torchaudio --index-url $idx; Ok "torch prüfen"

# 3b) Ohne NVIDIA-Grafikkarte: Ryan über llama.cpp (gleiche Stimme, um ein Vielfaches schneller).
#     Auf ARM-Laptops läuft dieser Teil nativ (ARM64-Python), nicht emuliert.
if ($false) {   # alte llama.cpp-Stimme, seit Stimm-Klon 041 nicht mehr gebraucht
  Write-Host "Die Stimme wird für schnelles Sprechen vorbereitet ..." -ForegroundColor Cyan
  & $P -m pip install -q onnx onnxscript gguf sentencepiece einops accelerate; Ok "Umwandel-Werkzeuge installieren"
  $bin = Join-Path $Root "ryan\qwen3_tts_gguf\inference\bin"
  if (-not (Test-Path (Join-Path $bin "llama.dll"))) {
    $art = if ($arm) { "win-cpu-arm64" } else { "win-cpu-x64" }
    $zip = Join-Path $env:TEMP "llama-$art.zip"
    Invoke-WebRequest "https://github.com/ggml-org/llama.cpp/releases/download/b10621/llama-b10621-bin-$art.zip" -OutFile $zip -UseBasicParsing
    Expand-Archive $zip -DestinationPath $bin -Force
    Remove-Item $zip -ErrorAction SilentlyContinue
  }
  if ($gpu -and -not (Test-Path (Join-Path $Root "ryan\bin-cuda\ggml-cuda.dll"))) {
    Write-Host "Stimme für die Grafikkarte (CUDA) wird geladen ..." -ForegroundColor Cyan
    $cuda = Join-Path $Root "ryan\bin-cuda"
    foreach ($n in @("llama-b10621-bin-win-cuda-12.4-x64.zip", "cudart-llama-bin-win-cuda-12.4-x64.zip")) {
      $zip = Join-Path $env:TEMP $n
      Invoke-WebRequest "https://github.com/ggml-org/llama.cpp/releases/download/b10621/$n" -OutFile $zip -UseBasicParsing
      Expand-Archive $zip -DestinationPath $cuda -Force
      Remove-Item $zip -ErrorAction SilentlyContinue
    }
  }
  $ryanPy = $pyExe
  if ($arm) {
    $ryanPy = "$env:LOCALAPPDATA\Programs\Python\Python312-arm64\python.exe"
    if (-not (Test-Path $ryanPy)) {
      Write-Host "Python 3.12 (ARM64) für Ryan wird installiert ..." -ForegroundColor Yellow
      $inst = Join-Path $env:TEMP "python-3.12.10-arm64.exe"
      Invoke-WebRequest "https://www.python.org/ftp/python/3.12.10/python-3.12.10-arm64.exe" -OutFile $inst -UseBasicParsing
      Start-Process $inst -ArgumentList "/quiet InstallAllUsers=0 PrependPath=0 Include_launcher=0 Include_test=0 TargetDir=`"$(Split-Path $ryanPy)`"" -Wait
      Remove-Item $inst -ErrorAction SilentlyContinue
      if (-not (Test-Path $ryanPy)) { Write-Host "FEHLER: Python (ARM64) konnte nicht installiert werden." -ForegroundColor Red; exit 1 }
    }
  }
  if (-not (Test-Path ".venv-ryan\Scripts\python.exe")) { & $ryanPy -m venv .venv-ryan; Ok "Ryan-Umgebung anlegen" }
  & ".venv-ryan\Scripts\python.exe" -m pip install -q --upgrade pip; Ok "pip (Ryan) aktualisieren"
  & ".venv-ryan\Scripts\python.exe" -m pip install --progress-bar on numpy onnxruntime tokenizers gguf soundfile scipy sounddevice; Ok "Ryan-Pakete installieren"
}

# 4) .env anlegen
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }

# 5) Modelle vorab laden (Stimme Ryan, Whisper, Wake-Word) – dauert beim ersten Mal einige Minuten
Write-Host "Modelle werden geladen (einmalig, mehrere GB) ..." -ForegroundColor Cyan
& $P app\vorbereiten.py; Ok "Modelle laden"

# 6) Verknüpfungen: Desktop + Autostart
$ws = New-Object -ComObject WScript.Shell
$target = Join-Path $Root ".venv\Scripts\pythonw.exe"
foreach ($lnk in @((Join-Path ([Environment]::GetFolderPath("Desktop")) "JARVIS.lnk"), (Join-Path ([Environment]::GetFolderPath("Startup")) "JARVIS.lnk"))) {
  $s = $ws.CreateShortcut($lnk); $s.TargetPath = $target; $s.Arguments = "`"$Root\app\main.py`""
  $s.WorkingDirectory = $Root; $s.IconLocation = "$Root\app\jarvis.ico"; $s.Description = "J.A.R.V.I.S."; $s.Save()
}
Write-Host "=== Fertig. JARVIS startet jetzt und ab sofort bei jedem Windows-Start. ===" -ForegroundColor Green
Start-Process $target -ArgumentList "`"$Root\app\main.py`"" -WorkingDirectory $Root
