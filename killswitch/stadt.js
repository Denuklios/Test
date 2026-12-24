// Offene Stadt: 5×5 Häuserblocks, jedes Gebäude betretbar. Kollision über ein Höhenraster (0,5 m).
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mat,teil,fern} from './modelle.js';
import {gewaechs,laubMat} from './wetter.js';
export const N=5,BL=48,ST=18,P=66,W=N*P+ST,G=W*2,KANTE=3;
export const lo=new Float32Array(G*G),hi=new Float32Array(G*G),bid=new Int16Array(G*G),mod=new Int16Array(G*G);
export let geb=[],fronten=[],deko=[],lichter=[],sender=[],theken=[],lifte=[],parkplatz=[],platz=[],start={x:0,z:0,yaw:0};
const V=(x,y,z)=>new T.Vector3(x,y,z),ix=(x,z)=>Math.floor(z*2)*G+Math.floor(x*2);
export const drin=(x,z)=>x>=0&&z>=0&&x<W&&z<W;
export const strasse=k=>9+k*P; // Mittellinie der Straße k (0…5)
const inBlock=v=>{const q=((v-ST)%P+P)%P;return v>ST-KANTE&&v<W-ST+KANTE&&(q<BL+KANTE||q>P-KANTE)};
const randweg=(x,z)=>(x<KANTE||x>W-KANTE)&&inBlock(z)||(z<KANTE||z>W-KANTE)&&inBlock(x);
export const boden=(x,z)=>inBlock(x)&&inBlock(z)||randweg(x,z)?.12:0;
export const gebBei=(x,z)=>drin(x,z)?geb[bid[ix(x,z)]-1]:null;
export function fest(x,y,z){if(!drin(x,z)||y<0)return true;const i=ix(x,z),b=bid[i];if(b){const B=geb[b-1];if(y>=B.h)return false;return y<lo[i]||y>hi[i]}return y<lo[i]}
// Standhöhe: Dach, wenn man schon oben ist, sonst Gehweg oder Fahrbahn
export function stand(x,z,y){const B=gebBei(x,z);return B&&y>B.h-.7?B.h:boden(x,z)}
let S=1;const R=()=>(S=S*16807%2147483647)/2147483647,ri=(a,b)=>a+Math.floor(R()*(b-a+1)),aus=a=>a[ri(0,a.length-1)];
const NAMEN={super:['FRISCHMARKT','24/7 KIOSK','NORD MARKT'],apo:['APOTHEKE','MEDICO'],waffen:['WAFFEN & CO','ARSENAL'],cafe:['CAFÉ LUNA','ESPRESSO BAR','BÄCKEREI KORN'],bar:['BAR NULL UHR','ROTE LATERNE'],kleid:['MODEHAUS','KLEIDERWERK'],buch:['BUCHLADEN','ANTIQUARIAT'],spiel:['SPIELHALLE','ARCADE 88'],kino:['KINO PALAST','LICHTSPIEL'],buero:['KERN AG','DATENHAUS'],hotel:['HOTEL NORD','HOTEL STERN'],wohn:['WOHNHAUS 12','WOHNHAUS 7'],werk:['AUTOWERKSTATT','REIFEN MAX']};
const FARBE={super:'#40ff90',apo:'#30ff60',waffen:'#ff4030',cafe:'#ffb050',bar:'#ff40a0',kleid:'#ff80e0',buch:'#ffd080',spiel:'#a060ff',kino:'#ff3060',buero:'#50c0ff',hotel:'#ffd040',wohn:'#ffe0b0',werk:'#50a0ff'};
export const ART=NAMEN;
let quads,inst;
// Rechteck a→b (Breite) × Höhe, Textur in Metern
function quad(m,p,u,v,uw,vh,col='#ffffff',u0=0,v0=0){(quads[m]??={p:[],n:[],u:[],c:[],i:[]});const q=quads[m],k=q.p.length/3,n=V(...u).cross(V(...v)).normalize(),c=new T.Color(col);for(const[a,b]of[[0,0],[1,0],[1,1],[0,1]]){q.p.push(p[0]+u[0]*a+v[0]*b,p[1]+u[1]*a+v[1]*b,p[2]+u[2]*a+v[2]*b);q.n.push(n.x,n.y,n.z);q.u.push(u0+uw*a,v0+vh*b);q.c.push(c.r,c.g,c.b)}q.i.push(k,k+1,k+2,k,k+2,k+3)}
function kasten(m,x0,y0,z0,x1,y1,z1,col,f=.25){const a=x1-x0,h=y1-y0,d=z1-z0;quad(m,[x0,y0,z1],[a,0,0],[0,h,0],a*f,h*f,col);quad(m,[x1,y0,z0],[-a,0,0],[0,h,0],a*f,h*f,col);quad(m,[x1,y0,z1],[0,0,-d],[0,h,0],d*f,h*f,col);quad(m,[x0,y0,z0],[0,0,d],[0,h,0],d*f,h*f,col);quad(m,[x0,y1,z1],[a,0,0],[0,0,-d],a*f,d*f,col);if(y0>.3)quad(m,[x0,y0,z0],[a,0,0],[0,0,d],a*f,d*f,col)}
const flach=(m,x0,z0,x1,z1,y,k,col)=>quad(m,[x0,y,z1],[x1-x0,0,0],[0,0,z0-z1],(x1-x0)/k,(z1-z0)/k,col,x0/k,-z1/k);
const raster=(x0,z0,x1,z1,h,f)=>{for(let z=Math.floor(z0*2+.01);z<z1*2-.01;z++)for(let x=Math.floor(x0*2+.01);x<x1*2-.01;x++)if(x>=0&&z>=0&&x<G&&z<G){const i=z*G+x;if(f)f(i);else lo[i]=Math.max(lo[i],h)}};
const legeRaster=(x0,z0,x1,z1,h)=>{deko[deko.length-1].rz=[x0,z0,x1,z1,h];raster(x0,z0,x1,z1,h)};
const matrix=(x,y,z,ry=0,k=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),V(k,k,k));
// frei stehendes Teil; r = Radius für Kollision, um = lässt sich umfahren
function setze(satz,n,x,y,z,ry=0,o={}){const d={satz,n,x,y,z,ry,k:o.k||1,m:matrix(x,y,z,ry,o.k||1),r:o.r||0,h:o.h||1,um:o.um,fass:o.fass,hp:30,weit:o.weit||(satz=='st_innen'?44:110)};deko.push(d);return d}
// ---------- Einrichtung ----------
const GR={regal:[2,.5,2],kuehl:[2,1,2.1],theke:[2.5,1,1.1],tisch:[1,1,.8],stuhl:[.5,.5,.5],kleider:[2,.5,1.5],waffenwand:[2.6,.5,2.3],vitrine:[2,.6,1.2],automat:[1,1,1.9],sofa:[2,1,.9],bett:[1,2,.7],buecher:[2,.5,2.2],schreibtisch:[1.5,1,.8],stuhlk:[4.4,.6,1],werkbank:[2.2,1,1],hocker:[.5,.5,.8],busch:[1.8,.6,.8],kiste:[1,1,1],generator:[1.6,1.6,1.5],server:[1,1,2]};
function richteEin(B){const{nx,nz,mx,mz,wd,tp,ry,u0}=B,rx=Math.cos(ry),rz=-Math.sin(ry);
 const ort=(u,v)=>[mx+rx*u-nx*v,mz+rz*u-nz*v];
 const put=(n,u,v,dr=0,satz='st_innen')=>{const g=GR[n],q=Math.abs(Math.sin(dr))>.5,w=q?g[1]:g[0],d=q?g[0]:g[1];if(Math.abs(u)+w/2>wd/2-.5||v-d/2<.9||v+d/2>tp-.45)return false;if(Math.abs(u-u0)<w/2+1.35)return false;if(u-w/2<-wd/2+3.4&&v+d/2>tp-4)return false;
  const[x,z]=ort(u,v),qx=Math.abs(rx)>.5?w:d,qz=Math.abs(rx)>.5?d:w;setze(satz,n,x,.13,z,ry+dr);B.dinge.push(deko[deko.length-1]);if(n!='stuhl'&&n!='hocker')legeRaster(x-qx/2,z-qz/2,x+qx/2,z+qz/2,g[2]+.12);return[x,z]};
 const L=-wd/2,E=wd/2,theke=(u,v,dr=0)=>{const p=put('theke',u,v,dr);if(p){theken.push({x:p[0],z:p[1],art:B.art,B});B.theke=true}return p};
 const reihe=(n,v,dr=0,s=GR[n][0],a=L+1.6,b=E-1.6)=>{for(let u=a;u<=b;u+=s)put(n,u,v,dr)},wand=(n,s=GR[n][0])=>{for(let v=3;v<tp-4.5;v+=s){put(n,E-.85,v,-Math.PI/2);put(n,L+.85,v,Math.PI/2)}},H=tp-.85;
 const kasse=()=>theke(u0+4.6,2.9,Math.PI)||theke(u0-4.6,2.9,Math.PI);
 switch(B.art){
 case'super':kasse();for(let v=6;v<tp-5;v+=3.2){reihe('regal',v);reihe('regal',v+.5,Math.PI)}reihe('kuehl',H);break;
 case'apo':kasse();wand('regal');for(let v=7;v<tp-5;v+=4)reihe('regal',v,0,2,-4,E-4);reihe('regal',H);break;
 case'waffen':kasse();reihe('waffenwand',H,0,2.8);wand('waffenwand',2.8);for(let v=6;v<tp-5;v+=3.5)reihe('vitrine',v,0,2.6,L+4,E-4);put('kiste',E-2,tp-3,0,'requisiten');break;
 case'cafe':theke(u0+4.6,tp-4,0)||theke(u0-4.6,tp-4,0);put('vitrine',u0+7.2,tp-4);for(let v=3;v<tp-6;v+=3.1)for(let u=L+2.4;u<E-1.8;u+=3.3)if(put('tisch',u,v)){put('stuhl',u,v+.85,0);put('stuhl',u,v-.85,Math.PI)}reihe('buecher',H,0,4);break;
 case'bar':for(let u=u0+3.2;u<E-1.5;u+=2.5)theke(u,5,Math.PI);for(let u=u0+2.3;u<E-1.6;u+=.9)put('hocker',u,4,0);reihe('kuehl',H);for(let v=4;v<tp-5;v+=3.4){put('sofa',L+.95,v,Math.PI/2);put('tisch',L+2.7,v)}for(let v=9;v<tp-3;v+=3)put('automat',E-1,v,-Math.PI/2);break;
 case'kleid':kasse();for(let v=6;v<tp-4;v+=2.6)reihe('kleider',v,0,2.5,L+2,E-2);wand('kleider',2.4);reihe('regal',H);break;
 case'buch':kasse();wand('buecher');for(let v=6.5;v<tp-4;v+=3.1){reihe('buecher',v);reihe('buecher',v+.5,Math.PI)}reihe('buecher',H);put('sofa',u0-4,2.6,Math.PI);break;
 case'spiel':for(let v=3;v<tp-4;v+=3.6){reihe('automat',v,0,1.35);reihe('automat',v+1,Math.PI,1.35)}theke(E-3,H-1);wand('automat',1.6);break;
 case'kino':for(let v=6;v<tp-5;v+=1.7){put('stuhlk',u0-4.1,v,Math.PI);put('stuhlk',u0+4.1,v,Math.PI)}theke(u0+5,2.8,Math.PI);B.leinwand=true;break;
 case'buero':theke(u0+4.5,3,Math.PI);for(let v=6.5;v<tp-3;v+=3)for(let u=L+2.2;u<E-1.5;u+=2.8)if(put('schreibtisch',u,v))put('stuhl',u,v+-.95,Math.PI);reihe('server',H,0,1.1,E-6,E-1);break;
 case'hotel':theke(u0+4.6,5,0);put('sofa',L+1,4,Math.PI/2);put('sofa',L+1,7,Math.PI/2);put('tisch',L+3.2,5.5);put('busch',E-2,2.2,0,'st_gruen');for(let v=9;v<tp-3.5;v+=3.4){put('bett',E-3,v,0);put('bett',u0-3.4,v,0);put('schreibtisch',E-1.6,v,-Math.PI/2)}reihe('buecher',H,0,3);break;
 case'wohn':put('sofa',u0+4,6,Math.PI);put('tisch',u0+4,8);put('buecher',E-.85,4,-Math.PI/2);put('buecher',E-.85,6.2,-Math.PI/2);for(const s of[-1,1]){put('bett',u0+s*4.5,tp-5.5);put('schreibtisch',u0+s*7,tp-6)}put('tisch',u0-4.5,5);for(const s of[-1,1])put('stuhl',u0-4.5,5+s*.85,s<0?Math.PI:0);put('kuehl',E-4,H);put('regal',E-6.3,H);put('busch',u0-6.5,2,0,'st_gruen');break;
 case'werk':reihe('werkbank',H,0,2.4);wand('werkbank',3);theke(E-3,3,Math.PI);for(let i=0;i<5;i++)put('kiste',L+2+i*1.2,6+R()*6,0,'requisiten');put('generator',E-4,9,0,'requisiten');B.auto=true;break}
}
const FAS=['f_ziegel','f_beton','f_glas','f_putz'],TON=['#ffffff','#e8ddd0','#d8e0ea','#f2e2c8','#c9cfd8','#e6cfc4'];
function gebaeude(x,z,w,d,ox,oz,hoch,arten){const id=geb.length+1,fac=hoch>28?aus(['f_glas','f_beton','f_glas']):aus(['f_ziegel','f_putz','f_ziegel','f_beton','f_putz']),col=fac=='f_glas'?aus(['#ffffff','#bcd4e8']):aus(TON),h=4+hoch;
 const B={x,z,w,d,h,id,fac,art:aus(arten),dinge:[]};geb.push(B);raster(x,z,x+w,z+d,0,i=>{bid[i]=id;hi[i]=3.96;lo[i]=0});
 // Seiten: 0 Süden(+z) 1 Osten 2 Norden 3 Westen
 const D=[[0,1],[1,0],[0,-1],[-1,0]];B.rand=[z+d==oz+BL,x+w==ox+BL,z==oz,x==ox];return B}
