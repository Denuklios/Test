import * as T from 'three';
import s_shot0 from './sound/shot0.mp3';
import s_shot1 from './sound/shot1.mp3';
import s_shot2 from './sound/shot2.mp3';
import s_pump from './sound/pump.mp3';
import s_boom from './sound/boom.mp3';
import s_ping from './sound/ping.mp3';
import s_enemy from './sound/enemy.mp3';
import s_hurt from './sound/hurt.mp3';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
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
const sc=new T.Scene(),cam=new T.PerspectiveCamera(75,1,.03,120);cam.rotation.order='YXZ';sc.add(cam);
const comp=new EffectComposer(rn),bloom=new UnrealBloomPass(new T.Vector2(innerWidth/2,innerHeight/2),.4,.35,.95);comp.addPass(new RenderPass(sc,cam));comp.addPass(bloom);comp.addPass(new OutputPass());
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
let ac,noiseBuf,out;const buf={},lastS={};function audio(){if(ac){if(ac.state!='running')ac.resume();return}ac=new AudioContext();ac.resume();
 const comp_=ac.createDynamicsCompressor(),bass=ac.createBiquadFilter(),vol=ac.createGain();bass.type='lowshelf';bass.frequency.value=160;bass.gain.value=7;comp_.threshold.value=-10;comp_.ratio.value=8;comp_.attack.value=.002;comp_.release.value=.12;vol.gain.value=1.15;bass.connect(comp_).connect(vol).connect(ac.destination);out=bass;
 noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 for(const[k,u]of Object.entries({shot0:s_shot0,shot1:s_shot1,shot2:s_shot2,pump:s_pump,boom:s_boom,ping:s_ping,enemy:s_enemy,hurt:s_hurt}))ac.decodeAudioData(Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer,b=>buf[k]=b,()=>toast('Ton-Fehler '+k));
 const h=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();h.type='sawtooth';h.frequency.value=48;f.type='lowpass';f.frequency.value=140;g.gain.value=.06;h.connect(f).connect(g).connect(out);h.start()}
for(const ev of['pointerdown','touchend','click','keydown'])addEventListener(ev,()=>{if(ac&&ac.state!='running')ac.resume()},true);
function play(k,v=1,rate=1,gap=0){if(!ac||!buf[k]||ac.currentTime-(lastS[k]||0)<gap)return;lastS[k]=ac.currentTime;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.playbackRate.value=rate*rnd(.94,1.06);g.gain.value=v;s.connect(g).connect(out);s.start()}
function tone(f,to,d,v,type='square'){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(out);o.start(n);o.stop(n+d)}
// Tiefschlag unter jedem Knall
const thump=(v,d,f=110)=>tone(f,28,d,v,'sine');
function boom(d,v,fq){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=noiseBuf;f.type='lowpass';f.frequency.setValueAtTime(fq,n);f.frequency.exponentialRampToValueAtTime(100,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(f).connect(g).connect(out);s.start();s.stop(n+d)}
// ---------- Roboter ----------
const KINDS={a:{hp:60,sp:3.2,dmg:8,rate:1.4,r:.6,pts:100,h:1.2},b:{hp:40,sp:4,dmg:6,rate:1.1,r:.6,pts:150,h:2.1},c:{hp:220,sp:1.8,dmg:18,rate:2,r:.9,pts:300,h:1.6},B:{hp:1100,sp:1.6,dmg:14,rate:.7,r:1.4,pts:2000,h:2.3}};
// ---------- Material & Formteile ----------
const env=new T.PMREMGenerator(rn).fromScene(new RoomEnvironment(),.04).texture;
const scratch=tex(g=>{g.fillStyle='#8a8a8a';g.fillRect(0,0,256,256);for(let i=0;i<140;i++){g.fillStyle=`rgba(${Math.random()<.5?'40,40,40':'200,200,200'},${rnd(.05,.25)})`;g.beginPath();g.arc(rnd(0,256),rnd(0,256),rnd(3,22),0,7);g.fill()}for(let i=0;i<220;i++){g.strokeStyle=`rgba(255,255,255,${rnd(.15,.6)})`;g.lineWidth=rnd(.4,1.4);const x=rnd(0,256),y=rnd(0,256);g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd(-24,24),y+rnd(-8,8));g.stroke()}},3,3);
scratch.colorSpace=T.NoColorSpace;
const mats={},PBR=(c,metal=.85,rough=.6,e=.3)=>mats[c+metal+rough+e]??=new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough,roughnessMap:scratch,bumpMap:scratch,bumpScale:.6,envMap:env,envMapIntensity:e});
const glm={},G=c=>glm[c]??=GL(c);
const rb=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,2,r??Math.min(w,h,d)*.2),torus=(a,b,s=24)=>new T.TorusGeometry(a,b,8,s),caps=(r,l)=>new T.CapsuleGeometry(r,l,4,10);
// Seitenprofil [vorn, oben] zu einem gefasten Bauteil der Breite w ausziehen
const prof=(pts,w,bv=.008)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),{depth:w-2*bv,bevelThickness:bv,bevelSize:bv,bevelSegments:2}).translate(0,0,-(w-2*bv)/2).rotateY(Math.PI/2);
const at=(g,m,p,x,y,z,rx=0,ry=0,rz=0)=>{const o=mesh(g,m,x,y,z,p);o.rotation.set(rx,ry,rz);return o};
const strut=(p,a,b,r,m)=>{const A=V(...a),B=V(...b),o=mesh(cy(r,r,A.distanceTo(B),10),m,0,0,0,p);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return o};
const piston=(p,a,b,r)=>{strut(p,a,b,r*.55,PBR('#9aa0ac',1,.38,.45));strut(p,a,V(...a).lerp(V(...b),.55).toArray(),r,PBR('#23262d'))};
const cable=(p,pts,r=.025,c='#101216')=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),16,r,6),PBR(c,.2,.8,.4),0,0,0,p);
// gleiche Materialien je Gelenk zusammenfassen (flüssig auf dem Handy)
function weld(g){const by=new Map();for(const o of[...g.children]){if(o.isGroup){weld(o);continue}if(!o.isMesh||o.userData.keep||o.children.length)continue;o.updateMatrix();const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrix);(by.get(o.material)??by.set(o.material,[]).get(o.material)).push(q);g.remove(o)}
 for(const[m,l]of by)g.add(new T.Mesh(mergeGeometries(l),m));return g}
