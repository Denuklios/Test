// Detaillierte, weich schattierte Figuren. Teile werden je Gelenk zu einem Objekt verschmolzen (schnell).
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const R=Math.random;
export const smooth=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:.05});
const lit=c=>new T.MeshBasicMaterial({color:c});
const sph=(r,w=16,h=12)=>new T.SphereGeometry(r,w,h), cap=(r,l)=>new T.CapsuleGeometry(r,l,6,12), cyl=(a,b,h,s=14)=>new T.CylinderGeometry(a,b,h,s),
 cone=(r,h,s=10)=>new T.ConeGeometry(r,h,s), bx=(w,h,d)=>new T.BoxGeometry(w,h,d), tor=(r,t,a=6.283)=>new T.TorusGeometry(r,t,6,18,a), rock=(r,d=0)=>new T.DodecahedronGeometry(r,d);
const shade=(c,f)=>new T.Color(c).multiplyScalar(f).getHex();
// Teil hinzufügen: p(Gruppe,Form,Farbe,Position,Drehung,Skalierung)
function p(g,geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,smooth);m.userData.c=c;m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(sx,sy,sz);g.add(m);return m}
const glow=(g,r,c,x,y,z)=>{const m=new T.Mesh(sph(r,10,8),lit(c));m.position.set(x,y,z);g.add(m);return m};
export function bake(g){for(const c of[...g.children])if(c.isGroup)bake(c);
 const parts=g.children.filter(m=>m.isMesh&&m.material===smooth&&m.userData.c!==undefined);if(!parts.length)return g;
 const geos=parts.map(m=>{m.updateMatrix();let q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(m.matrix);q.deleteAttribute('uv');
  const col=new T.Color(m.userData.c),a=new Float32Array(q.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set([col.r,col.g,col.b],i);q.setAttribute('color',new T.BufferAttribute(a,3));g.remove(m);return q});
 const m=new T.Mesh(mergeGeometries(geos),smooth);m.castShadow=m.receiveShadow=true;g.add(m);return g}
const sub=(g,x,y,z)=>{const s=new T.Group();s.position.set(x,y,z);g.add(s);return s};
export function sword(len=1.25,blade=0xdfe6f2){const s=new T.Group();
 p(s,cyl(.045,.045,.3),0x4a2c18,0,0,0,1.57);p(s,sph(.075),0xe0b040,0,0,-.19);p(s,bx(.46,.08,.09),0xe0b040,0,0,.17);
 for(const x of[-.23,.23])p(s,sph(.06),0xe0b040,x,0,.17);p(s,bx(.13,.035,len),blade,0,0,.2+len/2);p(s,bx(.03,.05,len*.85),0x8a96aa,0,0,.2+len*.45);
 p(s,cone(.092,.24,4),blade,0,0,.3+len,1.57,.785,0,1,1,.35);s.position.y=-.82;return bake(s)}
export function human(body,o={}){const skin=o.skin??0xe8b592,hair=o.hair??0x5a3418,leg=o.leg??0x3b3128,dark=shade(body,.6),gold=0xd8ac3c,leather=0x5a3a20;
 const g=new T.Group();
 // Rumpf
 p(g,cyl(.4,.29,.72),body,0,1.48,0,0,0,0,1,1,.68);p(g,sph(.4),body,0,1.8,0,0,0,0,1,.45,.68);p(g,cyl(.3,.33,.22),dark,0,1.08,0,0,0,0,1,1,.72);
 p(g,cyl(.33,.43,.38),body,0,.86,0,0,0,0,1,1,.72);p(g,tor(.415,.025),gold,0,.68,0,1.57,0,0,1,.72,1);
 p(g,cyl(.335,.335,.11),leather,0,1.04,0,0,0,0,1,1,.73);p(g,bx(.14,.12,.05),gold,0,1.04,.245);p(g,bx(.16,.2,.11),leather,.29,.9,.19);p(g,sph(.03),gold,.29,.92,.255);
 p(g,bx(.07,.75,.04),leather,0,1.46,.262,-.04,0,.62);p(g,tor(.19,.035),gold,0,1.86,.03,1.35);p(g,sph(.06),o.gem??0x3fd0ff,0,1.66,.3);
 // Kopf
 p(g,cyl(.11,.13,.18),skin,0,1.98,0);p(g,sph(.27,24,18),skin,0,2.24,0,0,0,0,.94,1.08,.96);
 for(const x of[-1,1]){p(g,sph(.055),0xffffff,x*.095,2.27,.228,0,0,0,1,.75,.5);p(g,sph(.03),o.eye??0x2a5a8a,x*.095,2.27,.258);p(g,sph(.014),0x0a0a10,x*.095,2.27,.286);
  p(g,cap(.016,.09),shade(hair,.8),x*.1,2.34,.24,0,0,1.57+x*.12);p(g,sph(.06),skin,x*.26,2.23,0,0,0,0,.5,1,.8)}
 p(g,cone(.04,.12,8),shade(skin,.95),0,2.21,.272,1.35);p(g,cap(.013,.08),0x9a4a44,0,2.11,.245,0,0,1.57);
 if(o.beard)p(g,cone(.19,.36,12),o.beard,0,1.99,.16,3.0,0,0,1,1,.6),p(g,cap(.035,.16),o.beard,0,2.15,.255,0,0,1.57);
 if(o.helm){p(g,sph(.3,20,10),o.helm,0,2.32,-.01,0,0,0,1,.85,1.02);p(g,tor(.29,.03),gold,0,2.34,0,1.57);p(g,bx(.06,.22,.05),o.helm,0,2.27,.295);p(g,cone(.07,.25),0xc03030,0,2.64,0)}
 else if(o.hood){p(g,sph(.33,20,14),o.hood,0,2.29,-.07);p(g,tor(.25,.05),shade(o.hood,.75),0,2.26,.17);p(g,cone(.24,.42),o.hood,0,2.14,-.25,-2.4)}
 else if(!o.bald){p(g,sph(.29,20,14),hair,0,2.32,-.035,0,0,0,1,.92,1);for(let i=0;i<9;i++){const a=(i-4)*.19;p(g,cone(.065,.19,6),hair,Math.sin(a)*.22,2.46,Math.cos(a)*.2,1.9,a)}p(g,cap(.15,.18),hair,0,2.14,-.17)}
 if(o.hat){p(g,cyl(.42,.42,.05),o.hat,0,2.45,0);p(g,cyl(.22,.27,.24),o.hat,0,2.58,0);p(g,tor(.255,.025),gold,0,2.49,0,1.57)}
 if(o.apron)p(g,bx(.46,.85,.05),o.apron,0,1.05,.305,-.08);
 if(o.robe){p(g,cyl(.34,.58,.92),body,0,.55,0,0,0,0,1,1,.8);p(g,tor(.56,.035),gold,0,.12,0,1.57,0,0,1,.8,1);p(g,bx(.13,.9,.03),gold,0,.6,.4,-.19)}
 // Schultern
 for(const x of[-.47,.47]){p(g,sph(.21),o.plate??dark,x,1.82,0,0,0,0,1.1,.8,1);p(g,tor(.19,.025),gold,x,1.78,0,1.57);p(g,sph(.035),gold,x*1.12,1.95,0)}
 // Arme mit Ellbogen und Händen
 g.arms=[-1,1].map(s=>{const a=sub(g,s*.51,1.76,0);p(a,cap(.11,.22),body,0,-.19,0,0,0,s*.06);p(a,sph(.1),dark,0,-.39,0);
  p(a,cap(.09,.2),skin,0,-.52,.01);p(a,cyl(.115,.095,.22),leather,0,-.59,.01);p(a,tor(.11,.018),gold,0,-.49,.01,1.57);
  p(a,sph(.1),o.glove??skin,0,-.79,.02,0,0,0,.9,1.1,1);p(a,cap(.03,.06),o.glove??skin,-s*.08,-.76,.08,.6);
  for(let i=-1;i<2;i++)p(a,cap(.024,.06),o.glove??skin,i*.045,-.88,.05,-.3);return a});
 // Beine mit Knien und Stiefeln
 g.legs=[-1,1].map(s=>{const l=sub(g,s*.19,.94,0);p(l,cap(.145,.24),leg,0,-.2,0);const k=sub(l,0,-.42,0);p(k,sph(.12),leg);p(k,cap(.115,.2),leg,0,-.17,0);
  p(k,cyl(.15,.135,.3),0x35220f,0,-.33,0);p(k,tor(.15,.025),leather,0,-.19,0,1.57);p(k,sph(.15),0x35220f,0,-.46,.07,0,0,0,.95,.65,1.5);p(k,bx(.3,.04,.44),0x1e140a,0,-.53,.07);l.knee=k;return l});
 fineHuman(g,o);
 return bake(g)}
export function skeleton(){const g=new T.Group(),b=0xe6e0c8,d=0x9a927a,rust=0x7a5a48;
 p(g,cyl(.045,.045,.8),b,0,1.45,-.05);for(let i=0;i<5;i++){const r=.3-Math.abs(i-1.5)*.03;p(g,tor(r,.032),b,0,1.75-i*.13,0,1.57,0,0,1,.7,1)}
 p(g,sph(.2),d,0,.98,0,0,0,0,1.3,.6,.8);p(g,sph(.27,20,16),b,0,2.18,0,0,0,0,.95,1,1);p(g,bx(.26,.12,.2),b,0,1.93,.08);
 for(const x of[-.09,.09]){p(g,sph(.075),0x120c08,x,2.2,.215);glow(g,.028,0x58ffb0,x,2.2,.285)}p(g,cone(.035,.08,3),0x120c08,0,2.1,.265);
 for(let i=-3;i<4;i++)p(g,bx(.025,.06,.02),d,i*.033,1.99,.19);
 p(g,sph(.3,16,8),rust,0,2.3,-.02,0,0,0,1,.65,1);for(const x of[-.24,.24])p(g,cone(.06,.3),b,x*1.2,2.45,0,0,0,-x*3);
 p(g,sph(.22),rust,-.45,1.83,0,0,0,0,1,.7,1);p(g,cone(.05,.2),d,-.52,2.02,0,0,0,.5);p(g,cyl(.24,.34,.35,7),0x3a2a2a,0,.82,0,0,0,0,1,1,.7);
 g.arms=[-1,1].map(s=>{const a=sub(g,s*.42,1.75,0);p(a,cap(.045,.3),b,0,-.2,0);p(a,sph(.07),d,0,-.4,0);p(a,cap(.038,.3),b,0,-.6,0);for(let i=-1;i<2;i++)p(a,cap(.018,.09),b,i*.045,-.87,.02);return a});
 g.legs=[-1,1].map(s=>{const l=sub(g,s*.18,.92,0);p(l,cap(.055,.3),b,0,-.2,0);const k=sub(l,0,-.43,0);p(k,sph(.08),d);p(k,cap(.045,.3),b,0,-.22,0);p(k,bx(.17,.07,.34),b,0,-.47,.08);l.knee=k;return l});
 g.arms[1].add(sword(1,0x9a8a78));fineSkeleton(g);return bake(g)}
export function wolf(c=0x6e6a74){const g=new T.Group(),d=shade(c,.6),l=shade(c,1.45);
 p(g,cap(.4,.75),c,0,1,-.15,1.57);p(g,sph(.5),c,0,1.08,.3,0,0,0,.95,1,1);p(g,sph(.33),l,0,.86,.42,0,0,0,.8,.8,1);p(g,cap(.24,.35),c,0,1.33,.72,.8);
 p(g,sph(.32,20,14),c,0,1.55,.98,0,0,0,1,.92,1);p(g,cyl(.1,.17,.42),l,0,1.45,1.34,1.57);p(g,sph(.075),0x17120f,0,1.49,1.57);p(g,bx(.17,.06,.34),d,0,1.31,1.3,.22);
 for(const s of[-1,1]){p(g,cone(.13,.38,8),c,s*.2,1.9,.9,-.1,0,-s*.25);p(g,cone(.065,.24,8),0xc08080,s*.2,1.87,.96,-.1,0,-s*.25);
  p(g,sph(.075),d,s*.15,1.63,1.22,0,0,0,1,.7,1);glow(g,.04,0xffc400,s*.15,1.62,1.285);
  p(g,cone(.028,.13,6),0xffffff,s*.085,1.33,1.48,3.14);p(g,cone(.14,.34,6),l,s*.27,1.46,.9,0,0,s*2.2)}
 for(let i=0;i<9;i++)p(g,cone(.09,.34,6),d,(i%3-1)*.09,1.5-Math.min(i,4)*.03,.75-i*.17,-.8);
 let t=g;for(let i=0;i<4;i++){t=sub(t,0,i?.03:1.12,i?-.27:-.9);p(t,sph(.2-i*.03),i==3?l:c,0,0,-.1,0,0,0,.9,.9,1.6)}
 g.legs=[[-1,.45],[1,.45],[1,-.55],[-1,-.55]].map(([s,z])=>{const leg=sub(g,s*.3,.88,z);p(leg,sph(.2),c,0,-.05,0,0,0,0,.8,1.2,1);p(leg,cap(.1,.2),c,0,-.28,z<0?-.05:0,z<0?.35:0);
  const k=sub(leg,0,-.45,z<0?-.1:0);p(k,cap(.075,.2),d,0,-.13,0,z<0?-.3:0);p(k,sph(.11),d,0,-.35,.07,0,0,0,1,.7,1.35);for(let i=-1;i<2;i++)p(k,cone(.022,.09,5),0xe8e0d0,i*.055,-.38,.23,1.57);leg.knee=k;return leg});
 fineWolf(g,c);
 return bake(g)}
export function slime(c=0x7ad458){const g=new T.Group(),mat=new T.MeshStandardMaterial({color:c,transparent:true,opacity:.72,roughness:.15,metalness:.1});
 const add=(geo,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m)};
 add(sph(.85,28,20),0,.62,0,1,.78,1);add(sph(.9,24,10),0,.07,0,1.15,.14,1.15);add(sph(.22),.5,.3,.45);add(sph(.17),-.6,.25,-.2);
 p(g,sph(.3),shade(c,.45),0,.55,-.12);for(let i=0;i<7;i++)p(g,sph(.04+R()*.07,8,6),0xe8ffd8,(R()-.5)*1.1,.3+R()*.8,(R()-.5)*1.1);
 for(const s of[-1,1]){p(g,sph(.19),0xffffff,s*.28,.9,.68);p(g,sph(.1),0x132008,s*.27,.9,.84);glow(g,.035,0xffffff,s*.24,.95,.93);p(g,cap(.04,.17),shade(c,.4),s*.3,1.13,.7,0,0,1.57+s*.35)}
 p(g,tor(.15,.035,3.14),0x132008,0,.62,.83,0,0,3.14);return bake(g)}
