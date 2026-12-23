import * as T from 'three';
import s_a_fire from './sound/a_fire.mp3';
import s_a_wake from './sound/a_wake.mp3';
import s_b_charge from './sound/b_charge.mp3';
import s_b_fire from './sound/b_fire.mp3';
import s_b_hum from './sound/b_hum.mp3';
import s_boom_n from './sound/boom_n.mp3';
import s_boss_fire from './sound/boss_fire.mp3';
import s_boss_wake from './sound/boss_wake.mp3';
import s_c_fire from './sound/c_fire.mp3';
import s_c_wake from './sound/c_wake.mp3';
import s_casing from './sound/casing.mp3';
import s_clang from './sound/clang.mp3';
import s_die_a from './sound/die_a.mp3';
import s_die_b from './sound/die_b.mp3';
import s_die_c from './sound/die_c.mp3';
import s_hurt from './sound/hurt.mp3';
import s_pickup from './sound/pickup.mp3';
import s_ping from './sound/ping.mp3';
import s_rocket from './sound/rocket.mp3';
import s_room from './sound/room.mp3';
import s_step_a from './sound/step_a.mp3';
import s_step_c from './sound/step_c.mp3';
import s_switch from './sound/switch.mp3';
import s_w0 from './sound/w0.mp3';
import s_w1 from './sound/w1.mp3';
import s_w1r from './sound/w1r.mp3';
import s_w2 from './sound/w2.mp3';
import s_w2s from './sound/w2s.mp3';
import s_walk1 from './sound/walk1.mp3';
import s_walk2 from './sound/walk2.mp3';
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
const comp=new EffectComposer(rn),bloom=new UnrealBloomPass(new T.Vector2(innerWidth/2,innerHeight/2),.5,.45,.92);comp.addPass(new RenderPass(sc,cam));comp.addPass(bloom);comp.addPass(new OutputPass());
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
const SND={a_fire:s_a_fire,a_wake:s_a_wake,b_charge:s_b_charge,b_fire:s_b_fire,b_hum:s_b_hum,boom_n:s_boom_n,boss_fire:s_boss_fire,boss_wake:s_boss_wake,c_fire:s_c_fire,c_wake:s_c_wake,casing:s_casing,clang:s_clang,die_a:s_die_a,die_b:s_die_b,die_c:s_die_c,hurt:s_hurt,pickup:s_pickup,ping:s_ping,rocket:s_rocket,room:s_room,step_a:s_step_a,step_c:s_step_c,switch:s_switch,w0:s_w0,w1:s_w1,w1r:s_w1r,w2:s_w2,w2s:s_w2s,walk1:s_walk1,walk2:s_walk2};
let ac,out,rev,hum;const buf={},lastS={};
function audio(){if(ac){if(ac.state!='running')ac.resume();return}ac=new AudioContext();ac.resume();
 const lim=ac.createDynamicsCompressor(),vol=ac.createGain();lim.threshold.value=-8;lim.ratio.value=6;lim.attack.value=.004;lim.release.value=.15;vol.gain.value=.62;out=ac.createGain();out.connect(lim).connect(vol).connect(ac.destination);
 // Hall einer Stahlhalle
 const n=ac.sampleRate*1.3|0,ir=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){const w=(Math.random()*2-1)*Math.exp(-i/n*6.5);l+=(w-l)*.55;d[i]=l*(i<n*.02?.3:1)}}
 rev=ac.createConvolver();rev.buffer=ir;const wet=ac.createGain();wet.gain.value=.3;rev.connect(wet).connect(out);
 for(const[k,u]of Object.entries(SND))ac.decodeAudioData(Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer,b=>{buf[k]=b;if(k=='room'||k=='b_hum'){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;g.gain.value=k=='room'?.35:0;s.connect(g).connect(out);s.start();if(k=='b_hum')hum=g}},()=>toast('Ton-Fehler '+k))}
for(const ev of['pointerdown','touchend','click','keydown'])addEventListener(ev,()=>{if(ac&&ac.state!='running')ac.resume()},true);
// p = Ort der Quelle: Lautstärke, Richtung und Höhen folgen der Entfernung
function play(k,v=1,rate=1,gap=0,p){if(!ac||!buf[k]||ac.currentTime-(lastS[k]||-9)<gap)return;lastS[k]=ac.currentTime;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.playbackRate.value=rate*rnd(.95,1.05);let n=s,wet=.5;
 if(p){const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz);if(d>34)return;v/=1+d*.11;wet=.5+d*.06;const f=ac.createBiquadFilter(),q=ac.createStereoPanner();f.type='lowpass';f.frequency.value=19000/(1+d*.12);q.pan.value=d<.5?0:Math.max(-.85,Math.min(.85,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d));n=s.connect(f).connect(q)}
 g.gain.value=v;n.connect(g);g.connect(out);const w=ac.createGain();w.gain.value=wet;g.connect(w).connect(rev);s.start()}
function thump(v,d=.18,f=120){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(42,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(out);o.start(n);o.stop(n+d)}
// ---------- Roboter ----------
const KINDS={a:{hp:60,sp:3.2,dmg:4,rate:1.7,r:.6,pts:100,h:1.2},b:{hp:40,sp:4,dmg:10,rate:2.4,r:.6,pts:150,h:2.1},c:{hp:220,sp:1.8,dmg:20,rate:2.6,r:.9,pts:300,h:1.6},B:{hp:1100,sp:1.6,dmg:14,rate:1.7,r:1.4,pts:2000,h:2.3}};
// ---------- Material & Formteile ----------
const env=new T.PMREMGenerator(rn).fromScene(new RoomEnvironment(),.04).texture;
const cvTex=(n,fn,rep,col)=>{const c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n);const t=new T.CanvasTexture(c);if(col)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;return t};
// abgenutztes Metall: Paneelfugen, Nieten, Kratzer, Rost- und Ölspuren
function wear(g,n,lines,col){g.fillStyle=col?'#d6d6d6':'#8c8c8c';g.fillRect(0,0,n,n);
 for(let i=0;i<260;i++){const r=rnd(6,60),x=rnd(0,n),y=rnd(0,n),q=g.createRadialGradient(x,y,0,x,y,r),d=Math.random()<.6;q.addColorStop(0,`rgba(${d?'20,14,10':'255,250,240'},${rnd(.04,.16)})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
 if(lines){let sx=11;const R=()=>(sx=sx*16807%2147483647)/2147483647;for(const[x,y,w,h]of[[0,0,.55,.4],[.55,0,.45,.62],[0,.4,.3,.6],[.3,.4,.25,.3],[.3,.7,.7,.3],[.55,.62,.45,.08]]){g.strokeStyle='rgba(0,0,0,.85)';g.lineWidth=n/110;g.strokeRect(x*n,y*n,w*n,h*n);g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=n/260;g.strokeRect(x*n+n/90,y*n+n/90,w*n-n/45,h*n-n/45);for(const a of[.04,w-.04])for(const b of[.04,h-.04]){if(h<.1)continue;g.fillStyle='#111';g.beginPath();g.arc((x+a)*n,(y+b)*n,n/85,0,7);g.fill();g.fillStyle='#f4f4f4';g.beginPath();g.arc((x+a)*n-1,(y+b)*n-1,n/140,0,7);g.fill()}if(R()<.6){g.fillStyle='rgba(0,0,0,.7)';for(let i=0;i<5;i++)g.fillRect((x+w*.3)*n,(y+h*.35+i*.022)*n,w*.4*n,n/130)}}}
 for(let i=0;i<34;i++){const x=rnd(0,n),y=rnd(0,n),l=rnd(20,110),q=g.createLinearGradient(0,y,0,y+l);q.addColorStop(0,`rgba(${col?'70,32,12':'30,30,30'},${rnd(.2,.5)})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x,y,rnd(1,5),l)}
 for(let i=0;i<420;i++){g.strokeStyle=`rgba(${Math.random()<.7?'255,255,255':'0,0,0'},${rnd(.1,.55)})`;g.lineWidth=rnd(.4,1.5);const x=rnd(0,n),y=rnd(0,n),a=rnd(-.5,.5);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*rnd(4,46),y+Math.sin(a)*rnd(4,46));g.stroke()}}
const TX={bot:{map:cvTex(512,(g,n)=>wear(g,n,1,1),1.5,1),r:cvTex(512,(g,n)=>wear(g,n,1),1.5)},gun:{map:cvTex(512,(g,n)=>wear(g,n,0,1),5,1),r:cvTex(512,(g,n)=>wear(g,n,0),5)}};
const wood=cvTex(256,(g,n)=>{g.fillStyle='#6a3a1a';g.fillRect(0,0,n,n);for(let i=0;i<150;i++){g.strokeStyle=`rgba(${Math.random()<.6?'30,12,4':'170,100,50'},${rnd(.15,.5)})`;g.lineWidth=rnd(.6,3);const y=rnd(0,n),a=rnd(3,12);g.beginPath();for(let x=0;x<=n;x+=8)g.lineTo(x,y+Math.sin(x*.03+i)*a);g.stroke()}},4,1);
let pset='bot';const uRim={value:new T.Color('#38c8ff')},uT={value:0};
const mats={},PBR=(c,metal=.85,rough=.6,e=.3)=>mats[pset+c+metal+rough+e]??=(()=>{const x=TX[pset],m=new T.MeshStandardMaterial({color:c,map:x.map,metalness:metal,roughness:Math.min(1,rough*1.5),roughnessMap:x.r,bumpMap:x.r,bumpScale:pset=='bot'?2.2:.7,envMap:env,envMapIntensity:e*(pset=='bot'?1.5:1.25)});
 // Lichtkante, damit sich dunkle Panzer vom Hintergrund abheben
 if(pset=='bot')m.onBeforeCompile=s=>{s.uniforms.uRim=uRim;s.fragmentShader=s.fragmentShader.replace('void main() {','uniform vec3 uRim;\nvoid main() {').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat rr=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.5);totalEmissiveRadiance+=uRim*rr*.3;')};return m})();
const glm={},G=(c,k=1)=>glm[c+k]??=(()=>{const m=GL(c);m.color.multiplyScalar(k);return m})();
const rb=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,2,r??Math.min(w,h,d)*.2),torus=(a,b,s=24)=>new T.TorusGeometry(a,b,8,s),caps=(r,l)=>new T.CapsuleGeometry(r,l,4,10);
const ext=(pts,w,bv)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),{depth:w-2*bv,bevelThickness:bv,bevelSize:bv,bevelSegments:2}).translate(0,0,-(w-2*bv)/2);
// Seitenprofil [vorn, oben] · Platte [rechts, oben] · gespiegelte Frontplatte aus der rechten Hälfte
const prof=(pts,w,bv=.008)=>ext(pts,w,bv).rotateY(Math.PI/2),pl=(pts,s,d,bv=.012)=>ext(pts.map(p=>[p[0]*s,p[1]]),d,bv),fr=(h,d,bv=.03)=>ext([...h,...h.slice().reverse().map(p=>[-p[0],p[1]])],d,bv);
// ---------- Lichtstrahlen ----------
const beamGeo=new T.CylinderGeometry(1,1,1,18,1,true),beamMat=(c,p,k,wave=0)=>new T.ShaderMaterial({uniforms:{c:{value:new T.Color(c)},o:{value:1},t:uT},transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,side:T.DoubleSide,
 vertexShader:`varying vec3 vN,vP,vA;varying float y;void main(){vN=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);vP=q.xyz;vA=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);y=uv.y;gl_Position=projectionMatrix*q;}`,
 fragmentShader:`uniform vec3 c;uniform float o,t;varying vec3 vN,vP,vA;varying float y;void main(){vec3 v=normalize(-vP);v=normalize(v-vA*dot(v,vA));float f=pow(max(dot(normalize(vN),v),0.),${p.toFixed(1)});float w=1.-${wave.toFixed(2)}*(.5+.5*sin(y*90.-t*70.)*sin(y*37.+t*41.));gl_FragColor=vec4(c*f*o*w*${k.toFixed(2)},1.);}`});
