const $=s=>document.querySelector(s),view=$('#view'),HALF=64,N=64,CELL=2;
const store={getItem:k=>{try{return localStorage.getItem(k)}catch(e){return null}},setItem:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},removeItem:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const R=new T.WebGLRenderer({antialias:true});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;view.append(R.domElement);
const S=new T.Scene();S.background=new T.Color(0x10120c);const C=new T.OrthographicCamera(-1,1,1,-1,1,600);
S.add(new T.HemisphereLight(0xcfe0ff,0x4a3b28,.7));const L=new T.DirectionalLight(0xffdca0,3.1);L.castShadow=true;L.shadow.mapSize.set(4096,4096);Object.assign(L.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:250});S.add(L,L.target);
let zoom=38,cx=0,cz=0;
function cam(){const w=view.clientWidth,h=view.clientHeight,a=w/h;R.setSize(w,h);Object.assign(C,{left:-zoom*a/2,right:zoom*a/2,top:zoom/2,bottom:-zoom/2});C.updateProjectionMatrix();C.position.set(cx+80,80,cz+80);C.lookAt(cx,0,cz);L.position.set(cx-40,45,cz+22);L.target.position.set(cx,0,cz)}

{const sky=new T.Scene();sky.background=new T.Color(0x39424e);const q=(c,y)=>{const m=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshBasicMaterial({color:c,side:2}));m.rotation.x=Math.PI/2;m.position.y=y;sky.add(m)};q(0x1c160e,-6);q(0x8a8272,14);S.environment=new T.PMREMGenerator(R).fromScene(sky).texture}
R.setPixelRatio(Math.min(2,devicePixelRatio));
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
 hq:{n:'Zentrale',hp:2000,r:6,sight:28,power:10,f:hq,b:1},
 power:{n:'Kraftwerk',cost:400,time:8,hp:700,r:4.8,sight:16,power:20,f:power,b:1},
 refinery:{n:'Raffinerie',cost:1200,time:12,hp:1000,r:5.4,sight:18,power:-8,f:refinery,b:1},
 barracks:{n:'Kaserne',cost:500,time:8,hp:800,r:4,sight:16,power:-6,f:barracks,b:1},
 factory:{n:'Panzerwerk',cost:1500,time:15,hp:1200,r:6,sight:18,power:-12,f:factory,b:1},
 turret:{n:'Geschützturm',cost:600,time:8,hp:600,r:2,sight:22,power:-6,f:turret,b:1,range:17,dmg:28,rate:1},
 man:{n:'Soldat',cost:150,time:4,hp:70,r:.8,sight:18,speed:4.5,range:11,dmg:9,rate:.7,f:man,from:'barracks'},
 tank:{n:'Panzer',cost:800,time:10,hp:420,r:2,sight:20,speed:6,range:14,dmg:55,rate:1.8,f:tank,from:'factory'},
 harvester:{n:'Sammler',cost:1000,time:10,hp:500,r:2,sight:16,speed:5,f:harvester,from:'factory'}};
const COL=[OLIVE_(),SAND_()];function OLIVE_(){return 0x56603a}function SAND_(){return 0x9a8458}
const PROTO={};
function model(type,team,st=0){const k=type+team+st;if(!PROTO[k]){seed=11;const D=TYPES[type];let g;if(type=='man'){D.f(0,0,COL[team],0,st);g=S.children.at(-1);g.rotation.y=0}else if(type=='tank'){tank(0,0,COL[team],0);g=S.children.at(-1)}else{D.f(0,0,COL[team]);g=S.children.at(-1)}
 const sc=g.scale.x;PROTO[k]=merge(g);if(!D.b&&sc!=1)PROTO[k].userData.s=1;
 // Fahne in Teamfarbe
 const fl=new T.Mesh(new T.BoxGeometry(.9,.55,.08),new T.MeshBasicMaterial({color:team?0xe03a28:0x2f7cf0}));fl.position.set(D.b?-D.r*.55:-.6,D.b?Math.min(7,D.r*1.2):type=='man'?3.2:3.6,D.b?D.r*.4:0);if(D.b)PROTO[k].add(fl);else{fl.scale.setScalar(.5);PROTO[k].add(fl)}}
 return PROTO[k].clone()}

