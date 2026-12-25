const V=window.TYP|0,T=THREE,W=1280,H=1600,R=new T.WebGLRenderer({preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;document.body.append(R.domElement);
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
function cloth(base,cols){return canvasTex((x,n)=>{x.fillStyle=base;x.fillRect(0,0,n,n);for(const c of cols)for(let i=0;i<34;i++){let a=rnd()*n,b=rnd()*n;x.fillStyle=c;x.beginPath();for(let j=0;j<9;j++){x.ellipse(a,b,10+rnd()*26,7+rnd()*16,rnd()*3,0,7);a+=rnd()*36-18;b+=rnd()*28-14}x.fill()}
 for(let i=0;i<60000;i++){x.fillStyle=rnd()<.5?'#0004':'#fff1';x.fillRect(rnd()*n,rnd()*n,2,1)}for(let y=0;y<n;y+=4){x.fillStyle='#0001';x.fillRect(0,y,n,2)}})}
const LOOK=[['#66693f',['#3d4426d0','#5a472cc0','#8d8458b0']],['#565c3c',['#2b3220d0','#4a3a26c0','#777250b0']],['#96825a',['#6d5636d0','#b3a176c0','#51422ab0']],['#4f5a30',['#27321ad0','#6b5c34c0','#8c8c4cb0']],['#6a6f50',['#474d34d0','#7b7758c0','#585038b0']]][V];
const m3=(k,o)=>mats[k]=new T.MeshStandardMaterial(o);
const ct=cloth(...LOOK);m3('suit',{map:ct,bumpMap:ct,bumpScale:1.5,roughness:.95});const vt=cloth(['#4d4a30','#3a3f2a','#6e5c3c','#3c4224','#55563c'][V],[]);m3('vest',{map:vt,bumpMap:vt,bumpScale:2,roughness:.9});
m3('skin',{color:[0xc68e68,0xa86f4c,0xd29b74,0x8a5a3c,0xcf9a76][V],roughness:.65});m3('boot',{color:0x2a2018,roughness:.55,metalness:.1});m3('gun',{color:0x222426,roughness:.38,metalness:.8});m3('glove',{color:0x2e2a20,roughness:.85});m3('dark',{color:0x14110e,roughness:.8});m3('cross',{color:0xb01810,roughness:.6});
const V3=(a)=>new T.Vector3(...a),ball=(x,y,z,r,k,sx=1,sy=1,sz=1,g=P)=>{const m=add(g,uv(new T.SphereGeometry(r,40,28),.8),k,x,y,z);m.scale.set(sx,sy,sz);return m};
function limb(a,b,r0,r1,k,g=P){const A=V3(a),B=V3(b),d=B.clone().sub(A),m=add(g,uv(new T.CylinderGeometry(r1,r0,d.length(),28,6,true),.8),k);m.position.copy(A).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());ball(...a,r0,k,1,1,1,g);ball(...b,r1,k,1,1,1,g)}
const rb=(w,h,d,k,x,y,z,ry=0,rx=0,rz=0,g=P)=>add(g,bx(w,h,d,Math.min(w,h,d)*.28),k,x,y,z,rx,ry,rz);
// Beine und Stiefel
for(const s of[-1,1]){const hip=[0,1.72,s*.19],knee=[s*.1+.06,.98,s*.27],foot=[s*.14-.02,.3,s*.33];limb(hip,knee,.2,.14,'suit');limb(knee,foot,.145,.105,'suit');
 ball(knee[0]+.11,knee[1],knee[2],.11,'vest',.55,1.2,1);for(const y of[.06,-.06])add(P,tor(.14,.014),'dark',knee[0],knee[1]+y*1.6,knee[2],Math.PI/2);
 limb([foot[0],.42,foot[2]],[foot[0],.14,foot[2]],.125,.13,'boot');const f=new T.Group();f.position.set(foot[0],0,foot[2]);f.rotation.y=-s*.16;P.add(f);rb(.44,.17,.25,'boot',.12,.15,0,0,0,0,f);ball(.3,.15,0,.12,'boot',1.1,.75,1.05,f);rb(.56,.07,.29,'dark',.12,.05,0,0,0,0,f);for(let i=0;i<4;i++){rb(.02,.02,.17,'glove',.13+i*.012,.25+i*.055,0,0,0,0,f)}
 rb(.24,.3,.13,'suit',knee[0]-.03,1.3,s*.43,0,0,-.08);rb(.26,.06,.15,'vest',knee[0]-.03,1.45,s*.435)}
// Huefte, Rumpf, Weste
ball(0,1.72,0,.28,'suit',.9,.85,1.25);limb([0,1.75,0],[.02,2.12,0],.27,.3,'suit');ball(.02,2.32,0,.38,'suit',.82,1.05,1.18);
ball(.04,2.27,0,.39,'vest',.86,.92,1.1);add(P,tor(.3,.055),'dark',0,1.86,0,Math.PI/2).scale.set(.95,1.22,1);rb(.06,.13,.17,'gun',.3,1.86,0);
for(const z of[-.25,0,.25]){rb(.13,.26,.19,'vest',.36,2.06,z);rb(.15,.07,.2,'vest',.365,2.19,z);ball(.44,2.17,z,.018,'gun')}
for(const s of[-1,1]){rb(.09,.55,.13,'vest',.29,2.46,s*.22,0,s*.12,.18);rb(.18,.2,.13,'vest',-.02,1.8,s*.39);ball(.24,1.82,s*.3,.085,'plain',1,1.25,1)}
rb(.3,.62,.56,'vest',-.42,2.26,0);rb(.14,.26,.4,'vest',-.6,2.14,0);add(P,cy(.13,.66,28),'suit',-.45,2.66,0,Math.PI/2);for(const z of[-.2,.2])add(P,tor(.135,.015),'dark',-.45,2.66,z);ball(-.4,1.98,.36,.12,'plain',.8,1.5,.7);
// Kopf
const HD=new T.Group();HD.position.set(.04,3.03,0);HD.rotation.y=-.25;P.add(HD);limb([.02,2.62,0],[.04,2.9,0],.12,.11,'skin');add(P,tor(.16,.05),'suit',.02,2.72,0,Math.PI/2);
ball(0,0,0,.235,'skin',.98,1.08,.9,HD);ball(.07,-.11,0,.15,'skin',1,.8,1,HD);limb([.21,.03,0],[.265,-.055,0],.028,.04,'skin',HD);
for(const s of[-1,1]){ball(.208,.025,s*.082,.03,'white',.6,.7,1,HD);ball(.228,.025,s*.082,.015,'dark',.6,1,1,HD);rb(.03,.022,.085,'dark',.222,.072,s*.082,0,0,0,HD);ball(-.02,-.01,s*.212,.055,'skin',.7,1.15,.45,HD)}
rb(.03,.022,.1,'cross',.214,-.11,0,0,0,0,HD).material=m3('lip',{color:0x7a4434,roughness:.6});ball(.05,-.14,0,.155,'skin',1.02,.62,1.02,HD);
if(V==3){ball(-.11,.09,0,.3,'suit',1,.95,1.04,HD);for(let i=0;i<260;i++){const a=rnd()*6.283,b=rnd()*1.25,p=[-.11+Math.cos(a)*Math.sin(b)*.32,.07+Math.cos(b)*.29,Math.sin(a)*Math.sin(b)*.33];if(p[0]>.08&&p[1]<.2)continue;limb(p,[p[0]+rnd()*.1-.07,p[1]-.07-rnd()*.1,p[2]+rnd()*.1-.05],.012,.004,rnd()<.5?'vest':'suit',HD)}}
else{add(HD,uv(new T.SphereGeometry(.29,48,24,0,6.283,0,1.62),.8),V==4?'plain':'suit',-.01,.085,0).scale.set(1.08,1,1.02);add(HD,tor(.286,.022),'vest',-.01,.076,0,Math.PI/2).scale.set(1.09,1.02,1);
 for(const s of[-1,1])limb([.02,.06,s*.27],[.13,-.2,s*.13],.013,.013,'dark',HD);
 if(V!=4){rb(.07,.09,.34,'dark',.27,.23,0,0,0,.45,HD);for(const s of[-1,1])ball(.3,.235,s*.085,.052,'glass',.45,.75,1.25,HD)}
 else{const g=new T.Group();g.position.set(.285,.23,0);g.rotation.z=.5;HD.add(g);ball(0,0,0,.095,'white',.35,1,1,g);rb(.02,.13,.04,'cross',.035,0,0,0,0,0,g);rb(.02,.04,.13,'cross',.036,0,0,0,0,0,g)}}
// Arme und Haende
const arm=(s,el,ha)=>{const sh=[0,2.55,s*.43];ball(...sh,.14,'suit');limb(sh,el,.14,.115,'suit');limb(el,ha,.12,.085,'suit');ball(el[0]-.03,el[1],el[2]+s*.05,.1,'vest',1,1,.8);rb(.17,.2,.06,'vest',.0,2.45,s*.575);
 ball(...ha,.095,'glove',1.05,.9,.95);for(let i=0;i<4;i++)limb([ha[0]+.03,ha[1]+.05-i*.035,ha[2]],[ha[0]+.08,ha[1]+.03-i*.035,ha[2]-s*.11],.026,.022,'glove')};
// Waffe (eigene Gruppe, Lauf entlang x)
const W2=new T.Group();P.add(W2);const bar=(x0,x1,r,k='gun',y=0,z=0)=>add(W2,cy(r,x1-x0,24),k,(x0+x1)/2,y,z,0,0,-Math.PI/2),part=(w,h,d,x,y,k='gun',rz=0,z=0)=>rb(w,h,d,k,x,y,z,0,0,rz,W2);
if(V==2){W2.position.set(-.05,2.78,.55);W2.rotation.z=.1;bar(-.95,1.05,.15,'green');bar(1.0,1.2,.19,'plain');bar(-1.15,-.93,.2,'plain');add(W2,uv(new T.ConeGeometry(.12,.36,24),.8),'red',1.36,0,0,0,0,-Math.PI/2);for(const x of[-.6,.1,.7])add(W2,tor(.155,.018),'gun',x,0,0,0,Math.PI/2);part(.13,.34,.09,.45,-.27,'gun',-.15);part(.1,.26,.08,.02,-.24);part(.34,.14,.1,.2,.2);ball(.38,.2,0,.05,'glass',.6,1,1,W2);
 arm(1,[.02,2.02,.66],[.45,2.5,.58]);arm(-1,[.34,2.0,-.42],[.04,2.55,.4])}
else{W2.position.set(.55,2.06,-.02);W2.rotation.set(0,.95,.14);
 const big=V==1,len=V==3?1.35:big?1.15:.95;part(.62,.2,.11,0,0);part(.46,.13,.1,.5,.01,'gun');bar(.7,len+.1,.032);bar(len,len+.17,.052);part(.05,.13,.05,len-.08,.08);
 part(.42,.17,.09,-.5,-.04,V==3?'wood':'gun',.1);part(.07,.25,.11,-.73,-.07,'dark');part(.11,.27,.075,-.16,-.21,'gun',-.35);for(let i=0;i<7;i++)part(.02,.035,.115,.32+i*.065,.085);for(let i=0;i<4;i++)part(.07,.025,.115,.36+i*.1,0,'dark');
 if(big){add(W2,cy(.16,.14,32),'plain',.14,-.24,0,Math.PI/2);for(let i=0;i<14;i++){add(W2,cy(.018,.12,8),'steel',.0-i*.028,-.16-Math.sin(i/13*2.4)*.34,.09,Math.PI/2)}for(const s of[-1,1]){limb([1.0,-.03,0],[1.12,-.3,s*.14],.022,.018,'gun',W2)}}
 else part(.11,.36,.07,.1,-.27,'gun',.22);
 if(V==3){bar(-.18,.42,.075,'gun',.21);bar(.4,.52,.095,'gun',.21);bar(-.28,-.16,.09,'gun',.21);ball(.525,.21,0,.075,'glass',.25,1,1,W2);for(const x of[0,.24])part(.05,.12,.06,x,.12);for(let i=0;i<34;i++){const x=.3+rnd()*.9;limb([x,0,rnd()*.1-.05],[x-.05,-.1-rnd()*.14,rnd()*.16-.08],.011,.004,rnd()<.5?'vest':'suit',W2)}}
 else{part(.2,.08,.07,.02,.15);add(W2,tor(.05,.012),'gun',.02,.21,0,0,Math.PI/2)}
 if(V==4){W2.position.set(.5,1.95,.02);W2.scale.setScalar(.8)}
 W2.updateMatrixWorld(true);const at=(x,y)=>W2.localToWorld(new T.Vector3(x,y,0)).toArray();arm(1,[.02,2.02,.66],at(-.17,-.17));arm(-1,[.3,2.07,-.62],at(.5,-.1));}
if(V==4){rb(.34,.4,.22,'vest',-.02,1.62,.56);for(const z of[.675]){rb(.07,.22,.02,'white',-.02,1.62,z);rb(.22,.07,.02,'white',-.02,1.62,z);rb(.05,.19,.022,'cross',-.02,1.62,z+.004);rb(.19,.05,.022,'cross',-.02,1.62,z+.004)}add(P,tor(.16,.03),'cross',.02,2.44,.475)}
if(V==3){rb(.06,.9,.5,'suit',-.62,2.0,0,0,0,-.12);for(let i=0;i<420;i++){const z=rnd()*.9-.45,y=1.55+rnd()*1.2,x=-.55-rnd()*.2;limb([x,y,z],[x-rnd()*.1,y-.1-rnd()*.16,z+rnd()*.12-.06],.014,.004,rnd()<.5?'vest':'suit')}}
// ---- Boden ----
const gr=canvasTex((x,n)=>{x.drawImage(IMG.dirt,0,0,n,n)});gr.repeat.set(14,14);const G=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({map:gr,bumpMap:gr,bumpScale:3,roughness:1}));G.rotation.x=-Math.PI/2;G.position.y=.03;G.receiveShadow=true;S.add(G);
for(let i=0;i<500;i++){const m=add(S,new T.DodecahedronGeometry(.008+rnd()*rnd()*.04),'canvas',rnd()*16-8,.05,rnd()*12-6,rnd()*3,rnd()*3);}
// Staub/Schlamm unten am Fahrzeug
P.traverse(m=>{if(!m.isMesh)return;const q=m.material;if(!q.userData.mud){q.userData.mud=1;q.onBeforeCompile=s=>{s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying vec3 wp;float h(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat d=smoothstep(1.5,.1,wp.y+.35*h(wp*7.)+.25*h(wp*23.)-.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.11,.065),d*.3);')}}});
// ---- Kamera, Licht: viele Durchgaenge = weiche Schatten wie im Raytracer ----
const C=new T.OrthographicCamera(-1.6,1.6,2,-2,1,100),ta=new T.Vector3(.1,1.72,0);C.position.set(16,6.5,8).add(ta);C.lookAt(ta);
const light=(i)=>{const l=new T.DirectionalLight(0xffffff,i);l.castShadow=true;l.shadow.mapSize.set(4096,4096);Object.assign(l.shadow.camera,{left:-3,right:3,top:4,bottom:-3,near:1,far:60});l.shadow.bias=-.0004;l.shadow.normalBias=.012;l.target.position.copy(ta);S.add(l,l.target);return l};
const sun=light(3.1),sky=light(1.7);sun.color.set(0xffdfae);sky.color.set(0xbdd4ff);S.add(new T.HemisphereLight(0x9fb4d8,0x6a5a46,.9));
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
