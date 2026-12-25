/* ---------- Effekte: Muendungsfeuer, Geschosse, Explosionen ---------- */
const flashTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffffcc');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const puffTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<60;i++){const a=Math.random()*6.3,r=Math.random()*34,px=64+Math.cos(a)*r,py=64+Math.sin(a)*r,s=12+Math.random()*20,g=x.createRadialGradient(px,py,0,px,py,s);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(px-s,py-s,s*2,s*2)}return new T.CanvasTexture(c)})();
const WP={man:'rifle',mg:'mg',sniper:'snipe',heli:'mg',flak:'flak',mgt:'mg',flakt:'flak',destroyer:'flak',scout:'mg',tank:'cannon',heavy:'cannon',turret:'cannon',cruiser:'cannon',battleship:'cannon',rocket:'rocket',rockettank:'rocket',theli:'rocket',rockt:'rocket',msub:'rocket',sub:'torpedo',hunter:'torpedo',carrier:'jet'};
const lights=[0,1,2,3].map(()=>{const l=new T.PointLight(0xffa040,0,30,1.6);S.add(l);return l});let lightN=0;
function flashLight(x,y,z,p,dur){const l=lights[lightN++%lights.length];l.position.set(x,y,z);l.userData={p,dur,t:0}}
const boxGeo=new T.BoxGeometry(1,1,1),ringGeo=new T.RingGeometry(.92,1,48),discGeo=new T.PlaneGeometry(1,1);let efx=[];
function part(o){if(efx.length>[220,450,700][OPT.gfx])return;S.add(o.o);o.t=0;efx.push(o)}
function spr(tex,color,x,y,z,add){const s=new T.Sprite(new T.SpriteMaterial({map:tex,color,transparent:true,depthWrite:false,rotation:Math.random()*6,blending:add?T.AdditiveBlending:T.NormalBlending}));s.position.set(x,y,z);s.renderOrder=add?5:4;return s}
// Sprite: waechst von a nach b, Deckkraft faellt
function puffAt(tex,color,x,y,z,a,b,life,{add=0,vx=0,vy=0,vz=0,op=1,delay=0,drag=1.5}={}){const s=spr(tex,color,x,y,z,add);s.scale.setScalar(a);s.visible=!delay;part({o:s,life,delay,u(q,dt){s.visible=true;const k=Math.exp(-drag*dt);vx*=k;vz*=k;s.position.x+=vx*dt;s.position.y+=vy*dt;s.position.z+=vz*dt;s.scale.setScalar(a+(b-a)*(1-(1-q)**2));s.material.opacity=op*(1-q)**1.3}})}
function chip(x,y,z,color,size,vx,vy,vz,life,glow){const m=new T.Mesh(boxGeo,new T.MeshBasicMaterial({color,transparent:true,blending:glow?T.AdditiveBlending:T.NormalBlending}));m.position.set(x,y,z);m.scale.set(glow?size*5:size,size,size);
 part({o:m,life,u(q,dt){vy-=22*dt;m.position.x+=vx*dt;m.position.y+=vy*dt;m.position.z+=vz*dt;if(m.position.y<.1){m.position.y=.1;vx*=.5;vz*=.5;vy*=-.3}if(glow){m.rotation.y=Math.atan2(-vz,vx);m.rotation.z=Math.atan2(vy,Math.hypot(vx,vz))}else{m.rotation.x+=dt*9;m.rotation.z+=dt*7}m.material.opacity=1-q*q}})}
