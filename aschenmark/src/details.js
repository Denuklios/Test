// Ausschmückung der Welt: Himmel, Tageszeit, Gras, Wasser, Dorf, Gebiete, Tiere, Partikel
import * as T from 'three';
import {grain} from './scenery2.js';
const R=Math.random;
export function details({scene,sun,hemi,H,ZONES,mesh,box,cone,cyl,ball,solid}){
 const basic=(c,o={})=>new T.MeshBasicMaterial({color:c,fog:false,...o});
 const small=(...a)=>{const m=mesh(...a);m.castShadow=false;return m};
 const glow=(geo,c,x,y,z,par=scene)=>small(geo,c,x,y,z,par,{emissive:c});
 const spot=(Z,r)=>{const a=R()*7,d=Math.sqrt(R())*r;return[Z.x+Math.cos(a)*d,Z.z+Math.sin(a)*d]};
 const anim=[];
 const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=g.createRadialGradient(16,16,4,16,16,16);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32);return new T.CanvasTexture(c)})();
 // Himmel: Sonne, Mond, Sterne, Wolken
 const sky=new T.Group();scene.add(sky);
 const orb=(r,c)=>{const m=new T.Mesh(ball(r,2),basic(c));sky.add(m);return m};
 const sunO=orb(9,0xfff2b0),moon=orb(6,0xdde6ff);
 const sp=[];for(let i=0;i<700;i++){const v=new T.Vector3(R()-.5,R()*.5+.04,R()-.5).normalize().multiplyScalar(330);sp.push(v.x,v.y,v.z)}
 const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(sp,3)),new T.PointsMaterial({size:1.6,sizeAttenuation:false,transparent:true,fog:false}));sky.add(stars);
 const clouds=[];const cm=basic(0xffffff,{transparent:true,opacity:.75});
 for(let i=0;i<26;i++){const g=new T.Group();for(let k=0;k<6;k++){const m=new T.Mesh(ball(4+R()*5,1),cm);m.position.set(k*5-12,R()*3,R()*8);m.scale.y=.45;g.add(m)}g.position.set(R()*400-200,60+R()*25,R()*400-200);scene.add(g);clouds.push(g)}
 // Gras, Büsche, Farne (instanziert, daher schnell)
 function field(n,geo,colors,pick,sMin=.6,sMax=1.4){const im=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide}),n),d=new T.Object3D(),c=new T.Color();let k=0;
  for(let i=0;i<n*3&&k<n;i++){const p=pick();if(!p)continue;const[x,z]=p;d.position.set(x,H(x,z),z);d.rotation.y=R()*7;d.scale.setScalar(sMin+R()*(sMax-sMin));d.updateMatrix();im.setMatrixAt(k,d.matrix);im.setColorAt(k++,c.set(colors[R()*colors.length|0]))}
  im.count=k;im.receiveShadow=true;grain(im.material,.25,true);scene.add(im);return im}
 const anywhere=()=>{const[x,z]=spot({x:0,z:0},135);return Math.hypot(x,z)>15&&Math.hypot(x-30,z+100)>34&&Math.hypot(x+85,z+15)>22?[x,z]:null};
 const blade=new T.ConeGeometry(.07,.55,3).translate(0,.26,0),tuft=new T.BufferGeometry();
 {const pos=[];for(let i=0;i<5;i++){const g=blade.clone().rotateZ((R()-.5)*.8).rotateY(R()*7).translate((R()-.5)*.4,0,(R()-.5)*.4).toNonIndexed();pos.push(...g.attributes.position.array)}tuft.setAttribute('position',new T.Float32BufferAttribute(pos,3));tuft.computeVertexNormals()}
 field(5000,tuft,[0x7ccc3c,0x96d844,0x62b434,0xb4dc50],anywhere);
 field(350,ball(.55).scale(1,.7,1).translate(0,.3,0),[0x3c6b2c,0x4d7f34,0x2f5a28],anywhere);
 field(120,cone(.16,.4,6).translate(0,.45,0),[0xc8352b,0xb0632a,0xd8c090],()=>spot(ZONES[2],32),.5,1.2);
 field(250,ball(.14),[0xe8e2cc,0xbdb7a0],()=>spot(ZONES[3],28),.5,1.6);
 field(400,ball(.18),[0x222222,0x3a2a26,0x5a1a10],()=>spot(ZONES[4],32),.5,2);
 // Teich auf den Nebelwiesen
 const pond={x:62,z:-14},py=H(pond.x,pond.z)+.35;
 const water=small(new T.CircleGeometry(9,28).rotateX(-Math.PI/2),0x3b86c4,pond.x,py,pond.z,scene,{transparent:true,opacity:.75,emissive:0x0a2a44});
 for(let i=0;i<28;i++){const a=i/28*6.28,x=pond.x+Math.cos(a)*9,z=pond.z+Math.sin(a)*9;small(ball(.5+R()*.5),0x8a8a80,x,H(x,z)+.2,z);if(i%3==0)for(let k=0;k<4;k++)small(cyl(.04,.05,1.6,4),0x6a7a30,x+R(),H(x,z)+.8,z+R())}
 anim.push(t=>water.position.y=py+Math.sin(t)*.06);
 // Dorf: Zaun, Laternen, Marktstand, Fässer, Kisten, Holzstapel, Schornsteine mit Rauch, Brunnenfontäne
 for(let i=0;i<60;i++){const a=i/60*6.28;if(Math.abs(Math.sin(a))<.22||Math.abs(Math.cos(a))<.15)continue;const x=Math.cos(a)*22,z=Math.sin(a)*22,y=H(x,z);
  small(box(.2,1.2,.2),0x6a4a2a,x,y+.6,z);const rail=small(box(2.2,.12,.08),0x7a5a35,x,y+.9,z);rail.rotation.y=-a+Math.PI/2;solid(x,z,.6)}
 const lamps=[];for(const[x,z]of[[-6,-6],[6,-6],[-7,9],[8,9]]){const y=H(x,z);mesh(cyl(.08,.12,3),0x2a2a2a,x,y+1.5,z);small(cone(.35,.3,4),0x222222,x,y+3.45,z);
  lamps.push(glow(box(.35,.4,.35),0xffc860,x,y+3.1,z));solid(x,z,.2)}
 for(const x of[7.5,10.5])for(const z of[-1,1.5])mesh(box(.15,2.4,.15),0x6a4a2a,x,1.2,z);
 for(let i=0;i<6;i++)mesh(box(.55,.12,3),i%2?0xf0e8d8:0xb83028,7.6+i*.55,2.5,.25);
 mesh(box(1,.9,2.6),0x8a6a40,8.6,.45,.25);solid(9,.3,1.5);
 for(let i=0;i<14;i++)small(ball(.16,1),[0xd83a2a,0xe8a020,0x7ab030][i%3],8.3+R()*.6,1.02,-.9+i*.17);
 for(const[x,z]of[[-9,-5],[-8.2,-4.2],[9,-9],[-10,8],[5,-15]]){mesh(cyl(.45,.4,1,9),0x7a5230,x,.5,z);for(const h of[.2,.8])small(cyl(.47,.47,.08,9),0x333333,x,h,z);solid(x,z,.5)}
 for(const[x,y,z]of[[9,.4,7],[9.9,.4,7.2],[9.4,1.2,7.1]])mesh(box(.8,.8,.8),0xa8844c,x,y,z);solid(9.4,7.1,.9);
 for(let r=0;r<3;r++)for(let i=0;i<5-r;i++)mesh(cyl(.22,.22,1.8,7).rotateX(Math.PI/2),0x8a5a30,-9+i*.46+r*.23,.22+r*.4,12);solid(-8,12,1.2);
 for(const s of[-1.7,1.7])mesh(box(.2,2.6,.2),0x5a3a1e,s,1.7,6);mesh(cone(2.6,1,4),0x8a3a28,0,3.4,6).rotation.y=.785;
 {const l=new T.PointLight(0xffb050,0,26,1.3);l.position.set(0,4,0);scene.add(l);lamps.push(l)}
 // Rauch & Funken
 function emitter(n,x,y,z,c,size,spread,rise,life,opacity=.6){const a=new Float32Array(n*3),g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(a,3));
  const p=new T.Points(g,new T.PointsMaterial({color:c,size,map:dot,transparent:true,opacity,depthWrite:false}));p.frustumCulled=false;scene.add(p);
  anim.push(t=>{for(let i=0;i<n;i++){const k=(t/life+i/n)%1;a[i*3]=x+Math.sin(i*12.9)*spread*(.3+k);a[i*3+1]=y+k*rise;a[i*3+2]=z+Math.cos(i*7.3)*spread*(.3+k)}g.attributes.position.needsUpdate=true})}
 for(const[x,z]of[[-13,-9],[12,-13],[-14,11],[2,-18]]){mesh(box(.6,1.8,.6),0x6a5a50,x+1.3,H(x,z)+5,z);emitter(18,x+1.3,H(x,z)+6,z,0xbbbbbb,.9,.6,5,6,.35)}
 emitter(30,0,1,6,0xbfe4ff,.18,.7,1.6,1.2,.9);
 // Lagerfeuer in Wald und Knochenfeld
 for(const[x,z]of[[-4,58],[-66,-8]]){const y=H(x,z);for(let i=0;i<8;i++)small(ball(.3),0x666660,x+Math.cos(i*.785),y+.15,z+Math.sin(i*.785));
  for(let i=0;i<3;i++)small(cyl(.12,.12,1.3,6).rotateX(1.57),0x4a2a14,x,y+.2,z).rotation.y=i*1.05;const f=glow(cone(.4,1,6),0xff7a10,x,y+.7,z);anim.push(t=>f.scale.y=1+Math.sin(t*13)*.25);
  emitter(25,x,y+.8,z,0xffa030,.16,.5,3,1.5,1);const l=new T.PointLight(0xff8020,25,16,1.5);l.position.set(x,y+1.5,z);scene.add(l);
  const tent=mesh(cone(2.2,2.4,4),0x8a7a55,x+5,H(x+5,z)+1.2,z);tent.rotation.y=.4;solid(x+5,z,1.7)}
 // Ruinen, Grüfte, Krater
 for(let i=0;i<14;i++){const a=i/14*6.28,x=-85+Math.cos(a)*17,z=-15+Math.sin(a)*17,y=H(x,z),h=1.5+R()*4;mesh(cyl(.6,.7,h,8),0xaaa694,x,y+h/2,z);mesh(box(1.6,.35,1.6),0x98947f,x,y+h,z);solid(x,z,.8)}
 for(let i=0;i<8;i++){const[x,z]=spot(ZONES[3],24),y=H(x,z);small(box(.18,.2,1.8),0x8a8070,x,y+.1,z).rotation.y=R()*7;mesh(box(.15,1.8,.15),0x5a4a3a,x+2,y+.9,z);small(box(.9,.15,.15),0x5a4a3a,x+2,y+1.4,z)}
 for(let i=0;i<40;i++){const a=i/40*6.28,x=30+Math.cos(a)*(16+R()*2),z=-100+Math.sin(a)*(16+R()*2);mesh(ball(.8+R()),0x241614,x,H(x,z),z)}
 emitter(160,30,0,-100,0xff6010,.35,13,12,5,.9);emitter(60,30,2,-100,0x333333,2.5,11,20,9,.35);
 {const l=new T.PointLight(0xff4a10,200,60,1.6);l.position.set(30,6,-100);scene.add(l)}
 // Wegweiser
 for(const[x,z,a]of[[18,4,.2],[-4,20,1.6],[-20,-3,3.3],[5,-23,4.9]]){const y=H(x,z);mesh(box(.2,2,.2),0x5a3a1e,x,y+1,z);mesh(box(1.4,.35,.1),0xb89560,x,y+1.8,z).rotation.y=-a;solid(x,z,.25)}
 // Vögel, Schmetterlinge, Glühwürmchen
 const wing=(c,w,d)=>{const g=new T.Group();const ws=[-1,1].map(s=>{const p=new T.Group();small(box(w,.04,d),c,s*w/2,0,0,p);g.add(p);return p});scene.add(g);return[g,ws]};
 for(let i=0;i<10;i++){const[g,ws]=wing(0x222222,.8,.3),r=25+R()*70,h=22+R()*14,sp=(.08+R()*.1)*(i%2?1:-1),o=R()*7;
  anim.push(t=>{const a=t*sp+o;g.position.set(Math.cos(a)*r,h,Math.sin(a)*r);g.rotation.y=-a+(sp>0?0:Math.PI);ws.forEach((w,k)=>w.rotation.z=Math.sin(t*7+o)*.5*(k?-1:1))})}
 for(let i=0;i<24;i++){const[x,z]=i<8?spot({x:0,z:0},20):spot(ZONES[1],26),[g,ws]=wing([0xffb020,0xffffff,0x60a0ff,0xff70b0][i%4],.18,.22),y=H(x,z),o=R()*7;
  anim.push(t=>{g.position.set(x+Math.sin(t*.7+o)*3,y+1+Math.sin(t*2+o)*.4,z+Math.cos(t*.5+o)*3);g.rotation.y=t*.6+o;ws.forEach((w,k)=>w.rotation.z=Math.sin(t*18+o)*(k?-1:1))})}
 const flies=[];for(let i=0;i<50;i++){const[x,z]=spot(ZONES[2],30),m=glow(ball(.06),0xd8ff60,x,0,z),y=H(x,z),o=R()*7;flies.push(m);anim.push(t=>m.position.set(x+Math.sin(t*.6+o)*2,y+1.2+Math.sin(t*1.3+o),z+Math.cos(t*.4+o)*2))}
 // Tag und Nacht (ein Tag = 8 Minuten), Start am Vormittag
 const day=new T.Color(0xbfe6ff),dusk=new T.Color(0xe58a5a),night=new T.Color(0x111a36);
 return(t,pos)=>{for(const f of anim)f(t);
  const a=t/480*6.283+.8,h=Math.sin(a),d=Math.max(0,Math.min(1,h*2.2+.45)),k=Math.max(0,1-Math.abs(h)*3.5);
  const col=night.clone().lerp(day,d).lerp(dusk,k*.7);scene.background.copy(col);scene.fog.color.copy(col);
  sun.intensity=.35+d*1.45;sun.color.set(d<.3?0x8aa0ff:k>.3?0xffb070:0xfff0d0);hemi.intensity=.5+d*.85;
  sky.position.copy(pos);sunO.position.set(Math.cos(a)*300,h*200,-90);moon.position.set(-Math.cos(a)*300,-h*200,90);
  stars.material.opacity=1-d;cm.color.set(0x3a4260).lerp(new T.Color(0xffffff),d);
  for(const c of clouds){c.position.x+=.02;if(c.position.x>210)c.position.x=-210}
  flies.forEach(f=>f.visible=d<.6);lamps.forEach(l=>l.isLight?l.intensity=(1-d)*30:l.visible=true);
  return d<.3?'🌙':k>.3?'🌅':'☀️'}}
