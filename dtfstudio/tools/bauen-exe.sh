#!/bin/bash
# Baut das Windows-Programm (DTFStudio.exe auf Electron-Basis) als Zip. Läuft auf Linux/Mac, braucht curl, unzip, zip.
set -e
V=$(node -p "require('./version.json').version"); EV=33.2.1
W=$(mktemp -d); cd "$(dirname "$0")/.."; SRC=$PWD
curl -sL -o "$W/e.zip" https://github.com/electron/electron/releases/download/v$EV/electron-v$EV-win32-x64.zip
mkdir -p "$W/DTFStudio"; unzip -q "$W/e.zip" -d "$W/DTFStudio"
cd "$W/DTFStudio"; mv electron.exe DTFStudio.exe; rm -f resources/default_app.asar LICENSES.chromium.html
find locales -type f ! -name 'en-US.pak' ! -name 'de.pak' ! -name 'da.pak' -delete
mkdir -p resources/app/dtfstudio; cp "$SRC"/electron/main.js "$SRC"/electron/package.json resources/app/
(cd "$SRC" && tar cf - --exclude=data --exclude=tests --exclude=electron --exclude=docs --exclude='*.zip' .) | tar xf - -C resources/app/dtfstudio
cd "$W"; rm -f "$SRC/../DTFStudio-Programm-$V.zip"; zip -qr "${OUT:-$SRC/../DTFStudio-Programm-$V.zip}" DTFStudio
echo "fertig: DTFStudio-Programm-$V.zip"
