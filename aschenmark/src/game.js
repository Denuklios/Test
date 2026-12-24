import * as T from 'three';
import {details} from './details.js';
import {mergeStatic} from './merge.js';
import {sound} from './sound.js';
import {forest} from './trees.js';
import {extras,grain} from './scenery2.js';
const snd=sound();
import {gfx} from './gfx.js';
import {slime} from './models.js';
import {figur,prop} from './figuren.js';
import {toonAll} from './toon.js';
import {gras} from './gras.js';
import {schilder} from './schilder.js';
import {haus} from './haus.js';
import {berge} from './berge.js';
import {KLASSEN,klasse,SLOT,waehle} from './klassen.js';
const KL=KLASSEN[klasse];
import {combatFx} from './fx.js';
import {controls} from './controls.js';
const TOUCH=matchMedia('(pointer:coarse)').matches;
const $=s=>document.querySelector(s), R=Math.random, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);


// ---------- Welt ----------
const scene=new T.Scene(); scene.background=new T.Color(0x93b7d6); scene.fog=new T.Fog(0x93b7d6,60,190);
const cam=new T.PerspectiveCamera(60,innerWidth/innerHeight,.1,500);
const ren=new T.WebGLRenderer({antialias:true}); ren.setSize(innerWidth,innerHeight); ren.setPixelRatio(Math.min(devicePixelRatio,TOUCH?1.25:1.5));
ren.shadowMap.enabled=true; document.body.prepend(ren.domElement);
addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight)});
const hemi=new T.HemisphereLight(0xcfe4ff,0x4a5a30,1.6);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff0d0,1.8); sun.castShadow=true; sun.shadow.mapSize.set(TOUCH?1024:2048,TOUCH?1024:2048);
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:160}); scene.add(sun,sun.target);

const ZONES=[{n:'Lindenfurt',x:0,z:0,r:22},{n:'Nebelwiesen',x:55,z:10,r:28},{n:'Dornwald',x:-20,z:75,r:32},{n:'Knochenfeld',x:-85,z:-15,r:30},{n:'Glutkrater',x:30,z:-100,r:30}];
const flat=(x,z,c,r)=>Math.max(0,Math.min(1,(Math.hypot(x-c.x,z-c.z)-r)/18));
const H=(x,z)=>{let h=Math.sin(x*.045)*Math.cos(z*.038)*4+Math.sin(x*.11+z*.09)*1.2+Math.sin(z*.017)*3;
 h*=flat(x,z,ZONES[0],20)*(.35+.65*flat(x,z,ZONES[4],22));
 const e=Math.max(0,Math.hypot(x,z)-135); return h+e*e*.04;};
const mat=(c,o={})=>new T.MeshLambertMaterial({color:c,flatShading:true,...o});
let boden;
{const g=new T.PlaneGeometry(340,340,170,170); g.rotateX(-Math.PI/2);
 const p=g.attributes.position,col=[];const C=c=>new T.Color(c);
 const tint=[C(0x78c23e),C(0x86cc48),C(0x3f8838),C(0xa8a488),C(0x5a2e26)],base=C(0x6cba38);
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);
  const c=base.clone(); ZONES.forEach((Z,k)=>c.lerp(tint[k],1-flat(x,z,Z,Z.r*(k?1:.55))));
  if(Math.abs(z-x*.18)<2.5&&x>0&&x<55) c.set(0x9b845a); {const w=Math.sin(x*.4)*.5+Math.sin(z*.37)*.5;if(Math.hypot(x,z)<7.5+w||(Math.hypot(x,z)<27&&(Math.abs(x+Math.sin(z*.2))<1.9||Math.abs(z+Math.sin(x*.2))<1.9)))c.set(0xd6b274);} if(h>16)c.set(0x5c9a44); if(h>30)c.set(0x7c7890);
  if(h<16){const f=Math.sin(x*.13+Math.sin(z*.09)*2)*Math.cos(z*.11);c.offsetHSL(f>.25?-.025:0,0,f>.25?.05:f<-.3?-.04:0)} col.push(c.r,c.g,c.b);}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.computeVertexNormals();
 const m=new T.Mesh(g,mat(0xffffff,{vertexColors:true})); m.receiveShadow=true; grain(m.material,.12); scene.add(m); boden=m;}

