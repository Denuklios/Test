const V=window.TYP|0,T=THREE,W=320,H=320,R=new T.WebGLRenderer({preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;document.body.append(R.domElement);
let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,IMG={};
function canvasTex(f,n=1024){const v=document.createElement('canvas');v.width=v.height=n;f(v.getContext('2d'),n);const t=new T.CanvasTexture(v);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=16;return t}
function paint(base,camo){return canvasTex((x,n)=>{x.fillStyle=base;x.fillRect(0,0,n,n);x.globalCompositeOperation='multiply';x.filter='grayscale(1) brightness(2.5)';x.drawImage(IMG.metal,0,0,n,n);x.filter='none';x.globalCompositeOperation='source-over';
 if(camo)for(const c of['#3b2f1fdd','#1c2014dd','#8a7a4ecc'])for(let i=0;i<11;i++){let a=rnd()*n,b=rnd()*n;x.fillStyle=c;x.beginPath();for(let j=0;j<14;j++){x.ellipse(a,b,20+rnd()*50,14+rnd()*34,rnd()*3,0,7);a+=rnd()*70-35;b+=rnd()*50-25}x.fill()}
 for(let i=0;i<9000;i++){x.fillStyle=rnd()<.5?'#0003':'#fff1';x.fillRect(rnd()*n,rnd()*n,1+rnd()*2,1+rnd()*2)}
 for(let i=0;i<260;i++){x.strokeStyle=rnd()<.6?'#c9c6b255':'#5a331866';x.lineWidth=rnd()*1.6+.4;const a=rnd()*n,b=rnd()*n;x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd()*34-17,b+rnd()*14-7);x.stroke()}
 for(let i=0;i<150;i++){const a=rnd()*n,b=rnd()*n,l=20+rnd()*110,g=x.createLinearGradient(0,b,0,b+l);g.addColorStop(0,rnd()<.5?'#3a1f0a66':'#0004');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(a,b,1+rnd()*4,l)}})}
const mats={};function mat(k){if(mats[k])return mats[k];const o={hull:{map:paint('#8b959c'),roughness:.55,metalness:.35},deck:{map:paint('#62676b'),roughness:.8},navy:{map:paint('#565f66'),roughness:.45,metalness:.4},keel:{color:0x6e1f18,roughness:.7},mark:{color:0xe8e4d0,roughness:.7},yellow:{color:0xd9b02a,roughness:.6},green:{map:paint(['#66703f','#a8915c','#565c52','#8f7d52','#5b6a44'][V],V!=2),roughness:.62,metalness:.25},plain:{map:paint(['#5c6439','#93804f','#4a5048','#7d6d47','#50603c'][V]),roughness:.6,metalness:.25},steel:{map:paint('#55534e'),roughness:.42,metalness:.75},track:{map:paint('#3d352c'),roughness:.58,metalness:.6},rubber:{color:0x17181a,roughness:.92},glass:{color:0x2a5a70,roughness:.08,metalness:.9},wood:{map:paint('#8a6a40'),roughness:.8},canvas:{map:paint('#8d8258'),roughness:1},red:{color:0x8a1d12,roughness:.3},lamp:{color:0xfff2c0,emissive:0x665522},white:{color:0xd8d6c8,roughness:.6}}[k];if(o.map&&k!='rubber')o.bumpMap=o.map,o.bumpScale=1.1;return mats[k]=new T.MeshStandardMaterial(o)}
const S=new T.Scene();S.background=new T.Color(0x000000);
function add(g,geo,k,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,mat(k));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;g.add(m);return m}
// UV nach Weltmass (gleichmaessige Lackstruktur)
function uv(geo,s=.28){geo=geo.index?geo.toNonIndexed():geo;geo.computeVertexNormals();const p=geo.attributes.position,n=geo.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));u[2*i]=(a>b&&a>c?p.getZ(i):p.getX(i))*s;u[2*i+1]=(b>a&&b>c?p.getZ(i):p.getY(i))*s}geo.setAttribute('uv',new T.BufferAttribute(u,2));return geo}
function solid(pts,w,b=.05){const s=new T.Shape(pts.map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,bevelOffset:-b,curveSegments:32});g.translate(0,0,-w/2+b);return uv(g)}
const bx=(w,h,d,b=.025)=>{const g=solid([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],d,Math.min(b,w/3,h/3,d/3));return g},cy=(r,l,n=32,r2=r)=>uv(new T.CylinderGeometry(r,r2,l,n)),sp=r=>uv(new T.SphereGeometry(r,12,8,0,7,0,1.6)),tor=(r,t,a=6.3)=>uv(new T.TorusGeometry(r,t,8,48,a));
const tube=(g,pts,r,k)=>add(g,uv(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),80,r,8)),k);
const bolt=(g,x,y,z,r=.03,ax='y',k='plain')=>add(g,cy(r,r*1.2,6),k,x,y,z,ax=='z'?Math.PI/2:0,0,ax=='x'?Math.PI/2:0);
const P=new T.Group();S.add(P);
const up=(pts,h,k,y=0,b=.04)=>{const sh=new T.Shape(pts.map(p=>new T.Vector2(p[0],-p[1]))),g=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2});g.rotateX(-Math.PI/2);return add(P,uv(g),k,0,y,0)};
const plan=(l,w,st=.55)=>[[-l/2,-w*.42],[-l*.42,-w/2],[l*.18,-w/2],[l*.36,-w*.34],[l/2,0],[l*.36,w*.34],[l*.18,w/2],[-l*.42,w/2],[-l/2,w*.42]];
const BX=(w,h,d,k,x,y,z,ry=0,rz=0)=>add(P,bx(w,h,d),k,x,y,z,0,ry,rz),CY=(r,l,k,x,y,z,rx=0,rz=0,r2=r,n=24)=>add(P,cy(r,l,n,r2),k,x,y,z,rx,0,rz);
const rail=(l,w,y)=>{for(const s of[-1,1]){tube(P,[[-l*.46,y+.22,s*w*.46],[0,y+.22,s*w*.47],[l*.2,y+.22,s*w*.45],[l*.36,y+.22,s*w*.31],[l*.47,y+.22,s*.05]],.012,'steel');for(let i=0;i<22;i++){const x=-l*.45+i*l*.03;CY(.012,.24,'steel',x,y+.12,s*w*.46)}}};
function turret(x,y,z,sc,dir,n=2){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(sc);g.rotation.y=dir;P.add(g);add(g,cy(.55,.16,24),'steel',0,.08,0);add(g,solid([[-.6,.12],[.55,.12],[.3,.55],[-.55,.55]],.95,.08),'hull');
 for(let i=0;i<n;i++){const k=(i-(n-1)/2)*.26;add(g,cy(.06,1.25,12),'navy',.95,.38,k,0,0,Math.PI/2);add(g,cy(.085,.16,12),'steel',1.58,.38,k,0,0,Math.PI/2);add(g,cy(.09,.25,12),'deck',.42,.37,k,0,0,Math.PI/2)}add(g,bx(.22,.1,.3),'navy',-.2,.62,0)}
