import * as T from 'three';
const $=s=>document.querySelector(s), R=Math.random, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const SAVE='aschenmark1';

// ---------- Welt ----------
const scene=new T.Scene(); scene.background=new T.Color(0x93b7d6); scene.fog=new T.Fog(0x93b7d6,60,190);
const cam=new T.PerspectiveCamera(60,innerWidth/innerHeight,.1,500);
const ren=new T.WebGLRenderer({antialias:true}); ren.setSize(innerWidth,innerHeight); ren.setPixelRatio(Math.min(devicePixelRatio,1.5));
ren.shadowMap.enabled=true; document.body.prepend(ren.domElement);
addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight)});
scene.add(new T.HemisphereLight(0xcfe4ff,0x4a5a30,1.6));
const sun=new T.DirectionalLight(0xfff0d0,1.8); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:160}); scene.add(sun,sun.target);

const ZONES=[{n:'Lindenfurt',x:0,z:0,r:22},{n:'Nebelwiesen',x:55,z:10,r:28},{n:'Dornwald',x:-20,z:75,r:32},{n:'Knochenfeld',x:-85,z:-15,r:30},{n:'Glutkrater',x:30,z:-100,r:30}];
const flat=(x,z,c,r)=>Math.max(0,Math.min(1,(Math.hypot(x-c.x,z-c.z)-r)/18));
const H=(x,z)=>{let h=Math.sin(x*.045)*Math.cos(z*.038)*4+Math.sin(x*.11+z*.09)*1.2+Math.sin(z*.017)*3;
 h*=flat(x,z,ZONES[0],20)*(.35+.65*flat(x,z,ZONES[4],22));
 const e=Math.max(0,Math.hypot(x,z)-135); return h+e*e*.04;};
const mat=(c,o={})=>new T.MeshLambertMaterial({color:c,flatShading:true,...o});
{const g=new T.PlaneGeometry(340,340,170,170); g.rotateX(-Math.PI/2);
 const p=g.attributes.position,col=[];const C=c=>new T.Color(c);
 const tint=[C(0x8a7a55),C(0x6f9a45),C(0x35602c),C(0x8d8875),C(0x4a2a22)],base=C(0x5d8a3a);
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);
  const c=base.clone(); ZONES.forEach((Z,k)=>c.lerp(tint[k],1-flat(x,z,Z,Z.r*(k?1:.55))));
  if(Math.abs(z-x*.18)<2.5&&x>0&&x<55) c.set(0x9b845a); if(h>16)c.set(0x8c8c90); if(h>26)c.set(0xf2f4f8);
  c.offsetHSL(0,0,(R()-.5)*.05); col.push(c.r,c.g,c.b);}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.computeVertexNormals();
 const m=new T.Mesh(g,mat(0xffffff,{vertexColors:true})); m.receiveShadow=true; scene.add(m);}

const mesh=(geo,c,x=0,y=0,z=0,par=scene,o)=>{const m=new T.Mesh(geo,mat(c,o));m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d), cone=(r,h,s=7)=>new T.ConeGeometry(r,h,s), cyl=(a,b,h,s=7)=>new T.CylinderGeometry(a,b,h,s), ball=(r,d=0)=>new T.IcosahedronGeometry(r,d);
const solids=[]; const solid=(x,z,r)=>solids.push({x,z,r});
function scatter(n,Z,r,fn){for(let i=0;i<n;i++){const a=R()*7,d=Math.sqrt(R())*r,x=Z.x+Math.cos(a)*d,z=Z.z+Math.sin(a)*d;if(Math.hypot(x,z)>24)fn(x,z,H(x,z))}}
const tree=(x,z,y,dark)=>{const s=.8+R();mesh(cyl(.25*s,.35*s,2*s),0x5b3d24,x,y+s,z);
 for(let k=0;k<3;k++)mesh(cone((1.8-k*.4)*s,1.7*s),dark?0x1f4524:0x3f7a33,x,y+(2.3+k*.9)*s,z);solid(x,z,.45*s)};