const mesh=(geo,c,x=0,y=0,z=0,par=scene,o)=>{const m=new T.Mesh(geo,mat(c,o));m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d), cone=(r,h,s=7)=>new T.ConeGeometry(r,h,s), cyl=(a,b,h,s=7)=>new T.CylinderGeometry(a,b,h,s), ball=(r,d=0)=>new T.IcosahedronGeometry(r,d);
const solids=[]; const solid=(x,z,r)=>solids.push({x,z,r});
function scatter(n,Z,r,fn){for(let i=0;i<n;i++){const a=R()*7,d=Math.sqrt(R())*r,x=Z.x+Math.cos(a)*d,z=Z.z+Math.sin(a)*d;if(Math.hypot(x,z)>24)fn(x,z,H(x,z))}}
const woods=forest(scene);
const tree=(x,z,y,dark)=>{const q=R(),s=.75+R()*.6;woods.plant(dark?(q<.85?'dunkel':'tanne'):q<.62?'tanne':q<.82?'eiche':q<.92?'birke':'herbst',x,y,z,s);solid(x,z,.5*s)};
scatter(230,{x:0,z:0},135,(x,z,y)=>{if(flat(x,z,ZONES[4],25)>0&&flat(x,z,ZONES[1],20)>0)tree(x,z,y)});
scatter(170,ZONES[2],34,(x,z,y)=>tree(x,z,y,1));
scatter(90,{x:0,z:0},135,(x,z,y)=>{const s=.4+R()*1.3;mesh(ball(s),0x80807a,x,y+s*.3,z).rotation.set(R(),R(),R());if(s>.8)solid(x,z,s*.8)});
scatter(45,ZONES[3],28,(x,z,y)=>{const m=mesh(box(.8,1.4,.25),0x9a9a92,x,y+.6,z);m.rotation.set((R()-.5)*.4,R()*.5,(R()-.5)*.4);solid(x,z,.5)});
scatter(30,ZONES[4],30,(x,z,y)=>mesh(cone(.6+R(),2+R()*5,5),0x2a1a18,x,y+1,z));
scatter(350,{x:0,z:0},120,(x,z,y)=>mesh(ball(.12),[0xffe45c,0xffffff,0xd86bd8,0xe85a4a][R()*4|0],x,y+.15,z).castShadow=false);
function stell(name,x,z,rot,s,r){const o=prop(name);o.position.set(x,H(x,z),z);o.rotation.y=rot;o.scale.setScalar(s);scene.add(o);if(r)solid(x,z,r);return o}
function bau(x,z,farbe,w,d,h,turm){const o=haus(farbe,w,d,h,turm);o.position.set(x,H(x,z),z);o.rotation.y=Math.atan2(-x,-z);scene.add(o);solid(x,z,Math.max(w,d)*.55)}
bau(-13,-9,'rot',5.4,4.4,2.8);bau(12,-13,'blau',5.4,4.4,2.8);bau(-14,11,'gruen',5,4.2,2.6);bau(2,-21,'violett',7.5,5,3.4);
bau(16,12,'rot',5.4,4.4,2.8);bau(-20,-3,'blau',6.5,4.6,3.8,1);
stell('markt',11,1,-1.57,5,2.6);stell('brunnen',0,6,0,6,2.2);
stell('tent',-15,-17,.6,9,2.4);stell('weaponrack',13,8,-1,8,.9);stell('barrel',-9,-5,0,8,.5);stell('barrel',9,-9,0,8,.5);stell('sack',8,-2,0,8,.5);stell('crate_A_big',9,7,.4,8,.9);
for(let i=0;i<14;i++){const x=-85+Math.cos(i*.45)*(8+i%3*5),z=-15+Math.sin(i*.45)*(8+i%3*5);stell(['gravestone','grave_A','grave_B'][i%3],x,z,i,1.3,.7)}
stell('crypt',-98,-20,1.57,1.6,4);for(let i=0;i<8;i++){stell(i%2?'tree_dead_large':'tree_dead_medium',-85+Math.cos(i*.8)*24,-15+Math.sin(i*.8)*24,i,1.2,.6);stell('pumpkin_orange',-70+i*.9-4,-2+Math.sin(i)*3,i,1.2)}

mesh(new T.CircleGeometry(14,30).rotateX(-Math.PI/2),0xff5a1a,30,.06,-100,scene,{emissive:0x992200,transparent:true,opacity:.55}).castShadow=false;

// ---------- Daten ----------
const SAVE=SLOT;
const KINDS={
 schleim:{n:'Nebelschleim',lv:1,hp:45,dmg:5,f:()=>slime(),z:1,c:9},
 wolf:{n:'Dornwolf',lv:3,hp:90,dmg:10,f:()=>figur('wolf'),z:2,c:11,s:1.2},
 knochen:{n:'Knochenwächter',lv:5,hp:160,dmg:16,f:()=>figur('skelett'),z:3,c:10},
 glut:{n:'Glutling',lv:7,hp:240,dmg:23,f:()=>figur('glut'),z:4,c:8},
 boss:{n:'Vharok, der Aschenfürst',lv:10,hp:1500,dmg:38,f:()=>figur('boss'),z:4,c:1,s:2.8}};
const QUESTS=[
 {n:'Glibber im Gras',t:'Die Schleime fressen unsere Ernte. Vertreibe sie auf den Nebelwiesen (Osten).',k:'schleim',c:6,xp:150,g:20},
 {n:'Heulen im Wald',t:'Wölfe aus dem Dornwald reißen Schafe.',k:'wolf',c:6,xp:380,g:45},
 {n:'Die Ruhelosen',t:'Die Toten auf dem Knochenfeld (Westen) finden keinen Frieden.',k:'knochen',c:6,xp:700,g:80},
 {n:'Funken der Asche',t:'Im Glutkrater regt sich etwas. Zerschlage die Glutlinge.',k:'glut',c:5,xp:1100,g:120},
 {n:'Der Aschenfürst',t:'Vharok ist erwacht. Rette Aschenmark!',k:'boss',c:1,xp:3000,g:500}];
