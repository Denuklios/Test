const $=s=>document.querySelector(s),view=$('#view'),CELL=2;let HALF=64,N=64;
const store={getItem:k=>{try{return localStorage.getItem(k)}catch(e){return null}},setItem:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},removeItem:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const R=new T.WebGLRenderer({antialias:true});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;view.append(R.domElement);
const S=new T.Scene();S.background=new T.Color(0x10120c);const C=new T.OrthographicCamera(-1,1,1,-1,1,600);
S.add(new T.HemisphereLight(0xcfe0ff,0x4a3b28,.7));const L=new T.DirectionalLight(0xffe4b4,3.9);L.castShadow=true;L.shadow.mapSize.set(4096,4096);Object.assign(L.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:250});S.add(L,L.target);
let zoom=38,cx=0,cz=0;
function cam(){const w=view.clientWidth,h=view.clientHeight,a=w/h;if(w+'x'+h!=cam.g){cam.g=w+'x'+h;R.setSize(w,h)}Object.assign(C,{left:-zoom*a/2,right:zoom*a/2,top:zoom/2,bottom:-zoom/2});C.updateProjectionMatrix();C.position.set(cx+80,80,cz+80);C.lookAt(cx,0,cz);L.position.set(cx-40,45,cz+22);L.target.position.set(cx,0,cz)}

{const sky=new T.Scene();sky.background=new T.Color(0x39424e);const q=(c,y)=>{const m=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshBasicMaterial({color:c,side:2}));m.rotation.x=Math.PI/2;m.position.y=y;sky.add(m)};q(0x1c160e,-6);q(0x8a8272,14);S.environment=new T.PMREMGenerator(R).fromScene(sky).texture}
const OPT={sea:1,diff:1,map:1,land:0,money:1,fog:1,gfx:1,speed:1,scroll:1,vol:1};
try{Object.assign(OPT,JSON.parse(store.getItem('eisenfront-opt')||'{}'))}catch(e){}
const MAXP=[90,220,420];
let RT=null;const postCam=new T.OrthographicCamera(-1,1,1,-1,0,1),postScene=new T.Scene();
const POST=new T.ShaderMaterial({uniforms:{tex:{value:null},dep:{value:null},px:{value:new T.Vector2()},upx:{value:1},q:{value:1}},depthTest:false,depthWrite:false,
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`uniform sampler2D tex,dep;uniform vec2 px;uniform float upx,q;varying vec2 v;
float Z(vec2 p){return texture2D(dep,p).x*599.;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec3 c=texture2D(tex,v).rgb;
 float z=Z(v),ao=0.,R=1.1*upx;int n=q>1.5?16:8;
 float a0=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283;
 for(int i=0;i<16;i++){if(i>=n)break;float a=a0+float(i)*2.39996,r=R*sqrt((float(i)+.5)/float(n));vec2 o=vec2(cos(a),sin(a))*r*px;
  float d1=z-Z(v+o),d2=z-Z(v-o),s=max(0.,d1+d2);ao+=smoothstep(.02,.5,s*.5)*(1.-smoothstep(2.,5.,max(d1,d2)));}
 c*=1.-.62*ao/float(n);
 vec3 bl=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785+.3;vec2 o=vec2(cos(a),sin(a))*px;
  bl+=max(textureLod(tex,v+o*5.,2.).rgb-.75,0.)+max(textureLod(tex,v+o*14.,3.5).rgb-.7,0.)*1.4;}
 c+=bl*.09;
 vec3 sh=(texture2D(tex,v+vec2(px.x,0.)).rgb+texture2D(tex,v-vec2(px.x,0.)).rgb+texture2D(tex,v+vec2(0.,px.y)).rgb+texture2D(tex,v-vec2(0.,px.y)).rgb)*.25;
 c=max(c+(texture2D(tex,v).rgb-sh)*.35,0.);
 c=aces(c*1.05);
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.92);
 c*=mix(vec3(.93,.98,1.08),vec3(1.06,1.01,.93),smoothstep(.05,.6,l));
 c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.15);
 c*=1.-.3*pow(length(v-.5)*1.35,3.);
 gl_FragColor=vec4(c,1.);}`});
postScene.add(new T.Mesh(new T.PlaneGeometry(2,2),POST));
function render(){if(!OPT.gfx){R.setRenderTarget(null);R.render(S,C);return}const s=R.getDrawingBufferSize(new T.Vector2());
 if(!RT||RT.width!=s.x||RT.height!=s.y){RT?.dispose();RT=new T.WebGLRenderTarget(s.x,s.y,{type:T.HalfFloatType,samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});RT.depthTexture=new T.DepthTexture(s.x,s.y)}
 POST.uniforms.tex.value=RT.texture;POST.uniforms.dep.value=RT.depthTexture;POST.uniforms.px.value.set(1/s.x,1/s.y);POST.uniforms.upx.value=s.y/zoom;POST.uniforms.q.value=OPT.gfx;
 R.setRenderTarget(RT);R.render(S,C);R.setRenderTarget(null);R.render(postScene,postCam)}
function applyGfx(){const g=OPT.gfx;R.setPixelRatio(g==2?Math.min(2,devicePixelRatio):1);L.castShadow=g>0;L.shadow.mapSize.setScalar(g==2?4096:2048);if(L.shadow.map){L.shadow.map.dispose();L.shadow.map=null}if(tuftMesh)tuftMesh.visible=g>0;if(clouds)clouds.visible=g==2;cam()}
/* ---------- Modelle ---------- */
function barracks(x,z,c){const g=grp(x,z);box(g,7,.3,6,0x77746c,0,.15,0);box(g,6,2,4.6,0xaaa89e,0,1.3,0);side(g,6,4.6,1.4);prism(g,[[-3.3,0],[3.3,0],[0,1.6]],5,c,0,2.3,0);box(g,1.2,1.5,.2,0x2a2a2e,0,1.05,2.36);for(let i=0;i<5;i++)box(g,.7,.4,.45,0x9a8a60,-2.6+i*.75,.5,3).rotation.y=rnd()*.4}
function refinery(x,z,c){const g=grp(x,z);box(g,9,.4,7,0x77746c,0,.2,0);for(const k of[-2.6,0]){cyl(g,1.2,1.2,4,0xaaa89e,k,2.4,-1.4,20);add(g,new T.SphereGeometry(1.2,16,8,0,7,0,1.6),c,k,4.4,-1.4)}box(g,3,2.4,3,c,2.8,1.6,-1);side2(g);cyl(g,.25,.25,4,0x66666a,-1.3,1,.6).rotation.z=Math.PI/2;for(let i=0;i<9;i++)box(g,.28,.06,.6,i%2?0x222222:0xf2c02c,-2+i*.55,.45,3)}
function side2(g){for(const k of[2,3.4])box(g,.7,.8,.1,0xffd27a,k,1.8,.52,{emissive:0x8a5a18})}
function turret(x,z,c){const g=grp(x,z);cyl(g,1.5,1.9,.8,0xaaa89e,0,.4,0,10);cyl(g,1.1,1.2,1,c,0,1.3,0,10);box(g,1.4,.8,1.3,c,.1,2.1,0);for(const k of[-.3,.3])cyl(g,.11,.11,2.2,0x333336,1.7,2.1,k).rotation.z=Math.PI/2;box(g,.3,.2,.3,0xff4030,-.4,2.6,0,{emissive:0x801008})}
function harvester(x,z,c){const g=grp(x,z,0,1.15);for(const k of[-1,1])for(let i=-1;i<=1;i++){cyl(g,.55,.55,.5,0x222222,i*1.4,.55,k*1.1,12).rotation.x=Math.PI/2;cyl(g,.2,.2,.54,0x77736a,i*1.4,.55,k*1.1,8).rotation.x=Math.PI/2}box(g,4.4,.5,1.8,0x3a3a34,0,.9,0);box(g,1.3,1.3,1.9,c,1.55,1.8,0);box(g,.1,.55,1.6,0x7fb8d8,2.22,2.05,0,{emissive:0x14303c});prism(g,[[-2.3,1.2],[.6,1.2],[.8,2.6],[-2.6,2.6]],2.1,c);for(let i=0;i<7;i++)add(g,new T.ConeGeometry(.25,.7,5),0x55dcf5,-1.9+i*.35,2.8,(i%3-1)*.5,{emissive:0x116688})}

// Teile eines Modells nach Material zusammenfassen (schnell)
function merge(g){g.position.set(0,0,0);g.updateMatrixWorld(true);const by=new Map();g.traverse(m=>{if(!m.isMesh)return;const k=[m.material.map?.uuid,m.material.color.getHex(),m.material.emissive.getHex(),m.material.opacity].join();if(!by.has(k))by.set(k,{m:m.material,l:[]});const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(m.matrixWorld);by.get(k).l.push(q)});
const out=new T.Group();for(const{m,l}of by.values()){const geo=new T.BufferGeometry();for(const[n,s]of[['position',3],['normal',3],['uv',2]]){const a=new Float32Array(l.reduce((t,q)=>t+q.attributes.position.count*s,0));let o=0;for(const q of l){if(q.attributes[n])a.set(q.attributes[n].array,o);o+=q.attributes.position.count*s}geo.setAttribute(n,new T.BufferAttribute(a,s))}const mesh=new T.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;out.add(mesh)}S.remove(g);return out}

const TYPES={
 hq:{n:'Zentrale',hp:2000,r:6,sight:28,power:10,f:hq,b:1,gs:'hq',px:[8,5,7]},
 power:{n:'Kraftwerk',cost:400,time:8,hp:700,r:4.8,sight:16,power:20,f:power,b:1,gs:'power',px:[6,3.2,4.5]},
 refinery:{n:'Raffinerie',cost:1200,time:12,hp:1000,r:5.4,sight:18,power:-8,f:refinery,b:1,gs:'refinery',px:[8,3.4,5]},
 barracks:{n:'Kaserne',cost:500,time:8,hp:800,r:4,sight:16,power:-6,f:barracks,b:1,gs:'barracks',px:[6,2.8,4.4]},
 factory:{n:'Panzerwerk',cost:1500,time:15,hp:1200,r:6,sight:18,power:-12,f:factory,b:1,gs:'factory',px:[10,3.8,7.5]},
 turret:{n:'Geschützturm',cost:600,time:8,hp:600,r:2,sight:22,power:-6,f:turret,b:1,range:17,dmg:28,rate:1,va:1,gs:'turret',rot:1,px:[2.2,2,2.2],va:.5},
 man:{n:'Schütze',cost:150,time:4,hp:70,r:.8,sight:18,speed:4.5,range:11,dmg:9,rate:.7,from:'barracks',inf:1,spr:'s0',vi:1,vv:.6},
 mg:{n:'MG-Schütze',cost:300,time:6,hp:90,r:.8,sight:18,speed:4,range:12,dmg:6,rate:.22,from:'barracks',inf:1,spr:'s1',vi:1.2,vv:.3,va:.9},
 rocket:{n:'Raketenschütze',cost:350,time:7,hp:70,r:.8,sight:18,speed:4,range:13,dmg:55,rate:2.2,from:'barracks',inf:1,spr:'s2',vi:.25,vv:1.2,va:1.6},
 sniper:{n:'Scharfschütze',cost:600,time:10,hp:60,r:.8,sight:24,speed:4,range:20,dmg:70,rate:2.5,from:'barracks',inf:1,spr:'s3',vi:1,vv:.15},
 medic:{n:'Sanitäter',cost:300,time:6,hp:70,r:.8,sight:18,speed:4.5,range:6,heal:14,from:'barracks',inf:1,spr:'s4'},
 scout:{n:'Spähpanzer',cost:500,time:7,hp:220,r:2,sight:30,speed:9,range:12,dmg:18,rate:.6,from:'factory',spr:'v1',vi:1,vv:.6},
 tank:{n:'Kampfpanzer',cost:800,time:10,hp:420,r:2,sight:20,speed:6,range:14,dmg:55,rate:1.8,from:'factory',spr:'v0',vi:.6,vv:1},
 heavy:{n:'Doppelrohr',cost:1600,time:18,hp:800,r:2.4,sight:20,speed:4,range:15,dmg:95,rate:2,from:'factory',spr:'v2',vi:.5,vv:1.2},
 rockettank:{n:'Raketenwerfer',cost:1200,time:15,hp:240,r:2,sight:20,speed:5,range:24,dmg:120,rate:4,splash:3.5,from:'factory',spr:'v3',vi:.8,vv:1.2},
 flak:{n:'Flakpanzer',cost:700,time:9,hp:300,r:2,sight:20,speed:6.5,range:13,dmg:8,rate:.18,from:'factory',spr:'v4',vi:1.3,vv:.5,va:3},
 pad:{n:'Heliport',cost:1000,time:10,hp:700,r:4.5,sight:18,power:-8,f:pad,b:1,gs:'pad',px:[2,2.6,1.6,-2.9,-2.9]},
 heli:{n:'Kampfheli',cost:1400,time:14,hp:260,r:2,sight:30,speed:12,range:15,dmg:22,rate:.35,from:'pad',air:1,spr:'x0',sz:11,fy:8.5,vv:.9,va:1},
 theli:{n:'Raketenheli',cost:2000,time:20,hp:420,r:2.4,sight:28,speed:9,range:20,dmg:110,rate:2.5,splash:3,from:'pad',air:1,spr:'x1',sz:12,fy:9,vi:.5},
 mgt:{n:'MG-Turm',cost:350,time:5,hp:450,r:1.9,sight:18,power:-3,b:1,range:14,dmg:7,rate:.2,vi:1.4,vv:.3,va:.5,gs:'mgt',rot:1,px:[2,2,2]},
 flakt:{n:'Flakturm',cost:600,time:8,hp:500,r:1.9,sight:24,power:-5,b:1,range:22,dmg:14,rate:.2,va:3,vi:.6,vv:.4,gs:'flakt',rot:1,px:[2,2,2]},
 rockt:{n:'Raketenturm',cost:1400,time:15,hp:600,r:2,sight:26,power:-10,b:1,range:27,dmg:110,rate:3,splash:3.5,va:.8,vi:.4,gs:'rockt',rot:1,px:[2,2,2]},
 wall:{n:'Zaun',cost:25,time:.6,hp:300,r:1,sight:5,power:0,b:1,wall:1},
 gate:{n:'Tor',cost:150,time:2,hp:600,r:3,sight:6,power:0,b:1,wall:1,gate:1},
 yard:{n:'Werft',cost:1400,time:14,hp:1100,r:5,sight:22,power:-10,f:yard,b:1,gs:'yard',px:[6,2.4,5]},
 sub:{n:'U-Boot',cost:1300,time:14,hp:500,r:2.6,sight:24,speed:5.5,range:22,dmg:85,rate:3,splash:2.5,from:'yard',sea:1,spr:'w0',sz:13.6,fy:3,vi:.7,vv:1.1,va:0},
 hunter:{n:'Jagd-U-Boot',cost:800,time:10,hp:300,r:2,sight:28,speed:8,range:16,dmg:45,rate:1.4,from:'yard',sea:1,spr:'w1',sz:13.6,fy:3,vi:.6,vv:1,va:0},
 msub:{n:'Raketen-U-Boot',cost:2200,time:22,hp:550,r:3,sight:24,speed:4.5,range:36,dmg:150,rate:5,splash:4.5,from:'yard',sea:1,spr:'w2',sz:13.6,fy:3.2},
 destroyer:{n:'Zerstörer',cost:900,time:11,hp:450,r:2.8,sight:28,speed:7.5,range:18,dmg:16,rate:.3,from:'yard',sea:1,spr:'w6',sz:17,fy:5,vv:.8,va:1.6},
 cruiser:{n:'Kreuzer',cost:1600,time:16,hp:800,r:3.5,sight:28,speed:6,range:24,dmg:70,rate:1.6,splash:2.5,from:'yard',sea:1,spr:'w5',sz:17.4,fy:6},
 battleship:{n:'Schlachtschiff',cost:3000,time:28,hp:1800,r:4.2,sight:26,speed:4,range:32,dmg:180,rate:3.5,splash:4,from:'yard',sea:1,spr:'w4',sz:18.6,fy:7.5},
 carrier:{n:'Flugzeugträger',cost:3500,time:32,hp:1600,r:5,sight:36,speed:3.5,range:44,dmg:130,rate:2.2,splash:3,jets:1,from:'yard',sea:1,spr:'w3',sz:22,fy:8},
 harvester:{n:'Sammler',cost:1000,time:10,hp:500,r:2,sight:16,speed:5,f:harvester,from:'factory'}};