const place=(o,a,b,r)=>{o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());o.scale.set(r,a.distanceTo(b),r)};
function beam(a,b,col,r,life,wave=.35){const g=new T.Group(),ms=[];for(const[k,c,p,i]of[[4.5,col,2.6,.55],[1.8,col,1.6,1.8],[.7,'#ffffff',1,2.6]]){const m=beamMat(c,p,i,wave),o=new T.Mesh(beamGeo,m);place(o,a,b,r*k);g.add(o);ms.push(m)}world.add(g);fx.push({o:g,v:V(0,0,0),t:life,g:0,beam:life,ms});return g}
// gezackter Blitz entlang der Strecke
function bolt(a,b,col,r,life,j=.16){const n=Math.max(4,Math.min(12,a.distanceTo(b)*1.1|0)),m=beamMat(col,1,2.4),g=new T.Group();let p=a.clone();for(let i=1;i<=n;i++){const q=a.clone().lerp(b,i/n);if(i<n)q.add(V(rnd(-j,j),rnd(-j,j),rnd(-j,j)));const o=new T.Mesh(beamGeo,m);place(o,p,q,r);g.add(o);p=q}world.add(g);fx.push({o:g,v:V(0,0,0),t:life,g:0,beam:life,ms:[m]})}
// Lichtkegel (Lampen, Sehschlitze)
const coneMat=(c,k)=>new T.ShaderMaterial({uniforms:{c:{value:new T.Color(c)},t:uT},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,
 vertexShader:`varying vec3 vN,vP;varying float y;varying vec3 w;void main(){mat4 m=modelViewMatrix;vec4 l=vec4(position,1.);\n#ifdef USE_INSTANCING\nm=m*instanceMatrix;l=instanceMatrix*l;\n#endif\nvN=normalize(mat3(m)*normal);vec4 q=m*vec4(position,1.);vP=q.xyz;w=l.xyz;y=uv.y;gl_Position=projectionMatrix*q;}`,
 fragmentShader:`uniform vec3 c;uniform float t;varying vec3 vN,vP,w;varying float y;void main(){float f=pow(abs(dot(normalize(vN),normalize(-vP))),1.8);float d=.8+.2*sin(w.x*3.+w.y*2.+t*.8)*sin(w.z*3.7-t*.6);float n=smoothstep(.6,2.2,-vP.z);gl_FragColor=vec4(c*f*d*n*y*y*exp(vP.z*.045)*${k.toFixed(2)},1.);}`});
const shadowTex=cvTex(128,(g,n)=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(0,0,0,.95)');r.addColorStop(.5,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,n,n)},1);
const at=(g,m,p,x,y,z,rx=0,ry=0,rz=0)=>{const o=mesh(g,m,x,y,z,p);o.rotation.set(rx,ry,rz);return o};
const strut=(p,a,b,r,m)=>{const A=V(...a),B=V(...b),o=mesh(cy(r,r,A.distanceTo(B),10),m,0,0,0,p);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return o};
const piston=(p,a,b,r)=>{strut(p,a,b,r*.55,PBR('#9aa0ac',1,.38,.45));strut(p,a,V(...a).lerp(V(...b),.55).toArray(),r,PBR('#23262d'))};
const cable=(p,pts,r=.025,c='#101216')=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),16,r,6),PBR(c,.2,.8,.4),0,0,0,p);
// gleiche Materialien je Gelenk zusammenfassen (flüssig auf dem Handy)
function weld(g){const by=new Map();for(const o of[...g.children]){if(o.isGroup){weld(o);continue}if(!o.isMesh||o.userData.keep||o.children.length)continue;o.updateMatrix();const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrix);(by.get(o.material)??by.set(o.material,[]).get(o.material)).push(q);g.remove(o)}
 for(const[m,l]of by)g.add(new T.Mesh(mergeGeometries(l),m));return g}
