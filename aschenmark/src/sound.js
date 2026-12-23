// Alle Klänge und die Musik werden live erzeugt (eigene Komposition, keine Audiodateien)
export function sound(){
 let ac,out,music,fxg,noise,next=0,beat=0,stepT=0,ambT=0,off=false;
 try{off=localStorage.getItem('aschenmark-stumm')=='1'}catch{}
 const R=Math.random;
 function init(){if(ac)return ac.resume();ac=new AudioContext();out=ac.createGain();out.gain.value=off?0:1;out.connect(ac.destination);
  const echo=ac.createDelay(),fb=ac.createGain();echo.delayTime.value=.33;fb.gain.value=.3;echo.connect(fb).connect(echo);echo.connect(out);
  music=ac.createGain();music.gain.value=.5;music.connect(out);music.connect(echo);fxg=ac.createGain();fxg.connect(out);
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;
  const w=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();w.buffer=noise;w.loop=true;f.type='lowpass';f.frequency.value=350;g.gain.value=.025;w.connect(f).connect(g).connect(out);w.start();next=ac.currentTime}
 for(const e of['pointerdown','keydown'])addEventListener(e,init,true);
 const env=(g,t,v,a,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
 function tone(f,d,type='sine',v=.1,o={}){if(!ac)return;const t=ac.currentTime+(o.at||0),s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);env(g,t,v,o.a||.01,d);s.connect(g).connect(o.bus||fxg);s.start(t);s.stop(t+d+(o.a||.01)+.05)}
 function hiss(d,freq,v,o={}){if(!ac)return;const t=ac.currentTime+(o.at||0),s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type=o.type||'bandpass';f.frequency.setValueAtTime(freq,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);env(g,t,v,o.a||.005,d);s.connect(f).connect(g).connect(fxg);s.start(t,R());s.stop(t+d+.3)}
 const S={
  swing(){hiss(.18,600,.25,{to:3000,a:.05})},
  hit(){hiss(.1,1800,.3);tone(130,.15,'triangle',.25,{to:50})},
  heavy(){hiss(.3,500,.4,{type:'lowpass'});tone(90,.4,'sawtooth',.2,{to:30})},
  cast(){hiss(.5,300,.3,{to:2500,a:.15});tone(200,.45,'sawtooth',.06,{to:700})},
  boom(){hiss(.7,900,.5,{type:'lowpass',to:80});tone(70,.6,'sine',.35,{to:25})},
  heal(){[523,659,784,1047].forEach((f,i)=>tone(f,.6,'sine',.09,{at:i*.09}))},
  whirl(){for(let i=0;i<3;i++)hiss(.25,500,.3,{at:i*.14,to:2500,a:.08})},
  hurt(){tone(180,.2,'square',.07,{to:80});hiss(.08,900,.2)},
  die(kind){const f={schleim:300,wolf:520,knochen:240,glut:110,boss:70}[kind]||200;tone(f,.5,'sawtooth',.1,{to:f*.3});hiss(.3,f*4,.15)},
  coin(){tone(1318,.1,'square',.04);tone(1760,.25,'square',.04,{at:.08})},
  level(){[392,523,659,784,1047].forEach((f,i)=>tone(f,.5,'triangle',.12,{at:i*.11}))},
  talk(){tone(330,.08,'triangle',.08);tone(440,.12,'triangle',.08,{at:.09})},
  land(){hiss(.12,280,.3,{type:'lowpass'});tone(85,.12,'sine',.18,{to:40})},
  jump(){tone(220,.15,'sine',.07,{to:440})},
  toggle(){off=!off;try{localStorage.setItem('aschenmark-stumm',off?'1':'0')}catch{}if(out)out.gain.value=off?0:1;return off},
  get off(){return off},
  // pro Bild: Musik, Schritte, Umgebung
  tick(dt,{walking,fighting,night,fire,water}){if(!ac||ac.state!='running')return;
   if(walking&&(stepT-=dt)<0){stepT=.31;hiss(.06,350+R()*200,.12,{type:'lowpass'})}
   if((ambT-=dt)<0){ambT=.4+R()*1.6;
    if(night)for(let i=0;i<4;i++)tone(4200+R()*200,.04,'sine',.012,{at:i*.07});
    else{const f=2000+R()*1800;for(let i=0;i<3;i++)tone(f,.09,'sine',.018,{at:i*.12,to:f*(R()+.7)})}
    if(fire)for(let i=0;i<6;i++)hiss(.03,1500+R()*2000,.1*fire,{at:R()});
    if(water)hiss(1.2,700,.08*water,{a:.5})}
   // Musik: ruhige Harfe und Flöte im Dorf, Trommeln im Kampf
   const len=fighting?.22:.42,scale=[0,2,3,5,7,8,10,12,14,15,17],roots=fighting?[0,0,-4,-2]:[0,-4,-7,-2],hz=n=>220*2**(n/12);
   if(next<ac.currentTime)next=ac.currentTime+.05;
   while(next<ac.currentTime+.25){const at=next-ac.currentTime,bar=beat>>3,root=roots[bar%4],i=beat%8,o={at,bus:music};
    if(i==0)for(const n of[0,7,12])tone(hz(root+n-12),len*7,'triangle',.035,{...o,a:.5});
    tone(hz(root+[0,7,12,15,19,15,12,7][i]),len*1.8,'triangle',.035,o);
    if(!fighting&&(i==0||i==3||i==6)&&bar%8>1)tone(hz(12+scale[(bar*5+i*3+(bar>>2))%scale.length]),len*2.5,'sine',.055,{...o,a:.08});
    if(fighting){if(i%2==0){tone(80,.18,'sine',.22,{...o,to:40})}else hiss(.07,2500,.07,{at});if(i%4==0)tone(hz(root-12),len*1.5,'sawtooth',.045,o)}
    beat++;next+=len}}};
 return S}
