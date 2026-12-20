@echo off
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\DTFStudio.lnk');$s.TargetPath='%~dp0DTFStudio.vbs';$s.WorkingDirectory='%~dp0';$s.IconLocation='%SystemRoot%\System32\imageres.dll,109';$s.Save()"
echo Verknuepfung "DTFStudio" liegt jetzt auf dem Desktop.
pause