const bots={};
function robot(k){bots[k]??=makeRobot(k);const g=bots[k].clone(true),legs=[];g.traverse(o=>{if(o.name=='leg')legs.push(o)});const col=k=='B'?'#c040ff':'#ff2a10';
 const bar=new T.Sprite(new T.SpriteMaterial({color:'#ff4040'}));bar.position.y=k=='b'?1:2.95;bar.visible=false;g.add(bar);
 const sh=new T.Mesh(new T.PlaneGeometry(2.6,2.6),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.03/g.scale.y;g.add(sh);
 // Suchscheinwerfer
 const cone=new T.Mesh(new T.CylinderGeometry(.05,1.1,5,20,1,true).translate(0,-2.5,0),coneMat(col,k=='b'?.5:.38));cone.position.set(0,k=='b'?.03:2.2,k=='b'?.6:.5);cone.rotation.x=-Math.PI/2+.13;g.add(cone);
 const gl=glow(col,k=='b'?.6:.45,g,0,k=='b'?.03:2.2,k=='b'?.7:.62,.32);
 g.userData={legs,bar,sh,cone,gl,body:g.getObjectByName('body')};return g}
function makeRobot(k){const g=new T.Group(),iron=PBR({a:'#6a6f78',b:'#5a606c',c:'#6e4a3e',B:'#4a4560'}[k],.7,.62,.4),dark=PBR('#2c2f37',.8,.6,.35),black=PBR('#101114',.5,.8,.2),steel=PBR('#7e848f',1,.45,.45),rust=PBR({a:'#9a3416',b:'#8a2418',c:'#b01c0c',B:'#6420b0'}[k],.45,.6,.3),
  hot=G(k=='B'?'#c030ff':'#ff0a00',2.2),ember=G(k=='B'?'#8a40ff':'#ff6a10',1.7);
 const spike=(p,x,y,z,rx,ry,rz,l=.22,r=.045)=>at(cy(0,r,l,7),steel,p,x,y,z,rx,ry,rz);
 const horn=(p,pts,r)=>{for(let i=0;i<pts.length-1;i++){const A=V(...pts[i]),B=V(...pts[i+1]),n=pts.length-1,o=mesh(cy(r*(1-(i+1)/n),r*(1-i/n),A.distanceTo(B)*1.06,9),steel,0,0,0,p);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize())}};
 if(k=='b'){const b=new T.Group();b.name='body';g.add(b);
  at(prof([[-.5,.02],[-.2,.24],[.25,.18],[.62,-.02],[.3,-.16],[-.35,-.14]],.4,.05),iron,b,0,0,0);at(prof([[-.34,.2],[.2,.2],[.36,.09],[-.36,.13]],.24,.025),rust,b,0,.045,0);
  at(fr([[.13,.06],[.2,.02],[.12,-.07]],.1,.02),black,b,0,.02,.55);for(const s of[-1,1])at(bx(.13,.035,.05),hot,b,s*.075,.035,.62,0,0,s*.3);for(let i=-2;i<=2;i++)spike(b,i*.045,-.1,.55,Math.PI-.3,0,0,.13,.018);
  for(const s of[-1,1]){at(pl([[0,.04],[.62,.12],[.86,.3],[.7,-.02],[.3,-.08],[0,-.06]],s,.36,.02),dark,b,s*.12,.02,-.08,.12);at(pl([[.08,.06],[.55,.13],[.5,.05],[.1,.0]],s,.3,.012),iron,b,s*.14,.05,-.02,.12);
   at(pl([[0,0],[.1,.02],[.2,.44],[.12,.4]],s,.2,.01),rust,b,s*.8,.12,-.14);spike(b,s*.9,.12,.24,Math.PI/2,0,0,.5,.03);
   // Mantelturbinen
   at(cy(.2,.17,.3,20),dark,b,s*.5,-.02,-.34,Math.PI/2);at(torus(.2,.03,24),steel,b,s*.5,-.02,-.2);at(cy(.15,.15,.02,20),ember,b,s*.5,-.02,-.495,Math.PI/2);for(let i=0;i<8;i++)at(bx(.15,.012,.05),steel,b,s*.5+Math.cos(i*.785)*.09,-.02+Math.sin(i*.785)*.09,-.2,0,0,i*.785);at(cy(0,.05,.12,10),steel,b,s*.5,-.02,-.16,Math.PI/2);
   // Strahler unter dem Rumpf
   at(rb(.17,.17,.46),iron,b,s*.3,-.22,.1);at(cy(.055,.07,.34,14),dark,b,s*.3,-.22,.46,Math.PI/2);for(let i=0;i<4;i++)at(torus(.068,.012,16),i%2?ember:steel,b,s*.3,-.22,.36+i*.07);at(sp(.04),hot,b,s*.3,-.22,.63);cable(b,[[s*.12,.18,-.25],[s*.34,.2,-.1],[s*.36,-.12,.02]],.026);piston(b,[s*.14,-.08,-.1],[s*.28,-.2,-.06],.03)}
  for(let i=0;i<5;i++)at(prof([[-.06,0],[.05,0],[-.12,.2]],.022,.004),steel,b,0,.22-Math.abs(i-2)*.02,-.34+i*.11);return weld(g)}
 const body=new T.Group();body.name='body';g.add(body);const heavy=k!='a',w=k=='c'?1.18:1;
 // Becken, Bauchsegmente, Hydraulik
 at(fr([[.18,.1],[.27,.03],[.17,-.13],[.06,-.24]],.26,.035),iron,body,0,1.0,-.02);at(fr([[.07,.1],[.11,0],[.03,-.24]],.06,.018),rust,body,0,1,.15);
 for(let i=0;i<5;i++){const q=.1+i*.02;at(fr([[q,.022],[q+.02,-.01],[q-.02,-.028]],.22,.014),i%2?steel:dark,body,0,1.14+i*.066,0);spike(body,0,1.14+i*.066,-.2,-Math.PI/2,0,0,.15,.028)}
 for(const s of[-1,1]){piston(body,[s*.19,1.02,.03],[s*.3,1.5,.08],.042);cable(body,[[s*.08,1.04,.12],[s*.2,1.22,.22],[s*.12,1.44,.2]],.028,'#5a0f08');cable(body,[[s*.14,1,-.14],[s*.32,1.28,-.26],[s*.24,1.6,-.26]],.035);cable(body,[[s*.05,1.05,.14],[s*.1,1.24,.24],[s*.05,1.42,.22]],.018,'#8a6a20')}
 // Rumpf: dunkler Kern, geschichtete Brustplatten, Rippen, offener Reaktor
 at(fr([[.18*w,.36],[.38*w,.3],[.46*w,.08],[.35*w,-.18],[.16,-.32]],.44,.06),dark,body,0,1.75,-.02);
 for(const s of[-1,1]){at(pl([[.07,.31],[.36*w,.27],[.47*w,.08],[.38*w,-.05],[.17,-.1],[.05,.04]],s,.12,.038),iron,body,0,1.76,.25,-.14,s*.2);at(pl([[.15,.25],[.33*w,.22],[.4*w,.1],[.22,.09]],s,.06,.012),rust,body,0,1.76,.335,-.14,s*.2);
  for(const[x,y]of[[.12,1.99],[.35*w,1.95],[.4*w,1.76]])at(cy(.022,.022,.03,6),steel,body,s*x,y,.33-(x-.1)*.18,Math.PI/2);
  for(let i=0;i<4;i++){at(rb(.23,.034,.12),steel,body,s*.23,1.66-i*.06,.24-i*.012,0,s*.42,s*.3);at(bx(.17,.018,.05),ember,body,s*.225,1.63-i*.06,.25-i*.012,0,s*.42,s*.3)}
  at(pl([[.0,.2],[.1,.14],[.12,-.16],[0,-.22]],s,.36,.025),iron,body,s*.42*w,1.7,-.04,0,0,-s*.05);
  at(cy(.08,.11,.5,12),dark,body,s*.22,2.0,-.42,-.4);at(torus(.08,.02,14),steel,body,s*.22,2.23,-.52,Math.PI/2-.4);at(cy(.062,.062,.03,12),ember,body,s*.22,2.235,-.522,-.4)}
 at(cy(.15,.17,.14,8),black,body,0,1.66,.3,Math.PI/2);at(torus(.145,.024,8),steel,body,0,1.66,.375);at(sp(.1),hot,body,0,1.66,.33);for(let i=0;i<4;i++)at(prof([[0,.0],[.05,.0],[.03,.11],[0,.12]],.03,.004),black,body,Math.sin(i*1.571+.785)*.07,1.66+Math.cos(i*1.571+.785)*.07,.35,0,0,-(i*1.571+.785)+Math.PI);
 at(rb(.56*w,.5,.24),dark,body,0,1.78,-.32);for(let i=0;i<6;i++)at(bx(.36,.03,.05),steel,body,0,1.6+i*.07,-.45);at(fr([[.2,.1],[.3,.02],[.22,-.07]],.14,.03),iron,body,0,2.1,.08,-.35);
 for(let i=0;i<(k=='B'?5:3);i++)for(const s of[-1,1])at(prof([[-.06,0],[.06,0],[-.22,.34-i*.04]],.03,.006),steel,body,s*(.07+i*.1),2.08-i*.03,-.26,0,0,-s*.2*i);
 // Schädel
 const head=new T.Group();head.scale.setScalar({a:1.12,c:1.0,B:1.2}[k]);head.position.set(0,k=='c'?2.13:2.2,.24);body.add(head);
 at(cy(.09,.12,.2,12),black,head,0,-.14,-.12,.4);at(fr([[.06,.21],[.15,.13],[.17,0],[.11,-.09]],.32,.045),iron,head,0,.02,-.02);at(prof([[-.18,.06],[.14,.1],[.05,.17],[-.2,.14]],.07,.012),rust,head,0,.1,0);
 for(const s of[-1,1]){at(pl([[0,.0],[.15,.085],[.2,.05],[.03,-.05]],s,.1,.014),dark,head,0,.055,.19,0,s*.18);at(bx(.115,.036,.03),hot,head,s*.088,.022,.212,0,s*.2,s*.42);at(pl([[0,.1],[.05,.04],[.03,-.17],[-.03,-.1]],s,.2,.012),dark,head,s*.17,-.04,.02,0,s*.12);at(pl([[.0,.0],[.1,.12],[.06,-.06]],s,.05,.006),steel,head,s*.17,.08,-.08,0,-s*.5)}
 at(fr([[.055,.03],[.09,-.05],[.05,-.12]],.15,.022),steel,head,0,-.04,.17);for(const s of[-1,1]){at(bx(.018,.03,.02),black,head,s*.022,-.03,.255);cable(head,[[s*.05,-.12,.22],[s*.16,-.16,.12],[s*.13,-.16,-.1]],.014)}
 for(let i=-3;i<=3;i++){spike(head,i*.026,-.165,.225-Math.abs(i)*.012,Math.PI,0,0,.075,.014);if(i<3)spike(head,i*.026+.013,-.225,.21-Math.abs(i)*.012,0,0,0,.065,.013)}at(fr([[.07,.02],[.1,-.01],[.05,-.05]],.16,.016),dark,head,0,-.25,.13,.1);
 if(k=='a')for(const s of[-1,1])horn(head,[[s*.12,.16,-.04],[s*.2,.24,-.14],[s*.21,.3,-.3]],.035);
 if(k=='B')for(const s of[-1,1])horn(head,[[s*.12,.14,0],[s*.3,.22,-.04],[s*.42,.36,.02],[s*.4,.52,.14],[s*.32,.62,.24]],.065);
 // Schultern aus überlappenden Schalen
 for(const s of[-1,1]){const x=s*.6*w,gunArm=heavy||s==1;at(sp(.14),black,body,x,1.82,0);strut(body,[s*.34,1.8,0],[x,1.82,0],.1,dark);
  for(let i=0;i<3;i++){at(pl([[-.2,-.05],[-.17,.09],[-.02,.16],[.15,.1],[.22,-.09],[.13,-.06],[-.02,.02]],s,.5-i*.07,.03),i==1?rust:iron,body,x+s*(.0+i*.085),1.98-i*.1,0,0,0,-s*(.1+i*.32));}
  for(let i=0;i<3;i++)spike(body,x+s*(.0+i*.09),2.2-i*.05,-.1+i*.02,0,0,-s*(.25+i*.3),.32-i*.05,.05);for(const z of[-.16,.16])at(cy(.02,.02,.03,6),steel,body,x-s*.08,2.12,z,0,0,s*.3);
  strut(body,[x+s*.08,1.74,0],[x+s*.19,1.27,-.06],.085,dark);piston(body,[x-s*.02,1.76,.12],[x+s*.17,1.29,.06],.038);piston(body,[x+s*.1,1.74,-.14],[x+s*.22,1.3,-.16],.038);at(cy(.11,.11,.24,14),steel,body,x+s*.19,1.25,-.05,0,0,Math.PI/2);
  const ax=x+s*.2;cable(body,[[x,1.74,-.14],[x+s*.34,1.42,-.24],[ax,1.22,-.08]],.035);
  if(gunArm){at(prof([[-.14,.14],[.34,.15],[.44,.05],[.4,-.14],[-.08,-.16]],.3,.035),iron,body,ax,1.17,.04);at(rb(.18,.2,.24),black,body,ax,.98,.16);at(bx(.32,.03,.22),ember,body,ax,1.19,.2);
   const n=heavy?6:4;for(let i=0;i<n;i++){const a=i*6.283/n,dx=Math.cos(a)*.085,dy=Math.sin(a)*.085;at(cy(.032,.032,.56,10),steel,body,ax+dx,1.16+dy,.72,Math.PI/2);at(cy(.022,.022,.01,10),ember,body,ax+dx,1.16+dy,1.005,Math.PI/2)}for(const z of[.52,.74,.94])at(torus(.118,.025,18),dark,body,ax,1.16,z);at(cy(.035,.035,.52,8),black,body,ax,1.16,.72,Math.PI/2)}
  else{at(prof([[-.1,.1],[.3,.1],[.34,-.08],[-.04,-.12]],.22,.03),iron,body,ax,1.17,.04);at(prof([[.22,.02],[.62,.04],[1.06,-.16],[.6,-.1],[.24,-.1]],.035,.006),steel,body,ax,1.16,0);at(prof([[.3,-.02],[.86,-.09],[.3,-.06]],.05,.004),ember,body,ax,1.15,0);for(const q of[-1,1])at(prof([[.24,0],[.46,-.02],[.66,-.14],[.3,-.08]],.03,.004),steel,body,ax+q*.09,1.11,0)}
  // nach hinten geknickte Raubtierbeine mit Krallen
  const leg=new T.Group();leg.name='leg';leg.position.set(s*.29,.98,-.04);g.add(leg);at(sp(.13),black,leg,0,0,0);at(prof([[-.12,.06],[.16,.04],[.34,-.3],[.22,-.44],[.06,-.34]],.24,.035),iron,leg,s*.03,0,0);piston(leg,[0,0,-.14],[0,-.36,.1],.045);cable(leg,[[s*.14,0,-.06],[s*.22,-.2,.02],[s*.1,-.4,.14]],.03);
  const knee=new T.Group();knee.name='knee';knee.position.set(s*.03,-.38,.2);leg.add(knee);at(cy(.095,.095,.3,14),steel,knee,0,0,0,0,0,Math.PI/2);spike(knee,0,.04,.15,1.2,0,0,.28,.06);
  strut(knee,[0,0,0],[0,-.26,-.3],.075,dark);at(prof([[-.02,.02],[.1,-.02],[-.2,-.34],[-.34,-.24]],.2,.022),rust,knee,0,0,0);piston(knee,[0,-.04,-.14],[0,-.27,-.36],.03);spike(knee,0,-.25,-.42,-1.9,0,0,.22,.045);
  at(sp(.085),black,knee,0,-.27,-.3);strut(knee,[0,-.27,-.3],[0,-.52,-.1],.065,steel);at(prof([[-.2,.04],[.06,.08],[.12,-.03],[-.2,-.06]],.26,.025),iron,knee,0,-.52,0);
  for(const q of[-1,0,1]){strut(knee,[q*.07,-.52,-.08],[q*.15,-.555,.14],.04,dark);spike(knee,q*.17,-.57,.22,1.75,0,-q*.3,.2,.042)}spike(knee,0,-.57,-.32,-1.8,0,0,.18,.04)
  at(fr([[.07,.14],[.11,.02],[.05,-.24]],.05,.018),rust,knee,0,-.16,-.03,.86);at(pl([[-.05,.05],[.05,.03],[.07,-.26],[-.02,-.34]],s,.26,.02),dark,leg,s*.18,-.02,.06,-.35)}
 if(k=='c')for(const s of[-1,1]){at(rb(.36,.36,.5),iron,body,s*.55,2.36,-.12);at(rb(.38,.05,.3),rust,body,s*.55,2.55,-.12);for(let i=0;i<9;i++){const x=s*.55+(i%3-1)*.105,y=2.25+(i/3|0)*.105;at(torus(.042,.01,12),steel,body,x,y,.14);at(cy(0,.034,.08,10),i%2?rust:ember,body,x,y,.14,Math.PI/2)}strut(body,[s*.45,1.95,-.15],[s*.55,2.2,-.12],.06,steel)}
 if(k=='B')for(const s of[-1,1]){at(prof([[-.3,-.16],[.2,-.12],[.34,0],[.2,.14],[-.3,.18]],.34,.04),iron,body,s*.62,2.42,-.16);at(cy(.09,.12,.4,14),dark,body,s*.62,2.42,.22,Math.PI/2);for(let i=0;i<4;i++)at(torus(.115,.018,18),i%2?ember:steel,body,s*.62,2.42,.12+i*.09);at(sp(.075),hot,body,s*.62,2.42,.42);cable(body,[[s*.2,1.8,-.46],[s*.55,1.85,-.6],[s*.62,2.3,-.5]],.05)}
 g.scale.setScalar(k=='c'?1.3:k=='B'?1.5:1);return weld(g)}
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
const free=o=>o.traverse(q=>q.geometry?.dispose());
function addFoe(c,x,z){const K=KINDS[c],o=robot(c);o.position.set(x,c=='b'?2.1:0,z);world.add(o);foes.push({k:c,...K,hp:K.hp,max:K.hp,o,p:o.position,cd:rnd(.5,2),awake:false,flash:0,side:1,t:rnd(0,9)});return foes[foes.length-1]}
function load(n){if(world){sc.remove(world);free(world);marks.length=casings.length=0}world=new T.Group();sc.add(world);level=MAPS[n];grid=level.m.map(r=>[...r]);foes=[];later.length=0;shots=[];items=[];fx=[];portal=null;
 const W=grid[0].length,H=grid.length;sc.background=new T.Color('#07080c');sc.fog=new T.Fog('#07080c',20,62);
 world.add(new T.HemisphereLight('#dfe6ff','#4a3a34',2.1));
 const walls=[];grid.forEach((r,j)=>r.forEach((c,i)=>{if(c=='#'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>grid[j+b]?.[i+a]&&grid[j+b][i+a]!='#'))walls.push([i,j])}));
 const wt=wallTex(level.c),wi=new T.InstancedMesh(bx(S,4,S),new T.MeshStandardMaterial({map:wt,normalMap:relief(wt),metalness:.45,roughness:.5,emissiveMap:wt,emissive:'#ffffff',emissiveIntensity:.14}),walls.length),m=new T.Matrix4();walls.forEach(([i,j],k)=>wi.setMatrixAt(k,m.makeTranslation(i*S+S/2,2,j*S+S/2)));world.add(wi);
 for(const[y,rx,t,l]of[[0,1,'#2b2f38','#454c59'],[4,-1,'#181b22','#2a2f3a']]){const p=mesh(new T.PlaneGeometry(W*S,H*S),(ft=>new T.MeshStandardMaterial({map:ft,normalMap:relief(ft,3),roughness:.42,metalness:.55}))(floorTex(W,H,t,l)),W*S/2,y,H*S/2,world);p.rotation.x=-rx*Math.PI/2}
 const lamps=[];uRim.value.set(level.c);let lights=0;grid.forEach((r,j)=>r.forEach((c,i)=>{const x=i*S+S/2,z=j*S+S/2;if(c!='#'&&i%3==1&&j%3==1){mesh(bx(1.6,.08,.5),G('#dfefff',1.6),x,3.96,z,world);lamps.push([x,z]);if(lights<8&&(i+j)%2==0){lights++;const L=new T.PointLight(level.c,20,18,1.5);L.position.set(x,3.4,z);world.add(L)}}
  if(c=='P'){pos.set(x,1.6,z);yaw=[[0,-1],[0,1],[-1,0],[1,0]].map(([a,b])=>{let d=0;while(grid[j+b*(d+1)]?.[i+a*(d+1)]!='#'&&d<20)d++;return[d,Math.atan2(-a,-b)]}).sort((a,b)=>b[0]-a[0])[0][1];pitch=0}
  if(KINDS[c])addFoe(c,x,z);
  if('+m23'.includes(c)&&c!=' ')addItem(c,x,z)}));
 const lc=new T.Color(level.c).lerp(new T.Color('#ffffff'),.45),cn=new T.InstancedMesh(new T.CylinderGeometry(.42,1.7,3.8,28,1,true),coneMat(lc,.34),lamps.length),pg=new T.PlaneGeometry(4.6,4.6).rotateX(-Math.PI/2),po=new T.InstancedMesh(pg,new T.MeshBasicMaterial({map:glowTex,color:lc,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false}),lamps.length);
 lamps.forEach(([x,z],k)=>{cn.setMatrixAt(k,m.makeTranslation(x,2.02,z));po.setMatrixAt(k,m.makeTranslation(x,.02,z))});cn.frustumCulled=po.frustumCulled=false;world.add(cn,po);
 decorate();$('name').textContent=level.n}
