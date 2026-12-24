// Dichte, wehende Wiese rund um den Helden
import * as T from 'three';
import {toon} from './toon.js';
const N=171,W=340,S=64;
export function gras(scene,ground,low){
 const p=ground.geometry.attributes.position,c=ground.geometry.attributes.color,d=new Uint16Array(N*N*4),h=T.DataUtils.toHalfFloat;
 for(let i=0;i<N*N;i++)d.set([h(c.getX(i)),h(c.getY(i)),h(c.getZ(i)),h(p.getY(i))],i*4);
 const feld=new T.DataTexture(d,N,N,T.RGBAFormat,T.HalfFloatType);feld.magFilter=feld.minFilter=T.LinearFilter;feld.needsUpdate=true;
 const pos=[];for(let k=0;k<3;k++){const a=k*2.1,x=Math.cos(a)*.16,z=Math.sin(a)*.16,dx=Math.cos(a+1.6)*.055,dz=Math.sin(a+1.6)*.055,l=.42+k*.09;pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x*1.7,l,z*1.7)}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:9},()=>[0,1,0]).flat(),3));
 const n=low?9000:30000,off=new Float32Array(n*3);for(let i=0;i<off.length;i++)off[i]=Math.random()*(i%3==2?1:S);
 g.setAttribute('off',new T.InstancedBufferAttribute(off,3));g.instanceCount=n;
 const u={feld:{value:feld},mitte:{value:new T.Vector3()},zeit:{value:0}};
 const m=toon(new T.MeshLambertMaterial({side:T.DoubleSide}));
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader='uniform sampler2D feld;uniform vec3 mitte;uniform float zeit;attribute vec3 off;varying vec3 vG;\n'+s.vertexShader.replace('#include <begin_vertex>',
  `vec2 w=mod(off.xy-mitte.xz+${S/2}.,${S}.)-${S/2}.+mitte.xz;
   vec4 f=texture2D(feld,((w+${W/2}.)/${W}.*${N-1}.+.5)/${N}.);
   float gruen=smoothstep(1.2,1.5,f.g/max(f.r,.001))*step(f.a,14.)*smoothstep(${S/2}.,${S/2-10}.,distance(w,mitte.xz));
   float hoch=position.y,gr=gruen*(.6+off.z*.8);
   vec3 transformed=vec3(position.x*gr,position.y*gr,position.z*gr)+vec3(w.x,f.a-.03,w.y);
   float wind=sin(zeit*1.9+w.x*.35+w.y*.22)+.5*sin(zeit*3.1+w.x*.9);
   transformed.xz+=vec2(.16,.09)*wind*hoch*hoch*3.*gruen;
   vG=f.rgb*(.92+hoch*.75+off.z*.12+max(wind,0.)*hoch*.18)*vec3(1.,1.04,.92);`);
  s.fragmentShader='varying vec3 vG;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 m.customProgramCacheKey=()=>'gras';
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
 return(t,pos)=>{u.zeit.value=t;u.mitte.value.copy(pos)}}
