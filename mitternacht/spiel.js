const cv=document.querySelector('canvas'),g=cv.getContext('2d');
const W=1280,H=880,SH=720,TAU=Math.PI*2;
const IMG={};for(const n of'shop market tower t0 talk top thigh shin bruno0 bruno1 rabe cookie oil bauble gear key'.split(' ')){IMG[n]=new Image();IMG[n].src=(window.PICS&&PICS[n])||'bild/'+n+'.webp'}
const AX={t0:109,t1:141,t2:123,t3:143,t4:125,t5:145};
const VERBS=['Schau an','Benutze','Nimm','Öffne','Schließe','Gib','Ziehe','Drücke','Rede mit'];
const fresh=()=>({room:'shop',x:560,y:650,inv:[],f:{},mute:false,intro:false});
let S=fresh();try{S=Object.assign(S,JSON.parse(localStorage.fvw2||'{}'))}catch(e){}
if(S.y<560)S.y=650;
let verb=null,held=null,mouse={x:640,y:300},say=[],target=null,dir=1,T=0,until=0,speaker='',fade=1;
const has=i=>S.inv.includes(i),drop=i=>S.inv=S.inv.filter(x=>x!=i);

// ---------- Ton (ElevenLabs) ----------
const SND={};for(const n of'shop market tower klick nimm schritt schnee tuer lade schloss rabe kuckuck zahnrad oel glocke finale mann frau'.split(' '))SND[n]=new Audio('ton/'+n+'.mp3');
let audioOn=false,music=null;
function play(n,v=.7){if(!audioOn||S.mute)return;const a=SND[n].cloneNode();a.src=SND[n].src;a.volume=v;a.play().catch(()=>{})}
function musicTick(){const m=audioOn&&!S.mute&&!S.f.run?SND[S.room]:null;if(m===music)return;if(music)music.pause();music=m;if(m){m.loop=true;m.volume=.3;m.play().catch(()=>{music=null})}}

// ---------- Texte, Dinge ----------
function talk(...l){say=l.map(t=>{const m=t.match(/^(Bruno|Rabe): (.*)/);return m?{who:m[1],t:m[2]}:{who:'Tilda',t}});next()}
function next(){const s=say[0];speaker=s?s.who:'';if(s&&!S.f.run)play(s.who=='Bruno'?'mann':s.who=='Rabe'?'rabe':'frau',.35);if(s)until=T+70+s.t.length*2.4}
function get(i){S.inv.push(i);play('nimm')}
function go(r,x){S.room=r;S.x=x;S.y=650;target=null;say=[];speaker='';fade=1;play('tuer')}
const ITEMS={
 cookie:{n:'Lebkuchenherz',l:'Noch warm. Riecht nach Zimt.',c(){sprite('cookie',0,0,64)}},
 oil:{n:'Ölkännchen',l:'Feinstes Uhrenöl. Gegen Rost unschlagbar.',c(){sprite('oil',0,0,64)}},
 bauble:{n:'Glitzerstern',l:'So glänzend, dass man sich darin sieht.',c(){sprite('bauble',0,0,64)}},
 gear:{n:'Zahnrad',l:'Messing, 52 Zähne. Das gehört in die Turmuhr!',c(){sprite('gear',0,0,64)}},
 key:{n:'Turmschlüssel',l:'Groß, schwer und wichtig.',c(){sprite('key',0,0,64)}}};
const HOT={
 shop:[['door','Tür zum Marktplatz',0,60,195,560,230],['cookie','Lebkuchen',872,386,70,36,860,()=>!S.f.cookie],['can','Ölkännchen',580,400,56,44,640,()=>S.f.drawer&&!S.f.oil],['drawer','Kommode',540,438,122,92,640],['lamp','Werkbanklampe',882,282,75,70,860],['window','Fenster',198,90,185,370,330],['cuckoo','Kuckucksuhren',448,45,185,210,520],['clock','Große Wanduhr',642,0,195,228,740],['stove','Ofen',1045,410,215,270,1000],['wall','Tischuhren',566,270,290,90,720]],
 market:[['home','Werkstatt',45,340,110,220,190],['raven','Rabe',400,392,92,86,520],['well','Brunnen',225,200,300,380,520],['bauble','Glitzerstern',556,392,48,52,640,()=>!S.f.bauble],['tree','Christbaum',495,140,240,410,650],['bruno','Nachtwächter Bruno',975,385,140,255,890],['tdoor','Turmtür',828,385,95,150,870],['tclock','Turmuhr',800,125,150,145,870]],
 tower:[['down','Treppe nach unten',55,130,190,415,250],['slot','Freier Achszapfen',590,225,150,150,665],['works','Uhrwerk',340,110,540,430,520],['lever','Hebel',885,245,135,300,930],['bell','Glocke',1030,80,245,360,1090],['face','Zifferblatt',380,0,480,108,640]]};

