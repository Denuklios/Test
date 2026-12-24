const cv=document.querySelector('canvas'),ctx=cv.getContext('2d');g=ctx;
const VERBS=['Schau an','Benutze','Nimm','Öffne','Schließe','Gib','Ziehe','Drücke','Rede mit'];
const fresh=()=>({room:'shop',x:640,y:490,inv:[],f:{},mute:false,intro:false});
let S=fresh();try{S=Object.assign(S,JSON.parse(localStorage.fvw||'{}'))}catch(e){}
let verb=null,held=null,mouse={x:640,y:300},say=[],target=null,dir=1,T=0,until=0,speaker='',fade=1;
const BG={shop:bake(bgShop,7),market:bake(bgMarket,11),tower:bake(bgTower,5)};
const has=i=>S.inv.includes(i),drop=i=>S.inv=S.inv.filter(x=>x!=i);

// ---------- Ton ----------
let ac;
function tone(f,d=.2,type='sine',v=.08,at=0){if(!ac||S.mute)return;const o=ac.createOscillator(),a=ac.createGain(),s=ac.currentTime+at;o.type=type;o.frequency.value=f;a.gain.setValueAtTime(.0001,s);a.gain.exponentialRampToValueAtTime(v,s+.015);a.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(a).connect(ac.destination);o.start(s);o.stop(s+d+.05)}
const TUNE={shop:[659,0,523,587,659,0,784,0,698,659,587,0,523,0,0,0],market:[784,880,784,659,0,0,784,880,784,659,0,0,988,0,880,784],tower:[220,0,0,262,0,0,247,0,196,0,0,233,0,0,0,0]};
let beat=0;setInterval(()=>{if(S.f.run)return;const n=TUNE[S.room][beat%16];if(n){tone(n,.9,'sine',.035);tone(n*2,.5,'sine',.012)}if(beat%4==0)tone(n?n/4:131,1.2,'triangle',.03);if(S.room!='market')tone(beat%2?1900:2400,.025,'square',.006);beat++},360);
const jingle=n=>n.forEach((f,i)=>tone(f,.5,'triangle',.09,i*.11));

// ---------- Texte, Dinge ----------
function talk(...l){say=l.map(t=>{const m=t.match(/^(Bruno|Rabe): (.*)/);return m?{who:m[1],t:m[2]}:{who:'Tilda',t}});next()}
function next(){const s=say[0];speaker=s?s.who:'';if(s)until=T+70+s.t.length*2.4}
function get(i){S.inv.push(i);jingle([659,880,1175])}
function go(r,x){S.room=r;S.x=x;S.y=495;target=null;say=[];speaker='';fade=1;tone(130,.3,'triangle',.12)}
const ITEMS={
 cookie:{n:'Lebkuchenherz',l:'Noch warm. Riecht nach Zimt.',c(){path('M0 26C-44 -4 -20 -36 0 -12C20 -36 44 -4 0 26Z','#a5611f','#4a2608');line('#fff',3,-17,-9,0,13,17,-9)}},
 oil:{n:'Ölkännchen',l:'Feinstes Uhrenöl. Gegen Rost unschlagbar.',c(){oilcan(-2,6,1.2)}},
 bauble:{n:'Glitzerkugel',l:'So glänzend, dass man sich darin sieht.',c(){dot(0,4,22,rad(-8,-4,32,'#fff','#e8303c','#501020'),INK);box(-6,-24,12,8,'#e0c060',2,INK,2)}},
 gear:{n:'Zahnrad',l:'Messing, 52 Zähne. Das gehört in die Turmuhr!',c(){gear(0,0,28,.2)}},
 key:{n:'Turmschlüssel',l:'Groß, schwer und wichtig.',c(){line(INK,11,-10,0,28,0);line('#d8a840',7,-10,0,28,0);line('#d8a840',7,26,0,26,14);line('#d8a840',7,14,0,14,10);dot(-18,0,13,null,INK,11);dot(-18,0,13,null,'#d8a840',6)}}};
const HOT={
 shop:[['door','Tür zum Marktplatz',60,132,170,298,230],['cookie','Lebkuchen',530,318,70,36,560,()=>!S.f.cookie],['can','Ölkännchen',562,368,60,30,590,()=>S.f.drawer&&!S.f.oil],['drawer','Schublade',508,384,156,52,590],['lamp','Werkbanklampe',606,268,76,82,660],['window','Fenster',292,96,270,212,420],['cuckoo','Kuckucksuhr',985,90,142,250,1010],['clock','Standuhr',828,60,126,376,850],['stove','Ofen',1100,290,140,156,1070],['wall','Wanduhren',600,88,190,156,720]],
 market:[['home','Werkstatt',146,344,70,88,200],['raven','Rabe',350,286,100,56,300],['well','Brunnen',320,344,145,130,300],['bauble','Rote Kugel',638,354,38,36,655,()=>!S.f.bauble],['tree','Christbaum',530,130,196,320,610],['bruno','Nachtwächter Bruno',985,268,110,220,900],['tdoor','Turmtür',822,316,86,118,865],['tclock','Turmuhr',795,120,140,140,850]],
 tower:[['down','Treppe nach unten',40,190,168,244,200],['slot','Freier Achszapfen',628,284,108,108,660],['works','Uhrwerk',400,230,480,210,520],['lever','Hebel',930,285,100,150,930],['bell','Glocke',1084,82,112,150,1070],['face','Zifferblatt',482,32,316,200,640]]};