const SKILLS=KL.skills;
const SLOTS=['Waffe','Rüstung'], RAR=[['Gewöhnlich','#ddd',1],['Selten','#4af',1.6],['Episch','#c6f',2.5]];

// ---------- Spieler ----------
let P={x:0,z:-4,lv:1,xp:0,gold:10,pot:3,q:0,qn:0,qs:0,eq:{},bag:[]};
try{Object.assign(P,JSON.parse(localStorage.getItem(SAVE)))}catch{}
const maxHp=()=>Math.round((100+(P.lv-1)*28+(P.eq['Rüstung']?.v||0)*4)*KL.hp);
const power=()=>(12+(P.lv-1)*3+(P.eq['Waffe']?.v||0))*KL.dmg;
const need=()=>P.lv*120+P.lv*P.lv*15;
let hp=maxHp(),mana=100,dead=false;
const me=figur(KL.fig,KL);scene.add(me);me.position.set(P.x,H(P.x,P.z),P.z);
const save=()=>{if(!P)return;P.x=me.position.x;P.z=me.position.z;try{localStorage.setItem(SAVE,JSON.stringify(P))}catch{}};

// ---------- NPCs & Gegner ----------
const npcs=[{n:'Älteste Runhild',role:'quest',x:-4,z:1,o:{robe:true,hood:0x5a2a6a,hair:0xd8d8d8,plate:0x7a4a9a},c:0x7a3a8a},{n:'Händler Bosko',role:'shop',x:6,z:0,o:{apron:0xd8c8a0,hat:0x6a3a1a,beard:0x7a4a20},c:0x8a6a2a}];
for(const n of npcs){n.m=n.role=='quest'?figur('magier',{tint:[.6,1.2,.8]}):figur('haendler',{hide:['Barbarian_Hat','Barbarian_Cape']});n.m.position.set(n.x,H(n.x,n.z),n.z);scene.add(n.m);solid(n.x,n.z,.6)}
const marker=mesh(cone(.3,.8,4),0xffd21a,-4,3.6,1,scene,{emissive:0x996600});marker.rotation.x=Math.PI;
const mobs=[];
for(const[k,K]of Object.entries(KINDS)){const Z=ZONES[K.z];for(let i=0;i<K.c;i++){
 const a=i/K.c*6.28+R(),d=k=='boss'?0:6+R()*(Z.r-8),x=k=='schleim'&&i<3?25+i*2:Z.x+Math.cos(a)*d,z=k=='schleim'&&i<3?i*4-3:Z.z+Math.sin(a)*d;
 const m=K.f();m.scale.setScalar(K.s||1);m.position.set(x,H(x,z),z);scene.add(m);
 const o={k,K,m,hx:x,hz:z,hp:K.hp,cd:0,aggro:false,dead:0,wx:x,wz:z};m.traverse(c=>c.userData.mob=o);mobs.push(o)}}
const fx=combatFx({scene});
const ring=mesh(new T.TorusGeometry(1,.07,4,30).rotateX(Math.PI/2),0xff3030,0,-99,0,scene,{emissive:0x880000});

const draw3d=gfx({scene,ren,cam,H,mesh,box,cone,cyl,ball,low:TOUCH,plant:woods.plant});
woods.build();
const scenery=details({scene,sun,hemi,H,ZONES,mesh,box,cone,cyl,ball,solid});
const extra=extras({scene,H,mesh,box,cone,cyl,ball,solid});
mergeStatic(scene);toonAll(scene);berge(scene);const wiese=gras(scene,boden,TOUCH);
// Lebensbalken über Gegnern
for(const o of mobs){const sp=c=>{const m=new T.Sprite(new T.SpriteMaterial({color:c,depthTest:false}));o.m.add(m);m.position.y=o.k=='schleim'?1.9:o.k=='wolf'?2.4:3.2;m.renderOrder=c==0x200000?1:2;return m};o.bg=sp(0x200000);o.fg=sp(0xdd3030);o.bg.scale.set(1.2,.12,1)}
// Funken bei Treffern
const sparks=[];const sparkGeo=ball(.08);function burst(p,c,n=8){for(let i=0;i<n;i++){const m=new T.Mesh(sparkGeo,new T.MeshBasicMaterial({color:c}));m.position.copy(p).y+=1.2;scene.add(m);sparks.push({m,v:V((R()-.5)*6,R()*5,(R()-.5)*6),t:.6})}}