/* ---------- Welt ---------- */
let G,ents=[],fields=[],fx=[],sel=[],placing=null,ghost=null,blocked,seen,vis,running=false,soundOn=true;
const at=(a,b)=>[(a+b*1.73)*.707,(-a+b*1.73)*.707];
const cell=v=>Math.max(0,Math.min(N-1,Math.floor((v+HALF)/CELL))),idx=(x,z)=>cell(z)*N+cell(x),wpos=i=>(i+.5)*CELL-HALF;
const scenery=new T.Group();S.add(scenery);let trees=[];
function world(){seed=5;
 const cv=document.createElement('canvas');cv.width=cv.height=2048;const X=cv.getContext('2d');X.fillStyle='#667a38';X.fillRect(0,0,2048,2048);
 for(let i=0;i<2200;i++){const x=rnd()*2048,y=rnd()*2048,r=10+rnd()*60,gr=X.createRadialGradient(x,y,0,x,y,r),c=['92,112,44','120,132,60','150,126,78','80,100,40'][i%4];gr.addColorStop(0,`rgba(${c},.8)`);gr.addColorStop(1,`rgba(${c},0)`);X.fillStyle=gr;X.fillRect(x-r,y-r,2*r,2*r)}
 X.lineCap='round';for(const[w,c]of[[70,'#6e563650'],[46,'#7a603c90'],[24,'#8a6e48a0']]){X.strokeStyle=c;X.lineWidth=w;X.beginPath();X.moveTo(300,1550);X.bezierCurveTo(900,1500,900,700,1750,450);X.stroke()}
 for(let i=0;i<200000;i++){X.fillStyle=rnd()<.5?'#0003':'#fff2';X.fillRect(rnd()*2048,rnd()*2048,1,2)}
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const gm=new T.Mesh(new T.PlaneGeometry(HALF*2,HALF*2),new T.MeshStandardMaterial({map:t,roughness:1}));gm.rotation.x=-Math.PI/2;gm.receiveShadow=true;S.add(gm);
 const tuft=new T.InstancedMesh(new T.ConeGeometry(.07,.45,3),new T.MeshStandardMaterial({color:0x7d8c3a}),9000),D=new T.Object3D();for(let i=0;i<9000;i++){D.position.set(rnd()*128-64,.15,rnd()*128-64);D.rotation.set(rnd()*.5-.25,rnd()*6,rnd()*.5-.25);D.scale.setScalar(.5+rnd());D.updateMatrix();tuft.setMatrixAt(i,D.matrix)}tuft.receiveShadow=true;S.add(tuft);
 const protos=[0,1,2].map(()=>{const g=grp(0,0);cyl(g,.2,.3,1.6,0x5a3d26,0,.8,0,6);for(let j=0;j<24;j++){const h=rnd();add(g,new T.IcosahedronGeometry(.34+rnd()*.3,0),[0x2f5224,0x3d6a2c,0x52702e][j%3],(rnd()-.5)*2.2*(1-h*.6),1.4+h*2,(rnd()-.5)*2.2*(1-h*.6))}return merge(g)});
 const groves=[[-10,-20],[12,22],[-45,-15],[46,12],[-20,-50],[22,50],[-55,-50],[55,52],[-5,40],[6,-40],[-58,8],[58,-8]];
 for(const[gx,gz]of groves)for(let i=0;i<14;i++){const x=gx+rnd()*14-7,z=gz+rnd()*14-7;if(Math.abs(x)>62||Math.abs(z)>62)continue;const o=protos[i%3].clone();o.position.set(x,0,z);o.scale.setScalar(.8+rnd()*.5);o.rotation.y=rnd()*6;scenery.add(o);trees.push([x,z])}
 const rock=new T.DodecahedronGeometry(.35),rm=M(0x8b877c);for(let i=0;i<200;i++){const m=new T.Mesh(rock,rm);m.position.set(rnd()*128-64,.1,rnd()*128-64);m.scale.set(.3+rnd(),.3+rnd()*.5,.3+rnd());m.castShadow=true;S.add(m)}}

const clouds=(()=>{const v=document.createElement('canvas');v.width=v.height=512;const x=v.getContext('2d');for(let i=0;i<14;i++){const px=60+Math.random()*390,py=60+Math.random()*390,g=x.createRadialGradient(px,py,0,px,py,60);g.addColorStop(0,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,512,512)}const t=new T.CanvasTexture(v);t.wrapS=t.wrapT=T.RepeatWrapping;const m=new T.Mesh(new T.PlaneGeometry(128,128),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.09;S.add(m);return t})();
const fogC=document.createElement('canvas');fogC.width=fogC.height=N;const fogX=fogC.getContext('2d'),fogT=new T.CanvasTexture(fogC);
const fog=new T.Mesh(new T.PlaneGeometry(HALF*2,HALF*2),new T.MeshBasicMaterial({map:fogT,transparent:true,depthWrite:false}));fog.rotation.x=-Math.PI/2;fog.position.y=.6;fog.renderOrder=1;S.add(fog);

function block(){blocked=new Uint8Array(N*N);for(const[x,z]of trees)blocked[idx(x,z)]=1;for(const e of ents)if(e.D.b){const r=e.D.r*.8;for(let z=e.z-r;z<=e.z+r;z+=1)for(let x=e.x-r;x<=e.x+r;x+=1)blocked[idx(x,z)]=1}}
function path(sx,sz,tx,tz){const s=idx(sx,sz);let t=idx(tx,tz);const g=new Float32Array(N*N).fill(1e9),from=new Int32Array(N*N).fill(-1),open=[[0,s]],tX=t%N,tZ=t/N|0;g[s]=0;let best=s,bh=1e9;
 while(open.length){let mi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[mi][0])mi=i;const c=open[mi][1];open[mi]=open[open.length-1];open.pop();const x=c%N,z=c/N|0,h=Math.hypot(x-tX,z-tZ);if(h<bh){bh=h;best=c}if(c==t)break;
  for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){const a=x+dx,b=z+dz;if(!(dx||dz)||a<0||b<0||a>=N||b>=N)continue;const n=b*N+a;if(blocked[n]||(dx&&dz&&(blocked[z*N+a]||blocked[b*N+x])))continue;const v=g[c]+(dx&&dz?1.414:1);if(v<g[n]){g[n]=v;from[n]=c;open.push([v+Math.hypot(a-tX,b-tZ),n])}}}
 const out=[];for(let c=best;c!=s&&c>=0;c=from[c])out.push([wpos(c%N),wpos(c/N|0)]);out.reverse();if(best==t&&out.length)out[out.length-1]=[tx,tz];
 const free=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let i=1;i<n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;for(const[u,v]of[[.7,0],[-.7,0],[0,.7],[0,-.7]])if(blocked[idx(x+u,z+v)])return false}return true};
 const res=[];let p=[sx,sz];for(let i=0;i<out.length;){let j=out.length-1;while(j>i&&!free(p,out[j]))j--;res.push(p=out[j]);i=j+1}return res}

