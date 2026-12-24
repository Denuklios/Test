// lädt die in Blender gebauten Modelle (siehe blender/) – gepackt in daten.gen.js
import * as T from 'three';
import {BIN,TEX} from './daten.gen.js';
import {MeshoptSimplifier as MS} from 'meshoptimizer';
const geo={};export const mat={};let tl=null;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function unpack(s){return new Uint8Array(await new Response(new Blob([b64(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}
const load=(n,srgb,rep)=>new Promise((ok,no)=>{const s=TEX[n];if(!s)return ok(null);const im=new Image();im.onload=()=>{const t=new T.Texture(im);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;ok(t)};im.onerror=()=>no(new Error('Bild '+n));im.src=s});
export async function ladeAlles(env,fortschritt){await MS.ready;const bins=Object.keys(BIN),kach=['f_ziegel','f_beton','f_glas','f_putz','asphalt','gehweg','holz','fliesen','innenwand','dach'];let k=0;const all=[...bins,...kach];
 await Promise.all(all.map(async n=>{const rep=kach.includes(n),[c,o,r,e]=await Promise.all([load(n+'_col',1,rep),load(n+'_orm',0,rep),load(n+'_nrm',0,rep),load(n+'_emi',1,rep)]);
  mat[n]=new T.MeshStandardMaterial({map:c,aoMap:o,roughnessMap:o,metalnessMap:o,normalMap:r,roughness:1,metalness:1,envMap:env,envMapIntensity:rep?.35:n[0]=='b'?.5:.75,...(e?{emissiveMap:e,emissive:'#ffffff',emissiveIntensity:n=='requisiten'?1.1:2.2}:{})});
  if(n[0]=='w'&&!rep)mat[n].color.setScalar(.55);
  if(BIN[n]){const u=await unpack(BIN[n]),dv=new DataView(u.buffer),h=dv.getUint32(0,true),head=JSON.parse(new TextDecoder().decode(u.subarray(4,4+h))),B=4+h;
   geo[n]=head.seg.map(s=>{let q=B+s.o;const g=new T.BufferGeometry(),P=new Int16Array(u.buffer,q,s.v*3),f=new Float32Array(s.v*3);for(let i=0;i<f.length;i++)f[i]=P[i]/32767*s.s;q+=s.v*6;q+=(-(q-B-s.o)&3);
    const N=new Int8Array(u.buffer,q,s.v*4),nf=new Float32Array(s.v*3);for(let i=0;i<s.v;i++)for(let j=0;j<3;j++)nf[i*3+j]=N[i*4+j]/127;q+=s.v*4;const U=new Uint16Array(u.buffer,q,s.v*2).slice();q+=s.v*4;const I=(s.v<65536?new Uint16Array(u.buffer,q,s.i):new Uint32Array(u.buffer,q,s.i)).slice();
    g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',new T.BufferAttribute(nf,3));g.setAttribute('uv',new T.BufferAttribute(U,2,true));g.setIndex(new T.BufferAttribute(I,1));return{...s,g}})}
  fortschritt?.(++k/all.length)}))}
export const teile=n=>geo[n],teil=(n,s)=>geo[n].find(q=>q.n==s).g;
// vereinfachte Fassung für die Ferne (gleiche Punkte, weniger Dreiecke)
const grob={};export function fern(n,s,q=.2){return grob[n+s]??=(()=>{const g=teil(n,s),ix=new Uint32Array(g.index.array),ziel=Math.max(36,Math.floor(ix.length*q/3)*3);let[i]=MS.simplify(ix,g.attributes.position.array,3,ziel,.03,['Permissive']);if(i.length>ziel*1.4&&n.startsWith('auto'))[i]=MS.simplifySloppy(ix,g.attributes.position.array,3,null,ziel,.05);if(i.length<12)i=ix;const h=new T.BufferGeometry();for(const a in g.attributes)h.setAttribute(a,g.attributes[a]);h.setIndex(new T.BufferAttribute(new Uint32Array(i),1));return h})()}
// Waffe ohne Hände als ein einziges, leichtes Netz – für Fundstücke, Laden und Symbole
const lage={};export function auslage(i){return lage[i]??=(()=>{const n='waffe'+i,S=geo[n],abs={},P=[],N=[],U=[],I=[];let o=0;for(const s of S){const a=abs[s.n]=new T.Vector3(...s.p).add(s.par?abs[s.par]:new T.Vector3());if(/^hand/.test(s.n))continue;const p=s.g.attributes.position.array,q=s.g.attributes.normal.array,u=s.g.attributes.uv.array,ix=s.g.index.array;for(let k=0;k<p.length;k+=3){P.push(p[k]+a.x,p[k+1]+a.y,p[k+2]+a.z);N.push(q[k],q[k+1],q[k+2])}for(const v of u)U.push(v/65535);for(const v of ix)I.push(v+o);o+=p.length/3}
 const f=new Float32Array(P),[z]=MS.simplify(new Uint32Array(I),f,3,Math.floor(I.length*.3/3)*3,.02,['Permissive']),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(new T.BufferAttribute(new Uint32Array(z),1));const m=mat[n].clone();m.color.setScalar(1.15);m.envMapIntensity=1.7;m.emissiveIntensity=1.6;return{g,m}})()}
// starre Baugruppe: ein Netz je Teil (Waffen)
export function gruppe(n){const by={},r=new T.Group();for(const s of geo[n]){const m=new T.Mesh(s.g,mat[n]);m.position.set(...s.p);m.name=s.n;m.frustumCulled=false;by[s.n]=m;(by[s.par]||r).add(m)}r.userData.by=by;return r}
// Roboter: ein einziges Netz mit Knochen, damit jeder nur einen Zeichenaufruf kostet
const skin={};
function baue(n){const S=geo[n],abs={},P=[],N=[],U=[],K=[],I=[];let o=0;S.forEach((s,b)=>{const a=abs[s.n]=new T.Vector3(...s.p).add(s.par?abs[s.par]:new T.Vector3()),p=s.g.attributes.position.array,no=s.g.attributes.normal.array,uv=s.g.attributes.uv.array,ix=s.g.index.array;
  for(let i=0;i<p.length;i+=3){P.push(p[i]+a.x,p[i+1]+a.y,p[i+2]+a.z);N.push(no[i],no[i+1],no[i+2]);K.push(b,0,0,0)}for(let i=0;i<uv.length;i++)U.push(uv[i]/65535);for(let i=0;i<ix.length;i++)I.push(ix[i]+o);o+=p.length/3});
 const g=new T.BufferGeometry(),W=new Float32Array(o*4);for(let i=0;i<o;i++)W[i*4]=1;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(K,4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4));g.setIndex(I);
 return{g,inv:S.map(s=>new T.Matrix4().makeTranslation(-abs[s.n].x,-abs[s.n].y,-abs[s.n].z))}}
export function figur(n){const D=skin[n]??=baue(n),by={},r=new T.Group(),bones=geo[n].map(s=>{const b=new T.Bone();b.position.set(...s.p);by[s.n]=b;(by[s.par]||r).add(b);return b});const m=new T.SkinnedMesh(D.g,mat[n]);r.updateMatrixWorld(true);m.bind(new T.Skeleton(bones,D.inv),new T.Matrix4());m.boundingSphere=new T.Sphere(new T.Vector3(0,n=='bot_b'?0:1.2,0),1.9);r.add(m);r.userData.by=by;return r}