function end(){S.f.run=1;S.f.won=1;say=[];for(let i=0;i<12;i++){tone(196,2.6,'sine',.18,i*.9);tone(392,2,'sine',.07,i*.9);tone(523,1.4,'sine',.04,i*.9)}
 talk('Sie läuft! Zwölf Schläge!','Bruno: Frohe Weihnachten, Tilda! Das ganze Dorf ist wach!','Du hast Weihnachten gerettet. ENDE  (N = neues Spiel)')}

function act(v,o,it){const f=S.f,use=['Benutze','Öffne'].includes(v)&&!it;
 if(it){
  if(it=='cookie'&&o=='bruno'){drop(it);f.fed=1;get('key');return talk('Bruno: Lebkuchen! Von deiner Meisterin?','Bruno: Mit vollem Magen geb ich dir sogar den Turmschlüssel.')}
  if(it=='bauble'&&o=='raven'){drop(it);f.gear=1;get('gear');return talk('Rabe: KRAAA! Glitzer!','Er lässt das Zahnrad fallen und schnappt sich die Kugel.')}
  if(it=='key'&&o=='tdoor'){drop(it);f.door=1;jingle([180,140,360]);return talk('KLACK. Die Turmtür ist offen.')}
  if(it=='gear'&&(o=='slot'||o=='works')){drop(it);f.gearin=1;jingle([300,450,600]);return talk(f.oiled?'Sitzt! Jetzt den Hebel.':'Sitzt! Aber alles ist voller Rost.')}
  if(it=='oil'&&(o=='works'||o=='slot')){drop(it);f.oiled=1;jingle([500,700]);return talk('Ein Tropfen hier, ein Tropfen da … blitzblank!')}
  if(it=='cookie'&&o=='raven')return talk('Rabe: Krah. (Er will lieber etwas Glänzendes.)');
  return talk('Das passt nicht zusammen.')}
 if(o=='door'&&use)return go('market',250);
 if(o=='home'&&use)return go('shop',260);
 if(o=='down'&&v!='Schau an')return go('market',865);
 if(o=='tdoor'&&use)return f.door?go('tower',240):talk('Abgeschlossen. Den Schlüssel hat bestimmt der Nachtwächter.');
 if(o=='cookie'&&v=='Nimm'){f.cookie=1;get('cookie');return talk('Eins nehme ich mit. Für unterwegs. Ganz sicher.')}
 if(o=='drawer'&&['Öffne','Ziehe'].includes(v)){f.drawer=1;tone(220,.2,'sawtooth');return talk(f.oil?'Leer.':'Da ist ja das Ölkännchen!')}
 if(o=='drawer'&&['Schließe','Drücke'].includes(v)){f.drawer=0;tone(180,.2,'sawtooth');return}
 if(o=='can'&&v=='Nimm'){f.oil=1;get('oil');return talk('Das kann ich gebrauchen.')}
 if(o=='bauble'&&['Nimm','Ziehe'].includes(v)){f.bauble=1;get('bauble');return talk('Ich borge sie mir nur. Versprochen.')}
 if(o=='cuckoo'&&['Ziehe','Drücke','Benutze'].includes(v)){jingle([784,622,784,622]);return talk('KUCKUCK! Die geht wenigstens noch. Oder … nein, sie steht auch.')}
 if(o=='lever'&&['Ziehe','Drücke','Benutze'].includes(v)){if(f.run)return talk('Bloß nicht wieder ausschalten!');if(!f.gearin)return talk('Es knirscht. Da fehlt ein Zahnrad.');if(!f.oiled)return talk('Der Rost klemmt alles fest. Das braucht Öl.');return end()}
 if(o=='bell'&&['Drücke','Ziehe','Benutze'].includes(v)){jingle([196]);return talk('BOOOONG. Huch!')}
 if(v=='Rede mit'){
  if(o=='bruno')return talk('Guten Abend, Bruno.',...(f.run?['Bruno: Was für ein Geläut!']:f.fed?['Bruno: Der Turm ist gleich hier. Ab mit dir!','Bruno: Ein Zahnrad hab ich beim Raben am Brunnen gesehen.']:['Bruno: Kind, die Turmuhr steht! Fünf vor zwölf.','Bruno: Ohne zwölf Schläge wird nie Weihnachten.','Bruno: Ich würde ja helfen, aber mein Magen knurrt.']));
  if(o=='raven')return talk('Hast du das Zahnrad aus der Turmuhr geklaut?',f.gear?'Rabe: Krah. (Sehr zufrieden.)':'Rabe: Krah! (Meins! Außer du hast was Schöneres.)');
  return talk('Keine Antwort.')}
 if(v=='Schau an')return talk({door:'Draußen wartet der Marktplatz.',cookie:'Meisterin Ottilies Lebkuchenherzen.',can:'Mein Ölkännchen.',drawer:f.drawer?'Meine Krimskramsschublade.':'Die Schublade der Werkbank.',lamp:'Ohne die sehe ich die kleinen Schrauben nicht.',window:'Das Dorf wartet auf Weihnachten.',cuckoo:'Fünf vor zwölf. Wie alle Uhren heute.',clock:'Ihr Pendel schwingt, aber die Zeiger rühren sich nicht.',stove:'Schön warm.',wall:'Alle stehen auf fünf vor zwölf. Unheimlich.',home:'Unsere Werkstatt.',raven:f.gear?'Er bewundert sich in der Kugel.':'Der Rabe hat ein Zahnrad im Schnabel!',well:'Zugefroren.',bauble:'Die glänzt besonders schön.',tree:'Der schönste Baum im ganzen Tal.',bruno:'Bruno, der Nachtwächter. An seinem Gürtel klimpert es.',tdoor:'Die Tür zum Uhrturm.',tclock:f.run?'Zwölf Uhr! Endlich!':'Fünf vor zwölf. Seit Stunden.',down:'Zurück zum Markt.',slot:f.gearin?'Passt perfekt.':'Hier fehlt ein Zahnrad.',works:f.oiled?'Frisch geölt.':'Völlig verrostet.',lever:'Damit startet man die Uhr.',bell:'Die große Glocke.',face:'Die Uhr von hinten. Alles spiegelverkehrt.'}[o]);
 talk({Nimm:'Das bleibt, wo es ist.','Öffne':'Das lässt sich nicht öffnen.','Schließe':'Da gibt es nichts zu schließen.',Ziehe:'Bewegt sich keinen Millimeter.','Drücke':'Nichts passiert.'}[v]||'So geht das nicht.')}