export function golem(c,boss){const g=new T.Group(),d=shade(c,.55),lava=0xff7a10;
 const chunk=(par,r,x,y,z,sx=1,sy=1,sz=1,col=c)=>p(par,rock(r),col,x,y,z,R(),R(),R(),sx,sy,sz);
 chunk(g,.55,0,1.6,0,1.25,1,.85);chunk(g,.36,0,1.05,0,1.1,.8,.85,d);chunk(g,.34,-.32,1.75,.2,1,.9,.7,d);chunk(g,.34,.32,1.75,.2,1,.9,.7,d);
 glow(g,.17,0xffc040,0,1.6,.45);for(let i=0;i<14;i++){const m=new T.Mesh(bx(.035,.2+R()*.2,.035),lit(lava));m.position.set((R()-.5)*.9,1.05+R()*.85,.4+R()*.09);m.rotation.z=(R()-.5)*3;g.add(m)}
 chunk(g,.3,0,2.3,.05,1,1,1);for(const s of[-1,1]){glow(g,.06,0xffe000,s*.11,2.33,.33);p(g,cone(.1,.5,7),0x151010,s*.22,2.65,0,0,0,-s*.5);p(g,cone(.06,.3,7),0x151010,s*.42,2.86,0,0,0,-s*1.1);
  chunk(g,.38,s*.75,2,0);for(let i=0;i<3;i++)p(g,cone(.08,.45,6),0x151010,s*(.6+i*.17),2.4-i*.08,-.1,-.2,0,-s*(.2+i*.3))}
 for(let i=0;i<6;i++)p(g,cone(.12,.55,6),0x151010,(i%2-.5)*.4,1.9-i*.17,-.55,-1.9);
 if(boss)for(let i=0;i<7;i++){const a=i/7*6.283;p(g,cone(.06,.35,5),0xd8a020,Math.cos(a)*.24,2.68,Math.sin(a)*.24)}
 g.arms=[-1,1].map(s=>{const a=sub(g,s*.85,1.85,0);chunk(a,.25,0,-.25,0,1,1.3,1);glow(a,.09,lava,0,-.52,0);chunk(a,.32,0,-.82,0,1,1.3,1,d);chunk(a,.27,0,-1.17,.05);for(let i=-1;i<2;i++)p(a,cone(.06,.25,5),0x151010,i*.12,-1.4,.12,2.8);return a});
 g.legs=[-1,1].map(s=>{const l=sub(g,s*.33,.95,0);chunk(l,.25,0,-.2,0,1,1.3,1,d);const k=sub(l,0,-.45,0);glow(k,.08,lava,0,0,0);chunk(k,.24,0,-.22,0,1,1.3,1);chunk(k,.24,0,-.45,.1,1.3,.7,1.5,d);l.knee=k;return l});
 fineGolem(g,c);
 return bake(g)}

