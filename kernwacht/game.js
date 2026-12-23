import * as T from 'three';
import {ladeAlles,mat,teile,teil,gruppe,figur} from './modelle.js';
import {DECKS,karte} from './karten.js';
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
import s_door from './sound/door.mp3';
import s_e_fire from './sound/e_fire.mp3';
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
import s_w3 from './sound/w3.mp3';
import s_w4 from './sound/w4.mp3';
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
const MAPS=DECKS;
const rn=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});rn.setPixelRatio(Math.min(devicePixelRatio,1.5));rn.toneMapping=T.ACESFilmicToneMapping;rn.toneMappingExposure=1.05;document.body.prepend(rn.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(75,1,.03,120);cam.rotation.order='YXZ';sc.add(cam);
const comp=new EffectComposer(rn),bloom=new UnrealBloomPass(new T.Vector2(innerWidth/2,innerHeight/2),.5,.45,.92);comp.addPass(new RenderPass(sc,cam));comp.addPass(bloom);comp.addPass(new OutputPass());
const size=()=>{rn.setSize(innerWidth,innerHeight);comp.setPixelRatio(rn.getPixelRatio());comp.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?90:72;cam.updateProjectionMatrix()};onresize=size;size();
const tex=(fn,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=c.height=256;fn(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t};
const noise=(g,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${a})`:`rgba(255,255,255,${a*.5})`;g.fillRect(rnd(0,256),rnd(0,256),rnd(1,4),rnd(1,3))}};
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,metalness:.55,roughness:.45,...o}),GL=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p&&p.add(o);return o},bx=(w,h,d)=>new T.BoxGeometry(w,h,d),cy=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n),sp=r=>new T.SphereGeometry(r,14,10);
let level,grid,world,foes=[],shots=[],items=[],fx=[],portal,state='menu',lvl=0,hp=100,armorFlash=0,weapon=0,have=[true,false,false,false,false],ammo=[0,24,90,0,0],armor=0,key=false,doors=[],barrels=[],diff=1,score=0,cool=0,kick=0,bob=0,time=0;
const pos=V(0,1.6,0);let yaw=0,pitch=0;
const wallAt=(x,z)=>{const i=Math.floor(x/S),j=Math.floor(z/S),c=grid[j]?.[i];if(c==undefined||c=='#')return true;if(c=='D'||c=='L'){const d=doors.find(d=>d.i==i&&d.j==j);return !!d&&d.open<.7&&Math.abs(d.quer?x-d.x:z-d.z)<.32}return false};
const blocked=(x,z,r)=>solids.some(o=>Math.hypot(x-o[0],z-o[1])<o[2]+r*.6)||wallAt(x-r,z-r)||wallAt(x+r,z-r)||wallAt(x-r,z+r)||wallAt(x+r,z+r);
function move(p,dx,dz,r){if(!blocked(p.x+dx,p.z,r))p.x+=dx;if(!blocked(p.x,p.z+dz,r))p.z+=dz}
function sees(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.5);for(let i=1;i<n;i++)if(wallAt(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
// ---------- Ton ----------
const SND={a_fire:s_a_fire,a_wake:s_a_wake,b_charge:s_b_charge,b_fire:s_b_fire,b_hum:s_b_hum,boom_n:s_boom_n,boss_fire:s_boss_fire,boss_wake:s_boss_wake,c_fire:s_c_fire,c_wake:s_c_wake,casing:s_casing,clang:s_clang,die_a:s_die_a,die_b:s_die_b,die_c:s_die_c,door:s_door,e_fire:s_e_fire,hurt:s_hurt,pickup:s_pickup,ping:s_ping,rocket:s_rocket,room:s_room,step_a:s_step_a,step_c:s_step_c,switch:s_switch,w0:s_w0,w1:s_w1,w1r:s_w1r,w2:s_w2,w2s:s_w2s,w3:s_w3,w4:s_w4,walk1:s_walk1,walk2:s_walk2};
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
const KINDS={a:{hp:70,sp:3,dmg:4,rate:1.7,r:.6,pts:100,h:1.5,s:1.14},e:{hp:90,sp:2.4,dmg:20,rate:3.4,r:.6,pts:200,h:1.5,s:1.16},b:{hp:40,sp:4,dmg:10,rate:2.4,r:.65,pts:150,h:2.2,s:1.15},c:{hp:220,sp:1.8,dmg:20,rate:2.6,r:.9,pts:300,h:1.7,s:1.32},B:{hp:1100,sp:1.6,dmg:14,rate:1.7,r:1.35,pts:2000,h:2.2,s:1.66}};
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
const AUGE={a:'#ff1c08',b:'#ff2a10',c:'#ff5a10',e:'#20ff60',B:'#b040ff'};
function robot(k){const K=KINDS[k],g=new T.Group(),f=figur('bot_'+k),col=AUGE[k],y=k=='b'?.02:1.985*K.s;f.scale.setScalar(K.s);g.add(f);
 const bar=new T.Sprite(new T.SpriteMaterial({color:'#ff4040'}));bar.position.y=k=='b'?.8:2.3*K.s;if(k=='b')f.userData.by.kopf.scale.setScalar(.74);bar.visible=false;g.add(bar);
 const sh=new T.Mesh(new T.PlaneGeometry(2.4*K.s,2.4*K.s),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);
 const cone=new T.Mesh(new T.CylinderGeometry(.03,.9,5,20,1,true).translate(0,-2.5,0),coneMat(col,k=='b'?.34:.2));cone.position.set(0,y,k=='b'?.62:.12*K.s);cone.rotation.x=-Math.PI/2+.13;g.add(cone);
 const ax=.035*K.s*(k=='b'?1.3:1),az=k=='b'?.47:.1*K.s;for(const u of[-ax,ax])glow(col,.2*K.s,g,u,k=='b'?-.02:1.971*K.s,az,.55);
 g.userData={bar,sh,cone,by:f.userData.by,f};return g}
// Mündungen in Roboter-Koordinaten
const MZ={a:[-.1,1.45,.88],e:[-.1,1.45,1.3],b:[0,-.12,.44],arm:[.5,1.32,.74],rak:[.29,1.98,.28],kan:[.36,2.02,.38]},mz3=(e,n,q=1)=>{const p=MZ[n],k=KINDS[e.k].s;return vol3(e,p[0]*q*k,p[1]*k,p[2]*k)};
function bewege(e,dt,run,d){const B=e.o.userData.by,w=Math.min(1,(e.w||0)+(run?dt*5:-dt*5));e.w=Math.max(0,w);const v=e.k=='B'?4.6:e.k=='c'?5.2:7,k=e.w;e.g=(e.g||0)+dt*v*(run?1:.2);e.rk=Math.max(0,(e.rk||0)-dt*5);
 [['L',0],['R',Math.PI]].forEach(([n,o])=>{const a=e.g+o,th=-Math.sin(a)*.52*k-.06,kn=(Math.max(0,Math.cos(a))*.95+.1)*k+.08;B['schenkel'+n].rotation.x=th;B['wade'+n].rotation.x=kn;B['fuss'+n].rotation.x=-(th+kn)*.75});
 const br=Math.sin(e.t*1.7);B.becken.position.y=1.06-.035*k+Math.abs(Math.sin(e.g))*.05*k;B.becken.rotation.set(.06*k,Math.sin(e.g)*.1*k,Math.cos(e.g)*.03*k);B.rumpf.rotation.set(.1*k+br*.012-e.rk*.1,-Math.sin(e.g)*.17*k,0);
 const zu=Math.atan2(pos.y-1.98*KINDS[e.k].s,Math.max(1,d));B.kopf.rotation.set(-zu*.8+br*.02,Math.sin(e.t*.9)*(e.awake?.06:.5)+(Math.sin(e.t*7.3)>.985?.12:0),Math.sin(e.t*.6)*.05);
 for(const n of['L','R']){const s=n=='L'?1:-1;B['ober'+n].rotation.x=e.rk*.16*(e.k=='a'||e.k=='e'?.4:1)+Math.sin(e.g+(s>0?Math.PI:0))*.05*k+br*.015;B['unter'+n].rotation.x=-e.rk*.1;if(B['klinge'+n])B['klinge'+n].rotation.set(Math.sin(e.t*2.3+s)*.12-(d<4?Math.abs(Math.sin(e.t*9))*.7:0),Math.sin(e.t*1.4)*.1*s,0)}}
let solids=[],fans=[],steam=[],dust,cores=[];
const glowTex=tex(g=>{const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'#fff');r.addColorStop(.3,'#fff8');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,256,256)});
const glow=(c,s,p,x,y,z,o=.8)=>{const q=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));q.scale.set(s,s,1);q.position.set(x,y,z);p.add(q);return q};
const screens=()=>[0,1,2].map(k=>tex(g=>{g.fillStyle='#041014';g.fillRect(0,0,256,256);g.fillStyle=g.strokeStyle=['#40f0ff','#7dff6a','#ffb020'][k];g.lineWidth=3;g.font='bold 22px monospace';for(let i=0;i<5;i++)g.fillText(['KERN','TEMP','O2','DECK','ROBO','NETZ'][(i+k*2)%6]+' '+(rnd(10,99)|0),14,34+i*28);g.beginPath();for(let x=10;x<246;x+=8)g.lineTo(x,200+Math.sin(x*.07+k)*18+rnd(-10,10));g.stroke();g.strokeRect(6,6,244,244)}));
const space=tex(g=>{g.fillStyle='#02030a';g.fillRect(0,0,256,256);for(let i=0;i<260;i++){g.fillStyle=`rgba(255,255,255,${rnd(.2,1)})`;g.fillRect(rnd(0,256),rnd(0,256),rnd(1,2.5),rnd(1,2.5))}const r=g.createRadialGradient(70,210,20,90,220,130);r.addColorStop(0,'#7ab8ff');r.addColorStop(.6,'#24508a');r.addColorStop(.62,'#24508a00');g.fillStyle=r;g.fillRect(0,0,256,256)});
let fassNetz;
function decorate(){let parts=[];solids=[];fans=[];steam=[];cores=[];const CC=new T.Color(),sm=screens().map(t=>GL('#ffffff')).map((m,i)=>m),tx=screens();sm.forEach((m,i)=>m.map=tx[i]);
 const put=(g,c,x,y,z,ry=0,rx=0,rz=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(1,1,1)));CC.set(c);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([CC.r,CC.g,CC.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)};
 const inst={};barrels=[];const prop=(n,x,y,z,ry=0,k=1)=>(inst[n]??=[]).push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),V(k,k,k))),fass=(x,z)=>{barrels.push({x,z,n:(inst.fass||[]).length,hp:30});prop('fass',x,0,z,R()*6)};
 let seed=7+lvl*91;const R=()=>(seed=seed*16807%2147483647)/2147483647,accent=level.c;
 grid.forEach((row,j)=>row.forEach((c,i)=>{if(c=='#')return;const cx=i*S+S/2,cz=j*S+S/2,near=[[0,-1],[1,0],[0,1],[-1,0]].filter(([a,b])=>grid[j+b]?.[i+a]=='#');
  // Deckenträger und Leitungen
  if(i%2==0){put(bx(.28,.22,S),'#3a404c',cx-S/2,3.87,cz);put(cy(.05,.05,S,6),'#1a1c22',cx-S/2+.35,3.85,cz,0,Math.PI/2)}
  if(j%3==0)put(cy(.14,.14,S,10),'#8a5a32',cx,3.7,cz+1.3,0,0,Math.PI/2);
  for(const[a,b]of near){const ry=Math.atan2(-a,-b),at=(u,y,d)=>[cx+a*(S/2-d)+Math.cos(ry)*u,y,cz+b*(S/2-d)-Math.sin(ry)*u],P=(g,col,u,y,d,rx=0,rz=0)=>put(g,col,...at(u,y,d),ry,rx,rz),r=R();
   P(bx(.22,4,.14),'#2c313c',-S/2+.11,2,.07);P(bx(S,.14,.1),'#232832',0,.07,.05);
   for(const[y,rad,col]of[[3.35,.1,'#6b7486'],[3.12,.06,'#b8862a']]){P(cy(rad,rad,S,8),col,0,y,.18,0,Math.PI/2);P(cy(rad*1.4,rad*1.4,.12,8),'#2a2e38',rnd(-1.5,1.5),y,.18,0,Math.PI/2)}
   if(r<.12){prop('konsole',...at(0,0,.62),ry);solids.push([...((q)=>[q[0],q[2]])(at(0,0,.5)),.55]);const m=mesh(new T.PlaneGeometry(1.5,.95),sm[R()*3|0],...at(0,2.25,.2),world);m.rotation.y=ry;P(bx(1.7,1.12,.14),'#14171e',0,2.25,.1)}
   else if(r<.17){for(const u of[-.95,0,.95])prop('server',...at(u,0,.38),ry);solids.push([...((q)=>[q[0],q[2]])(at(0,0,.3)),.6])}
   else if(r<.24){const m=mesh(new T.PlaneGeometry(2.4,1.3),GL('#cfd8ff'),...at(0,2.15,.03),world);m.rotation.y=ry;m.material.map=space;for(const u of[-1.28,0,1.28])P(bx(.14,1.55,.18),'#525a6a',u,2.15,.09);for(const y of[1.43,2.87])P(bx(2.7,.14,.18),'#525a6a',0,y,.09)}
   else if(r<.29){P(new T.TorusGeometry(.62,.09,8,24),'#525a6a',0,2.2,.14);P(new T.CircleGeometry(.6,24),'#07080b',0,2.2,.05);const f=new T.Group();f.position.set(...at(0,2.2,.11));f.rotation.y=ry;world.add(f);const rot=new T.Group();f.add(rot);for(let k=0;k<5;k++){const bl=mesh(bx(.5,.16,.02),M('#7a8394'),Math.cos(k*1.257)*.28,Math.sin(k*1.257)*.28,0,rot);bl.rotation.z=k*1.257+.35}mesh(sp(.1),M('#222'),0,0,.03,rot);fans.push(rot)}
   else if(r<.36){for(const u of[-.9,-.3,.4]){const h=rnd(1.2,2.4);P(cy(.09,.09,h,8),'#6b7486',u,h/2,.2);P(new T.TorusGeometry(.16,.035,6,14),'#d8323f',u,h*.7,.32);P(sp(.13),'#6b7486',u,h,.2)}steam.push(at(.4,.5,.4))}
  }
  // Kisten und Fässer in Ecken
  if(near.length>=2&&c==' '&&R()<.75){const[a,b]=near[0],[d,e]=near[1];if(a*d+b*e==0){const x=cx+(a+d)*1.35,z=cz+(b+e)*1.35;if(R()<.55){const q=R()*.5;prop('kiste',x,0,z,q);if(R()<.55)prop('kiste',x+.05,.98,z,q+R()*.8,.72)}else fass(x,z);solids.push([x,z,.6])}}
  if(!near.length&&c==' '&&(i*5+j*7)%13==0&&!('DL'.includes(grid[j-1]?.[i])||'DL'.includes(grid[j+1]?.[i])||'DL'.includes(grid[j]?.[i-1])||'DL'.includes(grid[j]?.[i+1]))){const gx=cx+1.5*(R()<.5?-1:1),gz=cz+1.5*(R()<.5?-1:1);if(R()<.4){prop('generator',gx,0,gz,0);solids.push([gx,gz,.85])}else{fass(gx,gz);solids.push([gx,gz,.45])}}
 }));
 const all=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.42}));world.add(all);for(const n in inst){const o=new T.InstancedMesh(teil('requisiten',n),mat.requisiten,inst[n].length);inst[n].forEach((q,k)=>o.setMatrixAt(k,q));o.frustumCulled=false;world.add(o);if(n=='fass')fassNetz=o}
 // Reaktorkern im letzten Deck
 if(level.boss){const x=grid[0].length*S/2,z=8.5*S;const core=mesh(new T.IcosahedronGeometry(.45,1),GL('#ff7a50'),x,3.2,z,world);for(const k of[.8,1.05]){const r=mesh(new T.TorusGeometry(k,.05,8,40),M('#c8ccd6'),0,0,0,core);cores.push(r)}glow('#ff5030',4,core,0,0,0,.6);cores.push(core)}
 // Staub
 const n=500,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([rnd(0,grid[0].length*S),rnd(.2,3.8),rnd(0,grid.length*S)],i*3);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));dust=new T.Points(g,new T.PointsMaterial({color:'#aac4e8',size:.035,transparent:true,opacity:.6}));world.add(dust)}
const free=o=>o.traverse(q=>q.geometry?.dispose());
const HART=[.7,1,1.45];
function addFoe(c,x,z){const K=KINDS[c],o=robot(c);o.position.set(x,c=='b'?2.1:0,z);world.add(o);foes.push({k:c,...K,hp:K.hp*HART[diff],max:K.hp*HART[diff],o,p:o.position,cd:rnd(.5,2),awake:false,flash:0,side:1,t:rnd(0,9)});return foes[foes.length-1]}
function load(n){if(world){sc.remove(world);free(world);marks.length=casings.length=0}world=new T.Group();sc.add(world);level=MAPS[n];grid=karte(level);key=false;doors=[];foes=[];later.length=0;shots=[];items=[];fx=[];portal=null;
 const W=grid[0].length,H=grid.length;sc.background=new T.Color('#07080c');sc.fog=new T.Fog('#07080c',20,62);
 world.add(new T.HemisphereLight('#dfe6ff','#4a3a34',1.55));
 const walls=[];grid.forEach((r,j)=>r.forEach((c,i)=>{if(c=='#'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>grid[j+b]?.[i+a]&&grid[j+b][i+a]!='#'))walls.push([i,j])}));
 const m=new T.Matrix4(),ton=new T.Color(level.c).lerp(new T.Color('#ffffff'),.8);for(const n of['wand1','wand2'])mat[n].emissive.set(level.c),mat[n].color.copy(ton);mat.requisiten.emissive.set('#ffffff');
 for(const v of[0,1]){const l=walls.filter(([i,j])=>((i*3+j*5)%4==0)==!!v),wi=new T.InstancedMesh(bx(S,4,S),mat[v?'wand2':'wand1'],Math.max(1,l.length));l.forEach(([i,j],k)=>wi.setMatrixAt(k,m.makeTranslation(i*S+S/2,2,j*S+S/2)));wi.count=l.length;wi.frustumCulled=false;world.add(wi)}
 for(const[y,rx,n]of[[0,1,'boden'],[4,-1,'decke']]){const g=new T.PlaneGeometry(W*S,H*S),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*W,u.getY(i)*H);const p=mesh(g,mat[n],W*S/2,y,H*S/2,world);p.rotation.x=-rx*Math.PI/2}
 grid.forEach((r,j)=>r.forEach((c,i)=>{if(c!='D'&&c!='L')return;const o=new T.Group(),quer=r[i-1]!='#';o.position.set(i*S+S/2,0,j*S+S/2);if(quer)o.rotation.y=Math.PI/2;world.add(o);const f=mesh(teil('requisiten','rahmen'),mat.requisiten,0,0,0,o),L=mesh(teil('requisiten','torL'),mat.requisiten,0,0,0,o),Rr=mesh(teil('requisiten','torR'),mat.requisiten,0,0,0,o);
  mesh(bx(.62,2.9,.16),PBR('#1a1c21',.8,.5),0,1.75,0,L);const lm=G(c=='L'?'#ff2010':'#30ff80',1.6),bar=mesh(bx(.3,.3,.42),lm,0,1.7,0,L);doors.push({i,j,x:o.position.x,z:o.position.z,quer,open:0,lock:c=='L',L,R:Rr,bar})}));
 const lamps=[];uRim.value.set(level.c);let lights=0;grid.forEach((r,j)=>r.forEach((c,i)=>{const x=i*S+S/2,z=j*S+S/2;if(c!='#'&&i%3==1&&j%3==1){mesh(bx(1.6,.08,.5),G('#dfefff',1.6),x,3.96,z,world);lamps.push([x,z]);if(lights<7&&(i+j)%2==0){lights++;const L=new T.PointLight(level.c,20,18,1.5);L.position.set(x,3.4,z);world.add(L)}}
  if(c=='P'){pos.set(x,1.6,z);yaw=[[0,-1],[0,1],[-1,0],[1,0]].map(([a,b])=>{let d=0;while(grid[j+b*(d+1)]?.[i+a*(d+1)]!='#'&&d<20)d++;return[d,Math.atan2(-a,-b)]}).sort((a,b)=>b[0]-a[0])[0][1];pitch=0}
  if(KINDS[c])addFoe(c,x,z);
  if('+m2345wk'.includes(c)&&c!=' ')addItem(c,x,z)}));
 const lc=new T.Color(level.c).lerp(new T.Color('#ffffff'),.45),cn=new T.InstancedMesh(new T.CylinderGeometry(.42,1.7,3.8,28,1,true),coneMat(lc,.34),lamps.length),pg=new T.PlaneGeometry(4.6,4.6).rotateX(-Math.PI/2),po=new T.InstancedMesh(pg,new T.MeshBasicMaterial({map:glowTex,color:lc,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false}),lamps.length);
 lamps.forEach(([x,z],k)=>{cn.setMatrixAt(k,m.makeTranslation(x,2.02,z));po.setMatrixAt(k,m.makeTranslation(x,.02,z))});cn.frustumCulled=po.frustumCulled=false;world.add(cn,po);
 decorate();$('name').textContent=level.n}
function addItem(c,x,z){const g=new T.Group();g.position.set(x,.8,z);const n={'+':'medi',m:'muni',w:'weste',k:'karte'}[c],col={'+':'#ff4050',m:'#ffd040',w:'#40b0ff',k:'#ff3020'}[c]||'#ffd040';if(n){const o=mesh(teil('requisiten',n),mat.requisiten,0,0,0,g);o.scale.setScalar(c=='k'?1.6:1.25)}else{const o=gruppe('waffe'+(+c-1));for(const h of['handL','handR'])o.userData.by[h].visible=false;o.scale.setScalar(1.35);o.position.set(0,0,-.2);g.add(o)}
 const r=mesh(new T.TorusGeometry(.6,.025,6,28),G(col,1.5),0,-.72,0,g);r.rotation.x=Math.PI/2;glow(col,2.2,g,0,0,0,.3);world.add(g);items.push({c,g})}
// ---------- Waffen ----------
const WEAP=[{n:'Plasma',cd:.28,dmg:24,pel:1,spread:.004,c:'#40d8ff'},{n:'Schrot',cd:.8,dmg:15,pel:9,spread:.07,c:'#ffa030'},{n:'Gatling',cd:.08,dmg:13,pel:1,spread:.024,c:'#ff50d0'},{n:'Raketen',cd:1,dmg:150,pel:0,spread:0,c:'#ff9030'},{n:'Railgun',cd:1.25,dmg:260,pel:1,spread:0,c:'#a080ff'}];
const gun=new T.Group();cam.add(gun);
const GS=.55,HALT=[[.125,-.2,-.3],[.12,-.2,-.31],[.15,-.25,-.34],[.17,-.265,-.3],[.125,-.21,-.34]],SPITZE=[[0,.06,-.63],[0,.068,-.67],[0,.075,-.76],[0,.115,-.6],[0,.062,-.92]],netz=[];
function placeGun(x=0,y=0,z=0){const w=Math.min(1,Math.max(0,cam.aspect-.5)),h=HALT[weapon];gun.scale.setScalar(GS);gun.position.set((h[0]*(.45+.55*w)+x)*GS,(h[1]-.03*(1-w)+y)*GS,(h[2]-.09*(1-w)+z)*GS)}
let tipP=V(0,0,-.6),pump,spin,spinV=0,wechsel=0,schuss=0;
const muzzle=()=>{const c=cam.getWorldPosition(V(0,0,0));return gun.localToWorld(tipP.clone()).sub(c).multiplyScalar(1/GS).add(c)};
function viewmodel(){const g=netz[weapon]??=gruppe('waffe'+weapon);g.rotation.y=Math.PI;gun.clear();gun.add(g);pump=g.userData.by.pumpe;spin=g.userData.by.laeufe;if(pump)pump.userData.z??=pump.position.z;tipP.set(...SPITZE[weapon]);wechsel=.35;$('weap').textContent=WEAP[weapon].n+' '+(weapon?ammo[weapon]:'∞');document.querySelectorAll('#leiste b').forEach((b,i)=>b.className=i==weapon?'an':have[i]?'da':'')}
function sparks(p,c,n,sz=.1){for(let i=0;i<n;i++){const o=mesh(bx(sz,sz,sz),G(c,1.8),p.x,p.y,p.z,world);fx.push({o,v:V(rnd(-4,4),rnd(-1,6),rnd(-4,4)),t:rnd(.25,.7),g:12})}}
let shake=0,punch=0,flashT=0;const casings=[];
const mzl=new T.PointLight('#fff',0,26,1.4);mzl.position.set(0,0,-1.2);cam.add(mzl);
const starTex=tex(g=>{g.translate(128,128);const r=g.createRadialGradient(0,0,0,0,0,70);r.addColorStop(0,'#fff');r.addColorStop(.5,'#fffc');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(-128,-128,256,256);g.fillStyle='#ffffffd0';for(let i=0;i<14;i++){const a=i*.449,l=rnd(70,126),b=.11;g.beginPath();g.moveTo(Math.cos(a-b)*30,Math.sin(a-b)*30);g.lineTo(Math.cos(a)*l,Math.sin(a)*l);g.lineTo(Math.cos(a+b)*30,Math.sin(a+b)*30);g.fill()}});
const mkFlash=(c,o)=>{const q=new T.Sprite(new T.SpriteMaterial({map:starTex,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));q.renderOrder=9;q.visible=false;cam.add(q);return q};
const fOut=mkFlash('#ff8a20',.95),fIn=mkFlash('#fff6d0',1);
function blast(w){const i=weapon,size=[.2,.46,.24,.6,.4][i]*Math.min(1.1,.55+cam.aspect*.4),col=['#30d8ff','#ff8a20','#ff40c0','#ff9030','#9070ff'][i];flashT=.07;shake=Math.max(shake,[.35,1,.22,1.2,1.3][i]);punch=Math.max(punch,[3,9,1.6,10,11][i]);
 fOut.material.color.set(col);for(const[q,k]of[[fOut,1],[fIn,.5]]){q.visible=true;q.scale.setScalar(size*k*rnd(.85,1.15));q.material.rotation=rnd(0,6);q.position.copy(cam.worldToLocal(gun.localToWorld(tipP.clone())));q.position.z-=.02}
 mzl.color.set(col);mzl.intensity=[8,20,7,24,20][i];
 const fwd=V(0,0,-1).applyQuaternion(cam.quaternion),right=V(1,0,0).applyQuaternion(cam.quaternion),mz=muzzle();
 if(!wallAt(mz.x,mz.z))for(let n=0;n<[1,5,1,10,4][i];n++){const o=glow('#9aa0ac',.12,world,mz.x+rnd(-.08,.08),mz.y,mz.z+rnd(-.08,.08),.2);fx.push({o,v:fwd.clone().multiplyScalar(rnd(.4,1.6)).add(V(rnd(-.3,.3),.5,rnd(-.3,.3))),t:.8,g:0,grow:.8,smoke:1})}
 if(i==1||i==2){for(let n=0;n<1;n++){const c=mesh(cy(i==1?.022:.012,i==1?.022:.012,i==1?.09:.06,8),i==1?PBR('#a01810',.1,.4):PBR('#c9983a',1,.3,.8),0,0,0,world);c.position.copy(pos).addScaledVector(fwd,.55).addScaledVector(right,.18);c.position.y-=.25;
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
 const alle=teile('bot_'+f.k),wahl=alle.filter(q=>f.k=='b'||/kopf|ober|unter|schenkel|wade|rumpf|waffe/.test(q.n));for(const q of wahl){const o=mesh(q.g,mat['bot_'+f.k],c.x+rnd(-.3,.3),c.y+rnd(-.3,.6),c.z+rnd(-.3,.3),world),kopf=q.n=='kopf';o.scale.setScalar(f.s);o.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6));fx.push({o,v:V(rnd(-5,5),kopf?rnd(7,9):rnd(3,7),rnd(-5,5)),t:rnd(2,3.2),g:16,spin:rnd(3,9),burn:Math.random()<.5,keep:1})}
 for(let n=0;n<16*big;n++){const o=mesh(n%2?rb(rnd(.08,.3),rnd(.03,.08),rnd(.1,.34)):cy(.035,.035,rnd(.2,.55),6),n%3?PBR('#2a2d34'):GL('#ff5a08'),c.x,c.y,c.z,world);fx.push({o,v:V(rnd(-9,9),rnd(2,11),rnd(-9,9)),t:rnd(.9,1.8),g:18,spin:rnd(4,16),burn:n%4==0})}
 // Nachexplosionen und brennendes Wrack
 const p=c.clone();for(let n=1;n<=(f.k=='B'?8:2);n++)later.push({t:n*.17,fn(){const q=p.clone().add(V(rnd(-1,1)*big,rnd(-.7,.4),rnd(-1,1)*big));fireball(q,.7*big,8);streaks(q,14,'#ffb040');shock(q,'#ff8030',7,false);play('rocket',.5,rnd(.9,1.4),.05,q);shake=Math.max(shake,.7);mzl.intensity=50}});
 for(let n=0;n<14;n++)later.push({t:.4+n*.2,fn(){const o=glow(n%2?'#ff7a10':'#ffb030',rnd(.3,.7)*big,world,p.x+rnd(-.5,.5),.2,p.z+rnd(-.5,.5),.9);fx.push({o,v:V(0,rnd(.5,1.4),0),t:rnd(.3,.6),g:0,grow:-.4});if(n%3==0)smoke(V(p.x,.6,p.z),.6,1)}})}
const hitL=new T.PointLight('#fff',0,14,1.5);sc.add(hitL);
function lit(p,c,v){hitL.position.copy(p);hitL.color.set(c);hitL.intensity=v}
// Strahl bis zur nächsten Wand verfolgen
function cast(a,d,test){const q=a.clone();for(let t=0;t<50;t+=.2){q.copy(a).addScaledVector(d,t);if(q.y<0||q.y>4||wallAt(q.x,q.z)){q.addScaledVector(d,-.12);return{q,wall:true}}const h=test?.(q);if(h)return{q,h}}return{q}}
function fire(){if(cool>0||state!='run')return;const w=WEAP[weapon],i=weapon;if(i&&ammo[i]<=0){play('switch',.7);weapon=0;viewmodel();return}cool=w.cd;kick=1;if(i){ammo[i]--;$('weap').textContent=w.n+' '+ammo[i]}
 if(i==1){play('w1',1.15);thump(.55,.22);setTimeout(()=>play('w1r',.7),340)}else if(i==3){play('w3',1.1);thump(.6,.3)}else if(i==4){play('w4',1.1);thump(.5,.25,180)}else if(i==2){play('w2',.72);thump(.22,.07,150);spinV=26}else{play('w0',.95);thump(.35,.14,140)}
 blast(w);const dir=V(0,0,-1).applyEuler(cam.rotation);
 // Zielhilfe auf dem Handy
 if(touch){let best=.11,aim;for(const f of foes){const c=f.p.clone().setY(f.h),d=c.clone().sub(pos).normalize(),a=d.angleTo(dir);if(a<best&&sees(pos,f.p)){best=a;aim=d}}if(aim)dir.copy(aim)}
 const from=muzzle();if(i==3){const st=wallAt(from.x,from.z)?pos.clone():from;shell(st,dir,{rocket:true,col:'#ff8020',sp:26,dmg:w.dmg});shots[shots.length-1].mine=true}
 const durch=new Set();for(let n=0;n<w.pel;n++){const d=dir.clone().add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(w.spread)).normalize(),{q,h:hit,wall}=cast(pos,d,q=>{const f=foes.find(f=>trifft(f,q));if(f&&i==4){if(!durch.has(f)){durch.add(f);treffer(f,q.clone(),w,d)}return}return f||fassBei(q)});
  if(i==0){beam(from,q,'#18b8ff',.045,.32);bolt(from,q,'#9af0ff',.011,.16);bolt(from,q,'#40c8ff',.008,.2,.26);const L=from.distanceTo(q),dq=new T.Quaternion().setFromUnitVectors(V(0,0,1),d);
   for(let k=1;k<Math.min(9,L);k++){const r=mesh(ringGeo,new T.MeshBasicMaterial({color:'#38c8ff',transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),0,0,0,world);r.position.copy(from).lerp(q,k/Math.min(9,L));r.quaternion.copy(dq);r.scale.setScalar(.5);fx.push({o:r,v:V(0,0,0),t:.24+k*.015,g:0,grow:4.5,fade:3})}}
  else if(i==1)beam(from,q,'#ff9a28',.0085,.13,0);else if(i==4){beam(from,q,'#7a50ff',.07,.7);beam(from,q,'#ffffff',.02,.5);bolt(from,q,'#c0a8ff',.014,.5,.3);bolt(from,q,'#8060ff',.01,.6,.5);streaks(q,30,'#b090ff');shock(q,'#9070ff',6,false)}else{beam(from,q,'#ff30c0',.017,.09,.5);if(Math.random()<.4)bolt(from,q,'#ffa0f0',.007,.08,.1)}
  if(!n)lit(q.clone().addScaledVector(d,-.5),w.c,i==1?12:7);
  if(hit?.o)treffer(hit,q,w,d);else if(hit)fassTreffer(hit,w.dmg);else if(wall)impact(q,d,w.c)}}
const trifft=(f,q)=>Math.hypot(q.x-f.p.x,q.z-f.p.z)<f.r*1.05&&(f.k=='b'?Math.abs(q.y-f.p.y)<.7:q.y>.1&&q.y<2.25*f.s);
const fassBei=q=>q.y<1.15?barrels.find(b=>b.hp>0&&Math.hypot(q.x-b.x,q.z-b.z)<.45):null;
function treffer(f,q,w,d){const kopf=f.k!='b'&&q.y>1.82*f.s&&weapon!=1;play('ping',.5,rnd(.9,1.3),.07,q);f.hp-=w.dmg*(kopf?2:1);f.flash=.08;f.rk=Math.min(1,(f.rk||0)+.3);wake(f);sparks(q,'#ffd060',weapon==1?2:4,.05);streaks(q,weapon==1?2:5,w.c);const g=glow(w.c,.7,world,q.x,q.y,q.z,1);fx.push({o:g,v:V(0,0,0),t:.12,g:0,grow:4});$('cross').className=kopf?'hit kopf':'hit';setTimeout(()=>$('cross').className='',90);if(f.hp<=0){if(kopf){score+=50;toast('KOPFSCHUSS +50')}kill(f)}}
function fassTreffer(b,d){b.hp-=d;if(b.hp>0||b.weg)return;b.weg=true;fassNetz.setMatrixAt(b.n,new T.Matrix4().makeScale(0,0,0));fassNetz.instanceMatrix.needsUpdate=true;const k=solids.findIndex(o=>o[0]==b.x&&o[1]==b.z);if(k>=0)solids.splice(k,1);later.push({t:.05,fn(){knall(V(b.x,.8,b.z),4.2,120,true);const o=mesh(teil('requisiten','fass'),mat.requisiten,b.x,.6,b.z,world);fx.push({o,v:V(rnd(-3,3),rnd(8,11),rnd(-3,3)),t:1.6,g:16,spin:rnd(5,9),burn:1,keep:1})}})}
// Explosion mit Flächenschaden (Rakete, Fass) – Fässer zünden sich gegenseitig
function knall(c,r,dmg,ich){play('rocket',1.1,1,.04,c);play('boom_n',.8,1.1,.05,c);fireball(c,1.3,16);streaks(c,34,'#ffc060');smoke(c,1,7);shock(c,'#ffb060',10,true);shock(c,'#ff8030',9,false);lit(c,'#ff9040',70);shake=Math.max(shake,1.6*Math.max(0,1-c.distanceTo(pos)/14));for(const f of[...foes]){const d=Math.hypot(f.p.x-c.x,f.p.z-c.z);if(d<r&&sees(c,f.p)){f.hp-=dmg*(1-d/r*.6);wake(f);f.rk=1;if(f.hp<=0)kill(f)}}
 for(const b of barrels)if(b.hp>0&&Math.hypot(b.x-c.x,b.z-c.z)<r)fassTreffer(b,99);const d=Math.hypot(pos.x-c.x,pos.z-c.z);if(ich&&d<r*.8)hurt(28*(1-d/r))}
const ringGeo=new T.TorusGeometry(.12,.007,6,28);
// ---------- Angriffe der Roboter ----------
function wake(e){if(e.awake)return;for(const f of foes)if(f!=e&&!f.awake&&Math.hypot(f.p.x-e.p.x,f.p.z-e.p.z)<9&&sees(f.p,e.p))later.push({t:rnd(.3,.9),fn(){if(foes.includes(f))wake(f)}});e.awake=true;e.cd=Math.max(e.cd,.7);play({a:'a_wake',e:'a_wake',b:'a_wake',c:'c_wake',B:'boss_wake'}[e.k],e.k=='B'?1.1:.8,e.k=='b'?1.5:1,.5,e.p)}
const vol3=(e,x,y,z)=>e.o.localToWorld(V(x,y,z));
function flare(p,c,s_){const m=glow(c,s_,world,p.x,p.y,p.z,1);fx.push({o:m,v:V(0,0,0),t:.09,g:0,grow:5});lit(p,c,18)}
function shell(from,dir,o_){const big=o_.big,col=o_.col,o=new T.Group();o.position.copy(from);o.quaternion.setFromUnitVectors(V(0,1,0),dir);world.add(o);
 if(o_.rocket){mesh(cy(.05,.05,.42,12),PBR('#8a8f9a'),0,0,0,o);mesh(cy(0,.05,.14,12),PBR('#b01c0c',.45,.6),0,.28,0,o);for(let i=0;i<3;i++){const f=mesh(bx(.015,.14,.1),PBR('#2c2f37'),Math.sin(i*2.09)*.06,-.16,Math.cos(i*2.09)*.06,o);f.rotation.y=i*2.09}glow('#ffd080',.7,o,0,-.28,0,1);glow('#ff6a10',1.5,o,0,-.35,0,.8)}
 else{const L=big?1.5:1.1;for(const[r,c,p,k]of[[.13,col,2.4,.8],[.045,col,1.4,2],[.022,'#ffffff',1,2.6]]){const b=new T.Mesh(beamGeo,beamMat(c,p,k));b.scale.set(big?r*1.7:r,L,big?r*1.7:r);b.position.y=-L/2;o.add(b)}glow(col,big?1:.55,o,0,0,0,1)}
 shots.push({o,v:dir.clone().multiplyScalar(o_.sp),dmg:o_.dmg,rocket:o_.rocket,col})}
const aimAt=(from,sp=0)=>V(pos.x,1.35,pos.z).sub(from).normalize();
// gebündelter Strahl: erst dünne Ziellinie, dann Einschlag – ausweichen möglich
function lance(e,off,col,r,wait,ton='b_fire'){let dir,line;const n=8;play('b_charge',.7,.68/wait,.1,e.p);for(let i=0;i<n;i++)later.push({t:wait*i/n,fn(){if(!foes.includes(e))return;const a=mz3(e,...off);if(i<n-2)dir=aimAt(a);const{q}=cast(a,dir);beam(a,q,col,.004+.004*i/n,wait/n+.03,.6);const g=glow(col,.25+.1*i,world,a.x,a.y,a.z,1);fx.push({o:g,v:V(0,0,0),t:.1,g:0,grow:-1})}});
 later.push({t:wait,fn(){if(!foes.includes(e))return;const a=mz3(e,...off),{q}=cast(a,dir);e.rk=1;play(ton,1,e.k=='B'?.8:1.05,.05,e.p);beam(a,q,col,r,.34);bolt(a,q,'#ffffff',r*.25,.22,.12);bolt(a,q,col,r*.4,.28,.24);flare(a,col,1.3);streaks(q,12,col);sparks(q,'#ffe0b0',5,.05);const g=glow(col,1.2,world,q.x,q.y,q.z,1);fx.push({o:g,v:V(0,0,0),t:.3,g:0,grow:3});lit(q,col,30);
  const c=V(pos.x,1.3,pos.z).sub(a),t=c.dot(dir),miss=c.addScaledVector(dir,-t).length();if(t>0&&t<a.distanceTo(q)+.8&&miss<.6)hurt(e.dmg)}})}
function attack(e){if(e.k=='a'){play('a_fire',.95,1,.05,e.p);for(let i=0;i<3;i++)later.push({t:i*.1,fn(){if(!foes.includes(e))return;const a=mz3(e,'a');e.rk=1;flare(a,'#ffb050',.9);shell(a,aimAt(a).add(V(rnd(-.03,.03),rnd(-.02,.02),rnd(-.03,.03))).normalize(),{col:'#ff7a18',sp:17,dmg:e.dmg})}})}
 else if(e.k=='b')lance(e,['b'],'#ff1808',.035,.65);
 else if(e.k=='e')lance(e,['e'],'#18ff60',.03,1,'e_fire');
 else if(e.k=='c'&&(e.alt=!e.alt)){play('a_fire',.9,.85,.05,e.p);for(let i=0;i<8;i++)later.push({t:i*.07,fn(){if(!foes.includes(e))return;const a=mz3(e,'arm',i%2?1:-1);e.rk=.6;flare(a,'#ffb050',.7);shell(a,aimAt(a).add(V(rnd(-.06,.06),rnd(-.02,.03),rnd(-.06,.06))).normalize(),{col:'#ff9a28',sp:19,dmg:3})}})}
 else if(e.k=='c'){for(const s of[-1,1])later.push({t:s<0?0:.35,fn(){if(!foes.includes(e))return;const a=mz3(e,'rak',s);e.rk=1;play('c_fire',.95,1,.05,e.p);flare(a,'#ffa040',1.6);shell(a,aimAt(a),{rocket:true,col:'#ff8020',sp:10.5,dmg:e.dmg*.6})}})}
 else{e.alt=!e.alt;if(e.alt){for(const s of[-1,1])lance(e,['kan',s],'#a030ff',.06,.8)}else for(let r=0;r<3;r++)later.push({t:r*.28,fn(){if(!foes.includes(e))return;play('boss_fire',.8,1.1,.05,e.p);for(let i=-2;i<=2;i++){const a=mz3(e,'arm',i%2?1:-1);e.rk=1;shell(a,aimAt(a).applyAxisAngle(V(0,1,0),i*.15),{big:true,col:'#b040ff',sp:13,dmg:e.dmg*.7})}flare(vol3(e,0,2.05,1.2),'#b040ff',2)}})}}
function kill(f){const i=foes.indexOf(f);if(i<0)return;play('die_'+({B:'c',e:'a'}[f.k]||f.k),1.25,f.k=='B'?.75:1,0,f.p);play('boom_n',f.k=='a'||f.k=='b'?.55:1,f.k=='B'?.8:1,.05,f.p);thump(.5,.35);foes.splice(i,1);world.remove(f.o);const c=f.p.clone().setY(f.k=='b'?f.p.y:f.h);explode(c,f);score+=f.pts;if(Math.random()<.35)addItem(Math.random()<.5?'+':'m',f.p.x,f.p.z);
 if(!foes.length){portal=mesh(new T.TorusGeometry(1.2,.18,10,40),GL('#60ff90'),f.p.x,1.5,f.p.z,world);toast('Deck gesäubert – durch das grüne Portal!');play('clang',.8)}}
function hurt(d){if(state!='run')return;d*=[.6,1,1.35][diff];if(armor>0){const a=Math.min(armor,d*.65);armor-=a;d-=a}hp-=d;armorFlash=.35;shake=Math.max(shake,.7);play('hurt',.8,1,.15);if(hp<=0){hp=0;end('Ausgefallen','Nochmal dieses Deck')}}
function end(title,btn,win){state=win?'win':'dead';document.exitPointerLock?.();$('menu').style.display='flex';$('title').textContent=title;$('info').textContent=`Punkte: ${score}`;$('start').textContent=btn}
let tt;function toast(s){const e=$('toast');e.textContent=s;e.style.opacity=1;clearTimeout(tt);tt=setTimeout(()=>e.style.opacity=0,2600)}
const merk=()=>{try{localStorage.kernwacht=JSON.stringify({lvl,have,ammo,score,armor,diff})}catch{}};
function neu(){lvl=0;score=0;armor=0;have=[true,false,false,false,false];ammo=[0,24,90,0,0];weapon=0}
function begin(){audio();if(state=='win'){if(lvl==MAPS.length-1)neu();else lvl++}if(state!='pause'){if(state=='dead'){ammo[1]=Math.max(ammo[1],24);ammo[2]=Math.max(ammo[2],90)}hp=100;load(lvl);viewmodel();merk();toast(level.n+(doors.some(d=>d.lock)?' – finde die rote Karte und schalte alle ab':' – alle Roboter abschalten'))}state='run';$('menu').style.display='none';$('wahl').style.display='none';if(!touch)rn.domElement.requestPointerLock?.()}
$('wahl').onclick=e=>{const d=e.target.dataset.d;if(d==null)return;diff=+d;[...$('wahl').children].forEach(b=>b.className=b.dataset.d==d?'an':'')};
$('weiter').onclick=()=>{try{const g=JSON.parse(localStorage.kernwacht);({lvl,have,ammo,score,armor,diff}=g);state='menu'}catch{}$('weiter').style.display='none';begin()};
$('start').onclick=begin;
// ---------- Steuerung ----------
const keys={},touch=matchMedia('(pointer:coarse)').matches;let firing=false,stick=null,look=null,mx=0,my=0;
onkeydown=e=>{keys[e.code]=true;const n={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Digit5:4}[e.code];if(n!=null&&have[n]&&n!=weapon){weapon=n;viewmodel();play('switch',.6,1.1)}if(e.code=='Space')firing=true};onkeyup=e=>{keys[e.code]=false;if(e.code=='Space')firing=false};
onwheel=e=>{if(state!='run')return;const d=Math.sign(e.deltaY);do weapon=(weapon+d+5)%5;while(!have[weapon]);viewmodel();play('switch',.6,1.1)};
onmousemove=e=>{if(document.pointerLockElement){yaw-=e.movementX*.0024;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.0024))}};
onmousedown=e=>{if(state=='run'&&!touch){if(!document.pointerLockElement)rn.domElement.requestPointerLock?.();if(e.button==0)firing=true}};onmouseup=()=>{if(!touch)firing=false};
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&state=='run'&&!touch){state='pause';$('menu').style.display='flex';$('title').textContent='PAUSE';$('info').textContent='';$('start').textContent='Weiter'}});
const cv=rn.domElement;
cv.onpointerdown=e=>{if(!touch)return;cv.setPointerCapture(e.pointerId);if(e.clientX<innerWidth/2&&!stick){stick={id:e.pointerId,x:e.clientX,y:e.clientY};$('stick').style.cssText=`display:block;left:${e.clientX-55}px;top:${e.clientY-55}px`}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY}};
cv.onpointermove=e=>{if(stick?.id==e.pointerId){const dx=e.clientX-stick.x,dy=e.clientY-stick.y,l=Math.max(50,Math.hypot(dx,dy));mx=dx/l;my=dy/l;$('knob').style.transform=`translate(${mx*40}px,${my*40}px)`}else if(look?.id==e.pointerId){yaw-=(e.clientX-look.x)*.0065;pitch=Math.max(-1,Math.min(1,pitch-(e.clientY-look.y)*.005));look.x=e.clientX;look.y=e.clientY}};
cv.onpointerup=cv.onpointercancel=e=>{if(stick?.id==e.pointerId){stick=null;mx=my=0;$('stick').style.display='none';$('knob').style.transform=''}if(look?.id==e.pointerId)look=null};
let fl=null;const fb=$('fire');fb.onpointerdown=e=>{e.preventDefault();fb.setPointerCapture(e.pointerId);firing=true;fl={x:e.clientX,y:e.clientY}};fb.onpointermove=e=>{if(!fl)return;yaw-=(e.clientX-fl.x)*.0065;pitch=Math.max(-1,Math.min(1,pitch-(e.clientY-fl.y)*.005));fl={x:e.clientX,y:e.clientY}};fb.onpointerup=fb.onpointercancel=()=>{firing=false;fl=null};
$('weap').onpointerdown=e=>{e.preventDefault();do weapon=(weapon+1)%5;while(!have[weapon]);viewmodel();play('switch',.6,1.1)};
// ---------- Ablauf ----------
// Wegfeld: Entfernung jedes Feldes zum Spieler, damit Roboter um Ecken jagen
let feld=null,feldT=0;function fluss(){feld=new Map();const a=Math.floor(pos.x/S),b=Math.floor(pos.z/S),q=[[a,b]];feld.set(b*99+a,0);while(q.length){const[x,y]=q.shift(),k=feld.get(y*99+x);if(k>16)continue;for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+i,Y=y+j,c=grid[Y]?.[X];if(!c||c=='#'||feld.has(Y*99+X)||c=='L'&&doors.some(d=>d.i==X&&d.j==Y&&d.lock))continue;feld.set(Y*99+X,k+1);q.push([X,Y])}}}
function weg(p){const x=Math.floor(p.x/S),y=Math.floor(p.z/S),k=feld?.get(y*99+x);if(k==null)return null;for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]])if((feld.get((y+j)*99+x+i)??99)<k)return{x:(x+i)*S+S/2,z:(y+j)*S+S/2};return null}
function step(dt){time+=dt;cool-=dt;kick=Math.max(0,kick-dt*(weapon==1?2.6:7));armorFlash=Math.max(0,armorFlash-dt);uT.value=time;hitL.intensity*=Math.max(0,1-dt*9);flashT-=dt;if(flashT<=0)fOut.visible=fIn.visible=false;mzl.intensity*=Math.max(0,1-dt*16);shake=Math.max(0,shake-dt*4);punch=Math.max(0,punch-dt*32);
 for(let i=later.length;i--;)if((later[i].t-=dt)<=0){later.splice(i,1)[0].fn()}
 for(let i=casings.length;i--;){const c=casings[i];c.t-=dt;c.v.y-=11*dt;c.o.position.addScaledVector(c.v,dt);c.o.rotation.x+=14*dt;c.o.rotation.z+=9*dt;if(c.o.position.y<.04){c.o.position.y=.04;c.v.multiplyScalar(.5);c.v.y*=-1}if(c.t<0){world.remove(c.o);casings.splice(i,1)}}
 let f=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+my,s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+mx;if(keys.ArrowLeft)yaw+=2.4*dt;if(keys.ArrowRight)yaw-=2.4*dt;
 const l=Math.max(1,Math.hypot(f,s)),sp_=(keys.ShiftLeft?8.5:6)*dt;if(f||s){move(pos,(s*Math.cos(yaw)+f*Math.sin(yaw))/l*sp_,(-s*Math.sin(yaw)+f*Math.cos(yaw))/l*sp_,.6);const b0=Math.floor(bob/Math.PI);bob+=dt*10;if(Math.floor(bob/Math.PI)!=b0)play(b0%2?'walk1':'walk2',.28,rnd(.9,1.05))}
 cam.position.copy(pos).y+=Math.sin(bob)*.06;cam.rotation.set(pitch+punch*.006+rnd(-.014,.014)*shake,yaw+rnd(-.012,.012)*shake,rnd(-.018,.018)*shake);cam.position.x+=rnd(-.04,.04)*shake;cam.position.y+=rnd(-.04,.04)*shake;const fov=(cam.aspect<1?90:72)+punch;if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}placeGun(Math.sin(bob*.5)*.025,Math.abs(Math.cos(bob*.5))*.018-kick*.01,kick*[.05,.09,.035,.12,.13][weapon]);wechsel=Math.max(0,wechsel-dt);gun.rotation.set(.02+kick*[.06,.16,.03,.14,.16][weapon]-wechsel*2.6,.06,rnd(-.012,.012)*kick);gun.position.y-=wechsel*.35;cam.updateMatrixWorld();
 if(firing)fire();
 if(pump&&weapon==1){const q=cool>0?1-cool/.8:0;pump.position.z=pump.userData.z-(q>.35?Math.sin((q-.35)/.65*Math.PI)*.1:0)}{const M_=mat['waffe'+weapon];M_.emissiveIntensity=1.1+.25*Math.sin(time*7)+kick*1.6}if(spinV>0&&spin){spin.rotation.z+=dt*spinV;const v=spinV;if(cool<-.05)spinV=Math.max(0,spinV-dt*22);if(v==26&&spinV<26&&weapon==2)play('w2s',.45,1,.6)}
 for(const f of fans)f.rotation.z+=dt*6;cores.forEach((c,i)=>{c.rotation.x+=dt*(i+1)*.7;c.rotation.y+=dt*(2-i*.5)});if(dust)dust.position.y=Math.sin(time*.3)*.25;
 for(const q of steam)if(Math.random()<dt*2&&Math.hypot(q[0]-pos.x,q[2]-pos.z)<24){const o=glow('#8a96aa',.3,world,q[0],q[1],q[2],.22);fx.push({o,v:V(rnd(-.2,.2),1,rnd(-.2,.2)),t:1.2,g:0,grow:.9,smoke:1})}
 feldT-=dt;if(feldT<0){feldT=.5;fluss()}
 for(const d of doors){const nah=Math.hypot(d.x-pos.x,d.z-pos.z)<3.4;if(d.lock){if(nah){if(key){d.lock=false;d.bar.material=G('#30ff80',1.6);toast('Tor entriegelt');play('switch',.9)}else if(time-(d.t||-9)>4){d.t=time;toast('Verriegelt – rote Zugangskarte suchen');play('switch',.6,.7)}}}const auf=!d.lock&&(nah||foes.some(f=>f.awake&&Math.hypot(d.x-f.p.x,d.z-f.p.z)<3))||d.open>.05&&Math.hypot(d.x-pos.x,d.z-pos.z)<1.4;if(auf&&d.open<.02)play('door',.9,1,.1,V(d.x,1,d.z));d.open=Math.max(0,Math.min(1,d.open+(auf?dt*2.2:-dt*1.4)));const o=d.open*d.open*(3-2*d.open);d.L.position.x=o*1.62;d.R.position.x=-o*1.62}
 let near_=99;for(const e of foes){if(e.k=='b')near_=Math.min(near_,Math.hypot(e.p.x-pos.x,e.p.z-pos.z));e.t+=dt;e.flash-=dt;const dx=pos.x-e.p.x,dz=pos.z-e.p.z,d=Math.hypot(dx,dz),see=d<30&&sees(e.p,pos);if(see&&d<24)wake(e);const U=e.o.userData;const sicht=see||sees({x:pos.x,z:pos.z},{x:e.p.x+1.2,z:e.p.z})||sees(pos,{x:e.p.x-1.2,z:e.p.z})||sees(pos,{x:e.p.x,z:e.p.z+1.2})||sees(pos,{x:e.p.x,z:e.p.z-1.2});if(e.k=='b')U.sh.position.y=.03-e.p.y;U.cone.visible=d<26;e.o.visible=sicht&&d<60;const bar=e.o.userData.bar;bar.visible=e.hp<e.max;bar.scale.set(.9*e.hp/e.max,.07,1);
  if(!e.awake){e.o.rotation.y+=dt*.4;if(e.k!='b')bewege(e,dt,false,d);continue}e.o.rotation.y=Math.atan2(dx,dz);if(see)e.last={x:pos.x,z:pos.z};if(!see){const z=weg(e.p);if(z)e.last=z}const tx=e.last?.x??e.p.x,tz=e.last?.z??e.p.z,ld=Math.hypot(tx-e.p.x,tz-e.p.z);
  let vx=0,vz=0;if(!see&&ld>.5){vx=(tx-e.p.x)/ld;vz=(tz-e.p.z)/ld}else if(see){const want=e.k=='b'?9:e.k=='c'?4:e.k=='e'?15:e.k=='B'?6:7;if(d>want){vx=dx/d;vz=dz/d}if(Math.random()<dt*.6)e.side*=-1;vx+=dz/d*e.side*.7;vz-=dx/d*e.side*.7}
  const ox=e.p.x,oz=e.p.z;move(e.p,vx*e.sp*dt,vz*e.sp*dt,e.r*.8);if(Math.hypot(e.p.x-ox,e.p.z-oz)<e.sp*dt*.3)e.side*=-1;
  if(e.k=='b'){e.p.y=2.15+Math.sin(e.t*3)*.28;const B=U.by;U.f.rotation.z=-e.side*.16+Math.sin(e.t*2.1)*.05;U.f.rotation.x=.1+(vx||vz?.12:0);B.kopf.rotation.y=Math.sin(e.t*1.3)*.12;if(Math.random()<dt*9&&sicht)for(const u of[-1,1]){const q=vol3(e,u*.57,-.12,-.05),o=glow('#ff8a30',.26,world,q.x,q.y,q.z,.6);later.push({t:0,fn(){fx.push({o,v:V(0,-1.6,0),t:.22,g:0,grow:-.8})}})}}else{const run=!!(vx||vz);bewege(e,dt,run,d);
   const ph=Math.floor(e.g/Math.PI);if(run&&ph!=e.ph){const H=e.k=='c'||e.k=='B';play(H?'step_c':'step_a',H?.9:.6,e.k=='B'?.75:1,.04,e.p);if(H&&d<9)shake=Math.max(shake,(e.k=='B'?.5:.3)*(1-d/9))}e.ph=ph}
  e.cd-=dt;if(e.cd<0&&see){e.cd=e.rate*rnd(.85,1.3);attack(e)}}
 if(hum&&ac)hum.gain.setTargetAtTime(near_<20?.3*(1-near_/20):0,ac.currentTime,.1);
 shots=[...shots].filter(b=>{b.o.position.addScaledVector(b.v,dt);const p=b.o.position;if(b.rocket&&Math.random()<dt*50){const q=new T.Sprite(smokeMat());q.position.copy(p);q.material.color.set('#4a4642');q.scale.setScalar(.22);world.add(q);later.push({t:0,fn(){fx.push({o:q,v:V(rnd(-.2,.2),.3,rnd(-.2,.2)),t:.9,g:0,grow:.7,fade:.6})}})}
  const bang=()=>{world.remove(b.o);const c=p.clone().addScaledVector(b.v,-.02);if(b.mine){knall(c,4.4,b.dmg,true)}else if(b.rocket){play('rocket',1,1,.05,c);fireball(c,.8,12);streaks(c,18,'#ffc060');smoke(c,.6,4);shock(c,'#ff8030',7,false);lit(c,'#ff9040',50);shake=Math.max(shake,.9*Math.max(0,1-c.distanceTo(pos)/9))}else{streaks(c,5,b.col);const g=glow(b.col,.6,world,c.x,c.y,c.z,1);fx.push({o:g,v:V(0,0,0),t:.12,g:0,grow:5});play('ping',.25,1.3,.08,c)}};
  if(b.mine&&(foes.some(f=>trifft(f,p))||fassBei(p))){bang();return false}const fb_=!b.mine&&fassBei(p);if(fb_){bang();fassTreffer(fb_,b.dmg*2);return false}
  if(wallAt(p.x,p.z)||p.y<0||p.y>4){bang();if(!b.mine&&b.rocket&&Math.hypot(p.x-pos.x,p.z-pos.z)<1.8)hurt(b.dmg*.5);return false}if(!b.mine&&Math.hypot(p.x-pos.x,p.y-1.3,p.z-pos.z)<.75){bang();hurt(b.dmg);return false}return true});
 items=items.filter(it=>{it.g.rotation.y+=dt*2;it.g.position.y=.8+Math.sin(time*3+it.g.position.x)*.12;if(Math.hypot(it.g.position.x-pos.x,it.g.position.z-pos.z)>1.3)return true;
  if(it.c=='+'){if(hp>=100)return true;hp=Math.min(100,hp+30);toast('+30 Leben')}else if(it.c=='m'){ammo[1]+=10;ammo[2]+=60;if(have[3])ammo[3]+=3;if(have[4])ammo[4]+=4;toast('Munition')}else if(it.c=='w'){if(armor>=100)return true;armor=Math.min(100,armor+50);toast('+50 Panzerung')}else if(it.c=='k'){key=true;toast('Rote Zugangskarte – das verriegelte Tor ist offen')}else{const n=+it.c-1;have[n]=true;weapon=n;ammo[n]+=[0,14,90,8,8][n];toast(WEAP[n].n+' gefunden!')}if('+mw'.includes(it.c))$('weap').textContent=WEAP[weapon].n+' '+(weapon?ammo[weapon]:'∞');else wechsel=.35;play('+mwk'.includes(it.c)?'pickup':'switch',.7);if(!'+mwk'.includes(it.c))viewmodel();world.remove(it.g);return false});
 const old=fx;fx=[];const keep=old.filter(p=>{p.t-=dt;if(p.beam){const k=Math.max(0,p.t/p.beam);for(const m of p.ms)m.uniforms.o.value=k*k}if(p.fade)p.o.material.opacity=Math.min(.75,p.t*p.fade);if(p.burn&&Math.random()<dt*22){const q=glow('#ff7a10',rnd(.25,.55),world,p.o.position.x,p.o.position.y,p.o.position.z,.8);fx.push({o:q,v:V(0,.6,0),t:.22,g:0,grow:-1})}if(p.spin){p.o.rotation.x+=p.spin*dt;p.o.rotation.z+=p.spin*.7*dt}if(p.grow){p.o.scale.addScalar(p.grow*dt);if(p.o.isSprite&&!p.fade)p.o.material.opacity=Math.min(1,p.smoke?p.t*.18:p.t*2.8)}p.v.y-=p.g*dt;p.o.position.addScaledVector(p.v,dt);if(p.g&&p.o.position.y<.05){p.o.position.y=.05;p.v.multiplyScalar(.5)}if(p.t<0){world.remove(p.o);if(p.ms)p.ms.forEach(m=>m.dispose());else if(p.o.isSprite)p.o.material.dispose();else if(p.o.geometry&&p.o.geometry!=ringGeo&&!p.keep)p.o.geometry.dispose();return false}return true});fx=keep.concat(fx);
 if(portal){portal.rotation.y+=dt*2;if(Math.hypot(portal.position.x-pos.x,portal.position.z-pos.z)<1.4){play('clang',.8,1.3);lvl==MAPS.length-1?end('STATION GERETTET!','Neues Spiel',true):end('Deck geschafft','Nächstes Deck',true)}}}
const mm=$('map').getContext('2d');
function hud(){$('hp').textContent=`✚ ${Math.ceil(hp)}`+(armor>0?`  ⛨ ${Math.ceil(armor)}`:'');$('hp').style.color=hp<35?'#ff5a5a':'#8dffb0';$('left').textContent=`🤖 ${foes.length}   ★ ${score}`+(key?'   🔑':'');$('hurt').style.opacity=armorFlash*1.8;
 const k=120/Math.max(grid[0].length,grid.length);mm.clearRect(0,0,120,120);mm.fillStyle='#9ab8d055';grid.forEach((r,j)=>r.forEach((c,i)=>{if(c=='#')mm.fillRect(i*k,j*k,k,k)}));
 doors.forEach(d=>{mm.fillStyle=d.lock?'#ff4030':'#40ff90';mm.fillRect(d.i*k+1,d.j*k+1,k-2,k-2)});const dot=(x,z,c,r)=>{mm.fillStyle=c;mm.beginPath();mm.arc(x/S*k,z/S*k,r,0,7);mm.fill()};foes.forEach(f=>dot(f.p.x,f.p.z,'#ff4040',f.k=='B'?5:2.5));items.forEach(i=>dot(i.g.position.x,i.g.position.z,i.c=='k'?(time%.6<.3?'#fff':'#ff3020'):'#ffd040',i.c=='k'?4:2));if(portal)dot(portal.position.x,portal.position.z,'#60ff90',5);
 mm.save();mm.translate(pos.x/S*k,pos.z/S*k);mm.rotate(-yaw);mm.fillStyle='#fff';mm.beginPath();mm.moveTo(0,-6);mm.lineTo(4,4);mm.lineTo(-4,4);mm.fill();mm.restore()}
let last=0,slow=0,q_=0;function auto(d){if(state!='run'||d>.4)return;slow=slow*.97+d*.03;if(slow>.034&&time>2){slow=.02;q_++;if(q_<=2){rn.setPixelRatio(rn.getPixelRatio()*.78);size()}else if(q_==3)bloom.enabled=false}}
$('start').disabled=true;ladeAlles(env,p=>$('start').textContent=`Lädt ${p*100|0} %`).then(()=>{load(0);viewmodel();hp=100;$('start').disabled=false;$('start').textContent='Neues Spiel';try{const g=JSON.parse(localStorage.kernwacht);if(g.lvl>0){$('weiter').textContent='Weiter: '+MAPS[g.lvl].n;$('weiter').style.display='block'}}catch{}window.KW=KW_;rn.setAnimationLoop(bild)},e=>{$('info').textContent='Laden fehlgeschlagen: '+e.message});
$('start').onclick=()=>{if(state=='menu')neu();begin()};
function bild(ms){auto((ms-last)/1000);const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(state=='run')step(dt);else if(state!='shot'){cam.position.copy(pos);cam.rotation.set(pitch,yaw,0);placeGun();gun.rotation.set(.02,.06,0)}hud();comp.render()}
const KW_={info:()=>({calls:rn.info.render.calls,kids:world.children.length,geo:rn.info.memory.geometries,fx:fx.length}),played:lastS,all:Object.keys(SND),run(){state="run"},addFoe,attack,later,V,q:()=>q_,hide(){gun.visible=false},zeig(){gun.visible=true},freeze(){state="shot"},arm(n){have=[true,true,true,true,true];ammo=[0,99,900,50,50];weapon=n;wechsel=0;viewmodel();wechsel=0},setzeDeck(n){lvl=n;state='menu';begin()},schluessel(){key=true},get doors(){return doors},get barrels(){return barrels},knall,get items(){return items},get grid(){return grid},get armor(){return armor},wallAt,fassTreffer,get weapon(){return weapon},get have(){return have},get s(){return{state,lvl,hp,foes:foes.length,score}},foes:()=>foes,pos,aim(y,p){yaw=y;pitch=p||0},fire,step,god(){hp=1e9},kill,portal:()=>portal,sees,begin};