function baue(B){const{x,z,w,d,h,fac}=B,D=[[0,1],[1,0],[0,-1],[-1,0]],col=B.col=fac=='f_glas'?aus(['#ffffff','#c8dcf0']):aus(TON);const str=[0,1,2,3].filter(i=>B.rand[i]),haupt=B.haupt??aus(str);B.haupt=haupt;B.name=aus(NAMEN[B.art]);
 const T_=[0,1,2,3].map(i=>{if(B.rand[i])return's';const[nx,nz]=D[i],px=x+w/2+nx*(w/2+.75),pz=z+d/2+nz*(d/2+.75);return bid[ix(px,pz)]?'i':'g'});B.typ=T_;
 for(let i=0;i<4;i++){const[nx,nz]=D[i],ry=Math.atan2(nx,nz),L=nx?d:w,cx=x+w/2+nx*w/2,cz=z+d/2+nz*d/2,rx=Math.cos(ry),rz=-Math.sin(ry),pt=(u,v=0)=>[cx+rx*u-nx*v,cz+rz*u-nz*v],n=L/4;
  // Türmodul in Weltrichtung zählen, damit Vorder- und Hintertür in einer Flucht liegen
  const vor=nx?-1:nz>0?1:-1,wi=n>>1,uw=-L/2+wi*4+2,ut=uw*(nx?(nx>0?-1:1):(nz>0?1:-1)),tuer=i==haupt||T_[i]=='g'&&i==(haupt+2)%4||T_[i]=='s'&&i==(haupt+2)%4;
  if(T_[i]=='i'&&0)continue;
  // Obergeschosse
  if(T_[i]!='i'){const X=(u0,u1,v,y0,y1,c)=>{const p=pt(u0,-v),q=pt(u1,0);kasten('relief',Math.min(p[0],q[0]),y0,Math.min(p[1],q[1]),Math.max(p[0],q[0]),y1,Math.max(p[1],q[1]),c)};
   if(fac=='f_beton'){for(let k=0;k<=n;k++)X(-L/2+k*4-.26,-L/2+k*4+.26,.34,4.16,h-.1,'#a9a7a2');for(let y=8;y<h-1;y+=4)X(-L/2,L/2,.2,y-.14,y+.14,'#b4b1aa');for(let k=0;k<n;k++)for(let y=4;y<h-1;y+=4)X(-L/2+k*4+.5,-L/2+k*4+3.52,.16,y+1.06,y+1.16,'#8e8c86')}
   else if(fac=='f_glas'){for(let u=-L/2;u<L/2+.1;u+=4/3)X(u-.045,u+.045,.24,4.16,h-.1,'#c8ced6');for(let y=8;y<h-1;y+=4)X(-L/2,L/2,.13,y-.05,y+.42,'#3a4048')}
   else{const w=fac=='f_putz'?[1.07,2.98,'#d8d0bc']:[1.17,2.94,'#c2b8a6'];for(let k=0;k<n;k++)for(let y=4;y<h-1;y+=4){const u=-L/2+k*4;X(u+1.16,u+2.84,.26,y+w[0]-.13,y+w[0],w[2]);X(u+1.1,u+2.9,.17,y+w[1],y+w[1]+.17,w[2]);if(fac=='f_ziegel'){X(u+1.86,u+2.14,.22,y+w[1]-.03,y+w[1]+.28,w[2])}else for(const s of[.62,2.66])X(u+s,u+s+.72,.07,y+1.05,y+2.95,B.id%3?'#2f5a44':'#5a3a34')}for(let y=8;y<h-1;y+=4)X(-L/2,L/2,.1,y-.1,y+.08,w[2]);X(L/2-.42,L/2-.3,.14,.2,h,'#5c6066')}}
  let y0=4;const a=pt(-L/2),nachb=T_[i]=='i';quad(fac,[a[0],4,a[1]],[rx*L,0,rz*L],[0,h-4,0],L/8,(h-4)/8,col);
  for(let k=0;k<n;k++){const u=-L/2+k*4+2,o=pt(u,.2),istT=tuer&&Math.abs(u-ut)<.1,c0=pt(u-2),c1=pt(u+2,.5),zx=[Math.min(c0[0],c1[0]),Math.max(c0[0],c1[0])],zz=[Math.min(c0[1],c1[1]),Math.max(c0[1],c1[1])];
   if(istT){setze('st_innen','eingang',o[0],.1,o[1],ry,{weit:200});for(const s of[-1,1]){const q0=pt(u+s*2),q1=pt(u+s*1.5,.5);raster(Math.min(q0[0],q1[0]),Math.min(q0[1],q1[1]),Math.max(q0[0],q1[0]),Math.max(q0[1],q1[1]),4.2)}raster(zx[0],zz[0],zx[1],zz[1],0,j=>hi[j]=2.7);(B.tueren??=[]).push({x:pt(u,-1)[0],z:pt(u,-1)[1],nx,nz});if(i==haupt)B.ein=pt(u,-1.5);if(T_[i]=='s'&&i==haupt&&R()<.6)setze('st_innen','markise',...((p)=>[p[0],2.72,p[1]])(pt(u,-.12)),ry,{weit:120})}
   else if(T_[i]=='s'){const f={x:o[0],z:o[1],ry,id:fronten.length+1,ganz:true,glas:true,r:[zx[0],zz[0],zx[1],zz[1]],nx,nz};f.d=setze('st_innen','front',o[0],.1,o[1],ry,{weit:200});fronten.push(f);raster(...f.r,0,j=>{lo[j]=.72;hi[j]=3.15;mod[j]=f.id});if(R()<.3&&B.art!='waffen')setze('st_innen','markise',...((p)=>[p[0],3.02,p[1]])(pt(u,-.12)),ry,{weit:120})}
   else{raster(zx[0],zz[0],zx[1],zz[1],4.2);quad(fac=='f_glas'?'f_beton':fac,[c0[0],0,c0[1]],[rx*4,0,rz*4],[0,4,0],.5,.5,col,k*.5,.5);const iw=pt(u+2,.5);quad('innenwand',[iw[0],.1,iw[1]],[-rx*4,0,-rz*4],[0,3.9,0],1,1)}
   if(istT||T_[i]=='s'){const iw=pt(u+2,.42);quad('innenwand',[iw[0],2.65+(istT?0:.4),iw[1]],[-rx*4,0,-rz*4],[0,1.35-(istT?0:.4),0],1,.34,'#ffffff',0,.66)}}
  // Schild, Gesims, Anbauten
  if(T_[i]=='s'){const o=pt(ut,-.05);if(i==haupt)B.schild={x:o[0],z:o[1],ry,nx,nz};B.nahtl=1}
  const g0=pt(-L/2-.15,-.28),g1=pt(L/2+.15,.1),K=(y0,y1,q=0,c='#b8b2a8')=>kasten('dach',Math.min(g0[0],g1[0]),y0,Math.min(g0[1],g1[1]),Math.max(g0[0],g1[0]),y1,Math.max(g0[1],g1[1]),c);
  if(T_[i]!='i'){K(3.92,4.16);K(h-.12,h+.35);if(h>24)K(12,12.2)}else kasten('dach',Math.min(pt(-L/2)[0],pt(L/2,.3)[0]),h,Math.min(pt(-L/2)[1],pt(L/2,.3)[1]),Math.max(pt(-L/2)[0],pt(L/2,.3)[0]),h+.35,Math.max(pt(-L/2)[1],pt(L/2,.3)[1]),'#b8b2a8');
  if(T_[i]=='g'&&fac=='f_ziegel')for(let y=4.6;y<h-4;y+=8){const o=pt(-L/2+4);setze('st_strasse','feuertreppe',o[0],y,o[1],ry,{weit:90})}
  if(T_[i]=='s'&&(fac=='f_putz'||fac=='f_ziegel'))for(let y=4;y<h-3;y+=4)for(let u=-L/2+2;u<L/2;u+=4)if(R()<(fac=='f_putz'?.4:.14)){const o=pt(u);setze('st_strasse','balkon',o[0],y+.75,o[1],ry,{weit:100})}
  if(i==haupt)Object.assign(B,{nx,nz,mx:cx,mz:cz,wd:L,tp:nx?w:d,ry,u0:ut,rx,rz})}
 // Boden, Decke, Dach
 const fl=['super','apo','cafe','werk','spiel'].includes(B.art)?'fliesen':'holz';flach(fl,x,z,x+w,z+d,.13,4,B.art=='werk'?'#8a8f98':B.art=='spiel'?'#7a6a9a':'#ffffff');quad('decke_',[x,3.98,z],[w,0,0],[0,0,d],w/2,d/2);flach('dach',x,z,x+w,z+d,h+.01,4,'#8d8f92');
 const fc=new T.Color(FARBE[B.art]).lerp(new T.Color('#fff2dc'),B.art=='bar'||B.art=='spiel'?.25:.75);for(let a=x+3;a<x+w-1;a+=5)for(let b=z+3;b<z+d-1;b+=5){quad('lampe_',[a-.8,3.94,b-.2],[1.6,0,0],[0,0,.4],1,1,'#'+fc.getHexString());}
 lichter.push({x:x+w*.3,y:2.9,z:z+d*.3,c:fc,k:15,B},{x:x+w*.7,y:2.9,z:z+d*.7,c:fc,k:15,B});
 // Aufzug hinten links, Dachausstieg darüber
 const o=(u,v)=>[B.mx+B.rx*u-B.nx*v,B.mz+B.rz*u-B.nz*v],lu=-B.wd/2+1.9,a=o(lu-1.3,B.tp-.5),b=o(lu+1.3,B.tp-2.5),q=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],t=o(lu,B.tp-2.56),v=o(lu,B.tp-3.6);
 raster(...q,3.98);kasten('dach',q[0],0,q[1],q[2],3.97,q[3],'#59626e');kasten('dach',q[0],h,q[1],q[2],h+2.7,q[3],'#9aa0a8');setze('st_innen','tuer',t[0],.13,t[1],B.ry);setze('st_innen','tuer',t[0],h,t[1],B.ry,{weit:70});B.hut=q;
 quad('lampe_',[t[0]-B.rx*.5+B.nx*.05,2.65,t[1]-B.rz*.5+B.nz*.05],[B.rx,0,B.rz],[0,.18,0],1,1,'#40ff90');lifte.push({x:v[0],z:v[1],y:.12,B,hoch:true},{x:v[0],z:v[1],y:h,B,hoch:false});B.auf=v;
 for(let k=0;k<ri(2,5);k++){const X=x+3+R()*(w-6),Z=z+3+R()*(d-6);if(X>q[0]-2.4&&X<q[2]+2.4&&Z>q[1]-2.4&&Z<q[3]+2.4)continue;setze('st_strasse','klima',X,h,Z,ri(0,3)*Math.PI/2,{r:.8,weit:130})}
 if(h<30&&R()<.45){const X=x+w*.5,Z=z+d*.5;setze('st_strasse','wasserturm',X,h,Z,R()*6,{r:1.3,h:5,weit:260})}
 richteEin(B);if(B.auto){const p=o(B.u0-4.5,tpMitte(B));parkplatz.push({x:p[0],z:p[1],h:B.ry,drin:true})}}
