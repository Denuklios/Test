// baut index.html als eine Datei (node build.js)
const fs=require('fs'),js=require('esbuild').buildSync({entryPoints:[__dirname+'/game.js'],bundle:true,minify:true,format:'iife',write:false,nodePaths:process.env.NODE_PATH?[process.env.NODE_PATH]:[]}).outputFiles[0].text;
fs.writeFileSync(__dirname+'/index.html',`<!doctype html><html lang=de><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,user-scalable=no"><title>Rummelreich</title><style>
body{margin:0;overflow:hidden;font:bold 15px system-ui,sans-serif;user-select:none;color:#ffe9b0}canvas{display:block;touch-action:none}
.p{position:fixed;left:0;right:0;display:flex;flex-wrap:wrap;gap:6px;padding:6px 10px;align-items:center;justify-content:center;pointer-events:none}.p>*,#cats,#items{pointer-events:auto}
#top{top:0}#bot{bottom:0;flex-direction:column;background:linear-gradient(#5a3a22ee,#35200f);border-top:3px solid #e8b84a}
#cats,#items{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}span{background:#35200fe0;border:2px solid #e8b84a88;border-radius:9px;padding:5px 10px}
button{font:inherit;color:inherit;background:#4a2e1a;border:2px solid #e8b84a88;border-radius:9px;padding:6px 10px;cursor:pointer}button.on{background:#b8862a;color:#fff}small{display:block;opacity:.75;font-weight:normal}
#toast{position:fixed;top:40%;left:50%;transform:translateX(-50%);background:#35200fee;border:2px solid #e8b84a;border-radius:10px;padding:10px 18px;opacity:0;transition:.3s;pointer-events:none;white-space:nowrap}
</style></head><body><div class=p id=top><div id=stats style="display:flex;gap:6px"></div><span id=goal></span><button id=minus>−</button><span id=fee></span><button id=plus>+</button><button id=spd>1×</button><button id=snd>🔊</button><button id=new>🆕</button></div><div class=p id=bot><div id=cats></div><div id=items></div></div><div id=toast></div><script>${js.replace(/<\/script/g,'<\\/script')}</script></body></html>`);