function gatling(x,y,z){CY(.16,.22,'steel',x,y+.11,z);add(P,new T.SphereGeometry(.17,16,12),'mark',x,y+.4,z);CY(.035,.5,'navy',x+.25,y+.26,z,0,Math.PI/2)}
function mast(x,y,h){CY(.05,h,'steel',x,y+h/2,0,0,0,.09);for(const[k,w]of[[.45,1.1],[.7,.8],[.9,.5]])BX(.05,.05,w,'steel',x,y+h*k,0);BX(.08,.34,.8,'navy',x+.1,y+h*.55,0);add(P,new T.SphereGeometry(.13,12,10),'mark',x,y+h+.08,0);for(const z of[-.2,.2])CY(.008,.7,'rubber',x,y+h+.3,z)}
const portholes=(l,w,y)=>{for(const s of[-1,1])for(let i=0;i<16;i++)BX(.07,.07,.02,'glass',-l*.38+i*l*.035,y,s*w*.5)};
function sub(l,r,kind){const g=(k,geo,x,y,z,sx=1,sy=1,sz=1,rz=0)=>{const m=add(P,geo,k,x,y,z,0,0,rz);m.scale.set(sx,sy,sz);return m};
 g('navy',uv(new T.CapsuleGeometry(r,l,12,32)),0,.12,0,1,1,1.1,Math.PI/2);BX(l*.82,.12,r*1.05,'deck',-.1,.12+r*.97,0);
 const top=.12+r,tx=kind==2?1.1:.5;add(P,solid([[-.9,0],[.9,0],[.65,1.15],[-.7,1.15]],r*.85,.14),'navy',tx,top,0);BX(1.2,.1,r*.6,'deck',tx-.05,top+1.2,0);
 for(const[px,h]of[[.4,1.2],[0,.85],[-.35,.6]]){CY(.035,h,'steel',tx+px,top+1.2+h/2,0);BX(.16,.1,.09,'steel',tx+px+.05,top+1.2+h,0)}
 BX(.5,.07,r*3,'navy',tx+.1,top+.6,0);for(let i=0;i<9;i++)BX(.06,.03,.05,'mark',tx-.45+i*.11,top+1.27,r*.3);
 if(kind==2)for(let i=0;i<8;i++)for(const s of[-.24,.24]){CY(.17,.07,'keel',-2.6+i*.34*1.1,top+.14,s);CY(.08,.09,'steel',-2.6+i*.374,top+.15,s)}
 else for(let i=0;i<4;i++){CY(.15,.06,'steel',-1.2-i*.55,top+.12,0);CY(.1,.07,'keel',-1.2-i*.55,top+.13,0)}
 for(let i=0;i<20;i++)for(const s of[-r*.55,r*.55]){CY(.014,.26,'steel',-l*.4+i*l*.038,top+.2,s)}for(const s of[-r*.55,r*.55])tube(P,[[-l*.4,top+.33,s],[l*.35,top+.33,s]],.01,'steel');
 BX(.7,.08,r*3.6,'navy',-l/2-r*.2,.35,0);BX(.75,r*2.1,.1,'navy',-l/2-r*.4,.6,0);BX(.3,.1,.11,'mark',-l/2-r*.4,.6+r,0);for(const s of[-1,1])for(let i=0;i<3;i++)BX(.16,.05,.02,'rubber',l*.42+i*.22,.35,s*r*1.02)}