const tpMitte=B=>Math.min(8,B.tp/2);
// ---------- offene Blocks ----------
const kiste=(x,z,ry=R()*.6)=>{setze('requisiten','kiste',x,.12,z,ry);legeRaster(x-.5,z-.5,x+.5,z+.5,1.1);if(R()<.5){const u=deko[deko.length-1];u.oben=setze('requisiten','kiste',x+.05,1.1,z,ry+R(),{k:.72})}},fass=(x,z)=>setze('requisiten','fass',x,.12,z,R()*6,{r:.45,h:1.1,fass:true});
const baum=(x,z,k=1)=>setze('st_gruen','baum',x,.1,z,R()*6,{k:k*(.85+R()*.45),r:.3,h:3,weit:150}),bank=(x,z,ry)=>setze('st_strasse','bank',x,.12,z,ry,{r:.6,um:1});
const sen=(x,z)=>{sender.push({x,z,hp:500,max:500,r:1.3,id:sender.length});setze('st_strasse','sender',x,.12,z,0,{weit:260,r:1.2,h:3}).sender=sender.length-1;for(const[a,b]of[[4,3],[-4,3],[4,-4],[-4,-3]]){kiste(x+a,z+b);fass(x+a*1.35,z+b*.6)}};
const auto=(x,z,h)=>parkplatz.push({x,z,h});
function offen(t,x,z){const m=24,cx=x+m,cz=z+m;flach(t=='G'||t=='M'?'gehweg':t=='P'?'wiese':'asphalt',x,z,x+BL,z+BL,.125,t=='P'?4:t=='G'||t=='M'?4:8);
 for(const a of[-1,1])for(const b of[-1,1])lichter.push(laterne(cx+a*15,cz+b*15,a>0?Math.PI/2:-Math.PI/2));
 if(t=='G'){setze('st_strasse','brunnen',cx,.12,cz,0,{weit:200});raster(cx-2.5,cz-2.5,cx+2.5,cz+2.5,.8);platz=[cx,cz+9];for(let i=0;i<12;i++){const a=i*Math.PI/6;baum(cx+Math.cos(a)*19,cz+Math.sin(a)*19);if(i%3==0)bank(cx+Math.cos(a+.26)*13,cz+Math.sin(a+.26)*13,-a-.26+Math.PI/2+Math.PI)}}
 if(t=='P'){for(const[a,b,w,d]of[[0,21,48,6],[21,0,6,48]])flach('gehweg',x+a,z+b,x+a+w,z+b+d,.14,4);for(let i=0;i<46;i++){const a=R()*46+1,b=R()*46+1;if(Math.abs(a-24)>4.5&&Math.abs(b-24)>4.5)baum(x+a,z+b)}for(let i=0;i<90;i++){const a=R()*46+1,b=R()*46+1;if(Math.abs(a-24)>4&&Math.abs(b-24)>4)setze('st_gruen','gras',x+a,.12,z+b,R()*6,{k:1.3,weit:45})}for(const s of[-1,1]){bank(cx+s*9,cz+2.6,0);bank(cx+s*14,cz-2.6,Math.PI)}sen(cx,cz)}
 if(t=='T'){for(const a of[-6,6])for(const b of[-5,5]){setze('st_strasse','zapfsaeule',cx+a,.12,cz+b,0,{r:.6,h:2,weit:130,fass:true});legeRaster(cx+a-.5,cz+b-.5,cx+a+.5,cz+b+.5,2)}for(const a of[-9,9])for(const b of[-8,8]){kasten('dach',cx+a-.25,0,cz+b-.25,cx+a+.25,5,cz+b+.25,'#e8e8e8');raster(cx+a-.25,cz+b-.25,cx+a+.25,cz+b+.25,5)}kasten('dach',cx-12,5,cz-10,cx+12,5.7,cz+10,'#e04838');for(let a=-9;a<=9;a+=6)for(let b=-6;b<=6;b+=6)quad('lampe_',[cx+a-1,4.97,cz+b-.3],[2,0,0],[0,0,.6],1,1,'#fff2dc');lichter.push({x:cx,y:4.4,z:cz,c:new T.Color('#fff0d8'),k:60});schildFrei('TANKEN 24H',cx,5.35,cz+10.06,0,6);schildFrei('TANKEN 24H',cx,5.35,cz-10.06,Math.PI,6);auto(cx-8.6,cz-5,0);auto(cx+3,cz+5,Math.PI);sen(cx+17,cz-14);for(let i=0;i<5;i++)fass(cx-19+i*1.1,cz-20)}
 if(t=='S'){for(let r=0;r<3;r++)for(let i=0;i<12;i++){const X=x+5+i*3.4,Z=z+7+r*15;quad('farbe_',[X-1.7,.14,Z+2.7],[.12,0,0],[0,0,-5.4],1,1,'#d8d8d0');if(R()<.5&&!(r==1&&i>4&&i<8))auto(X,Z,R()<.5?0:Math.PI)}sen(cx,cz)}
 if(t=='B'){for(let i=0;i<16;i++)kiste(x+4+R()*40,z+4+R()*40);for(let i=0;i<9;i++)fass(x+4+R()*40,z+4+R()*40);for(const[a,b]of[[8,10],[36,12],[12,36]]){const s=setze('requisiten','generator',x+a,.12,z+b,0);legeRaster(x+a-.8,z+b-.8,x+a+.8,z+b+.8,1.6)}for(let i=0;i<10;i++)setze('st_strasse','kegel',x+3+i*4.6,.12,z+2,0,{r:.25,um:1,h:.7});
  // Rohbau: Pfeiler und Decke
  for(let a=0;a<4;a++)for(let b=0;b<4;b++){const X=x+14+a*7,Z=z+16+b*7;kasten('dach',X-.3,0,Z-.3,X+.3,4.2,Z+.3,'#c8c4ba');raster(X-.5,Z-.5,X+.5,Z+.5,4.2)}kasten('dach',x+12,4.2,z+14,x+37,4.6,z+39,'#b8b4aa');sen(cx+.5,cz+3)}
 if(t=='M'){for(let r=0;r<3;r++)for(let i=0;i<4;i++){const X=x+7+i*11,Z=z+8+r*15;if(r==1&&(i==1||i==2))continue;setze('st_innen','theke',X,.12,Z,0,{weit:90});legeRaster(X-1.25,Z-.5,X+1.25,Z+.5,1.15);setze('st_innen','markise',X,2.7,Z-.6,0,{weit:90});for(const s of[-1,1])kasten('dach',X+s*1.9-.05,0,Z-.65,X+s*1.9+.05,2.8,Z-.55,'#5a4a3a');setze('st_innen','regal',X,.12,Z-1.6,0,{weit:70});legeRaster(X-1,Z-1.85,X+1,Z-1.35,2)}sen(cx,cz)}
}
const laterne=(x,z,ry)=>{setze('st_strasse','laterne',x,.1,z,ry,{r:.2,h:5,weit:170,um:1});const D_=deko[deko.length-1],a=[x+Math.sin(ry)*1.7,z+Math.cos(ry)*1.7];return{x:a[0],y:5.8,z:a[1],c:new T.Color('#ffc890'),k:42,strasse:true,d:D_}};
let tafeln;const schildFrei=(t,x,y,z,ry,b)=>tafeln.push({t,x,y,z,ry,b,c:'#ff5040'});
function schilder(world){const alle=[...tafeln,...geb.map(B=>({t:B.name,x:B.schild.x+B.nx*.0,y:3.45,z:B.schild.z+B.nz*.0,ry:B.ry,b:3.7,c:FARBE[B.art]})),...geb.filter((B,i)=>i%2==0&&B.h>11).map(B=>({t:B.name,x:B.schild.x+B.rx*(B.wd/2-1.2)+B.nx*.9,y:7.6,z:B.schild.z+B.rz*(B.wd/2-1.2)+B.nz*.9,ry:B.ry+Math.PI/2,b:1.3,hk:5.2,c:FARBE[B.art]}))];
 const arten=[...new Set(alle.map(s=>s.t+s.c+(s.hk?'|':'')))],c=document.createElement('canvas');c.width=c.height=2048;const g=c.getContext('2d'),pl={};g.fillStyle='#07080c';g.fillRect(0,0,2048,2048);let qi=0,hiN=0;
 for(const a of arten){const s=alle.find(s=>s.t+s.c+(s.hk?'|':'')==a),h=!!s.hk;let X,Y,w,H;if(h){w=128;H=512;X=(hiN%16)*128;Y=1024+Math.floor(hiN/16)*512;hiN++}else{w=512;H=100;X=(qi%4)*512;Y=Math.floor(qi/4)*100;qi++}
  g.save();g.beginPath();g.rect(X,Y,w,H);g.clip();g.fillStyle='#0a0c12';g.fillRect(X,Y,w,H);g.strokeStyle=s.c;g.lineWidth=5;g.shadowColor=s.c;g.shadowBlur=16;g.strokeRect(X+9,Y+9,w-18,H-18);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';for(let k=0;k<2;k++){if(h){const z=[...s.t.replace(/ .*/,'')].slice(0,12),f=Math.min(74,470/z.length);g.font=`900 ${f}px system-ui,sans-serif`;z.forEach((q,i)=>g.fillText(q,X+w/2,Y+H/2+(i-(z.length-1)/2)*f*.98))}else{g.font='900 56px system-ui,sans-serif';g.fillText(s.t,X+w/2,Y+H/2+3,w-50)}g.fillStyle=s.c+'70'}g.restore();pl[a]=[X/2048,1-(Y+H)/2048,w/2048,H/2048]}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const G_=[];for(const s of alle){const b=s.b,h=s.hk||b*100/512*1.0,o=pl[s.t+s.c+(s.hk?'|':'')];for(const seite of s.hk?[0,1]:[0]){const p=new T.PlaneGeometry(b,h),u=p.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,o[0]+u.getX(i)*o[2],o[1]+u.getY(i)*o[3]);p.translate(0,0,.09);p.rotateY(s.ry+seite*Math.PI);p.translate(s.x,s.y,s.z);G_.push(p)}if(s.hk){const e=new T.BoxGeometry(b+.1,h+.1,.14);e.attributes.uv.array.fill(.999);e.rotateY(s.ry);e.translate(s.x,s.y,s.z);G_.push(e)}}
 world.add(new T.Mesh(mergeGeometries(G_),new T.MeshBasicMaterial({map:t,color:new T.Color(1.35,1.35,1.35)})))}
// ---------- alles zusammensetzen ----------
export let tore=[];
// Stadtgrenze: Straßen laufen sichtbar weiter, sind aber mit Betonsperren, Tor und Energiefeld abgeriegelt
function stadtrand(){tore=[];for(let i=0;i<N;i++){const a=ST+i*P-KANTE,b=a+BL+2*KANTE;for(const[x0,z0,x1,z1]of[[a,0,b,KANTE],[a,W-KANTE,b,W],[0,a,KANTE,b],[W-KANTE,a,W,b]]){kasten('gehweg',x0,0,z0,x1,.12,z1,'#ffffff');const q=x1-x0>10;for(let u=6;u<54;u+=12){const x=q?x0+u:x0<9?1.9:W-1.9,z=q?(z0<9?1.9:W-1.9):z0+u,ry=q?(z0<9?0:Math.PI):(x0<9?Math.PI/2:-Math.PI/2);if(u%24==6)lichter.push(laterne(x,z,ry));else setze('st_gruen','busch',x-(q?0:Math.sign(Math.sin(ry))*1.2),.12,z-(q?Math.cos(ry)*1.2:0),ry)}}}
 // zweite Häuserreihe und Türme am Ende jeder Ausfallstraße
 const turm=(x,z,w,d,h)=>{const f=aus(FAS),c=aus(TON);for(const[p,u,l]of[[[x,0,z+d],[1,0],w],[[x+w,0,z+d],[0,-1],d],[[x+w,0,z],[-1,0],w],[[x,0,z],[0,1],d]])quad(f,p,[u[0]*l,0,u[1]*l],[0,h,0],l/8,h/8,c)};
 for(let k=-1;k<=N;k++)for(const[a,b]of[[k,-2],[k,N+1],[-2,k],[N+1,k]])turm(ST+a*P,ST+b*P,BL,BL,8*ri(5,13));
 for(let k=0;k<=N;k++){const s=strasse(k);for(const[nx,nz]of[[0,-1],[0,1],[-1,0],[1,0]]){const e=(u,v)=>[nz?s+u:nx<0?-v:W+v,nx?s+u:nz<0?-v:W+v],ry=Math.atan2(-nx,-nz);let p=e(0,150);turm(p[0]-24,p[1]-24,48,48,8*ri(7,12));
  for(const q of[-7.6,-5.1,-2.6,0,2.6,5.1,7.6]){p=e(q,-.75);setze('st_strasse','sperre',p[0],0,p[1],ry,{weit:150})}
  for(const q of[-9,9]){p=e(q,-.1);kasten('dach',p[0]-.45,0,p[1]-.45,p[0]+.45,6.4,p[1]+.45,'#4a525e');for(let y=.6;y<6;y+=1.2)quad('lampe_',[p[0]-.46*(nz?1:0)-(nx?nx*.47:0),y,p[1]-.46*(nx?1:0)-(nz?nz*.47:0)],nz?[.92*(nz<0?1:-1),0,0]:[0,0,.92*(nx<0?-1:1)],[0,.5,0],1,1,y%2.4<1?'#ff2418':'#e8e8e8')}
  // quad-Ausrichtung ist beidseitig, da das Lampenmaterial doppelt gezeichnet wird
  const a=e(-9.4,-.3),b=e(9.4,.3);kasten('dach',Math.min(a[0],b[0]),5.6,Math.min(a[1],b[1]),Math.max(a[0],b[0]),6.8,Math.max(a[1],b[1]),'#3a414c');p=e(0,-.34);schildFrei('⛔ STADTGRENZE · SPERRZONE',p[0],6.2,p[1],ry,5.6);p=e(0,-.1);tore.push({x:p[0],z:p[1],ry});
  for(let v=6;v<120;v+=5){p=e(0,v);const w=nz?.16:2.4,d=nz?2.4:.16;quad('farbe_',[p[0]-w/2,.012,p[1]+d/2],[w,0,0],[0,0,-d],1,1,'#e8c860')}for(const v of[14,40,70])for(const q of[-7.4,7.4]){p=e(q,v);setze('st_strasse','laterne',p[0],0,p[1],q<0?(nz?Math.PI/2:0):(nz?-Math.PI/2:Math.PI),{weit:170})}p=e(ri(0,1)?3.4:-3.4,ri(8,14));parkplatz.push({x:p[0],z:p[1],h:ry+R()*.8,rand:true})}}}
// Kleinkram auf Gehwegen, in Gassen und auf Dächern; eigener Zufall, damit der Stadtplan gleich bleibt
export let wiesen=[];export let tafel=[],kegel=[],scheine=[],dampf=[],graffiti=[];
function details(){let s2=90210;const R=()=>(s2=s2*16807%2147483647)/2147483647,aus=a=>a[R()*a.length|0];wiesen=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(planAlt[j][i]=='P')wiesen.push([ST+i*P,ST+j*P]);tafel=[];kegel=[];scheine=[];dampf=[];graffiti=[];
 const frei=(x,z,r,y=.12)=>!deko.some(d=>Math.abs(d.y-y)<1.5&&Math.abs(d.x-x)<r&&Math.abs(d.z-z)<r)&&!lichter.some(l=>l.strasse&&Math.hypot(l.x-x,l.z-z)<1.2)&&!geb.some(B=>B.ein&&Math.hypot(B.ein[0]-x,B.ein[1]-z)<3.6);
 const X='st_extra',ART={roller:{r:.5,um:1},fahrrad:{r:.45,um:1},muellsack:{r:.5,um:1},zeitung:{r:.6,um:1},telefon:{r:.6,um:1,h:2.3},kuebel:{r:.55,um:1},parkuhr:{r:.15,um:1,h:1.4},stromkasten:{r:.5,um:1},schild:{r:.12,um:1,h:2.5}};
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=ST+i*P,z=ST+j*P;for(const[nx,nz]of[[0,1],[1,0],[0,-1],[-1,0]]){const ry=Math.atan2(nx,nz),e=(u,v)=>[x+24+(nz?u:0)+nx*(24+v),z+24+(nx?u:0)+nz*(24+v)];
  for(let u=-22;u<=22;u+=2.2){if(R()<.36)continue;const n=aus(['parkuhr','parkuhr','roller','fahrrad','fahrrad','muellsack','zeitung','kuebel','kuebel','schild','stromkasten','telefon']),p=e(u,n=='parkuhr'||n=='schild'?2.6:2.05);if(!frei(...p,1.35))continue;const quer=n=='roller'||n=='fahrrad';setze(X,n,p[0],.12,p[1],ry+(quer?.35+R()*.3:n=='telefon'||n=='zeitung'||n=='stromkasten'?Math.PI:R()*.2),{...ART[n],weit:n=='telefon'?110:75})}
  if(R()<.4){const p=e(aus([-23.4,23.4]),1.5);if(frei(...p,1.6)){setze(X,'saeule',...[p[0],.12,p[1]],R()*6,{weit:150});legeRaster(p[0]-.7,p[1]-.7,p[0]+.7,p[1]+.7,3.3)}}
  for(const u of[-16,-3,10,19])if(R()<.35){const p=e(u,5.5+R()*3);dampf.push([p[0],.05,p[1],1])}}
  if('PGMS'.includes(planAlt[j][i]))for(const[a,b]of[[10,3],[38,45],[3,34],[45,13]]){const p=[x+a,z+b];if(frei(...p,3)&&R()<.75){setze(X,'imbiss',p[0],.12,p[1],b<10?Math.PI:b>40?0:a<10?-Math.PI/2:Math.PI/2,{weit:150,fass:true});const q=b<10||b>40;legeRaster(p[0]-(q?1.8:.9),p[1]-(q?.9:1.8),p[0]+(q?1.8:.9),p[1]+(q?.9:1.8),2.4)}}}
 // Gassen
 for(const d of deko.filter(d=>d.n=='container'))for(const[a,b]of[[2.1,.3],[-2.2,-.2]]){const c=Math.cos(d.ry),s=Math.sin(d.ry),x=d.x+a*c+b*s,z=d.z-a*s+b*c;if(frei(x,z,1)&&!fest(x,.6,z))setze(X,R()<.6?'muellsack':'paletten',x,.12,z,R()*6,{r:.55,um:1,weit:70})}
 // Dächer: Werbewände, Antennen, Schüsseln
 geb.forEach((B,i)=>{const o=(u,v)=>[B.mx+B.rx*u-B.nx*v,B.mz+B.rz*u-B.nz*v];if(B.wd>=18&&B.h>7&&B.h<50&&i%2==0){const p=o(0,2.2);if(frei(...p,2.4,B.h)){const d=setze(X,'werbung',p[0],B.h,p[1],B.ry,{weit:330});legeRaster(p[0]-.5,p[1]-.5,p[0]+.5,p[1]+.5,0);tafel.push({x:p[0]+B.nx*.33,y:B.h+3.2,z:p[1]+B.nz*.33,ry:B.ry,w:6.9,h:3.3,i,d})}}
  for(const[n,u,v]of[['antenne',B.wd/2-2.5,B.tp-3],['schuessel',B.wd/2-3,B.tp*.5],['schuessel',-B.wd/2+3,3.2]]){const p=o(u,v);if(R()<(n=='antenne'?.6:.45)&&frei(...p,1.7,B.h))setze(X,n,p[0],B.h,p[1],R()*6,{r:.6,h:2,weit:n=='antenne'?330:130})}
  // LED-Wand an hohen Fassaden, Graffiti an Seitenwänden
  if(B.h>=24&&i%2){const p=o(0,-1.42);tafel.push({x:p[0],y:B.h*.55+2,z:p[1],ry:B.ry,w:9,h:12,i:i+3,hoch:1});for(const[a,b,w,h]of[[0,6.15,9.5,.3],[0,-6.15,9.5,.3]]){const q=o(-4.75,-.02),r=o(4.75,-1.4);kasten('dach',Math.min(q[0],r[0]),B.h*.55+2+b-.15,Math.min(q[1],r[1]),Math.max(q[0],r[0]),B.h*.55+2+b+.15,Math.max(q[1],r[1]),'#30343c')}const q=o(-4.6,-.02),r=o(4.6,-1.38);kasten('dach',Math.min(q[0],r[0]),B.h*.55-4,Math.min(q[1],r[1]),Math.max(q[0],r[0]),B.h*.55+8,Math.max(q[1],r[1]),'#22252b')}
  for(const[a,b,n1,n2]of[[B.x+B.w/2,B.z,0,-1],[B.x+B.w/2,B.z+B.d,0,1],[B.x,B.z+B.d/2,-1,0],[B.x+B.w,B.z+B.d/2,1,0]]){if(n1==B.nx&&n2==B.nz)continue;for(const u of[-5.5,1,6])if(R()<.42){const X_=a+(n2?u:0)+n1*.06,Z_=b+(n1?u:0)+n2*.06;if(fest(X_-n1*.5,1.2,Z_-n2*.5)&&fest(X_-n1*.5-(n2?1.6:0),1.2,Z_-n2*.5-(n1?1.6:0))&&fest(X_-n1*.5+(n2?1.6:0),1.2,Z_-n2*.5+(n1?1.6:0))&&!fest(X_+n1*.7,1.2,Z_+n2*.7))graffiti.push({x:X_,y:1.55+R()*.5,z:Z_,ry:Math.atan2(n1,n2),w:2.6+R()*1.2,i:R()*12|0})}}
  if(B.schild)scheine.push({x:B.schild.x+B.nx*1.7,z:B.schild.z+B.nz*1.7,c:FARBE[B.art],r:7})});
 for(const l of lichter)if(l.strasse){l.nr=kegel.length;l.d.li=l.nr;kegel.push([l.x,l.z])}
 // Lichterketten über den Straßen
 for(let k=0;k<=N;k++)for(let i=0;i<N;i++)for(const quer of[0,1])if(R()<.55){const s=strasse(k),a=ST+i*P+(R()<.5?14:34),n=12;let v=null;const c=aus([['#ffd890'],['#ffd890','#ff5060','#50c8ff','#70ff90'],['#fff2dc']]);for(let q=0;q<=n;q++){const t=q/n,u=s-8.6+t*17.2,y=6.6-Math.sin(t*Math.PI)*1.1,p=quer?[a,y,u]:[u,y,a];if(v){quad('dach',v,[p[0]-v[0],p[1]-v[1],p[2]-v[2]],[0,.025,0],.1,.1,'#202020');quad('dach',p,[v[0]-p[0],v[1]-p[1],v[2]-p[2]],[0,.025,0],.1,.1,'#202020');const m=[(p[0]+v[0])/2,(p[1]+v[1])/2-.12,(p[2]+v[2])/2],f=c[q%c.length];quad('lampe_',[m[0]-.06,m[1]-.06,m[2]],[.12,0,0],[0,.14,0],1,1,f);quad('lampe_',[m[0],m[1]-.06,m[2]-.06],[0,0,.12],[0,.14,0],1,1,f)}v=p}}
 // Rauchsäulen am Horizont
 for(const[a,b]of[[-70,60],[W+80,130],[120,-90],[230,W+70]])dampf.push([a,30,b,14])}