scatter(230,{x:0,z:0},135,(x,z,y)=>{if(flat(x,z,ZONES[4],25)>0&&flat(x,z,ZONES[1],20)>0)tree(x,z,y)});
scatter(170,ZONES[2],34,(x,z,y)=>tree(x,z,y,1));
scatter(90,{x:0,z:0},135,(x,z,y)=>{const s=.4+R()*1.3;mesh(ball(s),0x80807a,x,y+s*.3,z).rotation.set(R(),R(),R());if(s>.8)solid(x,z,s*.8)});
scatter(45,ZONES[3],28,(x,z,y)=>{const m=mesh(box(.8,1.4,.25),0x9a9a92,x,y+.6,z);m.rotation.set((R()-.5)*.4,R()*.5,(R()-.5)*.4);solid(x,z,.5)});
scatter(30,ZONES[4],30,(x,z,y)=>mesh(cone(.6+R(),2+R()*5,5),0x2a1a18,x,y+1,z));
scatter(350,{x:0,z:0},120,(x,z,y)=>mesh(ball(.12),[0xffe45c,0xffffff,0xd86bd8,0xe85a4a][R()*4|0],x,y+.15,z).castShadow=false);
function house(x,z,rot,roof){const g=new T.Group();g.position.set(x,H(x,z),z);g.rotation.y=rot;scene.add(g);
 mesh(box(6,3.4,5),0xd8c49a,0,1.7,0,g);mesh(cone(4.8,2.8,4),roof,0,4.8,0,g).rotation.y=Math.PI/4;
 mesh(box(1.1,2,.2),0x5a3a1e,0,1,2.55,g);for(const s of[-2,2])mesh(box(.9,.9,.15),0x335577,s,2,2.55,g);solid(x,z,3.4)}
house(-13,-9,.7,0x9c3b2e);house(12,-13,-.6,0x2e5c9c);house(-14,11,2.2,0x9c6b2e);house(2,-18,0,0x6b3a6b);
mesh(cyl(2,2.3,.9,10),0x999890,0,.45,6);mesh(cyl(1.6,1.6,.1,10),0x3a7ac0,0,.92,6);solid(0,6,2.3);
mesh(new T.CircleGeometry(14,30).rotateX(-Math.PI/2),0xff5a1a,30,.06,-100,scene,{emissive:0x992200,transparent:true,opacity:.55}).castShadow=false;

// ---------- Figuren ----------
function human(body,skin=0xe0b08a){const g=new T.Group(),limb=(x,y,w,h,c)=>{const p=new T.Group();p.position.set(x,y,0);g.add(p);mesh(box(w,h,w),c,0,-h/2,0,p);return p};
 mesh(box(.85,.95,.5),body,0,1.35,0,g);mesh(box(.5,.5,.5),skin,0,2.1,0,g);mesh(box(.56,.18,.56),0x4a2d16,0,2.38,0,g);
 g.legs=[limb(-.22,.9,.3,.9,0x39332c),limb(.22,.9,.3,.9,0x39332c)];g.arms=[limb(-.58,1.78,.24,.85,body),limb(.58,1.78,.24,.85,body)];return g}
function beast(c){const g=new T.Group();mesh(box(.8,.8,1.6),c,0,.95,0,g);mesh(box(.6,.6,.7),c,0,1.35,1,g);
 for(const s of[-.2,.2]){mesh(cone(.12,.35,4),c,s,1.8,.95,g);mesh(ball(.07),0xffcc00,s,1.45,1.36,g)}mesh(box(.15,.15,.8),c,0,1.15,-1.1,g);
 g.legs=[[-.28,.55],[.28,.55],[.28,-.55],[-.28,-.55]].map(([x,z])=>{const p=new T.Group();p.position.set(x,.6,z);g.add(p);mesh(box(.22,.6,.22),c,0,-.3,0,p);return p});return g}
function slime(c){const g=new T.Group();mesh(ball(.9,1),c,0,.7,0,g,{transparent:true,opacity:.85}).scale.y=.75;for(const s of[-.25,.25])mesh(ball(.1),0x102000,s,.9,.8,g);return g}
function golem(c){const g=human(c,c);mesh(cone(.18,.6,5),0x222,-.3,2.6,0,g);mesh(cone(.18,.6,5),0x222,.3,2.6,0,g);mesh(ball(.2),0xffaa00,0,1.5,.3,g,{emissive:0xff6600});return g}
function sword(){const s=new T.Group();mesh(box(.1,.1,1.3),0xd7dde8,0,0,.75,s);mesh(box(.45,.1,.1),0xb89550,0,0,.1,s);s.position.y=-.8;return s}