function end(){S.f.run=1;S.f.won=1;say=[];play('finale',.9)
 talk('Sie läuft! Zwölf Schläge!','Bruno: Frohe Weihnachten, Tilda! Das ganze Dorf ist wach!','Du hast Weihnachten gerettet. ENDE  (N = neues Spiel)')}

function act(v,o,it){const f=S.f,use=['Benutze','Öffne'].includes(v)&&!it;
 if(it){
  if(it=='cookie'&&o=='bruno'){drop(it);f.fed=1;get('key');return talk('Bruno: Lebkuchen! Von deiner Meisterin?','Bruno: Mit vollem Magen geb ich dir sogar den Turmschlüssel.')}
  if(it=='bauble'&&o=='raven'){drop(it);f.gear=1;get('gear');return talk('Rabe: KRAAA! Glitzer!','Er lässt das Zahnrad fallen und schnappt sich den Stern.')}
  if(it=='key'&&o=='tdoor'){drop(it);f.door=1;play('schloss');return talk('KLACK. Die Turmtür ist offen.')}
  if(it=='gear'&&(o=='slot'||o=='works')){drop(it);f.gearin=1;play('zahnrad');return talk(f.oiled?'Sitzt! Jetzt den Hebel.':'Sitzt! Aber alles ist voller Rost.')}
  if(it=='oil'&&(o=='works'||o=='slot')){drop(it);f.oiled=1;play('oel');return talk('Ein Tropfen hier, ein Tropfen da … blitzblank!')}
  if(it=='cookie'&&o=='raven')return talk('Rabe: Krah. (Er will lieber etwas Glänzendes.)');
  return talk('Das passt nicht zusammen.')}
 if(o=='door'&&use)return go('market',250);
 if(o=='home'&&use)return go('shop',260);
 if(o=='down'&&v!='Schau an')return go('market',865);
 if(o=='tdoor'&&use)return f.door?go('tower',240):talk('Abgeschlossen. Den Schlüssel hat bestimmt der Nachtwächter.');
 if(o=='cookie'&&v=='Nimm'){f.cookie=1;get('cookie');return talk('Eins nehme ich mit. Für unterwegs. Ganz sicher.')}
 if(o=='drawer'&&['Öffne','Ziehe'].includes(v)){f.drawer=1;play('lade');return talk(f.oil?'Leer.':'Da ist ja das Ölkännchen!')}
 if(o=='drawer'&&['Schließe','Drücke'].includes(v)){f.drawer=0;play('lade');return}
 if(o=='can'&&v=='Nimm'){f.oil=1;get('oil');return talk('Das kann ich gebrauchen.')}
 if(o=='bauble'&&['Nimm','Ziehe'].includes(v)){f.bauble=1;get('bauble');return talk('Ich borge sie mir nur. Versprochen.')}
 if(o=='cuckoo'&&['Ziehe','Drücke','Benutze'].includes(v)){play('kuckuck');return talk('KUCKUCK! Die geht wenigstens noch. Oder … nein, sie steht auch.')}
 if(o=='lever'&&['Ziehe','Drücke','Benutze'].includes(v)){if(f.run)return talk('Bloß nicht wieder ausschalten!');if(!f.gearin)return talk('Es knirscht. Da fehlt ein Zahnrad.');if(!f.oiled)return talk('Der Rost klemmt alles fest. Das braucht Öl.');return end()}
 if(o=='bell'&&['Drücke','Ziehe','Benutze'].includes(v)){play('glocke');return talk('BOOOONG. Huch!')}
 if(v=='Rede mit'){
  if(o=='bruno')return talk('Guten Abend, Bruno.',...(f.run?['Bruno: Was für ein Geläut!']:f.fed?['Bruno: Der Turm ist gleich hier. Ab mit dir!','Bruno: Ein Zahnrad hab ich beim Raben am Brunnen gesehen.']:['Bruno: Kind, die Turmuhr steht! Fünf vor zwölf.','Bruno: Ohne zwölf Schläge wird nie Weihnachten.','Bruno: Ich würde ja helfen, aber mein Magen knurrt.']));
  if(o=='raven')return talk('Hast du das Zahnrad aus der Turmuhr geklaut?',f.gear?'Rabe: Krah. (Sehr zufrieden.)':'Rabe: Krah! (Meins! Außer du hast was Schöneres.)');
  return talk('Keine Antwort.')}
 if(v=='Schau an')return talk({door:'Draußen wartet der Marktplatz.',cookie:'Meisterin Ottilies Lebkuchenherzen.',can:'Mein Ölkännchen.',drawer:f.drawer?'Meine Krimskramskommode.':'Die alte Kommode.',lamp:'Ohne die sehe ich die kleinen Schrauben nicht.',window:'Das Dorf wartet auf Weihnachten.',cuckoo:'Fünf vor zwölf. Wie alle Uhren heute.',clock:'Ihr Pendel schwingt, aber die Zeiger rühren sich nicht.',stove:'Schön warm.',wall:'Alle stehen auf fünf vor zwölf. Unheimlich.',home:'Unsere Werkstatt.',raven:f.gear?'Er bewundert sich in dem Stern.':'Der Rabe hat ein Zahnrad im Schnabel!',well:'Zugefroren. Nur der Rabe sitzt am Rand.',bauble:'Die glänzt besonders schön.',tree:'Der schönste Baum im ganzen Tal.',bruno:'Bruno, der Nachtwächter. An seinem Gürtel klimpert es.',tdoor:'Die Tür zum Uhrturm.',tclock:f.run?'Zwölf Uhr! Endlich!':'Fünf vor zwölf. Seit Stunden.',down:'Zurück zum Markt.',slot:f.gearin?'Passt perfekt.':'Hier fehlt ein Zahnrad.',works:f.oiled?'Frisch geölt.':'Völlig verrostet.',lever:'Damit startet man die Uhr.',bell:'Die große Glocke.',face:'Die Uhr von hinten. Alles spiegelverkehrt.'}[o]);
 talk({Nimm:'Das bleibt, wo es ist.','Öffne':'Das lässt sich nicht öffnen.','Schließe':'Da gibt es nichts zu schließen.',Ziehe:'Bewegt sich keinen Millimeter.','Drücke':'Nichts passiert.'}[v]||'So geht das nicht.')}

