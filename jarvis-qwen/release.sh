#!/bin/sh
# Neue JARVIS-Version: Build-Nummer erhöhen (JARVIS holt sich das Update beim nächsten Start selbst).
# Aufruf: ./release.sh 1.0.1 "Was ist neu"
set -e
cd "$(dirname "$0")"
python3 - "$1" "$2" <<'PY'
import json, sys
v = json.load(open("version.json"))
v["build"] = int(v["build"]) + 1
if len(sys.argv) > 1 and sys.argv[1]: v["version"] = sys.argv[1]
if len(sys.argv) > 2 and sys.argv[2]: v["notes"] = sys.argv[2]
json.dump(v, open("version.json", "w"), ensure_ascii=False, indent=2)
print("Build", v["build"], v["version"])
PY