const COL=[OLIVE_(),SAND_()];function OLIVE_(){return 0x56603a}function SAND_(){return 0x9a8458}
const PROTO={},ATLAS={};
const TOCAM=new T.Vector3(1,1,1).normalize().multiplyScalar(3.5);
function spriteUnit(D,team){const inf=D.inf,t=ATLAS[D.spr].clone();t.needsUpdate=true;t.repeat.set(1/(inf||D.air?16:8),1/(inf||D.air?3:4));
 const m=new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,alphaTest:.02});m.color.setRGB(1.35,team?1.12:1.35,team?1.05:1.35);
 const sp=new T.Sprite(m);sp.center.set(.5,inf?1/4.8:4.6/12.4);sp.scale.setScalar(inf?4.8:D.sz||9.3*(D.spr=='v2'?1.05:1));sp.position.copy(TOCAM);
 const fl=new T.Mesh(new T.BoxGeometry(.5,.3,.06),new T.MeshBasicMaterial({color:team?0xe03a28:0x2f7cf0}));fl.position.copy(TOCAM);fl.position.y+=D.fy||(inf?3.5:4.2);
 const g=new T.Group();g.add(sp,fl);g.userData={sp,inf,air:D.air};return g}
function frame(g,a,row){const{sp,inf,air}=g.userData,N=inf||air?16:32;if(inf&&g.userData.off)a-=g.userData.off;const d=((Math.round(a/6.283185*N)%N)+N)%N,cols=inf||air?16:8,rows=inf||air?3:4,x=d%cols,y=inf||air?row:d>>3;sp.material.map.offset.set(x/cols,1-(y+1)/rows)}
function buildModel(D,team){const k='g_'+D.gs+team,rot=D.rot;const t=ATLAS[k].clone();t.needsUpdate=true;if(rot)t.repeat.set(1/8,1/4);
 const m=new T.SpriteMaterial({map:t,transparent:false,blending:T.CustomBlending,depthTest:false,depthWrite:false,alphaTest:.02});m.color.setScalar(1.18);
 const sp=new T.Sprite(m);sp.center.set(.5,rot?4.6/12.4:1/3);sp.scale.setScalar(rot?12.4*.85:15.5);sp.renderOrder=-1;
 const[w,h,d,ox=0,oz=0]=D.px,p=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({colorWrite:false}));p.position.set(ox,h/2,oz);p.renderOrder=-.5;p.userData.proxy=1;
 const g=new T.Group();g.add(sp,p);g.userData={sp,rot};return g}
// Gebaeude wachsen unverzerrt von unten nach oben, darueber der blasse Umriss
// Baustelle: erst mit Holz verschalen, dahinter entsteht das Gebaeude, dann kommen die Bretter wieder ab
function site(D){const g=new T.Group(),s=D.r*.82,H=D.px?D.px[1]:6,tone=[0xb9854a,0xa6743d,0xc99a5e,0x946434].map(c=>new T.MeshStandardMaterial({color:c,roughness:.95})),
 box=(p,w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),typeof m=='number'?new T.MeshStandardMaterial({color:m,roughness:.8,metalness:.2}):m);o.position.set(x,y,z);p.add(o);return o};
 const slab=new T.Mesh(new T.BoxGeometry(s*2.1,.2,s*2.1),new T.MeshStandardMaterial({color:0x77756c,roughness:1,depthWrite:false}));slab.position.y=.1;slab.renderOrder=-1.5;g.add(slab);
 const planks=[],rows=Math.ceil(H/.5),h=H/rows,w=s*2/3,pick=()=>tone[Math.random()*4|0];
 // nur die beiden Seiten zur Kamera und der Deckel
 for(let r=0;r<rows;r++){const off=r&1?.5:0;for(const side of[0,1])for(let i=0;i<3+off*2;i++){const a0=Math.max(-s,-s+(i-off)*w),a1=Math.min(s,-s+(i-off+1)*w),len=a1-a0;if(len<.1)continue;const m=(a0+a1)/2,y=(r+.5)*h;
   planks.push({o:box(g,side?.16:len-.07,h-.05,side?len-.07:.16,pick(),side?s:m,y,side?m:s),k:(r+Math.random()*.9)/(rows+1)})}}
 const n=Math.ceil(s*2/.6);for(let i=0;i<n;i++)planks.push({o:box(g,s*2/n-.07,.14,s*2,pick(),-s+(i+.5)*s*2/n,H,0),k:(rows+Math.random())/(rows+1)});
 const post=new T.Group();for(const[x,z]of[[-s,s],[s,s],[s,-s]])box(post,.22,H+.5,.22,0x6b4526,x*1.03,(H+.5)/2,z*1.03);g.add(post);
 const crane=new T.Group(),ch=H+3;crane.position.set(-s*1.05,0,-s*.2);box(crane,.3,ch,.3,0xf2b81c,0,ch/2,0);
 const jib=new T.Group();jib.position.y=ch;box(jib,s*1.9+1.5,.22,.22,0xf2b81c,s*.95-.75,0,0);box(jib,.9,.6,.6,0x55585c,-1.3,-.1,0);box(jib,.7,.6,.7,0x2f4f70,.3,-.4,0);
 const rope=box(jib,.05,1,.05,0x222222,s*1.6,-.5,0),load=box(jib,1.4,.2,.5,tone[0],s*1.6,-1,0);crane.add(jib);g.add(crane);
 g.userData={planks,post,jib,rope,load,crane,H,s};return g}
const WELD={c:0xbfe6ff,life:.16,up:0,wind:0,from:1.1,to:.2,a:1,add:1};
function rise(e){const g=e.m,{sp}=g.userData,d=e.done<1?e.done:1,proxy=g.children[1];
 let st=g.userData.site;if(d<1&&!st){st=g.userData.site=site(e.D);g.add(st)}
 if(st&&d>=1){g.remove(st);g.userData.site=null;sp.visible=proxy.visible=true;for(let i=0;i<10;i++)smoke(e.x+(Math.random()-.5)*e.D.r*2,.6,e.z+(Math.random()-.5)*e.D.r*2,DUST);return}
 if(!st)return;
 const u=st.userData,t=performance.now()/1000,up=Math.min(1,d/.55),down=Math.max(0,(d-.62)/.36);
 sp.visible=d>=.58;proxy.visible=false; // hinter der fertigen Verschalung erscheint das ganze Gebaeude
 for(const b of u.planks)b.o.visible=b.k<up&&b.k<1-down;
 u.post.scale.y=Math.max(.05,Math.min(1,up*1.3,(1-down)*2));u.crane.scale.y=Math.min(1,d/.1,(1-d)/.06);u.jib.rotation.y=Math.sin(t*.9+e.x)*.9-.4;
 const l=1.5+(Math.sin(t*1.7+e.z)+1)*u.H*.25;u.rope.scale.y=l;u.rope.position.y=-l/2;u.load.position.y=-l-.1;
 const y=(d<.6?up:1-down)*u.H,a=Math.random()*u.s*2-u.s;if(Math.random()<.14)smoke(e.x+a,y,e.z+u.s+.2,DUST);if(Math.random()<.1)smoke(e.x+u.s+.2,y,e.z+a,WELD)}
function wallModel(team){const g=new T.Group(),M=c=>new T.MeshStandardMaterial({color:c,roughness:.8,metalness:.1}),b=(w,h,d,c,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m)};
 b(.9,.35,.9,0x8d8a80,0,.17,0);b(.32,1.7,.32,0x55585c,0,1.2,0);b(.4,.16,.4,team?0xc0352a:0x2f6fd0,0,2.1,0);return g}
function gateModel(team){const g=new T.Group(),M=c=>new T.MeshStandardMaterial({color:c,roughness:.6,metalness:.3}),b=(p,w,h,d,c,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m)},tc=team?0xc0352a:0x2f6fd0,leaves=[];
 for(const k of[-1,1]){b(g,1,.3,1,0x8d8a80,k*3,.15,0);b(g,.65,2.7,.65,0x6f7276,k*3,1.45,0);b(g,.8,.22,.8,tc,k*3,2.9,0);
  const l=new T.Group();for(const y of[.4,1.1,1.8])b(l,2.65,.13,.12,0xf2c02c,0,y,0);for(let i=0;i<7;i++)b(l,.1,1.6,.1,0x3a3d40,-1.2+i*.4,1.15,0);b(l,.7,.5,.15,tc,0,1.1,0);l.position.x=k*1.35;g.add(l);leaves.push(l)}
 g.userData.leaves=leaves;return g}
// Richtung des Tors: laengs des vorhandenen Zauns
function gateDir(x,z){const n=(a,b)=>ents.filter(e=>e.type=='wall'&&Math.abs(a?e.z-z:e.x-x)<1&&Math.abs(a?e.x-x:e.z-z)<=6).length;return n(0)>n(1)?-Math.PI/2:0}
const ends=g=>[-3,3].map(k=>[g.x+Math.cos(g.rot)*k,g.z-Math.sin(g.rot)*k]);
const posts=(x,z)=>ents.filter(o=>o.type=='wall'&&Math.hypot(o.x-x,o.z-z)<=2.3);
function links(){for(const e of ents)if(e.D.wall){if(e.link){S.remove(e.link);e.link=null}const L=new T.Group(),mat=new T.MeshStandardMaterial({color:0x8b9095,roughness:.5,metalness:.6});
 const from=e.D.gate?ends(e):[[e.x,e.z]];for(const[ex,ez]of from)for(const o of ents)if(o!=e&&o.type=='wall'&&o.team==e.team){const dx=o.x-ex,dz=o.z-ez,d=Math.hypot(dx,dz);if(e.D.gate?d>2.3:d>3||!(dx>0||dx==0&&dz>0))continue;const a=Math.atan2(-dz,dx);
  for(const y of[.55,1.05,1.55,1.9]){const q=new T.Mesh(new T.BoxGeometry(d,y<.6?.3:.08,y<.6?.22:.08),mat);q.position.set(ex+dx/2,y<.6?.3:y,ez+dz/2);q.rotation.y=a;q.castShadow=true;L.add(q)}
  for(let i=1;i<4;i++){const q=new T.Mesh(new T.BoxGeometry(.07,1.6,.07),mat);q.position.set(ex+dx*i/4,1.15,ez+dz*i/4);L.add(q)}}
 e.link=L;S.add(L)}}
function model(type,team,st=0){if(TYPES[type].gate)return gateModel(team);if(TYPES[type].wall)return wallModel(team);if(TYPES[type].gs){const g=buildModel(TYPES[type],team);if(TYPES[type].rot)frame(g,team?Math.PI*.8:-Math.PI*.2,0);return g}if(TYPES[type].spr){const g=spriteUnit(TYPES[type],team);if(TYPES[type].inf&&type!='rocket')g.userData.off=.95;frame(g,0,0);return g}const k=type+team+st;if(!PROTO[k]){seed=11;const D=TYPES[type];let g;if(type=='man'){D.f(0,0,COL[team],0,st);g=S.children.at(-1);g.rotation.y=0}else if(type=='tank'){tank(0,0,COL[team],0);g=S.children.at(-1)}else{D.f(0,0,COL[team]);g=S.children.at(-1)}
 DECOR[type]?.(g);const sc=g.scale.x;PROTO[k]=merge(g);if(!D.b&&sc!=1)PROTO[k].userData.s=1;
 // Fahne in Teamfarbe
 const fl=new T.Mesh(new T.BoxGeometry(.9,.55,.08),new T.MeshBasicMaterial({color:team?0xe03a28:0x2f7cf0}));fl.position.set(D.b?-D.r*.55:-.6,D.b?Math.min(7,D.r*1.2):type=='man'?3.2:3.6,D.b?D.r*.4:0);if(D.b)PROTO[k].add(fl);else{fl.scale.setScalar(.5);PROTO[k].add(fl)}}
 return PROTO[k].clone()}

