const T=THREE;
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function tex(kind,c){const v=document.createElement('canvas');v.width=v.height=256;const x=v.getContext('2d');x.fillStyle='#'+new T.Color(c).getHexString();x.fillRect(0,0,256,256);
if(kind=='camo')for(let i=0;i<45;i++){x.fillStyle=['#2f3320b0','#6b5a38a0','#1d1f16a0'][i%3];x.beginPath();x.ellipse(rnd()*256,rnd()*256,10+rnd()*34,6+rnd()*18,rnd()*3,0,7);x.fill()}
for(let i=0;i<5000;i++){x.fillStyle=rnd()<.6?'#0002':'#fff1';x.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2)}
for(let i=0;i<60;i++){x.fillStyle='#2a1c0c22';x.fillRect(rnd()*256,rnd()*256,1+rnd()*3,10+rnd()*50)}
if(kind=='wall'){x.strokeStyle='#0004';for(let y=0;y<256;y+=32){x.strokeRect(0,y,256,32);for(let i=(y/32%2)*32;i<256;i+=64)x.strokeRect(i,y,0,32)}}
const t=new T.CanvasTexture(v);t.colorSpace=T.SRGBColorSpace;return t}
const cache={},M=(c,o={})=>{const kind=c==OLIVE||c==SAND?'camo':c==0xaaa89e?'wall':'dirt',m=cache[kind+c]||(cache[kind+c]=tex(kind,c));return new T.MeshStandardMaterial({map:m,roughness:.8,metalness:c==OLIVE||c==SAND?.25:0,...o})};
const OLIVE=0x56603a,SAND=0x9a8458;
function add(g,geo,c,x=0,y=0,z=0,o){const m=new T.Mesh(geo,M(c,o));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m}
const box=(g,w,h,d,c,x,y,z,o)=>add(g,new T.BoxGeometry(w,h,d),c,x,y,z,o),cyl=(g,a,b,h,c,x,y,z,n=16)=>add(g,new T.CylinderGeometry(a,b,h,n),c,x,y,z);
function prism(g,pts,d,c,x=0,y=0,z=0){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));const e=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:1});e.translate(0,0,-d/2);return add(g,e,c,x,y,z)}
function grp(x,z,ry=0,s=1){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;g.scale.setScalar(s);S.add(g);return g}
function tank(x,z,c,ry){const g=grp(x,z,ry,1.15);for(const k of[-1,1]){prism(g,[[-2,.1],[1.9,.1],[2.4,.55],[2,1],[-2.2,1],[-2.5,.55]],.6,0x26241f,0,0,k*1.15);for(let i=-3;i<=3;i++)cyl(g,.34,.34,.12,0x6b665c,i*.6,.52,k*1.52,10).rotation.x=Math.PI/2;for(let i=-9;i<=8;i++)box(g,.16,.07,.66,0x4a463d,i*.23+.1,1.05,k*1.15);box(g,4.3,.12,.75,c,-.1,1.16,k*1.18)}
prism(g,[[-2.2,.5],[1.9,.5],[2.5,1],[1.3,1.55],[-2.2,1.55]],1.7,c);const u=new T.Group();u.position.set(-.35,1.6,0);g.add(u);prism(u,[[-1.2,0],[1.15,0],[.7,.75],[-1,.75]],1.5,c);cyl(u,.42,.48,.25,c,-.45,.9,.3);for(const k of[-.82,.82])box(u,.5,.3,.04,c==OLIVE?0x2f63c8:0xc0352a,-.4,.38,k);for(let i=0;i<4;i++){box(g,.45,.28,.4,0x4b4a30,-2+i*.1,1.75,-.6+i*.4)}cyl(u,.3,.3,.08,0x333333,-.45,1.05,.3);box(u,.5,.45,.6,0x555a50,1.05,.35,0);cyl(u,.13,.15,2.7,0x44464a,2.4,.38,0).rotation.z=Math.PI/2;cyl(u,.21,.21,.45,0x222222,3.8,.38,0).rotation.z=Math.PI/2;cyl(u,.025,.025,2,0x111111,-1,1.6,-.5);
for(const k of[-.6,.6]){box(g,.12,.18,.3,0xffe9a0,2.15,1.25,k,{emissive:0xaa8833});cyl(g,.14,.14,.6,0x333333,-2.4,1.35,k).rotation.z=Math.PI/2}}
function man(x,z,c,ry,st=0){const g=grp(x,z,ry,1.35),skin=0xd9a67e,dk=0x34352c;for(const k of[-.19,.19]){add(g,new T.CapsuleGeometry(.14,.55,4,10),c,(k>0?1:-1)*(.1+st*.22),.55,k).rotation.z=(k>0?1:-1)*(.18+st*.45);box(g,.42,.18,.28,0x17140f,(k>0?1:-1)*(.18+st*.42),.12+(st&&(k>0)==(st>0)?.12:0),k)}
add(g,new T.CapsuleGeometry(.3,.4,6,12),c,0,1.3,0).scale.z=1.2;for(const k of[-.18,.18])box(g,.12,.24,.22,0x3f3b26,.3,1.2,k);box(g,.5,.14,.72,0x2a2418,0,.95,0);box(g,.3,.55,.5,0x5d5a3c,-.34,1.35,0);add(g,new T.SphereGeometry(.25,12,10),skin,.02,1.93,0);add(g,new T.SphereGeometry(.31,12,8,0,7,0,1.7),c,0,2,0);
for(const k of[-.45,.45]){const a=add(g,new T.CapsuleGeometry(.11,.46,4,8),c,.22,1.35,k*.95);a.rotation.z=.8;box(g,.18,.18,.18,skin,.47,1.15,k*.8)}box(g,1.35,.14,.12,0x1b1b1d,.55,1.22,.12);box(g,.14,.35,.1,0x1b1b1d,.55,1.05,.12)}
function windows(g,n,w,y,z,x0=0){for(let i=0;i<n;i++){const x=x0-w/2+(i+.5)*w/n;box(g,w/n*.62,1,.08,0x33363c,x,y,z);box(g,w/n*.5,.82,.1,0xffd27a,x,y,z+.02,{emissive:0x8a5a18});box(g,.06,.82,.14,0x33363c,x,y,z+.02)}}
function side(g,w,d,h){windows(g,Math.floor(w/1.5),w-.6,h,d/2);const s=new T.Group();s.rotation.y=Math.PI/2;g.add(s);windows(s,Math.floor(d/1.5),d-.6,h,w/2)}
const con=0xaaa89e,roof=0x6c6f76;
function hq(x,z,c){const g=grp(x,z);box(g,10,.4,9,0x77746c,0,.2,0);box(g,8,3,7,con,0,1.9,0);side(g,8,7,2);box(g,8.4,.35,7.4,roof,0,3.55,0);for(const k of[-3.9,3.9])for(const j of[-3.4,3.4])box(g,.7,3.6,.7,0x8b887f,k,2,j);
const u=new T.Group();u.position.set(-.8,3.7,-.5);g.add(u);box(u,5,2.4,4.4,c,0,1.2,0);side(u,5,4.4,1.3);prism(u,[[-2.8,0],[2.8,0],[0,1.5]],4.6,c,0,2.4,0);box(g,1.2,.6,1.2,roof,2.8,4,2);cyl(g,.08,.08,4,0x333333,2.8,6,-2);box(g,1.6,1.1,.1,c,3.55,7.4,-2);
box(g,1.8,1.9,.3,0x2a2a2e,1.5,1.35,3.55);box(g,2.6,.25,1.2,c,1.5,2.5,3.9);for(let i=0;i<3;i++)box(g,2.4,.15,.4,0x8b887f,1.5,.5-i*.12,3.8+i*.4)}
function factory(x,z,c){const g=grp(x,z);box(g,11,.4,9,0x77746c,0,.2,0);box(g,10,3.4,7.5,con,0,2.1,0);for(let i=0;i<4;i++){prism(g,[[0,0],[2.5,0],[2.5,1.4]],7.6,c,-5+i*2.5,3.8,0);box(g,.1,1,6.8,0x9fd4ff,-2.47+i*2.5,4.5,0,{emissive:0x224455})}
box(g,4.2,2.8,.2,0x1d1d20,-1,1.8,3.8);for(let i=0;i<5;i++)box(g,4,.08,.25,0x55565c,-1,2+i*.28,3.82);for(let i=0;i<9;i++)box(g,.24,.06,.5,i%2?0x222222:0xf2c02c,-3+i*.5,.45,4.2);windows(g,2,3,2.4,3.75,3);cyl(g,.55,.7,4,0x8a5040,-4,5,-2.6);cyl(g,.65,.65,.4,0x333333,-4,7,-2.6);for(let i=0;i<3;i++)box(g,1,1,1,0x7a6038,5.6,.9,-2+i*1.3).rotation.y=rnd()}
function power(x,z,c){const g=grp(x,z);box(g,8,.4,5.5,0x77746c,0,.2,0);for(const k of[-2,1.2]){const p=[[1.6,0],[1.15,1.8],[.95,3],[1.15,4.2]].map(a=>new T.Vector2(...a));add(g,new T.LatheGeometry(p,24),0xc9c6bb,k,.4,0,{side:2});cyl(g,1.02,.98,.5,c,k,4,0,24);}box(g,1.6,1.6,3,roof,3.2,1.2,0);cyl(g,.18,.18,4,0x777777,.6,.8,2.2).rotation.z=Math.PI/2}
