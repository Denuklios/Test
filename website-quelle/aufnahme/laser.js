const {chromium}=require('playwright');const {shoot}=require('./frames');
(async()=>{const [,,file,out,speed,maxF]=process.argv;
const b=await chromium.launch();const c=await b.newContext({viewport:{width:1440,height:900},locale:'de-DE'});
const p=await c.newPage();await p.clock.install();
await p.goto('file://'+file);await p.clock.runFor(1500);
await p.click('text=Beispiel ansehen');await p.clock.runFor(800);
await p.click('text=Vorschau >> nth=0');await p.clock.runFor(800);
await p.mouse.move(513,490);
for(let i=0;i<5;i++){await p.keyboard.down('Control');await p.mouse.wheel(0,-200);await p.keyboard.up('Control');await p.clock.runFor(120);}
await p.mouse.move(1430,890);
await p.click('#pvReset');
await p.evaluate(v=>{const r=[...document.querySelectorAll('input[type=range]')].find(x=>x.offsetParent);r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}));},speed);
await p.clock.runFor(500);
const res=await shoot(p,out,{maxFrames:Number(maxF),perFrame:async n=>{if(n===8)await p.click('#pvPlay');},done:async()=>/Abspielen/.test(await p.textContent('#pvPlay'))});
console.log(JSON.stringify(res));await b.close();})();
