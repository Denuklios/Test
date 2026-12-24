// Fertige Figuren mit Animationen (KayKit von Kay Lousberg, Lizenz CC0, siehe modelle/); Wolf und Golems aus Blender
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import data from './figuren.json';
import ritter from '../modelle/ritter.glb';
import magier from '../modelle/magier.glb';
import jaeger from '../modelle/jaeger.glb';
import hexer from '../modelle/hexer.glb';
import haendler from '../modelle/haendler.glb';
import skelett from '../modelle/skelett.glb';
import welt from '../modelle/welt.glb';
import {toon,outline,kante,rand} from './toon.js';
const lib={},live=[];
export const laden=()=>Promise.all(Object.entries({ritter,magier,jaeger,hexer,haendler,skelett,welt}).map(([n,b])=>new Promise((ok,no)=>
 new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',g=>{lib[n]=g;ok()},no))));
function animiert(name,o={}){const g=new T.Group(),m=clone(lib[name].scene);m.scale.set(1.2,1.34,1.2);g.add(m);
 m.traverse(x=>{if(!x.isMesh)return;x.castShadow=x.receiveShadow=true;x.frustumCulled=false;if(o.hide?.some(h=>x.name.startsWith(h)))x.visible=false;
  x.material=toon(x.material);if(o.gold&&!/Head/.test(x.name)){x.material=x.material.clone();x.material.map=hell(x.material.map)}
  if(o.tint){x.material=x.material.clone();if(!/Head/.test(x.name))x.material.color.setRGB(...o.tint)}x.material=kante(x.material)});outline(m);
 const kopf=m.getObjectByName('head');
 // Heldenhafte Proportionen: kleiner Kopf, lange schlanke Beine und Arme
 const bein=['upperlegl','upperlegr'].map(n=>m.getObjectByName(n)),arm=['upperarml','upperarmr'].map(n=>m.getObjectByName(n));
 const form=()=>{kopf?.scale.setScalar(.6);bein.forEach(b=>b?.scale.set(.82,1.5,.82));arm.forEach(b=>b?.scale.set(.85,1.18,.85))};
 m.position.y=.26;
 if(o.ohren&&kopf){const haut=toon(new T.MeshLambertMaterial({color:o.ohren}));for(const s of[-1,1]){const e=new T.Mesh(new T.ConeGeometry(.13,.62,8).scale(1,1,.45),haut);
  e.position.set(s*.62,.45,0);e.rotation.z=-s*1.15;e.castShadow=true;kopf.add(e)}}
 const mixer=new T.AnimationMixer(m),acts={};for(const c of lib[name].animations)acts[c.name]=mixer.clipAction(c);
 let cur,busy=0;const fade=(a,once)=>{if(!a)return;a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat);a.clampWhenFinished=once;a.play();if(cur&&cur!==a)cur.crossFadeTo(a,.15,false);cur=a};
 g.anim={loop(n){if(busy>0)return;const a=acts[n]||acts.Idle;if(a!==cur)fade(a)},
  once(n,t=.55){const a=acts[n];if(!a)return;fade(a,true);a.timeScale=a.getClip().duration/t;busy=t},
  tick(dt){busy-=dt;mixer.update(dt);form()}};
 g.anim.loop('Idle');g.anim.tick(0);return g}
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
// Stoff weiß-gold umfärben (Priester)
let robe;
function hell(t){if(robe)return robe;const i=t.image,c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.filter='grayscale(1) brightness(2.7) contrast(.85) sepia(.55) saturate(2.1)';g.drawImage(i,0,0);
 robe=t.clone();robe.source=new T.Source(c);robe.needsUpdate=true;return robe}
// Gebäude und Gegenstände
export function prop(name){const n=lib.welt.scene.getObjectByName(name).clone(true);n.traverse(x=>{if(x.isMesh){x.material=toon(x.material);x.castShadow=x.receiveShadow=true}});return n}
export function figur(name,o){if(lib[name])return animiert(name,o);const d=data[name],g=node(d),k=g.userData.kids;
 g.traverse(x=>{if(x.isMesh)x.material=kante(toon(x.material))});rand(g);
 g.arms=d.arms.map(i=>k[i]);g.legs=d.legs.map((i,n)=>{const l=k[i];l.knee=l.userData.kids[d.knees[n]];return l});return g}