// ---------- Daten ----------
const KINDS={
 schleim:{n:'Nebelschleim',lv:1,hp:45,dmg:5,f:()=>slime(0x7fd65a),z:1,c:9},
 wolf:{n:'Dornwolf',lv:3,hp:90,dmg:10,f:()=>beast(0x6a6a72),z:2,c:11,s:1},
 knochen:{n:'Knochenwächter',lv:5,hp:160,dmg:16,f:()=>human(0xcfc8b0,0xe8e2cc),z:3,c:10},
 glut:{n:'Glutling',lv:7,hp:240,dmg:23,f:()=>golem(0x7a2a1a),z:4,c:8},
 boss:{n:'Vharok, der Aschenfürst',lv:10,hp:1500,dmg:38,f:()=>golem(0x2a1010),z:4,c:1,s:2.8}};
const QUESTS=[
 {n:'Glibber im Gras',t:'Die Schleime fressen unsere Ernte. Vertreibe sie auf den Nebelwiesen (Osten).',k:'schleim',c:6,xp:150,g:20},
 {n:'Heulen im Wald',t:'Wölfe aus dem Dornwald reißen Schafe.',k:'wolf',c:6,xp:380,g:45},
 {n:'Die Ruhelosen',t:'Die Toten auf dem Knochenfeld (Westen) finden keinen Frieden.',k:'knochen',c:6,xp:700,g:80},
 {n:'Funken der Asche',t:'Im Glutkrater regt sich etwas. Zerschlage die Glutlinge.',k:'glut',c:5,xp:1100,g:120},
 {n:'Der Aschenfürst',t:'Vharok ist erwacht. Rette Aschenmark!',k:'boss',c:1,xp:3000,g:500}];
const SKILLS=[
 {i:'⚔️',n:'Hieb',lv:1,cost:0,cd:1.2,rng:3.2,m:1},
 {i:'💥',n:'Wuchtschlag',lv:2,cost:25,cd:5,rng:3.2,m:2.4},
 {i:'🔥',n:'Feuerlanze',lv:3,cost:30,cd:4,rng:18,m:1.9,bolt:0xff7a20},
 {i:'💚',n:'Heilen',lv:4,cost:40,cd:10,heal:.4},
 {i:'🌪️',n:'Wirbelsturm',lv:6,cost:45,cd:9,rng:5,m:1.8,aoe:1},
 {i:'🧪',n:'Heiltrank',lv:1,cost:0,cd:2,potion:1}];
const SLOTS=['Waffe','Rüstung'], RAR=[['Gewöhnlich','#ddd',1],['Selten','#4af',1.6],['Episch','#c6f',2.5]];

// ---------- Spieler ----------
let P={x:0,z:-4,lv:1,xp:0,gold:10,pot:3,q:0,qn:0,qs:0,eq:{},bag:[]};
try{Object.assign(P,JSON.parse(localStorage.getItem(SAVE)))}catch{}
const maxHp=()=>100+(P.lv-1)*28+(P.eq['Rüstung']?.v||0)*4;
const power=()=>12+(P.lv-1)*3+(P.eq['Waffe']?.v||0);
const need=()=>P.lv*120+P.lv*P.lv*15;
let hp=maxHp(),mana=100,dead=false;
const me=human(0x2f5f9e);me.arms[1].add(sword());scene.add(me);me.position.set(P.x,H(P.x,P.z),P.z);
const save=()=>{if(!P)return;P.x=me.position.x;P.z=me.position.z;localStorage.setItem(SAVE,JSON.stringify(P))};