let planAlt=[];
export function baueStadt(world,env,extra){S=4711;geb=[];fronten=[];deko=[];lichter=[];sender=[];theken=[];lifte=[];parkplatz=[];tafeln=[];quads={};lo.fill(0);hi.fill(99);bid.fill(0);mod.fill(0);
 const plan=['HHTHH','HPHHH','HHGHS','BHHHH','HHHMH'];planAlt=plan;const alleArten=Object.keys(NAMEN);let topf=[];const art=()=>{if(!topf.length)topf=[...alleArten].sort(()=>R()-.5);return[topf.pop()]};
 flach('asphalt',-190,-190,W+190,W+190,0,8);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=ST+i*P,z=ST+j*P,t=plan[j][i],K=KANTE;kasten('gehweg',x-K,0,z-K,x+BL+K,.12,z+BL+K,'#ffffff');for(const[a,b,c,d]of[[x-K-.12,z-K-.12,x+BL+K+.12,z-K+.12],[x-K-.12,z+BL+K-.12,x+BL+K+.12,z+BL+K+.12],[x-K-.12,z-K,x-K+.12,z+BL+K],[x+BL+K-.12,z-K,x+BL+K+.12,z+BL+K]])kasten('dach',a,0,b,c,.15,d,'#d8d4cc');
  if(t=='H'){const mitte=Math.hypot(i-2,j-2),hh=()=>mitte<1.6?8*ri(2,6):8*ri(1,3)-(R()<.3?4:0),m=i==4&&j==0?0:ri(0,3),g=(a,b,w,d,h=hh())=>gebaeude(x+a,z+b,w,d,x,z,h,art());
   if(m==0||i==4&&j==0){g(0,0,20,20);g(28,0,20,20);g(0,28,20,20);g(28,28,20,20);if(i==4&&j==0||0)sen(x+24,z+24)}
   else if(m==1)for(const b of[0,28])for(const a of[0,24])g(a,b,24,20);else if(m==2)for(const a of[0,28])for(const b of[0,24])g(a,b,20,24);
   else{g(0,0,28,28,8*ri(4,7));g(0,32,28,16);g(32,0,16,20);g(32,24,16,24)}
   if(m==1&&!(i==4&&j==0))for(let k=0;k<3;k++)gasse(x+8+k*15,z+24+(R()<.5?2.6:-2.6),0);if(m==2)for(let k=0;k<3;k++)gasse(x+24+(R()<.5?2.6:-2.6),z+8+k*15,Math.PI/2)}else offen(t,x,z);
  // Gehwegmöbel
  for(const[nx,nz]of[[0,1],[1,0],[0,-1],[-1,0]]){const ry=Math.atan2(nx,nz),e=(u,v)=>[x+24+(nz?u:0)+nx*(24+v),z+24+(nx?u:0)+nz*(24+v)];for(const u of[-14,8]){const p=e(u,2.3);lichter.push(laterne(p[0],p[1],ry))}for(const u of[-21,-7,1.5,17])if(R()<.75){const p=e(u,2.2);baum(...p,.85);kasten('dach',p[0]-.6,.1,p[1]-.6,p[0]+.6,.16,p[1]+.6,'#4a3a2a')}
   const q=(n,u,o,d=0)=>{const p=e(u,2.1);setze('st_strasse',n,p[0],.12,p[1],ry+d,o)};if(R()<.7)q('hydrant',-10.5,{r:.25,um:1});if(R()<.7)q('muell',11,{r:.35,um:1});if(R()<.5)q('briefkasten',13,{r:.3,um:1});if(R()<.6)q('bank',4.8,{r:.6,um:1},Math.PI);if(R()<.3)q('haltestelle',20.3,{r:.7,h:2,weit:130},0);
   // geparkte Autos
   for(let u=-18;u<=18;u+=6)if(R()<.27){const p=e(u,3+1.15);auto(p[0],p[1],nz?(nz>0?Math.PI/2:-Math.PI/2):(nx>0?0:Math.PI))}}
 }
 for(const B of geb)baue(B);
 // Straßenmarkierung
 const F=(x,z,w,d,c='#d6d6cc')=>quad('farbe_',[x-w/2,.012,z+d/2],[w,0,0],[0,0,-d],1,1,c);
 for(let k=0;k<=N;k++)for(let i=0;i<N;i++){const s=strasse(k),a=ST+i*P;for(let q=2;q<BL;q+=5){F(s,a+q+1,.16,2.4,'#e8c860');F(a+q+1,s,2.4,.16,'#e8c860')}for(const o of[-3.75,3.75]){F(s+o,a+24,.1,44);F(a+24,s+o,44,.1)}for(const e of[-1.4,BL+1.4])for(let q=-5.2;q<=5.3;q+=1.3){F(s+q,a+e,.6,2.4);F(a+e,s+q,2.4,.6)}}
 for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const x=strasse(i),z=strasse(j);if(i<N&&j<N){setze('st_strasse','ampel',x+7.3,.1,z+7.3,0,{r:.2,h:4,weit:120});}if(i&&j)setze('st_strasse','ampel',x-7.3,.1,z-7.3,Math.PI,{r:.2,h:4,weit:120})}
 // Hochhauskulisse ringsum, Straßensperren am Stadtrand
 for(let k=-1;k<=N;k++)for(const[a,b]of[[k,-1],[k,N],[-1,k],[N,k]]){const x=ST+a*P,z=ST+b*P,h=8*ri(3,11),f=aus(FAS),c=aus(TON),x1=x+BL,z1=z+BL;for(const[p,u,l]of[[[x,0,z1],[1,0],BL],[[x1,0,z1],[0,-1],BL],[[x1,0,z],[-1,0],BL],[[x,0,z],[0,1],BL]])quad(f,p,[u[0]*l,0,u[1]*l],[0,h,0],l/8,h/8,c);flach('dach',x,z,x1,z1,h,4,'#777')}
 stadtrand();details();
 raster(0,0,W,1.5,6);raster(0,W-1.5,W,W,6);raster(0,0,1.5,W,6);raster(W-1.5,0,W,W,6);
 for(let i=0;i<26;i++){const k=ri(0,N),a=ST+R()*(W-2*ST),v=R()<.5;const x=v?strasse(k)+(R()<.5?5:-5):a,z=v?a:strasse(k)+(R()<.5?5:-5);if(!boden(x,z))setze('st_strasse','kegel',x,0,z,0,{r:.25,um:1,h:.7})}
 schilder(world);
 hash();
 // Netze
 const rel=mat.dach.clone();rel.vertexColors=true;const MM={relief:rel,decke_:new T.MeshStandardMaterial({color:'#a29e96',roughness:.9}),lampe_:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),farbe_:new T.MeshStandardMaterial({vertexColors:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),wiese:new T.MeshStandardMaterial({color:'#2c4a1c',roughness:1,map:extra.wiese})};MM.lampe_.color.setScalar(1.7);
 const netze=[];for(const n in quads){const q=quads[n],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));g.setAttribute('color',new T.Float32BufferAttribute(q.c,3));g.setIndex(q.i);const m=MM[n]||mat[n];if(!MM[n])m.vertexColors=true;const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=n[0]=='f'&&n!='farbe_'||n=='dach';if(o.castShadow)m.shadowSide=T.DoubleSide;world.add(o);netze.push(o)}
 // Kinoleinwände
 for(const B of geb)if(B.leinwand){const m=new T.Mesh(new T.PlaneGeometry(Math.min(12,B.wd-8),2.6),extra.leinwand);const t=[B.mx+B.rx*2-B.nx*(B.tp-.7),B.mz+B.rz*2-B.nz*(B.tp-.7)];m.position.set(t[0],2.3,t[1]);m.rotation.y=B.ry;world.add(m)}
 // Startpunkt: vor dem Waffenladen, der dem Zentrum am nächsten liegt
 const w=geb.filter(B=>B.art=='waffen').sort((a,b)=>Math.hypot(a.x-W/2,a.z-W/2)-Math.hypot(b.x-W/2,b.z-W/2))[0]||geb[0];start={x:w.ein[0]+w.nx*2,z:w.ein[1]+w.nz*2,yaw:Math.atan2(-w.rx,-w.rz),B:w};
 return netze}
