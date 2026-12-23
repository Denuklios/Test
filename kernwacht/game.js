import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const $=i=>document.getElementById(i),V=(x,y,z)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a),S=4;
// # Wand  P Start  a Läufer  b Drohne  c Brocken  B Kernwächter  + Leben  m Munition  2 Schrot  3 Impuls
const MAPS=[{n:'Deck 1 · Frachtraum',c:'#38c8ff',m:[
'################','#P    #    a   #','#     #        #','#     #  ####  #','##  ###  #2    #','#        #  a  #','#  a     ####  #','#     ##       #','####  ##   b   #','#m    a    ##  #','#  ####    ##  #','#  #+   a      #','#  ####     a  #','#        #    m#','#   a    #  +  #','################']},
{n:'Deck 2 · Labore',c:'#7dff6a',m:[
'####################','#P  #    b    #   m#','#   #  ##  ## #  c #','#      ##  ## #    #','## ####        ## ##','#     #  a  a   #  #','# 3   #  ####   #  #','#     #  #++#      #','### ###  #  # ###  #','#    b      b   #  #','#  ##    ##     # b#','#  ##  c ##  a  #  #','#a     ##       ## #','#   m  ##   m      #','####################']},
{n:'Deck 3 · Reaktor',c:'#ff5a4a',m:[
'####################','#m       a        m#','#  ##   ####   ##  #','#  ##   #  #   ##  #','#     b      b     #','#+       B        +#','#    ##      ##    #','# c  ##      ##  c #','#                  #','###  ####  ####  ###','#+ m    a    a   m+#','#     ##    ##     #','#         P        #','####################']}];
const rn=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});rn.setPixelRatio(Math.min(devicePixelRatio,1.5));rn.toneMapping=T.ACESFilmicToneMapping;rn.toneMappingExposure=1.05;document.body.prepend(rn.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(75,1,.1,120);cam.rotation.order='YXZ';sc.add(cam);
const comp=new EffectComposer(rn),bloom=new UnrealBloomPass(new T.Vector2(innerWidth/2,innerHeight/2),.55,.45,.9);comp.addPass(new RenderPass(sc,cam));comp.addPass(bloom);comp.addPass(new OutputPass());
const size=()=>{rn.setSize(innerWidth,innerHeight);comp.setPixelRatio(rn.getPixelRatio());comp.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?90:72;cam.updateProjectionMatrix()};onresize=size;size();
const tex=(fn,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=c.height=256;fn(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t};
const noise=(g,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${a})`:`rgba(255,255,255,${a*.5})`;g.fillRect(rnd(0,256),rnd(0,256),rnd(1,4),rnd(1,3))}};
const wallTex=c=>tex(g=>{g.fillStyle='#4a5260';g.fillRect(0,0,256,256);for(const[x,y,w,h]of[[6,6,120,150],[130,6,120,150],[6,190,244,60]]){g.fillStyle='#596273';g.fillRect(x,y,w,h);g.fillStyle='#8e99aa';g.fillRect(x,y,w,4);g.fillStyle='#262b34';g.fillRect(x,y+h-4,w,4);for(const a of[8,w-12])for(const b of[8,h-12]){g.fillStyle='#2b303a';g.beginPath();g.arc(x+a+2,y+b+2,4,0,7);g.fill()}}g.fillStyle='#14171d';g.fillRect(0,162,256,22);g.fillStyle=c;g.shadowColor=c;g.shadowBlur=14;g.fillRect(0,170,256,6);g.fillRect(40,30,50,6);g.shadowBlur=0;noise(g,1500,.18)});
const floorTex=(rx,ry,base,line)=>tex(g=>{g.fillStyle=base;g.fillRect(0,0,256,256);g.strokeStyle=line;g.lineWidth=5;g.strokeRect(0,0,256,256);g.strokeRect(20,20,216,216);g.lineWidth=2;for(let i=40;i<220;i+=22){g.beginPath();g.moveTo(i,40);g.lineTo(i,216);g.stroke()}noise(g,2500,.2)},rx,ry);
function relief(t,k=2.2){const src=t.image,n=src.width,d=src.getContext('2d').getImageData(0,0,n,n).data,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),o=g.createImageData(n,n),h=(x,y)=>{const i=(((y+n)%n)*n+(x+n)%n)*4;return(d[i]+d[i+1]+d[i+2])/765};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const nx=(h(x-1,y)-h(x+1,y))*k,ny=(h(x,y+1)-h(x,y-1))*k,l=Math.hypot(nx,ny,1),i=(y*n+x)*4;o.data[i]=(nx/l+1)*127;o.data[i+1]=(ny/l+1)*127;o.data[i+2]=(1/l+1)*127;o.data[i+3]=255}g.putImageData(o,0,0);const r=new T.CanvasTexture(c);r.wrapS=r.wrapT=T.RepeatWrapping;r.repeat.copy(t.repeat);return r}
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,metalness:.55,roughness:.45,...o}),GL=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p&&p.add(o);return o},bx=(w,h,d)=>new T.BoxGeometry(w,h,d),cy=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n),sp=r=>new T.SphereGeometry(r,14,10);
let level,grid,world,foes=[],shots=[],items=[],fx=[],portal,state='menu',lvl=0,hp=100,armorFlash=0,weapon=0,have=[true,false,false],ammo=[0,24,90],score=0,cool=0,kick=0,bob=0,time=0;
const pos=V(0,1.6,0);let yaw=0,pitch=0;
const wallAt=(x,z)=>{const r=grid[Math.floor(z/S)];return !r||r[Math.floor(x/S)]=='#'||r[Math.floor(x/S)]==undefined};
const blocked=(x,z,r)=>solids.some(o=>Math.hypot(x-o[0],z-o[1])<o[2]+r*.6)||wallAt(x-r,z-r)||wallAt(x+r,z-r)||wallAt(x-r,z+r)||wallAt(x+r,z+r);
function move(p,dx,dz,r){if(!blocked(p.x+dx,p.z,r))p.x+=dx;if(!blocked(p.x,p.z+dz,r))p.z+=dz}
function sees(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.5);for(let i=1;i<n;i++)if(wallAt(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
// ---------- Ton ----------
let ac,noiseBuf;function audio(){if(ac){ac.resume();return}ac=new AudioContext();noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const h=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();h.type='sawtooth';h.frequency.value=48;f.type='lowpass';f.frequency.value=140;g.gain.value=.08;h.connect(f).connect(g).connect(ac.destination);h.start()}
function tone(f,to,d,v,type='square'){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)}
function boom(d,v,fq){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=noiseBuf;f.type='lowpass';f.frequency.setValueAtTime(fq,n);f.frequency.exponentialRampToValueAtTime(100,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(f).connect(g).connect(ac.destination);s.start();s.stop(n+d)}
// ---------- Roboter ----------
const KINDS={a:{hp:60,sp:3.2,dmg:8,rate:1.4,r:.6,pts:100,h:1.2},b:{hp:40,sp:4,dmg:6,rate:1.1,r:.6,pts:150,h:2.1},c:{hp:220,sp:1.8,dmg:18,rate:2,r:.9,pts:300,h:1.6},B:{hp:1100,sp:1.6,dmg:14,rate:.7,r:1.4,pts:2000,h:2.3}};
function robot(k){const g=new T.Group(),legs=[],rb=(w,h,d)=>new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.22),dark=M('#2a2e36',{metalness:.8,roughness:.35}),chrome=M('#c8ccd6',{metalness:.9,roughness:.2});
 if(k=='b'){const b=mesh(sp(.55),chrome,0,0,0,g);b.scale.y=.7;mesh(new T.TorusGeometry(.56,.05,8,32),dark,0,0,0,g).rotation.x=Math.PI/2;mesh(new T.TorusGeometry(.25,.06,8,24),dark,0,0,.47,g);mesh(sp(.17),GL('#ff3040'),0,0,.48,g);mesh(cy(.02,.02,.4,6),dark,0,.55,0,g);mesh(sp(.06),GL('#40f0ff'),0,.76,0,g);mesh(cy(.14,.05,.25),GL('#40b0ff'),0,-.45,0,g);
  for(const s of[-1,1]){mesh(rb(.65,.1,.2),dark,s*.75,0,0,g);mesh(new T.TorusGeometry(.4,.07,8,28),M('#ffb020'),s*1.18,0,0,g).rotation.x=Math.PI/2;mesh(cy(.08,.08,.18),dark,s*1.18,0,0,g);const r=mesh(bx(.74,.02,.07),M('#111318'),s*1.18,.08,0,g);mesh(bx(.07,.02,.74),r.material,0,0,0,r);legs.push(r);mesh(cy(.05,.07,.4,8),dark,s*.3,-.3,.3,g).rotation.x=Math.PI/2}}
 else{const col=M(k=='a'?'#d8862a':k=='c'?'#9a3a34':'#55407a',{roughness:.3});
  mesh(rb(.95,.75,.62),col,0,1.32,0,g);mesh(rb(.6,.32,.5),dark,0,.88,0,g);mesh(rb(.5,.14,.08),chrome,0,1.55,.31,g);mesh(new T.TorusGeometry(.17,.04,8,24),chrome,0,1.22,.31,g);mesh(sp(.13),GL(k=='B'?'#ff30ff':'#40f0ff'),0,1.22,.28,g);
  for(let i=0;i<4;i++)mesh(bx(.55,.04,.06),dark,0,1.14+i*.12,-.32,g);for(const s of[-1,1]){mesh(cy(.09,.09,.5),chrome,s*.25,1.45,-.4,g);mesh(cy(.06,.06,.08),GL('#ff8a30'),s*.25,1.18,-.4,g)}
  mesh(cy(.1,.12,.14),chrome,0,1.74,0,g);mesh(rb(.58,.4,.48),dark,0,1.99,0,g);mesh(rb(.64,.09,.52),col,0,2.21,0,g);mesh(bx(.44,.1,.04),GL('#ff3040'),0,2.01,.245,g);mesh(rb(.3,.08,.08),chrome,0,1.85,.23,g);
  for(const s of[-1,1])mesh(cy(.09,.09,.07),chrome,s*.32,1.98,0,g).rotation.z=Math.PI/2;mesh(cy(.015,.015,.35,6),dark,.2,2.42,0,g);mesh(sp(.045),GL('#ff3040'),.2,2.62,0,g);
  for(const s of[-1,1]){mesh(sp(.17),dark,s*.6,1.55,0,g);mesh(rb(.38,.22,.44),col,s*.66,1.7,0,g);mesh(cy(.07,.07,.45),chrome,s*.66,1.33,0,g);mesh(sp(.11),dark,s*.66,1.1,0,g);mesh(rb(.24,.24,.52),col,s*.66,1.03,.22,g);
   for(const y of[-.06,.06]){const gun=mesh(cy(.045,.045,.34),dark,s*.66,1.03+y,.6,g);gun.rotation.x=Math.PI/2}mesh(sp(.05),GL('#ffb020'),s*.66,1.03,.75,g);mesh(cy(.025,.025,.5,6),M('#111'),s*.45,1.2,-.2,g).rotation.z=s*.6;
   const leg=new T.Group();leg.position.set(s*.25,.85,0);g.add(leg);mesh(sp(.14),dark,0,0,0,leg);mesh(rb(.22,.42,.24),col,0,-.23,0,leg);mesh(sp(.11),chrome,0,-.47,.02,leg);mesh(cy(.07,.07,.36),dark,0,-.63,.02,leg);mesh(cy(.03,.03,.34,6),chrome,0,-.62,-.12,leg);mesh(rb(.34,.14,.48),col,0,-.81,.08,leg);mesh(bx(.3,.03,.44),dark,0,-.875,.08,leg);legs.push(leg)}
  if(k=='c')g.scale.setScalar(1.35);if(k=='B'){g.scale.setScalar(1.55);for(const s of[-1,1]){mesh(cy(0,.15,.6,4),M('#ffd040'),s*.45,2.55,0,g).rotation.z=-s*.35;mesh(rb(.3,.4,.6),dark,s*.95,1.9,-.1,g);mesh(cy(.1,.1,.1),GL('#ff30ff'),s*.95,1.9,.23,g).rotation.x=Math.PI/2}}}
 const bar=new T.Sprite(new T.SpriteMaterial({color:'#ff4040'}));bar.position.y=k=='b'?1:2.85;bar.visible=false;g.add(bar);g.userData.bar=bar;
 g.userData.legs=legs;return g}
let solids=[],fans=[],steam=[],dust,cores=[];
const glowTex=tex(g=>{const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'#fff');r.addColorStop(.3,'#fff8');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,256,256)});
const glow=(c,s,p,x,y,z,o=.8)=>{const q=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));q.scale.set(s,s,1);q.position.set(x,y,z);p.add(q);return q};
const screens=()=>[0,1,2].map(k=>tex(g=>{g.fillStyle='#041014';g.fillRect(0,0,256,256);g.fillStyle=g.strokeStyle=['#40f0ff','#7dff6a','#ffb020'][k];g.lineWidth=3;g.font='bold 22px monospace';for(let i=0;i<5;i++)g.fillText(['KERN','TEMP','O2','DECK','ROBO','NETZ'][(i+k*2)%6]+' '+(rnd(10,99)|0),14,34+i*28);g.beginPath();for(let x=10;x<246;x+=8)g.lineTo(x,200+Math.sin(x*.07+k)*18+rnd(-10,10));g.stroke();g.strokeRect(6,6,244,244)}));
const space=tex(g=>{g.fillStyle='#02030a';g.fillRect(0,0,256,256);for(let i=0;i<260;i++){g.fillStyle=`rgba(255,255,255,${rnd(.2,1)})`;g.fillRect(rnd(0,256),rnd(0,256),rnd(1,2.5),rnd(1,2.5))}const r=g.createRadialGradient(70,210,20,90,220,130);r.addColorStop(0,'#7ab8ff');r.addColorStop(.6,'#24508a');r.addColorStop(.62,'#24508a00');g.fillStyle=r;g.fillRect(0,0,256,256)});
function decorate(){let parts=[];solids=[];fans=[];steam=[];cores=[];const CC=new T.Color(),sm=screens().map(t=>GL('#ffffff')).map((m,i)=>m),tx=screens();sm.forEach((m,i)=>m.map=tx[i]);
 const put=(g,c,x,y,z,ry=0,rx=0,rz=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(1,1,1)));CC.set(c);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([CC.r,CC.g,CC.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)};
 let seed=7+lvl*91;const R=()=>(seed=seed*16807%2147483647)/2147483647,accent=level.c;
 grid.forEach((row,j)=>row.forEach((c,i)=>{if(c=='#')return;const cx=i*S+S/2,cz=j*S+S/2,near=[[0,-1],[1,0],[0,1],[-1,0]].filter(([a,b])=>grid[j+b]?.[i+a]=='#');
  // Deckenträger und Leitungen
  if(i%2==0){put(bx(.28,.22,S),'#3a404c',cx-S/2,3.87,cz);put(cy(.05,.05,S,6),'#1a1c22',cx-S/2+.35,3.85,cz,0,Math.PI/2)}
  if(j%3==0)put(cy(.14,.14,S,10),'#8a5a32',cx,3.7,cz+1.3,0,0,Math.PI/2);
  for(const[a,b]of near){const ry=Math.atan2(-a,-b),at=(u,y,d)=>[cx+a*(S/2-d)+Math.cos(ry)*u,y,cz+b*(S/2-d)-Math.sin(ry)*u],P=(g,col,u,y,d,rx=0,rz=0)=>put(g,col,...at(u,y,d),ry,rx,rz),r=R();
   P(bx(.22,4,.14),'#2c313c',-S/2+.11,2,.07);P(bx(S,.16,.1),'#232832',0,.08,.05);P(bx(S,.1,.12),'#2c313c',0,3.62,.06);
   for(const[y,rad,col]of[[3.35,.1,'#6b7486'],[3.12,.06,'#b8862a']]){P(cy(rad,rad,S,8),col,0,y,.18,0,Math.PI/2);P(cy(rad*1.4,rad*1.4,.12,8),'#2a2e38',rnd(-1.5,1.5),y,.18,0,Math.PI/2)}
   if(r<.14){const m=mesh(new T.PlaneGeometry(1.15,.8),sm[R()*3|0],...at(0,1.95,.2),world);m.rotation.y=ry;P(bx(1.35,1,.14),'#14171e',0,1.95,.1);P(bx(1.4,.12,.55),'#424a5a',0,1.1,.3,.25);for(let k=0;k<7;k++)P(bx(.09,.05,.09),['#ff5040','#40f0a0','#ffd040','#40b0ff'][k%4],-.5+k*.16,1.19,.38)}
   else if(r<.24){const m=mesh(new T.PlaneGeometry(2.4,1.3),GL('#cfd8ff'),...at(0,2.15,.03),world);m.rotation.y=ry;m.material.map=space;for(const u of[-1.28,0,1.28])P(bx(.14,1.55,.18),'#525a6a',u,2.15,.09);for(const y of[1.43,2.87])P(bx(2.7,.14,.18),'#525a6a',0,y,.09)}
   else if(r<.33){P(new T.TorusGeometry(.62,.09,8,24),'#525a6a',0,2.2,.14);P(new T.CircleGeometry(.6,24),'#07080b',0,2.2,.05);const f=new T.Group();f.position.set(...at(0,2.2,.11));f.rotation.y=ry;world.add(f);const rot=new T.Group();f.add(rot);for(let k=0;k<5;k++){const bl=mesh(bx(.5,.16,.02),M('#7a8394'),Math.cos(k*1.257)*.28,Math.sin(k*1.257)*.28,0,rot);bl.rotation.z=k*1.257+.35}mesh(sp(.1),M('#222'),0,0,.03,rot);fans.push(rot)}
   else if(r<.43){for(const u of[-.9,-.3,.4]){const h=rnd(1.2,2.4);P(cy(.09,.09,h,8),'#6b7486',u,h/2,.2);P(new T.TorusGeometry(.16,.035,6,14),'#d8323f',u,h*.7,.32);P(sp(.13),'#6b7486',u,h,.2)}steam.push(at(.4,.5,.4))}
   else if(r<.5){P(bx(1.3,1.9,.25),'#343b48',0,1.25,.13);for(let k=0;k<8;k++)P(bx(1,.06,.06),'#11131a',0,.6+k*.18,.27);P(bx(.3,.12,.05),accent,0,2.35,.27)}
   else if(r<.57){for(let k=0;k<8;k++)P(bx(.2,.55,.04),k%2?'#e8b820':'#17181c',-1.05+k*.3,.75,.04,0,.5);const m=mesh(bx(.9,.07,.06),GL(accent),...at(0,2.55,.08),world);m.rotation.y=ry}
  }
  // Kisten und Fässer in Ecken
  if(near.length>=2&&c==' '&&R()<.75){const[a,b]=near[0],[d,e]=near[1];if(a*d+b*e==0){const x=cx+(a+d)*1.35,z=cz+(b+e)*1.35;if(R()<.5){put(new RoundedBoxGeometry(1,1,1,2,.06),'#6a5a3a',x,.5,z,R()*.4);put(bx(1.03,.1,1.03),'#2a2e38',x,.5,z,R()*.4);if(R()<.6)put(new RoundedBoxGeometry(.65,.65,.65,2,.05),'#4a6a52',x,1.33,z,R())}else{for(const[u,v]of[[0,0],[-a*.75-d*.05,-b*.75-e*.05]]){put(cy(.36,.36,1.1,14),'#8a3a2a',x+u,.55,z+v);for(const y of[.2,.55,.9])put(new T.TorusGeometry(.37,.028,6,18),'#2a2e38',x+u,y,z+v,0,Math.PI/2);put(cy(.22,.22,.03,12),accent,x+u,1.11,z+v)}}solids.push([x,z,.6])}}
  // Bodengitter mit Licht
  if((i*7+j*3)%11==0){const m=mesh(bx(1.6,.02,1.6),GL(accent),cx,.005,cz,world);m.material.color.multiplyScalar(.28);for(let k=0;k<7;k++)put(bx(.09,.06,1.7),'#2a2f3a',cx-.72+k*.24,.035,cz)}
 }));
 const all=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.42}));world.add(all);
 // Reaktorkern im letzten Deck
 if(lvl==2){const x=grid[0].length*S/2,z=7*S;const core=mesh(new T.IcosahedronGeometry(.45,1),GL('#ff7a50'),x,3.2,z,world);for(const k of[.8,1.05]){const r=mesh(new T.TorusGeometry(k,.05,8,40),M('#c8ccd6'),0,0,0,core);cores.push(r)}glow('#ff5030',4,core,0,0,0,.6);cores.push(core)}
 // Staub
 const n=500,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([rnd(0,grid[0].length*S),rnd(.2,3.8),rnd(0,grid.length*S)],i*3);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));dust=new T.Points(g,new T.PointsMaterial({color:'#aac4e8',size:.035,transparent:true,opacity:.6}));world.add(dust)}
function load(n){if(world){sc.remove(world)}world=new T.Group();sc.add(world);level=MAPS[n];grid=level.m.map(r=>[...r]);foes=[];shots=[];items=[];fx=[];portal=null;
 const W=grid[0].length,H=grid.length;sc.background=new T.Color('#07080c');sc.fog=new T.Fog('#07080c',20,62);
 world.add(new T.HemisphereLight('#dfe6ff','#4a3a34',2.1));
 const walls=[];grid.forEach((r,j)=>r.forEach((c,i)=>{if(c=='#'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>grid[j+b]?.[i+a]&&grid[j+b][i+a]!='#'))walls.push([i,j])}));
 const wt=wallTex(level.c),wi=new T.InstancedMesh(bx(S,4,S),new T.MeshStandardMaterial({map:wt,normalMap:relief(wt),metalness:.45,roughness:.5,emissiveMap:wt,emissive:'#ffffff',emissiveIntensity:.14}),walls.length),m=new T.Matrix4();walls.forEach(([i,j],k)=>wi.setMatrixAt(k,m.makeTranslation(i*S+S/2,2,j*S+S/2)));world.add(wi);
 for(const[y,rx,t,l]of[[0,1,'#2b2f38','#454c59'],[4,-1,'#181b22','#2a2f3a']]){const p=mesh(new T.PlaneGeometry(W*S,H*S),(ft=>new T.MeshStandardMaterial({map:ft,normalMap:relief(ft,3),roughness:.42,metalness:.55}))(floorTex(W,H,t,l)),W*S/2,y,H*S/2,world);p.rotation.x=-rx*Math.PI/2}
 let lights=0;grid.forEach((r,j)=>r.forEach((c,i)=>{const x=i*S+S/2,z=j*S+S/2;if(c!='#'&&i%3==1&&j%3==1){mesh(bx(1.6,.08,.5),GL('#dfefff'),x,3.96,z,world);if(lights<8&&(i+j)%2==0){lights++;const L=new T.PointLight(level.c,20,18,1.5);L.position.set(x,3.4,z);world.add(L)}}
  if(c=='P'){pos.set(x,1.6,z);yaw=[[0,-1],[0,1],[-1,0],[1,0]].map(([a,b])=>{let d=0;while(grid[j+b*(d+1)]?.[i+a*(d+1)]!='#'&&d<20)d++;return[d,Math.atan2(-a,-b)]}).sort((a,b)=>b[0]-a[0])[0][1];pitch=0}
  if(KINDS[c]){const K=KINDS[c],o=robot(c);o.position.set(x,c=='b'?2.1:0,z);world.add(o);foes.push({k:c,...K,hp:K.hp,max:K.hp,o,p:o.position,cd:rnd(.5,2),awake:false,flash:0,side:1,t:rnd(0,9)})}
  if('+m23'.includes(c)&&c!=' ')addItem(c,x,z)}));
 decorate();$('name').textContent=level.n}
function addItem(c,x,z){const g=new T.Group();g.position.set(x,.8,z);if(c=='+'){mesh(bx(.6,.6,.6),M('#eeeeee'),0,0,0,g);mesh(bx(.46,.14,.64),GL('#ff3040'),0,0,0,g);mesh(bx(.14,.46,.66),GL('#ff3040'),0,0,0,g)}else if(c=='m'){mesh(bx(.7,.45,.45),M('#3a6a3a'),0,0,0,g);for(const s of[-.2,0,.2])mesh(cy(.07,.07,.5),GL('#ffd040'),s,.05,0,g)}else{mesh(bx(.2,.25,1),M('#c8ccd6'),0,0,0,g);mesh(cy(.1,.1,.9),GL(c=='2'?'#ffb020':'#40f0ff'),0,.1,.1,g).rotation.x=Math.PI/2}
 const r=mesh(new T.TorusGeometry(.7,.03,6,24),GL('#ffd040'),0,-.6,0,g);r.rotation.x=Math.PI/2;glow('#ffd040',2.2,g,0,0,0,.35);world.add(g);items.push({c,g})}
// ---------- Waffen ----------
const WEAP=[{n:'Blaster',cd:.28,dmg:22,pel:1,spread:.004,c:'#40f0ff'},{n:'Schrot',cd:.75,dmg:14,pel:9,spread:.075,c:'#ffb020'},{n:'Impuls',cd:.09,dmg:13,pel:1,spread:.025,c:'#ff50d0'}];
const gun=new T.Group();cam.add(gun);const gl_=new T.PointLight('#aaccff',.5,2);gl_.position.set(-.3,.3,.2);gun.add(gl_);let flash;
function viewmodel(){for(const c of[...gun.children])if(!c.isLight)gun.remove(c);const d=M('#2a2e38'),l=M('#9aa4b8'),g=GL(WEAP[weapon].c);
 mesh(bx(.11,.2,.14),M('#1a1c22'),0,-.14,.08,gun).rotation.x=.3;mesh(new RoundedBoxGeometry(.14,.13,.4,3,.03),d,0,0,0,gun);const skin=M('#3a4250',{metalness:.2,roughness:.7}),pl=M('#5a667c',{metalness:.3,roughness:.6});mesh(new RoundedBoxGeometry(.13,.11,.16,3,.04),skin,.015,-.2,.12,gun);mesh(new RoundedBoxGeometry(.16,.15,.45,3,.05),pl,.07,-.33,.36,gun).rotation.set(.45,.3,0);mesh(new RoundedBoxGeometry(.12,.09,.12,3,.03),skin,-.06,-.1,-.16,gun);mesh(new RoundedBoxGeometry(.13,.12,.4,3,.045),pl,-.22,-.24,.05,gun).rotation.set(.35,-.75,0);
 mesh(new RoundedBoxGeometry(.07,.04,.09,2,.01),d,0,.115,.1,gun);mesh(bx(.05,.025,.005),g,0,.12,.147,gun);mesh(bx(.012,.05,.012),l,0,.11,-.17,gun);for(const x of[-.075,.075]){mesh(cy(.012,.012,.3,8),l,x,.035,-.06,gun).rotation.x=Math.PI/2;for(let k=0;k<5;k++)mesh(bx(.012,.05,.018),d,x,-.035,-.12+k*.05,gun)}mesh(bx(.15,.03,.3),l,0,.08,.02,gun);mesh(bx(.16,.12,.14),M('#c87020'),0,-.16,.12,gun);
 const barrels=weapon==1?[-.04,.04]:weapon==2?[-.035,0,.035]:[0];for(const x of barrels){mesh(cy(.028,.032,.34),l,x,.02,-.34,gun).rotation.x=Math.PI/2;mesh(new T.TorusGeometry(.033,.008,6,12),g,x,.02,-.51,gun)}for(const z of[-.02,.05,.12])mesh(bx(.147,.022,.03),g,0,-.01,z,gun);
 flash=mesh(new T.OctahedronGeometry(.09),g,0,.02,-.58,gun);flash.visible=false;
 $('weap').textContent=WEAP[weapon].n+(weapon?' '+ammo[weapon]:' ∞')}
function sparks(p,c,n,sz=.1){for(let i=0;i<n;i++){const o=mesh(bx(sz,sz,sz),GL(c),p.x,p.y,p.z,world);fx.push({o,v:V(rnd(-4,4),rnd(-1,6),rnd(-4,4)),t:rnd(.25,.7),g:12})}}
function fire(){if(cool>0||state!='run')return;const w=WEAP[weapon];if(weapon&&ammo[weapon]<=0){tone(200,150,.1,.1);weapon=0;viewmodel();return}cool=w.cd;kick=1;if(weapon)ammo[weapon]--;viewmodel();flash.visible=true;flash.rotation.z=rnd(0,3);
 if(weapon==1){boom(.35,.5,2500);tone(120,40,.25,.2)}else if(weapon==2)tone(900,300,.07,.08,'sawtooth');else{tone(720,120,.16,.12);boom(.08,.15,4000)}
 const dir=V(0,0,-1).applyEuler(cam.rotation);
 // Zielhilfe auf dem Handy
 if(touch){let best=.11,aim;for(const f of foes){const c=f.p.clone().setY(f.h),d=c.clone().sub(pos).normalize(),a=d.angleTo(dir);if(a<best&&sees(pos,f.p)){best=a;aim=d}}if(aim)dir.copy(aim)}
 for(let n=0;n<w.pel;n++){const d=dir.clone().add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(w.spread)).normalize();let hit=null,q=pos.clone(),t=0;
  for(;t<50;t+=.25){q.copy(pos).addScaledVector(d,t);if(q.y<0||q.y>4||wallAt(q.x,q.z))break;hit=foes.find(f=>Math.hypot(q.x-f.p.x,q.z-f.p.z)<f.r*1.1&&Math.abs(q.y-f.h)<f.r*1.7);if(hit)break}
  const from=V(.25,-.22,-.8).applyMatrix4(cam.matrixWorld),len=from.distanceTo(q),beam=mesh(cy(.012,.012,len,5),GL(w.c),0,0,0,world);beam.position.copy(from).lerp(q,.5);beam.quaternion.setFromUnitVectors(V(0,1,0),q.clone().sub(from).normalize());fx.push({o:beam,v:V(0,0,0),t:.05,g:0});
  if(hit){hit.hp-=w.dmg;hit.flash=.08;hit.awake=true;sparks(q,'#ffd060',3,.07);$('cross').className='hit';setTimeout(()=>$('cross').className='',90);if(hit.hp<=0)kill(hit)}else if(t<50)sparks(q,w.c,2,.05)}}
function kill(f){const i=foes.indexOf(f);if(i<0)return;foes.splice(i,1);world.remove(f.o);const c=f.p.clone().setY(f.h);sparks(c,'#ff8a20',18,.18);{const q=glow('#ffb050',1,world,c.x,c.y,c.z,1);fx.push({o:q,v:V(0,0,0),t:.35,g:0,grow:16});const r=mesh(new T.TorusGeometry(.4,.05,6,28),GL('#ffd080'),c.x,.1,c.z,world);r.rotation.x=Math.PI/2;fx.push({o:r,v:V(0,0,0),t:.4,g:0,grow:9});const d=mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.5,depthWrite:false}),c.x,.012+Math.random()*.008,c.z,world);d.rotation.x=-Math.PI/2}sparks(c,'#8a8f9a',14,.22);boom(.6,.6,1400);score+=f.pts;if(Math.random()<.35)addItem(Math.random()<.5?'+':'m',f.p.x,f.p.z);
 if(!foes.length){portal=mesh(new T.TorusGeometry(1.2,.18,10,40),GL('#60ff90'),f.p.x,1.5,f.p.z,world);toast('Deck gesäubert – durch das grüne Portal!');tone(300,900,.6,.15,'triangle')}}
function hurt(d){if(state!='run')return;hp-=d;armorFlash=.35;tone(160,60,.18,.2,'sawtooth');if(hp<=0){hp=0;end('Ausgefallen','Nochmal dieses Deck')}}
function end(title,btn,win){state=win?'win':'dead';document.exitPointerLock?.();$('menu').style.display='flex';$('title').textContent=title;$('info').textContent=`Punkte: ${score}`;$('start').textContent=btn}
let tt;function toast(s){const e=$('toast');e.textContent=s;e.style.opacity=1;clearTimeout(tt);tt=setTimeout(()=>e.style.opacity=0,2600)}
function begin(){audio();if(state=='win'){if(lvl==MAPS.length-1){lvl=0;score=0;have=[true,false,false];ammo=[0,24,90];weapon=0}else lvl++}if(state!='pause'){if(state=='dead'){ammo[1]=Math.max(ammo[1],24);ammo[2]=Math.max(ammo[2],90)}hp=100;load(lvl);viewmodel();toast(level.n+' – alle Roboter abschalten')}state='run';$('menu').style.display='none';if(!touch)rn.domElement.requestPointerLock?.()}
$('start').onclick=begin;
// ---------- Steuerung ----------
const keys={},touch=matchMedia('(pointer:coarse)').matches;let firing=false,stick=null,look=null,mx=0,my=0;
onkeydown=e=>{keys[e.code]=true;const n={Digit1:0,Digit2:1,Digit3:2}[e.code];if(n!=null&&have[n]){weapon=n;viewmodel()}if(e.code=='Space')firing=true};onkeyup=e=>{keys[e.code]=false;if(e.code=='Space')firing=false};
onmousemove=e=>{if(document.pointerLockElement){yaw-=e.movementX*.0024;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.0024))}};
onmousedown=e=>{if(state=='run'&&!touch){if(!document.pointerLockElement)rn.domElement.requestPointerLock?.();if(e.button==0)firing=true}};onmouseup=()=>{if(!touch)firing=false};
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&state=='run'&&!touch){state='pause';$('menu').style.display='flex';$('title').textContent='PAUSE';$('info').textContent='';$('start').textContent='Weiter'}});
const cv=rn.domElement;
cv.onpointerdown=e=>{if(!touch)return;cv.setPointerCapture(e.pointerId);if(e.clientX<innerWidth/2&&!stick){stick={id:e.pointerId,x:e.clientX,y:e.clientY};$('stick').style.cssText=`display:block;left:${e.clientX-55}px;top:${e.clientY-55}px`}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY}};
cv.onpointermove=e=>{if(stick?.id==e.pointerId){const dx=e.clientX-stick.x,dy=e.clientY-stick.y,l=Math.max(50,Math.hypot(dx,dy));mx=dx/l;my=dy/l;$('knob').style.transform=`translate(${mx*40}px,${my*40}px)`}else if(look?.id==e.pointerId){yaw-=(e.clientX-look.x)*.0065;pitch=Math.max(-1,Math.min(1,pitch-(e.clientY-look.y)*.005));look.x=e.clientX;look.y=e.clientY}};
cv.onpointerup=cv.onpointercancel=e=>{if(stick?.id==e.pointerId){stick=null;mx=my=0;$('stick').style.display='none';$('knob').style.transform=''}if(look?.id==e.pointerId)look=null};
let fl=null;const fb=$('fire');fb.onpointerdown=e=>{e.preventDefault();fb.setPointerCapture(e.pointerId);firing=true;fl={x:e.clientX,y:e.clientY}};fb.onpointermove=e=>{if(!fl)return;yaw-=(e.clientX-fl.x)*.0065;pitch=Math.max(-1,Math.min(1,pitch-(e.clientY-fl.y)*.005));fl={x:e.clientX,y:e.clientY}};fb.onpointerup=fb.onpointercancel=()=>{firing=false;fl=null};
$('weap').onpointerdown=e=>{e.preventDefault();do weapon=(weapon+1)%3;while(!have[weapon]);viewmodel()};
// ---------- Ablauf ----------
function step(dt){time+=dt;cool-=dt;kick=Math.max(0,kick-dt*7);armorFlash=Math.max(0,armorFlash-dt);if(flash&&kick<.6)flash.visible=false;
 let f=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+my,s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+mx;if(keys.ArrowLeft)yaw+=2.4*dt;if(keys.ArrowRight)yaw-=2.4*dt;
 const l=Math.max(1,Math.hypot(f,s)),sp_=(keys.ShiftLeft?8.5:6)*dt;if(f||s){move(pos,(s*Math.cos(yaw)+f*Math.sin(yaw))/l*sp_,(-s*Math.sin(yaw)+f*Math.cos(yaw))/l*sp_,.6);bob+=dt*10}
 cam.position.copy(pos).y+=Math.sin(bob)*.06;cam.rotation.set(pitch,yaw,0);gun.position.set(Math.min(.27,cam.aspect*.17)+Math.sin(bob*.5)*.012,-.24+Math.abs(Math.cos(bob*.5))*.012,-.55+kick*.09);gun.rotation.set(kick*.14,.04,0);cam.updateMatrixWorld();
 if(firing)fire();
 for(const f of fans)f.rotation.z+=dt*6;cores.forEach((c,i)=>{c.rotation.x+=dt*(i+1)*.7;c.rotation.y+=dt*(2-i*.5)});if(dust)dust.position.y=Math.sin(time*.3)*.25;
 for(const q of steam)if(Math.random()<dt*2&&Math.hypot(q[0]-pos.x,q[2]-pos.z)<24){const o=glow('#8a96aa',.3,world,q[0],q[1],q[2],.22);fx.push({o,v:V(rnd(-.2,.2),1,rnd(-.2,.2)),t:1.2,g:0,grow:.9,smoke:1})}
 for(const e of foes){e.t+=dt;e.flash-=dt;const dx=pos.x-e.p.x,dz=pos.z-e.p.z,d=Math.hypot(dx,dz),see=d<30&&sees(e.p,pos);if(see&&d<24)e.awake=true;e.o.visible=!(e.flash>0&&e.flash%.04>.02);const bar=e.o.userData.bar;bar.visible=e.hp<e.max;bar.scale.set(.9*e.hp/e.max,.07,1);
  if(!e.awake){e.o.rotation.y+=dt*.4;continue}e.o.rotation.y=Math.atan2(dx,dz);if(see)e.last={x:pos.x,z:pos.z};const tx=e.last?.x??e.p.x,tz=e.last?.z??e.p.z,ld=Math.hypot(tx-e.p.x,tz-e.p.z);
  let vx=0,vz=0;if(!see&&ld>.5){vx=(tx-e.p.x)/ld;vz=(tz-e.p.z)/ld}else if(see){const want=e.k=='b'?9:e.k=='c'?3:7;if(d>want){vx=dx/d;vz=dz/d}if(Math.random()<dt*.6)e.side*=-1;vx+=dz/d*e.side*.7;vz-=dx/d*e.side*.7}
  const ox=e.p.x,oz=e.p.z;move(e.p,vx*e.sp*dt,vz*e.sp*dt,e.r*.8);if(Math.hypot(e.p.x-ox,e.p.z-oz)<e.sp*dt*.3)e.side*=-1;
  if(e.k=='b'){e.p.y=2.1+Math.sin(e.t*3)*.3;e.o.userData.legs.forEach(r=>r.rotation.y+=dt*30)}else e.o.userData.legs.forEach((g,i)=>g.rotation.x=vx||vz?Math.sin(e.t*8+i*Math.PI)*.6:0);
  e.cd-=dt;if(e.cd<0&&see){e.cd=e.rate*rnd(.8,1.3);const n=e.k=='B'?5:1;for(let i=0;i<n;i++){const from=e.p.clone().setY(e.h),dir=pos.clone().sub(from).normalize().applyAxisAngle(V(0,1,0),(i-(n-1)/2)*.16);const o=mesh(sp(e.k=='c'?.3:.18),GL(e.k=='B'?'#ff40ff':'#ff5030'),from.x,from.y,from.z,world);glow(e.k=='B'?'#ff40ff':'#ff5030',1.3,o,0,0,0);shots.push({o,v:dir.multiplyScalar(e.k=='c'?11:14),dmg:e.dmg})}tone(400,90,.2,.07*Math.max(.2,1-d/30))}}
 shots=shots.filter(b=>{b.o.position.addScaledVector(b.v,dt);const p=b.o.position;if(wallAt(p.x,p.z)||p.y<0||p.y>4){world.remove(b.o);return false}if(Math.hypot(p.x-pos.x,p.y-1.3,p.z-pos.z)<.75){hurt(b.dmg);world.remove(b.o);return false}return true});
 items=items.filter(it=>{it.g.rotation.y+=dt*2;it.g.position.y=.8+Math.sin(time*3+it.g.position.x)*.12;if(Math.hypot(it.g.position.x-pos.x,it.g.position.z-pos.z)>1.3)return true;
  if(it.c=='+'){if(hp>=100)return true;hp=Math.min(100,hp+30);toast('+30 Leben')}else if(it.c=='m'){ammo[1]+=10;ammo[2]+=50;toast('Munition')}else{const n=+it.c-1;have[n]=true;weapon=n;ammo[n]+=n==1?14:80;toast(WEAP[n].n+' gefunden!')}tone(500,1100,.2,.12,'triangle');viewmodel();world.remove(it.g);return false});
 fx=fx.filter(p=>{p.t-=dt;if(p.grow){p.o.scale.addScalar(p.grow*dt);if(p.o.isSprite)p.o.material.opacity=p.smoke?p.t*.18:p.t*2.8}p.v.y-=p.g*dt;p.o.position.addScaledVector(p.v,dt);if(p.g&&p.o.position.y<.05){p.o.position.y=.05;p.v.multiplyScalar(.5)}if(p.t<0){world.remove(p.o);if(!p.o.isSprite)p.o.geometry.dispose();return false}return true});
 if(portal){portal.rotation.y+=dt*2;if(Math.hypot(portal.position.x-pos.x,portal.position.z-pos.z)<1.4){tone(200,1200,.7,.15,'sine');lvl==MAPS.length-1?end('STATION GERETTET!','Neues Spiel',true):end('Deck geschafft','Nächstes Deck',true)}}}
const mm=$('map').getContext('2d');
function hud(){$('hp').textContent=`✚ ${Math.ceil(hp)}`;$('hp').style.color=hp<35?'#ff5a5a':'#8dffb0';$('left').textContent=`🤖 ${foes.length}   ★ ${score}`;$('hurt').style.opacity=armorFlash*1.8;
 const k=120/Math.max(grid[0].length,grid.length);mm.clearRect(0,0,120,120);mm.fillStyle='#9ab8d055';grid.forEach((r,j)=>r.forEach((c,i)=>{if(c=='#')mm.fillRect(i*k,j*k,k,k)}));
 const dot=(x,z,c,r)=>{mm.fillStyle=c;mm.beginPath();mm.arc(x/S*k,z/S*k,r,0,7);mm.fill()};foes.forEach(f=>dot(f.p.x,f.p.z,'#ff4040',f.k=='B'?5:2.5));items.forEach(i=>dot(i.g.position.x,i.g.position.z,'#ffd040',2));if(portal)dot(portal.position.x,portal.position.z,'#60ff90',5);
 mm.save();mm.translate(pos.x/S*k,pos.z/S*k);mm.rotate(-yaw);mm.fillStyle='#fff';mm.beginPath();mm.moveTo(0,-6);mm.lineTo(4,4);mm.lineTo(-4,4);mm.fill();mm.restore()}
load(0);viewmodel();hp=100;
let last=0;rn.setAnimationLoop(ms=>{const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(state=='run')step(dt);else{cam.position.copy(pos);cam.rotation.set(pitch,yaw,0);gun.position.set(Math.min(.27,cam.aspect*.17),-.24,-.55)}hud();comp.render()});
window.KW={get s(){return{state,lvl,hp,foes:foes.length,score}},foes:()=>foes,pos,aim(y,p){yaw=y;pitch=p||0},fire,step,god(){hp=1e9},kill,portal:()=>portal,sees,begin};