if(V==0)sub(6.4,.72,0);if(V==1)sub(4.4,.52,1);if(V==2)sub(7,.9,2);
if(V==3){// Flugzeugtraeger
 up(plan(10,2.1),.32,'keel',0);up(plan(10.1,2.25),.55,'hull',.3);
 const D=[[-5.1,-1.35],[-1.6,-1.5],[.4,-2.0],[2.6,-1.9],[3.2,-1.15],[5.2,-.75],[5.2,.75],[2.6,1.2],[2.0,1.75],[-4.2,1.7],[-5.1,1.3]];up(D,.16,'deck',.95);
 portholes(10,2.25,.62);const y=1.16;for(let i=0;i<22;i++){BX(.26,.012,.05,'mark',-4.7+i*.45,y,.35);}
 for(const k of[-1.45,-.55]){for(let i=0;i<16;i++)BX(.3,.012,.035,'yellow',-4.4+i*.42,y,k-.1-(-4.4+i*.42)*.11)}for(const z of[-.3,1.0])BX(2.6,.012,.04,'mark',3.6,y,z*.5);for(let i=0;i<4;i++)BX(.04,.02,2.2,'steel',-4.3+i*.3,y,-.2);
 const jet=(x,z,a)=>{const g=new T.Group();g.position.set(x,y+.2,z);g.rotation.y=a;g.scale.setScalar(.82);P.add(g);add(g,cy(.1,.95,12,.13),'hull',0,0,0,0,0,-Math.PI/2);add(g,cy(.0,.42,12,.1),'navy',.68,0,0,0,0,-Math.PI/2);add(g,bx(.2,.1,.12),'glass',.25,.1,0);
  for(const s of[-1,1]){add(g,solid([[.2,0],[-.35,.62],[-.55,.62],[-.42,0]],.03,.01),'hull',0,0,0).rotation.x=s*Math.PI/2;add(g,bx(.22,.3,.025),'navy',-.45,.18,s*.14,s*.3);add(g,bx(.2,.025,.22),'hull',-.48,0,s*.22);add(g,cy(.02,.18,8),'steel',-.1,-.12,s*.15)}add(g,cy(.07,.1,12),'rubber',-.52,0,0,0,0,Math.PI/2)};
 for(const[x,z,a]of[[-3.9,1.1,-1.9],[-3.0,1.1,-1.9],[-2.1,1.1,-1.9],[-3.9,-.85,1.0],[1.7,-1.35,.7],[.7,-1.4,.7],[3.7,-.25,0]])jet(x,z,a);
 BX(1.7,.7,.62,'hull',.4,1.5,1.3);BX(1.2,.45,.55,'hull',.5,2.05,1.3);BX(1.3,.14,.6,'glass',.55,2.1,1.3);BX(1.45,.06,.75,'navy',.5,2.33,1.3);CY(.2,.55,'navy',-.1,2.6,1.3,0,0,.25);
 P.children;const m0=P.children.length;mast(.75,2.35,1.3);for(let i=m0;i<P.children.length;i++)P.children[i].position.z+=1.3;
 for(const[x,z]of[[-4.6,-1.2],[-4.6,1.35],[3.0,1.0],[4.6,-.6]])gatling(x,1.1,z);for(const x of[-2,-.5,3]){BX(.5,.18,.3,'yellow',x,1.25,x<2?1.5:-.1)}}
