import * as T from 'three';
import sCrowd from './sound/crowd.mp3';
import sCoaster from './sound/coaster.mp3';
import sCheer from './sound/cheer.mp3';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const G=30,S=2,PI=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z),$=i=>document.getElementById(i);
let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[R()*a.length|0];
const rn=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});rn.setPixelRatio(Math.min(devicePixelRatio,2));rn.shadowMap.enabled=true;rn.shadowMap.type=T.PCFSoftShadowMap;rn.toneMapping=T.ACESFilmicToneMapping;document.body.prepend(rn.domElement);
const sc=new T.Scene();sc.background=new T.Color('#5f9e3a');
const cam=new T.OrthographicCamera(-1,1,1,-1,1,400),look=V(0,0,6);let zoom=15,ang=PI/4,angT=PI/4;
function view(){const a=innerWidth/innerHeight;cam.left=-zoom*a;cam.right=zoom*a;cam.top=zoom;cam.bottom=-zoom;cam.position.set(look.x+Math.sin(ang)*99,62,look.z+Math.cos(ang)*99);cam.lookAt(look);cam.updateProjectionMatrix();rn.setSize(innerWidth,innerHeight)}
sc.add(new T.HemisphereLight(0xcfe8ff,0x6a7a3a,1.5));const sun=new T.DirectionalLight(0xffdfb0,2.7);sun.position.set(-30,45,25);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<900?2048:4096,innerWidth<900?2048:4096);Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,far:160});sun.shadow.bias=-.0006;sc.add(sun);
const MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide});
// Bauteile sammeln und je Objekt zu einem Mesh verschmelzen
let parts=[];const CC=new T.Color();
function put(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));CC.set(c);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([CC.r,CC.g,CC.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)}
const box=(w,h,d,c,x,y,z,ry=0,rx=0)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry),cyl=(a,b,h,c,x,y,z,n=12,ry=0)=>put(new T.CylinderGeometry(a,b,h,n),c,x,y,z,0,ry),ball=(r,c,x,y,z,sy=1)=>put(new T.SphereGeometry(r,8,6),c,x,y,z,0,0,0,1,sy,1);
const beam=(a,b,w,c)=>{const d=b.clone().sub(a),m=a.clone().addScaledVector(d,.5),g=new T.CylinderGeometry(w,w,d.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));put(g,c,m.x,m.y,m.z)};
const bake=(p)=>{const o=new T.Mesh(mergeGeometries(parts),MAT);parts=[];o.castShadow=o.receiveShadow=true;if(p)p.add(o);return o};
const roof=(y,rad,h,c1,c2,n=14)=>{for(let i=0;i<n;i++)put(new T.ConeGeometry(rad,h,2,1,true,i/n*2*PI,2*PI/n),i%2?c1:c2,0,y,0);for(let i=0;i<n*2;i++){const a=i/n*PI;ball(.13,'#ffe27a',Math.sin(a)*rad,y-h/2,Math.cos(a)*rad)}ball(.28,'#e8b84a',0,y+h/2+.2,0)};
const rider=(x,y,z)=>{const c=pick(['#e8434a','#ffb52e','#3fb6e8','#62c462','#b36ae2']),sk=pick(['#f2c7a0','#d99c72','#a8704a']),hc=pick(['#3a2414','#d8a83f','#111111','#8a3a18']);
 box(.4,.45,.3,c,x,y+.15,z);ball(.24,sk,x,y+.6,z);ball(.255,hc,x,y+.7,z-.03,.65);for(const e of[-.08,.08])ball(.035,'#111111',x+e,y+.63,z+.22);ball(.05,'#8a2a2a',x,y+.5,z+.22,.6);
 for(const d of[-1,1]){beam(V(x+d*.2,y+.3,z),V(x+d*.45,y+.95,z+.05),.06,c);ball(.075,sk,x+d*.45,y+.98,z+.05)}};