function addItem(c,x,z){const g=new T.Group();g.position.set(x,.8,z);if(c=='+'){mesh(bx(.6,.6,.6),M('#eeeeee'),0,0,0,g);mesh(bx(.46,.14,.64),GL('#ff3040'),0,0,0,g);mesh(bx(.14,.46,.66),GL('#ff3040'),0,0,0,g)}else if(c=='m'){mesh(bx(.7,.45,.45),M('#3a6a3a'),0,0,0,g);for(const s of[-.2,0,.2])mesh(cy(.07,.07,.5),GL('#ffd040'),s,.05,0,g)}else{mesh(bx(.2,.25,1),M('#c8ccd6'),0,0,0,g);mesh(cy(.1,.1,.9),GL(c=='2'?'#ffb020':'#40f0ff'),0,.1,.1,g).rotation.x=Math.PI/2}
 const r=mesh(new T.TorusGeometry(.7,.03,6,24),GL('#ffd040'),0,-.6,0,g);r.rotation.x=Math.PI/2;glow('#ffd040',2.2,g,0,0,0,.35);world.add(g);items.push({c,g})}
// ---------- Waffen ----------
const WEAP=[{n:'Blaster',cd:.28,dmg:22,pel:1,spread:.004,c:'#40f0ff'},{n:'Schrot',cd:.75,dmg:14,pel:9,spread:.075,c:'#ffb020'},{n:'Impuls',cd:.09,dmg:13,pel:1,spread:.025,c:'#ff50d0'}];
const gun=new T.Group();cam.add(gun);
function placeGun(x=0,y=0,z=0){const k=.45,wide=Math.min(1,Math.max(0,(cam.aspect-.5)/1)),g=1.22+.33*wide,i=weapon;gun.scale.setScalar(k*g);gun.position.set((.1+.15*wide+x)*k,([-.25,-.245,-.285][i]-.03*wide+y)*k,([-.5,-.52,-.5][i]+z)*k)}
let tipP=V(0,0,-.6),pump,spin,spinV=0,coilM;
// Mündung in Weltkoordinaten (scheinbar gleiche Stelle, aber in Originalentfernung)
const muzzle=()=>{const c=cam.getWorldPosition(V(0,0,0));return gun.localToWorld(tipP.clone()).sub(c).multiplyScalar(2.2).add(c)};
function viewmodel(){pset='gun';for(const c of[...gun.children]){gun.remove(c);free(c)}const w=new T.Group(),steel=PBR('#7a808c',.95,.42,.55),gm=PBR('#3c4048',.95,.45,.6),blk=PBR('#1c1e23',.6,.6,.5),poly=PBR('#2a2d33',.15,.7,.45),chrome=PBR('#c4cad4',1,.25,.8),brass=PBR('#9c7228',1,.4,.55),glove=PBR('#23252a',.05,.85,.35),knuck=PBR('#444a55',.5,.5,.5),sleeve=PBR('#3b4632',0,.9,.35),paint=PBR(['#2f5a72','#5a2a16','#7a1f2c'][weapon],.55,.5,.5),led=G(WEAP[weapon].c,1.8),dim=G(WEAP[weapon].c,.55);
 const wd=mats.wood??=new T.MeshStandardMaterial({map:wood,roughness:.42,metalness:.05,envMap:env,envMapIntensity:.6});
 pump=new T.Group();spin=new T.Group();coilM=null;const H=Math.PI/2;
 const bolts=(x,l,r=.008)=>{for(const[z,y]of l)for(const s of[-1,1]){at(cy(r,r,.008,6),chrome,w,s*x,y,z,0,0,H);at(torus(r*1.35,r*.3,10),blk,w,s*x,y,z,0,H)}};
 const rail=(y,a,b)=>{at(bx(.036,.012,a-b),blk,w,0,y,(a+b)/2);for(let z=b+.008;z<a;z+=.02)at(rb(.046,.013,.011,.002),gm,w,0,y+.009,z)};
 const ribs=(x,y,z0,n,dz,h,m,rx=0)=>{for(let i=0;i<n;i++)for(const s of[-1,1])at(rb(.006,h,dz*.5,.002),m,w,s*x,y,z0+i*dz,rx)};
 const hand=(p,x,y,z,s,flat)=>{const h=new T.Group();h.position.set(x,y,z);p.add(h);at(rb(.075,.1,.09,.03),glove,h,s*.018,0,0);at(rb(.02,.075,.07,.008),knuck,h,s*.058,.01,0);
  for(let i=0;i<4;i++){const fy=.034-i*.026;if(flat){const fz=-.042+i*.028;at(caps(.0135,.05),glove,h,0,-.05,fz,0,0,H);at(caps(.0125,.036),glove,h,-s*.043,-.018,fz,.1);at(rb(.012,.024,.022,.004),knuck,h,-s*.054,-.01,fz)}else{at(caps(.0138,.046),glove,h,s*.012,fy,-.054,0,0,H);at(caps(.0122,.034),glove,h,-s*.036,fy,-.03,H);at(rb(.024,.018,.02,.005),knuck,h,s*.036,fy,-.066);at(torus(.0142,.002,10),blk,h,-s*.01,fy,-.054,0,H)}}
  at(caps(.0165,.05),glove,h,-s*.034,.056,0,1.1);strut(h,[s*.03,-.035,.03],[s*.09,-.1,.13],.042,glove);strut(h,[s*.082,-.092,.115],[s*.098,-.112,.146],.054,blk);strut(h,[s*.09,-.1,.13],[s*.2,-.24,.42],.06,sleeve);for(let i=0;i<4;i++){const t=.12+i*.2;at(torus(.06,.006,16),sleeve,h,s*(.09+.11*t),-.1-.14*t,.13+.29*t,-.45,s*.35)}
  return h};
 at(prof([[-.03,-.04],[.035,-.04],[-.005,-.19],[-.075,-.18]],.05,.012),poly,w,0,0,.1);for(let i=0;i<8;i++)at(rb(.056,.006,.045,.002),blk,w,0,-.07-i*.013,.114+i*.0035,.26);
 cable(w,[[0,-.05,.06],[0,-.105,.045],[0,-.108,-.01],[0,-.055,-.03]],.006,'#1a1c20');at(prof([[0,0],[.012,0],[.022,-.038],[.008,-.04]],.012,.002),chrome,w,0,-.045,.03);
 if(weapon==0){ // Lichtbogen-Gewehr: offene Kammer mit Spulen, Dreizack-Mündung
  tipP.set(0,.024,-.56);
  at(prof([[-.17,-.042],[.1,-.042],[.15,-.01],[.13,.05],[.02,.066],[-.13,.062],[-.19,.02]],.08,.013),gm,w,0,0,0);at(prof([[-.1,-.066],[.36,-.05],[.4,-.03],[.12,-.03],[-.1,-.04]],.06,.008),poly,w,0,0,0);at(prof([[-.12,-.02],[.05,-.022],[.09,.008],[.04,.036],[-.11,.034],[-.14,.01]],.098,.007),paint,w,0,.004,0);
  at(prof([[-.27,-.07],[-.16,-.03],[-.16,.04],[-.27,.035],[-.3,-.02]],.052,.012),poly,w,0,0,0);at(rb(.06,.12,.022),blk,w,0,-.02,.3,-.08);
  // Kammer
  const c0=.024;at(cy(.017,.017,.27,16),led,w,0,c0,-.265,H);at(cy(.034,.034,.27,20),coilM=new T.MeshBasicMaterial({color:'#40f0ff',transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false}),w,0,c0,-.265,H);
  for(let i=0;i<8;i++){at(torus(.037,.0065,24),i%2?steel:brass,w,0,c0,-.15-i*.033);at(torus(.03,.003,20),dim,w,0,c0,-.166-i*.033)}for(let i=0;i<3;i++){const a=i*2.094+.52,x=Math.cos(a)*.046,y=Math.sin(a)*.046;at(rb(.012,.012,.3,.004),gm,w,x,c0+y,-.27)}
  at(cy(.05,.044,.035,20),gm,w,0,c0,-.42,H);at(torus(.046,.008,24),chrome,w,0,c0,-.44);for(let i=0;i<3;i++){const a=i*2.094-1.571+Math.PI,h=new T.Group();h.position.set(0,c0,-.44);h.rotation.z=a;w.add(h);at(prof([[0,.03],[.02,.052],[.09,.05],[.13,.018],[.085,.03],[.01,.022]],.017,.003),steel,h,0,0,0);at(sp(.007),led,h,0,.019,-.128)}at(sp(.018),led,w,0,c0,-.46);
  // Zelle, Anzeige, Schläuche
  at(cy(.026,.026,.13,16),blk,w,0,-.095,-.12);at(cy(.0268,.0268,.075,16),led,w,0,-.095,-.12);for(const y of[-.135,-.055,-.095])at(torus(.028,.005,16),steel,w,0,y,-.12,H);
  at(rb(.008,.036,.075,.003),blk,w,-.05,.012,.075);at(bx(.003,.026,.06),G('#06262e'),w,-.0545,.012,.075);for(let i=0;i<6;i++)at(bx(.004,.004+i*.003,.006),led,w,-.055,.004+i*.0015,.095-i*.009);
  ribs(.05,.008,-.06,6,.014,.03,blk,.3);for(const s of[-1,1]){cable(w,[[s*.045,-.01,.02],[s*.075,-.035,-.08],[s*.05,-.01,-.19]],.008,'#5a1a10');cable(w,[[s*.04,.04,.0],[s*.066,.055,-.09],[s*.043,.045,-.16]],.006);at(cy(.011,.011,.02,10),brass,w,s*.046,-.01,.022,0,0,H)}
  rail(.072,.13,-.03);at(rb(.04,.012,.05,.004),blk,w,0,.088,.03);at(torus(.021,.0035,8),gm,w,0,.112,.036);at(torus(.021,.0035,8),gm,w,0,.112,.022);at(new T.CircleGeometry(.02,20),new T.MeshBasicMaterial({color:'#2080a0',transparent:true,opacity:.16,depthWrite:false}),w,0,.114,.036);at(torus(.007,.0012,16),led,w,0,.114,.035);at(sp(.0016),led,w,0,.114,.035);
  bolts(.044,[[.145,.022],[.12,-.03],[-.09,-.03],[-.1,.04]],.0065);hand(w,0,-.11,.13,1);hand(w,-.01,-.088,-.2,-1,true)}
 else if(weapon==1){ // Doppelflinte: Nussholz, gebläuter Stahl, Messing
  tipP.set(0,.04,-.8);
  at(prof([[-.14,-.045],[.13,-.045],[.16,-.02],[.16,.062],[-.02,.068],[-.1,.05],[-.17,.01]],.076,.014),gm,w,0,0,0);at(prof([[-.1,-.03],[.1,-.03],[.12,0],[.09,.032],[-.07,.03],[-.12,.0]],.09,.005),brass,w,0,.002,0);at(prof([[-.085,-.02],[.085,-.02],[.1,0],[.075,.022],[-.055,.02],[-.095,0]],.096,.003),gm,w,0,.002,0);
  at(prof([[-.4,-.12],[-.38,-.02],[-.2,.03],[-.12,.028],[-.1,-.045],[-.2,-.05]],.056,.018),wd,w,0,0,.02);at(prof([[-.03,-.04],[.04,-.04],[0,-.17],[-.07,-.165]],.05,.016),wd,w,0,-.002,.1);
  for(const x of[-.031,.031]){at(cy(.0305,.033,.64,28),gm,w,x,.04,-.47,H);at(cy(.0235,.0235,.012,20),G('#020202'),w,x,.04,-.787,H);at(torus(.027,.0055,28),chrome,w,x,.04,-.789);at(torus(.034,.004,24),brass,w,x,.04,-.2);at(torus(.034,.003,24),steel,w,x,.04,-.6);
   at(prof([[-.02,0],[.0,0],[.0,.014],[-.012,.026],[-.026,.03],[-.017,.018]],.012,.003),steel,w,x*.75,.06,.08)}
  at(rb(.012,.012,.6,.003),steel,w,0,.071,-.46);for(let i=0;i<22;i++)at(bx(.014,.003,.008),blk,w,0,.078,-.19-i*.026);at(sp(.0075),brass,w,0,.085,-.765);at(rb(.05,.03,.02,.005),gm,w,0,.04,-.62);
  w.add(pump);at(prof([[-.12,-.032],[.12,-.026],[.14,.0],[.12,.022],[-.13,.022]],.084,.018),wd,pump,0,-.012,-.36);for(let i=0;i<9;i++)at(rb(.1,.028,.006,.002),mats.woodD??=new T.MeshStandardMaterial({color:'#2a1408',roughness:.7}),pump,0,-.014,-.44+i*.02);at(rb(.04,.012,.2,.004),steel,pump,0,-.05,-.36);
  // Patronenhalter
  at(rb(.01,.05,.17,.004),blk,w,-.052,.0,-.035);for(let i=0;i<5;i++){at(cy(.0125,.0125,.044,14),mats.sh??=new T.MeshStandardMaterial({color:'#b01810',roughness:.35,envMap:env,envMapIntensity:.6}),w,-.066,.01,-.1+i*.032);at(cy(.0134,.0134,.016,14),brass,w,-.066,-.02,-.1+i*.032);at(torus(.013,.0016,14),brass,w,-.066,-.028,-.1+i*.032,H)}
  bolts(.043,[[.115,-.032],[-.115,-.03],[-.12,.045]],.0065);at(rb(.012,.01,.045,.003),chrome,w,0,.076,.055);hand(w,0,-.11,.13,1);hand(pump,-.01,-.058,-.36,-1,true)}
 else{ // Rotationskanone: Motorgehäuse, sechs Läufe, Gurtzuführung
  tipP.set(0,.02,-.82);
  at(prof([[-.18,-.06],[.13,-.06],[.17,-.02],[.17,.05],[.1,.078],[-.13,.078],[-.2,.03]],.1,.016),gm,w,0,0,0);at(prof([[-.13,-.035],[.07,-.035],[.1,0],[.06,.045],[-.1,.045],[-.15,.01]],.118,.008),paint,w,0,.004,0);at(prof([[-.3,-.08],[-.16,-.045],[-.16,.045],[-.3,.03]],.06,.014),poly,w,0,0,0);
  at(cy(.082,.09,.13,28),gm,w,0,.02,-.235,H);at(cy(.092,.092,.03,28),steel,w,0,.02,-.19,H);for(let i=0;i<14;i++){const a=i*.449;at(rb(.008,.02,.09,.002),blk,w,Math.cos(a)*.088,.02+Math.sin(a)*.088,-.245,0,0,a-H)}at(torus(.084,.006,32),led,w,0,.02,-.302);
  spin.position.set(0,.02,0);w.add(spin);for(let i=0;i<6;i++){const a=i*1.0472,x=Math.cos(a)*.05,y=Math.sin(a)*.05;at(cy(.0165,.018,.5,14),steel,spin,x,y,-.55,H);at(cy(.02,.02,.045,14),gm,spin,x,y,-.785,H);at(cy(.0125,.0125,.006,14),G('#050505'),spin,x,y,-.807,H);at(torus(.0165,.0025,14),dim,spin,x,y,-.8)}for(const z of[-.38,-.54,-.7]){at(cy(.074,.074,.02,28),gm,spin,0,0,z,H);at(torus(.074,.005,30),chrome,spin,0,0,z)}at(cy(.02,.02,.5,12),blk,spin,0,0,-.55,H);
  // Tragegriff, Gurtkasten, Patronengurt
  for(const z of[.09,-.13])at(rb(.016,.05,.018,.005),gm,w,0,.1,z);at(caps(.011,.21),poly,w,0,.128,-.02,H);for(let i=0;i<14;i++)at(torus(.0112,.0018,14),blk,w,0,.128,.065-i*.0135);
  at(rb(.09,.13,.15,.012),poly,w,-.12,-.09,-.03);at(rb(.095,.02,.155,.006),paint,w,-.12,-.03,-.03);for(let i=0;i<3;i++)at(rb(.004,.012,.09,.002),dim,w,-.167,-.07-i*.025,-.03);
  for(let i=0;i<9;i++){const t=i/8,x=-.12+.062*t,y=-.02+Math.sin(t*2.4)*.062,rz=-.2-t*.9;at(cy(.0078,.0078,.075,10),brass,w,x,y,-.03,H);at(cy(.002,.0074,.026,10),mats.cu??=new T.MeshStandardMaterial({color:'#b05a28',metalness:1,roughness:.3,envMap:env}),w,x,y,-.08,-H);at(rb(.018,.004,.02,.001),steel,w,x,y+.007,-.02,0,0,rz)}
  at(rb(.008,.04,.07,.003),blk,w,-.062,.03,.1);at(bx(.003,.03,.056),G('#200a18'),w,-.0665,.03,.1);for(let i=0;i<4;i++)at(bx(.003,.004,.04-i*.007),led,w,-.0685,.02+i*.007,.1);
  for(const s of[-1,1]){cable(w,[[s*.055,-.03,.06],[s*.095,-.05,-.06],[s*.08,-.02,-.2]],.009,'#5a1a10');cable(w,[[s*.05,.06,.04],[s*.085,.09,-.08],[s*.07,.07,-.2]],.007)}
  bolts(.054,[[.15,.03],[.13,-.045],[-.13,-.045],[-.14,.055]],.0075);hand(w,0,-.11,.13,1);at(rb(.03,.09,.03,.01),poly,w,0,-.1,-.24);hand(w,-.012,-.11,-.235,-1)}
 weld(w);gun.add(w);pset='bot';$('weap').textContent=WEAP[weapon].n+(weapon?' '+ammo[weapon]:' ∞')}
