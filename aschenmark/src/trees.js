// Bäume mit Wurzeln, Ästen, Zweigen und Laub-/Nadelbüscheln; als Instanzen gezeichnet (schnell) und im Wind
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {grain} from './scenery2.js';
const R=Math.random,UP=new T.Vector3(0,1,0);
function part(list,geo,color,jit=0){const g=geo.index?geo.toNonIndexed():geo;g.deleteAttribute('uv');const n=g.attributes.position.count,c=new T.Color(color);if(jit)c.offsetHSL((R()-.5)*.03,0,(R()-.5)*jit);
 const a=new Float32Array(n*3);for(let i=0;i<n*3;i+=3)a.set([c.r,c.g,c.b],i);g.setAttribute('color',new T.BufferAttribute(a,3));list.push(g)}
function limb(list,from,to,r0,r1,c){const d=to.clone().sub(from),g=new T.CylinderGeometry(r1,r0,d.length(),r0>.1?7:3,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.clone().normalize()));g.translate(...from.clone().add(d.multiplyScalar(.5)).toArray());part(list,g,c,.05)}
const v=(x,y,z)=>new T.Vector3(x,y,z);
function roots(l,c){for(let i=0;i<6;i++){const a=i*1.05+R()*.4;limb(l,v(0,.55,0),v(Math.cos(a)*(.6+R()*.3),-.05,Math.sin(a)*(.6+R()*.3)),.16,.03,c)}}
function needles(dark){const l=[],bark=0x4e3420,greens=dark?[0x183a20,0x1f4a28,0x27552c]:[0x2f6430,0x3c7a36,0x4a8a3a];roots(l,bark);limb(l,v(0,0,0),v(0,6.2,0),.34,.05,bark);
 for(let k=0;k<9;k++){const y=1.7+k*.52,r=2-k*.19,n=11-(k>>1);
  for(let i=0;i<n;i++){const a=i/n*6.283+k*.7+R()*.25,len=r*(.8+R()*.35),end=v(Math.cos(a)*len,y-.45-R()*.15,Math.sin(a)*len);
   limb(l,v(0,y+.15,0),end,.045,.012,bark);
   for(const[f,s]of[[.45,.5],[.72,.4],[.98,.26]]){const g=new T.ConeGeometry(s,s*2.1,4,1,true);g.scale(1,1,.32);g.rotateX(1.75);g.rotateY(Math.atan2(end.x,end.z));g.translate(end.x*f,y+.15-(y+.15-end.y)*f,end.z*f);part(l,g,greens[(i+k)%3],.07)}}}
 const tip=new T.ConeGeometry(.3,1.1,7);tip.translate(0,6.4,0);part(l,tip,greens[2]);return mergeGeometries(l)}
function leafy(bark,leaves,birch){const l=[];roots(l,bark);const top=v((R()-.5)*.4,3.1,(R()-.5)*.4);limb(l,v(0,0,0),top,birch?.24:.42,birch?.13:.2,bark);
 if(birch)for(let i=0;i<14;i++){const g=new T.BoxGeometry(.16,.05,.04),a=R()*6.283,y=.5+R()*2.4;g.translate(0,0,.22-y*.025);g.rotateY(a);g.translate(top.x*y/3.1,y,top.z*y/3.1);part(l,g,0x2a2620)}
 const crowns=[v(top.x,5,top.z)];for(let i=0;i<6;i++){const a=i*1.05+R()*.4,e=v(Math.cos(a)*(1.1+R()*.5),3.6+R()*1.1,Math.sin(a)*(1.1+R()*.5));limb(l,top.clone().setY(2.3+R()*.8),e,.13,.04,bark);crowns.push(e);
  limb(l,e,e.clone().add(v((R()-.5)*.9,.6,(R()-.5)*.9)),.04,.012,bark)}
 for(const c of crowns){const core=new T.IcosahedronGeometry(.68,1);core.translate(c.x,c.y,c.z);part(l,core,leaves[0],.06);
  for(let i=0;i<20;i++){const d=v(R()-.5,R()-.5,R()-.5).normalize().multiplyScalar(.65+R()*.3),g=new T.OctahedronGeometry(.2+R()*.1);g.scale(1,.35,1);g.rotateX(R()*3);g.rotateZ(R()*3);g.translate(c.x+d.x,c.y+d.y*.85,c.z+d.z);part(l,g,leaves[1+(R()*(leaves.length-1)|0)],.1)}}
 return mergeGeometries(l)}
export function forest(scene){
 const kinds={tanne:needles(false),dunkel:needles(true),
  eiche:leafy(0x58391f,[0x3f7028,0x5a9232,0x6fa63a,0x86b445]),herbst:leafy(0x58391f,[0x9a4a1a,0xd07a22,0xe0a028,0xb8452a]),
  rot:leafy(0x4a2e1c,[0x7a2018,0xb03020,0xd0502a,0xc87020]),birke:leafy(0xdcd8cc,[0x8aa030,0xa8bc3a,0xc8c848,0xd8b830],true)};
 const spots=new Map(),mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});grain(mat,.22,.012);
 return{plant(kind,x,y,z,s){const k=kind+'|'+Math.floor(x/70)+'|'+Math.floor(z/70);(spots.get(k)||spots.set(k,[]).get(k)).push([x,y,z,s])},
  build(){const d=new T.Object3D();for(const[k,list]of spots){const m=new T.InstancedMesh(kinds[k.split('|')[0]],mat,list.length);
   list.forEach(([x,y,z,s],i)=>{d.position.set(x,y-.1,z);d.rotation.y=R()*6.283;d.scale.set(s,s*(.9+R()*.25),s);d.updateMatrix();m.setMatrixAt(i,d.matrix)});
   m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();scene.add(m)}}}}