const blob=(()=>{const v=document.createElement('canvas');v.width=v.height=64;const x=v.getContext('2d'),g=x.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(.6,'rgba(20,14,6,.4)');g.addColorStop(1,'rgba(20,14,6,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(v)})();
function spawn(type,team,x,z,o={}){const D=TYPES[type],m=model(type,team);m.position.set(x,0,z);S.add(m);const e={type,team,D,x,z,hp:D.hp,m,cd:0,path:[],target:null,a:team?Math.PI*.8:-Math.PI*.2,done:1,load:0,state:'idle',...o};
 const ao=new T.Mesh(new T.PlaneGeometry(D.r*(D.b?3:2.6),D.r*(D.b?3:2.6)),new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false}));ao.rotation.x=-Math.PI/2;ao.position.set(0,.08,0);S.add(ao);e.ao=ao;
 const ring=new T.Mesh(new T.RingGeometry(D.r*1.1,D.r*1.1+.2,32),new T.MeshBasicMaterial({color:0x7dff6a,transparent:true,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.2;ring.visible=false;S.add(ring);e.ring=ring;if(type=='hq')e.dish=dish(e);e.px=x;e.pz=z;
 const bar=new T.Sprite(new T.SpriteMaterial({color:0x55e060,depthTest:false}));bar.renderOrder=5;bar.visible=false;S.add(bar);e.bar=bar;ents.push(e);if(D.b)block();return e}
function kill(e){e.dead=1;S.remove(e.m,e.ring,e.bar,e.ao);if(e.dish)S.remove(e.dish);if(e.type!='man')wreck(e);ents.splice(ents.indexOf(e),1);sel=sel.filter(s=>s!=e);boom(e.x,e.z,e.D.b?7:e.type=='man'?.8:3);if(e.D.b)block();
 if(e.team==0)say(e.D.b?'Gebäude verloren':e.type=='man'?'':'Einheit verloren');check()}
function check(){if(!running)return;const has=t=>ents.some(e=>e.team==t&&e.D.b&&e.type!='turret');if(!has(1))end('SIEG!');else if(!has(0))end('Niederlage.')}
function end(t){running=false;store.removeItem('eisenfront');$('#result').textContent=t;$('#cont').style.display='none';$('#start').style.display='flex';say(t)}

const oreGeo=(()=>{const g=new T.LatheGeometry([[0,0],[.34,0],[.4,1.1],[0,1.75]].map(p=>new T.Vector2(...p)),6).toNonIndexed();g.computeVertexNormals();return g})();
const oreMat=[0x2fbfe0,0x58e0d0,0x1f8fd0].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.25,metalness:.55,roughness:.12,flatShading:true,transparent:true,opacity:.93}));
const stone=new T.DodecahedronGeometry(.6),stoneMat=new T.MeshStandardMaterial({color:0x4a4640,roughness:1,flatShading:true});
function addField(x,z,amount){const g=new T.Group();const put=(geo,mat,px,py,pz,sx,sy,sz,rx,rz)=>{const m=new T.Mesh(geo,mat);m.position.set(px,py,pz);m.scale.set(sx,sy,sz);m.rotation.set(rx,rnd()*6,rz);m.castShadow=m.receiveShadow=true;g.add(m)};
 for(let c=0;c<14;c++){const a=rnd()*6.3,r=Math.sqrt(rnd())*5,px=Math.cos(a)*r,pz=Math.sin(a)*r,big=1.25-r/8;
  for(let i=0;i<3;i++)put(stone,stoneMat,px+rnd()*1.4-.7,.1,pz+rnd()*1.4-.7,big,.5*big,big,rnd(),rnd());
  for(let i=0;i<6;i++){const t=i?.45+rnd()*.5:1.2,dx=i?rnd()*1.4-.7:0,dz=i?rnd()*1.4-.7:0;put(oreGeo,oreMat[(c+i)%3],px+dx,.1,pz+dz,t*big,t*big*(.8+rnd()*.6),t*big,dz*.8,-dx*.8)}}
 g.position.set(x,0,z);S.add(g);fields.push({x,z,amount,g})}

function reset(){for(const e of ents){S.remove(e.m,e.ring,e.bar,e.ao);if(e.dish)S.remove(e.dish)}for(const p of parts)S.remove(p.s);for(const w of wrecks)S.remove(w.g,w.sc);parts=[];wrecks=[];for(const f of fields)S.remove(f.g);ents=[];fields=[];sel=[];stopPlace();seen=new Uint8Array(N*N);vis=new Uint8Array(N*N);block()}
function newGame(d){reset();seed=99;G={d,money:[3000,0],t:0,queue:[],wave:[200,150,110][d],n:0,enemyT:20};
 addField(-26,48,20000);addField(26,-48,20000);addField(-44,-40,15000);addField(44,40,15000);addField(0,0,25000);
 spawn('hq',0,-44,34);spawn('power',0,-30,34);spawn('man',0,-36,26);spawn('man',0,-33,27);spawn('tank',0,-38,22);
 spawn('hq',1,44,-34);spawn('power',1,30,-36);spawn('power',1,54,-20);spawn('refinery',1,30,-52);spawn('barracks',1,34,-22);spawn('factory',1,48,-50);spawn('turret',1,26,-24);spawn('turret',1,36,-10);if(d==2)spawn('turret',1,18,-34);
 for(let i=0;i<3+d;i++)spawn('man',1,28+i*2,-16);spawn('tank',1,38,-18);
 go(-38,30)}
function save(){if(!running)return;store.setItem('eisenfront',JSON.stringify({G,seen:Array.from(seen).join(''),cx,cz,f:fields.map(f=>[f.x,f.z,f.amount]),e:ents.map(e=>[e.type,e.team,e.x,e.z,e.hp,e.done,e.load])}))}
function load(){const s=JSON.parse(store.getItem('eisenfront'));reset();G=s.G;seed=99;for(const f of s.f)addField(...f);for(const[t,m,x,z,hp,done,l]of s.e)spawn(t,m,x,z,{hp,done,load:l});seen.set([...s.seen].map(Number));go(s.cx,s.cz)}
function go(x,z){cx=x;cz=z;running=true;$('#start').style.display='none';cam();buttons()}

/* ---------- Ton & Meldungen ---------- */
let AC,lastSay='',msgT=0;
function beep(f,dur,vol,type='noise'){if(!soundOn||!AC)return;const t=AC.currentTime,g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);g.connect(AC.destination);
 if(type=='noise'){const b=AC.createBuffer(1,AC.sampleRate*dur|0,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource(),fl=AC.createBiquadFilter();s.buffer=b;fl.type='lowpass';fl.frequency.value=f;s.connect(fl).connect(g);s.start()}else{const o=AC.createOscillator();o.type=type;o.frequency.value=f;o.connect(g);o.start();o.stop(t+dur)}}
function say(t){if(!t)return;$('#msg').textContent=t;msgT=4;if(soundOn&&window.speechSynthesis&&(t!=lastSay||!speechSynthesis.speaking)){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=1.15;speechSynthesis.speak(u)}lastSay=t}
const onScreen=(x,z)=>Math.hypot(x-cx,z-cz)<zoom*1.1;

/* ---------- Effekte ---------- */
const ball=new T.SphereGeometry(1,8,6);
function puff(x,y,z,s,color,life,vy=0,grow=1){const m=new T.Mesh(ball,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}));m.position.set(x,y,z);m.scale.setScalar(s);S.add(m);fx.push({m,life,max:life,vy,grow,s})}
function boom(x,z,s){for(let i=0;i<8;i++){const a=Math.random()*6,r=Math.random()*s*.6;puff(x+Math.cos(a)*r,1+Math.random()*s*.4,z+Math.sin(a)*r,s*.25+Math.random()*.3,[0xffd050,0xff7a20,0x333333,0x555555][i%4],.5+Math.random()*.8,2,2)}if(onScreen(x,z))beep(s>2?300:700,s>2?.8:.25,s>2?.5:.2)}
function shoot(e,t){e.recoil=1;if(e.type!='man')smoke(e.x+Math.cos(e.a)*4,2.2,e.z-Math.sin(e.a)*4,DUST);const h=e.D.b?2.2:e.type=='man'?1.6:2.3,dx=Math.cos(e.a),dz=-Math.sin(e.a),mx=e.x+dx*(e.type=='man'?1.2:4),mz=e.z+dz*(e.type=='man'?1.2:4),big=e.type!='man';
 puff(mx,h,mz,big?.7:.25,0xffe080,.1);const m=new T.Mesh(ball,new T.MeshBasicMaterial({color:big?0xffb040:0xfff2a0}));m.scale.setScalar(big?.3:.14);m.position.set(mx,h,mz);S.add(m);fx.push({m,t,from:m.position.clone(),p:0,dur:Math.hypot(t.x-mx,t.z-mz)/60+.02,dmg:e.D.dmg,by:e});
 if(onScreen(e.x,e.z))beep(big?500:2500,big?.3:.07,big?.25:.08)}
