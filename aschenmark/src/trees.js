// Runde Comic-Bäume, als Instanzen gezeichnet und im Wind
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {grain} from './scenery2.js';
const R=Math.random;
function part(l,g,c){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const col=new T.Color(c),a=new Float32Array(g.attributes.position.count*3),p=g.attributes.position;
 for(let i=0;i<p.count;i++){a.set([col.r,col.g,col.b],i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));l.push(g)}
const trunk=(l,c,h,r)=>{const g=new T.CylinderGeometry(r*.6,r,h,10);g.translate(0,h/2,0);part(l,g,c);for(let i=0;i<5;i++){const w=new T.ConeGeometry(r*.55,r*2.6,6);w.rotateZ(-1.9);w.translate(r*1.5,.28,0);w.rotateY(i*1.256);part(l,w,c)}};
function tanne(c){const l=[];trunk(l,0x7a4e2a,2,.36);
 for(let k=0;k<4;k++){const r=1.9-k*.37,g=new T.ConeGeometry(r,1.9,20,3),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<-.9){const a=Math.atan2(p.getZ(i),p.getX(i)),s=1+.13*Math.cos(a*10);p.setXYZ(i,p.getX(i)*s,y-.18*Math.max(0,Math.cos(a*10)),p.getZ(i)*s)}}
  g.computeVertexNormals();g.translate(0,2.2+k*1.02,0);part(l,g,c[k%c.length])}
 return mergeGeometries(l)}
function rund(c,bark=0x8a5a30){const l=[];trunk(l,bark,3,.4);
 for(const[x,y,z,r,i]of[[0,4.4,0,1.7,0],[1.25,3.7,.3,1.05,1],[-1.2,3.8,-.2,1.1,2],[.2,3.6,-1.2,1,1],[-.2,3.7,1.2,1,2],[.3,5.7,0,1.05,2]]){
  const g=new T.IcosahedronGeometry(r,3),p=g.attributes.position,n=g.attributes.normal;
  for(let k=0;k<p.count;k++){const X=p.getX(k),Y=p.getY(k),Z=p.getZ(k),b=1+.09*Math.sin(X*6/r)*Math.sin(Y*6/r)*Math.sin(Z*6/r)+.03*Math.sin((X+Y)*11);p.setXYZ(k,X*b,Y*b*.88,Z*b);n.setXYZ(k,X/r,Y/r,Z/r)}
  g.translate(x,y,z);part(l,g,c[i%c.length])}
 return mergeGeometries(l)}
export function forest(scene){
 const kinds={tanne:tanne([0x3fa048,0x52b450]),dunkel:tanne([0x1f7050,0x2a8458]),eiche:rund([0x4fae3a,0x6cc43e,0x8ad648]),herbst:rund([0xf0902a,0xffb030,0xffd040]),rot:rund([0xd84830,0xf06838,0xff8a48]),birke:rund([0x9ccc38,0xc0e048,0xe0f060],0xe8e0d0)};
 const spots=new Map(),mat=new T.MeshLambertMaterial({vertexColors:true});grain(mat,.1,.012);
 return{plant(kind,x,y,z,s){const k=kind+'|'+Math.floor(x/70)+'|'+Math.floor(z/70);(spots.get(k)||spots.set(k,[]).get(k)).push([x,y,z,s])},
  build(){const d=new T.Object3D();for(const[k,list]of spots){const m=new T.InstancedMesh(kinds[k.split('|')[0]],mat,list.length);
   list.forEach(([x,y,z,s],i)=>{d.position.set(x,y-.1,z);d.rotation.y=R()*6.283;d.scale.set(s,s*(.9+R()*.25),s);d.updateMatrix();m.setMatrixAt(i,d.matrix)});
   m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();scene.add(m)}}}}
