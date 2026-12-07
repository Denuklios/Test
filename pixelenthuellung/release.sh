#!/usr/bin/env bash
# Baut eine neue Ausgabe: erhöht versionCode, packt server/pixelenthuellung.zip und schreibt server/version.json.
# Aufruf: ./release.sh 1.1 "Was ist neu"   → danach mit [hochladen] in der Commit-Nachricht committen und pushen.
set -euo pipefail
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 1.1}"; NOTES="${2:-}"
CODE=$(( $(node -p "require('./version.json').versionCode") + 1 ))
[ -f server/version.json ] || CODE=$(node -p "require('./version.json').versionCode")
node -e "const fs=require('fs');fs.writeFileSync('version.json',JSON.stringify({versionCode:$CODE,version:process.argv[1],file:'pixelenthuellung.zip',notes:process.argv[2]},null,1)+'\n')" "$VER" "$NOTES"
node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json'));p.version=process.argv[1].split('.').concat(['0','0']).slice(0,3).join('.');fs.writeFileSync('package.json',JSON.stringify(p,null,2)+'\n')" "$VER"
mkdir -p server
rm -f server/pixelenthuellung.zip
TMP=$(mktemp -d); mkdir "$TMP/Pixel-Enthuellung"
cp -r package.json server.mjs start.bat version.json public README.md "$TMP/Pixel-Enthuellung/"
(cd "$TMP" && zip -qr - Pixel-Enthuellung) > server/pixelenthuellung.zip
rm -rf "$TMP"
cp version.json server/version.json
echo "Fertig: Version $VER (versionCode $CODE)"; cat server/version.json
