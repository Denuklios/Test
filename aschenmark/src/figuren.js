// Fertige Figuren mit Animationen (KayKit von Kay Lousberg, Lizenz CC0, siehe modelle/); Wolf und Golems aus Blender
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import data from './figuren.json';
import held from '../modelle/held.glb';
import runhild from '../modelle/runhild.glb';
import bosko from '../modelle/bosko.glb';
import skelett from '../modelle/skelett.glb';
const lib={},live=[];
export const laden=()=>Promise.all(Object.entries({held,runhild,bosko,skelett}).map(([n,b])=>new Promise((ok,no)=>
 new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',g=>{lib[n]=g;ok()},no))));
function animiert(name){const g=new T.Group(),m=clone(lib[name].scene);m.scale.setScalar(1.15);g.add(m);
 m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
 const mixer=new T.AnimationMixer(m),acts={};for(const c of lib[name].animations)acts[c.name]=mixer.clipAction(c);
 let cur,busy=0;const fade=(a,once)=>{if(!a)return;a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat);a.clampWhenFinished=once;a.play();if(cur&&cur!==a)cur.crossFadeTo(a,.15,false);cur=a};
 g.anim={loop(n){if(busy>0)return;const a=acts[n]||acts.Idle;if(a!==cur)fade(a)},
  once(n,t=.55){const a=acts[n];if(!a)return;fade(a,true);a.timeScale=a.getClip().duration/t;busy=t},
  tick(dt){busy-=dt;mixer.update(dt)}};
 g.anim.loop('Idle');return g}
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
 g.userData.kids=d.k.map(k=>{const c=node(k);g.add(c);return c});return g}
export function figur(name){if(lib[name])return animiert(name);const d=data[name],g=node(d),k=g.userData.kids;
 g.arms=d.arms.map(i=>k[i]);g.legs=d.legs.map((i,n)=>{const l=k[i];l.knee=l.userData.kids[d.knees[n]];return l});return g}