const bots={};
function robot(k){bots[k]??=makeRobot(k);const g=bots[k].clone(true),legs=[];g.traverse(o=>{if(o.name=='leg')legs.push(o);if(o.name=='rotor')legs.push(o)});
 const bar=new T.Sprite(new T.SpriteMaterial({color:'#ff4040'}));bar.position.y=k=='b'?1:2.85;bar.visible=false;g.add(bar);g.userData={legs,bar,body:g.getObjectByName('body')};return g}
function makeRobot(k){const g=new T.Group(),dark=PBR('#22252d'),black=PBR('#15171c',.5,.8,.5),chrome=PBR('#8a909c',1,.42,.45),brass=PBR('#8a6420',1,.45),
  paint=PBR({a:'#a85a0e',b:'#5a6478',c:'#7a1c18',B:'#382458'}[k],.45,.55,.25),eye=G(k=='B'?'#ff40ff':'#ff2a30'),core=G(k=='B'?'#ff40ff':'#40e8ff');
 if(k=='b'){const b=new T.Group();b.name='body';g.add(b);
  at(sp(.42),dark,b,0,0,0).scale.set(1,.72,1);at(new T.SphereGeometry(.47,24,8,0,6.29,0,1.15),paint,b,0,.02,0).scale.y=.78;at(new T.SphereGeometry(.45,24,8,0,6.29,2.15,1),paint,b,0,-.02,0).scale.y=.75;
  at(torus(.47,.035,40),chrome,b,0,0,0,Math.PI/2);for(let i=0;i<12;i++){const a=i*.524;at(sp(.022),chrome,b,Math.sin(a)*.5,0,Math.cos(a)*.5)}
  at(cy(.22,.25,.14,20),dark,b,0,0,.42,Math.PI/2);at(torus(.19,.03),chrome,b,0,0,.5);at(torus(.12,.022),dark,b,0,0,.52);at(sp(.1),eye,b,0,0,.47);at(sp(.025),G('#ffffff'),b,.04,.04,.57);
  for(const x of[-.16,.16])at(sp(.035),core,b,x,.2,.4);for(let i=-2;i<=2;i++)at(bx(.04,.16,.06),black,b,i*.08,.06,-.45);
  strut(b,[0,.3,0],[.1,.68,-.1],.012,chrome);at(sp(.035),core,b,.1,.69,-.1);at(cy(.16,.09,.16,16),dark,b,0,-.38,0);at(cy(.07,.11,.08,16),G('#40b0ff'),b,0,-.48,0);
  for(const s of[-1,1]){at(prof([[-.18,-.05],[.2,-.03],[.12,.06],[-.14,.07]],.5),paint,b,s*.68,0,0);strut(b,[s*.4,.05,.08],[s*1.05,.04,.04],.035,chrome);cable(b,[[s*.3,.25,-.2],[s*.7,.2,-.2],[s*1.05,.06,-.08]]);
   at(cy(.11,.13,.2,16),dark,b,s*1.18,0,0);at(torus(.4,.05,36),paint,b,s*1.18,.02,0,Math.PI/2);at(torus(.4,.02,36),chrome,b,s*1.18,.08,0,Math.PI/2);for(let i=0;i<3;i++)strut(b,[s*1.18,-.05,0],[s*1.18+Math.sin(i*2.09)*.4,0,Math.cos(i*2.09)*.4],.014,dark);at(sp(.03),G(s<0?'#ff3030':'#30ff60'),b,s*1.59,.02,0);
   const rot=new T.Group();rot.name='rotor';rot.position.set(s*1.18,.11,0);b.add(rot);for(let i=0;i<3;i++){const h=new T.Group();h.rotation.y=i*2.09;rot.add(h);at(bx(.36,.008,.055),black,h,.19,0,0,.25)}at(sp(.045),chrome,rot,0,0,0);
   at(rb(.11,.11,.32),dark,b,s*.27,-.3,.2);at(cy(.028,.028,.3),black,b,s*.27,-.3,.48,Math.PI/2);at(torus(.035,.01,12),chrome,b,s*.27,-.3,.63);piston(b,[s*.2,-.15,0],[s*.27,-.3,.12],.03)}
  return weld(g)}
 const body=new T.Group();body.name='body';g.add(body);
 // Becken, Wirbelsäule, Kabel
 at(prof([[-.2,.06],[.2,.06],[.24,-.04],[.08,-.14],[-.18,-.08]],.46,.025),dark,body,0,.93,0);at(cy(.09,.09,.56,14),chrome,body,0,.88,0,0,0,Math.PI/2);
 for(let i=0;i<4;i++){at(cy(.1,.13,.055,14),chrome,body,0,1.02+i*.075,-.06);at(cy(.07,.07,.03,12),black,body,0,1.055+i*.075,-.06)}
 for(const s of[-1,1]){piston(body,[s*.2,.96,.06],[s*.24,1.3,.1],.035);cable(body,[[s*.1,.98,.12],[s*.19,1.12,.22],[s*.12,1.3,.16]]);cable(body,[[s*.06,.95,-.16],[s*.2,1.15,-.22],[s*.14,1.36,-.24]],.02,'#7a2020')}
 // Brustkorb mit Panzerplatten
 at(prof([[-.24,0],[.22,0],[.3,.22],[.2,.42],[-.22,.44],[-.28,.2]],.62,.04),dark,body,0,1.27,0);
 for(const s of[-1,1]){at(prof([[.16,0],[.34,.14],[.33,.3],[.17,.44],[.1,.42],[.1,.02]],.3,.022),paint,body,s*.26,1.28,0,0,s*.16);for(let i=0;i<4;i++)at(bx(.02,.025,.22),black,body,s*.345,1.33+i*.06,-.04);
  for(const y of[1.36,1.66])at(sp(.018),chrome,body,s*.36,y,.31);at(prof([[-.3,.02],[-.18,.02],[-.18,.4],[-.34,.36]],.2,.015),paint,body,s*.17,1.3,-.02);at(cy(.055,.07,.28,14),chrome,body,s*.17,1.74,-.3,-.35);at(torus(.05,.012,14),black,body,s*.17,1.88,-.35,1.22);at(sp(.035),G('#ff8a30'),body,s*.17,1.86,-.345)}
 for(let i=0;i<6;i++)at(bx(.3,.018,.09),chrome,body,0,1.34+i*.055,-.33);
 at(cy(.15,.17,.08,8),dark,body,0,1.46,.3,Math.PI/2);at(torus(.13,.025),chrome,body,0,1.46,.34);for(let i=0;i<3;i++)at(bx(.24,.016,.02),black,body,0,1.42+i*.04,.37);at(sp(.09),core,body,0,1.46,.29);
 at(rb(.2,.05,.04),G('#ffd040'),body,0,1.64,.29);at(rb(.44,.07,.34),paint,body,0,1.73,0);
 // Hals
 at(cy(.07,.09,.16,12),black,body,0,1.81,-.02);for(let i=0;i<3;i++)at(torus(.085,.014,16),dark,body,0,1.76+i*.045,-.02,Math.PI/2);for(const s of[-1,1]){piston(body,[s*.15,1.73,.02],[s*.1,1.93,.02],.028);cable(body,[[s*.2,1.7,-.14],[s*.19,1.86,-.18],[s*.12,1.98,-.14]],.018)}
 // Kopf
 at(new T.SphereGeometry(.23,24,12,0,6.29,0,1.75),paint,body,0,2.08,-.02).scale.set(1,1.05,1.15);at(torus(.228,.014,32),dark,body,0,2.04,-.02,Math.PI/2).scale.y=1.15;at(cy(.2,.13,.14,18),dark,body,0,1.98,-.02);
 at(prof([[.02,.1],[.22,.09],[.25,.02],[.16,-.07],[.04,-.08]],.2,.02),dark,body,0,1.9,0);for(const s of[-1,1]){at(prof([[.0,.14],[.2,.13],[.18,0],[.05,-.03]],.07,.014),paint,body,s*.15,1.9,0,0,s*.3);at(bx(.17,.035,.06),paint,body,s*.09,2.135,.25,0,0,s*.22)}
 at(bx(.34,.09,.06),black,body,0,2.07,.23);for(const s of[-1,1]){at(cy(.052,.058,.07,14),chrome,body,s*.1,2.07,.25,Math.PI/2);at(sp(.033),eye,body,s*.1,2.07,.28);at(cy(.085,.085,.07,16),dark,body,s*.23,2.05,-.02,0,0,Math.PI/2);at(cy(.035,.035,.1,10),chrome,body,s*.23,2.05,-.02,0,0,Math.PI/2)}
 for(let i=-3;i<=3;i++)at(bx(.02,.06,.02),chrome,body,i*.035,1.875,.2);at(bx(.04,.05,.3),dark,body,0,2.32,-.02);strut(body,[.19,2.12,-.1],[.25,2.48,-.14],.012,chrome);at(sp(.032),eye,body,.25,2.49,-.14);
 // Arme
 for(const s of[-1,1]){const x=s*.52,gunArm=k!='a'||s==1;at(sp(.13),dark,body,x,1.6,0);strut(body,[s*.3,1.6,0],[x,1.6,0],.07,chrome);
  at(new T.SphereGeometry(.23,18,8,0,6.29,0,1.7),paint,body,x+s*.06,1.63,0,0,0,-s*.45);at(torus(.225,.018,28),chrome,body,x+s*.055,1.6,0,Math.PI/2,-s*.45);at(rb(.04,.05,.2),G('#ffd040'),body,x+s*.16,1.84,0,0,0,-s*.55);
  strut(body,[x+s*.08,1.55,0],[x+s*.13,1.2,-.03],.06,dark);piston(body,[x+s*.02,1.56,.11],[x+s*.11,1.22,.07],.028);piston(body,[x+s*.08,1.56,-.12],[x+s*.15,1.22,-.1],.028);
  at(cy(.095,.095,.17,16),chrome,body,x+s*.13,1.18,-.02,0,0,Math.PI/2);at(cy(.04,.04,.2,8),black,body,x+s*.13,1.18,-.02,0,0,Math.PI/2);
  const ax=x+s*.14;at(prof([[-.08,.11],[.3,.09],[.36,.02],[.3,-.1],[-.06,-.11]],.22,.028),paint,body,ax,1.12,.02,.14);cable(body,[[x,1.55,-.1],[x+s*.24,1.32,-.16],[ax,1.14,-.06]]);
  if(gunArm){at(rb(.14,.13,.26),dark,body,ax,1.06,.5);at(rb(.07,.17,.14),black,body,ax,.93,.48);for(const[dx,dy]of[[0,.045],[-.04,-.028],[.04,-.028]]){at(cy(.022,.022,.4,10),black,body,ax+dx,1.06+dy,.78,Math.PI/2);at(torus(.026,.008,10),chrome,body,ax+dx,1.06+dy,.98)}at(torus(.075,.014,20),chrome,body,ax,1.06,.68);at(torus(.075,.014,20),chrome,body,ax,1.06,.88);at(sp(.022),G('#ffb020'),body,ax,1.14,.6)}
  else{at(cy(.075,.09,.1,12),chrome,body,ax,1.07,.42,Math.PI/2);for(let i=0;i<3;i++){const a=i*2.09+.5,dx=Math.cos(a),dy=Math.sin(a);strut(body,[ax+dx*.05,1.07+dy*.05,.45],[ax+dx*.14,1.07+dy*.14,.58],.025,dark);strut(body,[ax+dx*.14,1.07+dy*.14,.58],[ax+dx*.06,1.07+dy*.06,.74],.02,chrome);at(sp(.032),black,body,ax+dx*.14,1.07+dy*.14,.58)}}
  // Bein mit Kniegelenk
  const leg=new T.Group();leg.name='leg';leg.position.set(s*.25,.88,0);g.add(leg);at(sp(.11),chrome,leg,0,0,0);at(prof([[-.11,0],[.11,.02],[.16,-.14],[.09,-.38],[-.07,-.36]],.2,.025),paint,leg,0,-.02,0);piston(leg,[0,-.04,-.13],[0,-.38,-.09],.035);cable(leg,[[s*.1,.02,-.08],[s*.15,-.2,-.1],[s*.08,-.4,-.06]]);
  const knee=new T.Group();knee.name='knee';knee.position.set(0,-.42,.01);leg.add(knee);at(cy(.085,.085,.24,16),dark,knee,0,0,0,0,0,Math.PI/2);at(cy(.035,.035,.26,8),chrome,knee,0,0,0,0,0,Math.PI/2);at(prof([[.07,.09],[.15,.02],[.11,-.08],[.05,-.05]],.14,.012),paint,knee,0,0,0);
  strut(knee,[0,0,0],[0,-.38,.01],.05,chrome);at(prof([[-.02,-.06],[.13,-.09],[.11,-.3],[.04,-.34],[-.06,-.24]],.19,.022),paint,knee,0,0,0);for(const q of[-1,1])piston(knee,[q*.07,-.06,-.1],[q*.05,-.38,-.06],.022);
  at(sp(.065),black,knee,0,-.39,.01);at(prof([[-.1,0],[.06,.03],[.14,-.04],[-.1,-.05]],.2,.012),dark,knee,0,-.39,0);for(const q of[-1,1]){at(prof([[.02,0],[.2,-.02],[.27,-.065],[.02,-.07]],.1,.01),paint,knee,q*.065,-.39,0);at(bx(.09,.02,.22),black,knee,q*.065,-.455,.12)}at(prof([[-.2,-.06],[-.08,.01],[-.05,-.07]],.1,.01),dark,knee,0,-.39,0)}
 if(k=='B'){for(const s of[-1,1]){at(cy(0,.1,.55,8),brass,body,s*.24,2.42,-.02,0,0,-s*.5);at(rb(.3,.36,.5),dark,body,s*.86,1.95,-.14);for(let i=0;i<4;i++){const x=s*.86+(i%2-.5)*.13,y=1.88+(i>>1)*.14;at(cy(.05,.05,.1,10),chrome,body,x,y,.12,Math.PI/2);at(sp(.035),G('#ff40ff'),body,x,y,.15)}cable(body,[[s*.2,1.6,-.35],[s*.6,1.55,-.45],[s*.86,1.8,-.35]],.04)}}
 if(k=='c')g.scale.setScalar(1.35);if(k=='B')g.scale.setScalar(1.55);return weld(g)}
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
const gun=new T.Group();cam.add(gun);
function placeGun(x=0,y=0,z=0){const k=.45,g=Math.min(1.9,Math.max(1.25,.75+cam.aspect*.65));gun.scale.set(k*g*1.35,k*g,k*g*.72);gun.position.set((.02+x)*k,(-.245-.04*g+y-(weapon==2?.035:0))*k,(-.66+z)*k)}
const gl_=new T.PointLight('#cfe0ff',.07,1.2);gl_.position.set(-.3,.35,.25);gun.add(gl_);let flash,pump,spin,shell=[];
function viewmodel(){for(const c of[...gun.children])if(!c.isLight)gun.remove(c);const w=new T.Group(),steel=PBR('#3b4049',.95,.55,.3),blk=PBR('#17191d',.6,.65,.7),poly=PBR('#24272e',.2,.85,.5),chrome=PBR('#aab0bc',1,.34,.8),brass=PBR('#c79a3a',1,.35,1.2),glove=PBR('#1c1e22',.05,.95,.3),knuck=PBR('#31353d',.5,.6),sleeve=PBR('#2e3a2c',0,1,.25),led=G(WEAP[weapon].c);
 pump=new T.Group();spin=new T.Group();
 const screws=(x,l)=>{for(const[z,y]of l)for(const s of[-1,1])at(cy(.008,.008,.006,8),chrome,w,s*x,y,z,0,0,Math.PI/2)};
 const rail=(y,a,b)=>{at(bx(.036,.012,a-b),blk,w,0,y,(a+b)/2);for(let z=b+.008;z<a;z+=.022)at(bx(.05,.012,.011),steel,w,0,y+.009,z)};
 // Hand: Handfläche, vier Finger um den Griff, Daumen, Unterarm
 const hand=(p,x,y,z,s,flat)=>{const h=new T.Group();h.position.set(x,y,z);p.add(h);at(rb(.075,.1,.085,.028),glove,h,s*.018,0,0);for(let i=0;i<4;i++){const fy=.032-i*.025;if(flat){const fz=-.04+i*.027;at(caps(.013,.045),glove,h,0,-.048,fz,0,0,Math.PI/2);at(caps(.012,.035),glove,h,-s*.04,-.02,fz)}else{at(caps(.0135,.045),glove,h,s*.012,fy,-.052,0,0,Math.PI/2);at(caps(.012,.03),glove,h,-s*.035,fy,-.03,Math.PI/2);at(sp(.014),knuck,h,s*.046,fy,-.05)}}
  at(caps(.017,.05),glove,h,-s*.035,.055,.0,1.1);at(rb(.05,.02,.06),knuck,h,s*.052,.02,0);strut(h,[s*.03,-.035,.03],[s*.09,-.1,.13],.042,glove);strut(h,[s*.085,-.095,.12],[s*.2,-.24,.42],.06,sleeve);strut(h,[s*.082,-.092,.115],[s*.095,-.108,.14],.053,knuck);return h};
 // Griff, Abzug, Abzugsbügel
 at(prof([[-.03,-.04],[.035,-.04],[-.005,-.19],[-.075,-.18]],.05,.012),poly,w,0,0,.1);for(let i=0;i<6;i++)at(bx(.056,.006,.04),blk,w,0,-.075-i*.017,.115+i*.0045,.26);
 cable(w,[[0,-.05,.06],[0,-.105,.045],[0,-.108,-.01],[0,-.055,-.03]],.006,'#101216');at(prof([[0,0],[.012,0],[.022,-.038],[.008,-.04]],.012,.002),chrome,w,0,-.045,.03);
 let tip=-.6;
 if(weapon==0){tip=-.47;
  at(prof([[-.14,-.035],[.2,-.035],[.22,0],[.2,.055],[-.12,.062],[-.16,.03]],.085,.012),steel,w,0,0,0);at(prof([[-.12,-.06],[.14,-.06],[.17,-.035],[-.13,-.035]],.07,.008),poly,w,0,0,0);
  for(let i=0;i<5;i++)for(const s of[-1,1])at(bx(.004,.07,.008),blk,w,s*.043,.012,.07+i*.018,.35);for(const s of[-1,1]){at(bx(.004,.012,.17),led,w,s*.044,-.012,-.07);at(bx(.006,.03,.075),blk,w,s*.043,.026,-.01)}
  at(cy(.024,.024,.24,18),chrome,w,0,.015,-.31,Math.PI/2);at(cy(.015,.015,.03,14),blk,w,0,.015,-.445,Math.PI/2);for(let i=0;i<5;i++)at(torus(.031,.006,20),i%2?led:blk,w,0,.015,-.24-i*.038);at(cy(.038,.038,.05,8),steel,w,0,.015,-.43,Math.PI/2);at(cy(.012,.012,.2,8),blk,w,0,-.03,-.29,Math.PI/2);
  rail(.066,.12,-.14);at(cy(.052,.06,.3,24),steel,w,0,.035,-.32,Math.PI/2);for(let i=0;i<4;i++){at(torus(.066,.012,32),led,w,0,.035,-.22-i*.075);at(torus(.078,.007,32),chrome,w,0,.035,-.255-i*.075)}at(cy(.062,.052,.06,24),chrome,w,0,.035,-.49,Math.PI/2);at(sp(.036),led,w,0,.035,-.52);for(const s of[-1,1]){at(prof([[.1,-.02],[.52,0],[.5,.03],[.12,.05]],.018,.004),blk,w,s*.085,.015,0);cable(w,[[s*.045,.05,.08],[s*.11,.09,-.08],[s*.085,.04,-.24]],.012,'#101216')}screws(.043,[[.14,.01],[-.16,.02],[.02,-.045]]);at(prof([[0,0],[.05,0],[.035,.035],[.015,.035]],.02,.004),blk,w,0,.08,.14);at(bx(.006,.03,.006),led,w,0,.095,-.14);
  hand(w,.0,-.11,.13,1);hand(w,-.01,-.14,.07,-1)}
 else if(weapon==1){tip=-.72;
  at(prof([[-.16,-.045],[.14,-.045],[.16,.05],[-.1,.058],[-.17,.02]],.082,.012),steel,w,0,0,0);at(bx(.006,.035,.09),brass,w,.042,.012,0);screws(.042,[[.12,-.02],[-.1,-.015],[.0,-.035]]);
  at(prof([[-.3,-.09],[-.12,-.035],[-.12,.03],[-.29,.0]],.055,.012),poly,w,0,0,.04);at(bx(.064,.11,.025),blk,w,0,-.04,.35,-.15);
  for(const x of[-.031,.031]){at(cy(.036,.036,.62,20),steel,w,x*1.15,.075,-.45,Math.PI/2);at(cy(.027,.027,.006,16),blk,w,x*1.15,.075,-.763,Math.PI/2);at(torus(.035,.007,20),chrome,w,x*1.15,.075,-.745)}at(cy(.019,.019,.46,16),steel,w,0,-.022,-.37,Math.PI/2);at(cy(.023,.023,.03,8),chrome,w,0,-.022,-.615,Math.PI/2);at(rb(.044,.085,.03),blk,w,0,.004,-.57);
  for(let i=0;i<12;i++)at(bx(.052,.006,.02),blk,w,0,.054,-.17-i*.033);at(bx(.012,.006,.4),steel,w,0,.062,-.35);at(sp(.012),brass,w,0,.12,-.74);rail(.064,.1,-.1);
  w.add(pump);at(rb(.078,.07,.2,.022),poly,pump,0,-.026,-.37);for(let i=0;i<8;i++)at(bx(.084,.05,.008),blk,pump,0,-.026,-.45+i*.022);
  for(let i=0;i<4;i++){at(cy(.012,.012,.045,10),G('#d03020'),w,-.052,.005,-.06+i*.034);at(cy(.0128,.0128,.014,10),brass,w,-.052,-.022,-.06+i*.034)}at(bx(.012,.02,.15),blk,w,-.044,-.002,-.01);
  hand(w,.0,-.11,.13,1);hand(pump,-.01,-.06,-.37,-1,true)}
 else{tip=-.66;
  at(prof([[-.17,-.05],[.16,-.05],[.2,-.01],[.17,.062],[-.12,.07],[-.19,.02]],.095,.014),steel,w,0,0,0);at(prof([[-.3,-.08],[-.14,-.045],[-.14,.04],[-.3,.02]],.06,.012),poly,w,0,0,.04);
  at(prof([[.0,0],[.08,0],[.12,-.17],[.04,-.18]],.052,.012),blk,w,0,-.045,-.07);for(let i=0;i<3;i++)at(bx(.058,.012,.05),led,w,0,-.1-i*.035,-.13-i*.008,.22);
  at(rb(.085,.07,.18),poly,w,0,-.012,-.25);for(let i=0;i<5;i++)for(const s of[-1,1])at(bx(.004,.03,.016),blk,w,s*.044,-.008,-.18-i*.032,.4);at(prof([[-.02,0],[.03,0],[.015,-.11],[-.035,-.1]],.04,.01),poly,w,0,-.045,-.28);
  spin.position.set(0,.03,0);w.add(spin);for(let i=0;i<6;i++){const a=i*1.0472,x=Math.cos(a)*.058,y=Math.sin(a)*.058;at(cy(.021,.021,.42,12),steel,spin,x,y,-.53,Math.PI/2);at(cy(.014,.014,.005,12),blk,spin,x,y,-.743,Math.PI/2);at(torus(.02,.005,14),led,spin,x,y,-.73)}for(const z of[-.36,-.52,-.68])at(torus(.072,.014,28),chrome,spin,0,0,z);at(cy(.028,.028,.42,12),led,spin,0,0,-.52,Math.PI/2);
  for(const s of[-1,1]){at(bx(.004,.016,.2),led,w,s*.049,.012,-.02);cable(w,[[s*.05,.04,.1],[s*.085,.055,-.02],[s*.05,.03,-.2]],.009,'#101216')}
  rail(.076,.13,-.13);at(rb(.05,.05,.09),blk,w,0,.115,.02);at(torus(.024,.006,20),steel,w,0,.118,-.03);at(torus(.024,.006,20),steel,w,0,.118,.068);at(new T.CircleGeometry(.02,20),new T.MeshBasicMaterial({color:'#60c0ff',transparent:true,opacity:.25}),w,0,.118,.066);at(sp(.0035),G('#ff3030'),w,0,.118,.066);
  at(bx(.004,.035,.06),G('#103830'),w,-.05,.035,.09);for(let i=0;i<4;i++)at(bx(.006,.006,.04),G('#40ffa0'),w,-.051,.022+i*.009,.085+(i%2)*.008);screws(.048,[[.14,.02],[-.13,.03],[-.1,-.035]]);
  hand(w,.0,-.11,.13,1);hand(w,-.012,-.075,-.25,-1,true)}
 weld(w);gun.add(w);flash=mesh(new T.OctahedronGeometry(.07),led,0,.02,tip-.04,gun);flash.visible=false;
 $('weap').textContent=WEAP[weapon].n+(weapon?' '+ammo[weapon]:' ∞')}
