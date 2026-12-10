// Bild-für-Bild-Aufnahme mit angehaltener Uhr: gleichmäßige 30 fps, egal wie langsam gerendert wird
const fs=require('fs'),path=require('path');
async function shoot(page,dir,{maxFrames=600,done,perFrame,tail=30,clip}={}){
 fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
 let n=0,end=-1;
 for(;n<maxFrames;n++){
  if(perFrame) await perFrame(n);
  await page.clock.runFor(33);
  await page.screenshot({path:path.join(dir,String(n).padStart(5,'0')+'.jpg'),type:'jpeg',quality:93,clip});
  if(end<0&&done&&n>20&&await done()) end=n;
  if(end>=0&&n-end>=tail) break;
 }
 return {frames:n+1,finished:end>=0};
}
module.exports={shoot};
