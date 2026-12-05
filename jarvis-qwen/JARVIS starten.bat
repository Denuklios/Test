@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\pythonw.exe" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installieren.ps1"
  exit /b
)
start "" ".venv\Scripts\pythonw.exe" "app\main.py"