// ---------- Feinheiten: Nieten, Nähte, Schnallen, Finger, Fell, Knochen ----------
export function fineHuman(g,o={}){const skin=o.skin??0xe8b592,gold=0xd8ac3c,steel=o.plate??0xaab4c2,leather=0x5a3a20,dk=0x2a1a0e;
 const dot=(t,r,c,x,y,z)=>p(t,sph(r,6,5),c,x,y,z);
 // Gesicht: Lider, Nasenflügel, Lippen, Wangen, Ohrmuscheln
 for(const x of[-1,1]){p(g,tor(.052,.011,3.14),shade(skin,.88),x*.095,2.273,.25);dot(g,.022,shade(skin,.9),x*.03,2.18,.265);p(g,tor(.03,.008),shade(skin,.8),x*.278,2.23,0,0,1.57);p(g,sph(.06,8,6),0xe89a86,x*.15,2.18,.205,0,0,0,1,.6,.35)}
 p(g,cap(.012,.06),0xb86a60,0,2.09,.243,0,0,1.57);
 // Wams: Schnürung, Saumstiche, Nieten am Gürtel, Kette, Beutel, Dolchscheide
 for(let i=0;i<5;i++){const y=1.28+i*.09;for(const r of[-1,1])p(g,bx(.1,.014,.012),gold,0,y,.284,0,0,r*.5);dot(g,.014,dk,-.05,y,.282);dot(g,.014,dk,.05,y,.282)}
 for(let i=0;i<22;i++){const a=i/22*6.283;dot(g,.017,gold,Math.sin(a)*.34,1.04,Math.cos(a)*.248);p(g,bx(.012,.05,.012),gold,Math.sin(a)*.42,.73,Math.cos(a)*.305,0,a)}
 for(let i=0;i<11;i++){const a=(i-5)*.17;p(g,tor(.026,.007),gold,Math.sin(a)*.25,1.9-Math.cos(a)*.17,.262,0,0,i%2?1.57:0)}
 p(g,cyl(.05,.03,.4,8),leather,-.34,.82,.08,.2,0,-.15);p(g,cyl(.025,.025,.13,8),dk,-.31,1.07,.12,.2,0,-.15);dot(g,.035,gold,-.3,1.15,.135);
 p(g,sph(.11,10,8),0x7a5a34,.2,.86,.3,0,0,0,1,1.1,.65);p(g,tor(.06,.012),dk,.2,.95,.3,1.57);
 // Schultern: Lamellen und Nieten
 for(const x of[-1,1]){for(let i=1;i<3;i++)p(g,tor(.19-i*.02,.028),shade(steel,1-i*.12),x*(.49+i*.035),1.79-i*.07,0,1.57,x*.35);for(let i=0;i<7;i++){const a=i*.9;dot(g,.016,gold,x*.47+Math.sin(a)*.2,1.82,Math.cos(a)*.2)}}
 // Arme: Ellbogenschutz, Armschienen mit Riemen, Knöchel und Fingernägel
 g.arms.forEach((a,n)=>{const s=n?1:-1;p(a,sph(.085,10,8),steel,0,-.39,-.06);p(a,cone(.04,.09,8),gold,0,-.39,-.15,-1.57);
  for(const y of[-.55,-.64]){p(a,tor(.112,.012),dk,0,y,.01,1.57);p(a,bx(.035,.035,.02),gold,s*.11,y,.01)}
  for(let i=-1;i<2;i++){dot(a,.026,o.glove??skin,i*.045,-.83,.085);dot(a,.011,0xf0cfc0,i*.045,-.93,.075)}
  for(let i=0;i<4;i++)p(a,tor(.108-i*.004,.008),shade(steel,.9),0,-.1-i*.06,0,1.57)});
 // Beine: Kniekacheln, Riemen, Stiefelschnüre, Sohlennähte, Sporen
 for(const l of g.legs){const k=l.knee;p(l,tor(.147,.014),dk,0,-.14,0,1.57);p(k,sph(.1,10,8),steel,0,0,.09,0,0,0,1,1.1,.7);p(k,cone(.035,.08,8),gold,0,0,.18,1.57);
  for(let i=0;i<4;i++){const y=-.22-i*.065;for(const r of[-1,1])p(k,bx(.11,.012,.012),0xc8b080,0,y,.148,0,0,r*.45)}
  p(k,tor(.155,.018),dk,0,-.38,0,1.57);p(k,bx(.07,.055,.02),gold,0,-.38,.165);
  for(let i=0;i<9;i++){const a=(i-4)*.35;dot(k,.012,0xb89a68,Math.sin(a)*.152,-.505,.07+Math.cos(a)*.215)}p(k,cone(.022,.09,6),steel,0,-.44,-.17,-1.57)}
 return g}