// ---------- UI ----------
const pops=[],bolts=[];
function log(t,c='#eee'){const d=document.createElement('div');d.style.color=c;d.textContent=t;$('#log').append(d);while($('#log').children.length>7)$('#log').firstChild.remove();setTimeout(()=>d.remove(),12000)}
function pop(pos,t,c){const d=document.createElement('div');d.className='pop';d.style.color=c;d.textContent=t;document.body.append(d);pops.push({d,p:pos.clone().add(V((R()-.5),2.5,0)),t:0})}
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
 show(`<h3>${q.n}</h3>Gut gemacht!`,[['Belohnung nehmen',()=>{P.q++;P.qs=0;P.gold+=q.g;gain(q.xp);snd.coin();save();questWin()}]])}
function gain(x){P.xp+=x;while(P.xp>=need()&&P.lv<15){P.xp-=need();P.lv++;hp=maxHp();mana=100;log(`Stufe ${P.lv} erreicht!`,'#fd4');snd.level();
 SKILLS.filter(s=>s.lv==P.lv).forEach(s=>log(`Neue Fähigkeit: ${s.n}`,'#fd4'))}}
function loot(o){const boss=o.k=='boss',g=2+R()*o.K.lv*3|0;P.gold+=g;log(`+${g} Gold`,'#fd4');
 if(R()<.15){P.pot++;log('Heiltrank gefunden','#6f6')}
 if(boss||R()<.22){const r=boss?2:R()<.07?2:R()<.25?1:0,s=SLOTS[R()*2|0],v=Math.round((2+o.K.lv*1.3)*RAR[r][2]);
  const names=s=='Waffe'?['Klinge','Axt','Säbel']:['Harnisch','Wams','Panzer'];const it={s,r,v,n:`${RAR[r][0]}e ${names[R()*3|0]}`.replace('e Säbel','er Säbel').replace('e Harnisch','er Harnisch').replace('e Panzer','er Panzer').replace('e Wams','es Wams')};
  if(P.bag.length<12){P.bag.push(it);log(`Beute: ${it.n} (I = Inventar)`,RAR[r][1])}else{P.gold+=v*3}}}

// ---------- Kampf ----------
let shieldT=0;
let target=null,gcd=0,swing=0,auto=false,chase=-1;const cds=SKILLS.map(()=>0);
function hurt(o,d){if(o.dead)return;const crit=R()<.12;d=Math.round(d*(.85+R()*.3)*(crit?1.8:1));o.hp-=d;o.aggro=true;snd.hit();if(o.hp<=0){snd.die(o.k);snd.coin()}burst(o.m.position,crit?0xffee40:0xffffff);if(o.hp<=0)burst(o.m.position,0xaa66ff,30);pop(o.m.position,d+(crit?'!':''),crit?'#ff4':'#fff');
 if(o.hp<=0){o.dead=o.k=='boss'?180:25;o.m.visible=false;o.aggro=false;if(target==o){target=null;auto=false}
  const x=Math.max(5,Math.round(o.K.lv*18*(P.lv>o.K.lv+3?.3:1)));log(`${o.K.n} besiegt (+${x} EP)`,'#c9f');gain(x);loot(o);
  const q=QUESTS[P.q];if(q&&P.qs&&q.k==o.k&&P.qn<q.c){P.qn++;if(P.qn==q.c)log('Auftrag erfüllt – zurück zu Runhild!','#fd4')}
  if(o.k=='boss')show('<h2>🏆 Sieg!</h2>Vharok ist gefallen. Kehre zu Runhild zurück.');save()}}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const reachOf=(sk,o)=>sk.rng+(o.K.s||1)-1;
const face=o=>me.rotation.y=Math.atan2(o.m.position.x-me.position.x,o.m.position.z-me.position.z);
function nearest(max){return mobs.filter(o=>!o.dead&&dist(o.m.position,me.position)<max).sort((a,b)=>dist(a.m.position,me.position)-dist(b.m.position,me.position))}
let shield=0;
function treffer(o,s){if(o.dead)return;hurt(o,power()*s.m);if(s.stun)o.stun=s.stun;if(s.dot){o.dot=4;o.dotT=1;o.dotD=power()*s.dot}
 if(s.drain){const h=Math.round(power()*s.m*s.drain);hp=Math.min(maxHp(),hp+h);pop(me.position,'+'+h,'#6f6')}}