/* ---------- Kleinteile ---------- */
function barrel(g,x,z,c){cyl(g,.32,.32,.8,c,x,.8,z,12);for(const y of[.6,1])cyl(g,.34,.34,.06,0x222222,x,y,z,12)}
function sandbags(g,x,z,n,ry){const s=new T.Group();s.position.set(x,0,z);s.rotation.y=ry;g.add(s);for(let j=0;j<2;j++)for(let i=0;i<n-j;i++){const m=add(s,new T.CapsuleGeometry(.2,.42,3,8),0x9a8a60,(i-(n-j)/2)*.72,.55+j*.34,0);m.rotation.z=Math.PI/2;m.scale.z=1.25}}
function fence(g,x0,z0,x1,z1){const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.2),ry=Math.atan2(-(z1-z0),x1-x0),len=Math.hypot(x1-x0,z1-z0);for(let i=0;i<=n;i++)cyl(g,.06,.06,1,0x55564e,x0+(x1-x0)*i/n,.9,z0+(z1-z0)*i/n,6);for(const y of[.9,1.3])box(g,len,.05,.05,0x66675e,(x0+x1)/2,y,(z0+z1)/2).rotation.y=ry}
function lamp(g,x,z){cyl(g,.07,.1,3.2,0x3a3b36,x,1.9,z,6);box(g,.5,.18,.3,0xfff0c0,x,3.55,z,{emissive:0xffc860})}
function vent(g,x,y,z){box(g,.9,.45,.9,0x7a7d80,x,y,z);cyl(g,.3,.3,.14,0x2a2a2c,x,y+.28,z,12)}
const DECOR={
 hq(g){for(const[x,z]of[[-2.8,2.6],[2.8,-2.6],[-2.8,-2.6]])vent(g,x,3.95,z);sandbags(g,-2.4,5,4,0);sandbags(g,4.6,4.8,3,.6);lamp(g,-4.8,4.4);lamp(g,4.8,-4.4);barrel(g,-4.6,-1,0x4c5a30);barrel(g,-4.6,0,0x8a3a2a);fence(g,-5,-4.6,1,-4.6)},
 power(g){fence(g,-4.2,-2.9,4.2,-2.9);fence(g,-4.2,-2.9,-4.2,2.9);for(const z of[-.6,.4])cyl(g,.12,.12,2.6,0xb0752a,-.4,.75,z,8).rotation.z=Math.PI/2;lamp(g,3.9,2.5);vent(g,3.2,2.25,-.6);for(const k of[-2,1.2])cyl(g,1.68,1.75,.35,0x6c6f76,k,.55,0,24)},
 refinery(g){for(const k of[-2.6,0]){for(const y of[1.2,2.6,4])cyl(g,1.24,1.24,.1,0x55564e,k,y,-1.4,20);for(let i=0;i<9;i++)box(g,.5,.05,.08,0x333333,k,.8+i*.4,-.16)}barrel(g,4,1.8,0x4c5a30);barrel(g,3.3,2.3,0x8a3a2a);barrel(g,4,2.6,0x2f4a6a);fence(g,-4.6,-3.6,4.6,-3.6);vent(g,2.8,3.05,-1)},
 barracks(g){sandbags(g,3.8,1.5,4,Math.PI/2);vent(g,-1.6,3.3,.6);lamp(g,-3.6,2.9);barrel(g,-3.5,-1,0x4c5a30);fence(g,-3.6,-3.1,3.6,-3.1)},
 factory(g){lamp(g,-5.3,4.3);lamp(g,2.4,4.3);for(let i=0;i<3;i++)barrel(g,-5.5,-1+i*.8,[0x4c5a30,0x8a3a2a,0x2f4a6a][i]);for(let i=0;i<4;i++)cyl(g,.3,.3,.5,0x222222,4.6+(i%2)*.7,.65+(i>1)*.5,3.4,12);fence(g,-5.4,-4.4,5.4,-4.4)},
 turret(g){sandbags(g,0,2.1,4,0);sandbags(g,0,-2.1,4,0);sandbags(g,-2.1,0,3,Math.PI/2)}};

/* ---------- Inseln: jede Karte anders, aus einer Zufallszahl ---------- */
let seaGrid=null,landMini=null,SEA=0,shapes=[],noiseT=null,water=null;
function makeSea(starts){shapes=[];if(!SEA)return;let q=SEA;const r=()=>(q=q*16807%2147483647)/2147483647,k=HALF/64,[P,E]=starts;
 noiseT=Array.from({length:4096},r);const c=(x,z,rad)=>shapes.push([x,z,x,z,rad]),road=(a,b,w)=>shapes.push([a[0],a[1],b[0],b[1],w]);
 c(...P,29+r()*4);c(...E,32+r()*3);
 const fields=[[-26,48],[26,-48],[-44,-40],[44,40],[0,0]].map(([x,z])=>[x*k,z*k]);for(const[x,z]of fields)c(x,z,11+r()*6*k);
 // Hauptfurt ueber die Mitte und zwei Nebenwege
 const M=[(r()-.5)*24*k,(r()-.5)*24*k];c(...M,11+r()*9);road(P,M,5+r()*2);road(M,E,5+r()*2);
 for(const[f,A]of[[fields[2],P],[fields[2],E],[fields[3],P],[fields[3],E]]){const m=[(f[0]+A[0])/2+(r()-.5)*20*k,(f[1]+A[1])/2+(r()-.5)*20*k];road(A,m,3.5);road(m,f,3.5);if(r()<.6)c(...m,5+r()*7)}
 road(P,fields[0],6);road(E,fields[1],6);
 for(let i=0;i<9;i++)c((r()-.5)*HALF*1.8,(r()-.5)*HALF*1.8,4+r()*10*k)}
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=(p,q)=>noiseT[((p&63)*64+(q&63))],s=t=>t*t*(3-2*t);return(a(i,j)*(1-s(u))+a(i+1,j)*s(u))*(1-s(v))+(a(i,j+1)*(1-s(u))+a(i+1,j+1)*s(u))*s(v)};
// >0 = Land, Wert = ungefaehrer Abstand zur Kueste
function land_(x,z){if(!SEA)return 99;let best=-99;for(const[ax,az,bx,bz,rad]of shapes){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)):0,d=rad-Math.hypot(x-ax-dx*t,z-az-dz*t);if(d>best)best=d}
 const edge=Math.min(HALF-Math.abs(x),HALF-Math.abs(z))-6.5;return Math.min(best+(vn(x/7+9,z/7+9)-.5)*6+(vn(x/2.5,z/2.5)-.5)*1.6,edge-2.5+(vn(x/5,z/5)-.5)*4)}
const dry=(x,z,m=0)=>land_(x,z)>m;

function yard(x,z,c){const g=grp(x,z);box(g,9,.6,8,0x77746c,0,.3,0);box(g,5,2.6,4,0xaaa89e,-1.6,1.9,-1.4);prism(g,[[-2.7,0],[2.7,0],[0,1.3]],4.2,0x6c6f76,-1.6,3.2,-1.4);windows(g,3,4,2,.62,-1.6);
 for(const k of[2.1,3.5])cyl(g,.14,.14,5.4,0xf2c02c,k,3.2,-2.6,8);box(g,1.9,.3,.3,0xf2c02c,2.8,5.8,-2.6);box(g,.3,.3,5,0xf2c02c,2.8,5.8,-.4);cyl(g,.03,.03,2.6,0x222222,2.8,4.5,1.6,5);box(g,.5,.4,.5,0x333333,2.8,3.1,1.6);
 for(const[a,b]of[[-4.2,3.7],[-1.4,3.7],[1.4,3.7],[4.2,3.7],[4.2,.9]])cyl(g,.22,.22,1.6,0x333333,a,.8,b,8);for(let i=0;i<6;i++)box(g,.7,.7,.7,[0x8a3a2a,0x2f4a6a,0x4c5a30][i%3],1.2+(i%3)*.8,.95+(i>2)*.72,1.2);lamp(g,-4,3.2);box(g,1.6,1,.1,c,-1.6,3.5,.9)}
function pad(x,z,c){const g=grp(x,z);box(g,8,.4,8,0x6f6d66,0,.2,0);cyl(g,3,3,.06,0x45464a,0,.43,0,32);for(const k of[-1,1])box(g,.45,.05,2.8,0xe8e4d0,k,.48,0);box(g,2,.05,.45,0xe8e4d0,0,.48,0);
 box(g,2,1.8,1.6,0xaaa89e,-2.9,1.3,-2.9);box(g,1.6,.9,1.3,0x3a5a6a,-2.9,2.65,-2.9);box(g,1.9,.2,1.6,0x55585c,-2.9,3.2,-2.9);box(g,1.2,.7,.1,c,-2.9,1.6,-2.05);
 for(const[a,b]of[[-3.7,3.7],[3.7,3.7],[3.7,-3.7],[3.7,0],[0,3.7]])cyl(g,.16,.16,.3,0xffb030,a,.55,b,8);lamp(g,3.5,-3.5)}

/* ---------- Welt ---------- */
let G,ents=[],fields=[],fx=[],sel=[],placing=null,ghost=null,blocked,seen,vis,running=false,soundOn=true;
const at=(a,b)=>[(a+b*1.73)*.707,(-a+b*1.73)*.707];
const cell=v=>Math.max(0,Math.min(N-1,Math.floor((v+HALF)/CELL))),idx=(x,z)=>cell(z)*N+cell(x),wpos=i=>(i+.5)*CELL-HALF;
let land=null,tuftMesh=null,clouds=null,trees=[],fogC,fogX,fogT;
const LANDS=[{base:'#667a38',spots:['92,112,44','120,132,60','150,126,78','80,100,40'],tuft:0x7d8c3a,leaf:[0x2f5224,0x3d6a2c,0x52702e],rock:0x8b877c},
 {base:'#b99a62',spots:['196,164,106','170,134,82','150,116,70','205,178,124'],tuft:0x8f8a48,leaf:[0x5a6a2c,0x6e7a34,0x4c5a26],rock:0xa08662},
 {base:'#d8dee4',spots:['236,240,244','200,210,220','170,176,170','225,232,240'],tuft:0x8a9484,leaf:[0x2c4436,0x3c5846,0xdfe8ee],rock:0x8a9098}];
function world(starts){if(land){S.remove(land);land.traverse(m=>{m.geometry?.dispose();if(m.material?.map)m.material.map.dispose()})}land=new T.Group();S.add(land);trees=[];N=HALF*2/CELL;makeSea(starts);seen=new Uint8Array(N*N);vis=new Uint8Array(N*N);seed=5;const W=LANDS[OPT.land],k=HALF/64,size=HALF*2;
 const Q=2048,cv=document.createElement('canvas');cv.width=cv.height=Q;const X=cv.getContext('2d');
 const pat=(n,units)=>{const p=X.createPattern(IMG[n],'repeat'),sc=Q/size*units/512;p.setTransform(new DOMMatrix([sc,0,0,sc,0,0]));return p};
 const [main,patch,road]=[['grass','grass2','dirt'],['sand','dirt','dirt'],['snow','sand','dirt']][OPT.land];
 X.fillStyle=pat(main,22);X.fillRect(0,0,Q,Q);
 if(OPT.land==0){X.globalCompositeOperation='overlay';X.fillStyle='rgba(60,120,20,.5)';X.fillRect(0,0,Q,Q);X.globalCompositeOperation='source-over'}
 // weiche Flecken einer zweiten Bodenart
 const blot=(name,n,a,units)=>{const v=document.createElement('canvas');v.width=v.height=256;const y=v.getContext('2d');y.drawImage(IMG[name],0,0,256,256);y.globalCompositeOperation='destination-in';const g=y.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,'#000');g.addColorStop(1,'#0000');y.fillStyle=g;y.fillRect(0,0,256,256);for(let i=0;i<n;i++){X.save();X.globalAlpha=a*(.4+rnd()*.6);X.translate(rnd()*Q,rnd()*Q);X.rotate(rnd()*6.3);const r=Q/size*units*(.5+rnd());X.drawImage(v,-r/2,-r/2,r,r*(.5+rnd()*.6));X.restore()}};
 blot(patch,Math.round(170*k*k),OPT.land==2?.3:.85,14);blot(road,Math.round(45*k*k),OPT.land==2?.4:.8,10);
 for(const[x,z]of starts){const[a,b]=[(x+HALF)/size*Q,(z+HALF)/size*Q],r=Q/size*24,g=X.createRadialGradient(a,b,r*.2,a,b,r);g.addColorStop(0,'rgba(70,52,30,.45)');g.addColorStop(1,'rgba(70,52,30,0)');X.fillStyle=g;X.fillRect(a-r,b-r,r*2,r*2)}
 const px=([x,z])=>[(x+HALF)/size*Q,(z+HALF)/size*Q];X.lineCap='round';X.strokeStyle=pat(road,10);for(const[w,a]of[[5.5,.25],[3.8,.55],[2.4,.95]]){X.globalAlpha=a;X.lineWidth=w*Q/size;X.beginPath();X.moveTo(...px(starts[0]));X.bezierCurveTo(...px([0,starts[0][1]]),...px([0,starts[1][1]]),...px(starts[1]));X.stroke()}X.globalAlpha=1;
 let shore=null;if(SEA){const n=768,mk=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c},mask=mk(),beach=mk(),surf=mk(),mi=new ImageData(n,n),bi=new ImageData(n,n),si=new ImageData(n,n),cl=v=>Math.max(0,Math.min(1,v));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const d=land_((i+.5)/n*size-HALF,(j+.5)/n*size-HALF),o=(j*n+i)*4;mi.data[o+3]=cl(d*2+.5)*255;bi.data[o+3]=cl((3.6-d)/2)*255;si.data.set([225,245,250,cl(1-Math.abs(d+.7)/.7)*130],o)}
  mask.getContext('2d').putImageData(mi,0,0);beach.getContext('2d').putImageData(bi,0,0);surf.getContext('2d').putImageData(si,0,0);
  const sb=mk(),Y=sb.getContext('2d'),sp=Y.createPattern(IMG.sand,'repeat');sp.setTransform(new DOMMatrix().scale(n/size*14/512));Y.fillStyle=sp;Y.fillRect(0,0,n,n);if(OPT.land==2){Y.fillStyle='#dfe6eecc';Y.fillRect(0,0,n,n)}Y.globalCompositeOperation='destination-in';Y.drawImage(beach,0,0);
  X.drawImage(sb,0,0,Q,Q);X.globalCompositeOperation='destination-in';X.drawImage(mask,0,0,Q,Q);X.globalCompositeOperation='source-over';shore={mask,surf}}
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const bc=document.createElement('canvas');bc.width=bc.height=1024;const B=bc.getContext('2d');B.fillStyle='#777';B.fillRect(0,0,1024,1024);for(let i=0;i<26000;i++){const g=80+rnd()*110|0;B.fillStyle=`rgba(${g},${g},${g},.55)`;B.beginPath();B.arc(rnd()*1024,rnd()*1024,1+rnd()*rnd()*9,0,7);B.fill()}
 const gm=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshStandardMaterial({map:t,bumpMap:new T.CanvasTexture(bc),bumpScale:5,roughness:.95,alphaTest:SEA?.5:0}));