// ---------- Eingabe ----------
const hit=(x,y)=>HOT[S.room].find(h=>(!h[7]||h[7]())&&x>=h[2]&&x<h[2]+h[4]&&y>=h[3]&&y<h[3]+h[5]);
const verbAt=(x,y)=>y>SH+28&&x>16&&x<496?((y-SH-32)/40|0)*3+((x-16)/160|0):-1;
const slotAt=(x,y)=>y>SH+36&&x>520?((x-520)/150|0):-1;
const pos=e=>{const b=cv.getBoundingClientRect();return{x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height}};
cv.onmousemove=e=>mouse=pos(e);
cv.oncontextmenu=e=>{e.preventDefault();verb=held=null};
cv.onclick=e=>{audioOn=true;const{x,y}=pos(e);
 if(say.length){say.shift();return next()}
 if(y>=SH){const v=verbAt(x,y),i=S.inv[slotAt(x,y)];if(v>=0&&v<9){verb=VERBS[v];held=null;play('klick',.5)}else if(i){if(verb=='Benutze'||verb=='Gib')held=i;else{talk(ITEMS[i].l);verb=null}}return}
 const h=hit(x,y),v=verb||'Schau an',it=held;verb=held=null;
 if(h){const exit=v=='Schau an'&&!it&&['door','home','down','tdoor'].includes(h[0]);
  target={x:h[6],y:640,then:()=>{dir=h[2]+h[4]/2<S.x?-1:1;act(exit?'Öffne':v,h[0],it)}}}
 else target={x:Math.max(70,Math.min(1210,x)),y:Math.max(590,Math.min(695,y))}};
onkeydown=e=>{const k=e.key.toLowerCase();if(k=='n'){S=fresh();say=[];start()}if(k=='m')S.mute=!S.mute};