function einschlag(o,s){if(s.at){fx.boom(o.m.position,s.bolt);nearestTo(o.m.position,s.at).forEach(x=>{fx.boom(x.m.position,s.bolt);treffer(x,s)})}else{fx.boom(o.m.position,s.bolt);treffer(o,s)}snd.boom()}
const nearestTo=(p,r)=>mobs.filter(o=>!o.dead&&dist(o.m.position,p)<r);
function cast(i){const s=SKILLS[i];if(dead)return;
 if(cds[i]>0||(gcd>0&&!s.potion))return;
 if(mana<s.cost)return fx.msg('Nicht genug Mana');
 if(s.potion){if(!P.pot)return fx.msg('Keine Tränke');if(hp>=maxHp())return fx.msg('Leben ist schon voll');P.pot--;hp=Math.min(maxHp(),hp+maxHp()*.5);fx.heal(me.position)}
 else if(s.shield){shield=maxHp()*s.shield;shieldT=10;me.anim.once('Spellcast_Raise');fx.whirl(me.position);snd.heal();fx.msg('Schild aktiv')}
 else if(s.aoe){swing=.35;me.anim.once(KL.fig=='ritter'?'2H_Melee_Attack_Spinning':'Spellcast_Raise',.7);fx.whirl(me.position);snd.whirl();
  nearest(s.aoe).forEach(o=>{fx.boom(o.m.position,0xfff0a0);treffer(o,s)});if(s.heal){hp=Math.min(maxHp(),hp+maxHp()*s.heal);fx.heal(me.position)}}
 else if(s.heal){hp=Math.min(maxHp(),hp+maxHp()*s.heal);pop(me.position,'+'+Math.round(maxHp()*s.heal),'#6f6');fx.heal(me.position);snd.heal();me.anim.once('Spellcast_Raise')}
 else{if(!target)target=nearest(45)[0]||null;
  if(!target){me.anim.once(KL.anim);return fx.msg('Keine Gegner in der Nähe – gehe zu den roten Punkten auf der Karte')}
  if(dist(target.m.position,me.position)>reachOf(s,target)){chase=i;return}
  face(target);chase=-1;swing=.35;auto=true;me.anim.once(!s.bolt&&i?'1H_Melee_Attack_Chop':KL.anim);
  if(s.bolt){snd.cast();const b=fx.bolt(s.bolt,klasse=='jaeger');b.position.copy(me.position).y+=1.4;bolts.push({b,o:target,s})}
  else{i?snd.heavy():snd.swing();fx.slash(me,i?0xffb030:0xffffff);if(i)fx.boom(target.m.position,0xffb030);treffer(target,s)}}
 mana-=s.cost;cds[i]=s.cd;if(!s.potion)gcd=.8;}
function tab(){const l=nearest(45);target=l[(l.indexOf(target)+1)%l.length]||null;if(!target)fx.msg('Keine Gegner in der Nähe')}
function interact(){const n=npcs.find(n=>dist(n,me.position)<4);if(n)snd.talk();if(n)n.role=='quest'?questWin():shop();else log('Niemand in der Nähe')}

// ---------- Steuerung ----------
const C=controls({el:ren.domElement,touch:TOUCH,skills:SKILLS,cast,tab,interact,
 bag:()=>win.hidden?bag():win.hidden=true,
 esc:()=>{win.hidden?(target=null,auto=false,chase=-1):win.hidden=true},
 jump:()=>{if(dead||jumps>=2)return;vy=jumps?8.5:9.5;if(jumps){flip=.001;fx.puff(me.position,8)}else fx.puff(me.position,6);jumps++;snd.jump()},
 pick:(x,y,right)=>{const r=new T.Raycaster();r.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);
  const hit=r.intersectObjects([...mobs.filter(o=>!o.dead).map(o=>o.m),...npcs.map(n=>n.m)],true).find(h=>!h.object.isSprite);
  if(hit){const o=hit.object.userData.mob;if(o){target=o;auto=true;chase=0}else interact()}}});
let vy=0,jy=0,jumps=0,flip=0,squash=0;
const body=new T.Group();body.position.y=1.2;for(const c of[...me.children]){c.position.y-=1.2;body.add(c)}me.add(body);
function move(obj,dx,dz){let x=obj.position.x+dx,z=obj.position.z+dz;
 for(const s of solids){const a=x-s.x,b=z-s.z,d=Math.hypot(a,b),m=s.r+.4;if(d<m&&d>0){x=s.x+a/d*m;z=s.z+b/d*m}}
 const l=Math.hypot(x,z);if(l>145){x*=145/l;z*=145/l}obj.position.x=x;obj.position.z=z}
const walk=(g,t,on)=>g.legs?.forEach((l,i)=>{const a=t*10+(i%2)*Math.PI;l.rotation.x=on?Math.sin(a)*.65:0;if(l.knee)l.knee.rotation.x=on?Math.max(0,Math.cos(a))*.9:0});