function sparks(p,c,n,sz=.1){for(let i=0;i<n;i++){const o=mesh(bx(sz,sz,sz),G(c,1.8),p.x,p.y,p.z,world);fx.push({o,v:V(rnd(-4,4),rnd(-1,6),rnd(-4,4)),t:rnd(.25,.7),g:12})}}
let shake=0,punch=0,flashT=0;const casings=[];
const mzl=new T.PointLight('#fff',0,26,1.4);mzl.position.set(0,0,-1.2);cam.add(mzl);
const starTex=tex(g=>{g.translate(128,128);const r=g.createRadialGradient(0,0,0,0,0,70);r.addColorStop(0,'#fff');r.addColorStop(.5,'#fffc');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(-128,-128,256,256);g.fillStyle='#ffffffd0';for(let i=0;i<14;i++){const a=i*.449,l=rnd(70,126),b=.11;g.beginPath();g.moveTo(Math.cos(a-b)*30,Math.sin(a-b)*30);g.lineTo(Math.cos(a)*l,Math.sin(a)*l);g.lineTo(Math.cos(a+b)*30,Math.sin(a+b)*30);g.fill()}});
const mkFlash=(c,o)=>{const q=new T.Sprite(new T.SpriteMaterial({map:starTex,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));q.renderOrder=9;q.visible=false;cam.add(q);return q};
const fOut=mkFlash('#ff8a20',.95),fIn=mkFlash('#fff6d0',1);
function blast(w){const i=weapon,size=[.17,.5,.24][i]*Math.min(1.1,.55+cam.aspect*.4),col=['#30d8ff','#ff8a20','#ff40c0'][i];flashT=.07;shake=Math.max(shake,[.35,1,.22][i]);punch=Math.max(punch,[3,9,1.6][i]);
 fOut.material.color.set(col);for(const[q,k]of[[fOut,1],[fIn,.5]]){q.visible=true;q.scale.setScalar(size*k*rnd(.85,1.15));q.material.rotation=rnd(0,6);q.position.copy(cam.worldToLocal(gun.localToWorld(tipP.clone())));q.position.z-=.02}
 mzl.color.set(col);mzl.intensity=[16,40,14][i];
 const fwd=V(0,0,-1).applyQuaternion(cam.quaternion),right=V(1,0,0).applyQuaternion(cam.quaternion),mz=muzzle();
 if(!wallAt(mz.x,mz.z))for(let n=0;n<(i==1?5:1);n++){const o=glow('#9aa0ac',.12,world,mz.x+rnd(-.08,.08),mz.y,mz.z+rnd(-.08,.08),.2);fx.push({o,v:fwd.clone().multiplyScalar(rnd(.4,1.6)).add(V(rnd(-.3,.3),.5,rnd(-.3,.3))),t:.8,g:0,grow:.8,smoke:1})}
 if(i){for(let n=0;n<(i==1?2:1);n++){const c=mesh(cy(i==1?.022:.012,i==1?.022:.012,i==1?.09:.06,8),i==1?mats.sh:PBR('#c9983a',1,.3,.8),0,0,0,world);c.position.copy(pos).addScaledVector(fwd,.55).addScaledVector(right,.18);c.position.y-=.25;
   casings.push({o:c,v:right.clone().multiplyScalar(rnd(1.4,2.4)).add(V(rnd(-.4,.4),rnd(1.8,3),rnd(-.4,.4))),t:1.1});}later.push({t:.45,fn(){play('casing',.16,i==1?.8:1.2,.12)}})}}
const marks=[];
function impact(q,d,c){const p=q.clone().addScaledVector(d,-.28);sparks(p,c,weapon==1?3:6,.06);sparks(p,'#ffe0a0',2,.04);const g=glow(c,.4,world,p.x,p.y,p.z,1);fx.push({o:g,v:V(0,0,0),t:.14,g:0,grow:5});
 const h=glow('#ff7020',.22,world,p.x,p.y,p.z,.8);marks.push(h);if(marks.length>40)world.remove(marks.shift())}
const later=[];
function fireball(c,size,n){for(let i=0;i<n;i++){const o=glow(['#fff0b0','#ffb020','#ff6a08','#e02800'][i%4],rnd(.4,1.1)*size,world,c.x+rnd(-.4,.4)*size,c.y+rnd(-.3,.5)*size,c.z+rnd(-.4,.4)*size,.95);fx.push({o,v:V(rnd(-2.5,2.5),rnd(-.5,3),rnd(-2.5,2.5)),t:rnd(.25,.6),g:0,grow:rnd(1.5,4)*size})}}
const smokeMat=()=>new T.SpriteMaterial({map:glowTex,color:'#16120f',transparent:true,opacity:.75,depthWrite:false});
function smoke(c,size,n){for(let i=0;i<n;i++){const o=new T.Sprite(smokeMat());o.position.set(c.x+rnd(-.6,.6),c.y+rnd(-.3,.6),c.z+rnd(-.6,.6));o.scale.setScalar(rnd(.6,1.2)*size);world.add(o);fx.push({o,v:V(rnd(-.7,.7),rnd(.4,1.3),rnd(-.7,.7)),t:rnd(1.2,2.4),g:0,grow:.9*size,fade:.4})}}
function streaks(c,n,col){for(let i=0;i<n;i++){const v=V(rnd(-1,1),rnd(-.4,1),rnd(-1,1)).normalize().multiplyScalar(rnd(7,18)),o=mesh(bx(.025,.025,rnd(.25,.7)),G(col,2),c.x,c.y,c.z,world);o.lookAt(c.x+v.x,c.y+v.y,c.z+v.z);fx.push({o,v,t:rnd(.2,.6),g:9,aim:1})}}
const ringTex=cvTex(256,(g,n)=>{const r=g.createRadialGradient(128,128,60,128,128,126);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.55,'rgba(255,255,255,.12)');r.addColorStop(.86,'rgba(255,255,255,1)');r.addColorStop(.92,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,n,n)},1);
function shock(c,col,grow,flat){const o={map:ringTex,color:new T.Color(col).multiplyScalar(1.6),transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false};let q;if(flat){q=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({...o,side:T.DoubleSide}),c.x,.12,c.z,world);q.rotation.x=-Math.PI/2}else{q=new T.Sprite(new T.SpriteMaterial(o));q.position.copy(c);world.add(q)}fx.push({o:q,v:V(0,0,0),t:.34,g:0,grow:grow*1.5,fade:3})}
function explode(c,f){const big=f.k=='B'?2.2:f.k=='c'?1.5:1;shake=Math.max(shake,1.7);punch=Math.max(punch,7);mzl.color.set('#ffa040');mzl.intensity=110;$('flash').style.opacity=Math.max(0,.7-c.distanceTo(pos)/30);setTimeout(()=>$('flash').style.opacity=0,70);
 const w=glow('#ffe0b0',2*big,world,c.x,c.y,c.z,1);fx.push({o:w,v:V(0,0,0),t:.1,g:0,grow:22*big});fireball(c,1.15*big,12*big|0);smoke(c,1.1*big,10);streaks(c,45*big|0,'#ffd070');shock(c,'#ffc070',14*big,true);shock(c,'#ff7020',11*big,false);
 // abgerissene Rumpfteile und Beine fliegen davon
 const parts=f.k=='b'?[f.o.userData.body]:[f.o.userData.body,...f.o.userData.legs];for(const q of parts){const o=q.clone(true),h=new T.Group();o.position.set(0,0,0);o.rotation.set(0,0,0);h.add(o);const b=new T.Box3().setFromObject(o),m=b.getCenter(V(0,0,0));o.position.sub(m);h.scale.copy(f.o.scale).multiplyScalar(q.name=='body'?.6:.9);h.position.copy(c);world.add(h);fx.push({o:h,v:V(rnd(-4,4),rnd(4,8),rnd(-4,4)),t:rnd(1.6,2.2),g:16,spin:rnd(3,8),burn:1})}
 for(let n=0;n<16*big;n++){const o=mesh(n%2?rb(rnd(.08,.3),rnd(.03,.08),rnd(.1,.34)):cy(.035,.035,rnd(.2,.55),6),n%3?PBR('#2a2d34'):GL('#ff5a08'),c.x,c.y,c.z,world);fx.push({o,v:V(rnd(-9,9),rnd(2,11),rnd(-9,9)),t:rnd(.9,1.8),g:18,spin:rnd(4,16),burn:n%4==0})}
 // Nachexplosionen und brennendes Wrack
 const p=c.clone();for(let n=1;n<=(f.k=='B'?8:2);n++)later.push({t:n*.17,fn(){const q=p.clone().add(V(rnd(-1,1)*big,rnd(-.7,.4),rnd(-1,1)*big));fireball(q,.7*big,8);streaks(q,14,'#ffb040');shock(q,'#ff8030',7,false);play('rocket',.5,rnd(.9,1.4),.05,q);shake=Math.max(shake,.7);mzl.intensity=50}});
 for(let n=0;n<14;n++)later.push({t:.4+n*.2,fn(){const o=glow(n%2?'#ff7a10':'#ffb030',rnd(.3,.7)*big,world,p.x+rnd(-.5,.5),.2,p.z+rnd(-.5,.5),.9);fx.push({o,v:V(0,rnd(.5,1.4),0),t:rnd(.3,.6),g:0,grow:-.4});if(n%3==0)smoke(V(p.x,.6,p.z),.6,1)}})}
