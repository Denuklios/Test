# Lina-Stimme einrichten bzw. nach einem Update neu starten. Mehrfach ausführen schadet nicht.
# Nutzt eine vorhandene Python-Umgebung mit qwen-tts (z. B. die von JARVIS), sonst wird eine eigene angelegt.
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
function Ok($t) { Write-Host "OK  $t" -ForegroundColor Green }

if (-not (Test-Path "$Root\lina_stimme.ini")) { Write-Host "FEHLER: lina_stimme.ini fehlt (URL=… und KEY=…)" -ForegroundColor Red; exit 1 }

function Passt($py) {
  if (-not $py -or -not (Test-Path $py)) { return $false }
  & $py -c "import qwen_tts, soundfile, numpy" 2>$null | Out-Null
  return ($LASTEXITCODE -eq 0)
}

# 1) Python mit qwen-tts suchen: eigene Umgebung, gemerkter Pfad, JARVIS
$py = $null
$kand = @("$Root\.venv\Scripts\python.exe")
if (Test-Path "$Root\python_pfad.txt") { $kand += (Get-Content "$Root\python_pfad.txt" -Raw).Trim() }
$kand += Get-ChildItem -Path "$env:USERPROFILE\Documents\Projekte", "$env:USERPROFILE\Documents", "$env:USERPROFILE", "$env:LOCALAPPDATA" -Directory -Depth 2 -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -match 'jarvis' } | ForEach-Object { Join-Path $_.FullName '.venv\Scripts\python.exe' }
foreach ($k in $kand) { if (Passt $k) { $py = $k; break } }

# 2) Keine passende Umgebung: eigene anlegen (wie bei JARVIS)
if (-not $py) {
  $base = @("$env:LOCALAPPDATA\Programs\Python\Python312\python.exe", "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe",
            "$env:ProgramFiles\Python312\python.exe", "$env:ProgramFiles\Python311\python.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $base) {
    Write-Host "Python 3.12 wird installiert ..." -ForegroundColor Yellow
    $inst = Join-Path $env:TEMP "python-3.12.10-amd64.exe"
    Invoke-WebRequest "https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe" -OutFile $inst -UseBasicParsing
    Start-Process $inst -ArgumentList "/quiet InstallAllUsers=0 PrependPath=0 Include_test=0" -Wait
    Remove-Item $inst -Force -ErrorAction SilentlyContinue
    $base = "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"
  }
  & $base -m venv "$Root\.venv"; Ok "Python-Umgebung anlegen"
  $py = "$Root\.venv\Scripts\python.exe"
  & $py -m pip install -q --upgrade pip
  $env:PIP_NO_CACHE_DIR = "1"
  $gpu = $null -ne (Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'NVIDIA' })
  $idx = if ($gpu) { "https://download.pytorch.org/whl/cu128" } else { "https://download.pytorch.org/whl/cpu" }
  & $py -m pip install torch torchaudio --index-url $idx; Ok "torch installieren"
  & $py -m pip install -r "$Root\requirements.txt"; Ok "Pakete installieren"
  & $py -m pip install -q --force-reinstall --no-deps torch torchaudio --index-url $idx; Ok "torch prüfen"
}
& $py -m pip install -q audiotsm 2>$null | Out-Null   # für das Tempo (fehlt evtl. in fremden Umgebungen)
Set-Content "$Root\python_pfad.txt" $py -Encoding UTF8
Ok "Python: $py"

# 3) Unsichtbar starten + Autostart beim Anmelden
$pyw = Join-Path (Split-Path $py) 'pythonw.exe'
if (-not (Test-Path $pyw)) { $pyw = $py }
$vbs = "Set s = CreateObject(""WScript.Shell"")`r`ns.CurrentDirectory = ""$Root""`r`ns.Run """"""$pyw"""" """"$Root\lina_stimme.py"""""", 0, False"
$start = Join-Path ([Environment]::GetFolderPath('Startup')) 'Lina-Stimme.vbs'
Set-Content $start $vbs -Encoding ASCII
Ok "Autostart: $start"

# 4) Laufende Lina-Stimme beenden (nach Update) und neu starten
Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like '*lina_stimme.py*' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1
Start-Process wscript.exe -ArgumentList "`"$start`""
Ok "Lina-Stimme gestartet (Protokoll: $Root\lina_stimme.log)"