// Fahnen, Zäune, Lampen
const flag=(x,y,z,c)=>{cyl(.035,.035,1.1,'#ffffff',x,y+.55,z,6);const s=new T.Shape();s.moveTo(0,0);s.lineTo(.8,-.22);s.lineTo(0,-.45);put(new T.ShapeGeometry(s),c,x,y+1.1,z);ball(.08,'#e8b84a',x,y+1.14,z)};
const fence=(rx,rz,c)=>{for(const s of[-1,1]){for(const[ax,len,off]of[[0,rx,rz*s],[1,rz,rx*s]]){for(let v=-len;v<=len+.01;v+=len/Math.ceil(len/.6)){if(!ax&&s>0&&Math.abs(v)<1.1)continue;const x=ax?off:v,z=ax?v:off;cyl(.05,.05,.65,c,x,.33,z,5);ball(.08,'#e8b84a',x,.7,z)}if(ax||s<0){box(ax?.05:len*2,.07,ax?len*2:.05,c,ax?off:0,.55,ax?0:off)}}}};
// ---------- Angebote: w,d = Felder ----------
const B={
path:{n:'Weg',i:'🛤️',c:20,w:1,d:1,cat:'w'},
carousel:{n:'Karussell',i:'🎠',c:2500,w:5,d:5,cat:'f',cap:12,dur:14,price:3,up:25,joy:22,
 make(g){cyl(4.3,4.5,.5,'#b8412f',0,.3,0,28);cyl(4.1,4.1,.1,'#f3d9a0',0,.6,0,28);for(let i=0;i<20;i++){const a=i*PI/10;box(.5,.32,.1,i%2?'#e8b84a':'#fff2d0',Math.sin(a)*4.45,.3,Math.cos(a)*4.45,a);ball(.1,'#ffe27a',Math.sin(a)*4.3,.62,Math.cos(a)*4.3)}fence(4.8,4.8,'#d8323f');bake(g);const q=new T.Group();g.add(q);cyl(.9,.9,3.6,'#3f7fc0',0,2.4,0);for(let i=0;i<8;i++){const a=i*PI/4;box(.45,2.4,.08,'#e8d9a0',Math.sin(a)*.9,2.4,Math.cos(a)*.9,a);box(.3,1.9,.1,'#9fd4e8',Math.sin(a)*.93,2.4,Math.cos(a)*.93,a)}flag(0,6.4,0,'#3fb6e8');for(let i=0;i<12;i++){const a=i/12*2*PI,x=Math.sin(a)*3.2,z=Math.cos(a)*3.2,h=1.3+(i%3)*.3,c=pick(['#ffffff','#8a5a32','#333333','#e9d3b0']),dx=Math.cos(a),dz=-Math.sin(a);cyl(.05,.05,3.4,'#e8c25a',x,2.3,z,6);box(1,.45,.45,c,x,h,z,a);box(.5,.3,.28,c,x+dx*.65,h+.5,z+dz*.65,a);box(.3,.55,.28,c,x+dx*.45,h+.3,z+dz*.45,a);box(.45,.12,.5,'#d8323f',x,h+.28,z,a);ball(.06,'#111111',x+dx*.82,h+.57,z+dz*.82);box(.55,.5,.14,'#6a3a1a',x+dx*.45,h+.55,z+dz*.45,a);for(const k of[-.35,.35])for(const q of[-.14,.14])box(.09,.45,.09,c,x+dx*k+dz*q,h-.4,z+dz*k-dx*q,a);box(.12,.5,.12,'#6a3a1a',x-dx*.58,h-.05,z-dz*.58,a);if(i%2==0)rider(x,h+.25,z)}roof(5.2,4.7,2.2,'#d8323f','#fff2d0');bake(q);return(t,on)=>q.rotation.y+=on*.02}},
ship:{n:'Schaukelschiff',i:'⛵',c:3800,w:5,d:3,cat:'f',cap:16,dur:12,price:4,up:35,joy:30,
 make(g){for(const z of[-2,2])for(const x of[-4,4])beam(V(x,0,z),V(0,8,z),.25,'#3f7fc0');beam(V(0,8,-2.3),V(0,8,2.3),.3,'#e8b84a');box(9,.2,5,'#9a8a70',0,.1,0);fence(4.8,2.8,'#3f7fc0');for(const x of[-4,4])for(const z of[-2.1,2.1]){ball(.22,'#ffe27a',x,.5,z)}flag(0,8.2,-2,'#e8434a');flag(0,8.2,2,'#ffd23f');box(2,.35,1.2,'#8a4a26',0,.35,2.2);box(2,.18,.6,'#6e4a2c',0,.6,1.8);bake(g);const q=new T.Group();q.position.y=8;g.add(q);for(const z of[-1.1,1.1])for(const x of[-2.5,2.5])beam(V(0,0,z),V(x,-5.6,z),.09,'#dddddd');const s=new T.Shape();s.moveTo(-3.8,.9);s.quadraticCurveTo(-2.5,-1,0,-1);s.quadraticCurveTo(2.5,-1,3.8,.9);s.lineTo(-3.8,.9);put(new T.ExtrudeGeometry(s,{depth:2.2,bevelEnabled:false}),'#8a4a26',0,-6,-1.1);box(6.4,.2,2.4,'#e8b84a',0,-5.2,0);for(const z of[-1.3,1.3]){box(6.6,.14,.1,'#d8323f',0,-5.5,z);for(let x=-2.4;x<=2.4;x+=.8){put(new T.TorusGeometry(.2,.05,6,14),'#e8b84a',x,-5.9,z*.97)}}for(const d of[-1,1]){beam(V(d*3.4,-5.6,0),V(d*4.5,-3.9,0),.16,'#8a4a26');ball(.4,'#e8b84a',d*4.55,-3.7,0);box(.5,.22,.22,'#d8323f',d*4.95,-3.8,0)}for(let x=-2.2;x<=2.2;x+=1.1)for(const z of[-.6,.6])rider(x,-5,z);bake(q);let p=0;return(t,on)=>{p+=(on?1:-p*.02)*.03*(on?1:1);q.rotation.z=on?Math.sin(t*2)*.9:q.rotation.z*.96}}},
wheel:{n:'Riesenrad',i:'🎡',c:7000,w:8,d:3,cat:'f',cap:24,dur:20,price:5,up:60,joy:35,
 make(g){const cy=9.5,r=7.8;for(const x of[-4.5,4.5])for(const z of[-2.4,2.4])beam(V(x,0,z),V(0,cy,z*.6),.3,'#c23b4e');beam(V(0,cy,-2),V(0,cy,2),.5,'#e8b84a');ball(.8,'#ffd23f',0,cy,2.1,1);box(11,.2,5.4,'#9a8a70',0,.1,0);fence(5.6,2.8,'#c23b4e');box(1.4,1.6,1.2,'#fff2d0',-3,1,2);cyl(0,1.2,.7,'#c23b4e',-3,2.15,2,4,PI/4);box(.8,.5,.06,'#3fb6e8',-3,1.2,2.63);bake(g);const q=new T.Group();q.position.y=cy;g.add(q);for(const z of[-1.1,1.1]){for(const k of[r,r*.8,r*.25])put(new T.TorusGeometry(k,.13,6,48),'#f4f4f4',0,0,z);for(let i=0;i<36;i++){const a=i*PI/18;ball(.12,i%2?'#ffe27a':'#ff6ad0',Math.cos(a)*r,Math.sin(a)*r,z*1.14)}for(let i=0;i<16;i++){const a=i/16*2*PI;beam(V(0,0,z),V(Math.cos(a)*r,Math.sin(a)*r,z),.07,'#e0e0e8')}}bake(q);const cabs=[];for(let i=0;i<12;i++){const c=['#e8434a','#ffb52e','#3fb6e8','#62c462','#b36ae2'][i%5],k=new T.Group();g.add(k);box(1.3,.7,1.5,c,0,-1,0);cyl(0,1.05,.5,c,0,.05,0,4,PI/4);for(const z of[-.6,.6])for(const x of[-.55,.55])cyl(.04,.04,.6,'#ffffff',x,-.4,z,6);for(const z of[-.77,.77])box(1.32,.1,.06,'#ffffff',0,-.66,z);if(i%3!=2){rider(-.3,-.95,0);rider(.3,-.95,0)}bake(k);cabs.push(k)}let a0=0;const f=(t,on)=>{a0+=on*.006;q.rotation.z=a0;cabs.forEach((k,i)=>{const a=a0+i/12*2*PI;k.position.set(Math.cos(a)*r,cy+Math.sin(a)*r,0)})};f(0,0);return f}},
tent:{n:'Zirkuszelt',i:'🎪',c:4500,w:5,d:5,cat:'f',cap:30,dur:18,price:4,up:50,joy:26,
 make(g){cyl(4,4,2.4,'#fff2d0',0,1.2,0,16);for(let i=0;i<8;i++){const a=i*PI/4;box(.9,2.4,.15,'#3f7fc0',Math.sin(a)*3.92,1.2,Math.cos(a)*3.92,a)}roof(4.2,4.8,3.6,'#3f7fc0','#fff2d0');flag(0,6.1,0,'#e8434a');for(let i=0;i<24;i++){const a=i*PI/12;put(new T.ConeGeometry(.3,.6,3),i%2?'#d8323f':'#ffd23f',Math.sin(a)*4.6,2.15,Math.cos(a)*4.6,PI)}for(const s of[-1,1]){beam(V(s*.8,1.8,4),V(s*1.5,0,4.3),.14,'#d8323f');flag(s*1.6,0,4.6,'#ffd23f')}ball(.35,'#d8323f',-1.8,.45,4.7);box(.4,.5,.3,'#ffd23f',-1.8,1,4.7);ball(.28,'#f2c7a0',-1.8,1.5,4.7);ball(.1,'#e8434a',-1.8,1.48,4.99);cyl(0,.25,.5,'#3fb6e8',-1.8,1.95,4.7,8);box(1.6,1.8,.3,'#35200f',0,.9,3.95);box(1.6,1.8,.3,'#35200f',3.95,.9,0,PI/2);bake(g)}},
coaster:{n:'Holzachterbahn',i:'🎢',c:12000,w:12,d:11,cat:'f',cap:16,dur:16,price:8,up:110,joy:55,
 make(g){const c=new T.CatmullRomCurve3([[-8,1,-9],[0,8,-10],[9,3,-8],[11,6,-1],[9,2,7],[3,6,9],[-2,2,3],[-7,3,9],[-11,1,4],[-8,3,-1]].map(a=>V(...a)),true),N=170,side=[[],[]];for(let i=0;i<N;i++){const t=i/N,p=c.getPointAt(t),d=c.getTangentAt(t),n=V(-d.z,0,d.x).normalize(),a=p.clone().addScaledVector(n,.7),b=p.clone().addScaledVector(n,-.7);side[0].push(a);side[1].push(b);if(i%2==0)beam(a,b,.09,'#6e4a2c');if(i%4==0){for(const q of[a,b])beam(V(q.x,0,q.z),q,.12,'#c99a63');beam(V(a.x,0,a.z),b,.07,'#b3824f')}}{const p=c.getPointAt(.0);for(const x of[-1.6,1.6])for(const z of[-1.6,1.6])cyl(.12,.12,3.6,'#fff2d0',p.x+x,1.8,p.z+1.4+z,6);box(3.8,.25,3.8,'#8a6a4a',p.x,.15,p.z+1.4);cyl(0,3,1.4,'#d8323f',p.x,4.3,p.z+1.4,4,PI/4);flag(p.x,4.9,p.z+1.4,'#3fb6e8')}for(const q of side)put(new T.TubeGeometry(new T.CatmullRomCurve3(q,true),260,.15,5,true),'#d8323f');bake(g);const cars=[0,1,2,3].map(()=>{const k=new T.Group();g.add(k);box(1.3,.7,1.6,'#2f6fd0',0,.5,0);rider(-.3,.75,0);rider(.3,.75,0);box(1.35,.14,1.65,'#e8b84a',0,.86,0);box(1.1,.5,.3,'#2f6fd0',0,.75,.85);for(const x of[-.6,.6])for(const z of[-.55,.55])ball(.18,'#222222',x,.15,z);ball(.14,'#ffe27a',0,.7,1.02);bake(k);return k});let u=0;const o_={};const f=(t,on)=>{if(on){const h=c.getPointAt(u%1).y,dh=c.getPointAt((u+.02)%1).y-h;if(dh<-.7&&!o_.drop){o_.drop=1;snd('coaster',near_(g.position))}if(dh>0)o_.drop=0;u+=.0022+(8-h)*.00045}cars.forEach((k,i)=>{const s=(u-i*.026+10)%1,p=c.getPointAt(s);k.position.copy(p);k.lookAt(g.localToWorld(p.clone().add(c.getTangentAt(s))))})};f(0,0);return f}},
burger:{n:'Burgerbude',i:'🍔',c:600,w:1,d:1,cat:'b',need:'hunger',price:5,cost:2,make:g=>stall(g,'#e8434a',()=>{ball(.55,'#d99a44',0,3.35,0,.6);ball(.56,'#7a3f22',0,3.15,0,.25);ball(.55,'#d99a44',0,2.98,0,.35)})},
drink:{n:'Getränke',i:'🥤',c:450,w:1,d:1,cat:'b',need:'thirst',price:3,cost:1,make:g=>stall(g,'#3fb6e8',()=>{cyl(.4,.3,.9,'#e8434a',0,3.4,0);cyl(.04,.04,.6,'#ffffff',.15,4,0,6)})},
candy:{n:'Zuckerwatte',i:'🍭',c:400,w:1,d:1,cat:'b',need:'hunger',price:3,cost:1,make:g=>stall(g,'#b36ae2',()=>{cyl(.04,.04,.7,'#d9a860',0,3.1,0,6);ball(.45,'#ff8ac0',0,3.7,0)})},
wc:{n:'Toilette',i:'🚻',c:500,w:1,d:1,cat:'b',need:'bladder',price:1,cost:0,make(g){box(1.7,2,1.7,'#e9dcc0',0,1,0);cyl(0,1.5,.9,'#3f7a5a',0,2.45,0,4,PI/4);for(const[x,z,a]of[[.4,.87,0],[.87,.4,PI/2]])box(.6,1.3,.06,'#5a3a22',x,.65,z,a);ball(.2,'#3fb6e8',0,3.1,0);bake(g)}},
tree:{n:'Baum',i:'🌳',c:60,w:1,d:1,cat:'d',make(g){const h=.8+R()*.7;cyl(.18,.28,h*1.4,'#7a5030',0,h*.7,0,6);if(R()<.3)for(let k=0;k<3;k++)cyl(0,1.2-k*.3,1.2,pick(['#2f7a3a','#3b8a3f']),0,h*1.5+k*.7,0,8);else{const c=pick(['#4f9a32','#63ad3a','#3f8a30','#7fbf3f','#e0902e']);for(const[x,y,z,r]of[[0,0,0,1],[.5,-.2,.3,.7],[-.4,-.1,-.4,.75],[0,.6,0,.65]])put(new T.IcosahedronGeometry(r*(.7+h*.25),1),c,x,h*1.9+y,z)}bake(g)}},
flowers:{n:'Blumen',i:'🌷',c:80,w:1,d:1,cat:'d',make(g){cyl(.9,1,.3,'#7a5030',0,.15,0);for(let i=0;i<22;i++){const a=R()*7,d=R()*.75;ball(.15,pick(['#ff4f6a','#ffd23f','#ffffff','#c56bff','#ff8a2e']),Math.cos(a)*d,.42,Math.sin(a)*d)}bake(g)}},
fountain:{n:'Brunnen',i:'⛲',c:900,w:3,d:3,cat:'d',make(g){cyl(2.6,2.8,.7,'#cfc8bd',0,.35,0,24);cyl(2.3,2.3,.1,'#4fc3f0',0,.72,0,24);cyl(.3,.5,1.8,'#cfc8bd',0,1.5,0);cyl(.9,.4,.3,'#cfc8bd',0,2.4,0);bake(g);const q=new T.Group();g.add(q);for(let i=0;i<50;i++){const a=R()*7,d=R()*1.6;ball(.08,'#d8f6ff',Math.cos(a)*d,2.5+1.1*(1-d*d/2.5),Math.sin(a)*d)}bake(q);return t=>{q.rotation.y=t;q.scale.y=1+Math.sin(t*6)*.03}}},
bin:{n:'Mülleimer',i:'🗑️',c:50,w:1,d:1,cat:'d',make(g){cyl(.35,.28,.8,'#2f7a4a',.6,.4,.6);cyl(.4,.4,.12,'#e8b84a',.6,.85,.6);bake(g)}},
lamp:{n:'Laterne',i:'🏮',c:90,w:1,d:1,cat:'d',make(g){cyl(.07,.11,2.4,'#2c3038',0,1.2,0,6);ball(.26,'#fff0a0',0,2.55,0);bake(g)}},
cleaner:{n:'Reinigung einstellen',i:'🧹',c:300,cat:'p'},
raze:{n:'Abreißen',i:'🚜',c:0,w:1,d:1,cat:'x'}};
function stall(g,c,sign){box(1.7,1.1,1.7,c,0,.55,0);box(1.9,.14,1.9,'#fff2d0',0,1.16,0);for(const x of[-.8,.8])for(const z of[-.8,.8])cyl(.06,.06,1.4,'#ffffff',x,1.9,z,6);for(let i=0;i<6;i++){box(.34,.16,2.1,i%2?'#ffffff':c,-.85+i*.34,2.72,0);ball(.18,i%2?'#ffffff':c,-.85+i*.34,2.62,1.05)}sign();rider(0,1,-.2);box(1.2,.35,.08,'#fff2d0',0,.6,.89);for(let i=0;i<4;i++)ball(.11,['#ffd23f','#ff4f6a','#62c462','#ff8a2e'][i],-.5+i*.33,1.33,.65);cyl(.03,.03,.5,'#2c3038',1.15,.25,.9,5);box(.45,.7,.06,'#35200f',1.15,.75,.9);bake(g)}

