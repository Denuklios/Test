const V=window.TYP|0,T=THREE,W=1920,H=1280,R=new T.WebGLRenderer({preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;document.body.append(R.domElement);
let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,IMG={};
function canvasTex(f,n=1024){const v=document.createElement('canvas');v.width=v.height=n;f(v.getContext('2d'),n);const t=new T.CanvasTexture(v);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=16;return t}
function paint(base,camo){return canvasTex((x,n)=>{x.fillStyle=base;x.fillRect(0,0,n,n);x.globalCompositeOperation='multiply';x.filter='grayscale(1) brightness(2.5)';x.drawImage(IMG.metal,0,0,n,n);x.filter='none';x.globalCompositeOperation='source-over';
 if(camo)for(const c of['#3b2f1fdd','#1c2014dd','#8a7a4ecc'])for(let i=0;i<11;i++){let a=rnd()*n,b=rnd()*n;x.fillStyle=c;x.beginPath();for(let j=0;j<14;j++){x.ellipse(a,b,20+rnd()*50,14+rnd()*34,rnd()*3,0,7);a+=rnd()*70-35;b+=rnd()*50-25}x.fill()}
 for(let i=0;i<9000;i++){x.fillStyle=rnd()<.5?'#0003':'#fff1';x.fillRect(rnd()*n,rnd()*n,1+rnd()*2,1+rnd()*2)}
 for(let i=0;i<260;i++){x.strokeStyle=rnd()<.6?'#c9c6b255':'#5a331866';x.lineWidth=rnd()*1.6+.4;const a=rnd()*n,b=rnd()*n;x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd()*34-17,b+rnd()*14-7);x.stroke()}
 for(let i=0;i<150;i++){const a=rnd()*n,b=rnd()*n,l=20+rnd()*110,g=x.createLinearGradient(0,b,0,b+l);g.addColorStop(0,rnd()<.5?'#3a1f0a66':'#0004');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(a,b,1+rnd()*4,l)}})}
const mats={};function mat(k){if(mats[k])return mats[k];const o={green:{map:paint(['#66703f','#a8915c','#565c52','#8f7d52','#5b6a44'][V],V!=2),roughness:.62,metalness:.25},plain:{map:paint(['#5c6439','#93804f','#4a5048','#7d6d47','#50603c'][V]),roughness:.6,metalness:.25},steel:{map:paint('#55534e'),roughness:.42,metalness:.75},track:{map:paint('#3d352c'),roughness:.58,metalness:.6},rubber:{color:0x17181a,roughness:.92},glass:{color:0x2a5a70,roughness:.08,metalness:.9},wood:{map:paint('#8a6a40'),roughness:.8},canvas:{map:paint('#8d8258'),roughness:1},red:{color:0x8a1d12,roughness:.3},lamp:{color:0xfff2c0,emissive:0x665522},white:{color:0xd8d6c8,roughness:.6}}[k];if(o.map&&k!='rubber')o.bumpMap=o.map,o.bumpScale=1.1;return mats[k]=new T.MeshStandardMaterial(o)}
const S=new T.Scene();S.background=new T.Color(0x000000);
function add(g,geo,k,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,mat(k));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;g.add(m);return m}
// UV nach Weltmass (gleichmaessige Lackstruktur)
function uv(geo,s=.28){geo=geo.index?geo.toNonIndexed():geo;geo.computeVertexNormals();const p=geo.attributes.position,n=geo.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));u[2*i]=(a>b&&a>c?p.getZ(i):p.getX(i))*s;u[2*i+1]=(b>a&&b>c?p.getZ(i):p.getY(i))*s}geo.setAttribute('uv',new T.BufferAttribute(u,2));return geo}
function solid(pts,w,b=.05){const s=new T.Shape(pts.map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,bevelOffset:-b,curveSegments:32});g.translate(0,0,-w/2+b);return uv(g)}
const bx=(w,h,d,b=.025)=>{const g=solid([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],d,Math.min(b,w/3,h/3,d/3));return g},cy=(r,l,n=32,r2=r)=>uv(new T.CylinderGeometry(r,r2,l,n)),sp=r=>uv(new T.SphereGeometry(r,12,8,0,7,0,1.6)),tor=(r,t,a=6.3)=>uv(new T.TorusGeometry(r,t,8,48,a));
const tube=(g,pts,r,k)=>add(g,uv(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),80,r,8)),k);
const bolt=(g,x,y,z,r=.03,ax='y',k='plain')=>add(g,cy(r,r*1.2,6),k,x,y,z,ax=='z'?Math.PI/2:0,0,ax=='x'?Math.PI/2:0);
const P=new T.Group();S.add(P);
// ---- Laufwerk ----
if(V==1){// Radfahrgestell
 for(const s of[-1,1]){for(const x of[-2.45,-1.1,.8,2.2]){const z=s*1.55;add(P,tor(.47,.2),'rubber',x,.68,z);add(P,cy(.42,.3),'plain',x,.68,z,Math.PI/2);add(P,cy(.17,.46,8),'steel',x,.68,z,Math.PI/2);for(let i=0;i<8;i++)bolt(P,x+Math.cos(i*.785)*.29,.68+Math.sin(i*.785)*.29,z+s*.17,.04,'z','steel');
   for(let i=0;i<30;i++){const a=i*.2094;add(P,bx(.09,.07,.3,.015),'rubber',x+Math.cos(a)*.66,.68+Math.sin(a)*.66,z,0,0,a)}
   add(P,solid([[-.82,1.12],[-.6,1.42],[.6,1.42],[.82,1.12],[.72,1.1],[.54,1.34],[-.54,1.34],[-.72,1.1]],.62,.02),'green',x,.0,z)}
  add(P,bx(1.1,.36,.5),'green',-.15,.92,s*1.42);add(P,bx(.9,.07,.55),'steel',-.15,.66,s*1.45)}}