export function fineSkeleton(g){const b=0xe6e0c8,d=0x8a8268;
 for(let i=0;i<14;i++)p(g,sph(.062,8,6),i%2?b:d,0,1.04+i*.063,-.06,0,0,0,1,.6,1);
 for(let i=0;i<6;i++){p(g,bx(.022,.045,.02),b,(i-2.5)*.032,1.925,.19)}p(g,tor(.11,.02,3.14),b,0,1.93,.08,1.57);
 for(const x of[-1,1]){p(g,tor(.085,.02),b,x*.09,2.2,.228);p(g,cap(.022,.3),b,x*.2,1.79,.04,0,0,x*1.35);p(g,sph(.09,8,6),b,x*.13,.97,.06,0,0,0,1,1.3,.5);for(let i=0;i<4;i++)p(g,bx(.012,.07,.01),0x4a4436,x*(.05+i*.04),2.32-i*.035,.255-i*.012,0,0,x*i*.5)}
 p(g,cyl(.02,.02,.95,6),0x4a3018,.02,1.42,.18,0,0,.6);
 for(let i=0;i<9;i++)p(g,bx(.07,.2+R()*.2,.015),0x4a3440,(i-4)*.065,.62-R()*.05,.17,.05,0,(R()-.5)*.25);
 for(const a of g.arms){p(a,sph(.075,8,6),b,0,-.02,0);p(a,cap(.016,.26),d,.045,-.6,0);for(let i=-1;i<2;i++){p(a,sph(.024,6,5),d,i*.045,-.82,.02);p(a,cone(.014,.06,5),b,i*.048,-.96,.04,3.14)}}
 for(const l of g.legs){const k=l.knee;p(k,cap(.018,.34),d,.05,-.22,-.02);p(k,sph(.055,8,6),b,0,0,.07);for(let i=-1;i<2;i++)p(k,cap(.017,.09),b,i*.055,-.48,.27,1.57)}
 return g}