function sparks(p,c,n,sz=.1){for(let i=0;i<n;i++){const o=mesh(bx(sz,sz,sz),GL(c),p.x,p.y,p.z,world);fx.push({o,v:V(rnd(-4,4),rnd(-1,6),rnd(-4,4)),t:rnd(.25,.7),g:12})}}
let shake=0,punch=0,flashT=0;const casings=[];
const mzl=new T.PointLight('#fff',0,26,1.4);mzl.position.set(0,0,-1.2);cam.add(mzl);
const starTex=tex(g=>{g.translate(128,128);const r=g.createRadialGradient(0,0,0,0,0,70);r.addColorStop(0,'#fff');r.addColorStop(.5,'#fffc');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(-128,-128,256,256);g.fillStyle='#ffffffd0';for(let i=0;i<14;i++){const a=i*.449,l=rnd(70,126),b=.11;g.beginPath();g.moveTo(Math.cos(a-b)*30,Math.sin(a-b)*30);g.lineTo(Math.cos(a)*l,Math.sin(a)*l);g.lineTo(Math.cos(a+b)*30,Math.sin(a+b)*30);g.fill()}});
const mkFlash=(c,o)=>{const q=new T.Sprite(new T.SpriteMaterial({map:starTex,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));q.renderOrder=9;q.visible=false;cam.add(q);return q};
const fOut=mkFlash('#ff8a20',.95),fIn=mkFlash('#fff6d0',1);
function blast(w){const i=weapon,size=[.34,.6,.3][i]*Math.min(1.2,.5+cam.aspect*.5),col=['#30d8ff','#ff8a20','#ff40c0'][i];flashT=.07;shake=Math.max(shake,[.35,1,.22][i]);punch=Math.max(punch,[3,9,1.6][i]);
 fOut.material.color.set(col);for(const[q,k]of[[fOut,1],[fIn,.5]]){q.visible=true;q.scale.setScalar(size*k*rnd(.85,1.15));q.material.rotation=rnd(0,6);q.position.set(rnd(-.008,.008),-.085,-.62)}
 mzl.color.set(col);mzl.intensity=[30,70,24][i];
 const fwd=V(0,0,-1).applyQuaternion(cam.quaternion),right=V(1,0,0).applyQuaternion(cam.quaternion),mz=pos.clone().addScaledVector(fwd,1.1);mz.y-=.22;
 if(!wallAt(mz.x,mz.z))for(let n=0;n<(i==1?5:1);n++){const o=glow('#9aa0ac',.12,world,mz.x+rnd(-.08,.08),mz.y,mz.z+rnd(-.08,.08),.2);fx.push({o,v:fwd.clone().multiplyScalar(rnd(.4,1.6)).add(V(rnd(-.3,.3),.5,rnd(-.3,.3))),t:.8,g:0,grow:.8,smoke:1})}
 if(i){for(let n=0;n<(i==1?2:1);n++){const c=mesh(cy(i==1?.022:.012,i==1?.022:.012,i==1?.09:.06,8),GL(i==1?'#c83020':'#b08a30'),0,0,0,world);c.position.copy(pos).addScaledVector(fwd,.55).addScaledVector(right,.18);c.position.y-=.25;
   casings.push({o:c,v:right.clone().multiplyScalar(rnd(1.4,2.4)).add(V(rnd(-.4,.4),rnd(1.8,3),rnd(-.4,.4))),t:1.1})}}}
const marks=[];
function impact(q,d,c){const p=q.clone().addScaledVector(d,-.28);sparks(p,c,weapon==1?3:6,.06);sparks(p,'#ffe0a0',2,.04);const g=glow(c,.4,world,p.x,p.y,p.z,1);fx.push({o:g,v:V(0,0,0),t:.14,g:0,grow:5});
 const h=glow('#ff7020',.22,world,p.x,p.y,p.z,.8);marks.push(h);if(marks.length>40)world.remove(marks.shift())}
function debris(c,f){shake=Math.max(shake,1.2);punch=Math.max(punch,5);mzl.color.set('#ffa040');mzl.intensity=80;const big=f.k=='B'?2.2:1,m=PBR('#3a3f4a');
 for(let n=0;n<14*big;n++){const o=mesh(n%3?rb(rnd(.1,.3),rnd(.06,.16),rnd(.1,.3)):cy(.04,.04,rnd(.2,.5),8),n%4?m:GL('#ff6a10'),c.x,c.y,c.z,world);fx.push({o,v:V(rnd(-7,7),rnd(2,9),rnd(-7,7)),t:rnd(.7,1.4),g:18,spin:rnd(4,14)})}
 for(let n=0;n<9*big;n++){const o=glow(['#ffd060','#ff7a10','#ff3808'][n%3],rnd(.5,1.2)*big,world,c.x+rnd(-.5,.5),c.y+rnd(-.5,.5),c.z+rnd(-.5,.5),.9);fx.push({o,v:V(rnd(-2,2),rnd(0,3),rnd(-2,2)),t:rnd(.2,.45),g:0,grow:rnd(2,6)})}}
function fire(){if(cool>0||state!='run')return;const w=WEAP[weapon];if(weapon&&ammo[weapon]<=0){tone(200,150,.1,.1);weapon=0;viewmodel();return}cool=w.cd;kick=1;if(weapon){ammo[weapon]--;$('weap').textContent=w.n+' '+ammo[weapon]}flash.visible=true;flash.rotation.z=rnd(0,3);
 if(weapon==1){play('shot1',1.3);play('shot1',.6,.62);thump(.9,.45,130);boom(.18,.7,7000);setTimeout(()=>play('pump',.8),330)}else if(weapon==2){play('shot2',.8,1.1);thump(.45,.12,150);boom(.06,.3,6000)}else{play('shot0',1);thump(.7,.25);boom(.08,.35,8000)}
 blast(w)
 const dir=V(0,0,-1).applyEuler(cam.rotation);
 // Zielhilfe auf dem Handy
 if(touch){let best=.11,aim;for(const f of foes){const c=f.p.clone().setY(f.h),d=c.clone().sub(pos).normalize(),a=d.angleTo(dir);if(a<best&&sees(pos,f.p)){best=a;aim=d}}if(aim)dir.copy(aim)}
 for(let n=0;n<w.pel;n++){const d=dir.clone().add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(w.spread)).normalize();let hit=null,q=pos.clone(),t=0;
  for(;t<50;t+=.25){q.copy(pos).addScaledVector(d,t);if(q.y<0||q.y>4||wallAt(q.x,q.z))break;hit=foes.find(f=>Math.hypot(q.x-f.p.x,q.z-f.p.z)<f.r*1.1&&Math.abs(q.y-f.h)<f.r*1.7);if(hit)break}
  const from=V(.02,-.17,-.9).applyMatrix4(cam.matrixWorld),len=from.distanceTo(q),beam=mesh(cy(weapon==1?.008:.028,weapon==1?.008:.028,len,6),new T.MeshBasicMaterial({color:w.c,toneMapped:false,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}),0,0,0,world);beam.position.copy(from).lerp(q,.5);beam.quaternion.setFromUnitVectors(V(0,1,0),q.clone().sub(from).normalize());fx.push({o:beam,v:V(0,0,0),t:.05,g:0});
  if(hit){play('ping',.45,rnd(.9,1.3),.07);hit.hp-=w.dmg;hit.flash=.08;hit.awake=true;sparks(q,'#ffd060',3,.07);$('cross').className='hit';setTimeout(()=>$('cross').className='',90);if(hit.hp<=0)kill(hit)}else if(t<50)impact(q,d,w.c)}}