const hitL=new T.PointLight('#fff',0,14,1.5);sc.add(hitL);
function lit(p,c,v){hitL.position.copy(p);hitL.color.set(c);hitL.intensity=v}
// Strahl bis zur nächsten Wand verfolgen
function cast(a,d,test){const q=a.clone();for(let t=0;t<50;t+=.2){q.copy(a).addScaledVector(d,t);if(q.y<0||q.y>4||wallAt(q.x,q.z)){q.addScaledVector(d,-.12);return{q,wall:true}}const h=test?.(q);if(h)return{q,h}}return{q}}
function fire(){if(cool>0||state!='run')return;const w=WEAP[weapon],i=weapon;if(i&&ammo[i]<=0){play('switch',.7);weapon=0;viewmodel();return}cool=w.cd;kick=1;if(i){ammo[i]--;$('weap').textContent=w.n+' '+ammo[i]}
 if(i==1){play('w1',1.15);thump(.55,.22);setTimeout(()=>play('w1r',.7),340)}else if(i==2){play('w2',.72);thump(.22,.07,150);spinV=26}else{play('w0',.95);thump(.35,.14,140)}
 blast(w);const dir=V(0,0,-1).applyEuler(cam.rotation);
 // Zielhilfe auf dem Handy
 if(touch){let best=.11,aim;for(const f of foes){const c=f.p.clone().setY(f.h),d=c.clone().sub(pos).normalize(),a=d.angleTo(dir);if(a<best&&sees(pos,f.p)){best=a;aim=d}}if(aim)dir.copy(aim)}
 const from=muzzle();for(let n=0;n<w.pel;n++){const d=dir.clone().add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(w.spread)).normalize(),{q,h:hit,wall}=cast(pos,d,q=>foes.find(f=>Math.hypot(q.x-f.p.x,q.z-f.p.z)<f.r*1.1&&Math.abs(q.y-(f.k=='b'?f.p.y:f.h))<f.r*1.7));
  if(i==0){beam(from,q,'#18b8ff',.045,.32);bolt(from,q,'#9af0ff',.011,.16);bolt(from,q,'#40c8ff',.008,.2,.26);const L=from.distanceTo(q),dq=new T.Quaternion().setFromUnitVectors(V(0,0,1),d);
   for(let k=1;k<Math.min(9,L);k++){const r=mesh(ringGeo,new T.MeshBasicMaterial({color:'#38c8ff',transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),0,0,0,world);r.position.copy(from).lerp(q,k/Math.min(9,L));r.quaternion.copy(dq);r.scale.setScalar(.5);fx.push({o:r,v:V(0,0,0),t:.24+k*.015,g:0,grow:4.5,fade:3})}}
  else if(i==1)beam(from,q,'#ff9a28',.0085,.13,0);else{beam(from,q,'#ff30c0',.017,.09,.5);if(Math.random()<.4)bolt(from,q,'#ffa0f0',.007,.08,.1)}
  if(!n)lit(q.clone().addScaledVector(d,-.5),w.c,i==1?12:7);
  if(hit){play('ping',.5,rnd(.9,1.3),.07,q);hit.hp-=w.dmg;hit.flash=.08;wake(hit);sparks(q,'#ffd060',i==1?2:4,.05);streaks(q,i==1?2:5,w.c);const g=glow(w.c,.7,world,q.x,q.y,q.z,1);fx.push({o:g,v:V(0,0,0),t:.12,g:0,grow:4});$('cross').className='hit';setTimeout(()=>$('cross').className='',90);if(hit.hp<=0)kill(hit)}else if(wall)impact(q,d,w.c)}}
