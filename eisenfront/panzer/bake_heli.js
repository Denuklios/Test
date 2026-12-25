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
const BX=(w,h,d,k,x,y,z,rx=0,ry=0,rz=0)=>add(P,bx(w,h,d),k,x,y,z,rx,ry,rz),CY=(r,l,k,x,y,z,rx=0,rz=0,r2=r)=>add(P,cy(r,l,24,r2),k,x,y,z,rx,0,rz);
const ell=(k,x,y,z,sx,sy,sz)=>{const m=add(P,new T.SphereGeometry(1,32,20),k,x,y,z);m.scale.set(sx,sy,sz);return m};
const ST=window.ST||0;
function rotor(x,y,z,r,a,n=4){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=a;P.add(g);add(g,cy(.22,.16,16),'steel',0,0,0);for(let i=0;i<n;i++){const h=new T.Group();h.rotation.y=i*6.283/n;g.add(h);add(h,bx(r,.035,.26),'rubber',r/2+.15,.05,0,.08);add(h,bx(.25,.042,.27),'yellow',r+.02,.05,0,.08)}}
function tailrotor(x,y,z,r){const g=new T.Group();g.position.set(x,y,z);g.rotation.z=ST*.5;P.add(g);for(let i=0;i<4;i++){const h=new T.Group();h.rotation.z=i*1.5708;g.add(h);add(h,bx(r,.11,.03),'rubber',r/2,0,0)}add(g,cy(.09,.1,12),'steel',0,0,0,Math.PI/2)}
function skids(x,l,w){for(const s of[-1,1]){tube(P,[[x-l/2,.18,s*w],[x+l*.4,.18,s*w],[x+l*.55,.36,s*w]],.06,'steel');for(const k of[-.28,.25])tube(P,[[x+l*k,.2,s*w],[x+l*k,.75,s*w*.55],[x+l*k,1,0]],.045,'steel')}}
const pod=(x,y,z)=>{CY(.2,.9,'deck',x,y,z,0,Math.PI/2);for(let i=0;i<6;i++){const a=i*1.047;CY(.045,.05,'rubber',x+.46,y+Math.cos(a)*.11,z+Math.sin(a)*.11,0,Math.PI/2)}};
if(V==0){// Kampfhubschrauber
 ell('green',.5,1.35,0,2.3,.72,.55);ell('glass',1.55,1.78,0,.8,.42,.4);ell('glass',.65,2.0,0,.7,.42,.4);BX(.06,.5,.84,'navy',1.1,1.93,0,0,0,-.35);
 ell('plain',-.1,1.85,0,1.2,.45,.7);for(const s of[-1,1]){CY(.26,1.4,'navy',-.4,1.75,s*.66,0,Math.PI/2);CY(.19,.1,'rubber',.33,1.75,s*.66,0,Math.PI/2);CY(.16,.4,'steel',-1.25,1.75,s*.66,0,Math.PI/2);
  BX(.75,.09,1.3,'green',.25,1.25,s*1.05);pod(.3,.98,s*1.0);pod(.3,.98,s*1.5);for(const k of[-.14,.14]){CY(.07,1,'mark',.3,1.0,s*1.78+k*.5,0,Math.PI/2);CY(.0,.18,'keel',.89,1.0,s*1.78+k*.5,0,-Math.PI/2,.07)}}
 CY(.14,3.3,'green',-3.0,1.55,0,0,Math.PI/2,.34);add(P,solid([[-4.9,1.5],[-4.35,1.5],[-4.6,2.85],[-5.1,2.85]],.12,.03),'green');BX(.6,.07,1.8,'green',-4.3,1.55,0);tailrotor(-4.82,2.45,.2,.85);
 ell('navy',2.55,.95,0,.3,.26,.26);for(const k of[-.06,.06])CY(.035,1,'steel',2.95,.82,k,0,Math.PI/2);ell('glass',2.85,1.25,0,.16,.16,.16);
 skids(.3,3,.85);CY(.12,.65,'steel',0,2.45,0);rotor(0,2.82,0,4,ST*.5236+.35);ell('mark',0,3.0,0,.24,.14,.24)}