water=null;landMini=null;if(SEA){landMini=shore.mask;const n=512,ext=size*1.5,c=document.createElement('canvas');c.width=c.height=n;const Y=c.getContext('2d'),im=new ImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const d=land_((i+.5)/n*ext-ext/2,(j+.5)/n*ext-ext/2),v=Math.max(0,Math.min(255,(d+20)/24*255)),o=(j*n+i)*4;im.data.set([v,v,v,255],o)}Y.putImageData(im,0,0);
  const dt_=new T.CanvasTexture(c);water=new T.ShaderMaterial({uniforms:{dist:{value:dt_},ext:{value:ext},t:{value:0},ice:{value:OPT.land==2?1:0}},
  vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform sampler2D dist;uniform float ext,t,ice;varying vec3 w;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float waves(vec2 p){return n(p*.22+vec2(t*.11,t*.07))*1.1+n(p*.55-vec2(t*.19,-t*.13))*.55+n(p*1.35+vec2(-t*.33,t*.27))*.24+n(p*3.1+vec2(t*.6,t*.4))*.08;}
  void main(){vec2 p=w.xz,uv=vec2(p.x/ext+.5,.5-p.y/ext);float d=(abs(p.x)<ext*.5&&abs(p.y)<ext*.5)?texture2D(dist,uv).r*24.-20.:-20.;
   float e=.18,w0=waves(p);vec3 N=normalize(vec3(-(waves(p+vec2(e,0.))-w0)/e,1.6,-(waves(p+vec2(0.,e))-w0)/e));
   vec3 V=normalize(vec3(1.)),L=normalize(vec3(-40.,45.,22.));
   float depth=clamp(-d/11.,0.,1.);
   vec3 col=mix(vec3(.11,.30,.24),vec3(.008,.085,.14),smoothstep(0.,.45,depth));col=mix(col,vec3(.003,.028,.070),smoothstep(.4,1.,depth));
   col=mix(col,col*1.25+vec3(.01,.015,.02),ice);
   col*=.7+.5*max(dot(N,L),0.);
   float fr=pow(1.-max(dot(N,V),0.),3.);col=mix(col,vec3(.16,.27,.40),clamp(fr*1.6,0.,.55));
   col+=vec3(1.,.9,.7)*pow(max(dot(reflect(-L,N),V),0.),60.)*.9;
   col+=vec3(.05,.12,.11)*smoothstep(1.15,1.6,w0)*(1.-depth);
   float brk=n(p*1.7+t*.4)*.6+n(p*4.3-t*.7)*.4;
   float surf=smoothstep(-1.1,-.1,d+(brk-.5)*.9)*smoothstep(.35,.7,brk);
   float ring=pow(max(0.,sin(d*2.4+t*1.6+n(p*.6)*3.)),8.)*smoothstep(-3.6,-.6,d)*smoothstep(.4,.75,brk);
   col=mix(col,vec3(.62,.70,.70),clamp(surf*.8+ring*.45,0.,1.));
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
  const m=new T.Mesh(new T.PlaneGeometry(size*3,size*3),water);m.rotation.x=-Math.PI/2;m.position.y=-.12;land.add(m)}
 const bush=new T.IcosahedronGeometry(.5,1),bm=new T.MeshStandardMaterial({color:W.leaf[1],flatShading:true});{const m=new T.InstancedMesh(bush,bm,Math.round(420*k*k)),D=new T.Object3D();let cx0=0,cz0=0;for(let i=0;i<m.count;i++){if(i%5==0)cx0=rnd()*size-HALF,cz0=rnd()*size-HALF;D.position.set(cx0+rnd()*2-1,.18,cz0+rnd()*2-1);D.rotation.set(rnd(),rnd()*6,rnd());D.scale.set(.4+rnd()*.7,.35+rnd()*.5,.4+rnd()*.7);if(!dry(D.position.x,D.position.z,1.5))D.scale.setScalar(0);D.updateMatrix();m.setMatrixAt(i,D.matrix)}m.castShadow=m.receiveShadow=true;land.add(m)}
 if(OPT.land==0){const m=new T.InstancedMesh(new T.IcosahedronGeometry(.09,0),new T.MeshStandardMaterial({color:0xffffff,emissive:0x333322}),Math.round(900*k*k)),D=new T.Object3D(),col=new T.Color();let a0=0,b0=0;for(let i=0;i<m.count;i++){if(i%12==0)a0=rnd()*size-HALF,b0=rnd()*size-HALF;D.position.set(a0+rnd()*3-1.5,.22,b0+rnd()*3-1.5);D.scale.setScalar(dry(D.position.x,D.position.z,2)?1:0);D.updateMatrix();m.setMatrixAt(i,D.matrix);m.setColorAt(i,col.setHex([0xf4f0d8,0xf2d24a,0xc86ad0][(i/12|0)%3]))}land.add(m)}gm.rotation.x=-Math.PI/2;gm.receiveShadow=true;land.add(gm);
 const D=new T.Object3D(),inst=(geo,mat,n,f)=>{const m=new T.InstancedMesh(geo,mat,n);for(let i=0;i<n;i++){f(D);if(!dry(D.position.x,D.position.z,1.5))D.scale.setScalar(0);D.updateMatrix();m.setMatrixAt(i,D.matrix)}m.receiveShadow=true;land.add(m);return m};
 tuftMesh=inst(new T.ConeGeometry(.07,.45,3),new T.MeshStandardMaterial({color:W.tuft}),Math.round(5000*k*k),D=>{D.position.set(rnd()*size-HALF,.15,rnd()*size-HALF);D.rotation.set(rnd()*.5-.25,rnd()*6,rnd()*.5-.25);D.scale.setScalar(.5+rnd())});
 inst(new T.DodecahedronGeometry(.35),new T.MeshStandardMaterial({color:W.rock,flatShading:true}),Math.round(170*k*k),D=>{D.position.set(rnd()*size-HALF,.1,rnd()*size-HALF);D.rotation.set(0,rnd()*6,0);D.scale.set(.3+rnd(),.3+rnd()*.5,.3+rnd())});
 const leafMat=W.leaf.map(c=>{const v=document.createElement('canvas');v.width=v.height=128;const y=v.getContext('2d'),base=new T.Color(c);for(let i=0;i<170;i++){const a=rnd()*6.3,r=Math.sqrt(rnd())*54,l=.75+rnd()*.8;y.fillStyle='#'+base.clone().multiplyScalar(l).getHexString();y.beginPath();y.ellipse(64+Math.cos(a)*r,64+Math.sin(a)*r,8,3.6,rnd()*6,0,7);y.fill()}const t=new T.CanvasTexture(v);t.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:t,alphaTest:.5,side:2,roughness:.9,emissive:0x333333,emissiveMap:t})});
 // alle Bäume als ein Netz
 const all=grp(0,0);for(const[gx,gz]of[[-10,-20],[12,22],[-45,-15],[46,12],[-20,-50],[22,50],[-55,-50],[55,52],[-5,40],[6,-40],[-58,8],[58,-8]])for(let i=0;i<13;i++){const x=gx*k+rnd()*14-7,z=gz*k+rnd()*14-7;if(Math.abs(x)>HALF-2||Math.abs(z)>HALF-2||starts.some(([a,b])=>Math.hypot(a-x,b-z)<26))continue;if(!dry(x,z,2.5))continue;trees.push([x,z]);
  const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(.8+rnd()*.5);all.add(g);cyl(g,.16,.3,2.4,0x5a3d26,0,1.2,0,7);const pine=OPT.land==2||rnd()<.3;
  for(let j=0;j<(pine?30:26);j++){const q=rnd(),an=rnd()*6.3,rad=pine?(1-q)*1.5+.1:Math.sin(.4+q*2.4)*1.4,rr=pine?rad*.7:rad*Math.sqrt(rnd()),w=pine?.8+(1-q):1.3+rnd()*.6,m=new T.Mesh(new T.PlaneGeometry(w,w),leafMat[j%3]);m.position.set(Math.cos(an)*rr,(pine?1.2+q*3.2:1.9+q*2.1),Math.sin(an)*rr);m.rotation.set(-Math.PI/2+(rnd()-.5)*(pine?.9:1.7),(rnd()-.5)*1.2,rnd()*6,'YXZ');m.castShadow=true;g.add(m)}}
 land.add(merge(all));
 const cc=document.createElement('canvas');cc.width=cc.height=512;const C2=cc.getContext('2d');for(let i=0;i<14;i++){const a=60+rnd()*390,b=60+rnd()*390,g=C2.createRadialGradient(a,b,0,a,b,60);g.addColorStop(0,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)');C2.fillStyle=g;C2.fillRect(0,0,512,512)}
 const ct=new T.CanvasTexture(cc);ct.wrapS=ct.wrapT=T.RepeatWrapping;clouds=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:ct,transparent:true,depthWrite:false}));clouds.rotation.x=-Math.PI/2;clouds.position.y=.09;land.add(clouds);
 fogC=document.createElement('canvas');fogC.width=fogC.height=N;fogX=fogC.getContext('2d');fogT=new T.CanvasTexture(fogC);const fog=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:fogT,transparent:true,depthWrite:false}));fog.rotation.x=-Math.PI/2;fog.position.y=.6;fog.renderOrder=1;land.add(fog);land.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=-2});applyGfx()}

let blockedE;
function block(){blocked=new Uint8Array(N*N);seaGrid=new Uint8Array(N*N).map((v,i)=>!SEA||!shapes.length||land_(wpos(i%N),wpos(i/N|0))>-2.2?1:0);if(SEA&&shapes.length)for(let i=0;i<N*N;i++)if(!dry(wpos(i%N),wpos(i/N|0),.3))blocked[i]=1;for(const[x,z]of trees)blocked[idx(x,z)]=1;for(const e of ents)if(e.D.gate){for(const[x,z]of ends(e)){blocked[idx(x,z)]=1;for(const o of posts(x,z))for(let i=0;i<=4;i++)blocked[idx(x+(o.x-x)*i/4,z+(o.z-z)*i/4)]=1}}else if(e.D.wall){for(const o of ents)if(o.type=='wall'&&Math.hypot(o.x-e.x,o.z-e.z)<=3)for(let i=0;i<=4;i++)blocked[idx(e.x+(o.x-e.x)*i/4,e.z+(o.z-e.z)*i/4)]=1}else if(e.D.b){const r=e.D.r*.8;for(let z=e.z-r;z<=e.z+r;z+=1)for(let x=e.x-r;x<=e.x+r;x+=1)blocked[idx(x,z)]=1};blockedE=blocked.slice();for(const e of ents)if(e.D.gate){const g=e.team?blocked:blockedE;for(let k=-3;k<=3;k+=.5)g[idx(e.x+Math.cos(e.rot)*k,e.z-Math.sin(e.rot)*k)]=1}}
function path(sx,sz,tx,tz,grid=blocked){const s=idx(sx,sz);let t=idx(tx,tz);const g=new Float32Array(N*N).fill(1e9),from=new Int32Array(N*N).fill(-1),done=new Uint8Array(N*N),H=[[0,s]],tX=t%N,tZ=t/N|0;g[s]=0;let best=s,bh=1e9,count=0;
 const push=v=>{let i=H.push(v)-1;while(i){const p=i-1>>1;if(H[p][0]<=v[0])break;H[i]=H[p];i=p}H[i]=v},pop=()=>{const top=H[0],v=H.pop();if(H.length){let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=v[0])break;H[i]=H[c];i=c}H[i]=v}return top[1]};
 while(H.length&&count<2500){const c=pop();if(done[c])continue;done[c]=1;count++;const x=c%N,z=c/N|0,h=Math.hypot(x-tX,z-tZ);if(h<bh){bh=h;best=c}if(c==t)break;
  for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){const a=x+dx,b=z+dz;if(!(dx||dz)||a<0||b<0||a>=N||b>=N)continue;const n=b*N+a;if(grid[n]||(dx&&dz&&(grid[z*N+a]||grid[b*N+x])))continue;const v=g[c]+(dx&&dz?1.414:1);if(v<g[n]){g[n]=v;from[n]=c;push([v+Math.hypot(a-tX,b-tZ),n])}}}
 const out=[];for(let c=best;c!=s&&c>=0;c=from[c])out.push([wpos(c%N),wpos(c/N|0)]);out.reverse();if(best==t&&out.length)out[out.length-1]=[tx,tz];
 const free=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let i=1;i<n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;for(const[u,v]of[[.7,0],[-.7,0],[0,.7],[0,-.7]])if(grid[idx(x+u,z+v)])return false}return true};
 const res=[];let p=[sx,sz];for(let i=0;i<out.length;){let j=out.length-1;while(j>i&&!free(p,out[j]))j--;res.push(p=out[j]);i=j+1}return res}