function kill(f){play('boom',1.2,f.k=='B'?.7:1);thump(1,.7,120);const i=foes.indexOf(f);if(i<0)return;foes.splice(i,1);world.remove(f.o);const c=f.p.clone().setY(f.h);sparks(c,'#ff8a20',18,.18);{const q=glow('#ffb050',1,world,c.x,c.y,c.z,1);fx.push({o:q,v:V(0,0,0),t:.35,g:0,grow:16});const r=mesh(new T.TorusGeometry(.4,.05,6,28),GL('#ffd080'),c.x,.1,c.z,world);r.rotation.x=Math.PI/2;fx.push({o:r,v:V(0,0,0),t:.4,g:0,grow:9});const d=mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.5,depthWrite:false}),c.x,.012+Math.random()*.008,c.z,world);d.rotation.x=-Math.PI/2}sparks(c,'#8a8f9a',14,.22);debris(c,f);score+=f.pts;if(Math.random()<.35)addItem(Math.random()<.5?'+':'m',f.p.x,f.p.z);
 if(!foes.length){portal=mesh(new T.TorusGeometry(1.2,.18,10,40),GL('#60ff90'),f.p.x,1.5,f.p.z,world);toast('Deck gesäubert – durch das grüne Portal!');tone(300,900,.6,.15,'triangle')}}