// ---------- NPCs & Gegner ----------
const npcs=[{n:'Älteste Runhild',role:'quest',x:-4,z:1,c:0x7a3a8a},{n:'Händler Bosko',role:'shop',x:6,z:0,c:0x8a6a2a}];
for(const n of npcs){n.m=human(n.c);n.m.position.set(n.x,H(n.x,n.z),n.z);scene.add(n.m);solid(n.x,n.z,.6)}
const marker=mesh(cone(.3,.8,4),0xffd21a,-4,3.6,1,scene,{emissive:0x996600});marker.rotation.x=Math.PI;
const mobs=[];
for(const[k,K]of Object.entries(KINDS)){const Z=ZONES[K.z];for(let i=0;i<K.c;i++){
 const a=i/K.c*6.28+R(),d=k=='boss'?0:6+R()*(Z.r-8),x=Z.x+Math.cos(a)*d,z=Z.z+Math.sin(a)*d;
 const m=K.f();m.scale.setScalar(K.s||1);m.position.set(x,H(x,z),z);scene.add(m);
 const o={k,K,m,hx:x,hz:z,hp:K.hp,cd:0,aggro:false,dead:0,wx:x,wz:z};m.traverse(c=>c.userData.mob=o);mobs.push(o)}}
const ring=mesh(new T.TorusGeometry(1,.07,4,30).rotateX(Math.PI/2),0xff3030,0,-99,0,scene,{emissive:0x880000});