// ---------- Eingabe ----------
const hit=(x,y)=>HOT[S.room].find(h=>(!h[7]||h[7]())&&x>=h[2]&&x<h[2]+h[4]&&y>=h[3]&&y<h[3]+h[5]);
const verbAt=(x,y)=>y>588&&x>16&&x<496?((y-592)/40|0)*3+((x-16)/160|0):-1;
const slotAt=(x,y)=>y>596&&x>520?((x-520)/128|0):-1;
const pos=e=>{const b=cv.getBoundingClientRect();return{x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height}};
cv.onmousemove=e=>mouse=pos(e);
cv.oncontextmenu=e=>{e.preventDefault();verb=held=null};
cv.onclick=e=>{ac=ac||new AudioContext();const{x,y}=pos(e);
 if(say.length){say.shift();return next()}
 if(y>=SH){const v=verbAt(x,y),i=S.inv[slotAt(x,y)];if(v>=0&&v<9){verb=VERBS[v];held=null;tone(900,.05)}else if(i){if(verb=='Benutze'||verb=='Gib')held=i;else{talk(ITEMS[i].l);verb=null}}return}
 const h=hit(x,y),v=verb||'Schau an',it=held;verb=held=null;
 if(h){const exit=['door','home','down','tdoor'].includes(h[0])&&v=='Schau an'&&!it;
  target={x:h[6],y:495,then:()=>{dir=h[2]+h[4]/2<S.x?-1:1;act(exit&&e.detail<9?(h[0]=='down'?'Benutze':'Öffne'):v,h[0],it)}}}
 else target={x:Math.max(60,Math.min(1220,x)),y:Math.max(465,Math.min(535,y))}};
onkeydown=e=>{const k=e.key.toLowerCase();if(k=='n'){S=fresh();say=[];start()}if(k=='m')S.mute=!S.mute};