function hurt(d){if(state!='run')return;hp-=d;armorFlash=.35;shake=Math.max(shake,.7);play('hurt',.9,1,.15);thump(.5,.2,90);if(hp<=0){hp=0;end('Ausgefallen','Nochmal dieses Deck')}}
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
function step(dt){time+=dt;cool-=dt;kick=Math.max(0,kick-dt*(weapon==1?2.6:7));armorFlash=Math.max(0,armorFlash-dt);flashT-=dt;if(flashT<=0){fOut.visible=fIn.visible=false;if(flash)flash.visible=false}mzl.intensity*=Math.max(0,1-dt*16);shake=Math.max(0,shake-dt*4);punch=Math.max(0,punch-dt*32);
 for(let i=casings.length;i--;){const c=casings[i];c.t-=dt;c.v.y-=11*dt;c.o.position.addScaledVector(c.v,dt);c.o.rotation.x+=14*dt;c.o.rotation.z+=9*dt;if(c.o.position.y<.04){c.o.position.y=.04;c.v.multiplyScalar(.5);c.v.y*=-1}if(c.t<0){world.remove(c.o);casings.splice(i,1)}}
 let f=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+my,s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+mx;if(keys.ArrowLeft)yaw+=2.4*dt;if(keys.ArrowRight)yaw-=2.4*dt;
 const l=Math.max(1,Math.hypot(f,s)),sp_=(keys.ShiftLeft?8.5:6)*dt;if(f||s){move(pos,(s*Math.cos(yaw)+f*Math.sin(yaw))/l*sp_,(-s*Math.sin(yaw)+f*Math.cos(yaw))/l*sp_,.6);bob+=dt*10}
 cam.position.copy(pos).y+=Math.sin(bob)*.06;cam.rotation.set(pitch+punch*.006+rnd(-.014,.014)*shake,yaw+rnd(-.012,.012)*shake,rnd(-.018,.018)*shake);cam.position.x+=rnd(-.04,.04)*shake;cam.position.y+=rnd(-.04,.04)*shake;const fov=(cam.aspect<1?90:72)+punch;if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}placeGun(Math.sin(bob*.5)*.025,Math.abs(Math.cos(bob*.5))*.022-kick*.05,kick*.24);gun.rotation.set(.13+kick*(weapon==1?.42:.24),.03,rnd(-.02,.02)*kick);cam.updateMatrixWorld();
 if(firing)fire();
 if(pump)pump.position.z=Math.sin(Math.min(1,Math.max(0,1-cool/.75))*Math.PI)*(weapon==1&&cool>0?.11:0);if(spin&&cool>0)spin.rotation.z+=dt*22;
 for(const f of fans)f.rotation.z+=dt*6;cores.forEach((c,i)=>{c.rotation.x+=dt*(i+1)*.7;c.rotation.y+=dt*(2-i*.5)});if(dust)dust.position.y=Math.sin(time*.3)*.25;
 for(const q of steam)if(Math.random()<dt*2&&Math.hypot(q[0]-pos.x,q[2]-pos.z)<24){const o=glow('#8a96aa',.3,world,q[0],q[1],q[2],.22);fx.push({o,v:V(rnd(-.2,.2),1,rnd(-.2,.2)),t:1.2,g:0,grow:.9,smoke:1})}
 for(const e of foes){e.t+=dt;e.flash-=dt;const dx=pos.x-e.p.x,dz=pos.z-e.p.z,d=Math.hypot(dx,dz),see=d<30&&sees(e.p,pos);if(see&&d<24)e.awake=true;e.o.visible=!(e.flash>0&&e.flash%.04>.02);const bar=e.o.userData.bar;bar.visible=e.hp<e.max;bar.scale.set(.9*e.hp/e.max,.07,1);
  if(!e.awake){e.o.rotation.y+=dt*.4;continue}e.o.rotation.y=Math.atan2(dx,dz);if(see)e.last={x:pos.x,z:pos.z};const tx=e.last?.x??e.p.x,tz=e.last?.z??e.p.z,ld=Math.hypot(tx-e.p.x,tz-e.p.z);
  let vx=0,vz=0;if(!see&&ld>.5){vx=(tx-e.p.x)/ld;vz=(tz-e.p.z)/ld}else if(see){const want=e.k=='b'?9:e.k=='c'?3:7;if(d>want){vx=dx/d;vz=dz/d}if(Math.random()<dt*.6)e.side*=-1;vx+=dz/d*e.side*.7;vz-=dx/d*e.side*.7}
  const ox=e.p.x,oz=e.p.z;move(e.p,vx*e.sp*dt,vz*e.sp*dt,e.r*.8);if(Math.hypot(e.p.x-ox,e.p.z-oz)<e.sp*dt*.3)e.side*=-1;
  if(e.k=='b'){e.p.y=2.1+Math.sin(e.t*3)*.3;e.o.userData.legs.forEach(r=>r.rotation.y+=dt*30)}else{const run=vx||vz;e.o.userData.legs.forEach((g,i)=>{const a=e.t*7+i*Math.PI;g.rotation.x=run?Math.sin(a)*.5:0;const kn=g.getObjectByName('knee');if(kn)kn.rotation.x=run?Math.max(0,Math.cos(a))*.9:.05});
   const b=e.o.userData.body;b.position.y=run?Math.abs(Math.sin(e.t*7))*.05:Math.sin(e.t*2)*.012;b.rotation.y=run?Math.sin(e.t*7)*.08:0}
  e.cd-=dt;if(e.cd<0&&see){e.cd=e.rate*rnd(.8,1.3);const n=e.k=='B'?5:1;for(let i=0;i<n;i++){const from=e.p.clone().setY(e.h),dir=pos.clone().sub(from).normalize().applyAxisAngle(V(0,1,0),(i-(n-1)/2)*.16);const o=mesh(sp(e.k=='c'?.3:.18),GL(e.k=='B'?'#ff40ff':'#ff5030'),from.x,from.y,from.z,world);glow(e.k=='B'?'#ff40ff':'#ff5030',1.3,o,0,0,0);shots.push({o,v:dir.multiplyScalar(e.k=='c'?11:14),dmg:e.dmg})}play('enemy',.55*Math.max(.15,1-d/30),e.k=='B'?.7:1,.09)}}
 shots=shots.filter(b=>{b.o.position.addScaledVector(b.v,dt);const p=b.o.position;if(wallAt(p.x,p.z)||p.y<0||p.y>4){world.remove(b.o);return false}if(Math.hypot(p.x-pos.x,p.y-1.3,p.z-pos.z)<.75){hurt(b.dmg);world.remove(b.o);return false}return true});
 items=items.filter(it=>{it.g.rotation.y+=dt*2;it.g.position.y=.8+Math.sin(time*3+it.g.position.x)*.12;if(Math.hypot(it.g.position.x-pos.x,it.g.position.z-pos.z)>1.3)return true;
  if(it.c=='+'){if(hp>=100)return true;hp=Math.min(100,hp+30);toast('+30 Leben')}else if(it.c=='m'){ammo[1]+=10;ammo[2]+=50;toast('Munition')}else{const n=+it.c-1;have[n]=true;weapon=n;ammo[n]+=n==1?14:80;toast(WEAP[n].n+' gefunden!')}tone(500,1100,.2,.12,'triangle');viewmodel();world.remove(it.g);return false});
 fx=fx.filter(p=>{p.t-=dt;if(p.spin){p.o.rotation.x+=p.spin*dt;p.o.rotation.z+=p.spin*.7*dt}if(p.grow){p.o.scale.addScalar(p.grow*dt);if(p.o.isSprite)p.o.material.opacity=p.smoke?p.t*.18:p.t*2.8}p.v.y-=p.g*dt;p.o.position.addScaledVector(p.v,dt);if(p.g&&p.o.position.y<.05){p.o.position.y=.05;p.v.multiplyScalar(.5)}if(p.t<0){world.remove(p.o);if(!p.o.isSprite)p.o.geometry.dispose();return false}return true});
 if(portal){portal.rotation.y+=dt*2;if(Math.hypot(portal.position.x-pos.x,portal.position.z-pos.z)<1.4){tone(200,1200,.7,.15,'sine');lvl==MAPS.length-1?end('STATION GERETTET!','Neues Spiel',true):end('Deck geschafft','Nächstes Deck',true)}}}