// ---------- Welt ----------
const W=i=>(i-G/2)*S+S/2,TI=x=>Math.floor(x/S+G/2);
const tex=(n,fn,rep)=>{const c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;return t};
const ground=new T.Mesh(new T.BoxGeometry(G*S,2,G*S),new T.MeshStandardMaterial({map:tex(512,(g,n)=>{g.fillStyle='#5f9e3a';g.fillRect(0,0,n,n);for(let i=0;i<14000;i++){g.fillStyle=pick(['#6fb043','#528b30','#7bbb4a','#4e842e','#68a63f']);g.fillRect(R()*n,R()*n,2,4)}},5)}));ground.position.y=-1;ground.receiveShadow=true;sc.add(ground);
const cob=new T.MeshStandardMaterial({map:tex(128,(g,n)=>{g.fillStyle='#8f7a60';g.fillRect(0,0,n,n);for(let y=0;y<8;y++)for(let x=-1;x<6;x++){g.fillStyle=`hsl(34,${22+R()*14}%,${60+R()*18}%)`;g.beginPath();g.roundRect(x*22+(y%2)*10+1,y*16+1,19,13,5);g.fill()}},1)});
const tileGeo=new T.BoxGeometry(S,.12,S),GATE=[14,29];
let grid,objs,guests=[],cleaners=[],litter=[],money,fee,day,clock,speed=1,tool=null,cat='f',acc=0,now=0,goal=0,dirty=true,dist;
const inb=(i,j)=>i>=0&&j>=0&&i<G&&j<G,isPath=(i,j)=>inb(i,j)&&grid[j][i]?.k=='path';
function canPlace(k,i,j){const b=B[k];for(let y=0;y<b.d;y++)for(let x=0;x<b.w;x++)if(!inb(i+x,j+y)||grid[j+y][i+x])return false;return true}
let names=true;const labelMats={};
function label(icon,n,small){const key=n+small;if(!labelMats[key]){const c=document.createElement('canvas'),x=c.getContext('2d'),t=small?icon:icon+' '+n;x.font='bold 40px system-ui,sans-serif';c.width=x.measureText(t).width+36;c.height=64;x.fillStyle='#35200fdd';x.strokeStyle='#e8b84a';x.lineWidth=4;x.beginPath();x.roundRect(3,3,c.width-6,58,16);x.fill();x.stroke();x.fillStyle='#ffe9b0';x.font='bold 40px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,c.width/2,34);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;labelMats[key]=[new T.SpriteMaterial({map:tx,depthTest:false,sizeAttenuation:false,toneMapped:false}),c.width/64]}
 const[m,a]=labelMats[key],sp=new T.Sprite(m);sp.renderOrder=5;sp.userData.a=a;return sp}
function place(k,i,j,s){const b=B[k],o={k,i,j,q:0,riding:0,t:0,seed:s??(R()*1e6|0)+1};const g=new T.Group();g.position.set(W(i)+(b.w-1)*S/2,0,W(j)+(b.d-1)*S/2);
 if(k=='path'){const m=new T.Mesh(tileGeo,cob);m.position.y=.03;m.receiveShadow=true;g.add(m)}
 sc.add(g);if(k!='path'){g.updateMatrixWorld(true);const keep=seed;seed=o.seed;o.anim=b.make(g);seed=keep}
 if(b.cap||b.need){const l=label(b.i,b.n,!b.cap);l.position.y={wheel:19,coaster:11,ship:10,tent:8,carousel:8}[k]||5;l.visible=names;g.add(l);o.label=l}
 o.g=g;for(let y=0;y<b.d;y++)for(let x=0;x<b.w;x++)grid[j+y][i+x]=o;objs.push(o);dirty=true;return o}
function raze(o){const b=B[o.k];for(let y=0;y<b.d;y++)for(let x=0;x<b.w;x++)grid[o.j+y][o.i+x]=null;sc.remove(o.g);o.g.traverse(m=>{if(m.geometry&&m.geometry!=tileGeo)m.geometry.dispose()});objs.splice(objs.indexOf(o),1);o.gone=true;dirty=true}
// Zugang: Wegfelder neben jedem Angebot
function refresh(){dirty=false;for(const o of objs){const b=B[o.k];o.door=[];for(let x=0;x<b.w;x++)for(const y of[-1,b.d])if(isPath(o.i+x,o.j+y))o.door.push([o.i+x,o.j+y]);for(let y=0;y<b.d;y++)for(const x of[-1,b.w])if(isPath(o.i+x,o.j+y))o.door.push([o.i+x,o.j+y])}
 for(const o of objs)if(o.warn!=undefined||B[o.k].cap||B[o.k].need){const need=(B[o.k].cap||B[o.k].need)&&!o.door.length;if(need&&!o.warn){o.warn=new T.Sprite(warnMat);o.warn.scale.set(2,2,1);o.warn.position.y=B[o.k].cap?10:6;o.g.add(o.warn)}else if(!need&&o.warn){o.g.remove(o.warn);o.warn=0}}}
const warnMat=new T.SpriteMaterial({depthTest:false,map:tex(64,g=>{g.fillStyle='#ffd23f';g.beginPath();g.arc(32,32,30,0,7);g.fill();g.fillStyle='#000';g.font='bold 44px sans-serif';g.textAlign='center';g.fillText('!',32,48)},1)});
function route(si,sj,test){const prev=new Int32Array(G*G).fill(-1),s=sj*G+si;prev[s]=s;const q=[s];for(let h=0;h<q.length;h++){const c=q[h],i=c%G,j=c/G|0;if(test(i,j)){const p=[];for(let n=c;n!=s;n=prev[n])p.push([n%G,n/G|0]);return p.reverse()}for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b,n=y*G+x;if(isPath(x,y)&&prev[n]<0){prev[n]=c;q.push(n)}}}return null}

