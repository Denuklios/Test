@echo off
title DTFStudio
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js fehlt. Bitte einmalig von https://nodejs.org installieren ^(LTS^) und dann erneut starten.
  start https://nodejs.org
  pause
  exit /b 1
)
set OPEN=--open
:start
node server\server.js %OPEN%
rem Code 3 = nach Update neu starten
if errorlevel 3 if not errorlevel 4 (set OPEN= & goto start)
pause