// ---------- Bild ----------
function box(x,y,w,h,f,r=0,c,lw=2){g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(c){g.strokeStyle=c;g.lineWidth=lw;g.stroke()}}
function lin(y0,y1,a,b){const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,a);q.addColorStop(1,b);return q}
function glow(x,y,r,c,a=1){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore()}
// zentriert, größte Kante = size
function sprite(n,x,y,size,rot=0){const i=IMG[n];if(!i.width)return;const k=size/Math.max(i.width,i.height);g.save();g.translate(x,y);g.rotate(rot);g.drawImage(i,-i.width*k/2,-i.height*k/2,i.width*k,i.height*k);g.restore()}
// Fußpunkt unten
function actor(n,x,y,h,ax,flip){const i=IMG[n];if(!i.width)return;const k=h/(n=='t0'||n=='talk'?600:i.height);g.save();g.translate(x,y);
 g.fillStyle='rgba(5,0,20,.35)';g.beginPath();g.ellipse(0,-4,h*.17,h*.035,0,0,TAU);g.fill();g.scale(flip?-1:1,1);g.drawImage(i,-(ax??i.width/2)*k,-i.height*k,i.width*k,i.height*k);g.restore()}
const SIZE={shop:370,market:270,tower:340};
// Gelenk-Laufanimation: Oberschenkel und Unterschenkel drehen um Hüfte und Knie
let gait=0;
function part(n,px,py,x,y,a){g.save();g.translate(x,y);g.rotate(a);g.drawImage(IMG[n],-px,-py);g.restore()}
function walkCycle(x,y,h,flip){const D=Math.PI/180,legs=[0,Math.PI].map(o=>{const p=gait+o,th=23*D*Math.sin(p),kn=th-48*D*Math.max(0,Math.cos(p));return{th,kn,low:94*Math.cos(th)+95*Math.cos(kn)+78}});
 const hip=600-Math.max(legs[0].low,legs[1].low),k=h/600;
 g.save();g.translate(x,y);g.fillStyle='rgba(5,0,20,.35)';g.beginPath();g.ellipse(0,-4,h*.17,h*.035,0,0,TAU);g.fill();g.scale(flip?-k:k,k);g.translate(-109,-600);
 [1,0].forEach(i=>{const l=legs[i],kx=122+94*Math.sin(l.th),ky=hip+94*Math.cos(l.th);g.filter=i?'brightness(.65)':'none';
  part('thigh',142,335,122,hip,18*D-l.th);part('shin',170,424,kx,ky,19*D-l.kn)});
 g.filter='none';g.drawImage(IMG.top,0,hip-332);g.restore()}
function tilda(walking){const h=SIZE[S.room]*(1+(S.y-640)*.0016);
 if(walking){gait+=7*Math.PI/(.35*h);return walkCycle(S.x,S.y,h,dir<0)}
 gait=0;actor(speaker=='Tilda'&&T%12<6?'talk':'t0',S.x,S.y,h,109,dir<0)}