function gasse(x,z,ry){const n=R()<.6?'container':'muell';if(n=='container'){setze('st_strasse',n,x,.12,z,ry,{weit:80});const a=ry?.8:1.1,b=ry?1.1:.8;legeRaster(x-a,z-b,x+a,z+b,1.5)}else{fass(x,z);kiste(x+1.5,z)}}
// Wand aus Schaufensterteil einreißen
export function einreissen(f){if(!f.ganz)return false;f.ganz=f.glas=false;f.d.weg=true;raster(...f.r,0,j=>{lo[j]=0;hi[j]=3.9;mod[j]=0});return true}
// ---------- Zerstörbares: Kästen in einem 4-m-Raster ----------
const HP={kiste:45,theke:140,regal:60,kuehl:90,buecher:70,tisch:30,stuhl:18,hocker:18,kleider:35,waffenwand:90,vitrine:45,automat:70,sofa:60,bett:70,schreibtisch:50,stuhlk:80,werkbank:110,markise:24,laterne:70,ampel:80,hydrant:60,bank:45,muell:30,container:220,briefkasten:40,haltestelle:90,klima:60,wasserturm:160,feuertreppe:200,balkon:120,zapfsaeule:60,sperre:260,kegel:8,baum:90,busch:25,generator:120,server:70,fass:30,roller:45,fahrrad:25,muellsack:20,zeitung:50,telefon:90,saeule:160,kuebel:60,parkuhr:22,schuessel:40,antenne:70,imbiss:150,stromkasten:70,schild:24,paletten:50,werbung:220};
let zellen=new Map();const zk=(a,b)=>a*4096+b;
function hash(){zellen=new Map();for(const d of deko){if(!HP[d.n]||d.sender!=null)continue;const g=teil(d.satz,d.n);g.boundingBox||g.computeBoundingBox();const b=g.boundingBox,e=d.n=='baum'?.62:1;d.hp=d.max=HP[d.n];d.bx=[b.min.x*d.k*e,b.min.y*d.k,b.min.z*d.k*e,b.max.x*d.k*e,b.max.y*d.k*(d.n=='baum'?.93:1),b.max.z*d.k*e];d.co=Math.cos(d.ry);d.si=Math.sin(d.ry);
 let X0=1e9,X1=-1e9,Z0=1e9,Z1=-1e9;for(const u of[d.bx[0],d.bx[3]])for(const v of[d.bx[2],d.bx[5]]){const x=d.x+u*d.co+v*d.si,z=d.z-u*d.si+v*d.co;X0=Math.min(X0,x);X1=Math.max(X1,x);Z0=Math.min(Z0,z);Z1=Math.max(Z1,z)}for(let a=X0>>2;a<=X1>>2;a++)for(let c=Z0>>2;c<=Z1>>2;c++){const k=zk(a,c);let l=zellen.get(k);if(!l)zellen.set(k,l=[]);l.push(d)}}}
