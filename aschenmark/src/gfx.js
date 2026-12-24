// Grafik: Himmelskuppel, Berge, Herbstbäume, Lichtschein (Bloom) und Filmfarben
import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
export function gfx({scene,ren,cam,H,mesh,cone,low,plant}){
 const R=Math.random;
 ren.toneMapping=T.NoToneMapping;ren.shadowMap.type=T.PCFSoftShadowMap;
 const u={hor:{value:new T.Color()},top:{value:new T.Color()},sun:{value:new T.Vector3(0,1,0)},zeit:{value:0},tag:{value:1}};
 const dome=new T.Mesh(new T.SphereGeometry(400,24,16),new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 hor,top,sun;uniform float zeit,tag;varying vec3 d;float r(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+1.),f.x),f.y);}float wolke(vec2 p){float s=0.,a=.55;for(int k=0;k<5;k++){s+=a*n(p);p=p*2.1+7.;a*=.5;}return s;}void main(){vec3 c=mix(hor,top,pow(max(d.y,0.),.55));c+=vec3(1.,.75,.4)*pow(max(dot(d,sun),0.),24.)*.45;vec2 p=d.xz/(max(d.y,0.)+.22)*1.6+vec2(zeit*.008,0.);float w=wolke(p);float m=smoothstep(.55,.62,w)*smoothstep(.02,.16,d.y);vec3 weiss=mix(vec3(.62,.72,.9),vec3(1.),smoothstep(.58,.75,wolke(p+vec2(.0,.12))))*(.18+.82*tag);c=mix(c,weiss,m*.95);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 dome.renderOrder=-1;scene.add(dome);
 // Bergkette am Horizont
 for(let i=0;i<46;i++){const a=i/46*6.283+R()*.1,r=178+R()*30,h=35+R()*45,x=Math.cos(a)*r,z=Math.sin(a)*r,w=22+R()*18;
  mesh(cone(w,h,6),0x5d6a78,x,h/2+6,z).castShadow=false;mesh(cone(w*.36,h*.34,6),0xf4f7fc,x,h*.83+6.3,z).castShadow=false}
 // Laub- und Herbstbäume
 for(let i=0;i<90;i++){const a=R()*7,r=28+R()*100,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.hypot(x-30,z+100)<36||Math.hypot(x+85,z+15)<32)continue;
  plant(['herbst','rot','eiche','birke'][R()*4|0],x,H(x,z),z,.8+R()*.5)}
 let comp=null;
 if(!low){comp=new EffectComposer(ren,new T.WebGLRenderTarget(innerWidth,innerHeight,{type:T.HalfFloatType,samples:2}));comp.addPass(new RenderPass(scene,cam));
  comp.addPass(new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.22,.4,.95));comp.addPass(new OutputPass());
  addEventListener('resize',()=>comp.setSize(innerWidth,innerHeight))}
 const blue=new T.Color(0x3f8fe8),black=new T.Color(0x02040c);
 // Automatisch flüssig bleiben: bei langsamen Rechnern Effekte abschalten
 let n=0,sum=0,level=0;
 return(t,pos,sunLight,dt)=>{sum+=dt;if(++n==60){if(sum/n>.031&&level<3){level++;if(level==1)comp=null;if(level==2){ren.setPixelRatio(1);ren.setSize(innerWidth,innerHeight)}if(level==3)sunLight.castShadow=false}n=0;sum=0}
  const c=scene.background,day=Math.max(0,Math.min(1,(sunLight.intensity-.35)/1.5));
  u.hor.value.copy(c);u.top.value.copy(black).lerp(blue,day);u.sun.value.set(Math.cos(t/480*6.283+.8)*300,Math.sin(t/480*6.283+.8)*200,-90).normalize();
  u.zeit.value=t;u.tag.value=day;dome.position.copy(pos);comp?comp.render():ren.render(scene,cam)}}