const ringGeo=new T.TorusGeometry(.12,.007,6,28);
// ---------- Angriffe der Roboter ----------
function wake(e){if(e.awake)return;e.awake=true;e.cd=Math.max(e.cd,.7);play({a:'a_wake',b:'a_wake',c:'c_wake',B:'boss_wake'}[e.k],e.k=='B'?1.1:.8,e.k=='b'?1.5:1,.5,e.p)}
const vol3=(e,x,y,z)=>e.o.localToWorld(V(x,y,z));
function flare(p,c,s_){const m=glow(c,s_,world,p.x,p.y,p.z,1);fx.push({o:m,v:V(0,0,0),t:.09,g:0,grow:5});lit(p,c,18)}
function shell(from,dir,o_){const big=o_.big,col=o_.col,o=new T.Group();o.position.copy(from);o.quaternion.setFromUnitVectors(V(0,1,0),dir);world.add(o);
 if(o_.rocket){mesh(cy(.05,.05,.42,12),PBR('#8a8f9a'),0,0,0,o);mesh(cy(0,.05,.14,12),PBR('#b01c0c',.45,.6),0,.28,0,o);for(let i=0;i<3;i++){const f=mesh(bx(.015,.14,.1),PBR('#2c2f37'),Math.sin(i*2.09)*.06,-.16,Math.cos(i*2.09)*.06,o);f.rotation.y=i*2.09}glow('#ffd080',.7,o,0,-.28,0,1);glow('#ff6a10',1.5,o,0,-.35,0,.8)}
 else{const L=big?1.5:1.1;for(const[r,c,p,k]of[[.13,col,2.4,.8],[.045,col,1.4,2],[.022,'#ffffff',1,2.6]]){const b=new T.Mesh(beamGeo,beamMat(c,p,k));b.scale.set(big?r*1.7:r,L,big?r*1.7:r);b.position.y=-L/2;o.add(b)}glow(col,big?1:.55,o,0,0,0,1)}
 shots.push({o,v:dir.clone().multiplyScalar(o_.sp),dmg:o_.dmg,rocket:o_.rocket,col})}
const aimAt=(from,sp=0)=>V(pos.x,1.35,pos.z).sub(from).normalize();
// gebündelter Strahl: erst dünne Ziellinie, dann Einschlag – ausweichen möglich
function lance(e,off,col,r,wait){let dir,line;const n=8;play('b_charge',.7,.68/wait,.1,e.p);for(let i=0;i<n;i++)later.push({t:wait*i/n,fn(){if(!foes.includes(e))return;const a=vol3(e,...off);if(i<n-2)dir=aimAt(a);const{q}=cast(a,dir);beam(a,q,col,.004+.004*i/n,wait/n+.03,.6);const g=glow(col,.25+.1*i,world,a.x,a.y,a.z,1);fx.push({o:g,v:V(0,0,0),t:.1,g:0,grow:-1})}});
 later.push({t:wait,fn(){if(!foes.includes(e))return;const a=vol3(e,...off),{q}=cast(a,dir);play('b_fire',1,e.k=='B'?.8:1.05,.05,e.p);beam(a,q,col,r,.34);bolt(a,q,'#ffffff',r*.25,.22,.12);bolt(a,q,col,r*.4,.28,.24);flare(a,col,1.3);streaks(q,12,col);sparks(q,'#ffe0b0',5,.05);const g=glow(col,1.2,world,q.x,q.y,q.z,1);fx.push({o:g,v:V(0,0,0),t:.3,g:0,grow:3});lit(q,col,30);
  const c=V(pos.x,1.3,pos.z).sub(a),t=c.dot(dir),miss=c.addScaledVector(dir,-t).length();if(t>0&&t<a.distanceTo(q)+.8&&miss<.6)hurt(e.dmg)}})}
function attack(e){if(e.k=='a'){play('a_fire',.95,1,.05,e.p);for(let i=0;i<3;i++)later.push({t:i*.1,fn(){if(!foes.includes(e))return;const a=vol3(e,.8,1.16,1.05);flare(a,'#ffb050',.9);shell(a,aimAt(a).add(V(rnd(-.03,.03),rnd(-.02,.02),rnd(-.03,.03))).normalize(),{col:'#ff7a18',sp:17,dmg:e.dmg})}})}
 else if(e.k=='b')lance(e,[0,-.05,.7],'#ff1808',.035,.65);
 else if(e.k=='c'){for(const s of[-1,1])later.push({t:s<0?0:.35,fn(){if(!foes.includes(e))return;const a=vol3(e,s*.55,2.36,.35);play('c_fire',.95,1,.05,e.p);flare(a,'#ffa040',1.6);shell(a,aimAt(a),{rocket:true,col:'#ff8020',sp:10.5,dmg:e.dmg*.6})}})}
 else{e.alt=!e.alt;if(e.alt){for(const s of[-1,1])lance(e,[s*.62,2.42,.5],'#a030ff',.06,.8)}else for(let r=0;r<3;r++)later.push({t:r*.28,fn(){if(!foes.includes(e))return;play('boss_fire',.8,1.1,.05,e.p);for(let i=-2;i<=2;i++){const a=vol3(e,(i%2?1:-1)*.8,1.16,1.1);shell(a,aimAt(a).applyAxisAngle(V(0,1,0),i*.15),{big:true,col:'#b040ff',sp:13,dmg:e.dmg*.7})}flare(vol3(e,0,1.2,1.2),'#b040ff',2)}})}}
function kill(f){const i=foes.indexOf(f);if(i<0)return;play(f.k=='B'?'die_c':'die_'+f.k,1.25,f.k=='B'?.75:1,0,f.p);play('boom_n',f.k=='a'||f.k=='b'?.55:1,f.k=='B'?.8:1,.05,f.p);thump(.5,.35);foes.splice(i,1);world.remove(f.o);const c=f.p.clone().setY(f.h);explode(c,f);score+=f.pts;if(Math.random()<.35)addItem(Math.random()<.5?'+':'m',f.p.x,f.p.z);
 if(!foes.length){portal=mesh(new T.TorusGeometry(1.2,.18,10,40),GL('#60ff90'),f.p.x,1.5,f.p.z,world);toast('Deck gesäubert – durch das grüne Portal!');play('clang',.8)}}