function flat(geo,o,x,y,z,a,b,life){const m=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,...o}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);const op=o.opacity??1;part({o:m,life,u(q){m.scale.setScalar(a+(b-a)*(1-(1-q)**3));m.material.opacity=op*(1-q**3)}})}
function sparks(x,y,z,n,v,color){for(let i=0;i<n;i++){const a=Math.random()*6.3;chip(x,y,z,color,.07,Math.cos(a)*v*Math.random(),Math.random()*v,Math.sin(a)*v*Math.random(),.25+Math.random()*.35,1)}}
function splash(x,z,s){for(let i=0;i<10*s;i++){const a=Math.random()*6.3,r=Math.random()*s*.7;puffAt(puffTex,0xeaf8ff,x+Math.cos(a)*r*.4,.3,z+Math.sin(a)*r*.4,s*.4,s*1.3,.7+Math.random()*.7,{vx:Math.cos(a)*r*2,vz:Math.sin(a)*r*2,vy:s*(1+Math.random()*2),op:.85})}flat(ringGeo,{color:0xdff4ff,opacity:.8},x,.05,z,s*.5,s*3.5,1.4);snd('splash',x,z,Math.min(1.3,s/2))}
// s: 1 Einschlag klein, 2 Granate, 3 Rakete, 5+ Gebaeude
function explode(x,y,z,s){if(y<3&&!dry(x,z,0))return splash(x,z,Math.min(4,s));
 flashLight(x,y+2,z,40+s*40,.35);puffAt(flashTex,0xfff0c0,x,y+.3,z,s*1.5,s*3.2,.16,{add:1});
 for(let i=0;i<5+s*3;i++){const a=Math.random()*6.3,r=Math.random()*s*.55,h=Math.random()*s*.5;puffAt(puffTex,[0xffd060,0xff8a20,0xff5010][i%3],x+Math.cos(a)*r*.5,y+h*.5,z+Math.sin(a)*r*.5,s*.45,s*1.4,.3+Math.random()*.35,{add:1,vx:Math.cos(a)*r*3,vz:Math.sin(a)*r*3,vy:1+h*2,drag:3})}
 for(let i=0;i<3+s*2;i++){const a=Math.random()*6.3,r=Math.random()*s*.5;puffAt(puffTex,[0x2a2724,0x454038,0x5c544a][i%3],x+Math.cos(a)*r,y+.4+Math.random()*s*.4,z+Math.sin(a)*r,s*.6,s*2.1,1.4+Math.random()*1.6,{vx:Math.cos(a)*r,vz:Math.sin(a)*r,vy:1.2+Math.random()*1.8,op:.75,delay:.08+Math.random()*.15})}
 sparks(x,y,z,4+s*4,6+s*3,0xffc050);if(s>1.5)for(let i=0;i<s*3;i++){const a=Math.random()*6.3,v=3+Math.random()*s*2.5;chip(x,y+.3,z,[0x2b2a27,0x57534a,0x1a1a1a][i%3],.12+Math.random()*.16,Math.cos(a)*v,5+Math.random()*8,Math.sin(a)*v,1+Math.random())}
 if(y<3){flat(ringGeo,{color:0xffe0a0,opacity:.3,blending:T.AdditiveBlending},x,.25,z,s*.4,s*3,.35);if(s>1.5)flat(discGeo,{map:flashTex,color:0x0c0a08,opacity:.75},x,.07,z,s*2.2,s*2.4,25)}
 snd(s>=5?'bigboom':s>=1.5?'boom':'hit',x,z,Math.min(1.4,.5+s*.15))}
