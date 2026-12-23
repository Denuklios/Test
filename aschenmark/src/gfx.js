// Grafik: Himmelskuppel, Berge, Herbstbäume, Lichtschein (Bloom) und Filmfarben
import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
export function gfx({scene,ren,cam,H,mesh,cone,cyl,ball,low}){
 const R=Math.random;
 ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;ren.shadowMap.type=T.PCFSoftShadowMap;
 const u={hor:{value:new T.Color()},top:{value:new T.Color()},sun:{value:new T.Vector3(0,1,0)}};
 const dome=new T.Mesh(new T.SphereGeometry(400,24,16),new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 hor,top,sun;varying vec3 d;void main(){vec3 c=mix(hor,top,pow(max(d.y,0.),.55));c+=vec3(1.,.75,.4)*pow(max(dot(d,sun),0.),24.)*.45;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 dome.renderOrder=-1;scene.add(dome);
 // Bergkette am Horizont
 for(let i=0;i<46;i++){const a=i/46*6.283+R()*.1,r=178+R()*30,h=35+R()*45,x=Math.cos(a)*r,z=Math.sin(a)*r,w=22+R()*18;
  mesh(cone(w,h,6),0x5d6a78,x,h/2+6,z).castShadow=false;mesh(cone(w*.36,h*.34,6),0xf4f7fc,x,h*.83+6.3,z).castShadow=false}
 // Laub- und Herbstbäume
 for(let i=0;i<90;i++){const a=R()*7,r=28+R()*100,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.hypot(x-30,z+100)<36||Math.hypot(x+85,z+15)<32)continue;
  const y=H(x,z),c=[0xd07a22,0xb8452a,0xd8b02a,0x6aa23a][R()*4|0];mesh(cyl(.18,.3,2.4),0xd8d2c4,x,y+1.2,z);
  for(const[dx,dy,s]of[[0,3.2,1.4],[.8,2.7,.9],[-.7,2.9,1],[0,4.2,.9]])mesh(ball(s,1),c,x+dx,y+dy,z)}
 let comp=null;
 if(!low){comp=new EffectComposer(ren,new T.WebGLRenderTarget(innerWidth,innerHeight,{type:T.HalfFloatType,samples:2}));comp.addPass(new RenderPass(scene,cam));
  comp.addPass(new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.45,.5,.85));comp.addPass(new OutputPass());
  addEventListener('resize',()=>comp.setSize(innerWidth,innerHeight))}
 const blue=new T.Color(0x2f6fd0),black=new T.Color(0x02040c);
 // Automatisch flüssig bleiben: bei langsamen Rechnern Effekte abschalten
 let n=0,sum=0,level=0;
 return(t,pos,sunLight,dt)=>{sum+=dt;if(++n==60){if(sum/n>.031&&level<3){level++;if(level==1)comp=null;if(level==2){ren.setPixelRatio(1);ren.setSize(innerWidth,innerHeight)}if(level==3)sunLight.castShadow=false}n=0;sum=0}
  const c=scene.background,day=Math.max(0,Math.min(1,(sunLight.intensity-.35)/1.5));
  u.hor.value.copy(c);u.top.value.copy(black).lerp(blue,day);u.sun.value.set(Math.cos(t/480*6.283+.8)*300,Math.sin(t/480*6.283+.8)*200,-90).normalize();
  dome.position.copy(pos);comp?comp.render():ren.render(scene,cam)}}