function hit(t,dmg,by){if(t.dead)return;if(by.type=='man'&&t.type!='man')dmg*=.6;if(by.type!='man'&&t.type=='man')dmg*=.6;t.hp-=dmg;puff(t.x,1.5,t.z,.4,0xff9030,.2);
 if(t.team==0&&t.D.b&&!(G.warn>G.t)){G.warn=G.t+15;say('Die Basis wird angegriffen')}
 if(t.hp<=0)kill(t);else if(t.D.dmg&&!t.target&&!t.path.length&&!by.dead)t.target=by}

/* ---------- Befehle ---------- */
function moveTo(e,x,z){e.path=path(e.x,e.z,x,z)}
function order(units,x,z,enemy,field){let i=0;const n=Math.ceil(Math.sqrt(units.length));for(const e of units){if(e.D.b)continue;e.target=null;e.state='move';
 if(e.type=='harvester'){e.state=field?'toField':'move';e.field=field;moveTo(e,x,z);continue}
 if(enemy){e.target=enemy;e.forced=1;e.path=[]}else{e.forced=0;const k=e.type=='man'?2:4.5;moveTo(e,x+(i%n-(n-1)/2)*k,z+(Math.floor(i/n)-(n-1)/2)*k);i++}}
 if(units.some(e=>!e.D.b)){beep(enemy?520:760,.08,.12,'square')}}
const powerOf=t=>ents.filter(e=>e.team==t&&e.done>=1).reduce((s,e)=>s+(e.D.power||0),0);
const have=(t,type)=>ents.find(e=>e.team==t&&e.type==type&&e.done>=1);
function exit(b){const k=b.D.r+2;for(const[dx,dz]of[[0,1],[1,0],[-.7,.7],[.7,.7],[-1,0],[0,-1]]){const x=b.x+dx*k,z=b.z+dz*k;if(!blocked[idx(x,z)])return[x+Math.random()-.5,z+Math.random()-.5]}return[b.x,b.z+k]}

function canPlace(type,x,z){const D=TYPES[type];if(Math.abs(x)>HALF-D.r||Math.abs(z)>HALF-D.r)return false;if(!ents.some(e=>e.team==0&&e.D.b&&Math.hypot(e.x-x,e.z-z)<26))return false;
 return!ents.some(e=>Math.hypot(e.x-x,e.z-z)<(e.D.b?e.D.r+D.r:D.r+1))&&!trees.some(([a,b])=>Math.hypot(a-x,b-z)<D.r+1)&&!fields.some(f=>f.amount>0&&Math.hypot(f.x-x,f.z-z)<D.r+5)}
function startPlace(type){stopPlace();if(G.money[0]<TYPES[type].cost)return say('Nicht genug Geld');placing=type;ghost=model(type,0);ghost.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;m.material.opacity=.55;m.castShadow=false}});ghost.position.y=-50;S.add(ghost)}
function stopPlace(){placing=null;if(ghost)S.remove(ghost);ghost=null}
function place(x,z){if(!canPlace(placing,x,z))return say('Hier kann nicht gebaut werden');const D=TYPES[placing];G.money[0]-=D.cost;spawn(placing,0,x,z,{done:.02,hp:D.hp*.1});beep(200,.3,.3);stopPlace()}
function train(type){const D=TYPES[type];if(!have(0,D.from))return say('Erst '+TYPES[D.from].n+' bauen');if(G.money[0]<D.cost)return say('Nicht genug Geld');if(G.queue.filter(q=>q.type==type).length>=9)return;G.money[0]-=D.cost;G.queue.push({type,p:0});beep(600,.05,.1,'square')}