// ---------- Schleife ----------
let last=performance.now(),t=0,uiT=0,saveT=0,zoneName='';
const mc=$('#map').getContext('2d');
function update(dt){t+=dt;if((shieldT-=dt)<=0)shield=0;fx.update(dt);
 for(let i=sparks.length;i--;){const p=sparks[i];p.v.y-=14*dt;p.m.position.addScaledVector(p.v,dt);if((p.t-=dt)<0){scene.remove(p.m);p.m.material.dispose();sparks.splice(i,1)}}
 for(const o of mobs){const f=Math.max(0,o.hp/o.K.hp);o.bg.visible=o.fg.visible=o.aggro||o==target||f<1;o.fg.scale.set(1.2*f,.1,1);o.fg.center.set(.5/(f||1),.5)}
 
gcd-=dt;swing-=dt;for(let i=0;i<cds.length;i++)cds[i]-=dt;
 const fighting=mobs.some(o=>o.aggro);
 if(!dead){mana=Math.min(100,mana+dt*(fighting?5:15));if(!fighting)hp=Math.min(maxHp(),hp+dt*maxHp()*.06);
  let{f,s}=C.read(dt),run=false;
  if(f||s)chase=-1;else if(chase>=0){if(!target)chase=-1;else if(dist(target.m.position,me.position)>reachOf(SKILLS[chase],target)-.3){face(target);const y=me.rotation.y;move(me,Math.sin(y)*9*dt,Math.cos(y)*9*dt);run=true}else cast(chase)}
  if(f||s){const y=C.yaw,dx=Math.sin(y)*f-Math.cos(y)*s,dz=Math.cos(y)*f+Math.sin(y)*s,l=Math.hypot(dx,dz),v=9*Math.min(1,l)*(f<0?.7:1)*dt;
   move(me,dx/l*v,dz/l*v);me.rotation.y=f<0?Math.atan2(-dx,-dz):Math.atan2(dx,dz);if(!C.dragging)C.follow(dt,f,s)}
  else if(C.steer)me.rotation.y=C.yaw;
const air=jy>0||vy>0;if(air){vy-=(vy>0?22:30)*dt;jy=Math.max(0,jy+vy*dt)}
  if(air&&jy==0){squash=.22;vy=0;jumps=0;flip=0;fx.puff(me.position,14);snd.land()}
  me.position.y=H(me.position.x,me.position.z)+jy;
  if(flip>0){flip+=dt*13;if(flip>=6.283)flip=0}body.rotation.x=flip;
  squash=Math.max(0,squash-dt);const sq=squash>0?Math.sin(squash/.22*3.14)*.18:jy>0?-Math.min(.1,Math.abs(vy)*.012):0;me.scale.set(1+sq*.7,1-sq,1+sq*.7);
  const hf=C.read(0).f;me.anim.loop(jy>0?'Jump_Idle':run?'Running_A':C.moving?(hf<0?'Walking_Backwards':'Running_A'):'Idle');}
 else me.anim.loop('Death_A');
 for(const x of[me,...npcs.map(n=>n.m)])x.anim.tick(dt);
 {
  if(auto&&target&&gcd<=0&&cds[0]<=0&&dist(target.m.position,me.position)<=reachOf(SKILLS[0],target))cast(0);}
 for(const o of mobs){const m=o.m,K=o.K;
  if(o.dead){if((o.dead-=dt)<=0){o.dead=0;o.hp=K.hp;m.visible=true;m.position.set(o.hx,H(o.hx,o.hz),o.hz)}continue}
  const d=dist(m.position,me.position),home=Math.hypot(m.position.x-o.hx,m.position.z-o.hz);
  if(!dead&&d<(o.k=='boss'?14:8)&&P.lv<K.lv+5)o.aggro=true;
  if(dead||home>35){o.aggro=false;o.hp=K.hp}
  if(o.dot>0&&(o.dotT-=dt)<=0){o.dot--;o.dotT=1;hurt(o,o.dotD);if(o.dead)continue}
  if(o.stun>0){o.stun-=dt;m.anim?.tick(dt*.05);continue}
  let gx=o.wx,gz=o.wz,sp=1.2,reach=.5;o.cd-=dt;
  if(o.aggro){gx=me.position.x;gz=me.position.z;sp=o.k=='wolf'?6.5:4.5;reach=1.7+(K.s||1)*.6;
   if(d<=reach+.3&&o.cd<=0){o.cd=1.8;const dmg=Math.round(K.dmg*(.8+R()*.4)*100/(100+(P.eq['Rüstung']?.v||0)*2));const ab=Math.min(shield,dmg);shield-=ab;hp-=dmg-ab;pop(me.position,ab<dmg?'-'+Math.round(dmg-ab):'abgewehrt',ab<dmg?'#f55':'#8cf');snd.hurt();o.m.anim?.once('1H_Melee_Attack_Slice_Diagonal');
    if(o.k=='boss'&&R()<.25){hp-=dmg;log('Vharok entfesselt eine Aschenwelle!','#f84')}}}
  else if(R()<dt*.2){o.wx=o.hx+(R()-.5)*8;o.wz=o.hz+(R()-.5)*8}
  const ex=gx-m.position.x,ez=gz-m.position.z,el=Math.hypot(ex,ez),go=el>reach;
  if(go)move(m,ex/el*sp*dt,ez/el*sp*dt);
  if(el>.1)m.rotation.y=Math.atan2(ex,ez);walk(m,t,go);if(m.anim&&d<70){m.anim.loop(go?(o.aggro?'Running_A':'Walking_D_Skeletons'):'Idle');m.anim.tick(dt)}if(o.k!='wolf'&&m.arms){const sw=o.cd>1.3?-2.2*Math.sin((1.8-o.cd)*6.3):go?Math.sin(t*9)*.5:0;m.arms[1].rotation.x=sw;m.arms[0].rotation.x=go?-Math.sin(t*9)*.5:0}
  m.position.y=H(m.position.x,m.position.z)+(o.k=='schleim'&&go?Math.abs(Math.sin(t*5+o.hx))*.5:0);}
 for(let i=bolts.length;i--;){const b=bolts[i],to=b.o.m.position.clone();to.y+=1;const v=to.sub(b.b.position),l=v.length();
  b.b.lookAt(b.o.m.position.x,b.b.position.y,b.o.m.position.z);if(klasse!='jaeger')fx.trail(b.b.position,b.s.bolt);if(l<1||b.o.dead){if(!b.o.dead)einschlag(b.o,b.s);scene.remove(b.b);bolts.splice(i,1)}else b.b.position.add(v.multiplyScalar(Math.min(1,dt*28/l)))}
 if(hp<=0&&!dead){dead=true;auto=false;target=null;log('Du bist gefallen.','#f55');
  show('<h2>Du bist gefallen</h2>',[['In Lindenfurt wiederbeleben',revive]])}
 if(dead&&win.hidden)revive();
 if((saveT+=dt)>5){saveT=0;save()}}