export function dingBei(x,y,z,rand=0){const l=zellen.get(zk(x>>2,z>>2));if(!l)return null;for(const d of l){if(d.weg)continue;const a=x-d.x,b=z-d.z,u=a*d.co-b*d.si,v=a*d.si+b*d.co,q=y-d.y,B=d.bx;if(u>B[0]-rand&&u<B[3]+rand&&v>B[2]-rand&&v<B[5]+rand&&q>B[1]&&q<B[4])return d}return null}
export function dingeUm(x,z,r){const o=new Set();for(let a=(x-r)>>2;a<=(x+r)>>2;a++)for(let c=(z-r)>>2;c<=(z+r)>>2;c++)for(const d of zellen.get(zk(a,c))||[])if(!d.weg&&Math.hypot(d.x-x,d.z-z)<r+Math.min(1,d.bx[3]))o.add(d);return o}
// Feld freigeben, Nachbarn im selben Raster bleiben stehen
export function raeume(d){d.weg=true;const l=lichter.findIndex(q=>q.d==d);if(l>=0)lichter.splice(l,1);if(!d.rz)return;const[a,b,c,e]=d.rz;const nb=new Set();for(let x=(a>>2)-1;x<=(c>>2)+1;x++)for(let z=(b>>2)-1;z<=(e>>2)+1;z++)for(const q of zellen.get(zk(x,z))||[])if(q!=d&&!q.weg&&q.rz)nb.add(q);const z=new Set();raster(a,b,c,e,0,i=>{if(lo[i]<=d.rz[4]+.01&&!mod[i]){lo[i]=0;z.add(i)}});for(const q of nb)raster(...q.rz.slice(0,4),0,i=>{if(z.has(i))lo[i]=Math.max(lo[i],q.rz[4])})}
// Bruchstücke aus dem echten Modell
// lange Dreiecke teilen, damit Bruchstücke kompakt statt zackig werden
function feiner(g,max){const at=Object.entries(g.attributes).map(([k,a])=>({k,n:a.itemSize,norm:a.normalized,A:a.array.constructor,v:Array.from(a.array)})),P=at.find(a=>a.k=='position').v,mit=new Map(),aus=[],st=[];let nv=P.length/3;const ix=g.index.array;for(let i=0;i<ix.length;i+=3)st.push([ix[i],ix[i+1],ix[i+2]]);const L=(a,b)=>Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2]);
 const M=(a,b)=>{const k=a<b?a*4194304+b:b*4194304+a;let m=mit.get(k);if(m==null){m=nv++;for(const t of at)for(let j=0;j<t.n;j++){const w=(t.v[a*t.n+j]+t.v[b*t.n+j])/2;t.v.push(t.A==Float32Array?w:Math.round(w))}mit.set(k,m)}return m};
 while(st.length){const[a,b,c]=st.pop(),x=L(a,b),y=L(b,c),z=L(c,a),m=Math.max(x,y,z);if(m<max||nv>60000){aus.push(a,b,c);continue}if(m==x){const q=M(a,b);st.push([a,q,c],[q,b,c])}else if(m==y){const q=M(b,c);st.push([a,b,q],[a,q,c])}else{const q=M(c,a);st.push([a,b,q],[q,b,c])}}
 const h=new T.BufferGeometry();for(const t of at)h.setAttribute(t.k,new T.BufferAttribute(new t.A(t.v),t.n,t.norm));h.setIndex(new T.BufferAttribute(new Uint32Array(aus),1));return h}
