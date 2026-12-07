@echo off
title Pixel-Enthuellung
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js fehlt. Bitte von https://nodejs.org installieren und danach neu starten.
  start "" https://nodejs.org
  pause
  exit /b 1
)
set ERSTER=1
:start
if not exist node_modules\tiktok-live-connector (
  echo Einmalige Einrichtung ...
  call npm install --omit=dev --no-audit --no-fund
)
if "%ERSTER%"=="1" (node server.mjs) else (node server.mjs --kein-browser)
set ERG=%errorlevel%
set ERSTER=0
rem Code 3 = Update installiert, sofort neu starten
if "%ERG%"=="3" goto start
if not "%ERG%"=="0" (
  echo.
  echo Das Programm wurde unerwartet beendet. Neustart in 5 Sekunden ...
  timeout /t 5 >nul
  goto start
)