// ---------- Leute (instanziert) ----------
const MAX=260,inst=(geo,shadow,n=MAX)=>{const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.65}),n);m.castShadow=shadow;m.frustumCulled=false;m.count=0;sc.add(m);return m};
const merge=(...g)=>mergeGeometries(g.map(q=>q.index?q.toNonIndexed():q));
const leg=inst(merge(new T.CylinderGeometry(.085,.075,.46,8).translate(0,-.23,0)),true,MAX*2),shoe=inst(new T.BoxGeometry(.18,.11,.28).translate(0,-.48,.05),false,MAX*2),
body=inst(new T.CylinderGeometry(.21,.25,.55,10).translate(0,.8,0),true),hips=inst(new T.CylinderGeometry(.24,.22,.16,10).translate(0,.52,0),false),
arm=inst(new T.CylinderGeometry(.065,.055,.44,6).translate(0,-.2,0),false,MAX*2),hand=inst(new T.SphereGeometry(.075,6,5).translate(0,-.45,0),false,MAX*2),
head=inst(new T.SphereGeometry(.23,12,10).translate(0,1.31,0),true),eyes=inst(merge(new T.SphereGeometry(.035,6,4).translate(-.08,1.34,.215),new T.SphereGeometry(.035,6,4).translate(.08,1.34,.215)),false),
hair=inst(new T.SphereGeometry(.248,10,8,0,7,0,1.35).rotateX(-.3).translate(0,1.33,-.01),false),cap=inst(merge(new T.SphereGeometry(.255,10,6,0,7,0,1.2).translate(0,1.37,0),new T.BoxGeometry(.26,.05,.22).translate(0,1.46,.27)),false),
pony=inst(new T.SphereGeometry(.14,8,6).scale(1,1.7,.9).translate(0,1.17,-.25),false),pack=inst(new T.BoxGeometry(.32,.36,.17).translate(0,.83,-.29),false),
balloon=inst(new T.SphereGeometry(.28,10,8).scale(1,1.2,1).translate(.45,2.35,0),true),string=inst(new T.CylinderGeometry(.01,.01,1.3,4).translate(.42,1.5,0),false),
trash=inst(new T.BoxGeometry(.3,.1,.25),false),mood=inst(new T.OctahedronGeometry(.18).translate(0,2.05,0),false);
const person=(c,o)=>({x:W(GATE[0])+R()-.5,z:W(GATE[1])+1,path:[],i:GATE[0],j:GATE[1],c,skin:pick(['#f2c7a0','#d99c72','#a8704a']),hc:pick(['#3a2414','#d8a83f','#111111','#8a3a18']),kid:R()<.25?.75:1,pants:pick(['#2c2c3a','#3a5a8a','#6a5240','#444444','#7a2f3a']),style:R()*3|0,capc:pick(['#e8434a','#2f6fd0','#ffd23f','#ffffff']),pack:R()<.3?pick(['#8a5a32','#2f7a4a','#c23b4e','#333333']):null,rot:0,off:[R()*1.1-.55,R()*1.1-.55],...o});
function newGuest(){guests.push(person(pick(['#e8434a','#3fb6e8','#62c462','#ffb52e','#b36ae2','#ffffff','#ff7ab8','#2c3e6a']),{happy:70,hunger:R()*40,thirst:R()*40,bladder:R()*20,cash:30+R()*60,stay:90+R()*150,bal:R()<.15?pick(['#ff3f5f','#ffd23f','#3fd0ff','#8aff5a']):null,state:'walk',last:null}));money+=fee;tone(900,.04,.015)}
function walk(p,dt,sp){if(!p.path.length)return true;const[i,j]=p.path[0],x=W(i)+p.off[0],z=W(j)+p.off[1],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),s=sp*dt;p.rot=Math.atan2(dx,dz);if(d<=s){p.x=x;p.z=z;p.i=i;p.j=j;p.path.shift()}else{p.x+=dx/d*s;p.z+=dz/d*s}return false}
function decide(p){const go=(o)=>{const r=route(p.i,p.j,(i,j)=>o.door.some(d=>d[0]==i&&d[1]==j));if(r){p.path=r;p.target=o;p.state='go';return true}};
 if(p.stay<0||p.happy<12){const r=route(p.i,p.j,(i,j)=>i==GATE[0]&&j==GATE[1]);p.path=r||[];p.state='leave';return}
 for(const need of['bladder','thirst','hunger'])if(p[need]>60){const l=objs.filter(o=>B[o.k].need==need&&o.door.length&&p.cash>=B[o.k].price);if(l.length&&go(pick(l)))return;p.happy-=6}
 const rides=objs.filter(o=>B[o.k].cap&&o.door.length&&o!=p.last&&p.cash>=B[o.k].price&&o.q<B[o.k].cap*1.5);
 if(rides.length&&R()<.8&&go(pick(rides)))return;
 // bummeln
 let i=p.i,j=p.j,path=[],pi=-1,pj=-1;for(let n=0;n<4+R()*6;n++){const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[i+a,j+b]).filter(([x,y])=>isPath(x,y));if(!nb.length)break;const f=nb.filter(([x,y])=>x!=pi||y!=pj);pi=i;pj=j;[i,j]=pick(f.length?f:nb);path.push([i,j])}p.path=path;p.state='walk'}