if(V==4){// Schlachtschiff
 up(plan(10.4,2.3),.3,'keel',0);up(plan(10.5,2.45),.6,'hull',.28);up(plan(10.2,2.2),.07,'deck',.9);rail(10.2,2.3,.96);portholes(10.4,2.45,.62);
 turret(2.7,.97,0,1.15,0,3);turret(1.45,1.3,0,1.0,0,3);CY(.6,.4,'hull',1.45,1.12,0);turret(-3.0,.97,0,1.15,Math.PI,3);
 BX(2.6,.55,1.5,'hull',-.45,1.24,0);BX(1.3,.55,1.15,'hull',-.1,1.78,0);BX(.8,.45,.95,'hull',.05,2.27,0);BX(.82,.13,.98,'glass',.08,2.34,0);BX(1.0,.07,1.2,'navy',.05,2.54,0);
 for(const x of[-.75,-1.45]){CY(.24,.9,'navy',x,2.0,0,0,.18);CY(.26,.12,'rubber',x-.09,2.47,0,0,.18)}mast(.0,2.55,1.5);mast(-1.95,1.5,1.3);
 for(const s of[-1,1]){for(const x of[.55,-.5,-1.55])turret(x,.97,s*.93,.42,-s*1.57,2);gatling(-2.0,1.5,s*.55);gatling(.7,1.5,s*.55);for(const x of[-4.0,-4.4])BX(.3,.18,.3,'mark',x,1.05,s*.55)}
 CY(.5,.04,'yellow',-4.45,.99,0);BX(.5,.02,.08,'deck',-4.45,1.02,0);for(const s of[-1,1])tube(P,[[3.9,1.0,s*.15],[4.7,1.0,s*.05]],.04,'steel')}
if(V==5){// Kreuzer
 up(plan(9,1.7),.26,'keel',0);up(plan(9.1,1.82),.55,'hull',.24);up(plan(8.8,1.6),.06,'deck',.8);rail(8.8,1.7,.85);portholes(9,1.82,.55);
 turret(2.75,.86,0,.9,0,2);turret(-3.1,.86,0,.85,Math.PI,2);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){BX(.22,.12,.22,'navy',1.2+i*.27,.92,-.27+j*.27);BX(.14,.02,.14,'keel',1.2+i*.27,.99,-.27+j*.27)}
 BX(1.7,.75,1.2,'hull',.0,1.23,0);BX(1.0,.5,1.0,'hull',.2,1.85,0);BX(1.02,.14,1.02,'glass',.22,1.92,0);BX(1.15,.07,1.15,'navy',.2,2.13,0);
 for(const s of[-1,1])BX(.06,.55,.55,'navy',.6,1.45,s*.62,s*.5);
 BX(1.1,.5,.95,'hull',-1.55,1.1,0);CY(.28,.75,'navy',-1.35,1.65,0,0,.2);mast(.2,2.15,1.5);
 for(const s of[-1,1]){gatling(-.9,1.6,s*.4);for(const k of[0,1]){CY(.12,.9,'navy',-2.35,1.0+k*.22,s*(.45),0,Math.PI/2);CY(.1,.06,'keel',-1.9,1.0+k*.22,s*.45,0,Math.PI/2)}BX(.5,.2,.25,'mark',-.45,1.0,s*.7)}
 CY(.42,.04,'yellow',-4.0,.87,0)}
