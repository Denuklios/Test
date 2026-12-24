// Baut alles in eine einzige Datei: Aschenmark.html (Doppelklick genügt)
const fs=require('fs'),esbuild=require('esbuild');
const js=esbuild.buildSync({entryPoints:[__dirname+'/src/main.js'],loader:{'.glb':'base64'},target:'es2020',bundle:true,minify:true,write:false,format:'iife',nodePaths:(process.env.NODE_PATH||'').split(':').filter(Boolean)}).outputFiles[0].text;
const html=fs.readFileSync(__dirname+'/src/shell.html','utf8').replace('<script src="game.js"></script>',()=>'<script>'+js.replace(/<\/script/g,'<\\/script')+'</script>');
fs.writeFileSync(__dirname+'/Aschenmark.html',html);console.log('ok',html.length);