const near=(i,j,k,r)=>objs.filter(o=>o.k==k&&Math.abs(o.i-i)<=r&&Math.abs(o.j-j)<=r).length;
function stepGuest(p,dt){p.stay-=dt;p.hunger+=dt*.55;p.thirst+=dt*.8;p.bladder+=dt*.35;
 if(p.state=='ride'){p.wait-=dt;return}
 if(p.state=='queue'){const o=p.target,b=B[o.k];p.wait+=dt;if(o.gone){p.state='walk';o.q=0}else if(p.wait>50){o.q--;p.happy-=15;p.state='walk';p.last=o}return}
 if(!walk(p,dt,2.2))return;
 if(p.state=='leave'){p.dead=true;return}
 if(litter.some(l=>l.i==p.i&&l.j==p.j))p.happy-=4;
 p.happy=Math.min(100,p.happy+(near(p.i,p.j,'flowers',2)+near(p.i,p.j,'tree',2)*.4+near(p.i,p.j,'fountain',3)*3+near(p.i,p.j,'lamp',2)*.3)*.25);
 const o=p.target;if(p.state=='go'&&o&&!o.gone){const b=B[o.k];
  if(b.cap){p.state='queue';p.wait=0;o.q++;p.last=o;return}p.target=null;
  p.cash-=b.price;money+=b.price-b.cost;p[b.need]=0;p.happy=Math.min(100,p.happy+8);if(b.need=='hunger')p.thirst+=15;if(b.need=='thirst')p.bladder+=20;
  if(b.need!='bladder'&&R()<.55&&!near(p.i,p.j,'bin',3))litter.push({i:p.i,j:p.j,x:p.x+R()-.5,z:p.z+R()-.5})}
 decide(p)}