const blob=(()=>{const v=document.createElement('canvas');v.width=v.height=64;const x=v.getContext('2d'),g=x.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(.6,'rgba(20,14,6,.4)');g.addColorStop(1,'rgba(20,14,6,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(v)})();
function spawn(type,team,x,z,o={}){const D=TYPES[type],m=model(type,team);m.position.set(x,0,z);S.add(m);if(D.gs)m.userData.sp.renderOrder=-1+(x+z)/1000;const e={type,team,D,x,z,hp:D.hp,m,cd:0,path:[],target:null,a:team?Math.PI*.8:-Math.PI*.2,done:1,load:0,state:'idle',...o};
 const ao=new T.Mesh(new T.PlaneGeometry(D.r*(D.b?3:2.6),D.r*(D.b?3:2.6)),new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false}));ao.rotation.x=-Math.PI/2;ao.position.set(0,.08,0);S.add(ao);e.ao=ao;
 const ring=new T.Mesh(new T.RingGeometry(D.r*1.1,D.r*1.1+.2,32),new T.MeshBasicMaterial({color:0x7dff6a,transparent:true,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.2;ring.visible=false;S.add(ring);e.ring=ring;e.px=x;e.pz=z;
 const bar=new T.Sprite(new T.SpriteMaterial({color:0x55e060,depthTest:false}));bar.renderOrder=5;bar.visible=false;S.add(bar);e.bar=bar;ents.push(e);if(D.b)block();return e}
function kill(e){e.dead=1;S.remove(e.m,e.ring,e.bar,e.ao);if(e.link)S.remove(e.link);if(e.dish)S.remove(e.dish);if(!e.D.inf&&!e.D.sea&&!e.D.air&&!e.D.wall)wreck(e);ents.splice(ents.indexOf(e),1);sel=sel.filter(s=>s!=e);boom(e.x,e.z,e.D.wall?1.2:e.D.b?7:e.D.inf?.8:3);if(e.D.wall)links();if(e.D.b)block();
 if(e.team==0)say(e.D.wall?'':e.D.b?'Gebäude verloren':e.D.inf?'':'Einheit verloren');check()}
function check(){if(!running)return;const has=t=>ents.some(e=>e.team==t&&e.D.b&&!e.D.wall&&!e.D.rot);if(!has(1))end('SIEG!');else if(!has(0))end('Niederlage.')}
function end(t){running=false;started=false;store.removeItem('eisenfront');$('#result').textContent=t;page('main');say(t)}

const oreGeo=(()=>{const g=new T.LatheGeometry([[0,0],[.34,0],[.4,1.1],[0,1.75]].map(p=>new T.Vector2(...p)),6).toNonIndexed();g.computeVertexNormals();return g})();
const oreMat=[0x2fbfe0,0x58e0d0,0x1f8fd0].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.25,metalness:.55,roughness:.12,flatShading:true,transparent:true,opacity:.93}));
const stone=new T.DodecahedronGeometry(.6),stoneMat=new T.MeshStandardMaterial({color:0x4a4640,roughness:1,flatShading:true});
function addField(x,z,amount){const g=grp(x,z);const put=(geo,mat,px,py,pz,sx,sy,sz,rx,rz)=>{const m=new T.Mesh(geo,mat);m.position.set(px,py,pz);m.scale.set(sx,sy,sz);m.rotation.set(rx,rnd()*6,rz);m.castShadow=m.receiveShadow=true;g.add(m)};
 for(let c=0;c<14;c++){const a=rnd()*6.3,r=Math.sqrt(rnd())*5,px=Math.cos(a)*r,pz=Math.sin(a)*r,big=1.25-r/8;
  for(let i=0;i<3;i++)put(stone,stoneMat,px+rnd()*1.4-.7,.1,pz+rnd()*1.4-.7,big,.5*big,big,rnd(),rnd());
  for(let i=0;i<6;i++){const t=i?.45+rnd()*.5:1.2,dx=i?rnd()*1.4-.7:0,dz=i?rnd()*1.4-.7:0;put(oreGeo,oreMat[(c+i)%3],px+dx,.1,pz+dz,t*big,t*big*(.8+rnd()*.6),t*big,dz*.8,-dx*.8)}}
 const m=merge(g);m.position.set(x,0,z);S.add(m);fields.push({x,z,amount,g:m})}

function reset(){clearEffects();for(const f of fx)S.remove(f.m);fx=[];for(const e of ents){if(e.link)S.remove(e.link);S.remove(e.m,e.ring,e.bar,e.ao);if(e.dish)S.remove(e.dish)}for(const p of parts)S.remove(p.s);for(const w of wrecks)S.remove(w.g,w.sc);parts=[];wrecks=[];for(const f of fields)S.remove(f.g);ents=[];fields=[];sel=[];stopPlace();block()}
const startsOf=()=>[[-(HALF-20),HALF-30],[HALF-20,-(HALF-30)]];
function newGame(demo){reset();HALF=[48,64,88][demo?1:OPT.map];SEA=demo?4711:OPT.sea?1+(Math.random()*2e9|0):0;const[P,E]=startsOf();world([P,E]);block();seed=99;const d=OPT.diff,k=HALF/64;
 G={d,half:HALF,sea:SEA,land:OPT.land,fog:demo?0:OPT.fog,money:[[1500,3000,8000][OPT.money],0],t:0,queue:[],wave:[200,150,110][d],n:0,enemyT:20};
 for(const[x,z,a]of[[-26,48,20000],[26,-48,20000],[-44,-40,15000],[44,40,15000],[0,0,25000]])addField(x*k,z*k,a);
 const at0=(t,m,A,dx,dz)=>spawn(t,m,A[0]+dx,A[1]+dz);
 at0('hq',0,P,0,0);at0('power',0,P,14,0);at0('man',0,P,8,-8);at0('man',0,P,11,-7);at0('tank',0,P,6,-12);
 for(const[t,x,z]of[['hq',0,0],['power',-14,-2],['power',6,14],['refinery',-14,-18],['barracks',-10,12],['factory',4,-16],['turret',-18,10],['turret',-8,24]])at0(t,1,E,x,z);if(d==2)at0('turret',1,E,-26,0);
 for(let i=0;i<3+d;i++)at0('man',1,E,-16+i*2,18);
if(!demo){let ok=false;for(let r=9;r<30&&!ok;r+=2)for(let a=0;a<6.28&&!ok;a+=.4){const x=E[0]+Math.cos(a)*r,z=E[1]+Math.sin(a)*r;if(Math.abs(x)<HALF-6&&Math.abs(z)<HALF-6&&dry(x,z,4)&&!ents.some(e=>Math.hypot(e.x-x,e.z-z)<e.D.r+6)){spawn('pad',1,x,z);ok=true}}}
 if(SEA&&!demo){let done=false;for(let r=12;r<46&&!done;r+=2)for(let a=0;a<6.28&&!done;a+=.3){const x=E[0]+Math.cos(a)*r,z=E[1]+Math.sin(a)*r;if(Math.abs(x)<HALF-6&&Math.abs(z)<HALF-6&&dry(x,z,1.5)&&coast(x,z)&&!ents.some(e=>Math.hypot(e.x-x,e.z-z)<e.D.r+5)){const y=spawn('yard',1,x,z),w=berth(y);if(w)spawn('sub',1,...w);done=true}}}at0('tank',1,E,-6,16);
 if(demo){[['tank',18,-14],['heavy',24,-7],['scout',12,-21],['flak',26,0],['rockettank',8,-14]].forEach(([t,x,z])=>at0(t,0,P,x,z));['man','mg','rocket','sniper','medic','man'].forEach((t,i)=>at0(t,0,P,15+i*2,-1+i%2*2));at0('barracks',0,P,-4,-16);at0('refinery',0,P,18,8);cx=P[0]+8;cz=P[1]-6;zoom=34;cam();return}
 started=true;zoom=38;go(P[0]+6,P[1]-4)}
function save(){if(!running)return;store.setItem('eisenfront',JSON.stringify({G,seen:Array.from(seen).join(''),cx,cz,f:fields.map(f=>[f.x,f.z,f.amount]),e:ents.map(e=>[e.type,e.team,e.x,e.z,e.hp,e.done,e.load,e.rot,e.rally])}))}
function load(){const s=JSON.parse(store.getItem('eisenfront'));reset();G=s.G;HALF=G.half||64;SEA=G.sea||0;OPT.land=G.land||0;world(startsOf());block();started=true;seed=99;for(const f of s.f)addField(...f);for(const[t,m,x,z,hp,done,l,rot,rally]of s.e){const u=spawn(t,m,x,z,{hp,done,load:l,rot,rally});if(u.D.gate)u.m.rotation.y=rot}links();block();seen.set([...s.seen].map(Number));go(s.cx,s.cz)}
function go(x,z){cx=x;cz=z;running=true;document.body.classList.remove('menu');$('#start').style.display='none';$('#result').textContent='';cam();buttons()}

/* ---------- Ton & Meldungen ---------- */
let AC,lastSay='',msgT=0;
function beep(f,dur,vol,type='noise'){if(!soundOn||!AC||!OPT.vol)return;vol*=[0,1,1.8][OPT.vol];const t=AC.currentTime,g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);g.connect(AC.destination);
 if(type=='noise'){const b=AC.createBuffer(1,AC.sampleRate*dur|0,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource(),fl=AC.createBiquadFilter();s.buffer=b;fl.type='lowpass';fl.frequency.value=f;s.connect(fl).connect(g);s.start()}else{const o=AC.createOscillator();o.type=type;o.frequency.value=f;o.connect(g);o.start();o.stop(t+dur)}}
function say(t){if(!t)return;$('#msg').textContent=t;msgT=4;
 const k=[[/angegriffen/,'attack'],[/Feindlicher/,'enemy'],[/Gebäude verloren/,'lostb'],[/Einheit verloren/,'lostu'],[/genug Geld/,'money'],[/nicht gebaut/,'nobuild'],[/^Erst /,'need'],[/ bereit$/,'ready'],[/ fertig$/,'built'],[/Sieg|gewonnen/i,'win'],[/./,'lose']].find(([r])=>r.test(t))[1];
 if(t!=lastSay||performance.now()-saidAt>6000){saidAt=performance.now();ansage(k)}lastSay=t}
let saidAt=0;
const onScreen=(x,z)=>Math.hypot(x-cx,z-cz)<zoom*1.1;

/* ---------- Effekte ---------- */
const ball=new T.SphereGeometry(1,8,6);
function puff(x,y,z,s,color,life,vy=0,grow=1){const m=new T.Mesh(ball,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}));m.position.set(x,y,z);m.scale.setScalar(s);S.add(m);fx.push({m,life,max:life,vy,grow,s})}
function hit(t,dmg,by){if(t.dead)return;dmg*=t.D.air?by.D.va??(by.D.inf?.6:.4):t.D.inf?by.D.vi??1:by.D.vv??1;if(by.D.splash&&!t.splashed)for(const o of[...ents])if(o!=t&&o.team==t.team&&Math.hypot(o.x-t.x,o.z-t.z)<by.D.splash){o.splashed=1;hit(o,by.D.dmg*.5,by);o.splashed=0}t.hp-=dmg;
 if(t.team==0&&t.D.b&&!(G.warn>G.t)){G.warn=G.t+15;say('Die Basis wird angegriffen')}
 if(t.hp<=0)kill(t);else if(t.D.dmg&&!t.target&&!t.path.length&&!by.dead)t.target=by}

/* ---------- Befehle ---------- */
function moveTo(e,x,z){if(e.D.air){const k=HALF-2;e.path=[[Math.max(-k,Math.min(k,x)),Math.max(-k,Math.min(k,z))]];return}e.path=path(e.x,e.z,x,z,e.D.sea?seaGrid:e.team?blockedE:blocked)}
function order(units,x,z,enemy,field){follow=true;let i=0;const n=Math.ceil(Math.sqrt(units.length));for(const e of units){if(e.D.b)continue;e.target=null;e.state='move';
 if(e.type=='harvester'){e.state=field?'toField':'move';e.field=field;moveTo(e,x,z);continue}
 if(enemy){e.target=enemy;e.forced=1;e.path=[]}else{e.forced=0;const k=e.D.inf?2:4.5;moveTo(e,x+(i%n-(n-1)/2)*k,z+(Math.floor(i/n)-(n-1)/2)*k);i++}}
 if(units.some(e=>!e.D.b)){voice(units.filter(e=>!e.D.b),enemy?2:1)}}
const powerOf=t=>ents.filter(e=>e.team==t&&e.done>=1).reduce((s,e)=>s+(e.D.power||0),0);
const have=(t,type)=>ents.find(e=>e.team==t&&e.type==type&&e.done>=1);
function exit(b){const k=b.D.r+2;for(const[dx,dz]of[[0,1],[1,0],[-.7,.7],[.7,.7],[-1,0],[0,-1]]){const x=b.x+dx*k,z=b.z+dz*k;if(!blocked[idx(x,z)])return[x+Math.random()-.5,z+Math.random()-.5]}return[b.x,b.z+k]}

