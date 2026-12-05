#!/bin/bash
# Baut die APK und legt sie mit version.json in server/ (GitHub lädt sie nach
# www.wunsch-fabrik.dk/projekte/orbiq/, wenn der Commit „[hochladen]“ enthält).
# umzug/ = Weiterleitung im alten Ordner kalender/drehfoto/ (alte App-Versionen und alte Links).
# Aufruf: ./release.sh "Was ist neu"
set -e
cd "$(dirname "$0")"
if [ ! -f secret.properties ]; then
  echo "secret.properties fehlt (FK_URL, FK_CODE) – ohne kann die App nichts hochladen." >&2; exit 1
fi
gradle assembleRelease --no-daemon -q
cp app/build/outputs/apk/release/app-release.apk server/orbiq.apk
cp server/orbiq.apk umzug/drehfoto.apk
CODE=$(grep -o 'versionCode = [0-9]*' app/build.gradle.kts | grep -o '[0-9]*')
NAME=$(grep -o 'versionName = "[^"]*"' app/build.gradle.kts | cut -d'"' -f2)
python3 - "$CODE" "$NAME" "${1:-}" <<'PY'
import json, sys
v = {"versionCode": int(sys.argv[1]), "version": sys.argv[2], "file": "orbiq.apk", "notes": sys.argv[3]}
json.dump(v, open("server/version.json", "w"), ensure_ascii=False)
v["file"] = "drehfoto.apk"
json.dump(v, open("umzug/version.json", "w"), ensure_ascii=False)
PY
echo "Version $NAME ($CODE) bereit in server/ (und umzug/)"