function stepRide(o,dt){const b=B[o.k];if(!b.cap)return;if(o.riding){o.t-=dt;if(o.t<=0){o.riding=0;for(const p of guests)if(p.state=='ride'&&p.target==o){p.state='walk';p.target=null;p.happy=Math.min(100,p.happy+b.joy);p.path=[];p.yay=now+1.5+R()}snd('cheer',near_(o.g.position))}}
 else if(o.q>0&&o.door.length){o.t+=dt;if(o.q>=b.cap*.4||o.t>6){const l=guests.filter(p=>p.state=='queue'&&p.target==o).slice(0,b.cap);if(!l.length){o.q=0;return}for(const p of l){p.state='ride';p.cash-=b.price;money+=b.price}o.q-=l.length;o.riding=l.length;o.t=b.dur;if(o.k!='coaster')snd(o.k=='ship'?'coaster':'cheer',near_(o.g.position)*.6)}}else o.t=0}
function step(dt){if(dirty)refresh();clock+=dt;
 if(clock>60){clock=0;day++;const cost=objs.reduce((s,o)=>s+(B[o.k].up||0),0)+cleaners.length*60;money-=cost;toast(`Tag ${day}: Unterhalt −${cost} €`);save()}
 const appeal=objs.reduce((s,o)=>s+(B[o.k].joy||0),0)+Math.min(60,objs.filter(o=>B[o.k].cat=='d').length),want=Math.min(MAX-20,(appeal*1.3)*Math.max(0,1.6-fee/(8+appeal/8))*(.4+happiness()/150));
 acc+=dt*(guests.length<want?1.6:.04);if(acc>1&&guests.length<MAX-10){acc=0;newGuest()}
 for(const o of objs)stepRide(o,dt);for(const p of guests)stepGuest(p,dt);guests=guests.filter(p=>!p.dead);
 for(const c of cleaners)if(walk(c,dt,2.6)){const k=litter.findIndex(l=>l.i==c.i&&l.j==c.j);if(k>=0)litter.splice(k,1);const r=litter.length&&route(c.i,c.j,(i,j)=>litter.some(l=>l.i==i&&l.j==j));if(r)c.path=r;else{const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[c.i+a,c.j+b]).filter(([x,y])=>isPath(x,y));if(nb.length)c.path=[pick(nb)]}}
 const gl=GOALS[goal];if(gl&&guests.length>=gl[0]&&happiness()>=gl[1]){goal++;money+=gl[2];toast(`🏆 Ziel erreicht! +${gl[2]} €`);[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.25,.08),i*130))}}