else{// Transporthubschrauber mit Doppelrotor
 const hull=solid([[-3.4,.85],[2.5,.75],[3.35,1.15],[3.3,1.7],[2.5,2.3],[-2.6,2.35],[-3.5,1.9]],1.55,.3);add(P,hull,'green');
 BX(.9,.55,1.58,'glass',2.75,1.85,0,0,0,-.55);for(let i=0;i<8;i++)for(const s of[-1,1]){CY(.13,.05,'glass',-2.2+i*.55,1.75,s*.79,Math.PI/2)}
 for(const s of[-1,1]){BX(3.6,.45,.4,'plain',-.3,1.0,s*.88);CY(.3,1.3,'navy',-2.9,2.35,s*.78,0,Math.PI/2);CY(.22,.1,'rubber',-2.22,2.35,s*.78,0,Math.PI/2);pod(.9,1.45,s*1.3);BX(.4,.08,.6,'steel',.9,1.55,s*1.05);
  for(const x of[2.0,-2.4]){add(P,tor(.27,.13),'rubber',x,.4,s*.85);CY(.08,.6,'steel',x,.7,s*.85)}CY(.04,.9,'steel',1.55,1.35,s*1.0,0,Math.PI/2);BX(.04,.5,.55,'mark',-.9,1.6,s*.8)}
 add(P,solid([[-3.45,2.0],[-2.2,2.3],[-2.5,3.35],[-3.3,3.35]],.7,.12),'green');add(P,solid([[1.7,2.25],[2.8,2.1],[2.5,2.85],[1.9,2.85]],.6,.12),'green');
 rotor(2.2,3.02,0,3.2,ST*.7+.4,3);rotor(-2.9,3.55,0,3.2,-ST*.7+1.4,3)}
P.position.y=0;const G=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:0}));G.rotation.x=-Math.PI/2;G.receiveShadow=true;S.add(G);S.background=null;R.setClearColor(0,0);
const C=new T.OrthographicCamera(-6.2,6.2,7.8,-4.6,1,100);C.position.set(20,20,20);C.lookAt(0,0,0);
const light=(i,c)=>{const l=new T.DirectionalLight(c,i);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:60});l.shadow.bias=-.0006;l.shadow.normalBias=.02;S.add(l);return l};
const sun=light(2.7,0xffe4b8),sky=light(1.2,0xbdd4ff);S.add(new T.HemisphereLight(0xaac0e0,0x6a5a46,.8));
const env=new T.Scene();env.background=new T.Color(0x35404e);const q=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshBasicMaterial({color:0xfff0d8,side:2}));q.position.y=12;q.rotation.x=Math.PI/2;env.add(q);S.environment=new T.PMREMGenerator(R).fromScene(env).texture;
const opt={type:T.FloatType},A=new T.WebGLRenderTarget(W,H,opt),B=new T.WebGLRenderTarget(W,H,opt),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),M=10,vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const acc=new T.ShaderMaterial({uniforms:{t:{value:A.texture}},blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,depthTest:false,transparent:true,vertexShader:vs,fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=texture2D(t,v)*0.1;}'});
const out=new T.ShaderMaterial({uniforms:{t:{value:B.texture}},blending:T.NoBlending,vertexShader:vs,fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);vec3 k=c.rgb/max(c.a,.001);k=pow(clamp(k*1.15,0.,1.),vec3(1./2.2));gl_FragColor=vec4(k*c.a,c.a);}'});
const quad=new T.Mesh(new T.PlaneGeometry(2,2),acc);qs.add(quad);R.autoClear=false;
window.FRAME=(d)=>{P.rotation.y=d/16*6.283185;R.setRenderTarget(B);R.clear();for(let i=0;i<M;i++){sun.position.set(-20+(rnd()-.5)*4,23+(rnd()-.5)*4,11+(rnd()-.5)*4);const a=i*2.39996,y=.3+.7*(i+.5)/M,r=Math.sqrt(1-y*y);sky.position.set(Math.cos(a)*r*20,y*20,Math.sin(a)*r*20);C.setViewOffset(W,H,rnd()-.5,rnd()-.5,W,H);R.setRenderTarget(A);R.clear();R.render(S,C);quad.material=acc;R.setRenderTarget(B);R.render(qs,qc)}quad.material=out;R.setRenderTarget(null);R.clear();R.render(qs,qc);return R.domElement};document.title='fertig';