/* ---------- Ablauf ---------- */
function step(dt){G.t+=dt;const slow=powerOf(0)<0?.4:1;
 for(const from of['barracks','factory']){const q=G.queue.find(q=>TYPES[q.type].from==from),b=have(0,from);if(q&&b){q.p+=dt/TYPES[q.type].time*slow;if(q.p>=1){G.queue.splice(G.queue.indexOf(q),1);const u=spawn(q.type,0,...exit(b));say(TYPES[q.type].n+' bereit')}}}
 ai(dt);
 for(const e of[...ents]){if(e.dead)continue;const D=e.D;
  if(e.done<1){e.done+=dt/D.time*(e.team?1:slow);e.hp=Math.min(D.hp,e.hp+D.hp*.9*dt/D.time);if(e.done>=1){e.done=1;if(e.team==0){say(D.n+' fertig');if(e.type=='refinery')spawn('harvester',0,...exit(e))}}continue}
  e.cd-=dt;
  if(e.target&&(e.target.dead||(!e.forced&&Math.hypot(e.target.x-e.x,e.target.z-e.z)>D.sight+4)))e.target=null,e.forced=0;
  if(D.dmg&&!e.target&&e.cd<=0){let best=D.sight*(e.path.length?.7:1);for(const o of ents)if(o.team!=e.team){const d=Math.hypot(o.x-e.x,o.z-e.z)-o.D.r;if(d<(D.b?D.range:best)){best=d;e.target=o}}if(!e.target)e.cd=.3}
  if(e.target){const t=e.target,d=Math.hypot(t.x-e.x,t.z-e.z)-t.D.r;
   if(d<=D.range){if(e.forced||!e.path.length)e.path=[];e.a=Math.atan2(-(t.z-e.z),t.x-e.x);if(e.cd<=0){e.cd=D.rate;shoot(e,t)}}
   else if(!D.b&&!(e.repath>G.t)&&(e.forced||!e.path.length)){e.repath=G.t+1.2;moveTo(e,t.x,t.z)}else if(D.b)e.target=null}
  if(e.type=='harvester')harvest(e,dt);
  if(!D.b&&e.path.length){const[x,z]=e.path[0],dx=x-e.x,dz=z-e.z,d=Math.hypot(dx,dz),off=e.va==null||e.type=='man'?0:Math.abs(Math.atan2(Math.sin(Math.atan2(-dz,dx)-e.va),Math.cos(Math.atan2(-dz,dx)-e.va))),s=D.speed*dt*Math.max(.15,1-off/1.6);if(d<=s){e.path.shift();e.x=x;e.z=z}else{e.x+=dx/d*s;e.z+=dz/d*s;e.a=Math.atan2(-dz,dx)}}
 }
 const us=ents.filter(e=>!e.D.b);for(let i=0;i<us.length;i++)for(let j=i+1;j<us.length;j++){const a=us[i],b=us[j],dx=b.x-a.x,dz=b.z-a.z,min=(a.D.r+b.D.r)*.95,d=Math.hypot(dx,dz)||.01;if(d<min){const p=(min-d)*Math.min(1,dt*4)/2,px=dx/d*p,pz=dz/d*p;if(!blocked[idx(a.x-px,a.z-pz)])a.x-=px,a.z-=pz;if(!blocked[idx(b.x+px,b.z+pz)])b.x+=px,b.z+=pz}}
 for(const f of fields){if(f.amount<25000)f.amount+=dt*4;f.g.scale.setScalar(Math.max(.05,Math.min(1,f.amount/8000)));f.g.visible=f.amount>0}}
function harvest(e,dt){const near=()=>fields.filter(f=>f.amount>500).sort((a,b)=>Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z))[0];
 if(e.state=='idle'){if(e.load>=1)e.state='home';else if(e.field=near()){e.state='toField';moveTo(e,e.field.x+Math.random()*4-2,e.field.z+Math.random()*4-2)}}
 else if(e.state=='move'&&!e.path.length)e.state='wait';
 else if(e.state=='toField'){if(Math.hypot(e.field.x-e.x,e.field.z-e.z)<6){e.state='dig';e.path=[]}else if(!e.path.length)e.state='idle'}
 else if(e.state=='dig'){e.load+=dt/8;e.field.amount-=dt*60;if(Math.random()<dt*4)puff(e.x,1,e.z,.3,0x70e8ff,.5,2);if(e.load>=1)e.state='home'}
 else if(e.state=='home'){const r=have(e.team,'refinery')||have(e.team,'hq');if(!r)return;if(Math.hypot(r.x-e.x,r.z-e.z)<r.D.r+4){G.money[e.team]+=Math.round(600*e.load);e.load=0;e.state='idle';e.path=[];if(!e.team)beep(1200,.15,.1,'sine')}else if(!e.path.length)moveTo(e,...exit(r))}}
function ai(dt){const d=G.d;G.enemyT-=dt;if(G.enemyT<=0){G.enemyT=[20,13,8][d]*Math.max(.6,1-G.t/1500);const army=ents.filter(e=>e.team==1&&!e.D.b).length;if(army<[14,22,30][d]){const tankTurn=++G.n%3==0,b=have(1,tankTurn?'factory':'barracks')||have(1,'barracks')||have(1,'factory');if(b)spawn(b.type=='factory'?'tank':'man',1,...exit(b))}}
 G.wave-=dt;if(G.wave<=0){G.wave=[110,85,65][d];const army=ents.filter(e=>e.team==1&&!e.D.b),send=army.slice(0,Math.floor(army.length*.7)),targets=ents.filter(e=>e.team==0&&e.D.b);if(send.length&&targets.length){const t=targets[Math.random()*targets.length|0];for(const e of send){e.forced=0;e.target=null;moveTo(e,t.x+Math.random()*8-4,t.z+t.D.r+2+Math.random()*4)}say('Feindlicher Angriff')}}}

function look(){vis.fill(0);for(const e of ents)if(e.team==0){const r=e.D.sight/CELL,x=cell(e.x),z=cell(e.z);for(let b=Math.max(0,z-r|0);b<=Math.min(N-1,z+r);b++)for(let a=Math.max(0,x-r|0);a<=Math.min(N-1,x+r);a++)if((a-x)**2+(b-z)**2<=r*r)vis[b*N+a]=seen[b*N+a]=1}
 const img=fogX.createImageData(N,N);for(let i=0;i<N*N;i++)img.data[i*4+3]=vis[i]?0:seen[i]?90:235;fogX.putImageData(img,0,0);fogT.needsUpdate=true}
