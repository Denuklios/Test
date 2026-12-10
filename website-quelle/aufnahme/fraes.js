const {chromium}=require('playwright');const {shoot}=require('./frames');
(async()=>{const [,,file,out,speed,zoom,maxF]=process.argv;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:1440,height:900},locale:'de-DE'});
const p=await c.newPage();
await p.clock.install();
await p.goto('file://'+file);await p.clock.runFor(1500);
await p.click('text=Beispiel ansehen');await p.clock.runFor(800);
await p.click('text=3D-Vorschau >> nth=0');await p.clock.runFor(1500);
await p.click('text=Fräsbahnen zeigen');
await p.mouse.move(560,500);
for(let i=0;i<Number(zoom);i++){await p.keyboard.down('Control');await p.mouse.wheel(0,-200);await p.keyboard.up('Control');await p.clock.runFor(150);}
await p.click('#simReset');
await p.evaluate(v=>{const r=document.getElementById('simSpeed');r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}));},speed);
await p.clock.runFor(500);
await p.mouse.move(400,450);
const res=await shoot(p,out,{maxFrames:Number(maxF||600),
 perFrame:async n=>{ if(n===10) await p.click('#simPlay'); if(n===12){await p.mouse.move(400,450);await p.mouse.down();} if(n>12&&n<400) await p.mouse.move(400+(n-12)*0.6,450); if(n===400) await p.mouse.up(); },
 done:async()=>/Abspielen/.test(await p.textContent('#simPlay'))});
console.log(JSON.stringify(res));await b.close();})();