const bruch={};export function stuecke(satz,n){return bruch[satz+n]??=(()=>{const g0=teil(satz,n);g0.boundingBox||g0.computeBoundingBox();const g=feiner(g0,.32),b=g0.boundingBox,p=g.attributes.position.array,ix=g.index.array,s=b.getSize(new T.Vector3()),nn=[s.x,s.y,s.z].map(v=>v>1.1?3:v>.35?2:1);while(nn[0]*nn[1]*nn[2]>9)nn[nn.indexOf(Math.max(...nn))]--;const G_={};for(let i=0;i<ix.length;i+=3){const m=[0,1,2].map(a=>(p[ix[i]*3+a]+p[ix[i+1]*3+a]+p[ix[i+2]*3+a])/3),k=['x','y','z'].map((a,j)=>Math.min(nn[j]-1,Math.max(0,Math.floor((m[j]-b.min[a])/(s[a]||1)*nn[j])))).join();(G_[k]??=[]).push(ix[i],ix[i+1],ix[i+2])}
 return Object.entries(G_).filter(([,i])=>i.length>=12).map(([k,i])=>{const h=new T.BufferGeometry();for(const a in g.attributes)h.setAttribute(a,g.attributes[a]);h.setIndex(new T.BufferAttribute(new Uint32Array(i),1));const q=k.split(',').map(Number);return{g:h,c:[b.min.x+(q[0]+.5)*s.x/nn[0],b.min.y+(q[1]+.5)*s.y/nn[1],b.min.z+(q[2]+.5)*s.z/nn[2]]}})})()}