function boom(x,z,s){const n=s>=5?4:1;explode(x,s<1?1:1.2,z,Math.max(.8,Math.min(5,s*.8)));for(let i=1;i<n;i++)setTimeout(()=>running&&explode(x+(Math.random()-.5)*s,1+Math.random()*2,z+(Math.random()-.5)*s,2.5),i*170+Math.random()*100)}
const aimY=t=>t.D.air?(t.m.position.y||5)+.8:t.D.sea?.8:t.D.inf?1.4:t.D.b?2.5:1.6;
function shoot(e,t){if(!e.D.dmg)return;e.recoil=1;const k=WP[e.type]||'cannon',dx=Math.cos(e.a),dz=-Math.sin(e.a),h=e.D.air?e.m.position.y+1:e.D.inf?1.7:e.D.b?2.6:e.D.sea?1.3:2.1,off=e.D.inf?1.1:e.D.sea?Math.min(5,e.D.r+1):3.2,mx=e.x+dx*off,mz=e.z+dz*off;
 const gun=k=='rifle'||k=='mg'||k=='snipe'||k=='flak',from=new T.Vector3(mx,h,mz),to=new T.Vector3(t.x,aimY(t),t.z),d=from.distanceTo(to);
 let m,speed,arc=0;
 if(gun){const big=k=='flak';speed=110;m=new T.Mesh(boxGeo,new T.MeshBasicMaterial({color:k=='snipe'?0xbfe8ff:0xffd060,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));m.scale.set(k=='snipe'?4:big?2.2:1.4,big?.13:.08,big?.13:.08);
  puffAt(flashTex,0xffd070,mx,h,mz,big?1.6:.8,big?2.2:1.2,.08,{add:1});puffAt(puffTex,0xb8b0a0,mx,h,mz,.3,1.3,.5,{vy:.6,op:.35})}
 else if(k=='cannon'){speed=65;m=new T.Mesh(ball,new T.MeshBasicMaterial({color:0xffd080}));m.scale.set(.55,.16,.16);const g=spr(flashTex,0xff9030,0,0,0,1);g.scale.set(2.2,6,1);m.add(g);
  flashLight(mx,h,mz,60,.15);puffAt(flashTex,0xffe8a0,mx+dx*.6,h,mz+dz*.6,2.4,3.8,.11,{add:1});for(let i=1;i<5;i++)puffAt(puffTex,0xff9a30,mx+dx*i*.55,h,mz+dz*i*.55,1.2-i*.18,2-i*.3,.13,{add:1});
  for(let i=0;i<7;i++){const a=e.a+(Math.random()-.5)*2;puffAt(puffTex,0xa8a096,mx,h,mz,.6,2.4,.8+Math.random()*.7,{vx:Math.cos(a)*(2+Math.random()*6),vz:-Math.sin(a)*(2+Math.random()*6),vy:.6,op:.5})}sparks(mx,h,mz,5,7,0xffd080)}
 else if(k=='torpedo'&&t.D.sea){speed=18;m=new T.Mesh(boxGeo,new T.MeshBasicMaterial({color:0x22282c}));m.scale.set(1.8,.25,.25);from.y=to.y=.15}
 else{speed=k=='jet'?30:34;arc=k=='jet'?0:Math.min(5,d*.14);m=new T.Group();const b=(sx,sy,sz,px,c)=>{const q=new T.Mesh(boxGeo,new T.MeshBasicMaterial({color:c}));q.scale.set(sx,sy,sz);q.position.x=px;m.add(q)};
  if(k=='jet'){from.y=7;b(2.2,.3,.34,0,0x9aa4ac);b(.6,.08,2,-.2,0x88929a);b(.35,.08,.9,-.95,0x88929a);b(.35,.55,.08,-.95,0x88929a)}else{b(1,.18,.18,0,0xd8d8d0);b(.3,.2,.2,.6,0xc03020);b(.25,.5,.06,-.45,0x555a60);b(.25,.06,.5,-.45,0x555a60)}
  const g=spr(flashTex,0xffa030,0,0,0,1);g.position.x=-1;g.scale.setScalar(1.8);m.add(g);flashLight(mx,h,mz,35,.2);for(let i=0;i<6;i++)puffAt(puffTex,0xc8c4bc,mx-dx*i*.4,h,mz-dz*i*.4,.7,2.2,1+Math.random(),{vy:.5,op:.55})}
 m.position.copy(from);S.add(m);fx.push({m,t,from,p:0,dur:d/speed+.02,dmg:e.D.dmg,by:e,k,arc,trail:0});
 snd(k=='torpedo'&&!t.D.sea?'rocket':k=='jet'?'rocket':k,e.x,e.z)}
function fly(f,dt){f.p+=dt/f.dur;const q=Math.min(1,f.p),to=new T.Vector3(f.t.x,f.k=='torpedo'&&f.t.D.sea?.15:aimY(f.t),f.t.z),pos=f.from.clone().lerp(to,q);pos.y+=Math.sin(q*Math.PI)*f.arc;
 const d=pos.clone().sub(f.m.position);if(d.lengthSq()>1e-6){f.m.rotation.order='YZX';f.m.rotation.y=Math.atan2(-d.z,d.x);f.m.rotation.z=Math.atan2(d.y,Math.hypot(d.x,d.z))}f.m.position.copy(pos);
 f.trail-=dt;if(f.trail<=0){f.trail=.025;if(f.k=='rocket'||f.k=='jet'||(f.k=='torpedo'&&!f.t.D.sea))puffAt(puffTex,0xd0ccc4,pos.x,pos.y,pos.z,.4,1.5,.8,{vy:.3,op:.5});else if(f.k=='torpedo')puffAt(puffTex,0xeaf8ff,pos.x,.1,pos.z,.4,1.4,.9,{op:.7})}
 if(q>=1){S.remove(f.m);fx.splice(fx.indexOf(f),1);const{x,y,z}=to;
  if(f.k=='rifle'||f.k=='mg'||f.k=='snipe'){sparks(x+(Math.random()-.5),y,z+(Math.random()-.5),3,5,0xffd070);if(!f.t.D.sea&&!f.t.D.air)puffAt(puffTex,0x9a8666,x+(Math.random()-.5)*1.5,.4,z+(Math.random()-.5)*1.5,.3,1.2,.45,{vy:1,op:.7})}
  else if(f.k=='flak'){puffAt(flashTex,0xffc060,x,y,z,1.2,2,.1,{add:1});puffAt(puffTex,0x3a3632,x,y,z,.6,1.8,.7,{op:.6});sparks(x,y,z,4,5,0xffc050)}
  else explode(x,y,z,f.k=='cannon'?(f.by.D.dmg>120?3.2:2):f.k=='jet'?3.5:3);
  hit(f.t,f.dmg,f.by)}}
function effects(dt){for(let i=efx.length;i--;){const p=efx[i];if(p.delay>0){p.delay-=dt;continue}p.t+=dt;const q=p.t/p.life;if(q>=1){S.remove(p.o);p.o.material.dispose();efx.splice(i,1)}else p.u(q,dt)}
 for(const l of lights){const u=l.userData;if(u.p){u.t+=dt;l.intensity=u.p*Math.max(0,1-u.t/u.dur)}}}
function clearEffects(){for(const p of efx)S.remove(p.o);efx=[];for(const l of lights)l.intensity=0,l.userData={}}

/* ---------- Geraeusche (im Programm erzeugt) ---------- */
let bus=null,noise=null,sndLast={};
function audio(){if(bus&&bus.ac==AC)return bus;const c=AC.createDynamicsCompressor(),out=AC.createGain(),rev=AC.createConvolver(),wet=AC.createGain(),len=AC.sampleRate*1.6|0,ir=AC.createBuffer(2,len,AC.sampleRate);
 for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)**3.5}rev.buffer=ir;wet.gain.value=.22;out.connect(c);out.connect(rev);rev.connect(wet).connect(c);const soft=AC.createBiquadFilter();soft.type='lowpass';soft.frequency.value=3200;soft.Q.value=.5;c.connect(soft).connect(AC.destination);
 noise=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return bus={ac:AC,out}}
