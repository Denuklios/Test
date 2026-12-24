// Zerklüftete Berge mit Grashang, Fels und Schnee, bläulich in der Ferne
import * as T from 'three';
const R=Math.random;
export function berge(scene){
 const m=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.34);')};
 const C=c=>new T.Color(c),gras=C(0x4c8a48),fels=C(0x7c7890),dunkel=C(0x585470),schnee=C(0xf4f8ff);
 for(let i=0;i<30;i++){const a=i/30*6.283+R()*.12,r=205+R()*45,h=75+R()*75,w=34+R()*24,o=R()*7;
  const g=new T.ConeGeometry(w,h,22,16).toNonIndexed(),p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),t=y/h+.5,w2=Math.atan2(z,x);
   const zack=1+(Math.sin(w2*5+o)*.22+Math.sin(w2*11+o*2+t*6)*.12+Math.sin(w2*3+t*13+o)*.1)*(1-t*.6);
   p.setXYZ(k,x*zack,y+Math.sin(w2*7+o+t*9)*h*.03*(t<.98),z*zack);
   const n=t+Math.sin(w2*9+o)*.05+Math.sin(w2*4+t*20)*.03,c=n>.68?schnee:n<.3?gras:Math.sin(w2*8+o+t*5)>.2?dunkel:fels;col.set([c.r,c.g,c.b],k*3)}
  g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();
  const q=new T.Mesh(g,m);q.position.set(Math.cos(a)*r,h/2+8,Math.sin(a)*r);scene.add(q)}}