function draw(dt){
 for(const e of ents){const i=idx(e.x,e.z),show=e.team==0||(e.D.b?seen[i]:vis[i]);e.m.visible=!!show;e.m.position.set(e.x,0,e.z);if(!e.D.b||e.type=='turret'){if(e.va==null)e.va=e.a;const d=Math.atan2(Math.sin(e.a-e.va),Math.cos(e.a-e.va)),m=(e.type=='man'?9:e.type=='turret'?3.5:2.8)*dt;e.va+=Math.max(-m,Math.min(m,d));e.m.rotation.y=e.va}
  e.m.scale.y=e.done<1?Math.max(.08,e.done):1;const s=sel.includes(e);e.ring.visible=s;e.ring.position.x=e.x;e.ring.position.z=e.z;e.ao.visible=!!show;e.ao.position.set(e.x,.08,e.z);
  animate(e,dt,!!show);
  e.bar.visible=show&&(s||e.hp<e.D.hp||e.done<1);const q=Math.max(0,e.hp/e.D.hp),w=Math.max(1.6,e.D.r*1.2);e.bar.scale.set(w*q,.25,1);e.bar.position.set(e.x,e.D.b?e.D.r*1.3+2:e.type=='man'?3.6:4,e.z);e.bar.material.color.setHex(e.done<1?0x60b0ff:q>.5?0x55e060:q>.25?0xffc030:0xff4030)}
 life(dt);wreckStep(dt);oreMat.forEach((m,i)=>m.emissiveIntensity=.25+Math.sin(performance.now()/500+i*2)*.15);for(const f of fields)if(f.g.visible&&seen[idx(f.x,f.z)]&&often(9,dt))smoke(f.x+Math.random()*8-4,.8+Math.random()*1.5,f.z+Math.random()*8-4,GLINT);
 for(const f of[...fx]){if(f.t){f.p+=dt/f.dur;f.m.position.lerpVectors(f.from,new T.Vector3(f.t.x,1.5,f.t.z),Math.min(1,f.p));if(f.p>=1){S.remove(f.m);f.m.material.dispose();fx.splice(fx.indexOf(f),1);hit(f.t,f.dmg,f.by)}}else{f.life-=dt;f.m.position.y+=f.vy*dt;f.m.scale.setScalar(f.s*(1+(1-f.life/f.max)*(f.grow-1)));f.m.material.opacity=Math.max(0,f.life/f.max);if(f.life<=0){S.remove(f.m);f.m.material.dispose();fx.splice(fx.indexOf(f),1)}}}}