else for(const s of[-1,1]){const z=s*1.55;
 // Ketten: einzelne Glieder entlang der Umlaufbahn
 const path=[[-2.55,.12],[2.35,.12],[2.95,.3],[3.22,.72],[3.05,1.08],[2.6,1.16],[1,1.08],[-.8,1.1],[-2.6,1.14],[-3.15,1.02],[-3.3,.66],[-3.05,.28]],cv=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(p[0],p[1],0)),true,'catmullrom',.25),N=Math.floor(cv.getLength()/.17);
 for(let i=0;i<N;i++){const q=cv.getPointAt(i/N),t=cv.getTangentAt(i/N),g=new T.Group();g.position.set(q.x,q.y,z);g.rotation.z=Math.atan2(t.y,t.x);P.add(g);
  add(g,bx(.14,.07,.78),'track');add(g,bx(.05,.05,.74,.012),'track',.01,-.055,0);for(const k of[-.24,.24])add(g,bx(.1,.04,.2,.01),'steel',0,-.05,k);add(g,bx(.07,.1,.07,.015),'track',0,.08,0);for(const k of[-.4,.4])add(g,cy(.035,.07,8),'steel',.085,0,k,Math.PI/2)}
 const wheel=(x,y,r,spokes)=>{for(const d of[-.17,.17]){add(P,tor(r-.07,.07),'rubber',x,y,z+d);add(P,cy(r-.11,.11),'plain',x,y,z+d,Math.PI/2)}const f=z+s*.235;add(P,tor(r*.55,.035),'plain',x,y,f);add(P,cy(r*.3,.14),'green',x,y,f,Math.PI/2);add(P,cy(r*.13,.2,6),'steel',x,y,f+s*.04,Math.PI/2);
  for(let i=0;i<spokes;i++){const a=i/spokes*6.283;bolt(P,x+Math.cos(a)*r*.41,y+Math.sin(a)*r*.41,f,.032,'z','steel');add(P,cy(r*.09,.03,16),'rubber',x+Math.cos(a+.4)*r*.62,y+Math.sin(a+.4)*r*.62,z+s*.228,Math.PI/2)}};
 for(let i=0;i<6;i++){const x=-2.05+i*.81;wheel(x,.55,.39,8);add(P,bx(.55,.11,.1),'steel',x+.2,.72,z-s*.3,0,0,-.55)}
 for(const[x,y,r]of[[2.72,.7,.36],[-2.8,.7,.36]]){wheel(x,y,r,6);for(let i=0;i<18;i++){const a=i/18*6.283;add(P,bx(.09,.06,.1,.012),'steel',x+Math.cos(a)*r,y+Math.sin(a)*r,z+s*.2,0,0,a)}}
 for(const x of[-1.3,.2,1.7])add(P,cy(.11,.5,20),'steel',x,.99,z,Math.PI/2);
 // Kettenblech und Schuerzen
 add(P,solid([[-3.3,1.26],[3.0,1.26],[3.38,1.02],[3.42,1.08],[3.04,1.35],[-3.3,1.35]],.95),'green',0,0,z+s*.02);
 for(let i=0;i<5;i++){const x=-2.35+i*1.08;add(P,bx(1.04,.46,.06),'green',x,1.03,z+s*.49,s*.02*(rnd()-.5)*6,0,(rnd()-.5)*.025);for(const a of[-.42,0,.42])bolt(P,x+a,1.2,z+s*.53,.035,'z')}
}
// ---- Wanne ----
add(P,solid([[-2.95,.55],[2.35,.55],[3.05,1.1],[2.95,1.3],[-3.1,1.3],[-3.2,.9]],2.2),'plain');
add(P,solid([[-3.12,1.34],[3.1,1.34],[1.85,1.88],[-2.85,1.88],[-3.12,1.66]],2.75,.07),'green');
// Bugplatte: Ersatzkettenglieder, Fahrerluke, Scheinwerfer, Oesen
const sl=Math.atan2(.54,-1.25)-Math.PI;
for(let i=0;i<7;i++){const z=-.66+i*.22;add(P,bx(.42,.07,.18),'track',2.62,1.6,z,0,0,sl);add(P,bx(.08,.08,.1),'steel',2.66,1.66,z,0,0,sl)}
add(P,cy(.34,.06),'plain',2.02,1.83,.55,0,0,sl);add(P,tor(.34,.025),'steel',2.02,1.845,.55,Math.PI/2,sl);for(const a of[-.2,0,.2]){add(P,bx(.12,.11,.17),'plain',1.78,1.93,.55+a*1.5);add(P,bx(.015,.055,.13),'glass',1.845,1.94,.55+a*1.5)}
for(const s of[-1,1]){const z=s*1.05;add(P,cy(.13,.2),'green',2.82,1.6,z,0,0,Math.PI/2);add(P,cy(.105,.02),'lamp',2.93,1.6,z,0,0,Math.PI/2);tube(P,[[2.8,1.47,z-.2],[3.04,1.62,z-.2],[2.86,1.8,z-.1],[2.8,1.8,z+.14],[3.0,1.5,z+.2]],.022,'steel');
 add(P,tor(.11,.038),'steel',3.12,1.14,s*.82,0,0,0);add(P,tor(.11,.038),'steel',-3.24,1.1,s*.82)}