function berth(b){for(let r=b.D.r+5;r<28;r+=1.5)for(let a=0;a<6.28;a+=.35){const x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;if(!seaGrid[idx(x,z)]&&Math.abs(x)<HALF&&Math.abs(z)<HALF)return[x,z]}return null}
const out=(b,type)=>TYPES[type].sea?berth(b)||exit(b):exit(b);
const coast=(x,z)=>{for(let a=0;a<6.28;a+=.4)for(const r of[6,8.5])if(!dry(x+Math.cos(a)*r,z+Math.sin(a)*r,-1.5))return true;return false};
const snap=v=>Math.round(v/2)*2;
function canPlace(type,x,z){if(type=='gate'){x=snap(x);z=snap(z);return dry(x,z,.5)&&Math.abs(x)<HALF-4&&Math.abs(z)<HALF-4&&!ents.some(e=>!e.D.air&&e.type!='wall'&&Math.hypot(e.x-x,e.z-z)<(e.D.gate?6:e.D.r+1))&&ents.some(e=>e.team==0&&e.D.b&&Math.hypot(e.x-x,e.z-z)<30)}if(type=='wall'){x=snap(x);z=snap(z);return dry(x,z,.5)&&Math.abs(x)<HALF-1&&Math.abs(z)<HALF-1&&!blocked[idx(x,z)]&&!ents.some(e=>!e.D.air&&Math.hypot(e.x-x,e.z-z)<(e.D.wall?1.5:e.D.r))&&ents.some(e=>e.team==0&&e.D.b&&Math.hypot(e.x-x,e.z-z)<26)}if(type=='yard'){if(!SEA||!dry(x,z,1)||!coast(x,z))return false}
 const D=TYPES[type];if(Math.abs(x)>HALF-D.r||Math.abs(z)>HALF-D.r)return false;if(!ents.some(e=>e.team==0&&e.D.b&&Math.hypot(e.x-x,e.z-z)<26))return false;
 if(type!='yard')for(let a=0;a<8;a++)if(!dry(x+Math.cos(a*.785)*D.r,z+Math.sin(a*.785)*D.r,.6))return false;
 return!ents.some(e=>Math.hypot(e.x-x,e.z-z)<(e.D.b&&!e.D.wall?e.D.r+D.r+1:D.r+1))&&!trees.some(([a,b])=>Math.hypot(a-x,b-z)<D.r+1)&&!fields.some(f=>f.amount>0&&Math.hypot(f.x-x,f.z-z)<D.r+5)}
function startPlace(type){stopPlace();if(G.money[0]<TYPES[type].cost)return say('Nicht genug Geld');placing=type;ghost=model(type,0);ghost.traverse(m=>{if(m.isMesh||m.isSprite){m.material=m.material.clone();m.material.transparent=true;m.material.opacity=.55;m.castShadow=false}});ghost.position.y=-50;S.add(ghost)}
function stopPlace(){placing=null;if(ghost)S.remove(ghost);ghost=null}
function place(x,z){if(placing=='wall'||placing=='gate'){x=snap(x);z=snap(z)}if(!canPlace(placing,x,z))return placing=='wall'?0:say('Hier kann nicht gebaut werden');const D=TYPES[placing];G.money[0]-=D.cost;const rot=D.gate?gateDir(x,z):0;if(D.gate){for(const w of ents.filter(w=>{const a=(w.x-x)*Math.cos(rot)-(w.z-z)*Math.sin(rot),c=(w.x-x)*Math.sin(rot)+(w.z-z)*Math.cos(rot);return w.type=='wall'&&Math.abs(a)<3.2&&Math.abs(c)<1.5})){S.remove(w.m,w.ring,w.bar,w.ao,w.link);ents.splice(ents.indexOf(w),1)}}
 const u=spawn(placing,0,x,z,{done:.02,hp:D.hp*.1,rot});if(D.gate){u.m.rotation.y=rot;links();block()}klick('place');if(placing=='wall'){links();block();for(const u of ents)if(!u.D.b&&!u.D.air&&u.path.length)moveTo(u,...u.path.at(-1));if(G.money[0]>=D.cost)return}stopPlace()}
function train(type){const D=TYPES[type];if(!have(0,D.from))return say('Erst '+TYPES[D.from].n+' bauen');if(G.money[0]<D.cost)return say('Nicht genug Geld');if(G.queue.filter(q=>q.type==type).length>=9)return;G.money[0]-=D.cost;G.queue.push({type,p:0});klick('order')}

/* ---------- Ablauf ---------- */
let mode='';
function setMode(m){mode=mode==m?'':m;stopPlace();$('#rep').classList.toggle('on',mode=='repair');$('#sell').classList.toggle('on',mode=='sell');view.style.cursor=mode?mode=='sell'?'crosshair':'cell':''}
function useMode(o){if(!o||o.team!=0||!o.D.b||o.done<1||o.selling)return;
 if(mode=='sell'){o.selling=true;o.repair=false;if(o.dish){S.remove(o.dish);o.dish=null}}else o.repair=!o.repair&&o.hp<o.D.hp;klick('order')}
function sold(e){e.dead=1;G.money[0]+=Math.round(e.D.cost*.5*e.hp/e.D.hp);S.remove(e.m,e.ring,e.bar,e.ao);if(e.link)S.remove(e.link);ents.splice(ents.indexOf(e),1);sel=sel.filter(s=>s!=e);if(e.D.wall)links();block();klick('place');check()}
const WERKE=['barracks','factory','yard','pad'];let fahne=null;
function sammelpunkt(){const e=sel.length==1&&sel[0].team==0&&sel[0].rally?sel[0]:null;
 if(!fahne){fahne=new T.Group();const m=(g,c)=>{const o=new T.Mesh(g,new T.MeshBasicMaterial({color:c,side:2,depthTest:false}));o.renderOrder=3;fahne.add(o);return o};
  m(new T.CylinderGeometry(.1,.1,3.4,6),0xffffff).position.y=1.7;m(new T.PlaneGeometry(1.5,.9),0x3fe060).position.set(.8,2.9,0);m(new T.RingGeometry(.7,1,20),0x3fe060).rotation.x=-Math.PI/2;S.add(fahne)}
 if(!fahne.parent)S.add(fahne);fahne.visible=!!e;if(e)fahne.position.set(e.rally[0],.1,e.rally[1])}
function step(dt){G.t+=dt;const slow=powerOf(0)<0?.4:1;
 for(const from of['barracks','factory','yard','pad']){const q=G.queue.find(q=>TYPES[q.type].from==from),b=have(0,from);if(q&&b){q.p+=dt/TYPES[q.type].time*slow;if(q.p>=1){G.queue.splice(G.queue.indexOf(q),1);const u=spawn(q.type,0,...(TYPES[q.type].air?[b.x,b.z]:out(b,q.type)));if(b.rally&&q.type!='harvester'){u.state='move';moveTo(u,b.rally[0]+Math.random()*4-2,b.rally[1]+Math.random()*4-2)}say(TYPES[q.type].n+' bereit')}}}
 ai(dt);
 for(const e of[...ents]){if(e.dead)continue;const D=e.D;
  if(e.selling){e.done-=dt/2.2;if(e.done<=.03)sold(e);continue}
  if(e.repair){const add=Math.min(D.hp-e.hp,D.hp*dt/10),cost=add/D.hp*D.cost*.4;if(G.money[0]>=cost){e.hp+=add;G.money[0]-=cost;if(Math.random()<dt*9)smoke(e.x+(Math.random()-.5)*D.r,Math.random()*3+.5,e.z+D.r*.7,WELD)}if(e.hp>=D.hp)e.repair=false}
  if(e.done<1){e.done+=dt/D.time*(e.team?1:slow);e.hp=Math.min(D.hp,e.hp+D.hp*.9*dt/D.time);if(e.done>=1){e.done=1;if(e.team==0){say(D.n+' fertig');if(e.type=='refinery')spawn('harvester',0,...exit(e))}}continue}
  e.cd-=dt;
  if(e.target&&(e.target.dead||(!e.forced&&Math.hypot(e.target.x-e.x,e.target.z-e.z)>D.sight+4)))e.target=null,e.forced=0;
  if(D.dmg&&!e.target&&e.cd<=0){let best=Math.max(D.sight,D.range)*(e.path.length?.7:1);for(const o of ents)if(o.team!=e.team&&!(o.D.air&&D.va===0)&&!(o.D.wall&&(!e.team||D.b||e.path.length||Math.hypot(o.x-e.x,o.z-e.z)>6))){const d=Math.hypot(o.x-e.x,o.z-e.z)-o.D.r;if(d<(D.b?D.range:best)){best=d;e.target=o}}if(!e.target)e.cd=.3}
  if(e.target){const t=e.target,d=Math.hypot(t.x-e.x,t.z-e.z)-t.D.r;
   if(d<=D.range){if(e.forced||!e.path.length)e.path=[];e.a=Math.atan2(-(t.z-e.z),t.x-e.x);if(e.cd<=0){e.cd=D.rate;shoot(e,t)}}
   else if(!D.b&&!(e.repath>G.t)&&(e.forced||!e.path.length)){e.repath=G.t+1.2;moveTo(e,t.x,t.z)}else if(D.b)e.target=null}
  if(e.type=='harvester')harvest(e,dt);
  if(D.heal){const o=ents.find(o=>o!=e&&o.team==e.team&&o.D.inf&&o.hp<o.D.hp&&Math.hypot(o.x-e.x,o.z-e.z)<D.range);if(o){o.hp=Math.min(o.D.hp,o.hp+D.heal*dt);if(Math.random()<dt*3)puff(o.x,2.5,o.z,.25,0x60ff70,.5,2)}}
  if(!D.b&&e.path.length){const[x,z]=e.path[0],dx=x-e.x,dz=z-e.z,d=Math.hypot(dx,dz),off=e.va==null||D.inf?0:Math.abs(Math.atan2(Math.sin(Math.atan2(-dz,dx)-e.va),Math.cos(Math.atan2(-dz,dx)-e.va))),s=D.speed*dt*Math.max(.15,1-off/1.6);if(d<=s){e.path.shift();e.x=x;e.z=z}else{e.x+=dx/d*s;e.z+=dz/d*s;e.a=Math.atan2(-dz,dx)}}
 }
 const us=ents.filter(e=>!e.D.b);for(let i=0;i<us.length;i++)for(let j=i+1;j<us.length;j++){const a=us[i],b=us[j];if(!a.D.air!=!b.D.air)continue;const dx=b.x-a.x,dz=b.z-a.z,min=(a.D.r+b.D.r)*.95,d=Math.hypot(dx,dz)||.01;if(d<min){const p=(min-d)*Math.min(1,dt*4)/2,px=dx/d*p,pz=dz/d*p;if(a.D.air||!(a.D.sea?seaGrid:blocked)[idx(a.x-px,a.z-pz)])a.x-=px,a.z-=pz;if(b.D.air||!(b.D.sea?seaGrid:blocked)[idx(b.x+px,b.z+pz)])b.x+=px,b.z+=pz}}
 for(const f of fields){if(f.amount<25000)f.amount+=dt*4;f.g.scale.setScalar(Math.max(.05,Math.min(1,f.amount/8000)));f.g.visible=f.amount>0}}
function harvest(e,dt){const near=()=>fields.filter(f=>f.amount>500).sort((a,b)=>Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z))[0];
 if(e.state=='idle'){if(e.load>=1)e.state='home';else if(e.field=near()){e.state='toField';moveTo(e,e.field.x+Math.random()*4-2,e.field.z+Math.random()*4-2)}}
 else if(e.state=='move'&&!e.path.length)e.state='wait';
 else if(e.state=='toField'){if(Math.hypot(e.field.x-e.x,e.field.z-e.z)<6){e.state='dig';e.path=[]}else if(!e.path.length)e.state='idle'}
 else if(e.state=='dig'){e.load+=dt/8;e.field.amount-=dt*60;if(Math.random()<dt*4)puff(e.x,1,e.z,.3,0x70e8ff,.5,2);if(e.load>=1)e.state='home'}
 else if(e.state=='home'){const r=have(e.team,'refinery')||have(e.team,'hq');if(!r)return;if(Math.hypot(r.x-e.x,r.z-e.z)<r.D.r+4){G.money[e.team]+=Math.round(600*e.load);e.load=0;e.state='idle';e.path=[]}else if(!e.path.length)moveTo(e,...exit(r))}}
function ai(dt){const d=G.d;G.enemyT-=dt;if(G.enemyT<=0){G.enemyT=[20,13,8][d]*Math.max(.6,1-G.t/1500);const army=ents.filter(e=>e.team==1&&!e.D.b).length;if(army<[14,22,30][d]){const tankTurn=++G.n%3==0,b=have(1,tankTurn?'factory':'barracks')||have(1,'barracks')||have(1,'factory');if(b)spawn((l=>l[Math.random()*l.length|0])(b.type=='factory'?['tank','tank','scout','flak','heavy','rockettank']:['man','man','man','mg','rocket','sniper']),1,...exit(b))}}
 const y=have(1,'yard');if(y&&(G.subT=(G.subT??60)-dt)<=0){G.subT=[75,55,40][d];const w=berth(y);if(w&&ents.filter(e=>e.team==1&&e.D.sea).length<2+d)spawn(['hunter','sub','destroyer','destroyer','cruiser','msub','battleship','carrier'][Math.random()*[4,6,8][d]|0],1,...w)}
 const hp=have(1,'pad');if(hp&&(G.heliT=(G.heliT??90)-dt)<=0){G.heliT=[90,65,45][d];if(ents.filter(e=>e.team==1&&e.D.air).length<1+d)spawn(Math.random()<.6?'heli':'theli',1,hp.x,hp.z)}
 G.wave-=dt;if(G.wave<=0){G.wave=[110,85,65][d];const army=ents.filter(e=>e.team==1&&!e.D.b),send=army.slice(0,Math.floor(army.length*.7)),targets=ents.filter(e=>e.team==0&&e.D.b&&!e.D.wall);if(send.length&&targets.length){const t=targets[Math.random()*targets.length|0];for(const e of send){e.forced=0;e.target=null;moveTo(e,t.x+Math.random()*8-4,t.z+t.D.r+2+Math.random()*4)}say('Feindlicher Angriff')}}}