function fx(t,f){
 if(S.room=='shop'){glow(1122,520,230,'#8a3808',.7+Math.sin(t/5)*.12+Math.sin(t/2.3)*.06);glow(915,318,130,'#6a5010',.7)
  if(f.drawer){box(548,440,108,26,'#1a0a04',3,'#000');if(!f.oil)sprite('oil',602,425,62)}}
 if(S.room=='market'){glow(52,345,80,'#7a4c10',.8+Math.sin(t/7)*.15);
  if(!f.bauble){sprite('bauble',580,418,46,Math.sin(t/25)*.1);glow(580,420,34,'#802020',.5+Math.sin(t/8)*.3)}
  actor('rabe',448,486+(Math.sin(t/13)>.9?-3:0),96,null,false);if(!f.gear)sprite('gear',497,411,38,t/50);
  actor(speaker=='Bruno'&&t%12<7?'bruno1':'bruno0',1045,640,280,null,false)}
 if(S.room=='tower'){if(f.gearin){g.filter=f.run?'none':'brightness(.7)';sprite('gear',665,298,172,f.run?t/30:0);g.filter='none'}glow(640,250,f.run?560:300,f.run?'#9a6818':'#3a2408',.7);
  for(let i=0;i<40;i++){g.fillStyle='rgba(255,220,160,.35)';g.fillRect((i*173+Math.sin(t/60+i)*30+1280)%W,(i*89+t*.3)%560,2.5,2.5)}}
}
function snow(t){g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<150;i++){const z=1+i%3,y=(i*97+t*z*.7)%SH,x=(i*211+Math.sin(t/40+i)*26+t*.2*z)%W;g.beginPath();g.arc(x,y,z*.9,0,TAU);g.fill()}}
function text(s,x,y,c,size,al='center'){g.font=`bold ${size}px "Trebuchet MS",Verdana,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='rgba(15,5,20,.95)';g.lineWidth=size/4.5;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)}
function wrap(s,n=38){const l=[''];for(const w of s.split(' '))if((l[l.length-1]+w).length>n)l.push(w+' ');else l[l.length-1]+=w+' ';return l}
function frame(){T++;musicTick();
 if(say.length&&T>until){say.shift();next()}
 let walking=false;
 if(target){const dx=target.x-S.x,dy=target.y-S.y,d=Math.hypot(dx,dy);if(d<7){const th=target.then;target=null;th&&th()}else{walking=true;S.x+=dx/d*7;S.y+=dy/d*7;if(Math.abs(dx)>3)dir=Math.sign(dx);if(T%10==0)play(S.room=='market'?'schnee':'schritt',.35)}}
 const f=S.f;g.setTransform(1.5,0,0,1.5,0,0);g.imageSmoothingQuality='high';
 if(IMG[S.room].width)g.drawImage(IMG[S.room],0,0,W,SH);
 fx(T,f);tilda(walking);
 if(S.room=='market'){snow(T);if(f.run)for(let i=0;i<6;i++){const k=(T+i*23)%80,x=150+i*200,y=90+(i%3)*50;g.fillStyle=['#ff5060','#ffd040','#50c0ff'][i%3];for(let j=0;j<18;j++){const a=j*TAU/18;g.fillRect(x+Math.cos(a)*k*1.5,y+Math.sin(a)*k*1.5+k*k*.008,5*(1-k/80),5*(1-k/80))}}}
 // Bedienfeld
 box(0,SH,W,H-SH,lin(SH,H,'#2c1630','#100814'));box(0,SH,W,4,'#e8b850');
 const hs=mouse.y<SH&&hit(mouse.x,mouse.y),mv=verbAt(mouse.x,mouse.y),mi=S.inv[slotAt(mouse.x,mouse.y)];
 VERBS.forEach((v,i)=>{const x=16+i%3*160,y=SH+32+(i/3|0)*40,on=verb==v;text(v,x+76,y+19,on?'#ffd040':mv==i?'#fff':'#b89cf0',25)});
 for(let i=0;i<5;i++){const x=524+i*150,y=SH+36,sel=held&&S.inv[i]==held;box(x,y,138,110,'rgba(255,255,255,.05)',10,sel?'#fff0a0':'#6a4a80',sel?5:2);const id=S.inv[i];if(id){g.save();g.translate(x+69,y+55);g.scale(1.45,1.45);ITEMS[id].c();g.restore()}}
 const obj=hs?hs[1]:mi?ITEMS[mi].n:'';text(`${verb||'Gehe zu'}${held?' '+ITEMS[held].n+(verb=='Gib'?' an':' mit'):''} ${obj}`,640,SH+17,'#ffe6b0',21);
 const s=say[0];if(s){const sp=s.who=='Bruno'?{x:1040,c:'#a8d0ff'}:s.who=='Rabe'?{x:450,c:'#d8b8ff'}:{x:S.x,c:'#ffe27a'};const l=wrap(s.t),x=Math.max(340,Math.min(940,sp.x)),y=90-(l.length-1)*10;l.forEach((t,i)=>text(t.trim(),x,y+i*40,sp.c,32))}
 text('M = Ton   N = neu',1266,18,'#ffffffaa',14,'right');
 if(fade>0){g.fillStyle=`rgba(8,2,12,${fade})`;g.fillRect(0,0,W,SH);fade-=.06}
 const{x:mx,y:my}=mouse;if(held){g.save();g.translate(mx+34,my+34);ITEMS[held].c();g.restore()}
 g.beginPath();g.moveTo(mx,my);g.lineTo(mx,my+30);g.lineTo(mx+8,my+23);g.lineTo(mx+15,my+38);g.lineTo(mx+23,my+34);g.lineTo(mx+16,my+20);g.lineTo(mx+27,my+19);g.closePath();g.fillStyle=hs||mv>=0||mi?'#ffd040':'#fff';g.fill();g.strokeStyle='#180a14';g.lineWidth=2.5;g.stroke();
 cv.style.cursor='none';localStorage.fvw2=JSON.stringify(S)}
function start(){talk('Alle Uhren stehen auf fünf vor zwölf …','Wenn die Turmuhr nicht schlägt, fällt Weihnachten aus!')}
if(!S.intro){S.intro=true;start()}
setInterval(frame,33);