const GOALS=[[40,60,3000],[90,65,6000],[150,70,10000],[220,75,20000]];
const happiness=()=>guests.length?Math.round(guests.reduce((s,p)=>s+Math.max(0,p.happy),0)/guests.length):70;
const D=new T.Object3D(),col=new T.Color(),M4=new T.Matrix4(),L4=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),P3=V(0,0,0),ONE=V(1,1,1);
function drawPeople(t){const list=[...guests.filter(p=>p.state!='ride'),...cleaners],n={};
 const add=(m,c,mat)=>{const i=n[m.id]||0;m.setMatrixAt(i,mat);m.setColorAt(i,col.set(c));n[m.id]=i+1};
 let k=0;for(const p of list){const moving=p.path.length&&p.state!='queue',ph=t*9+(k++)*1.7,yay=p.yay>now,sw=moving?Math.sin(ph)*.65:0;
  D.position.set(p.x,.09+(yay?Math.abs(Math.sin(t*10+k))*.35:moving?Math.abs(Math.cos(ph))*.06:0),p.z);D.rotation.set(0,p.rot,0);D.scale.setScalar(p.kid*1.35);D.updateMatrix();
  const limb=(x,y,rx,rz)=>{Q.setFromEuler(E.set(rx,0,rz));L4.compose(P3.set(x,y,0),Q,ONE);return M4.multiplyMatrices(D.matrix,L4)};
  for(const s of[-1,1]){const m=limb(s*.11,.55,sw*s,0);add(leg,p.pants,m);add(shoe,'#1c1612',m);const a=limb(s*.27,1.04,yay?0:-sw*s,yay?s*(2.5+Math.sin(t*14+k)*.3):s*.14);add(arm,p.c,a);add(hand,p.skin,a)}
  add(body,p.c,D.matrix);add(hips,p.pants,D.matrix);add(head,p.skin,D.matrix);add(eyes,'#15100c',D.matrix);
  if(p.style==1)add(cap,p.capc,D.matrix);else add(hair,p.hc,D.matrix);if(p.style==2)add(pony,p.hc,D.matrix);if(p.pack)add(pack,p.pack,D.matrix);
  if(p.bal){add(balloon,p.bal,D.matrix);add(string,'#eeeeee',D.matrix)}if(p.happy<35)add(mood,'#ff2a2a',D.matrix)}
 litter.slice(0,MAX).forEach((l,i)=>{D.position.set(l.x,.13,l.z);D.rotation.set(0,i,0);D.scale.setScalar(1);D.updateMatrix();add(trash,i%2?'#f4f0e0':'#c8874a',D.matrix)});
 for(const m of[leg,shoe,body,hips,arm,hand,head,eyes,hair,cap,pony,pack,balloon,string,trash,mood]){m.count=n[m.id]||0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
// Eingangstor
{const g=new T.Group();g.position.set(W(GATE[0]),0,G*S/2-.4);sc.add(g);for(const x of[-3,3]){cyl(1,1.2,4.5,'#e9dcc0',x,2.25,0);cyl(0,1.5,2.2,'#3f7fc0',x,5.6,0);cyl(.04,.04,1.2,'#ffffff',x,7.2,0,6);box(.8,.45,.06,'#e8434a',x+.4,7.5,0)}box(4.4,1.3,.6,'#7a2233',0,4,0);bake(g);const m=new T.Mesh(new T.PlaneGeometry(4.2,.9),new T.MeshBasicMaterial({toneMapped:false,map:tex(512,(c,n)=>{c.fillStyle='#7a2233';c.fillRect(0,0,n,n);c.fillStyle='#ffe9a8';c.save();c.scale(1,4.6);c.font='bold 64px Georgia';c.textAlign='center';c.fillText('RUMMELREICH',256,77);c.restore()},1)}));m.position.set(0,4,.32);g.add(m)}
// Zaun
{for(let v=-G;v<=G;v+=1.5){for(const[x,z]of[[v,-G],[v,G],[-G,v],[G,v]])if(!(z==G&&Math.abs(x-W(GATE[0]))<4))box(.18,.9,.18,'#fff2d0',x,.45,z)}bake(sc)}
// ---------- Speichern ----------
function save(){localStorage.rummel=JSON.stringify({money,fee,day,goal,c:cleaners.length,o:objs.map(o=>[o.k,o.i,o.j,o.seed])})}
function init(fresh){for(const o of[...(objs||[])])raze(o);grid=Array.from({length:G},()=>Array(G).fill(null));objs=[];guests=[];cleaners=[];litter=[];clock=0;
 const d=!fresh&&localStorage.rummel&&JSON.parse(localStorage.rummel);
 if(d){({money,fee,day,goal}=d);for(const[k,i,j,s]of d.o)if(B[k]&&canPlace(k,i,j))place(k,i,j,s);for(let n=0;n<d.c;n++)cleaners.push(cleanerNew())}
 else{money=15000;fee=8;day=1;goal=0;for(let j=16;j<G;j++)place('path',GATE[0],j);for(let i=6;i<25;i++)if(i!=GATE[0])place('path',i,22);place('carousel',8,17);place('burger',16,21);place('drink',12,21);place('wc',18,21);for(let n=0;n<150;n++){const i=R()*G|0,j=R()*G|0;if((i<4||i>26||j<4||j>25)&&canPlace('tree',i,j)&&Math.abs(i-GATE[0])>2)place('tree',i,j)}}
 refresh()}
const cleanerNew=()=>person('#ffee00',{style:1,capc:'#1f6f4a',pants:'#1f6f4a',pack:null,kid:1.15,bal:null,happy:100,state:'clean'});
// ---------- Bedienung ----------
let ac,mb=0;function tone(f,d,v=.05){if(!ac||!sound)return;const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime;o.type='triangle';o.frequency.value=f;a.gain.setValueAtTime(v,n);a.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(a).connect(ac.destination);o.start(n);o.stop(n+d)}
let sound=true,crowd;const bufs={},last_={};
const near_=p=>Math.max(.15,1-Math.hypot(p.x-look.x,p.z-look.z)/45)*Math.min(1,20/zoom);
function audio(){if(ac)return;ac=new AudioContext();for(const[k,u]of Object.entries({crowd:sCrowd,coaster:sCoaster,cheer:sCheer}))fetch(u).then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>{bufs[k]=b;if(k=='crowd'){const s=ac.createBufferSource();s.buffer=b;s.loop=true;crowd=ac.createGain();crowd.gain.value=0;s.connect(crowd).connect(ac.destination);s.start()}}).catch(()=>{})}
function snd(k,v){if(!ac||!sound||!speed||!bufs[k]||ac.currentTime-(last_[k]??-9)<2.5)return;last_[k]=ac.currentTime;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=bufs[k];s.playbackRate.value=.92+Math.random()*.16;g.gain.value=v*.8;s.connect(g).connect(ac.destination);s.start()}
setInterval(()=>{if(crowd)crowd.gain.setTargetAtTime(sound&&speed&&!document.hidden?Math.min(.7,guests.length/90)*Math.min(1,22/zoom):0,ac.currentTime,.5);const m=[523,0,659,784,659,0,523,0,587,0,698,880,698,0,587,0,494,0,587,784,587,0,494,0,523,659,784,1046,784,0,0,0][mb++%32];if(m&&speed&&objs.some(o=>o.k=='carousel'))tone(m,.3,.012)},220);
addEventListener('pointerdown',()=>{audio();ac.resume()});
let tt;function toast(s){const e=$('toast');e.textContent=s;e.style.opacity=1;clearTimeout(tt);tt=setTimeout(()=>e.style.opacity=0,2500)}
const btn=(p,h,f,on)=>{const e=document.createElement('button');e.innerHTML=h;if(on)e.className='on';e.onclick=()=>{audio();f()};p.append(e);return e};
let open=null;
function ui(){const c=$('cats'),it=$('items');c.innerHTML='';it.innerHTML='';it.className='';
 for(const[k,n]of[['f','🎢 Fahrten'],['b','🍔 Buden'],['d','🌳 Deko'],['w','🛤️ Wege'],['p','👷 Personal'],['x','🚜 Abriss']])btn(c,n,()=>{if(k=='x'){open=null;tool=tool=='raze'?null:'raze'}else{open=open==k?null:k;tool=null}ui()},open==k||(k=='x'&&tool=='raze'));
 if(open){it.className='pop';for(const[k,b]of Object.entries(B))if(b.cat==open)btn(it,`<b>${b.i}</b>${b.n}<small>${b.c} €</small>`,()=>{if(k=='cleaner'){if(money<b.c)return toast('Nicht genug Geld');money-=b.c;cleaners.push(cleanerNew());toast(`${cleaners.length} Reinigungskraft/-kräfte (60 €/Tag)`);open=null;return ui()}tool=k;open=null;ui()});btn(it,'✖',()=>{open=null;ui()}).className='x'}
 else if(tool){const b=B[tool];btn(it,`${b.i} ${b.n} · ✖ Fertig`,()=>{tool=null;ui()},true)}
 ghost.visible=false}
function top_(){$('stats').innerHTML=`<span>💰 ${Math.round(money).toLocaleString('de')} €</span><span>👥 ${guests.length}</span><span>😊 ${happiness()} %</span><span>📅 ${day}</span>`;const g=GOALS[goal];$('goal').textContent=g?`🎯 ${g[0]} Besucher und ${g[1]} % Zufriedenheit`:'🏆 Alle Ziele erreicht';$('fee').textContent=`Eintritt ${fee} €`}
const ghost=new T.Mesh(new T.BoxGeometry(1,.4,1),new T.MeshBasicMaterial({transparent:true,opacity:.45,depthTest:false}));ghost.visible=false;sc.add(ghost);
const ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0);
function ground_(x,y){ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,-y/innerHeight*2+1),cam);return ray.ray.intersectPlane(plane,V(0,0,0))}
function cell(x,y){const p=ground_(x,y),b=B[tool]||{w:1,d:1};return[Math.round(p.x/S+G/2-b.w/2),Math.round(p.z/S+G/2-b.d/2)]}
function hit_(x,y){const[i,j]=cell(x,y);const found=ray.intersectObjects(objs.map(o=>o.g),true).find(h=>h.object.isMesh);if(found){let n=found.object;while(n){const o=objs.find(o=>o.g==n);if(o&&o.k!='path')return o;n=n.parent}}return grid[j]?.[i]}
function hover(x,y){if(!tool){ghost.visible=false;return}let[i,j]=cell(x,y),b=B[tool],w=b.w||1,d=b.d||1;if(tool=='raze'){const o=hit_(x,y);if(o){i=o.i;j=o.j;w=B[o.k].w;d=B[o.k].d}}ghost.visible=true;ghost.scale.set(w*S,1,d*S);ghost.position.set(W(i)+(w-1)*S/2,.3,W(j)+(d-1)*S/2);ghost.material.color.set(tool=='raze'?'#ff8030':canPlace(tool,i,j)&&money>=b.c?'#40ff60':'#ff3030')}
function act(x,y,quiet){const[i,j]=cell(x,y);if(tool=='raze'){const o=hit_(x,y);if(o){money+=B[o.k].c*.4|0;raze(o);tone(120,.2);save();toast(`${B[o.k].n} abgerissen (+${B[o.k].c*.4|0} €)`)}return}
 const b=B[tool];if(!canPlace(tool,i,j))return quiet||toast('Hier ist kein Platz');if(money<b.c)return quiet||toast('Nicht genug Geld');money-=b.c;place(tool,i,j);tone(440,.08);tone(660,.1);save()}