function look(){vis.fill(0);for(const e of ents)if(e.team==0){const r=e.D.sight/CELL,x=cell(e.x),z=cell(e.z);for(let b=Math.max(0,z-r|0);b<=Math.min(N-1,z+r);b++)for(let a=Math.max(0,x-r|0);a<=Math.min(N-1,x+r);a++)if((a-x)**2+(b-z)**2<=r*r)vis[b*N+a]=seen[b*N+a]=1;if(!G.fog){vis.fill(1);seen.fill(1)}}
 const img=fogX.createImageData(N,N);for(let i=0;i<N*N;i++)img.data[i*4+3]=!G.fog||vis[i]||SEA&&seaGrid&&!seaGrid[i]?0:seen[i]?90:235;fogX.putImageData(img,0,0);fogT.needsUpdate=true}
function draw(dt){
 for(const e of ents){const i=idx(e.x,e.z),show=e.team==0||(e.D.b?seen[i]:vis[i]);e.m.visible=!!show;e.m.position.set(e.x,0,e.z);if(!e.D.b||e.D.rot){if(e.va==null)e.va=e.a;const d=Math.atan2(Math.sin(e.a-e.va),Math.cos(e.a-e.va)),m=(e.D.inf?9:e.type=='turret'?3.5:2.8)*dt;e.va+=Math.max(-m,Math.min(m,d));if(!D0(e).spr&&!D0(e).gs)e.m.rotation.y=e.va}
  if(e.D.gs)rise(e);else e.m.scale.y=e.done<1?Math.max(.08,e.done):1;const s=sel.includes(e);e.ring.visible=s;e.ring.position.x=e.x;e.ring.position.z=e.z;e.ao.visible=!!show&&!e.D.gs&&!e.D.wall;e.ao.position.set(e.x,.08,e.z);
  animate(e,dt,!!show);
  e.bar.visible=!!show&&(s||e.hp<e.D.hp||e.done<1);const q=Math.max(0,e.hp/e.D.hp),w=Math.max(1.6,e.D.r*1.2);e.bar.scale.set(w*q,.16,1);e.bar.position.set(e.x,e.D.b?e.D.r*1.3+2:e.D.inf?3.9:4.6,e.z);e.bar.material.color.setHex(e.repair?0xffffff:e.done<1?0x60b0ff:q>.5?0x55e060:q>.25?0xffc030:0xff4030)}
 life(dt);wreckStep(dt);oreMat.forEach((m,i)=>m.emissiveIntensity=.25+Math.sin(performance.now()/500+i*2)*.15);for(const f of fields)if(f.g.visible&&seen[idx(f.x,f.z)]&&often(9,dt))smoke(f.x+Math.random()*8-4,.8+Math.random()*1.5,f.z+Math.random()*8-4,GLINT);
 effects(dt);for(const f of[...fx]){if(f.t){fly(f,dt)}else{f.life-=dt;f.m.position.y+=f.vy*dt;f.m.scale.setScalar(f.s*(1+(1-f.life/f.max)*(f.grow-1)));f.m.material.opacity=Math.max(0,f.life/f.max);if(f.life<=0){S.remove(f.m);f.m.material.dispose();fx.splice(fx.indexOf(f),1)}}}}

/* ---------- Leben: Rauch, Feuer, Staub, Bewegung ---------- */
const soft=(()=>{const v=document.createElement('canvas');v.width=v.height=128;const x=v.getContext('2d');for(let i=0;i<26;i++){const a=Math.random()*6.3,r=Math.random()*30,px=64+Math.cos(a)*r,py=64+Math.sin(a)*r,g=x.createRadialGradient(px,py,0,px,py,32);g.addColorStop(0,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}return new T.CanvasTexture(v)})();
let parts=[];const WIND=[1.5,-.9];
function smoke(x,y,z,o){if(parts.length>MAXP[OPT.gfx])return;const s=new T.Sprite(new T.SpriteMaterial({map:soft,color:o.c,transparent:true,depthWrite:false,rotation:Math.random()*6,blending:o.add?T.AdditiveBlending:T.NormalBlending}));s.position.set(x+(Math.random()-.5)*.4,y,z+(Math.random()-.5)*.4);s.renderOrder=3;S.add(s);parts.push({s,o,t:0,spin:Math.random()-.5})}
function life(dt){for(let i=parts.length;i--;){const p=parts[i],o=p.o;p.t+=dt;const q=p.t/o.life;if(q>=1){S.remove(p.s);p.s.material.dispose();parts.splice(i,1);continue}
  p.s.position.x+=WIND[0]*o.wind*q*dt;p.s.position.z+=WIND[1]*o.wind*q*dt;p.s.position.y+=o.up*dt;p.s.scale.setScalar(o.from+(o.to-o.from)*q);p.s.material.opacity=o.a*Math.min(1,q*6)*(1-q);p.s.material.rotation+=p.spin*dt}}
const STEAM={c:0xf2f2ee,life:3.8,up:2,wind:1.4,from:1.1,to:3.8,a:.34},SOOT={c:0x55534f,life:4.5,up:1.8,wind:1.5,from:.7,to:4,a:.8},FIRE={c:0xff8a20,life:.7,up:3,wind:.3,from:1.6,to:.4,a:.95,add:1},DUST={c:0xb59a6c,life:1.1,up:.5,wind:.3,from:.8,to:2.8,a:.55},FOAM={c:0xdff4f6,life:1.6,up:0,wind:0,from:1,to:3.6,a:.5},GLINT={c:0xbff8ff,life:.6,up:.3,wind:0,from:.2,to:.9,a:1,add:1},EXH={c:0x333333,life:1,up:1.4,wind:.6,from:.35,to:1.4,a:.5};
const often=(rate,dt)=>Math.random()<rate*dt;
function animate(e,dt,show){if(e.type=='hq'){if(!e.dish&&e.done>=1)e.dish=radar(e);if(e.dish){e.dish.visible=show;e.dish.userData.head.rotation.y+=dt*1.3}}const D=e.D,moving=e.x!=e.px||e.z!=e.pz;e.px=e.x;e.pz=e.z;e.ph=(e.ph||Math.random()*9)+dt;
 if(D.inf)e.m.position.y=0;if(D.sea){e.m.position.y=-.1+Math.sin(e.ph*2)*.05;e.ao.visible=false;if(show&&dt&&often(moving?20:2,dt))smoke(e.x-Math.cos(e.a)*(moving?D.sz*.3:0),0,e.z+Math.sin(e.a)*(moving?D.sz*.3:0),FOAM)}if(D.air){e.m.position.y=5+Math.sin(G.t*2+e.x)*.2;e.ao.scale.setScalar(1.7)}if(D.gate){const open=ents.some(u=>u.team==e.team&&!u.D.b&&!u.D.air&&!u.D.sea&&Math.hypot(u.x-e.x,u.z-e.z)<8);e.open=Math.max(0,Math.min(1,(e.open||0)+(open?dt:-dt)*2));e.m.userData.leaves.forEach((l,i)=>{const k=i?1:-1;l.position.x=k*(1.35+e.open*2.4);l.position.z=e.open*.45})}if(D.rot)frame(e.m,e.va??e.a,0);if(D.spr)frame(e.m,e.va??e.a,D.air?(G.t*24|0)%3:moving?[1,0,2,0][e.ph*6&3]:0);
 if(e.dish){e.dish.visible=!!show&&e.done>=1;e.dish.rotation.y+=dt*1.4}
 e.recoil=Math.max(0,(e.recoil||0)-dt*5);if(!D.b&&!D.inf&&!D.sea&&!D.air){e.m.position.x-=Math.cos(e.a)*e.recoil*.5;e.m.position.z+=Math.sin(e.a)*e.recoil*.5;if(moving)e.m.position.y=Math.sin(e.ph*25)*.04}
 if(!show||e.done<1||!dt)return;const bx=Math.cos(e.a),bz=-Math.sin(e.a);
 if(e.type=='power')for(const k of[-1.72,1.03])if(often(4,dt))smoke(e.x+k,4.1,e.z,STEAM);
 if(e.type=='factory'&&often(G.queue.some(q=>TYPES[q.type].from=='factory')||e.team?6:2,dt))smoke(e.x-3.45,6.4,e.z-2.25,SOOT);
 if(e.type=='refinery'&&often(3,dt))smoke(e.x-2.25,5,e.z-1.2,SOOT);
 if(!D.b&&!D.inf&&!D.sea&&!D.air){if(moving&&often(14,dt))smoke(e.x-bx*2.6,.5,e.z-bz*2.6,DUST);if(often(moving?8:1.5,dt))smoke(e.x-bx*2.9,1.6,e.z-bz*2.9,EXH)}
 if(!D.inf&&e.hp<D.hp*.55){const s=D.b?D.r*.45:.5;if(often(4,dt))smoke(e.x+(Math.random()-.5)*s,D.b?3.5:2,e.z+(Math.random()-.5)*s,SOOT);if(e.hp<D.hp*.35&&often(12,dt))smoke(e.x+(Math.random()-.5)*s,D.b?2.8:1.8,e.z+(Math.random()-.5)*s,FIRE)}}
function radar(e){const g=new T.Group(),head=new T.Group(),mat=c=>new T.MeshStandardMaterial({color:c,metalness:.35,roughness:.45,side:2});
 const mast=new T.Mesh(new T.CylinderGeometry(.12,.2,1.5,8),mat(0x6d7268));mast.position.y=.75;
 const b=new T.Mesh(new T.CylinderGeometry(1.5,1.5,1.15,24,1,true,-.75,1.5),mat(0xd6dbd2));b.position.set(0,1.75,-1.15);
 const arm=new T.Mesh(new T.BoxGeometry(.08,.08,1.2),mat(0x3a3d36));arm.position.set(0,1.75,-.1);
 const tip=new T.Mesh(new T.SphereGeometry(.14,10,8),new T.MeshBasicMaterial({color:e.team?0xff4433:0x55c8ff}));tip.position.set(0,1.75,.5);
 head.add(b,arm,tip);g.add(mast,head);g.position.set(e.x-.6,7.2,e.z-.6);S.add(g);g.userData.head=head;return g}
function dish(e){const g=new T.Group(),m=new T.MeshStandardMaterial({color:0xdddddd,metalness:.4,roughness:.4,side:2});const b=new T.Mesh(new T.SphereGeometry(1.1,16,8,0,7,0,1),m);b.rotation.z=1.9;b.position.y=.4;b.castShadow=true;g.add(b);g.position.set(e.x+2.8,5.2,e.z+2);S.add(g);return g}
let wrecks=[];
function wreck(e){const mat=new T.MeshStandardMaterial({color:0x161412,roughness:1});const g=e.m;g.traverse(m=>{if(m.isMesh&&!m.userData.proxy)m.material=mat;if(m.isSprite)m.material.color.setScalar(.22)});if(!e.D.spr&&!e.D.gs){g.scale.y=e.D.b?.3:.7;g.rotation.z=(Math.random()-.5)*.2}S.add(g);
 const sc=new T.Mesh(new T.CircleGeometry(e.D.r*1.2,20),new T.MeshBasicMaterial({color:0x0c0a08,transparent:true,opacity:.55,depthWrite:false}));sc.rotation.x=-Math.PI/2;sc.position.set(e.x,.06,e.z);S.add(sc);wrecks.push({g,sc,x:e.x,z:e.z,t:e.D.b?25:12})}
function wreckStep(dt){for(let i=wrecks.length;i--;){const w=wrecks[i];w.t-=dt;if(w.t>4&&often(5,dt))smoke(w.x,1,w.z,SOOT);if(w.t>8&&often(5,dt))smoke(w.x,.8,w.z,FIRE);if(w.t<0){S.remove(w.g,w.sc);wrecks.splice(i,1)}}}

const D0=e=>e.D;
/* ---------- Seitenleiste ---------- */
const BUILD=['power','refinery','barracks','factory','yard','pad','wall','gate','mgt','turret','flakt','rockt','harvester','man','mg','rocket','sniper','medic','scout','tank','heavy','rockettank','flak','hunter','sub','msub','destroyer','cruiser','battleship','carrier','heli','theli'];let BTN={},ICON={};
function icons(){const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(180,140);r.toneMapping=T.ACESFilmicToneMapping;const sc=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,.1,100);sc.add(new T.HemisphereLight(0xffffff,0x665544,2.4));const l=new T.DirectionalLight(0xffffff,3);l.position.set(-3,8,5);sc.add(l);
 for(const k of BUILD){const D=TYPES[k];if(D.gs){const c=document.createElement('canvas');c.width=180;c.height=140;const im=ATLAS['g_'+D.gs+0].image,z=D.rot?im.width/8:im.width,q=D.rot?.62:.72;c.getContext('2d').drawImage(im,z*(1-q)/2,z*(D.rot?.22:.14),z*q,z*q*.78,0,0,180,140);ICON[k]=c.toDataURL();continue}if(D.spr){const c=document.createElement('canvas');c.width=180;c.height=140;const im=ATLAS[D.spr].image,z=im.width/(D.inf||D.air?16:8),q=D.inf?.62:D.sea||D.air?.9:.7,col=D.inf?1:D.sea||D.air?2:4;c.getContext('2d').drawImage(im,col*z+z*(1-q)/2,z*(D.inf?.18:D.sea?.12:.14),z*q,z*q*.78,0,0,180,140);ICON[k]=c.toDataURL();continue}const m=model(k,0),b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3()),mid=b.getCenter(new T.Vector3()),h=Math.max(s.x,s.z,s.y)*.62;Object.assign(c,{left:-h*1.28,right:h*1.28,top:h,bottom:-h});c.updateProjectionMatrix();c.position.set(mid.x+20,mid.y+18,mid.z+20);c.lookAt(mid);sc.add(m);r.render(sc,c);ICON[k]=r.domElement.toDataURL();sc.remove(m)}r.dispose()}
