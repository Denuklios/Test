// Passanten auf den Gehwegen und Fahrer in den Autos: eine Figur, im Shader animiert
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const HAUT=0,JACKE=1,HOSE=2,HAAR=3,SCHUH=4,SCHIRM=5;
function figur(){const L=[],v=(x,y)=>new T.Vector2(x,y),dazu=(g,teil,farbe,opt=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([teil,farbe,opt],i*3);g.setAttribute('teil',new T.BufferAttribute(a,3));L.push(g)};
 const dreh=(punkte,sx=1,sz=1,seg=12)=>new T.LatheGeometry(punkte.map(p=>v(p[0],p[1])),seg).scale(sx,1,sz),kug=(r,x,y,z,sx=1,sy=1,sz=1,a=12,b=9,th=Math.PI)=>new T.SphereGeometry(r,a,b,0,Math.PI*2,0,th).scale(sx,sy,sz).translate(x,y,z);
 dazu(dreh([[0,.84],[.13,.87],[.15,.96],[.135,1.02]],1.08,.72),0,HOSE);
 dazu(dreh([[.142,.99],[.13,1.1],[.15,1.24],[.178,1.36],[.172,1.45],[.11,1.51],[.05,1.53]],1.12,.66),0,JACKE);
 dazu(dreh([[.05,1.5],[.047,1.6]]),9,HAUT);
 dazu(kug(.105,0,1.68,.005,.95,1.13,1),9,HAUT);dazu(kug(.02,0,1.665,.11,.8,1.2,1,6,5),9,HAUT);
 for(const s of[-1,1]){dazu(kug(.012,s*.036,1.69,.098,1,.8,.6,6,4),9,SCHUH);dazu(kug(.024,s*.102,1.67,0,.5,1.2,.8,6,5),9,HAUT)}
 dazu(kug(.114,0,1.695,-.012,.98,1.1,1.02,14,7,Math.PI*.42),9,HAAR);dazu(kug(.104,0,1.675,-.026,1,1.1,.9),9,HAAR);
 dazu(kug(.1,0,1.56,-.055,1.15,1.6,.55),9,HAAR,3);
 dazu(dreh([[.155,1.74],[.118,1.755],[.112,1.82],[.07,1.85],[0,1.855]]),9,JACKE,1);
 dazu(new T.BoxGeometry(.24,.32,.13,2,2,2).translate(0,1.27,-.17),0,HOSE,2);
 for(const s of[-1,1]){const b=s<0?1:3,a=s<0?5:7,x=s*.085,X=s*.228;
  dazu(dreh([[0,.47],[.058,.5],[.072,.7],[.085,.9],[0,.95]],1,1,10).translate(x,0,0),b,HOSE);
  dazu(dreh([[0,.08],[.045,.1],[.062,.34],[.056,.5],[0,.53]],1,1,10).translate(x,0,0),b+1,HOSE);
  dazu(kug(.062,x,.055,.04,.85,.75,1.9,10,7),b+1,SCHUH);
  dazu(dreh([[0,1.12],[.042,1.14],[.053,1.3],[.062,1.44],[0,1.49]],1,1,9).translate(X,0,0),a,JACKE);
  dazu(dreh([[0,.87],[.03,.89],[.045,1.12],[0,1.17]],1,1,9).translate(X,0,0),a+1,JACKE);
  dazu(kug(.037,X,.84,0,.75,1.35,1,8,6),a+1,HAUT)}
 // Regenschirm in der rechten Hand (steht immer aufrecht)
 dazu(new T.CylinderGeometry(.008,.008,.95,5).translate(.16,1.72,.2),0,SCHUH,4);dazu(new T.ConeGeometry(.62,.2,12,1,true).translate(.12,2.22,.12),0,SCHIRM,4);
 return mergeGeometries(L)}
