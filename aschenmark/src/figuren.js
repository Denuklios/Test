// Lädt die in Blender modellierten Figuren (blender/figuren.py → figuren.json)
import * as T from 'three';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import data from './figuren.json';
import {sword} from './models.js';
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.08}),glow=new T.MeshBasicMaterial({vertexColors:true}),cache=new Map();
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
function geo(d,smooth){let g=cache.get(d);if(g)return g;g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(d[0])),v=>v/4000),3));
 const c=new Uint8Array(bytes(d[1])),lin=new Float32Array(c.length),col=new T.Color();
 for(let i=0;i<c.length;i+=3){col.setRGB(c[i]/255,c[i+1]/255,c[i+2]/255,T.SRGBColorSpace);lin.set([col.r,col.g,col.b],i)}
 g.setAttribute('color',new T.BufferAttribute(lin,3));g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(d[2])),1));
 if(smooth)g=toCreasedNormals(g,1.1);cache.set(d,g);return g}
function node(d){const g=new T.Group();g.position.fromArray(d.p);
 if(d.m){const m=new T.Mesh(geo(d.m,true),mat);m.castShadow=m.receiveShadow=true;g.add(m)}
 if(d.g)g.add(new T.Mesh(geo(d.g),glow));
 g.userData.kids=d.k.map(k=>g.add(node(k))&&g.children[g.children.length-1]);return g}
export function figur(name){const d=data[name],g=node(d),k=g.userData.kids;
 g.arms=d.arms.map(i=>k[i]);g.legs=d.legs.map((i,n)=>{const l=k[i];l.knee=l.userData.kids[d.knees[n]];return l});
 if(name=='skelett')g.arms[1].add(sword(1,0x9a8a78));return g}