// ---------- UI ----------
const pops=[],bolts=[];
function log(t,c='#eee'){const d=document.createElement('div');d.style.color=c;d.textContent=t;$('#log').append(d);while($('#log').children.length>7)$('#log').firstChild.remove();setTimeout(()=>d.remove(),12000)}
function pop(pos,t,c){const d=document.createElement('div');d.className='pop';d.style.color=c;d.textContent=t;document.body.append(d);pops.push({d,p:pos.clone().add(V((R()-.5),2.5,0)),t:0})}
let ac;function beep(f,d=.12,type='square'){ac??=new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.value=.04;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
const bar=(v,m,c)=>`<div class="bar"><i style="width:${Math.max(0,v/m*100)}%;background:${c}"></i><span>${Math.ceil(Math.max(0,v))} / ${m}</span></div>`;
const win=$('#win');
function show(html,acts=[]){win.hidden=false;win.innerHTML=html+'<div></div>';const f=win.lastChild;
 for(const[t,fn]of[...acts,['Schließen',()=>win.hidden=true]]){const b=document.createElement('button');b.textContent=t;b.onclick=fn;f.append(b)}}
const itemTxt=i=>`<span style="color:${RAR[i.r][1]}">${i.n}</span> (+${i.v} ${i.s=='Waffe'?'Kraft':'Schutz'})`;
function bag(){show(`<h3>Inventar · ${P.gold} 🪙 · ${P.pot} 🧪</h3>Kraft ${power()} · Leben ${maxHp()}<br>`+SLOTS.map(s=>`${s}: ${P.eq[s]?itemTxt(P.eq[s]):'—'}`).join('<br>')+'<hr>'+(P.bag.map(itemTxt).join('<br>')||'Tasche leer'),
 P.bag.flatMap((it,i)=>[['Anlegen: '+it.n,()=>{P.bag.splice(i,1);if(P.eq[it.s])P.bag.push(P.eq[it.s]);P.eq[it.s]=it;hp=Math.min(hp,maxHp());save();bag()}]]))}
function shop(){show(`<h3>Händler Bosko</h3>Dein Gold: ${P.gold} 🪙 · Tränke: ${P.pot}`,[
 ['Heiltrank (15 🪙)',()=>{if(P.gold>=15){P.gold-=15;P.pot++;save()}shop()}],
 [`Alles in der Tasche verkaufen (${P.bag.reduce((a,i)=>a+i.v*3,0)} 🪙)`,()=>{P.gold+=P.bag.reduce((a,i)=>a+i.v*3,0);P.bag=[];save();shop()}]])}
function questWin(){const q=QUESTS[P.q];
 if(!q)return show('<h3>Älteste Runhild</h3>Aschenmark ist frei. Du bist eine Legende!');
 if(P.qs==0)return show(`<h3>${q.n}</h3>${q.t}<p>${KINDS[q.k].n}: ${q.c}<br>Belohnung: ${q.xp} EP, ${q.g} 🪙`,[['Annehmen',()=>{P.qs=1;P.qn=0;win.hidden=true;save()}]]);
 if(P.qn<q.c)return show(`<h3>${q.n}</h3>Noch nicht fertig: ${P.qn}/${q.c}`);
 show(`<h3>${q.n}</h3>Gut gemacht!`,[['Belohnung nehmen',()=>{P.q++;P.qs=0;P.gold+=q.g;gain(q.xp);beep(660,.4,'triangle');save();questWin()}]])}
function gain(x){P.xp+=x;while(P.xp>=need()&&P.lv<15){P.xp-=need();P.lv++;hp=maxHp();mana=100;log(`Stufe ${P.lv} erreicht!`,'#fd4');beep(880,.5,'triangle');
 SKILLS.filter(s=>s.lv==P.lv).forEach(s=>log(`Neue Fähigkeit: ${s.n}`,'#fd4'))}}
function loot(o){const boss=o.k=='boss',g=2+R()*o.K.lv*3|0;P.gold+=g;log(`+${g} Gold`,'#fd4');
 if(R()<.15){P.pot++;log('Heiltrank gefunden','#6f6')}
 if(boss||R()<.22){const r=boss?2:R()<.07?2:R()<.25?1:0,s=SLOTS[R()*2|0],v=Math.round((2+o.K.lv*1.3)*RAR[r][2]);
  const names=s=='Waffe'?['Klinge','Axt','Säbel']:['Harnisch','Wams','Panzer'];const it={s,r,v,n:`${RAR[r][0]}e ${names[R()*3|0]}`.replace('e Säbel','er Säbel').replace('e Harnisch','er Harnisch').replace('e Panzer','er Panzer').replace('e Wams','es Wams')};
  if(P.bag.length<12){P.bag.push(it);log(`Beute: ${it.n} (I = Inventar)`,RAR[r][1])}else{P.gold+=v*3}}}

// ---------- Kampf ----------
let target=null,gcd=0,swing=0,auto=false;const cds=SKILLS.map(()=>0);
function hurt(o,d){if(o.dead)return;const crit=R()<.12;d=Math.round(d*(.85+R()*.3)*(crit?1.8:1));o.hp-=d;o.aggro=true;pop(o.m.position,d+(crit?'!':''),crit?'#ff4':'#fff');
 if(o.hp<=0){o.dead=o.k=='boss'?180:25;o.m.visible=false;o.aggro=false;if(target==o){target=null;auto=false}
  const x=Math.max(5,Math.round(o.K.lv*18*(P.lv>o.K.lv+3?.3:1)));log(`${o.K.n} besiegt (+${x} EP)`,'#c9f');gain(x);loot(o);
  const q=QUESTS[P.q];if(q&&P.qs&&q.k==o.k&&P.qn<q.c){P.qn++;if(P.qn==q.c)log('Auftrag erfüllt – zurück zu Runhild!','#fd4')}
  if(o.k=='boss')show('<h2>🏆 Sieg!</h2>Vharok ist gefallen. Kehre zu Runhild zurück.');save()}}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function cast(i){const s=SKILLS[i];if(dead||cds[i]>0||(gcd>0&&!s.potion))return;
 if(P.lv<s.lv)return log(`${s.n} ab Stufe ${s.lv}`,'#f88');
 if(mana<s.cost)return log('Nicht genug Mana','#f88');
 if(s.potion){if(!P.pot)return log('Keine Tränke','#f88');if(hp>=maxHp())return;P.pot--;hp=Math.min(maxHp(),hp+maxHp()*.5);pop(me.position,'+Trank','#6f6')}
 else if(s.heal){hp=Math.min(maxHp(),hp+maxHp()*s.heal);pop(me.position,'+'+Math.round(maxHp()*s.heal),'#6f6');beep(520,.3,'sine')}
 else{const list=s.aoe?mobs.filter(o=>!o.dead&&dist(o.m.position,me.position)<s.rng):null;
  if(!list){if(!target)tab();if(!target)return log('Kein Ziel','#f88');
   if(dist(target.m.position,me.position)>s.rng+(target.K.s||1)-1)return i?log('Zu weit weg','#f88'):void(auto=true);
   me.rotation.y=Math.atan2(target.m.position.x-me.position.x,target.m.position.z-me.position.z)}
  swing=.35;auto=true;beep(s.bolt?300:140,.1,s.bolt?'sawtooth':'square');
  if(list)list.forEach(o=>hurt(o,power()*s.m));
  else if(s.bolt){const b=mesh(ball(.3),s.bolt,0,0,0,scene,{emissive:s.bolt});b.position.copy(me.position).y+=1.5;bolts.push({b,o:target,d:power()*s.m})}
  else hurt(target,power()*s.m)}
 mana-=s.cost;cds[i]=s.cd;if(!s.potion)gcd=1;}
function tab(){const l=mobs.filter(o=>!o.dead&&dist(o.m.position,me.position)<30).sort((a,b)=>dist(a.m.position,me.position)-dist(b.m.position,me.position));
 target=l[(l.indexOf(target)+1)%l.length]||null}
function interact(){const n=npcs.find(n=>dist(n,me.position)<4);if(n)n.role=='quest'?questWin():shop();else log('Niemand in der Nähe')}

// ---------- Steuerung ----------
const keys={};let yaw=Math.PI,pitch=.45,zoom=11,drag=null,vy=0,jy=0;
addEventListener('keydown',e=>{keys[e.code]=1;if(e.repeat)return;
 if(/^Digit[1-6]$/.test(e.code))cast(+e.code[5]-1);
 if(e.code=='Tab'){e.preventDefault();tab()}
 if(e.code=='KeyF')interact();if(e.code=='KeyI')win.hidden?bag():win.hidden=true;
 if(e.code=='Escape'){win.hidden?(target=null,auto=false):win.hidden=true}
 if(e.code=='Space'&&jy==0)vy=8});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const cv=ren.domElement;
cv.oncontextmenu=e=>e.preventDefault();
cv.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!drag)return;yaw-=e.movementX*.006;pitch=Math.max(.05,Math.min(1.3,pitch+e.movementY*.005));drag.m+=Math.abs(e.movementX)+Math.abs(e.movementY)};
cv.onpointerup=e=>{if(drag&&drag.m<6){const r=new T.Raycaster();r.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);
  const hit=r.intersectObjects([...mobs.filter(o=>!o.dead).map(o=>o.m),...npcs.map(n=>n.m)],true)[0];
  if(hit){const o=hit.object.userData.mob;if(o){target=o;if(e.button==2)auto=true}else interact()}}drag=null};