function buttons(){if(BTN.power)return;try{icons()}catch(x){fail(x)}for(const k of BUILD){const D=TYPES[k],b=document.createElement('button');b.innerHTML=(ICON[k]?`<img src="${ICON[k]}">`:'')+`<em>${D.n}</em><b>$ ${D.cost}</b><span></span><i style="width:0"></i>`;b.onclick=()=>running&&(D.b?(klick('click'),startPlace(k)):train(k));$('#btns').append(b);BTN[k]=b}
 [['⚒','Bau'],['✪','Soldat'],['⛨','Panzer'],['⚓','Flotte'],['✈','Luft'],['◎','Abwehr']].forEach(([z,n],i)=>{const b=document.createElement('button');b.innerHTML=`<s>${z}</s>${n}`;b.onclick=()=>{tab=i;klick('click')};$('#tabs').append(b)})}
let tab=0;const tabOf=D=>D.wall||D.range&&D.b?5:D.b||!D.from||D.n=='Sammler'?0:D.sea?3:D.air?4:D.inf?1:2;
let miniT=0;const mini=$('#mini').getContext('2d');
const mk=()=>.78*64/HALF;function m2(x,z){return[100+(x-z)*mk(),100+(x+z)*mk()]}
function ui(){$('#money').textContent='$ '+Math.floor(Math.floor(G.money[0]));const p=powerOf(0);$('#power').textContent='Strom: '+p+(p<0?' – zu wenig!':'');$('#power').style.color=p<0?'#f66':'#9c9';
 [...$('#tabs').children].forEach((b,i)=>{b.classList.toggle('on',i==tab);b.hidden=i==3&&!SEA});if(tab==3&&!SEA)tab=0;
 for(const k of BUILD){const D=TYPES[k],q=G.queue.filter(q=>q.type==k);BTN[k].querySelector('span').textContent=q.length?' ×'+q.length:'';BTN[k].querySelector('i').style.width=(q[0]?q[0].p*100:0)+'%';BTN[k].hidden=tabOf(D)!=tab||(k=='yard'||D.sea)&&!SEA;BTN[k].disabled=(D.from&&!have(0,D.from))||G.money[0]<D.cost}
 mini.fillStyle='#000';mini.fillRect(0,0,200,200);mini.save();mini.translate(100,100);mini.rotate(Math.PI/4);const s=mk()*1.414;mini.scale(s,s);mini.fillStyle=SEA?'#1d5a78':'#4c5c2c';mini.fillRect(-HALF,-HALF,HALF*2,HALF*2);if(landMini){if(!landMini.green){const c=document.createElement('canvas');c.width=c.height=landMini.width;const y=c.getContext('2d');y.drawImage(landMini,0,0);y.globalCompositeOperation='source-in';y.fillStyle='#5c7034';y.fillRect(0,0,c.width,c.height);landMini.green=c}mini.drawImage(landMini.green,-HALF,-HALF,HALF*2,HALF*2)}mini.drawImage(fogC,-HALF,-HALF,HALF*2,HALF*2);
 for(const f of fields)if(f.amount>0&&seen[idx(f.x,f.z)]){mini.fillStyle='#6ef';mini.fillRect(f.x-4,f.z-4,8,8)}
 for(const e of ents)if(e.m.visible){mini.fillStyle=e.team?'#f43':'#49f';const k=e.D.b?e.D.r:2;mini.fillRect(e.x-k/1.4,e.z-k/1.4,k*1.4,k*1.4)}mini.restore();
 const[x,y]=m2(cx,cz),a=view.clientWidth/view.clientHeight;mini.strokeStyle='#fff';mini.strokeRect(x-zoom*a*mk()/2,y-zoom*mk()*.86,zoom*a*mk(),zoom*mk()*1.72)}

/* ---------- Maus & Tasten ---------- */
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);let mouse=[0,0],down=null,keys={},inside=false;
function ground(px,py){ray.setFromCamera(new T.Vector2(px/view.clientWidth*2-1,1-py/view.clientHeight*2),C);return ray.ray.intersectPlane(plane,new T.Vector3())}
function screen(e,h=1){const v=new T.Vector3(e.x,h,e.z).project(C);return[(v.x+1)/2*view.clientWidth,(1-v.y)/2*view.clientHeight]}
function pick(px,py){const u=view.clientHeight/zoom;let best=null,bd=1e9;for(const e of ents){if(!e.m.visible)continue;const[x,y]=screen(e,e.D.b?2:1),d=Math.hypot(x-px,y-py);if(d<Math.max(14,e.D.r*u*(e.D.b?1:1.2))&&d<bd){bd=d;best=e}}return best}
view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('mousedown',e=>{if(!running)return;if(mode&&view.contains(e.target)){if(e.button==0)useMode(pick(e.offsetX,e.offsetY));else setMode(mode);return}const p=ground(e.offsetX,e.offsetY);
 if(e.button==2){if(placing)return stopPlace();if(sel.length==1&&sel[0].team==0&&WERKE.includes(sel[0].type)){sel[0].rally=[p.x,p.z];klick('order');return}const o=pick(e.offsetX,e.offsetY),f=fields.find(f=>Math.hypot(f.x-p.x,f.z-p.z)<7);order(sel,p.x,p.z,o&&o.team==1?o:null,f);if(sel.some(s=>!s.D.b))puff(p.x,.3,p.z,.6,o?.team?0xff4030:0x7dff6a,.4)}
 else if(placing)place(p.x,p.z);else down=[e.offsetX,e.offsetY]});
addEventListener('mousemove',e=>{mouse=[e.clientX,e.clientY];inside=true;const b=$('#box');if(down){b.style.display='block';b.style.left=Math.min(down[0],e.clientX)+'px';b.style.top=Math.min(down[1],e.clientY)+'px';b.style.width=Math.abs(e.clientX-down[0])+'px';b.style.height=Math.abs(e.clientY-down[1])+'px'}
 if(ghost){const p=ground(e.clientX,e.clientY);if(placing=='wall'){p.x=snap(p.x);p.z=snap(p.z);if(e.buttons&1&&e.target.closest?.('#view'))place(p.x,p.z)}if(!ghost)return;if(placing=='gate'){p.x=snap(p.x);p.z=snap(p.z);ghost.rotation.y=gateDir(p.x,p.z)}ghost.position.set(p.x,0,p.z);ghost.visible=e.clientX<view.clientWidth;const ok=canPlace(placing,p.x,p.z);ghost.traverse(m=>{if(m.isSprite)m.material.color.setHex(ok?0x90ff90:0xff7060);else m.material?.emissive?.setHex(ok?0x104010:0x801010)})}});
document.addEventListener('mouseleave',e=>{mouse=[e.clientX,e.clientY]}); // Maus oben/unten aus dem Fenster: weiter scrollen
addEventListener('mouseup',e=>{if(!down||e.button)return;$('#box').style.display='none';const[x0,y0]=down,x1=e.clientX,y1=e.clientY;down=null;
 if(Math.hypot(x1-x0,y1-y0)<6){const o=pick(x1,y1);sel=o&&o.team==0?[o]:[]}else sel=ents.filter(u=>{if(u.team||u.D.b)return false;const[x,y]=screen(u);return x>=Math.min(x0,x1)&&x<=Math.max(x0,x1)&&y>=Math.min(y0,y1)&&y<=Math.max(y0,y1)});if(sel.length){follow=true;if(sel[0].D.b)klick('building');else voice(sel,0)}});
view.addEventListener('wheel',e=>{zoom=Math.max(20,Math.min(70,zoom*(e.deltaY>0?1.1:.9)));cam()});
addEventListener('keydown',e=>{keys[e.code]=1;if(!running)return;if(e.code=='KeyH'){const h=ents.find(x=>x.team==0&&x.type=='hq');if(h)cx=h.x,cz=h.z,cam()}if(e.code=='KeyE')sel=ents.filter(u=>u.team==0&&u.D.dmg&&!u.D.b)});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{keys={};inside=false});addEventListener('resize',cam);
$('#mini').onmousedown=$('#mini').oncontextmenu=e=>{e.preventDefault();if(!running)return;const a=(e.offsetX*200/e.target.clientWidth-100)/mk(),b=(e.offsetY*200/e.target.clientHeight-100)/mk(),x=(a+b)/2,z=(b-a)/2;if(e.button==2)order(sel,x,z);else cx=x,cz=z,cam()};
let follow=true;
const pv=new T.Vector3();
let ziel=null;
function verfolge(dt){if(!follow||down){ziel=null;return}if(ziel&&(ziel.dead||!sel.includes(ziel)))ziel=null;
 if(!ziel){const u=sel.find(e=>e.team==0&&!e.D.b&&(e.x!=e.px||e.z!=e.pz));if(!u)return;pv.set(u.x,0,u.z).project(C);if(Math.abs(pv.x)<.4&&Math.abs(pv.y)<.4)return;ziel=u}
 const k=1-Math.exp(-dt*2.2),dx=ziel.x-cx,dz=ziel.z-cz;cx+=dx*k;cz+=dz*k;cam();if(ziel.x==ziel.px&&ziel.z==ziel.pz&&Math.hypot(dx,dz)<1)ziel=null}
function scroll(dt){let h=0,v=0;if(keys.ArrowLeft||keys.KeyA)h--;if(keys.ArrowRight||keys.KeyD)h++;if(keys.ArrowUp||keys.KeyW)v--;if(keys.ArrowDown||keys.KeyS)v++;
 if(inside&&!down){if(mouse[0]<16)h=-1;if(mouse[0]>innerWidth-16)h=1;if(mouse[0]<view.clientWidth){if(mouse[1]<36)v=-1;if(mouse[1]>innerHeight-36)v=1}}
 if(h||v){follow=false;const s=zoom*dt*.9*[.6,1,1.7][OPT.scroll],m=HALF-6;cx=Math.max(-m,Math.min(m,cx+(h+v*1.4)*s*.707));cz=Math.max(-m,Math.min(m,cz+(-h+v*1.4)*s*.707));cam()}}

const MENU={diff:['Schwierigkeit',['Leicht','Normal','Schwer']],map:['Kartengröße',['Klein','Mittel','Groß']],sea:['Gelände',['Festland','Inseln']],land:['Landschaft',['Wiese','Wüste','Schnee']],money:['Startgeld',['Wenig','Normal','Viel']],fog:['Nebel des Krieges',['Aus','An']],
 gfx:['Grafik',['Schnell','Mittel','Schön']],speed:['Spieltempo',['Ruhig','Normal','Flott']],scroll:['Kamera-Tempo',['Langsam','Normal','Schnell']],vol:['Lautstärke',['Aus','Normal','Laut']]};
let started=false;
function page(p){document.body.classList.add('menu');cam();$('#start').dataset.p=p;for(const d of document.querySelectorAll('.page'))d.hidden=d.id!='p-'+p;$('#cont').hidden=!(started||store.getItem('eisenfront'));$('#start').style.display='flex'}
for(const[k,[name,vals]]of Object.entries(MENU)){const row=document.createElement('div');row.className='row';row.innerHTML='<b>'+name+'</b>';vals.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v;b.className=OPT[k]==i?'on':'';b.onclick=()=>{OPT[k]=i;store.setItem('eisenfront-opt',JSON.stringify(OPT));for(const o of row.querySelectorAll('button'))o.className='';b.className='on';if(k=='gfx')applyGfx()};row.append(b)});$(['diff','map','sea','land','money','fog'].includes(k)?'#o-new':'#o-set').append(row)}
$('#start').onclick=e=>{const a=e.target.dataset.a;if(!a)return;AC=AC||new AudioContext();if(a=='cont'){if(started)go(cx,cz);else load()}else if(a=='go')newGame();else page(a)};
function pause(){if(!running)return;save();running=false;page('main')}
$('#menu').onclick=pause;addEventListener('keydown',e=>{if(e.code=='KeyP'||(e.code=='Escape'&&!placing&&!sel.length))pause();else if(e.code=='Escape'){stopPlace();sel=[]}});
$('#rep').onclick=()=>setMode('repair');$('#sell').onclick=()=>setMode('sell');addEventListener('keydown',e=>{if(e.code=='Escape'&&mode)setMode(mode)});
$('#snd').onclick=()=>{soundOn=!soundOn;$('#snd').textContent='Ton: '+(soundOn?'an':'aus')};
addEventListener('beforeunload',save);
// Bilder nacheinander laden: decode() scheitert in manchen Browsern, wenn zu viele grosse Bilder gleichzeitig kommen
const lade=u=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=u});
(async()=>{const fehlt=[];for(const[k,u]of[...Object.entries(FOTO),...Object.entries(SPRITES)]){let im=null;for(let v=0;v<3&&!im;v++)try{im=await lade(u)}catch(x){await new Promise(r=>setTimeout(r,300))}
  if(!im){fehlt.push(k);im=document.createElement('canvas');im.width=im.height=4}if(FOTO[k])IMG[k]=im;else{const t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;ATLAS[k]=t}}
 newGame(true);buttons();page('main');if(fehlt.length)fail('Bilder nicht geladen: '+fehlt.join(' '))})().catch(fail);
let last=performance.now(),lookT=0,saveT=0;
(function loop(now=last){requestAnimationFrame(loop);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 if(running){step(dt*[.75,1,1.4][OPT.speed]);scroll(dt);verfolge(dt);sammelpunkt();if((lookT-=dt)<0){lookT=.25;look()}if((saveT+=dt)>10)saveT=0,save();if((msgT-=dt)<0)$('#msg').textContent=''}
 if(water)water.uniforms.t.value=now/1000;
 if(clouds){clouds.material.map.offset.x-=dt*.012;clouds.material.map.offset.y-=dt*.006}
 const demo=!started&&!running&&!!G;if(demo){cx+=Math.sin(now/9000)*dt*.9;cz+=Math.cos(now/11000)*dt*.7;cam();if((lookT-=dt)<0)lookT=.5,look()}
 if(G){draw(running||demo?dt:0);if((miniT-=dt)<0){miniT=.15;if(BTN.power&&!demo)ui()}}
 render()})();
window.TEST={R,OPT,newGame,get G(){return G},get ents(){return ents},step,look,TYPES,train,startPlace,place:(x,z)=>place(x,z),canPlace,order,draw};