const KOPF=`attribute vec3 teil,c1,c2,haut,haar;attribute vec4 an;
vec3 um(vec3 p,float a,float y,float z){float c=cos(a),s=sin(a);p.y-=y;p.z-=z;p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);p.y+=y;p.z+=z;return p;}
// Gelenke: r=1 dreht auch die Normale
vec3 bewege(vec3 p,float r){float t=teil.x,ph=an.x,A=an.y,sitz=step(.5,an.z)*step(an.z,1.5),links=(t==1.||t==2.||t==5.||t==6.)?0.:3.14159;
 float yk=.5*r,yh=.91*r,ye=1.14*r,ys=1.43*r;
 if(t>=1.&&t<=4.){float w=ph+links,bein=sin(w)*.55*A,knie=max(0.,sin(w+1.9))*1.05*A;if(sitz>.5){bein=-1.45;knie=1.35;}
  if(t==2.||t==4.)p=um(p,knie,yk,0.);p=um(p,bein,yh,0.);}
 if(t>=5.&&t<=8.){float w=ph+links+3.14159,arm=sin(w)*.45*A,elle=-.22-max(0.,-sin(w))*.5*A-max(0.,A-1.)*1.3;if(sitz>.5){arm=-.75;elle=-.75;}if(an.z>1.5&&t>=7.){arm=-.55;elle=-1.55;}
  if(t==6.||t==8.)p=um(p,elle,ye,0.);p=um(p,arm,ys,0.);}
 return p;}`;
function netz(n,schatten){const g=figur(),a={};for(const[k,s]of[['c1',3],['c2',3],['haut',3],['haar',3],['an',4]]){a[k]=new T.InstancedBufferAttribute(new Float32Array(n*s),s);a[k].setUsage(T.DynamicDrawUsage);g.setAttribute(k,a[k])}
 const patch=(s,farbe)=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+KOPF+(farbe?'varying vec3 vF;':'')).replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(bewege(normal,0.));').replace('#include <begin_vertex>','vec3 transformed=bewege(position,1.);if(teil.z>0.&&mod(floor(an.w/exp2(teil.z-1.)),2.)<1.)transformed=vec3(0.);if(an.z<.5)transformed.y+=abs(cos(an.x))*.035*an.y;'+(farbe?'int f=int(teil.y+.5);vF=f==0?haut:f==1?c1:f==2?c2:f==3?haar:f==4?vec3(.015):mix(c2,c1,step(.5,fract(position.x*3.)))+.03;':''));if(farbe)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vF;').replace('#include <color_fragment>','diffuseColor.rgb*=vF;')};
 const m=new T.MeshStandardMaterial({roughness:.78,side:T.DoubleSide});m.onBeforeCompile=s=>patch(s,true);m.customProgramCacheKey=()=>'mensch';const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
 if(schatten){o.castShadow=true;const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});d.onBeforeCompile=s=>patch(s,false);d.customProgramCacheKey=()=>'mensch-schatten';o.customDepthMaterial=d}o.userData.a=a;return o}