cv.onwheel=e=>zoom=Math.max(4,Math.min(22,zoom+e.deltaY*.01));
SKILLS.forEach((s,i)=>{const d=document.createElement('div');d.className='box sk';d.title=`${s.n} (${s.cost} Mana)`;d.innerHTML=`<b>${i+1}</b>${s.i}<i></i>`;d.onclick=()=>cast(i);$('#skills').append(d)});

function move(obj,dx,dz){let x=obj.position.x+dx,z=obj.position.z+dz;
 for(const s of solids){const a=x-s.x,b=z-s.z,d=Math.hypot(a,b),m=s.r+.4;if(d<m&&d>0){x=s.x+a/d*m;z=s.z+b/d*m}}
 const l=Math.hypot(x,z);if(l>145){x*=145/l;z*=145/l}obj.position.x=x;obj.position.z=z}
const walk=(g,t,on)=>g.legs?.forEach((l,i)=>l.rotation.x=on?Math.sin(t*10+(i%2)*Math.PI)*.7:0);

// ---------- Schleife ----------
let last=performance.now(),t=0,uiT=0,saveT=0,zoneName='';
const mc=$('#map').getContext('2d');
function update(dt){t+=dt;gcd-=dt;swing-=dt;for(let i=0;i<cds.length;i++)cds[i]-=dt;
 const fighting=mobs.some(o=>o.aggro);
 if(!dead){mana=Math.min(100,mana+dt*(fighting?5:15));if(!fighting)hp=Math.min(maxHp(),hp+dt*maxHp()*.06);
  const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
  yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*2.4;
  if(f||s){const dx=Math.sin(yaw)*f-Math.cos(yaw)*s,dz=Math.cos(yaw)*f+Math.sin(yaw)*s,l=Math.hypot(dx,dz),v=(keys.ShiftLeft?12:8)*dt;
   move(me,dx/l*v,dz/l*v);me.rotation.y=Math.atan2(dx,dz)}
  walk(me,t,f||s);vy-=22*dt;jy=Math.max(0,jy+vy*dt);if(jy==0)vy=0;
  me.position.y=H(me.position.x,me.position.z)+jy;
  me.arms[1].rotation.x=swing>0?-2.4*Math.sin(swing*9):0;
  if(auto&&target&&gcd<=0&&cds[0]<=0&&dist(target.m.position,me.position)<=3.2+(target.K.s||1)-1)cast(0);}
 for(const o of mobs){const m=o.m,K=o.K;
  if(o.dead){if((o.dead-=dt)<=0){o.dead=0;o.hp=K.hp;m.visible=true;m.position.set(o.hx,H(o.hx,o.hz),o.hz)}continue}
  const d=dist(m.position,me.position),home=Math.hypot(m.position.x-o.hx,m.position.z-o.hz);
  if(!dead&&d<(o.k=='boss'?14:8)&&P.lv<K.lv+5)o.aggro=true;
  if(dead||home>35){o.aggro=false;o.hp=K.hp}
  let gx=o.wx,gz=o.wz,sp=1.2,reach=.5;o.cd-=dt;
  if(o.aggro){gx=me.position.x;gz=me.position.z;sp=o.k=='wolf'?6.5:4.5;reach=1.7+(K.s||1)*.6;
   if(d<=reach+.3&&o.cd<=0){o.cd=1.8;const dmg=Math.round(K.dmg*(.8+R()*.4)*100/(100+(P.eq['Rüstung']?.v||0)*2));hp-=dmg;pop(me.position,'-'+dmg,'#f55');beep(90,.08);
    if(o.k=='boss'&&R()<.25){hp-=dmg;log('Vharok entfesselt eine Aschenwelle!','#f84')}}}
  else if(R()<dt*.2){o.wx=o.hx+(R()-.5)*8;o.wz=o.hz+(R()-.5)*8}
  const ex=gx-m.position.x,ez=gz-m.position.z,el=Math.hypot(ex,ez),go=el>reach;
  if(go)move(m,ex/el*sp*dt,ez/el*sp*dt);
  if(el>.1)m.rotation.y=Math.atan2(ex,ez);walk(m,t,go);
  m.position.y=H(m.position.x,m.position.z)+(o.k=='schleim'&&go?Math.abs(Math.sin(t*5+o.hx))*.5:0);}
 for(let i=bolts.length;i--;){const b=bolts[i],to=b.o.m.position.clone();to.y+=1;const v=to.sub(b.b.position),l=v.length();
  if(l<1||b.o.dead){hurt(b.o,b.d);scene.remove(b.b);bolts.splice(i,1)}else b.b.position.add(v.multiplyScalar(Math.min(1,dt*28/l)))}
 if(hp<=0&&!dead){dead=true;auto=false;target=null;me.rotation.x=-1.5;log('Du bist gefallen.','#f55');
  show('<h2>Du bist gefallen</h2>',[['In Lindenfurt wiederbeleben',revive]])}
 if(dead&&win.hidden)revive();
 if((saveT+=dt)>5){saveT=0;save()}}