export function fineWolf(g,c=0x6e6a74){const d=shade(c,.6),l=shade(c,1.35);
 const tuft=(x,y,z,col,rx)=>p(g,cone(.035,.2,4),col,x,y,z,rx,0,(R()-.5)*.5);
 for(let i=0;i<170;i++){const a=(R()-.5)*4.4,z=-.75+R()*1.35,r=z>.1?.49:.41;tuft(Math.sin(a)*r,1.02+Math.cos(a)*r,z,[c,d,l][i%3],-1.9)}
 for(let i=0;i<34;i++){const a=R()*6.283;tuft(Math.cos(a)*.3,1.5+Math.sin(a)*.3,.82,i%2?c:l,-1.6)}
 for(const s of[-1,1]){for(let i=0;i<4;i++){p(g,cyl(.004,.004,.24,4),0xe8e4d8,s*.16,1.43+i*.022,1.46-i*.03,0,0,s*(1.3+i*.12));p(g,cone(.014,.065,5),0xfff8e8,s*.075,1.355,1.22+i*.075,3.14)}
  p(g,sph(.018,6,5),0x050404,s*.035,1.49,1.635);p(g,tor(.075,.016,3.14),d,s*.15,1.66,1.24,0,0,s*.25);tuft(s*.22,2.02,.9,d,-.2)}
 p(g,cap(.035,.12),0xc05a60,0,1.3,1.43,1.75);return g}