function snd(kind,x,z,v=1){if(!soundOn||!AC||!OPT.vol)return;const t=AC.currentTime;if(t-(sndLast[kind]||0)<(kind=='rifle'||kind=='mg'?.07:.05))return;sndLast[kind]=t;
 const dist=Math.hypot(x-cx,z-cz),att=Math.max(0,1-dist/(zoom*1.8));if(!att)return;const{out}=audio(),g=AC.createGain(),pan=AC.createStereoPanner();g.gain.value=v*att*[0,.55,1][OPT.vol];pan.pan.value=Math.max(-.8,Math.min(.8,((x-z)-(cx-cz))/zoom));g.connect(pan).connect(out);
 const env=(vol,dur,at=0,rise=.002)=>{const e=AC.createGain();e.gain.setValueAtTime(.0001,t+at);e.gain.exponentialRampToValueAtTime(vol,t+at+rise);e.gain.exponentialRampToValueAtTime(.001,t+at+dur);e.connect(g);return e};
 const nz=(type,f0,f1,vol,dur,at=0,rise,Q=.7)=>{const s=AC.createBufferSource(),f=AC.createBiquadFilter();s.buffer=noise;s.playbackRate.value=.85+Math.random()*.3;f.type=type;f.Q.value=Q;f.frequency.setValueAtTime(f0,t+at);f.frequency.exponentialRampToValueAtTime(f1,t+at+dur);s.connect(f).connect(env(vol,dur,at,rise));s.start(t+at,Math.random()*.5);s.stop(t+at+dur)};
 const tone=(f0,f1,vol,dur,at=0)=>{const o=AC.createOscillator();o.frequency.setValueAtTime(f0,t+at);o.frequency.exponentialRampToValueAtTime(f1,t+at+dur);o.connect(env(vol,dur,at));o.start(t+at);o.stop(t+at+dur)};
 const crack=(n,span,vol)=>{for(let i=0;i<n;i++)nz('bandpass',600+Math.random()*3000,400,vol*Math.random(),.04,.05+Math.random()*span)};
 if(kind=='rifle'){nz('highpass',900,600,.5,.05);nz('lowpass',3000,300,.45,.18);tone(190,55,.35,.09)}
 else if(kind=='mg'){for(let i=0;i<3;i++){nz('lowpass',3500,400,.4,.09,i*.065);tone(150,50,.3,.07,i*.065)}}
 else if(kind=='snipe'){nz('highpass',1500,800,.7,.07);nz('lowpass',2500,150,.6,.7);tone(160,40,.5,.2)}
 else if(kind=='flak'){for(let i=0;i<2;i++){nz('lowpass',2200,200,.55,.16,i*.09);tone(120,45,.5,.12,i*.09)}}
 else if(kind=='cannon'){nz('highpass',1200,700,.6,.05);nz('lowpass',2200,80,1,.9);tone(110,28,1,.55)}
 else if(kind=='rocket'){nz('bandpass',350,2600,.6,.8,0,.12,1.2);nz('lowpass',900,200,.4,.5)}
 else if(kind=='torpedo'){nz('lowpass',500,90,.7,.7,0,.08);tone(80,35,.5,.5)}
 else if(kind=='hit'){nz('lowpass',1800,150,.5,.3);tone(120,45,.3,.15)}
 else if(kind=='splash'){nz('bandpass',1800,350,.7,1,0,.04,.6);nz('lowpass',600,100,.5,.4);tone(90,35,.3,.3)}
 else if(kind=='boom'){nz('lowpass',3000,70,1,1.3);tone(75,24,1,.8);crack(8,.5,.5)}
 else{nz('lowpass',2200,50,1.2,2.4);tone(60,20,1.2,1.5);nz('lowpass',900,60,.8,1.6,.25);crack(18,1.3,.7)}}