const setZoom=z=>{zoom=Math.min(40,Math.max(6,z));view()},turn=d=>angT+=d*PI/4;
$('rl').onclick=()=>turn(-1);$('rr').onclick=()=>turn(1);$('zi').onclick=()=>setZoom(zoom/1.25);$('zo').onclick=()=>setZoom(zoom*1.25);
$('lbl').onclick=()=>{names=!names;for(const o of objs)if(o.label)o.label.visible=names;$('lbl').classList.toggle('on',names)};
let twist=null;const P=new Map;let moved=0,pinch=0;const cv=rn.domElement;
cv.onpointerdown=e=>{if(open){open=null;ui()}cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);moved=0;pinch=0;twist=null};
cv.onpointermove=e=>{const o=P.get(e.pointerId);if(!o){hover(e.clientX,e.clientY);return}const n=[e.clientX,e.clientY];
 if(P.size==2){const q=[...P].find(([k])=>k!=e.pointerId)[1],d=Math.hypot(n[0]-q[0],n[1]-q[1]);if(pinch)zoom=Math.min(40,Math.max(8,zoom*pinch/d));pinch=d;const a=Math.atan2(e.pointerId<[...P.keys()].find(k=>k!=e.pointerId)?q[1]-n[1]:n[1]-q[1],e.pointerId<[...P.keys()].find(k=>k!=e.pointerId)?q[0]-n[0]:n[0]-q[0]);if(twist!=null){const da=Math.atan2(Math.sin(a-twist),Math.cos(a-twist));ang=angT=ang+da}twist=a;moved=99;view()}
 else{moved+=Math.abs(n[0]-o[0])+Math.abs(n[1]-o[1]);if(e.buttons==2){ang=angT=ang-(n[0]-o[0])*.008;view()}else if((tool=='path'||tool=='raze')&&e.pointerType=='mouse'&&e.buttons==1){hover(...n);act(n[0],n[1],true)}else if(moved>8){const a=ground_(...o),b=ground_(...n);look.sub(b.sub(a));look.x=Math.max(-28,Math.min(28,look.x));look.z=Math.max(-28,Math.min(28,look.z));view()}}P.set(e.pointerId,n)};
cv.onpointerup=e=>{P.delete(e.pointerId);if(e.button==2)return;if(moved<=8&&!pinch&&tool){act(e.clientX,e.clientY);hover(e.clientX,e.clientY)}};cv.onpointercancel=e=>P.delete(e.pointerId);cv.oncontextmenu=e=>e.preventDefault();
cv.onwheel=e=>setZoom(zoom*(e.deltaY>0?1.1:.9));
onkeydown=e=>{if(e.key=='Escape'){tool=null;open=null;ui()}const k=e.key.toLowerCase();if(k=='q')turn(-1);if(k=='e')turn(1);if(k=='+')setZoom(zoom/1.2);if(k=='-')setZoom(zoom*1.2)};onresize=view;
for(const[id,f]of[['minus',()=>fee=Math.max(0,fee-1)],['plus',()=>fee=Math.min(40,fee+1)],['spd',()=>{speed=speed==1?3:speed==3?0:1;$('spd').textContent=speed==0?'⏸':speed+'×'}],['snd',()=>{sound=!sound;$('snd').textContent=sound?'🔊':'🔇'}],['new',()=>{if(confirm('Neuen Park beginnen?')){localStorage.removeItem('rummel');init(true)}}]])$(id).onclick=()=>{audio();f();top_()};
init();view();ui();top_();
let last=0,ut=0;rn.setAnimationLoop(ms=>{const dt=Math.min(.05,(ms-last)/1000||0);last=ms;for(let n=0;n<speed;n++)step(dt);now+=dt*speed;
 for(const o of objs)if(o.anim)o.anim(now,speed&&(B[o.k].cap?o.riding?speed:0:speed));if(Math.abs(angT-ang)>.002){ang+=(angT-ang)*Math.min(1,dt*8);view()}
 for(const o of objs)if(o.label){const h=zoom*(innerWidth<700?.09:.072);o.label.scale.set(h*o.label.userData.a,h,1)}drawPeople(now);if((ut+=dt)>.3){ut=0;top_()}rn.render(sc,cam)});
window.RR={step,sim(n){for(let i=0;i<n;i++)step(.05);top_()},state:()=>({money,guests:guests.length,happy:happiness(),goal,day,litter:litter.length,objs:objs.length}),set(t){tool=t},place,zoom(z){zoom=z;view()},turn,screen(k){const o=objs.find(o=>o.k==k),v=o.g.position.clone().setY(k=='carousel'?5:.5).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},look(x,z){look.set(x,0,z);view()}};