function revive(){dead=false;hp=maxHp();mana=100;me.position.set(0,0,-4);win.hidden=true}

function draw(dt){
 const c=me.position.clone().add(V(0,2,0)),pos=c.clone().add(V(-Math.sin(C.yaw)*Math.cos(C.pitch),Math.sin(C.pitch),-Math.cos(C.yaw)*Math.cos(C.pitch)).multiplyScalar(C.zoom));
 pos.y=Math.max(pos.y,H(pos.x,pos.z)+.6);cam.position.copy(pos);cam.lookAt(c);
 sun.position.copy(me.position).add(V(30,50,20));sun.target.position.copy(me.position);
 const q=QUESTS[P.q];marker.visible=false;
 wiese(t,me.position);marker.position.y=H(-4,1)+3.5+Math.sin(t*3)*.2;marker.rotation.y=t*2;
 if(target){ring.position.copy(target.m.position).y=H(target.m.position.x,target.m.position.z)+.15;ring.scale.setScalar(target.K.s||1)}else ring.position.y=-99;
 const tod=scenery(t,me.position);
 extra(t);
 const near=(x,z,r)=>Math.max(0,1-Math.hypot(me.position.x-x,me.position.z-z)/r);
 snd.tick(dt,{walking:C.moving&&jy==0&&!dead,fighting:mobs.some(o=>o.aggro),night:tod=='🌙',fire:Math.max(near(-4,58,18),near(-66,-8,18)),water:Math.max(near(62,-14,24),near(0,6,12))});
 draw3d(t,me.position,sun,dt);
 {const zeichen=!q?'':P.qs==0?'<b class="q">!</b>':P.qn>=q.c?'<b class="q">?</b>':'';
  const l=win.hidden?npcs.map(x=>({p:x.m.position,h:3,weit:45,html:(x.role=='quest'?zeichen:'')+`<span class="npc">${x.n}</span>`})):[];
  if(win.hidden)for(const o of mobs)if(!o.dead)l.push({p:o.m.position,h:(o.K.s||1)*2.4+.25,weit:28,html:`<span class="feind">${o.K.n} · ${o.K.lv}</span>`});
  schilder(cam,l)}
 for(let i=pops.length;i--;){const p=pops[i];p.t+=dt;const v=p.p.clone().add(V(0,p.t*1.5,0)).project(cam);
  p.d.style.left=(v.x+1)*innerWidth/2+'px';p.d.style.top=(1-v.y)*innerHeight/2+'px';p.d.hidden=v.z>1;if(p.t>1){p.d.remove();pops.splice(i,1)}}
 if((uiT+=dt)<.1)return;uiT=0;
 $('#me').innerHTML=`<div class="kopf">${KL.i}<small>${P.lv}</small></div><div class="werte"><b>${KL.n}</b><em>${tod} ${P.gold} 🪙</em>${bar(hp,maxHp(),'#2a2')}${shield>0?bar(shield,Math.round(maxHp()*.5),'#6ad'):''}${bar(mana,100,'#26c')}</div>`;
 $('#tg').hidden=!target;if(target)$('#tg').innerHTML=`<b>${target.K.n}</b> · Stufe ${target.K.lv}${bar(target.hp,target.K.hp,'#b22')}`;
 $('#xp i').style.width=P.xp/need()*100+'%';$('#xp span').textContent='';
 [...$('#skills').children].forEach((d,i)=>{const s=SKILLS[i];d.style.opacity=P.lv<s.lv||mana<s.cost?.4:1;d.lastChild.style.height=Math.max(0,cds[i]/s.cd*100)+'%'});
 const z=ZONES.find((z,i)=>dist(z,me.position)<z.r)?.n||'Wildnis';
 if(z!=zoneName){zoneName=z;log('— '+z+' —','#9cf')}
 $('#quest').innerHTML=`<b>${z}</b><br>`+(!q?'Alle Aufträge erfüllt 🏆':P.qs==0?'Sprich mit <b>Runhild</b> (F)':`${q.n}<br>${KINDS[q.k].n}: ${P.qn}/${q.c}${P.qn>=q.c?'<br>➜ Zurück zu Runhild':''}`)
  +'<p style="font-size:11px;opacity:.7;margin:6px 0 0">'+(TOUCH?'Links Daumen: laufen · rechts wischen: Kamera · Gegner antippen: angreifen':'W/S laufen · A/D drehen · Q/E seitwärts · Maus ziehen: Kamera · rechte Maus: lenken · beide Tasten: laufen · Tab Ziel · 1–6 · F reden · I Tasche')+'</p>';
 // Karte: dreht mit der Blickrichtung
 mc.clearRect(0,0,160,160);mc.save();mc.translate(80,80);mc.rotate(C.yaw-Math.PI);mc.scale(.9,.9);mc.translate(-me.position.x,-me.position.z);
 const dot=(x,z,r,col)=>{mc.fillStyle=col;mc.beginPath();mc.arc(x,z,r,0,7);mc.fill()};
 ZONES.forEach((z,i)=>dot(z.x,z.z,z.r,['#a98','#6a4','#253','#776','#732'][i]));
 mobs.forEach(o=>o.dead||dot(o.m.position.x,o.m.position.z,o.k=='boss'?6:2,q&&P.qs&&o.k==q.k?'#fa0':'#e33'));
 npcs.forEach(n=>dot(n.x,n.z,3.5,'#fd2'));
 // Richtungspfeil zum Auftragsziel
 if(q){const g=P.qs&&P.qn<q.c?ZONES[KINDS[q.k].z]:npcs[0],a=Math.atan2(g.z-me.position.z,g.x-me.position.x);if(dist(g,me.position)>75)dot(me.position.x+Math.cos(a)*75,me.position.z+Math.sin(a)*75,6,'#fd2')}
 mc.restore();dot(80,80,4,'#fff');}