/* ---------- Klicks und Funksprueche ---------- */
function klick(kind){if(!soundOn||!AC||!OPT.vol)return;const{out}=audio(),t=AC.currentTime,v=[0,.7,1][OPT.vol];
 const hit=(at,type,f,Q,vol,dur)=>{const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noise;fl.type=type;fl.frequency.value=f;fl.Q.value=Q;g.gain.setValueAtTime(vol*v,t+at);g.gain.exponentialRampToValueAtTime(.001,t+at+dur);s.connect(fl).connect(g).connect(out);s.start(t+at,Math.random());s.stop(t+at+dur)};
 if(kind=='order'){[[262,0],[392,.09]].forEach(([f,at])=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;g.gain.setValueAtTime(.001,t+at);g.gain.exponentialRampToValueAtTime(.22*v,t+at+.02);g.gain.exponentialRampToValueAtTime(.001,t+at+.22);o.connect(g).connect(out);o.start(t+at);o.stop(t+at+.25)})}
 else if(kind=='building'){hit(0,'lowpass',420,1,.9,.16);hit(.005,'bandpass',800,4,.15,.09)}            // dumpfes Tor
 else if(kind=='place'){hit(0,'lowpass',300,1,1,.35);hit(.11,'lowpass',500,1,.6,.2);hit(.11,'bandpass',900,6,.2,.12)}
 else if(kind=='radio'){hit(0,'bandpass',900,1,.12,.06)}
 else{hit(0,'bandpass',1100,1.5,.25,.025);hit(.035,'lowpass',900,1,.35,.05)}}                       // Schalter