const mm=$('map').getContext('2d');
function hud(){$('hp').textContent=`✚ ${Math.ceil(hp)}`;$('hp').style.color=hp<35?'#ff5a5a':'#8dffb0';$('left').textContent=`🤖 ${foes.length}   ★ ${score}`;$('hurt').style.opacity=armorFlash*1.8;
 const k=120/Math.max(grid[0].length,grid.length);mm.clearRect(0,0,120,120);mm.fillStyle='#9ab8d055';grid.forEach((r,j)=>r.forEach((c,i)=>{if(c=='#')mm.fillRect(i*k,j*k,k,k)}));
 const dot=(x,z,c,r)=>{mm.fillStyle=c;mm.beginPath();mm.arc(x/S*k,z/S*k,r,0,7);mm.fill()};foes.forEach(f=>dot(f.p.x,f.p.z,'#ff4040',f.k=='B'?5:2.5));items.forEach(i=>dot(i.g.position.x,i.g.position.z,'#ffd040',2));if(portal)dot(portal.position.x,portal.position.z,'#60ff90',5);
 mm.save();mm.translate(pos.x/S*k,pos.z/S*k);mm.rotate(-yaw);mm.fillStyle='#fff';mm.beginPath();mm.moveTo(0,-6);mm.lineTo(4,4);mm.lineTo(-4,4);mm.fill();mm.restore()}
load(0);viewmodel();hp=100;
let last=0;rn.setAnimationLoop(ms=>{const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(state=='run')step(dt);else if(state!='shot'){cam.position.copy(pos);cam.rotation.set(pitch,yaw,0);placeGun();gun.rotation.set(.13,.03,0)}hud();comp.render()});
window.KW={freeze(){state="shot"},arm(n){have=[true,true,true];weapon=n;viewmodel()},get s(){return{state,lvl,hp,foes:foes.length,score}},foes:()=>foes,pos,aim(y,p){yaw=y;pitch=p||0},fire,step,god(){hp=1e9},kill,portal:()=>portal,sees,begin};
