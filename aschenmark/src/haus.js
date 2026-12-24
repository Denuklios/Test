// Fachwerkhäuser mit steilen, geschwungenen Dächern
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {toon} from './toon.js';
function tex(base,fuge,art){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);
 for(let y=0;y<8;y++)for(let x=-1;x<8;x++){const px=x*18+(y%2)*9,py=y*16,h=Math.random()*26-13;g.fillStyle=`rgba(${h>0?'255,255,255':'0,0,0'},${Math.abs(h)/80})`;g.strokeStyle=fuge;g.lineWidth=2;g.beginPath();
  if(art=='ziegel'){g.moveTo(px,py);g.lineTo(px+17,py);g.lineTo(px+17,py+10);g.quadraticCurveTo(px+8.5,py+20,px,py+10)}else g.roundRect(px,py,17,15,5);g.closePath();g.fill();g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
let M;
const mats=()=>{const l=o=>toon(new T.MeshLambertMaterial(o)),dach=c=>l({map:tex(c,'#0005','ziegel'),side:T.DoubleSide}),stein=tex('#9c9486','#4a4438','stein');stein.repeat.set(2,.6);
 return M={rot:dach('#c4482c'),blau:dach('#2f6ea8'),gruen:dach('#4e8a3c'),violett:dach('#7a4a96'),stein:l({map:stein}),putz:l({color:0xf0dcae}),balken:l({color:0x5a3418}),holz:l({color:0x8a5226}),gold:l({color:0xe8b840}),
  licht:l({color:0xffd070,emissive:0xc08020}),glas:l({color:0x6ad0e8,emissive:0x205060})}};
export function haus(farbe,w=6,d=5,h=3,turm){const m=M||mats(),teile=new Map(),g=new T.Group();
 const add=(mat,geo,x=0,y=0,z=0,rz=0,ry=0)=>{geo=geo.index?geo.toNonIndexed():geo;geo.rotateZ(rz).rotateY(ry).translate(x,y,z);(teile.get(mat)||teile.set(mat,[]).get(mat)).push(geo)};
 const box=(a,b,c)=>new T.BoxGeometry(a,b,c),B=m.balken;
 // Steinsockel, Putz, Fachwerk
 add(m.stein,box(w+.35,1,d+.35),0,.5);add(m.putz,box(w,h,d),0,1+h/2);
 for(const s of[-1,1]){for(const x of[-w/2,-w/6,w/6,w/2])add(B,box(.2,h,.14),x,1+h/2,s*d/2);
  for(const y of[1.05,1+h*.62,1+h])add(B,box(w+.25,.2,.18),0,y,s*d/2);for(const y of[1.05,1+h*.62,1+h])add(B,box(.18,.2,d+.25),s*w/2,y,0);
  for(const z of[-d/2,0,d/2])add(B,box(.14,h,.2),s*w/2,1+h/2,z);
  for(const x of[-1,1])add(B,box(.14,h*.72,.1),x*w/3,1+h*.32,s*(d/2+.01),x*.7)}
 // Giebel und geschwungenes Dach
 const dh=d*.78,ov=.75,top=1+h,b=d/2+ov;
 const giebel=new T.Shape([new T.Vector2(-d/2,0),new T.Vector2(d/2,0),new T.Vector2(0,dh*.9)]);
 for(const s of[-1,1]){add(m.putz,new T.ShapeGeometry(giebel),s*w/2,top,0,0,s*Math.PI/2);add(B,box(.16,dh*.85,.2),s*(w/2+.03),top+dh*.42,0);add(m.glas,new T.CylinderGeometry(.34,.34,.1,10),s*(w/2+.06),top+dh*.3,0,Math.PI/2);add(B,new T.TorusGeometry(.36,.09,6,12),s*(w/2+.1),top+dh*.3,0,0,Math.PI/2)}
 const N=10,pos=[],uv=[],kurve=k=>[b*(1-k),top-.45+(dh+.45)*(k*k*.55+k*.45)];
 for(const s of[-1,1])for(let i=0;i<N;i++){const[z0,y0]=kurve(i/N),[z1,y1]=kurve((i+1)/N),x=w/2+ov;
  const q=[[-x,y0,s*z0,0,i],[x,y0,s*z0,1,i],[x,y1,s*z1,1,i+1],[-x,y0,s*z0,0,i],[x,y1,s*z1,1,i+1],[-x,y1,s*z1,0,i+1]];
  for(const[px,py,pz,u,v]of q){pos.push(px,py,pz);uv.push(u*w/2.2,v/N*3)}
  for(const e of[-x,x])add(B,box(.22,.24,Math.hypot(z1-z0,y1-y0)+.05).rotateX(s*Math.atan2(y1-y0,z0-z1)),e,(y0+y1)/2,s*(z0+z1)/2)}
 const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(pos,3));dg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));dg.computeVertexNormals();add(m[farbe],dg);
 add(B,box(w+ov*2+.3,.28,.28),0,top+dh,0);for(const s of[-1,1])add(m.gold,new T.ConeGeometry(.2,.8,6),s*(w/2+ov),top+dh+.45,0);
 // Tür, Fenster mit Läden und Blumen, Schornstein
 const tuer=new T.Shape().moveTo(-.65,0).lineTo(.65,0).lineTo(.65,1.55).absarc(0,1.55,.65,0,Math.PI,false).lineTo(-.65,0);
 add(m.stein,new T.ExtrudeGeometry(tuer,{depth:.18,bevelEnabled:false}).scale(1.2,1.1,1),0,0,d/2+.02);add(m.holz,new T.ExtrudeGeometry(tuer,{depth:.26,bevelEnabled:false}),0,0,d/2+.02);add(m.gold,new T.SphereGeometry(.09,8,6),.35,1,d/2+.32);
 for(const[x,z]of[[-w/3,1],[w/3,1],[-w/4,-1],[w/4,-1]]){const y=1+h*.36,Z=z*(d/2+.1);add(m.licht,box(.75,.9,.08),x,y,Z);add(B,box(.09,.95,.12),x,y,Z);add(B,box(.8,.09,.12),x,y,Z);
  for(const s of[-1,1])add(m[farbe],box(.34,1,.1),x+s*.6,y,Z);add(B,box(1,.2,.3),x,y-.6,Z+z*.08);for(let i=-2;i<3;i++)add(i%2?m.rot:m.gold,new T.IcosahedronGeometry(.13),x+i*.2,y-.45,Z+z*.12)}
 add(m.stein,box(.7,dh,.7),w/4,top+dh*.65,-d/5,.07);add(m.stein,box(.95,.3,.95),w/4-.04,top+dh*1.15,-d/5,.07);
 if(turm){const R=1.5,H=top+dh+1.6,x=-w/2-.4;add(m.stein,new T.CylinderGeometry(R,R*1.15,H,12),x,H/2);
  const p=[];for(let i=0;i<=8;i++){const k=i/8;p.push(new T.Vector2((R+.55)*Math.pow(1-k,1.7)+.02,k*3.8))}add(m[farbe],new T.LatheGeometry(p,14),x,H-.2);add(m.gold,new T.SphereGeometry(.26,8,6),x,H+3.7);
  for(const y of[H*.45,H*.75]){add(m.licht,box(.5,.8,.2),x,y,R*1.02);add(B,box(.66,.14,.3),x,y+.48,R*1.02)}}
 for(const[mat,l]of teile){for(const e of l){if(!e.attributes.uv)e.setAttribute('uv',new T.BufferAttribute(new Float32Array(e.attributes.position.count*2),2));if(!e.attributes.normal)e.computeVertexNormals()}
  const x=new T.Mesh(mergeGeometries(l),mat);x.castShadow=x.receiveShadow=true;g.add(x)}
 return g}