if(V==6){// Zerstoerer / Schnellboot
 up(plan(7.2,1.4),.24,'keel',0);up(plan(7.3,1.52),.45,'hull',.22);up(plan(7,1.3),.05,'deck',.68);rail(7,1.4,.72);portholes(7.2,1.52,.48);
 turret(2.0,.73,0,.78,0,1);BX(1.7,.6,.95,'hull',-.05,1.02,0);BX(.8,.42,.8,'hull',.3,1.52,0);BX(.82,.12,.82,'glass',.33,1.57,0);BX(.95,.06,.95,'navy',.3,1.76,0);mast(-.1,1.75,1.15);
 CY(.22,.55,'navy',-.65,1.55,0,0,.25);for(const s of[-1,1]){for(let i=0;i<2;i++){CY(.13,1.1,'navy',-1.75,.95,s*(.22+i*.24),0,Math.PI/2);CY(.11,.05,'keel',-1.19,.95,s*(.22+i*.24),0,Math.PI/2)}}
 turret(-2.75,.73,0,.6,Math.PI,2);gatling(1.05,.73,0)}
const G=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:0}));G.rotation.x=-Math.PI/2;G.receiveShadow=true;S.add(G);S.background=null;R.setClearColor(0,0);
const C=new T.OrthographicCamera(-6.2,6.2,7.8,-4.6,1,100);C.position.set(20,20,20);C.lookAt(0,0,0);
const light=(i,c)=>{const l=new T.DirectionalLight(c,i);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:60});l.shadow.bias=-.0006;l.shadow.normalBias=.02;S.add(l);return l};
const sun=light(2.7,0xffe4b8),sky=light(1.2,0xbdd4ff);S.add(new T.HemisphereLight(0xaac0e0,0x6a5a46,.8));
const env=new T.Scene();env.background=new T.Color(0x35404e);const q=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshBasicMaterial({color:0xfff0d8,side:2}));q.position.y=12;q.rotation.x=Math.PI/2;env.add(q);S.environment=new T.PMREMGenerator(R).fromScene(env).texture;
const opt={type:T.FloatType},A=new T.WebGLRenderTarget(W,H,opt),B=new T.WebGLRenderTarget(W,H,opt),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),M=10,vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const acc=new T.ShaderMaterial({uniforms:{t:{value:A.texture}},blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,depthTest:false,transparent:true,vertexShader:vs,fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=texture2D(t,v)*0.1;}'});
const out=new T.ShaderMaterial({uniforms:{t:{value:B.texture}},blending:T.NoBlending,vertexShader:vs,fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);vec3 k=c.rgb/max(c.a,.001);k=pow(clamp(k*1.15,0.,1.),vec3(1./2.2));gl_FragColor=vec4(k*c.a,c.a);}'});
const quad=new T.Mesh(new T.PlaneGeometry(2,2),acc);qs.add(quad);R.autoClear=false;
window.FRAME=(d)=>{P.rotation.y=d/32*6.283185;R.setRenderTarget(B);R.clear();for(let i=0;i<M;i++){sun.position.set(-20+(rnd()-.5)*4,23+(rnd()-.5)*4,11+(rnd()-.5)*4);const a=i*2.39996,y=.3+.7*(i+.5)/M,r=Math.sqrt(1-y*y);sky.position.set(Math.cos(a)*r*20,y*20,Math.sin(a)*r*20);C.setViewOffset(W,H,rnd()-.5,rnd()-.5,W,H);R.setRenderTarget(A);R.clear();R.render(S,C);quad.material=acc;R.setRenderTarget(B);R.render(qs,qc)}quad.material=out;R.setRenderTarget(null);R.clear();R.render(qs,qc);return R.domElement};document.title='fertig';