/* ---------- Leben: Rauch, Feuer, Staub, Bewegung ---------- */
const soft=(()=>{const v=document.createElement('canvas');v.width=v.height=128;const x=v.getContext('2d');for(let i=0;i<26;i++){const a=Math.random()*6.3,r=Math.random()*30,px=64+Math.cos(a)*r,py=64+Math.sin(a)*r,g=x.createRadialGradient(px,py,0,px,py,32);g.addColorStop(0,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}return new T.CanvasTexture(v)})();
let parts=[];const WIND=[1.5,-.9];
function smoke(x,y,z,o){if(parts.length>700)return;const s=new T.Sprite(new T.SpriteMaterial({map:soft,color:o.c,transparent:true,depthWrite:false,rotation:Math.random()*6,blending:o.add?T.AdditiveBlending:T.NormalBlending}));s.position.set(x+(Math.random()-.5)*.4,y,z+(Math.random()-.5)*.4);s.renderOrder=3;S.add(s);parts.push({s,o,t:0,spin:Math.random()-.5})}
function life(dt){for(let i=parts.length;i--;){const p=parts[i],o=p.o;p.t+=dt;const q=p.t/o.life;if(q>=1){S.remove(p.s);p.s.material.dispose();parts.splice(i,1);continue}
  p.s.position.x+=WIND[0]*o.wind*q*dt;p.s.position.z+=WIND[1]*o.wind*q*dt;p.s.position.y+=o.up*dt;p.s.scale.setScalar(o.from+(o.to-o.from)*q);p.s.material.opacity=o.a*Math.min(1,q*6)*(1-q);p.s.material.rotation+=p.spin*dt}}
const STEAM={c:0xf2f2ee,life:6,up:2.2,wind:1.6,from:1.6,to:7,a:.95},SOOT={c:0x55534f,life:4.5,up:1.8,wind:1.5,from:.7,to:4,a:.8},FIRE={c:0xff8a20,life:.7,up:3,wind:.3,from:1.6,to:.4,a:.95,add:1},DUST={c:0xb59a6c,life:1.1,up:.5,wind:.3,from:.8,to:2.8,a:.55},GLINT={c:0xbff8ff,life:.6,up:.3,wind:0,from:.2,to:.9,a:1,add:1},EXH={c:0x333333,life:1,up:1.4,wind:.6,from:.35,to:1.4,a:.5};
const often=(rate,dt)=>Math.random()<rate*dt;
function animate(e,dt,show){const D=e.D,moving=e.x!=e.px||e.z!=e.pz;e.px=e.x;e.pz=e.z;e.ph=(e.ph||Math.random()*9)+dt;
 if(e.type=='man'){const f=moving?[1,0,-1,0][e.ph*7&3]:0;if(f!=(e.frame||0)){e.frame=f;S.remove(e.m);e.m=model('man',e.team,f);S.add(e.m);e.m.position.set(e.x,0,e.z);e.m.rotation.y=e.va??e.a}e.m.position.y=moving?Math.abs(Math.sin(e.ph*11))*.12:0}
 if(e.dish){e.dish.visible=show&&e.done>=1;e.dish.rotation.y+=dt*1.4}
 e.recoil=Math.max(0,(e.recoil||0)-dt*5);if(!D.b&&e.type!='man'){e.m.position.x-=Math.cos(e.a)*e.recoil*.5;e.m.position.z+=Math.sin(e.a)*e.recoil*.5;if(moving)e.m.position.y=Math.sin(e.ph*25)*.04}
 if(!show||e.done<1||!dt)return;const bx=Math.cos(e.a),bz=-Math.sin(e.a);
 if(e.type=='power')for(const k of[-2,1.2])if(often(7,dt))smoke(e.x+k,4.8,e.z,STEAM);
 if(e.type=='factory'&&often(G.queue.some(q=>TYPES[q.type].from=='factory')||e.team?6:2,dt))smoke(e.x-4,7.4,e.z-2.6,SOOT);
 if(e.type=='refinery'&&often(3,dt))smoke(e.x-2.6,5.8,e.z-1.4,SOOT);
 if(!D.b&&e.type!='man'){if(moving&&often(14,dt))smoke(e.x-bx*2.6,.5,e.z-bz*2.6,DUST);if(often(moving?8:1.5,dt))smoke(e.x-bx*2.9,1.6,e.z-bz*2.9,EXH)}
 if(e.type!='man'&&e.hp<D.hp*.55){const s=D.b?D.r*.45:.5;if(often(4,dt))smoke(e.x+(Math.random()-.5)*s,D.b?3.5:2,e.z+(Math.random()-.5)*s,SOOT);if(e.hp<D.hp*.35&&often(12,dt))smoke(e.x+(Math.random()-.5)*s,D.b?2.8:1.8,e.z+(Math.random()-.5)*s,FIRE)}}
function dish(e){const g=new T.Group(),m=new T.MeshStandardMaterial({color:0xdddddd,metalness:.4,roughness:.4,side:2});const b=new T.Mesh(new T.SphereGeometry(1.1,16,8,0,7,0,1),m);b.rotation.z=1.9;b.position.y=.4;b.castShadow=true;g.add(b);g.position.set(e.x+2.8,5.2,e.z+2);S.add(g);return g}
let wrecks=[];
function wreck(e){const mat=new T.MeshStandardMaterial({color:0x161412,roughness:1});const g=e.m;g.traverse(m=>{if(m.isMesh)m.material=mat});g.scale.y=e.D.b?.3:.7;g.rotation.z=(Math.random()-.5)*.2;S.add(g);
 const sc=new T.Mesh(new T.CircleGeometry(e.D.r*1.2,20),new T.MeshBasicMaterial({color:0x0c0a08,transparent:true,opacity:.55,depthWrite:false}));sc.rotation.x=-Math.PI/2;sc.position.set(e.x,.06,e.z);S.add(sc);wrecks.push({g,sc,x:e.x,z:e.z,t:e.D.b?25:12})}
function wreckStep(dt){for(let i=wrecks.length;i--;){const w=wrecks[i];w.t-=dt;if(w.t>4&&often(5,dt))smoke(w.x,1,w.z,SOOT);if(w.t>8&&often(5,dt))smoke(w.x,.8,w.z,FIRE);if(w.t<0){S.remove(w.g,w.sc);wrecks.splice(i,1)}}}

/* ---------- Seitenleiste ---------- */
const BUILD=['power','refinery','barracks','factory','turret','man','tank','harvester'];let BTN={},ICON={};
function icons(){const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(180,140);r.toneMapping=T.ACESFilmicToneMapping;const sc=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,.1,100);sc.add(new T.HemisphereLight(0xffffff,0x665544,2.4));const l=new T.DirectionalLight(0xffffff,3);l.position.set(-3,8,5);sc.add(l);
 for(const k of BUILD){const m=model(k,0),b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3()),mid=b.getCenter(new T.Vector3()),h=Math.max(s.x,s.z,s.y)*.62;Object.assign(c,{left:-h*1.28,right:h*1.28,top:h,bottom:-h});c.updateProjectionMatrix();c.position.set(mid.x+20,mid.y+18,mid.z+20);c.lookAt(mid);sc.add(m);r.render(sc,c);ICON[k]=r.domElement.toDataURL();sc.remove(m)}r.dispose()}
function buttons(){if(BTN.power)return;icons();for(const k of BUILD){const D=TYPES[k],b=document.createElement('button');b.innerHTML=`<img src="${ICON[k]}">${D.n}<br>$${D.cost}<span></span><i style="width:0"></i>`;b.onclick=()=>running&&(D.b?startPlace(k):train(k));$('#btns').append(b);BTN[k]=b}}
let miniT=0;const mini=$('#mini').getContext('2d');
function m2(x,z){return[100+(x-z)*.78,100+(x+z)*.78]}
function ui(){$('#money').textContent='$ '+Math.floor(G.money[0]);const p=powerOf(0);$('#power').textContent='Strom: '+p+(p<0?' – zu wenig!':'');$('#power').style.color=p<0?'#f66':'#9c9';
 for(const k of BUILD){const D=TYPES[k],q=G.queue.filter(q=>q.type==k);BTN[k].querySelector('span').textContent=q.length?' ×'+q.length:'';BTN[k].querySelector('i').style.width=(q[0]?q[0].p*100:0)+'%';BTN[k].disabled=(D.from&&!have(0,D.from))||G.money[0]<D.cost}
 mini.fillStyle='#000';mini.fillRect(0,0,200,200);mini.save();mini.translate(100,100);mini.rotate(Math.PI/4);const s=.78*1.414;mini.scale(s,s);mini.fillStyle='#4c5c2c';mini.fillRect(-64,-64,128,128);mini.drawImage(fogC,-64,-64,128,128);
 for(const f of fields)if(f.amount>0&&seen[idx(f.x,f.z)]){mini.fillStyle='#6ef';mini.fillRect(f.x-4,f.z-4,8,8)}
 for(const e of ents)if(e.m.visible){mini.fillStyle=e.team?'#f43':'#49f';const k=e.D.b?e.D.r:2;mini.fillRect(e.x-k/1.4,e.z-k/1.4,k*1.4,k*1.4)}mini.restore();
 const[x,y]=m2(cx,cz),a=view.clientWidth/view.clientHeight;mini.strokeStyle='#fff';mini.strokeRect(x-zoom*a*.39,y-zoom*.67,zoom*a*.78,zoom*1.34)}