const FARBEN=h=>h.map(c=>new T.Color(c)),JA=FARBEN(['#8a2a2a','#2a4a8a','#2f6a45','#c8a030','#6a6a72','#1c1c22','#d8d4c8','#8a5a30','#5a2a70','#1f7a80','#c05a20','#b04a70']),HO=FARBEN(['#1c2230','#2a3a5a','#3a3a3a','#5a4a38','#18181a','#6a6a60']),HA=FARBEN(['#e8b898','#d09870','#a86c48','#70442c','#f0c8a8']),HR=FARBEN(['#181008','#3a2414','#6a4420','#b08840','#9a9a9a','#701c10']);
const wahl=a=>a[Math.random()*a.length|0];
const aussehen=()=>{const b=(p,w)=>Math.random()<p?w:0;return{c1:wahl(JA),c2:wahl(HO),haut:wahl(HA),haar:wahl(HR),opt:b(.22,1)+b(.2,2)+b(.4,4),sx:.92+Math.random()*.2,sy:.93+Math.random()*.11}};
const _d=new T.Object3D();
function setz(o,i,l,x,y,z,h,ph,amp,pose,opt,kipp=0){_d.position.set(x,y,z);_d.rotation.set(kipp,h,0,'YXZ');_d.scale.set(l.sx,l.sy,l.sx);_d.updateMatrix();o.setMatrixAt(i,_d.matrix);const a=o.userData.a;for(const k of['c1','c2','haut','haar']){const c=l[k],q=a[k].array;q[i*3]=c.r;q[i*3+1]=c.g;q[i*3+2]=c.b}a.an.array.set([ph,amp,pose,opt],i*4)}
const fertig=(o,n)=>{o.count=n;o.instanceMatrix.needsUpdate=true;for(const k in o.userData.a)o.userData.a[k].needsUpdate=true};
export class Menschen{constructor(world,ST,schwach){this.ST=ST;this.l=[];this.stufe=2;this.schwach=schwach;this.lauf=netz(260,true);this.fahr=netz(70,false);world.add(this.lauf,this.fahr);
 for(let j=0;j<ST.N;j++)for(let i=0;i<ST.N;i++)for(let n=0;n<10;n++){const p={i,j,k:Math.random()*4|0,nr:n,...aussehen(),v:1.15+Math.random()*.55,ph:Math.random()*9,lage:0,angst:0,lieg:0,amp:1,h:0,ab:0};const a=this.ecke(p,p.k),b=this.ecke(p,(p.k+1)%4),t=Math.random();p.x=a[0]+(b[0]-a[0])*t;p.z=a[1]+(b[1]-a[1])*t;p.k=(p.k+1)%4;this.l.push(p)}}
 // Ecken des Gehwegrings um einen Block
 ecke(p,k){const S=this.ST,o=1.1+(p.nr%3)*.5,x=S.ST+p.i*S.P,z=S.ST+p.j*S.P;return[k==1||k==2?x+S.BL+o:x-o,k>1?z+S.BL+o:z-o]}
 weiter(p){const r=Math.random();if(r<.24){// über die Straße zum Nachbarblock
   const q=[[[-1,0,1],[0,-1,3]],[[1,0,0],[0,-1,2]],[[1,0,3],[0,1,1]],[[-1,0,2],[0,1,0]]][p.k][Math.random()*2|0],i=p.i+q[0],j=p.j+q[1];if(i>=0&&j>=0&&i<this.ST.N&&j<this.ST.N){p.i=i;p.j=j;p.k=q[2];return}}
  p.k=(p.k+(r<.62?1:3))%4}
 stoss(c,r){for(const p of this.l){const d=Math.hypot(p.x-c.x,p.z-c.z);if(d<r+1.5&&!p.lieg&&Math.abs(c.y)<6){p.lieg=5+Math.random()*3;p.h=Math.atan2(c.x-p.x,c.z-p.z);const s=Math.max(0,1-d/(r+1.5))*2.2;const x=p.x-Math.sin(p.h)*s,z=p.z-Math.cos(p.h)*s;if(!this.ST.fest(x,.5,z)){p.x=x;p.z=z}}else if(d<r+22)p.angst=6}}
 naheBei(f){for(const p of this.l)if(p.da&&!p.lieg)f(p.x,p.z)}
 schritt(dt,cam,gefahr,autos,boden,regen){const S=this.ST,weit=this.schwach?55:85,o=this.lauf,jede=this.stufe>1?1:2;let n=0;const schnell=autos.filter(a=>Math.abs(a.v)>5);
  for(let idx=0;idx<this.l.length;idx++){const p=this.l[idx],d=Math.hypot(p.x-cam.position.x,p.z-cam.position.z);p.da=this.stufe>0&&idx%jede==0&&d<weit;if(!p.da)continue;
   if(p.lieg){p.lieg=Math.max(0,p.lieg-dt);const k=p.lieg>4?1:Math.min(1,p.lieg/.8);setz(o,n++,p,p.x,boden(p.x,p.z)+.14*k,p.z,p.h,0,0,0,p.opt&3,-1.52*k);if(!p.lieg)p.angst=8;continue}
   for(const a of schnell)if(Math.abs(a.x-p.x)<6&&Math.abs(a.z-p.z)<6){const s=Math.sin(a.h),c=Math.cos(a.h),dx=p.x-a.x,dz=p.z-a.z,l=dx*s+dz*c,q=dx*c-dz*s;if(Math.abs(l)<a.t.L/2+.25&&Math.abs(q)<a.t.W/2+.25){this.stoss(a,.5)}else if(l>0&&l<8&&Math.abs(q)<2)p.angst=Math.max(p.angst,2)}
   for(const g of gefahr)if(Math.abs(g.x-p.x)<g.r&&Math.abs(g.z-p.z)<g.r){if(p.angst<=0){const a=this.ecke(p,p.k),b=this.ecke(p,(p.k+2)%4);if(Math.hypot(a[0]-g.x,a[1]-g.z)<Math.hypot(b[0]-g.x,b[1]-g.z))p.k=(p.k+2)%4}p.angst=5}
   p.angst-=dt;const ang=p.angst>0;let[tx,tz]=this.ecke(p,p.k),dx=tx-p.x,dz=tz-p.z,m=Math.hypot(dx,dz);if(m<.5){this.weiter(p);[tx,tz]=this.ecke(p,p.k);dx=tx-p.x;dz=tz-p.z;m=Math.hypot(dx,dz)}
   dx/=m||1;dz/=m||1;const v=ang?4.6:p.v;
   // um Hindernisse herumgehen
   if(S.fest(p.x+dx*.7,boden(p.x,p.z)+.4,p.z+dz*.7)){const s=p.ab||(p.ab=Math.random()<.5?1:-1),ex=-dz*s,ez=dx*s;if(S.fest(p.x+ex*.5,.5,p.z+ez*.5)){p.ab=-s;p.fest=(p.fest||0)+dt;if(p.fest>1){p.k=(p.k+2)%4;p.fest=0}}else{dx=ex*.9+dx*.1;dz=ez*.9+dz*.1}}else{p.ab=0;p.fest=0}
   p.x+=dx*v*dt;p.z+=dz*v*dt;const soll=Math.atan2(dx,dz);p.h+=Math.atan2(Math.sin(soll-p.h),Math.cos(soll-p.h))*Math.min(1,dt*9);p.ph+=v*dt*(ang?2:3.3);
   const schirm=!ang&&regen>.45&&p.opt&4;setz(o,n++,p,p.x,boden(p.x,p.z),p.z,p.h,p.ph,ang?1.5:.85,schirm?2:0,schirm?p.opt:p.opt&3,ang?.22:0)}
  fertig(o,n)}
 fahrer(autos,cam,ich,innen){const o=this.fahr,weit=this.schwach?45:75;let n=0;for(const a of autos){if(n>68||a.mode!='fahrt'&&(a!=ich||innen)||Math.hypot(a.x-cam.position.x,a.z-cam.position.z)>weit)continue;a.leute??=[{...aussehen(),sx:.93,sy:.93},Math.random()<.35?{...aussehen(),sx:.9,sy:.9}:null];const s=Math.sin(a.h),c=Math.cos(a.h),p=a.t.sitz;a.leute.forEach((l,k)=>{if(!l||k&&a==ich)return;const q=k?-p[0]:p[0],z=p[2]-.06,y=a.y+p[1]-1.6*l.sy;setz(o,n++,l,a.x+c*q+s*z,y,a.z-s*q+c*z,a.h,0,0,1,l.opt&1&&a.t.ro>1.6?1:0)})}fertig(o,n)}}