function hurt(d){if(state!='run')return;hp-=d;armorFlash=.35;shake=Math.max(shake,.7);play('hurt',.8,1,.15);if(hp<=0){hp=0;end('Ausgefallen','Nochmal dieses Deck')}}
function end(title,btn,win){state=win?'win':'dead';document.exitPointerLock?.();$('menu').style.display='flex';$('title').textContent=title;$('info').textContent=`Punkte: ${score}`;$('start').textContent=btn}
let tt;function toast(s){const e=$('toast');e.textContent=s;e.style.opacity=1;clearTimeout(tt);tt=setTimeout(()=>e.style.opacity=0,2600)}
function begin(){audio();if(state=='win'){if(lvl==MAPS.length-1){lvl=0;score=0;have=[true,false,false];ammo=[0,24,90];weapon=0}else lvl++}if(state!='pause'){if(state=='dead'){ammo[1]=Math.max(ammo[1],24);ammo[2]=Math.max(ammo[2],90)}hp=100;load(lvl);viewmodel();toast(level.n+' – alle Roboter abschalten')}state='run';$('menu').style.display='none';if(!touch)rn.domElement.requestPointerLock?.()}
$('start').onclick=begin;
// ---------- Steuerung ----------
const keys={},touch=matchMedia('(pointer:coarse)').matches;let firing=false,stick=null,look=null,mx=0,my=0;
onkeydown=e=>{keys[e.code]=true;const n={Digit1:0,Digit2:1,Digit3:2}[e.code];if(n!=null&&have[n]&&n!=weapon){weapon=n;viewmodel();play('switch',.6,1.1)}if(e.code=='Space')firing=true};onkeyup=e=>{keys[e.code]=false;if(e.code=='Space')firing=false};
onmousemove=e=>{if(document.pointerLockElement){yaw-=e.movementX*.0024;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.0024))}};
onmousedown=e=>{if(state=='run'&&!touch){if(!document.pointerLockElement)rn.domElement.requestPointerLock?.();if(e.button==0)firing=true}};onmouseup=()=>{if(!touch)firing=false};
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&state=='run'&&!touch){state='pause';$('menu').style.display='flex';$('title').textContent='PAUSE';$('info').textContent='';$('start').textContent='Weiter'}});
const cv=rn.domElement;
cv.onpointerdown=e=>{if(!touch)return;cv.setPointerCapture(e.pointerId);if(e.clientX<innerWidth/2&&!stick){stick={id:e.pointerId,x:e.clientX,y:e.clientY};$('stick').style.cssText=`display:block;left:${e.clientX-55}px;top:${e.clientY-55}px`}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY}};
cv.onpointermove=e=>{if(stick?.id==e.pointerId){const dx=e.clientX-stick.x,dy=e.clientY-stick.y,l=Math.max(50,Math.hypot(dx,dy));mx=dx/l;my=dy/l;$('knob').style.transform=`translate(${mx*40}px,${my*40}px)`}else if(look?.id==e.pointerId){yaw-=(e.clientX-look.x)*.0065;pitch=Math.max(-1,Math.min(1,pitch-(e.clientY-look.y)*.005));look.x=e.clientX;look.y=e.clientY}};
cv.onpointerup=cv.onpointercancel=e=>{if(stick?.id==e.pointerId){stick=null;mx=my=0;$('stick').style.display='none';$('knob').style.transform=''}if(look?.id==e.pointerId)look=null};
let fl=null;const fb=$('fire');fb.onpointerdown=e=>{e.preventDefault();fb.setPointerCapture(e.pointerId);firing=true;fl={x:e.clientX,y:e.clientY}};fb.onpointermove=e=>{if(!fl)return;yaw-=(e.clientX-fl.x)*.0065;pitch=Math.max(-1,Math.min(1,pitch-(e.clientY-fl.y)*.005));fl={x:e.clientX,y:e.clientY}};fb.onpointerup=fb.onpointercancel=()=>{firing=false;fl=null};
$('weap').onpointerdown=e=>{e.preventDefault();do weapon=(weapon+1)%3;while(!have[weapon]);viewmodel();play('switch',.6,1.1)};
// ---------- Ablauf ----------
function step(dt){time+=dt;cool-=dt;kick=Math.max(0,kick-dt*(weapon==1?2.6:7));armorFlash=Math.max(0,armorFlash-dt);uT.value=time;hitL.intensity*=Math.max(0,1-dt*9);flashT-=dt;if(flashT<=0)fOut.visible=fIn.visible=false;mzl.intensity*=Math.max(0,1-dt*16);shake=Math.max(0,shake-dt*4);punch=Math.max(0,punch-dt*32);
 for(let i=later.length;i--;)if((later[i].t-=dt)<=0){later.splice(i,1)[0].fn()}
 for(let i=casings.length;i--;){const c=casings[i];c.t-=dt;c.v.y-=11*dt;c.o.position.addScaledVector(c.v,dt);c.o.rotation.x+=14*dt;c.o.rotation.z+=9*dt;if(c.o.position.y<.04){c.o.position.y=.04;c.v.multiplyScalar(.5);c.v.y*=-1}if(c.t<0){world.remove(c.o);casings.splice(i,1)}}
 let f=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+my,s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+mx;if(keys.ArrowLeft)yaw+=2.4*dt;if(keys.ArrowRight)yaw-=2.4*dt;
 const l=Math.max(1,Math.hypot(f,s)),sp_=(keys.ShiftLeft?8.5:6)*dt;if(f||s){move(pos,(s*Math.cos(yaw)+f*Math.sin(yaw))/l*sp_,(-s*Math.sin(yaw)+f*Math.cos(yaw))/l*sp_,.6);const b0=Math.floor(bob/Math.PI);bob+=dt*10;if(Math.floor(bob/Math.PI)!=b0)play(b0%2?'walk1':'walk2',.28,rnd(.9,1.05))}
 cam.position.copy(pos).y+=Math.sin(bob)*.06;cam.rotation.set(pitch+punch*.006+rnd(-.014,.014)*shake,yaw+rnd(-.012,.012)*shake,rnd(-.018,.018)*shake);cam.position.x+=rnd(-.04,.04)*shake;cam.position.y+=rnd(-.04,.04)*shake;const fov=(cam.aspect<1?90:72)+punch;if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}placeGun(Math.sin(bob*.5)*.025,Math.abs(Math.cos(bob*.5))*.018-kick*.01,kick*(weapon==1?.2:.12));gun.rotation.set(.035+kick*(weapon==1?.34:.15),.075,rnd(-.02,.02)*kick);cam.updateMatrixWorld();
 if(firing)fire();
 if(pump)pump.position.z=Math.sin(Math.min(1,Math.max(0,1-cool/.75))*Math.PI)*(weapon==1&&cool>0?.11:0);if(coilM)coilM.opacity=.16+.05*Math.sin(time*9)+kick*.6;if(spinV>0){spin.rotation.z+=dt*spinV;const v=spinV;if(cool<-.05)spinV=Math.max(0,spinV-dt*22);if(v==26&&spinV<26&&weapon==2)play('w2s',.45,1,.6)}
 for(const f of fans)f.rotation.z+=dt*6;cores.forEach((c,i)=>{c.rotation.x+=dt*(i+1)*.7;c.rotation.y+=dt*(2-i*.5)});if(dust)dust.position.y=Math.sin(time*.3)*.25;
 for(const q of steam)if(Math.random()<dt*2&&Math.hypot(q[0]-pos.x,q[2]-pos.z)<24){const o=glow('#8a96aa',.3,world,q[0],q[1],q[2],.22);fx.push({o,v:V(rnd(-.2,.2),1,rnd(-.2,.2)),t:1.2,g:0,grow:.9,smoke:1})}
 let near_=99;for(const e of foes){if(e.k=='b')near_=Math.min(near_,Math.hypot(e.p.x-pos.x,e.p.z-pos.z));e.t+=dt;e.flash-=dt;const dx=pos.x-e.p.x,dz=pos.z-e.p.z,d=Math.hypot(dx,dz),see=d<30&&sees(e.p,pos);if(see&&d<24)wake(e);const U=e.o.userData;if(e.k=='b')U.sh.position.y=.03-e.p.y;U.cone.visible=d<26;e.o.visible=!(e.flash>0&&e.flash%.04>.02);const bar=e.o.userData.bar;bar.visible=e.hp<e.max;bar.scale.set(.9*e.hp/e.max,.07,1);
  if(!e.awake){e.o.rotation.y+=dt*.4;continue}e.o.rotation.y=Math.atan2(dx,dz);if(see)e.last={x:pos.x,z:pos.z};const tx=e.last?.x??e.p.x,tz=e.last?.z??e.p.z,ld=Math.hypot(tx-e.p.x,tz-e.p.z);
  let vx=0,vz=0;if(!see&&ld>.5){vx=(tx-e.p.x)/ld;vz=(tz-e.p.z)/ld}else if(see){const want=e.k=='b'?9:e.k=='c'?3:7;if(d>want){vx=dx/d;vz=dz/d}if(Math.random()<dt*.6)e.side*=-1;vx+=dz/d*e.side*.7;vz-=dx/d*e.side*.7}
  const ox=e.p.x,oz=e.p.z;move(e.p,vx*e.sp*dt,vz*e.sp*dt,e.r*.8);if(Math.hypot(e.p.x-ox,e.p.z-oz)<e.sp*dt*.3)e.side*=-1;
  if(e.k=='b'){e.p.y=2.1+Math.sin(e.t*3)*.3;e.o.userData.legs.forEach(r=>r.rotation.y+=dt*30)}else{const run=vx||vz;e.o.userData.legs.forEach((g,i)=>{const a=e.t*7+i*Math.PI;g.rotation.x=run?Math.sin(a)*.5:0;const kn=g.getObjectByName('knee');if(kn)kn.rotation.x=run?Math.max(0,Math.cos(a))*.9:.05});
   const ph=Math.floor(e.t*7/Math.PI);if(run&&ph!=e.ph){const H=e.k!='a';play(H?'step_c':'step_a',H?.9:.6,e.k=='B'?.75:1,.04,e.p);if(H&&d<9)shake=Math.max(shake,(e.k=='B'?.5:.3)*(1-d/9))}e.ph=ph;const b=U.body;b.position.y=run?Math.abs(Math.sin(e.t*7))*.05:Math.sin(e.t*2)*.012;b.rotation.y=run?Math.sin(e.t*7)*.08:0}
  e.cd-=dt;if(e.cd<0&&see){e.cd=e.rate*rnd(.85,1.3);attack(e)}}
 if(hum&&ac)hum.gain.setTargetAtTime(near_<20?.3*(1-near_/20):0,ac.currentTime,.1);
 shots=shots.filter(b=>{b.o.position.addScaledVector(b.v,dt);const p=b.o.position;if(b.rocket&&Math.random()<dt*50){const q=new T.Sprite(smokeMat());q.position.copy(p);q.material.color.set('#4a4642');q.scale.setScalar(.22);world.add(q);later.push({t:0,fn(){fx.push({o:q,v:V(rnd(-.2,.2),.3,rnd(-.2,.2)),t:.9,g:0,grow:.7,fade:.6})}})}
  const bang=()=>{world.remove(b.o);const c=p.clone().addScaledVector(b.v,-.02);if(b.rocket){play('rocket',1,1,.05,c);fireball(c,.8,12);streaks(c,18,'#ffc060');smoke(c,.6,4);shock(c,'#ff8030',7,false);lit(c,'#ff9040',50);shake=Math.max(shake,.9*Math.max(0,1-c.distanceTo(pos)/9))}else{streaks(c,5,b.col);const g=glow(b.col,.6,world,c.x,c.y,c.z,1);fx.push({o:g,v:V(0,0,0),t:.12,g:0,grow:5});play('ping',.25,1.3,.08,c)}};
  if(wallAt(p.x,p.z)||p.y<0||p.y>4){bang();if(b.rocket&&Math.hypot(p.x-pos.x,p.z-pos.z)<1.8)hurt(b.dmg*.5);return false}if(Math.hypot(p.x-pos.x,p.y-1.3,p.z-pos.z)<.75){bang();hurt(b.dmg);return false}return true});
 items=items.filter(it=>{it.g.rotation.y+=dt*2;it.g.position.y=.8+Math.sin(time*3+it.g.position.x)*.12;if(Math.hypot(it.g.position.x-pos.x,it.g.position.z-pos.z)>1.3)return true;
  if(it.c=='+'){if(hp>=100)return true;hp=Math.min(100,hp+30);toast('+30 Leben')}else if(it.c=='m'){ammo[1]+=10;ammo[2]+=50;toast('Munition')}else{const n=+it.c-1;have[n]=true;weapon=n;ammo[n]+=n==1?14:80;toast(WEAP[n].n+' gefunden!')}play(it.c=='+'||it.c=='m'?'pickup':'switch',.7);viewmodel();world.remove(it.g);return false});
 const old=fx;fx=[];const keep=old.filter(p=>{p.t-=dt;if(p.beam){const k=Math.max(0,p.t/p.beam);for(const m of p.ms)m.uniforms.o.value=k*k}if(p.fade)p.o.material.opacity=Math.min(.75,p.t*p.fade);if(p.burn&&Math.random()<dt*22){const q=glow('#ff7a10',rnd(.25,.55),world,p.o.position.x,p.o.position.y,p.o.position.z,.8);fx.push({o:q,v:V(0,.6,0),t:.22,g:0,grow:-1})}if(p.spin){p.o.rotation.x+=p.spin*dt;p.o.rotation.z+=p.spin*.7*dt}if(p.grow){p.o.scale.addScalar(p.grow*dt);if(p.o.isSprite&&!p.fade)p.o.material.opacity=Math.min(1,p.smoke?p.t*.18:p.t*2.8)}p.v.y-=p.g*dt;p.o.position.addScaledVector(p.v,dt);if(p.g&&p.o.position.y<.05){p.o.position.y=.05;p.v.multiplyScalar(.5)}if(p.t<0){world.remove(p.o);if(p.ms)p.ms.forEach(m=>m.dispose());else if(p.o.isSprite)p.o.material.dispose();else if(p.o.geometry&&p.o.geometry!=ringGeo)p.o.geometry.dispose();return false}return true});fx=keep.concat(fx);
 if(portal){portal.rotation.y+=dt*2;if(Math.hypot(portal.position.x-pos.x,portal.position.z-pos.z)<1.4){play('clang',.8,1.3);lvl==MAPS.length-1?end('STATION GERETTET!','Neues Spiel',true):end('Deck geschafft','Nächstes Deck',true)}}}
const mm=$('map').getContext('2d');
function hud(){$('hp').textContent=`✚ ${Math.ceil(hp)}`;$('hp').style.color=hp<35?'#ff5a5a':'#8dffb0';$('left').textContent=`🤖 ${foes.length}   ★ ${score}`;$('hurt').style.opacity=armorFlash*1.8;
 const k=120/Math.max(grid[0].length,grid.length);mm.clearRect(0,0,120,120);mm.fillStyle='#9ab8d055';grid.forEach((r,j)=>r.forEach((c,i)=>{if(c=='#')mm.fillRect(i*k,j*k,k,k)}));
 const dot=(x,z,c,r)=>{mm.fillStyle=c;mm.beginPath();mm.arc(x/S*k,z/S*k,r,0,7);mm.fill()};foes.forEach(f=>dot(f.p.x,f.p.z,'#ff4040',f.k=='B'?5:2.5));items.forEach(i=>dot(i.g.position.x,i.g.position.z,'#ffd040',2));if(portal)dot(portal.position.x,portal.position.z,'#60ff90',5);
 mm.save();mm.translate(pos.x/S*k,pos.z/S*k);mm.rotate(-yaw);mm.fillStyle='#fff';mm.beginPath();mm.moveTo(0,-6);mm.lineTo(4,4);mm.lineTo(-4,4);mm.fill();mm.restore()}
load(0);viewmodel();hp=100;
let last=0,slow=0,q_=0;function auto(d){if(state!='run'||d>.4)return;slow=slow*.97+d*.03;if(slow>.034&&time>2){slow=.02;q_++;if(q_<=2){rn.setPixelRatio(rn.getPixelRatio()*.78);size()}else if(q_==3)bloom.enabled=false}}
rn.setAnimationLoop(ms=>{auto((ms-last)/1000);const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(state=='run')step(dt);else if(state!='shot'){cam.position.copy(pos);cam.rotation.set(pitch,yaw,0);placeGun();gun.rotation.set(.035,.075,0)}hud();comp.render()});
window.KW={info:()=>({calls:rn.info.render.calls,kids:world.children.length,geo:rn.info.memory.geometries,fx:fx.length}),played:lastS,all:Object.keys(SND),run(){state="run"},addFoe,attack,later,V,q:()=>q_,hide(){gun.visible=false},freeze(){state="shot"},arm(n){have=[true,true,true];weapon=n;viewmodel()},get s(){return{state,lvl,hp,foes:foes.length,score}},foes:()=>foes,pos,aim(y,p){yaw=y;pitch=p||0},fire,step,god(){hp=1e9},kill,portal:()=>portal,sees,begin};