// ---------- Bild ----------
function text(s,x,y,c,size,al='center'){g.font=`bold ${size}px "Trebuchet MS",Verdana,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='rgba(15,5,20,.95)';g.lineWidth=size/4.5;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)}
function wrap(s,n=46){const l=[''];for(const w of s.split(' '))if((l[l.length-1]+w).length>n)l.push(w+' ');else l[l.length-1]+=w+' ';return l}
function frame(){T++;g=ctx;
 if(say.length&&T>until){say.shift();next()}
 let walking=false;
 if(target){const dx=target.x-S.x,dy=target.y-S.y,d=Math.hypot(dx,dy);if(d<5){const th=target.then;target=null;th&&th()}else{walking=true;S.x+=dx/d*5;S.y+=dy/d*5;if(Math.abs(dx)>3)dir=Math.sign(dx);if(T%13==0)tone(S.room=='market'?70:95,.07,'triangle',.07)}}
 const f=S.f;g.drawImage(BG[S.room],0,0);
 if(S.room=='shop')fxShop(T,f);
 if(S.room=='market'){fxMarket(T,f);drawBruno(1040,482,{t:T,d:-1,talk:speaker=='Bruno',wave:f.run})}
 if(S.room=='tower')fxTower(T,f);
 figure(S.x,S.y,{...TILDA,t:T,d:dir,walk:walking,talk:speaker=='Tilda',s:1.05+(S.y-495)*.002,wave:f.run&&!walking});
 // Stimmung
 if(S.room=='market')fxSnow(T);
 if(f.run&&S.room=='market')for(let i=0;i<6;i++){const k=(T+i*23)%80,x=150+i*200,y=90+(i%3)*50,c=['#ff5060','#ffd040','#50c0ff'][i%3];for(let j=0;j<18;j++){const a=j*TAU/18;dot(x+Math.cos(a)*k*1.5,y+Math.sin(a)*k*1.5+k*k*.008,3*(1-k/80),c)}}
 shade(0,0,W,SH,rad(S.room=='shop'?760:640,330,900,'#ffffff','#f0e4ee',S.room=='market'?'#8a86b8':'#4a2c50'));
 // Bedienfeld
 box(0,SH,W,H-SH,lin(0,SH,0,H,'#3a1c12','#1a0a08'));box(0,SH,W,4,'#e8b850');box(0,SH+4,W,2,'#6a4010');
 const hs=mouse.y<SH&&hit(mouse.x,mouse.y),mv=verbAt(mouse.x,mouse.y),mi=S.inv[slotAt(mouse.x,mouse.y)];
 VERBS.forEach((v,i)=>{const x=16+i%3*160,y=592+(i/3|0)*40,on=verb==v,hv=mv==i;box(x,y,152,36,on?lin(0,y,0,y+36,'#ffd870','#c88420'):lin(0,y,0,y+36,hv?'#8a4e2a':'#6a3a20','#3c1e10'),9,on?'#fff0b0':'#c8953c',2);text(v,x+76,y+19,on?'#2a1204':hv?'#fff':'#ffe6b0',20)});
 for(let i=0;i<5;i++){const x=524+i*150;box(x,598,138,108,rad(x+69,652,90,'#5a3424','#1e0c08'),12,held&&S.inv[i]==held?'#fff0a0':'#c8953c',held&&S.inv[i]==held?5:2);const id=S.inv[i];if(id){g.save();g.translate(x+69,652);g.scale(1.45,1.45);ITEMS[id].c();g.restore()}}
 box(380,SH-20,520,36,'rgba(25,8,10,.85)',18,'#c8953c',2);
 const obj=hs?hs[1]:mi?ITEMS[mi].n:'';text(`${verb||'Gehe zu'}${held?' '+ITEMS[held].n+(verb=='Gib'?' an':' mit'):''} ${obj}`,640,SH-1,'#ffe6b0',19);
 const s=say[0];if(s){const sp=s.who=='Bruno'?{x:1040,c:'#a8d0ff'}:s.who=='Rabe'?{x:420,c:'#d8b8ff'}:{x:S.x,c:'#ffe27a'};const l=wrap(s.t,38),x=Math.max(330,Math.min(950,sp.x)),y=(S.room=='market'&&s.who!='Rabe'?170:120)-l.length*18;l.forEach((t,i)=>text(t.trim(),x,y+i*38,sp.c,30))}
 text('M = Ton   N = neu',1266,18,'#ffffffaa',14,'right');
 if(fade>0){g.fillStyle=`rgba(8,2,12,${fade})`;g.fillRect(0,0,W,SH);fade-=.06}
 // Zeiger
 const {x:mx,y:my}=mouse,c=hs||mv>=0||mi?'#ffd040':'#fff';if(held){g.save();g.translate(mx+30,my+30);ITEMS[held].c();g.restore()}path(`M${mx} ${my}l0 30l8 -7l7 15l8 -4l-7 -14l11 -1Z`,c,INK,2.5);cv.style.cursor='none';
 localStorage.fvw=JSON.stringify(S)}
function start(){talk('Alle Uhren stehen auf fünf vor zwölf …','Wenn die Turmuhr nicht schlägt, fällt Weihnachten aus!')}
if(!S.intro){S.intro=true;start()}
setInterval(frame,33);
