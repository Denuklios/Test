// Mehr Grafik: Oberflächenstruktur, wehendes Gras, Windmühle, Burgruine mit Turm, Brücke, Banner, Pilzriesen, Kristalle
import * as T from 'three';
const R=Math.random;
export function grain(mat,strength=.28,wind){
 const amp=wind===true?.18:wind;
 mat.onBeforeCompile=s=>{s.uniforms.uT=grain.time;
  s.vertexShader='uniform float uT;varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 wp=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;
   #endif
   wp=modelMatrix*wp;${wind?`float sw=max(position.y,0.);wp.x+=sin(uT*1.8+wp.x*.4+wp.z*.3)*sw*${(+amp).toFixed(3)};wp.z+=cos(uT*1.3+wp.z*.5)*sw*${(amp*.66).toFixed(3)};`:''}
   vW=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`);
  s.fragmentShader=`varying vec3 vW;
   float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
   float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb*=1.+(vn(vW*.35)*.6+vn(vW*2.3)*.55+vn(vW*9.)*.35-.75)*${strength.toFixed(2)};`)};
 mat.customProgramCacheKey=()=>'grain'+strength+amp;mat.needsUpdate=true}
grain.time={value:0};
export function extras({scene,H,mesh,box,cone,cyl,ball,solid}){
 const anim=[];
 // Windmühle
 {const x=26,z=26,y=H(x,z);mesh(cyl(2,3,8,10),0xd8cdb4,x,y+4,z);mesh(cone(2.7,2.4,10),0x8a3a28,x,y+9.2,z);mesh(box(1,1.9,.3),0x4a2c18,x,y+1,z-2.85);
  const hub=new T.Group();hub.position.set(x,y+7,z-2.7);scene.add(hub);
  for(let i=0;i<4;i++){const a=new T.Group();a.rotation.z=i*1.571;hub.add(a);mesh(box(.16,5.6,.12),0x5a3a1e,0,2.8,0,a);mesh(box(1.1,4.2,.05),0xf0e8d0,.6,3.3,0,a);for(let k=0;k<6;k++)mesh(box(1.2,.08,.1),0x5a3a1e,.6,1.3+k*.8,0,a)}
  anim.push(t=>hub.rotation.z=t*.6);solid(x,z,3.1)}
 // Wachturm und Mauern
 {const x=-34,z=18,y=H(x,z);mesh(cyl(3,3.4,14,12),0x9a968a,x,y+6,z);mesh(cyl(3.6,3.6,.8,12),0x86827a,x,y+13.2,z);
  for(let i=0;i<10;i++){const a=i/10*6.283;mesh(box(1,1.1,.7),0x9a968a,x+Math.cos(a)*3.3,y+14.1,z+Math.sin(a)*3.3).rotation.y=-a+1.571}
  mesh(cone(2.8,4,12),0x2e4a7a,x,y+15.8,z);mesh(cyl(.07,.07,3,5),0x3a2a1a,x,y+19,z);const flag=mesh(box(2,1.1,.05),0xc02a2a,x+1,y+19.9,z);flag.userData.dyn=true;anim.push(t=>{flag.rotation.y=Math.sin(t*3)*.3;flag.position.set(x+Math.cos(flag.rotation.y),y+19.9,z-Math.sin(flag.rotation.y))});
  for(let i=0;i<9;i++)mesh(box(.8,.9,.3),0x2a2620,x+3.1,y+2+i*1.2,z+((i%3)-1)*.8);solid(x,z,3.5);
  for(let i=1;i<9;i++){const wx=x+i*1.6,wz=z+10-i*.2,h=1.2+R()*1.8;mesh(box(1.6,h,1),0x8e8a80,wx,H(wx,wz)+h/2,wz);solid(wx,wz,.9)}}
 // Banner im Dorf und Wimpelkette
 for(const[x,z,c]of[[-3,-7,0x2a4a9a],[3,-7,0xa02a2a]]){const y=H(x,z);mesh(cyl(.09,.11,5,6),0x4a3018,x,y+2.5,z);mesh(ball(.2,1),0xd8ac3c,x,y+5.1,z);mesh(box(1,2.2,.06),c,x+.55,y+3.7,z);mesh(cone(.5,.6,4),c,x+.55,y+2.3,z).rotation.x=3.14;mesh(ball(.22),0xd8ac3c,x+.55,y+3.9,z+.04);solid(x,z,.2)}
 for(let i=0;i<=22;i++){const k=i/22,x=-6+k*14,z=9,y=H(x,z)+3.2-Math.sin(k*Math.PI)*.8;const f=mesh(cone(.18,.4,3),[0xd83a2a,0xe8c020,0x2a7ac0,0x40a040][i%4],x,y,z);f.rotation.x=3.14;f.userData.dyn=true;anim.push(t=>f.rotation.z=Math.sin(t*3+i)*.3)}
 // Holzsteg am Teich
 {const y=H(62,-14)+.6;for(let i=0;i<14;i++)mesh(box(.55,.14,2.2),i%2?0x8a6238:0x7a5430,54+i*.6,y,-14);for(let i=0;i<5;i++)for(const s of[-1,1]){mesh(cyl(.1,.1,2,6),0x4a3018,54+i*2,y-.3,-14+s);}}
 // Riesenpilze im Dornwald, leuchtende Kristalle am Krater und auf dem Knochenfeld
 for(let i=0;i<22;i++){const x=-20+(R()-.5)*56,z=75+(R()-.5)*56,y=H(x,z),s=.5+R()*1.2;mesh(cyl(.2*s,.35*s,2*s,8),0xe8dcc0,x,y+s,z);const cap=mesh(ball(s,2),[0xb8302a,0x7a3a9a,0xc8781a][i%3],x,y+2*s,z);cap.scale.y=.55;for(let k=0;k<5;k++){const a=k*1.26;mesh(ball(.12*s,1),0xfff4e0,x+Math.cos(a)*s*.65,y+2.4*s,z+Math.sin(a)*s*.65)}}
 for(const[cx,cz,c]of[[30,-100,0xff3a10],[-85,-15,0x50c8ff]])for(let i=0;i<16;i++){const a=R()*7,d=13+R()*14,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,y=H(x,z);for(let k=0;k<3;k++){const m=mesh(cone(.18+R()*.2,.8+R()*1.4,5),c,x+(R()-.5),y+.5,z+(R()-.5),scene,{emissive:c,emissiveIntensity:.8});m.rotation.set((R()-.5)*.8,0,(R()-.5)*.8);m.castShadow=false}}
 return t=>{grain.time.value=t;for(const f of anim)f(t)}}