// Obergeschossfenster an einem Trefferpunkt: Mitte, Größe, Richtung
export function fensterBei(x,y,z){const B=gebBei(x,z);if(!B||y<4.2||y>B.h-.2)return null;const s=[[B.z+B.d-z,0,1],[B.x+B.w-x,1,0],[z-B.z,0,-1],[x-B.x,-1,0]].sort((a,b)=>a[0]-b[0])[0],nx=s[1],nz=s[2],L=nx?B.d:B.w,cx=B.x+B.w/2+nx*B.w/2,cz=B.z+B.d/2+nz*B.d/2,ry=Math.atan2(nx,nz),rx=Math.cos(ry),rz_=-Math.sin(ry),u=(x-cx)*rx+(z-cz)*rz_+L/2,gl=B.fac=='f_glas',a=gl?4/3:4,b=gl?2:4,iu=Math.floor(u/a),iv=Math.floor((y-4)/b),w=gl?1.24:B.fac=='f_beton'?2.7:1.22,h=gl?1.86:B.fac=='f_beton'?2.2:1.8,mu=(iu+.5)*a,my=4+(iv+.5)*b+(B.fac=='f_beton'?.3:.05);
 return{x:cx+rx*(mu-L/2)+nx*.03,y:my,z:cz+rz_*(mu-L/2)+nz*.03,w,h,ry,nx,nz,key:B.id+'|'+ry.toFixed(1)+'|'+iu+'|'+iv,treffer:Math.abs(u-mu)<w/2+.15&&Math.abs(y-my)<h/2+.15}}
// ---------- sichtbare Teile je Bild auswählen ----------
let laubM;export function strom(world,env,uT){laubM??=laubMat(uT,env);const F_=['#ffffff','#e8ffd0','#ffffff','#d8f0b0','#ffd890','#ffb070'].map(c=>new T.Color(c));const pool={},glas=new T.InstancedMesh(new T.PlaneGeometry(3.8,2.55),new T.MeshStandardMaterial({color:'#9fc4d8',transparent:true,opacity:.17,roughness:.04,metalness:.9,envMap:env,envMapIntensity:2.2,depthWrite:false,side:T.DoubleSide}),420);glas.frustumCulled=false;glas.renderOrder=2;world.add(glas);const cnt={};for(const d of deko)cnt[d.satz+d.n]=(cnt[d.satz+d.n]||0)+1;
 for(const d of deko){const k=d.satz+d.n;d.nahe=d.satz=='st_innen'&&d.weit<100?13:d.satz=='st_gruen'?26:22;const mach=(g,sch)=>{const o=new T.InstancedMesh(g,mat[d.satz],Math.min(cnt[k],520));o.frustumCulled=false;o.castShadow=sch&&(d.satz!='st_innen'&&d.n!='gras'||d.n=='front'||d.n=='eingang'||d.n=='markise');o.receiveShadow=true;o.count=0;world.add(o);return o};if(d.satz=='st_gruen'&&d.n!='gras'){const B=d.n=='baum',L=(a,s)=>{const o=mach(gewaechs(d.n,teil(d.satz,d.n)),1),l=mach(gewaechs(d.n,teil(d.satz,d.n),a,s),0);l.material=laubM;l.castShadow=true;l.setColorAt(0,F_[0]);o.laub=l;return o};d.pool=pool[k]??=L(B?330:90,B?.95:.42);d.pool2=pool[k+'~']??=L(B?120:34,B?1.5:.66);d.f=F_[B?Math.abs(d.x*7+d.z*13|0)%6:0];continue}d.pool=pool[k]??=mach(teil(d.satz,d.n),1);d.pool2=pool[k+'~']??=mach(/front|eingang|markise|tuer|kleider|balkon/.test(d.n)?d.n=='kleider'||d.n=='balkon'?fern(d.satz,d.n,.55):teil(d.satz,d.n):fern(d.satz,d.n,d.satz=='st_gruen'?.4:d.satz=='st_innen'?.4:.2),d.n=='baum')}
 return(x,y,z,dx,dz,weit=1)=>{for(const k in pool)pool[k].count=0;for(const d of deko){if(d.weg)continue;const a=d.x-x,b=d.z-z,q=Math.hypot(a,b);if(q>d.weit*weit||q>22&&(a*dx+b*dz)/q<.42)continue;const p=q<d.nahe?d.pool:d.pool2;if(p.count<p.instanceMatrix.count){if(p.laub){p.laub.setMatrixAt(p.count,d.m);p.laub.setColorAt(p.count,d.f)}p.setMatrixAt(p.count++,d.m)}}for(const k in pool){const p=pool[k];p.instanceMatrix.needsUpdate=true;if(p.laub){p.laub.count=p.count;p.laub.instanceMatrix.needsUpdate=p.laub.instanceColor.needsUpdate=true}}
  let n=0;for(const f of fronten){if(!f.glas)continue;const a=f.x-x,b=f.z-z,q=Math.hypot(a,b);if(q>90||q>8&&(a*dx+b*dz)/q<.3||n>=420)continue;glas.setMatrixAt(n++,matrix(f.x,1.82,f.z,f.ry))}glas.count=n;glas.instanceMatrix.needsUpdate=true}}
