#!/bin/sh
# baut Tidebreaker.html (eine Datei, läuft per Doppelklick)
cd "$(dirname "$0")" && node -e 'const fs=require("fs"),r=f=>fs.readFileSync("src/"+f,"utf8");fs.writeFileSync("Tidebreaker.html",r("seite.html").replace("/*JS*/",()=>["three.min.js","texturen.js","sprites.js","stimmen.js","modelle.js","spiel.js","effekte.js"].map(r).join("\n;\n")))'