/* ---------- Maus & Tasten ---------- */
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);let mouse=[0,0],down=null,keys={},inside=false;
function ground(px,py){ray.setFromCamera(new T.Vector2(px/view.clientWidth*2-1,1-py/view.clientHeight*2),C);return ray.ray.intersectPlane(plane,new T.Vector3())}
function screen(e,h=1){const v=new T.Vector3(e.x,h,e.z).project(C);return[(v.x+1)/2*view.clientWidth,(1-v.y)/2*view.clientHeight]}
function pick(px,py){const u=view.clientHeight/zoom;let best=null,bd=1e9;for(const e of ents){if(!e.m.visible)continue;const[x,y]=screen(e,e.D.b?2:1),d=Math.hypot(x-px,y-py);if(d<Math.max(14,e.D.r*u*(e.D.b?1:1.2))&&d<bd){bd=d;best=e}}return best}
view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('mousedown',e=>{if(!running)return;const p=ground(e.offsetX,e.offsetY);
 if(e.button==2){if(placing)return stopPlace();const o=pick(e.offsetX,e.offsetY),f=fields.find(f=>Math.hypot(f.x-p.x,f.z-p.z)<7);order(sel,p.x,p.z,o&&o.team==1?o:null,f);if(sel.some(s=>!s.D.b))puff(p.x,.3,p.z,.6,o?.team?0xff4030:0x7dff6a,.4)}
 else if(placing)place(p.x,p.z);else down=[e.offsetX,e.offsetY]});
addEventListener('mousemove',e=>{mouse=[e.clientX,e.clientY];inside=true;const b=$('#box');if(down){b.style.display='block';b.style.left=Math.min(down[0],e.clientX)+'px';b.style.top=Math.min(down[1],e.clientY)+'px';b.style.width=Math.abs(e.clientX-down[0])+'px';b.style.height=Math.abs(e.clientY-down[1])+'px'}
 if(ghost){const p=ground(e.clientX,e.clientY);ghost.position.set(p.x,0,p.z);ghost.visible=e.clientX<view.clientWidth;const ok=canPlace(placing,p.x,p.z);ghost.traverse(m=>{if(m.isMesh)m.material.emissive.setHex(ok?0x104010:0x801010)})}});
document.addEventListener('mouseleave',()=>inside=false);
addEventListener('mouseup',e=>{if(!down||e.button)return;$('#box').style.display='none';const[x0,y0]=down,x1=e.clientX,y1=e.clientY;down=null;
 if(Math.hypot(x1-x0,y1-y0)<6){const o=pick(x1,y1);sel=o&&o.team==0?[o]:[]}else sel=ents.filter(u=>{if(u.team||u.D.b)return false;const[x,y]=screen(u);return x>=Math.min(x0,x1)&&x<=Math.max(x0,x1)&&y>=Math.min(y0,y1)&&y<=Math.max(y0,y1)});if(sel.length)beep(900,.05,.08,'square')});
view.addEventListener('wheel',e=>{zoom=Math.max(20,Math.min(75,zoom*(e.deltaY>0?1.1:.9)));cam()});
addEventListener('keydown',e=>{keys[e.code]=1;if(!running)return;if(e.code=='Escape'){stopPlace();sel=[]}if(e.code=='KeyH'){const h=ents.find(x=>x.team==0&&x.type=='hq');if(h)cx=h.x,cz=h.z,cam()}if(e.code=='KeyE')sel=ents.filter(u=>u.team==0&&u.D.dmg&&!u.D.b)});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{keys={};inside=false});addEventListener('resize',cam);
$('#mini').onmousedown=$('#mini').oncontextmenu=e=>{e.preventDefault();if(!running)return;const a=(e.offsetX-100)/.78,b=(e.offsetY-100)/.78,x=(a+b)/2,z=(b-a)/2;if(e.button==2)order(sel,x,z);else cx=x,cz=z,cam()};
function scroll(dt){let h=0,v=0;if(keys.ArrowLeft||keys.KeyA)h--;if(keys.ArrowRight||keys.KeyD)h++;if(keys.ArrowUp||keys.KeyW)v--;if(keys.ArrowDown||keys.KeyS)v++;
 if(inside&&!down){if(mouse[0]<4)h=-1;if(mouse[0]>innerWidth-4)h=1;if(mouse[1]<4)v=-1;if(mouse[1]>innerHeight-4)v=1}
 if(h||v){const s=zoom*dt*.9;cx=Math.max(-58,Math.min(58,cx+(h+v*1.4)*s*.707));cz=Math.max(-58,Math.min(58,cz+(-h+v*1.4)*s*.707));cam()}}

$('#start').onclick=e=>{const b=e.target;if(b.tagName!='BUTTON')return;AC=AC||new AudioContext();if(b.id=='cont'){if(G&&ents.length)go(cx,cz);else load()}else newGame(+b.dataset.d)};
$('#menu').onclick=()=>{if(!running)return;save();running=false;$('#cont').style.display='';$('#result').textContent='Pause';$('#start').style.display='flex'};
$('#snd').onclick=()=>{soundOn=!soundOn;$('#snd').textContent='Ton: '+(soundOn?'an':'aus')};
addEventListener('beforeunload',save);
world();if(!store.getItem('eisenfront'))$('#cont').style.display='none';cam();
let last=performance.now(),lookT=0,saveT=0;
(function loop(now=last){requestAnimationFrame(loop);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 if(running){step(dt);scroll(dt);if((lookT-=dt)<0){lookT=.25;look()}if((saveT+=dt)>10)saveT=0,save();if((msgT-=dt)<0)$('#msg').textContent=''}
 if(running){clouds.offset.x-=dt*.012;clouds.offset.y-=dt*.006;scenery.children.forEach((t,i)=>{t.rotation.z=Math.sin(now/900+i)*.025})}
 if(G){draw(running?dt:0);if((miniT-=dt)<0){miniT=.15;if(BTN.power)ui()}}
 R.render(S,C)})();
window.TEST={get G(){return G},get ents(){return ents},step,look,TYPES,train,startPlace,place:(x,z)=>place(x,z),canPlace,order,draw};