const LINES={
 inf:[['Bereit!','Zu Befehl!','Ja, Chef?','Ich höre!'],['Unterwegs!','Verstanden!','Wird gemacht!','Marsch, marsch!'],['Feuer frei!','Den knöpf ich mir vor!','Angriff!']],
 sniper:[['Alles im Visier.','Ziel suche ich.'],['Leise voran.','Neue Stellung.'],['Ziel erfasst.','Einer weniger.']],
 medic:[['Sanitäter hier!','Wer ist verletzt?'],['Ich komme!','Bin unterwegs!'],['Nur helfen, nicht schießen!']],
 tank:[['Panzer bereit!','Motor läuft!','Kommandant hört.'],['Rollen an!','Vorwärts!','Kurs gesetzt!'],['Ziel anvisiert!','Rohr frei!','Die machen wir platt!']],
 sea:[['Brücke hier.','Klar zum Auslaufen!','Kapitän hört.'],['Kurs liegt an.','Volle Kraft voraus!'],['Alle Mann auf Gefechtsstation!','Feuer eröffnen!']],
 air:[['Pilot hört.','Rotoren laufen!'],['Fliege Ziel an.','Bin in der Luft!'],['Beginne Angriffsflug!','Raketen scharf!']],
 harvester:[['Sammler bereit.','Was gibts?'],['Fahre los.','Schon unterwegs.'],['Ich bin doch kein Panzer!']]};
const EVENTS={attack:'Die Basis wird angegriffen!',enemy:'Feindlicher Angriff!',lostb:'Gebäude verloren.',lostu:'Einheit verloren.',money:'Nicht genug Geld.',nobuild:'Hier kann nicht gebaut werden.',need:'Voraussetzung fehlt.',ready:'Einheit bereit.',built:'Bau abgeschlossen.',win:'Sieg! Gut gemacht.',lose:'Niederlage.'};
let evNext=0;
function ansage(k){const d=VOICES['ev_'+k];if(!d||!soundOn||!AC||!OPT.vol)return;decode('ev_'+k,buf=>{const at=Math.max(AC.currentTime+.05,evNext);if(at>AC.currentTime+3)return;evNext=at+buf.duration+.15;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf;g.gain.value=[0,.8,1.3][OPT.vol];s.connect(g).connect(audio().out);s.start(at)})}
function decode(k,cb){if(clips[k])return cb(clips[k]);const bin=atob(VOICES[k].split(',')[1]),a=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)a[j]=bin.charCodeAt(j);AC.decodeAudioData(a.buffer).then(b=>cb(clips[k]=b),fail)}
let lastLine='',lastVoice=0,playing=null;const clips={};
// what: 0 ausgewaehlt, 1 Marsch, 2 Angriff
function voice(units,what){const e=units.find(u=>u.D.dmg)||units[0];if(!e||!soundOn||!OPT.vol||!AC||performance.now()-lastVoice<400)return;lastVoice=performance.now();
 const D=e.D,c=e.type=='harvester'?'harvester':e.type=='sniper'?'sniper':e.type=='medic'?'medic':D.inf?'inf':D.sea?'sea':D.air?'air':'tank';
  const l=LINES[c][what];let i=Math.random()*l.length|0;if(c+what+i==lastLine)i=(i+1)%l.length;lastLine=c+what+i;
 klick('radio');const k=c+'_'+what+'_'+i;if(playing){try{playing.stop()}catch(x){}}
 const play=buf=>{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf;g.gain.value=[0,.9,1.6][OPT.vol];s.connect(g).connect(audio().out);s.start(AC.currentTime+.08);playing=s};
 if(VOICES[k])decode(k,play)}