export function fineGolem(g,c){const d=shade(c,.5);
 for(let i=0;i<60;i++){const a=R()*6.283,y=1+R()*1.1;p(g,rock(.05+R()*.09),R()<.5?c:d,Math.cos(a)*(.45+R()*.2),y,Math.sin(a)*(.35+R()*.15),R()*3,R()*3,0)}
 for(let i=0;i<7;i++){p(g,cone(.028,.11,5),0xe8d8b0,(i-3)*.05,2.19,.31,i%2?3.14:0)}
 for(const a of g.arms)for(let i=0;i<16;i++)p(a,rock(.05+R()*.07),d,(R()-.5)*.45,-.1-R()*1.15,(R()-.5)*.45,R()*3);
 for(const l of g.legs)for(let i=0;i<9;i++)p(l.knee,rock(.05+R()*.06),d,(R()-.5)*.45,-R()*.45,.1+R()*.15,R()*3);
 return g}
export function cape(color){const g=new T.PlaneGeometry(.84,1.3,12,14).translate(0,-.65,0),a=g.attributes.position;
 for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),k=-y/1.3;a.setXYZ(i,x*(.82+k*.4),y,-Math.sin(x*17)*.035*k-k*k*.08+x*x*.25)}
 g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.85}));m.castShadow=true;
 const gold=new T.MeshStandardMaterial({color:0xd8ac3c,roughness:.5,metalness:.3}),add=(geo,x,y,z)=>{const q=new T.Mesh(geo,gold);q.position.set(x,y,z);m.add(q)};
 for(let i=0;i<=16;i++){const x=(i/16-.5)*1.02;add(sph(.022,6,5),x,-1.3,-Math.sin(x/1.22*17)*.035-.08+x*x*.17)}
 for(const x of[-.3,.3])add(sph(.055,10,8),x,0,.02);
 add(tor(.14,.018),0,-.5,-.08);add(bx(.035,.34,.02),0,-.5,-.085);add(bx(.22,.035,.02),0,-.45,-.085);return m}