function frame(now){requestAnimationFrame(frame);const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;update(dt);draw(dt)}
requestAnimationFrame(frame);
addEventListener('beforeunload',save);
const started=P.lv>1||P.xp>0||P.q>0||P.qs>0;
function wipe(){removeEventListener('beforeunload',save);try{localStorage.removeItem(SAVE)}catch{}P=null;location.reload()}
function backup(){save();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(P)]));a.download='aschenmark-spielstand.json';a.click()}
function restore(){const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const d=JSON.parse(await i.files[0].text());if(!(d.lv>0&&d.eq&&d.bag))throw 0;Object.assign(P,d);me.position.set(+d.x||0,0,+d.z||-4);hp=maxHp();save();menu()}catch{show('Diese Datei ist kein Spielstand.')}};i.click()}
let storage=true;try{localStorage.setItem('aschenmark-test','1')}catch{storage=false}
function auswahl(){show('<h2>Wähle deinen Helden</h2>'+Object.values(KLASSEN).map(k=>`<p><b>${k.i} ${k.n}</b> – ${k.t}</p>`).join('')+'<small>Jede Klasse hat ihren eigenen Spielstand.</small>',
 Object.entries(KLASSEN).map(([k,v])=>[v.i+' '+v.n,()=>{if(k==klasse)return menu();save();try{localStorage.setItem('aschenmark-gewaehlt','1')}catch{}removeEventListener('beforeunload',save);waehle(k)}]))}
function menu(){show((started||P.lv>1?`<h2>Willkommen zurück!</h2>Stufe ${P.lv} · ${P.gold} 🪙 · dein Fortschritt ist geladen.`:'<h2>Aschenmark</h2>Der Aschenfürst erwacht. Sprich mit der <b>Ältesten Runhild</b> (Taste F) und erfülle ihre Aufträge.')
 +(storage?'':'<p style="color:#f88"><b>Achtung:</b> Hier kann nicht gespeichert werden. Öffne die Datei in Chrome oder Edge.</p>')+'<p>M = Ton an/aus · Esc = Menü schließen</p>',
 [['▶ Spielen',()=>win.hidden=true],['👥 Held wählen',auswahl],['Spielstand sichern',backup],['Spielstand laden',restore],
  ['Neu beginnen…',()=>show('<h3>Wirklich alles löschen?</h3>Stufe, Ausrüstung und Aufträge gehen verloren.',[['Ja, endgültig löschen',wipe],['Nein, zurück',menu]])]])}
(()=>{let w=location.hash;try{w=w||localStorage.getItem('aschenmark-gewaehlt')}catch{}w?menu():auswahl()})();
{const bt=(txt,title,fn,right)=>{const b=document.createElement('button');b.textContent=txt;b.title=title;b.style.cssText=`position:fixed;right:${right}px;top:10px;font-size:18px;z-index:2`;b.onclick=()=>{fn(b);b.blur()};document.body.append(b)};
 bt(snd.off?'🔇':'🔊','Ton (M)',b=>b.textContent=snd.toggle()?'🔇':'🔊',180);bt('☰','Menü',menu,226);
 addEventListener('keydown',e=>{if(e.code=='KeyM')document.querySelector('[title="Ton (M)"]').click()})}
window.DBG={snd,ren,get target(){return target},C,scene,setT:v=>t=v,get P(){return P},mobs,me,cast,tab,gain,questWin,update};
