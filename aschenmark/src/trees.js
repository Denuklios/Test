// Flauschige Bäume aus vielen Blattbüscheln, als Instanzen gezeichnet und im Wind
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {grain} from './scenery2.js';
import {toon} from './toon.js';
const R=Math.random;
// Bildtafel: links ein Blattbüschel, rechts volles Weiß für die Stämme
function blatt(){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(256,0,256,256);
 for(let i=0;i<130;i++){const a=R()*7,d=Math.sqrt(R())*100,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,v=200+(128-y)*.45+R()*30|0;
  g.save();g.translate(x,y);g.rotate(a+(R()-.5));g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(-22,0);g.quadraticCurveTo(0,-13,24,0);g.quadraticCurveTo(0,13,-22,0);g.fill();g.restore()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function part(l,g,c,uv){g=g.index?g.toNonIndexed():g;const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);
 for(let i=0;i<n;i++)a.set([col.r,col.g,col.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));
 if(!uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2).fill(.75),2));l.push(g)}
const trunk=(l,c,h,r)=>{const g=new T.CylinderGeometry(r*.55,r,h,9,4),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+Math.sin(p.getY(i)*1.6)*.14);g.translate(0,h/2,0);part(l,g,c);
 for(let i=0;i<5;i++){const w=new T.ConeGeometry(r*.55,r*2.6,6);w.rotateZ(-1.9);w.translate(r*1.5,.28,0);w.rotateY(i*1.256);part(l,w,c)}
 for(const s of[-1,1]){const a=new T.CylinderGeometry(r*.18,r*.32,h*.6,6);a.translate(0,h*.3,0);a.rotateZ(s*.75);a.translate(0,h*.62,0);part(l,a,c)}};
// Ein Büschel: schräg gestellte Fläche, beleuchtet wie eine Kugel
function bueschel(l,p,mitte,s,c){const g=new T.PlaneGeometry(s,s);const u=g.attributes.uv;for(let i=0;i<4;i++)u.setX(i,u.getX(i)*.5);
 g.rotateZ(R()*7).rotateX((R()-.5)*1.6).rotateY(R()*7).translate(p.x,p.y,p.z);
 const n=g.attributes.normal,q=g.attributes.position,v=new T.Vector3();for(let i=0;i<4;i++){v.fromBufferAttribute(q,i).sub(mitte).normalize();v.y+=.35;v.normalize();n.setXYZ(i,v.x,v.y,v.z)}part(l,g,c,true)}
function rund(c,bark=0x7a4c2a){const l=[];trunk(l,bark,3,.42);const m=new T.Vector3(0,4.4,0),v=new T.Vector3();
 for(let i=0;i<110;i++){v.randomDirection();const k=.55+R()*.5,p=new T.Vector3(v.x*2.3*k,m.y+v.y*1.7*k,v.z*2.3*k),h=(p.y-2.8)/3.2;bueschel(l,p,m,1.25+R()*.5,c[h<.35?0:h<.68?1:2])}
 return mergeGeometries(l)}
function tanne(c){const l=[];trunk(l,0x6a4224,2.4,.34);
 for(let k=0;k<6;k++){const r=2-k*.3,y=1.9+k*.78,m=new T.Vector3(0,y-.6,0),n=Math.round(8+r*7);
  for(let i=0;i<n;i++){const a=i/n*6.283+R()*.4;bueschel(l,new T.Vector3(Math.cos(a)*r*.75,y+(R()-.5)*.3,Math.sin(a)*r*.75),m,1.15+r*.25,c[k<2?0:1])}}
 bueschel(l,new T.Vector3(0,6.5,0),new T.Vector3(0,5.6,0),1,c[1]);return mergeGeometries(l)}
export function forest(scene){
 const kinds={tanne:tanne([0x2f8a44,0x52b44c]),dunkel:tanne([0x17503c,0x24704c]),eiche:rund([0x2f8434,0x55ac38,0x93d448]),herbst:rund([0xc85a1c,0xf0942a,0xffd040]),rot:rund([0x9c2c28,0xd84c30,0xff8c48]),birke:rund([0x6a9c2c,0xa8cc38,0xe4ee68],0xe8e0d0)};
 const spots=new Map(),mat=toon(new T.MeshLambertMaterial({vertexColors:true,map:blatt(),side:T.DoubleSide}));mat.alphaTest=.45;grain(mat,.06,.014);
 // Blätter von beiden Seiten gleich hell, dicht vor der Kamera ausgeblendet
 const wind=mat.onBeforeCompile;mat.onBeforeCompile=sh=>{wind(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  .replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n if(length(vViewPosition)<7.&&fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)>(length(vViewPosition)-3.5)/3.5)discard;')};
 return{plant(kind,x,y,z,s){const k=kind+'|'+Math.floor(x/70)+'|'+Math.floor(z/70);(spots.get(k)||spots.set(k,[]).get(k)).push([x,y,z,s])},
  build(){const d=new T.Object3D();for(const[k,list]of spots){const m=new T.InstancedMesh(kinds[k.split('|')[0]],mat,list.length);
   list.forEach(([x,y,z,s],i)=>{d.position.set(x,y-.1,z);d.rotation.y=R()*6.283;d.scale.set(s,s*(.9+R()*.25),s);d.updateMatrix();m.setMatrixAt(i,d.matrix)});
   m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();scene.add(m)}}}}