add(P,sp(.19),'green',2.42,1.66,-.55,0,0,-1.1);add(P,cy(.035,.55,12),'steel',2.78,1.72,-.55,0,0,-1.35);
// Werkzeug, Seil, Kanister, Kisten
for(const s of[-1,1]){tube(P,[[2.3,1.45,s*1.62],[1,1.43,s*1.72],[-.8,1.44,s*1.66],[-2,1.43,s*1.74],[-2.9,1.45,s*1.6]],.035,'steel');add(P,tor(.09,.033),'steel',2.34,1.45,s*1.62,Math.PI/2)}
add(P,cy(.035,1.5,12),'wood',.3,1.44,1.55,0,0,Math.PI/2);add(P,bx(.34,.05,.26),'steel',1.2,1.42,1.55);add(P,cy(.035,1.2,12),'wood',-1.3,1.44,1.52,0,0,Math.PI/2);add(P,bx(.16,.09,.34),'steel',-1.92,1.45,1.52);
for(const x of[-.4,.7,-.9,-1.7])add(P,tor(.06,.015),'steel',x,1.44,1.55,0,Math.PI/2);
for(let i=0;i<3;i++){const x=-2.55+i*.34;add(P,bx(.27,.46,.2),'plain',x,1.6,-1.55);add(P,cy(.05,.07,10),'steel',x,1.86,-1.55);add(P,bx(.29,.04,.22),'track',x,1.66,-1.55)}
add(P,bx(.9,.34,.42),'green',-.5,1.55,-1.55);for(const x of[-.8,-.2])add(P,bx(.07,.36,.44),'steel',x,1.55,-1.55);
// Motordeck: Gitter, Luefter, Auspuff
for(let i=0;i<13;i++)for(const s of[-.6,.6])add(P,bx(.055,.05,.85,.012),'steel',-2.7+i*.085,1.9,s);
for(const s of[-.6,.6]){add(P,tor(.3,.035),'steel',-1.35,1.9,s,Math.PI/2);add(P,cy(.28,.03),'rubber',-1.35,1.89,s);for(let i=0;i<8;i++)add(P,bx(.54,.025,.03,.008),'steel',-1.35,1.92,s,0,i*Math.PI/8)}
for(const s of[-.62,.62]){add(P,cy(.17,.62),'track',-3.27,1.55,s);add(P,cy(.2,.1),'steel',-3.27,1.38,s);add(P,tor(.13,.045),'track',-3.27,1.87,s,Math.PI/2);add(P,cy(.12,.03),'rubber',-3.27,1.86,s)}
for(const[x,z]of[[1.6,1.2],[1.6,-1.2],[-.2,1.22],[-.2,-1.22],[-2.3,1.2],[-2.3,-1.2],[-3,.2],[-3,-.2]])add(P,tor(.07,.02,3.2),'steel',x,1.9,z);
for(let i=0;i<34;i++){const x=-2.8+i*.135;for(const s of[-1.3,1.3])bolt(P,x,1.89,s,.022)}
if(V<3){
// ---- Turm ----
const U=new T.Group();U.position.set(-.15,1.9,0);U.rotation.y=.16;P.add(U);
add(U,cy(1.08,.14,64),'steel',0,.05,0);
const ts=new T.Shape([[1.3,-.45],[.9,-1.02],[-.25,-1.2],[-1.25,-.98],[-1.5,-.6],[-1.5,.6],[-1.25,.98],[-.25,1.2],[.9,1.02],[1.3,.45]].map(p=>new T.Vector2(...p)));
const tg=new T.ExtrudeGeometry(ts,{depth:.56,bevelEnabled:true,bevelSize:.14,bevelThickness:.16,bevelOffset:-.1,bevelSegments:2});tg.rotateX(-Math.PI/2);tg.translate(0,.28,0);add(U,uv(tg),'green');
// Heckkorb mit Gepaeck
add(U,bx(.55,.46,1.8),'green',-1.85,.55,0);for(const y of[.38,.62,.86])tube(U,[[-1.5,y,-1.12],[-2.3,y,-1.05],[-2.38,y,0],[-2.3,y,1.05],[-1.5,y,1.12]],.025,'steel');for(const z of[-1.05,-.5,0,.5,1.05])add(U,cy(.022,.52,8),'steel',-2.34,.62,z);
add(U,cy(.17,1.5,20),'canvas',-2.02,.98,0,Math.PI/2);for(const z of[-.45,.45])add(U,tor(.175,.022),'track',-2.02,.98,z);
// Blende und Kanone
add(U,solid([[1.2,.12],[1.62,.2],[1.68,.55],[1.25,.78]],1.05,.08),'plain');add(U,cy(.27,.5),'green',1.82,.42,0,0,0,-Math.PI/2);
const zz=V==2?[-.34,.34]:[0];for(const Z of zz){const G0=new T.Group();G0.position.z=Z;U.add(G0);const gun=(x,l,r,k='green',r2=r)=>add(G0,cy(r,l,40,r2),k,x+l/2,.42,0,0,0,-Math.PI/2);
gun(2,.9,.155,'green',.175);gun(2.9,.55,.215,'plain');gun(3.45,1.55,.115,'green',.14);gun(5,.12,.15,'steel');gun(5.1,.46,.175,'plain');gun(5.56,.06,.14,'steel');
for(const x of[2.95,3.4,5.02])add(G0,tor(x>5?.155:.218,.014),'steel',x,.42,0,0,Math.PI/2);for(const x of[5.22,5.42])for(const s of[-1,1])add(G0,bx(.1,.12,.06),'rubber',x,.42,s*.15);
add(G0,cy(.09,.04),'rubber',5.63,.42,0,0,0,Math.PI/2);}add(U,cy(.05,.35,16),'steel',1.75,.45,.36,0,0,Math.PI/2);
// Kommandantenkuppel
add(U,cy(.42,.26,48,.46),'plain',-.45,1.04,.52);for(let i=0;i<8;i++){const a=i/8*6.283,x=-.45+Math.cos(a)*.42,z=.52+Math.sin(a)*.42;add(U,bx(.07,.1,.2),'steel',x,1.08,z,0,-a);add(U,bx(.015,.055,.15),'glass',x+Math.cos(a)*.042,1.085,z+Math.sin(a)*.042,0,-a)}
add(U,cy(.33,.09),'green',-.45,1.21,.52);add(U,tor(.2,.02),'steel',-.45,1.27,.52,Math.PI/2);
add(U,cy(.3,.1),'green',-.3,.99,-.55);add(U,bx(.1,.06,.34),'steel',-.56,1.04,-.55);tube(U,[[-.36,1.04,-.7],[-.3,1.14,-.6],[-.24,1.04,-.5]],.018,'steel');
// MG
add(U,cy(.04,.36,12),'steel',.02,1.36,.52);add(U,bx(.5,.15,.11),'track',.05,1.6,.52);add(U,cy(.027,.85,12),'track',.7,1.62,.52,0,0,Math.PI/2);for(let i=0;i<8;i++)add(U,tor(.035,.01),'steel',.42+i*.055,1.62,.52,0,Math.PI/2);add(U,bx(.24,.19,.14),'plain',0,1.53,.69);
// Optik, Nebelwerfer, Antennen, Schrauben
add(U,bx(.36,.2,.3),'plain',.55,1.0,-.45);add(U,bx(.02,.11,.2),'glass',.74,1.02,-.45);add(U,bx(.22,.12,.22),'plain',.72,.97,.2);add(U,bx(.02,.06,.15),'glass',.84,.98,.2);
for(const s of[-1,1]){for(let i=0;i<4;i++){const g=new T.Group();g.position.set(.75-i*.19,.58+(i%2)*.14,s*(1.2+i*.012));g.rotation.set(s*.9,0,-.45);U.add(g);add(g,cy(.075,.36,16),'plain');add(g,cy(.055,.02,16),'rubber',0,.19,0)}
 add(U,bx(.95,.3,.12),'plain',-.65,.5,s*1.27);for(const x of[-1,-.3])bolt(U,x,.6,s*1.34,.035,'z')}
for(const[z,l]of[[-.85,2.3],[.9,1.4]]){add(U,cy(.07,.18,12),'steel',-1.25,.98,z);tube(U,[[-1.25,1,z],[-1.34,1+l*.6,z],[-1.55,1+l,z]],.012,'rubber')}
for(let i=0;i<22;i++){const a=i/22*6.283;bolt(U,-.1+Math.cos(a)*1.02,.9,Math.sin(a)*.95,.025)}
if(V==1){U.scale.setScalar(.72);U.position.x=.1}if(V==2){U.scale.set(1.12,1.16,1.14);add(U,bx(1.5,.16,1.5,.06),'plain',-.5,1.0,0);for(const s of[-1,1])for(let i=0;i<4;i++)add(P,bx(.62,.2,.5),'plain',2.15-i*.0,1.62,s*(.2+i*.33),0,0,-.4)}
window.U=U;}else{
// ---- Turm ----
const U=new T.Group();U.position.set(-.15,1.9,0);P.add(U);add(U,cy(1.08,.14,64),'steel',0,.05,0);
if(V==3){// Raketenwerfer
 U.position.x=-.9;U.rotation.y=.2;add(U,cy(.7,.5,8,.85),'plain',0,.35,0);for(const s of[-1,1]){add(U,bx(.5,1.1,.16),'steel',-.2,.95,s*.45);
  const R2=new T.Group();R2.position.set(-.2,1.45,s*1.02);R2.rotation.z=.36;U.add(R2);add(R2,bx(3,.95,1.05,.07),'green');for(const x of[-1.1,0,1.1])add(R2,bx(.1,1.02,1.12),'plain',x,0,0);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){const y=-.22+j*.44,z=-.32+i*.32;add(R2,tor(.135,.03),'steel',1.53,y,z,0,Math.PI/2);add(R2,cy(.12,.04),'rubber',1.5,y,z,0,0,Math.PI/2);add(R2,uv(new T.ConeGeometry(.095,.32,20)),'red',1.64,y,z,0,0,-Math.PI/2)}
  for(let i=0;i<10;i++)bolt(R2,-1.35+i*.3,.49,s*.4,.03)}
 add(U,bx(.55,.45,.5),'green',.75,.45,0);add(U,bx(.02,.2,.34),'glass',1.04,.5,0);
}else{// Flakpanzer
 U.rotation.y=.25;add(U,solid([[-1.15,.1],[1,.1],[.75,.95],[-.95,.95]],1.5,.1),'green');
 for(const s of[-1,1]){add(U,bx(1.2,.62,.42),'plain',.05,.62,s*1.02);const R2=new T.Group();R2.position.set(.5,.7,s*1.02);R2.rotation.z=.3;U.add(R2);
  for(const y of[-.16,.16]){add(R2,cy(.1,.7),'steel',.45,y,s*.1,0,0,Math.PI/2);add(R2,cy(.055,2.6),'track',1.9,y,s*.1,0,0,Math.PI/2);for(let i=0;i<7;i++)add(R2,tor(.07,.015),'steel',.9+i*.11,y,s*.1,0,Math.PI/2);add(R2,cy(.085,.24,12),'steel',3.25,y,s*.1,0,0,Math.PI/2)}}
 add(U,cy(.09,.7),'steel',-.75,1.25,0);const D=new T.Group();D.position.set(-.75,1.75,0);D.rotation.set(0,.6,-.35);U.add(D);add(D,uv(new T.SphereGeometry(.62,32,12,0,6.283,0,.85)),'plain',-.6,0,0,0,0,-Math.PI/2);add(D,cy(.025,.6,8),'steel',.3,0,0,0,0,Math.PI/2);add(D,sp(.07),'red',.6,0,0);
 add(U,cy(.34,.2),'plain',.2,1.05,.3);add(U,cy(.28,.08),'green',.2,1.18,.3);for(let i=0;i<6;i++)add(U,bx(.05,.08,.16),'glass',.2+Math.cos(i*1.047)*.34,1.08,.3+Math.sin(i*1.047)*.34,0,-i*1.047);
 for(const[x,z]of[[-.9,.6],[-.9,-.6]])tube(U,[[x,.95,z],[x-.1,2,z],[x-.3,2.6,z]],.012,'rubber');
}
window.U=U;}
// taktische Zeichen
const num=canvasTex((x,n)=>{x.clearRect(0,0,n,n);x.fillStyle='#e8e5d4';x.font='bold 150px Impact,sans-serif';x.textAlign='center';x.fillText(['214','107','501','332','640'][V],n/2,180)},256);
for(const s of[-1,1]){const m=new T.Mesh(new T.PlaneGeometry(.8,.8),new T.MeshStandardMaterial({map:num,transparent:true}));m.position.set(V==3?-.1:-.65,V==4?.55:V==3?1.45:.38,s*(V==3?1.61:V==4?1.245:1.335));m.rotation.y=s<0?Math.PI:0;window.U.add(m)}
// ---- Boden ----
const gr=canvasTex((x,n)=>{x.drawImage(IMG.dirt,0,0,n,n)});gr.repeat.set(7,7);const G=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({map:gr,bumpMap:gr,bumpScale:3,roughness:1}));G.rotation.x=-Math.PI/2;G.position.y=.03;G.receiveShadow=true;S.add(G);
for(let i=0;i<500;i++){const m=add(S,new T.DodecahedronGeometry(.02+rnd()*rnd()*.1),'canvas',rnd()*16-8,.05,rnd()*12-6,rnd()*3,rnd()*3);}
// Staub/Schlamm unten am Fahrzeug
P.traverse(m=>{if(!m.isMesh)return;const q=m.material;if(!q.userData.mud){q.userData.mud=1;q.onBeforeCompile=s=>{s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying vec3 wp;float h(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat d=smoothstep(1.5,.1,wp.y+.35*h(wp*7.)+.25*h(wp*23.)-.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.11,.065),d*.75);')}}});
// ---- Kamera, Licht: viele Durchgaenge = weiche Schatten wie im Raytracer ----
const C=new T.OrthographicCamera(-5,5,3.33,-3.33,1,100),ta=new T.Vector3(.6,1.35,0);C.position.set(14,10.5,15).add(ta);C.lookAt(ta);
const light=(i)=>{const l=new T.DirectionalLight(0xffffff,i);l.castShadow=true;l.shadow.mapSize.set(4096,4096);Object.assign(l.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:60});l.shadow.bias=-.0004;l.shadow.normalBias=.012;l.target.position.copy(ta);S.add(l,l.target);return l};
const sun=light(3.1),sky=light(1.7);sun.color.set(0xffdfae);sky.color.set(0xbdd4ff);S.add(new T.HemisphereLight(0x8fa4c8,0x4a3a26,.25));
const env=new T.Scene();env.background=new T.Color(0x35404e);const q=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshBasicMaterial({color:0xfff0d8,side:2}));q.position.y=12;q.rotation.x=Math.PI/2;env.add(q);S.environment=new T.PMREMGenerator(R).fromScene(env).texture;
const opt={type:T.FloatType},A=new T.WebGLRenderTarget(W,H,opt),B=new T.WebGLRenderTarget(W,H,opt),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),N=+(window.PASSES||96);
const acc=new T.ShaderMaterial({uniforms:{t:{value:A.texture},w:{value:1/N}},blending:T.AdditiveBlending,depthTest:false,transparent:true,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform float w;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb*w,1.);}'});
const out=new T.ShaderMaterial({uniforms:{t:{value:B.texture}},vertexShader:acc.vertexShader,fragmentShader:`uniform sampler2D t;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.18);c*=1.-.45*pow(length(v-.5)*1.3,2.5);gl_FragColor=vec4(c,1.);}`});
const quad=new T.Mesh(new T.PlaneGeometry(2,2),acc);qs.add(quad);
R.setRenderTarget(B);R.clear();R.autoClear=false;
for(let i=0;i<N;i++){sun.position.set(-4+(rnd()-.5)*1.6,11+(rnd()-.5)*1.6,9+(rnd()-.5)*1.6).add(ta);
 const u=(i+.5)/N,a=i*2.39996,y=.25+.75*u,r=Math.sqrt(1-y*y);sky.position.set(Math.cos(a)*r*20,y*20,Math.sin(a)*r*20).add(ta);
 C.setViewOffset(W,H,rnd()-.5,rnd()-.5,W,H);R.setRenderTarget(A);R.clear();R.render(S,C);quad.material=acc;R.setRenderTarget(B);R.render(qs,qc)}
quad.material=out;R.setRenderTarget(null);R.clear();R.render(qs,qc);document.title='fertig';