function revive(){dead=false;hp=maxHp();mana=100;me.rotation.x=0;me.position.set(0,0,-4);win.hidden=true}

function draw(dt){
 const c=me.position.clone().add(V(0,2,0)),pos=c.clone().add(V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(zoom));
 pos.y=Math.max(pos.y,H(pos.x,pos.z)+.6);cam.position.copy(pos);cam.lookAt(c);
 sun.position.copy(me.position).add(V(30,50,20));sun.target.position.copy(me.position);
 const q=QUESTS[P.q];marker.visible=!!q&&(P.qs==0||P.qn>=q.c);marker.position.y=H(-4,1)+3.5+Math.sin(t*3)*.2;marker.rotation.y=t*2;
 if(target){ring.position.copy(target.m.position).y=H(target.m.position.x,target.m.position.z)+.15;ring.scale.setScalar(target.K.s||1)}else ring.position.y=-99;
 ren.render(scene,cam);
 for(let i=pops.length;i--;){const p=pops[i];p.t+=dt;const v=p.p.clone().add(V(0,p.t*1.5,0)).project(cam);
  p.d.style.left=(v.x+1)*innerWidth/2+'px';p.d.style.top=(1-v.y)*innerHeight/2+'px';p.d.hidden=v.z>1;if(p.t>1){p.d.remove();pops.splice(i,1)}}
 if((uiT+=dt)<.1)return;uiT=0;
 $('#me').innerHTML=`<b>Held · Stufe ${P.lv}</b> · ${P.gold} 🪙${bar(hp,maxHp(),'#2a2')}${bar(mana,100,'#26c')}`;
 $('#tg').hidden=!target;if(target)$('#tg').innerHTML=`<b>${target.K.n}</b> · Stufe ${target.K.lv}${bar(target.hp,target.K.hp,'#b22')}`;
 $('#xp i').style.width=P.xp/need()*100+'%';$('#xp span').textContent='';
 [...$('#skills').children].forEach((d,i)=>{const s=SKILLS[i];d.style.opacity=P.lv<s.lv||mana<s.cost?.4:1;d.lastChild.style.height=Math.max(0,cds[i]/s.cd*100)+'%'});
 const z=ZONES.find((z,i)=>dist(z,me.position)<z.r)?.n||'Wildnis';
 if(z!=zoneName){zoneName=z;log('— '+z+' —','#9cf')}
 $('#quest').innerHTML=`<b>${z}</b><br>`+(!q?'Alle Aufträge erfüllt 🏆':P.qs==0?'Sprich mit <b>Runhild</b> (F)':`${q.n}<br>${KINDS[q.k].n}: ${P.qn}/${q.c}${P.qn>=q.c?'<br>➜ Zurück zu Runhild':''}`)
  +'<p style="font-size:11px;opacity:.7;margin:6px 0 0">WASD laufen · Maus ziehen/Rad Kamera · Klick/Tab Ziel · 1–6 Fähigkeiten · F reden · I Inventar · Shift sprinten · Leertaste springen</p>';
 // Karte: dreht mit der Blickrichtung
 mc.clearRect(0,0,160,160);mc.save();mc.translate(80,80);mc.rotate(yaw-Math.PI);mc.scale(.9,.9);mc.translate(-me.position.x,-me.position.z);
 const dot=(x,z,r,col)=>{mc.fillStyle=col;mc.beginPath();mc.arc(x,z,r,0,7);mc.fill()};
 ZONES.forEach((z,i)=>dot(z.x,z.z,z.r,['#a98','#6a4','#253','#776','#732'][i]));
 mobs.forEach(o=>o.dead||dot(o.m.position.x,o.m.position.z,o.k=='boss'?6:2,q&&P.qs&&o.k==q.k?'#fa0':'#e33'));
 npcs.forEach(n=>dot(n.x,n.z,3.5,'#fd2'));
 // Richtungspfeil zum Auftragsziel
 if(q){const g=P.qs&&P.qn<q.c?ZONES[KINDS[q.k].z]:npcs[0],a=Math.atan2(g.z-me.position.z,g.x-me.position.x);if(dist(g,me.position)>75)dot(me.position.x+Math.cos(a)*75,me.position.z+Math.sin(a)*75,6,'#fd2')}
 mc.restore();dot(80,80,4,'#fff');}
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;update(dt);draw(dt);requestAnimationFrame(frame)}
requestAnimationFrame(frame);
addEventListener('beforeunload',save);
show('<h2>Aschenmark</h2>Der Aschenfürst erwacht. Sprich mit der <b>Ältesten Runhild</b> (gelber Pfeil, Taste F), erfülle ihre Aufträge, werde stärker und besiege ihn.<p>Dein Fortschritt wird automatisch gespeichert.',[['Neues Abenteuer (Spielstand löschen)',()=>{removeEventListener('beforeunload',save);localStorage.removeItem(SAVE);P=null;location.reload()}]]);
window.DBG={get P(){return P},mobs,me,cast,tab,gain,questWin,update};
