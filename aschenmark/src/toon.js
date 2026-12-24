// Comic-Look: harte Licht-Stufen und schwarze Umrisse
import * as T from 'three';
const steps=new T.DataTexture(new Uint8Array([120,175,230,255]),4,1,T.RedFormat);steps.needsUpdate=true;
const cache=new Map();
export function toon(m){if(!(m.isMeshLambertMaterial||m.isMeshStandardMaterial))return m;let t=cache.get(m);if(t)return t;
 t=new T.MeshToonMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,transparent:m.transparent,opacity:m.opacity,side:m.side,emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,gradientMap:steps});
 if(Object.hasOwn(m,'onBeforeCompile')){t.onBeforeCompile=m.onBeforeCompile;t.customProgramCacheKey=m.customProgramCacheKey}cache.set(m,t);return t}
export const toonAll=root=>root.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))o.material=toon(o.material)});
const line=new T.MeshBasicMaterial({color:0x1a1020,side:T.BackSide});
line.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*.012;')};
export function outline(root){const list=[];root.traverse(o=>o.isSkinnedMesh&&list.push(o));
 for(const o of list){const c=new T.SkinnedMesh(o.geometry,line);c.position.copy(o.position);c.quaternion.copy(o.quaternion);c.scale.copy(o.scale);c.frustumCulled=false;c.visible=o.visible;o.parent.add(c);c.bind(o.skeleton,o.bindMatrix)}}
export function kante(m){if(!m.isMeshToonMaterial)return m;const c=m.clone();c.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=(diffuseColor.rgb*.5+.12)*step(.62,1.-saturate(dot(normal,normalize(vViewPosition))))*.55;\n#include <opaque_fragment>')};c.customProgramCacheKey=()=>'kante';return c}
export function rand(root){const l=[];root.traverse(o=>o.isMesh&&!o.isSkinnedMesh&&!o.material.transparent&&l.push(o));
 for(const o of l){o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius<.12)continue;const c=new T.Mesh(o.geometry,line);c.raycast=()=>{};o.add(c)}}
