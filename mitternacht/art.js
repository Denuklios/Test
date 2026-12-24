// Alle Grafiken: gemalt per Canvas, Hintergründe werden einmal vorgerendert
const W=1280,H=720,SH=560;
let g;
const TAU=Math.PI*2;
let seed=1;const rnd=(a=1,b=0)=>{seed=(seed*16807)%2147483647;return b+(seed/2147483647)*(a-b)};
function lin(x0,y0,x1,y1,...c){const q=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));return q}
function rad(x,y,r,...c){const q=g.createRadialGradient(x,y,0,x,y,r);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));return q}
function box(x,y,w,h,f,r=0,s,lw=3){g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw;g.stroke()}}
function path(d,f,s,lw=3){const p=new Path2D(d);if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=lw;g.lineJoin=g.lineCap='round';g.stroke(p)}}
function dot(x,y,r,f,s,lw=3){g.beginPath();g.arc(x,y,r,0,TAU);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw;g.stroke()}}
function oval(x,y,rx,ry,f,s,lw=3,a=0){g.beginPath();g.ellipse(x,y,rx,ry,a,0,TAU);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw;g.stroke()}}
function line(c,lw,...p){g.strokeStyle=c;g.lineWidth=lw;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
function glow(x,y,r,c,a=1){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=rad(x,y,r,c,'rgba(0,0,0,0)');g.fillRect(x-r,y-r,r*2,r*2);g.restore()}
function shade(x,y,w,h,q){g.save();g.globalCompositeOperation='multiply';g.fillStyle=q;g.fillRect(x,y,w,h);g.restore()}
function grain(x,y,w,h,n,c,len=40){for(let i=0;i<n;i++){const a=x+rnd(w),b=y+rnd(h),l=rnd(len,6);line(c,rnd(2,.5),a,b,Math.min(x+w,a+l),b+rnd(2,-2))}}
function speckle(x,y,w,h,n,c,r=2){g.fillStyle=c;for(let i=0;i<n;i++){g.beginPath();g.arc(x+rnd(w),y+rnd(h),rnd(r,.4),0,TAU);g.fill()}}
function plank(x,y,w,h,base){box(x,y,w,h,base);grain(x,y+2,w,h-4,w*h/700,'rgba(30,10,0,.22)',60);grain(x,y+2,w,h-4,w*h/1800,'rgba(255,210,150,.14)');line('rgba(20,6,0,.65)',2,x,y+h,x+w,y+h)}
function gear(x,y,r,a,f,s='#3a2408'){g.save();g.translate(x,y);g.rotate(a);const n=Math.max(8,r/4|0);g.beginPath();for(let i=0;i<n*4;i++){const q=i/(n*4)*TAU,k=(i%4<2)?r:r*.84;g.lineTo(Math.cos(q)*k,Math.sin(q)*k)}g.closePath();g.fillStyle=f||rad(-r*.3,-r*.3,r*1.6,'#ffe08a','#c48a2c','#6b4210');g.fill();g.strokeStyle=s;g.lineWidth=2.5;g.stroke();for(let i=0;i<5;i++){dot(Math.cos(i*TAU/5)*r*.45,Math.sin(i*TAU/5)*r*.45,r*.16,'rgba(40,20,0,.75)')}dot(0,0,r*.18,'#8a5a18',s,2);dot(0,0,r*.06,'#2a1600');g.restore()}
function clockface(x,y,r,h,m,rim='#7a4a1c'){dot(x,y,r*1.14,rad(x-r*.4,y-r*.4,r*2,'#f0c060',rim,'#2c1606'),'#241004');dot(x,y,r,rad(x-r*.3,y-r*.3,r*1.4,'#fffbea','#ecd9a8','#bfa56c'),'#3a2408',2);for(let i=0;i<12;i++){const a=i*TAU/12;line('#2a1a0a',i%3?1.5:3.5,x+Math.sin(a)*r*.78,y-Math.cos(a)*r*.78,x+Math.sin(a)*r*.92,y-Math.cos(a)*r*.92)}const ha=(h+m/60)*TAU/12,ma=m*TAU/60;line('#160a02',Math.max(2,r*.09),x,y,x+Math.sin(ha)*r*.48,y-Math.cos(ha)*r*.48);line('#160a02',Math.max(1.5,r*.055),x,y,x+Math.sin(ma)*r*.76,y-Math.cos(ma)*r*.76);dot(x,y,r*.08,'#a0661c')}
function icicles(x,y,w){for(let i=x;i<x+w;i+=rnd(16,7)){const l=rnd(24,5);path(`M${i-3} ${y}L${i+3} ${y}L${i} ${y+l}Z`,lin(i,y,i,y+l,'#eaf6ff','rgba(150,200,255,.5)'))}}
function snowcap(x,y,w,t=14){g.fillStyle=lin(0,y-t,0,y+6,'#ffffff','#a9c1e8');g.beginPath();g.moveTo(x,y+4);for(let i=0;i<=w;i+=18)g.quadraticCurveTo(x+i-9,y-t+rnd(5,-5),x+Math.min(i,w),y-t*.6+rnd(4,-4));g.lineTo(x+w,y+5);g.closePath();g.fill()}

function bake(fn,s){const c=document.createElement('canvas');c.width=W;c.height=SH;const old=g;g=c.getContext('2d');seed=s;fn();g=old;return c}

// ---------- Werkstatt ----------
function bgShop(){
 box(0,0,W,SH,lin(0,0,0,430,'#2b1422','#6b3428','#7d4130'));
 for(let x=0;x<W;x+=54){box(x,40,27,370,'rgba(255,190,120,.05)');for(let y=70;y<400;y+=60)dot(x+40,y+(x/54%2)*30,4,'rgba(255,200,130,.16)')}
 // Holzvertäfelung
 box(0,330,W,100,lin(0,330,0,430,'#6a371c','#3b1c0d'));for(let x=8;x<W;x+=92){box(x,346,76,68,'rgba(0,0,0,.22)',6);box(x+4,350,68,60,lin(0,350,0,410,'#74401f','#4a2412'),5)}plank(0,324,W,14,'#8a4f26');
 // Balken
 plank(0,0,W,46,lin(0,0,0,46,'#2a1308','#57301a'));for(const x of[250,640,1030]){plank(x-22,40,44,24,'#3d1f0e')}
 for(const x of[0,1246])box(x,0,34,430,lin(x,0,x+34,0,'#4a2715','#2a1308'));
 // Dielen
 for(let y=430,h=16;y<SH;y+=h,h+=5){for(let x=-rnd(200);x<W;){const w=rnd(330,180);plank(x,y,w,h,['#7a4522','#6b3a1c','#855028','#70401f'][rnd(4)|0]);line('rgba(20,6,0,.6)',2,x,y,x,y+h);dot(x+8,y+h/2,2,'#2a1206');x+=w}}
 shade(0,430,W,130,lin(0,430,0,480,'#6a4a55','#ffffff'));
 // Teppich
 path('M420 478L872 470L912 534L372 542Z','#5a1620','#2c0a10',5);path('M444 486L850 479L880 526L408 533Z',null,'#c8953c',4);path('M478 494L820 489L840 516L456 522Z','#223c5a','#c8953c',3);
 // Tür
 box(46,118,196,314,'#2e1508',[96,96,4,4]);box(60,132,168,298,lin(60,0,228,0,'#9a5a2c','#6b3818'),[82,82,0,0],'#2a1206',5);
 for(let x=92;x<220;x+=33)line('rgba(30,10,0,.5)',3,x,150,x,428);grain(62,190,164,235,70,'rgba(30,10,0,.25)');
 dot(144,215,34,'#2e1508');dot(144,215,28,lin(0,187,0,243,'#1b2c5c','#6a86c8'));speckle(120,192,48,46,18,'#fff');line('#5a3014',5,144,187,144,243);line('#5a3014',5,116,215,172,215);
 for(const y of[262,382]){box(60,y,120,12,lin(0,y,0,y+12,'#555','#1c1c22'),3);for(const x of[74,104,134,164])dot(x,y+6,3,'#999')}
 dot(204,322,10,rad(201,319,14,'#ffe9a0','#a8741c'),'#3a2408',2);
 // Fenster mit Dorf
 box(292,96,270,212,'#2e1508',8);g.save();g.beginPath();g.rect(306,110,242,184);g.clip();
 box(306,110,242,184,lin(0,110,0,294,'#0b1436','#2b4a86','#6d8cc0'));speckle(306,110,242,90,60,'#fff',1.6);dot(512,142,18,'#fff4c8');glow(512,142,60,'#6a6a48');
 path('M306 240 Q370 200 430 232 T548 220 V294 H306Z','#8fa8d4');
 for(const[x,y,w,h]of[[316,216,46,52],[372,232,54,42],[438,206,34,70],[482,228,56,48]]){box(x,y,w,h,'#1c2446');path(`M${x-7} ${y+2}L${x+w/2} ${y-26}L${x+w+7} ${y+2}Z`,'#e6efff');for(let i=0;i<2;i++){box(x+8+i*(w-24),y+12,9,12,'#ffce62');glow(x+12+i*(w-24),y+18,18,'#8a5a10')}}
 path('M306 270 Q400 255 470 274 T548 266 V294 H306Z','#dbe7ff');g.restore();
 line('#5a3014',9,427,110,427,294);line('#5a3014',9,306,200,548,200);box(306,110,242,184,null,0,'#7a4420',9);
 path('M306 294 Q330 262 372 290Z','rgba(240,248,255,.9)');path('M548 294 Q520 250 486 290Z','rgba(240,248,255,.9)');plank(284,306,286,16,'#8a4f26');
 path('M284 92 Q300 200 270 306 L300 306 Q322 190 324 92Z',lin(270,0,324,0,'#7a1c26','#b03840'));path('M570 92 Q554 200 584 306 L554 306 Q532 190 530 92Z',lin(530,0,584,0,'#b03840','#7a1c26'));box(270,86,316,10,'#c8953c',5);
 // Uhrenwand
 clockface(645,150,40,11,55);clockface(745,116,27,11,55,'#3a6a5a');clockface(752,206,35,11,55,'#7a2a2a');
 // Standuhr
 box(836,96,108,340,lin(836,0,944,0,'#4a2210','#8a4c24','#3a1a0a'),8,'#200c04',4);path('M828 104 Q890 44 952 104Z','#5a2c14','#200c04',4);dot(890,68,9,'#e0b050');clockface(890,152,37,11,55);box(856,218,68,160,'#1c0c06',34,'#c8953c',4);box(826,420,128,16,'#2c1408',4);
 // Kuckucksuhr-Gehäuse
 box(1004,142,104,112,lin(1004,0,1108,0,'#6a3416','#9a5a2a','#4a220c'),8,'#220e04',4);path('M984 154 L1056 88 L1128 154 L1114 166 L1056 116 L998 166Z','#3c1a0a','#1c0a02',3);
 for(const[x,y]of[[1010,160],[1102,160],[1012,240],[1100,240]])oval(x,y,12,7,'#3f7a34','#1c3a14',2,x<1056?.7:-.7);box(1038,148,36,30,'#1c0a02',[18,18,2,2],'#c8953c',2);clockface(1056,214,27,11,55);
 // Werkbank
 box(300,376,26,74,'#3a1a0a');box(676,376,26,74,'#3a1a0a');plank(312,398,378,12,'#4a2410');box(276,352,452,30,lin(0,352,0,382,'#b5733a','#5e3014'),6,'#2a1206',3);grain(280,356,444,22,40,'rgba(30,10,0,.3)');
 box(512,382,150,42,lin(0,382,0,424,'#8a4e26','#5a2e14'),4,'#220e04',3);
 gear(318,338,17,.3);gear(348,344,11,.9);gear(330,352,8,0,'#9aa4b0');line('#9aa0aa',6,372,348,428,344);line('#8a3a1a',10,428,344,458,342);
 oval(566,348,34,6,'#c8c8d4','#667',2);
 // Lampe
 line('#8a6a2c',7,676,352,676,310,646,288);path('M610 306 L628 270 L668 278 L664 312Z',lin(610,270,668,312,'#2f7a58','#14382a'),'#0a2016');
 // Ofen
 box(1150,0,30,310,lin(1150,0,1180,0,'#3a3a44','#14141a'));box(1108,300,118,128,lin(1108,0,1226,0,'#50505c','#1c1c24','#0e0e14'),14,'#08080c',4);box(1096,290,142,18,'#2c2c36',6,'#08080c');for(const x of[1116,1206])box(x,426,14,22,'#14141a',3);box(1128,330,78,62,'#0a0504',10,'#8a6a3c',4);
}
function fxShop(t,f){
 // Pendel
 for(const[x,y,l]of[[890,232,106],[1030,254,70],[1082,254,88]]){const a=Math.sin(t/(x==890?22:15)+x)*(x==890?.18:.05),px=x+Math.sin(a)*l,py=y+Math.cos(a)*l;line('#c8953c',x==890?4:2,x,y,px,py);if(x==890)dot(px,py,17,rad(px-5,py-5,24,'#ffe9a0','#b07818'),'#3a2408');else oval(px,py+8,7,15,'#6a3a14','#2a1204',2)}
 // Feuer
 g.save();g.beginPath();g.roundRect(1131,333,72,56,8);g.clip();box(1128,330,80,62,'#3a0c04');for(let i=0;i<7;i++){const x=1136+i*11,h=26+Math.sin(t/4+i*2)*10+Math.sin(t/7+i)*7;path(`M${x-10} 390Q${x-9} ${390-h*.6} ${x+Math.sin(t/5+i)*5} ${390-h}Q${x+10} ${390-h*.5} ${x+11} 390Z`,i%2?'#ff9a20':'#ffd050')}g.restore();
 for(let x=1142;x<1200;x+=18)line('#14141a',4,x,332,x,390);
 const fl=.85+Math.sin(t/5)*.08+Math.sin(t/2.3)*.04;
 glow(1167,362,240,'#7a3008',fl);glow(636,315,210,'#6a4a14',fl);oval(640,306,18,5,'#fff2b0',null,0,.25);
 // Lebkuchen
 if(!f.cookie)for(const[x,y]of[[552,338],[574,340],[565,331]]){path(`M${x} ${y+10}C${x-18} ${y-2} ${x-8} ${y-14} ${x} ${y-4}C${x+8} ${y-14} ${x+18} ${y-2} ${x} ${y+10}Z`,'#a5611f','#4a2608',2);line('#fff',1.5,x-7,y-4,x,y+4,x+7,y-4)}
 // Schublade
 if(f.drawer){box(508,396,158,40,lin(0,396,0,436,'#9a5a2c','#5a2e14'),4,'#220e04');box(516,390,142,10,'#1c0a02');if(!f.oil)oilcan(590,388,.8)}
 dot(587,f.drawer?416:403,8,'#e0b050','#3a2408',2);
}
function oilcan(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);path('M-18 12 L-14 -10 L12 -10 L18 12Z',lin(-18,0,18,0,'#e8d8a0','#9a7428','#5a400c'),'#2a1c04',2);line('#b08a34',5,6,-10,30,-26);line('#8a6a24',4,-14,-6,-26,2,-16,10);dot(-2,-14,5,'#d8b050','#2a1c04',2);g.restore()}

// ---------- Marktplatz ----------
function house(x,y,w,h,c,c2){box(x,y,w,h,lin(x,0,x+w,0,c,c2),0,'#141030',3);for(let i=0;i<w;i+=44)line('rgba(30,14,10,.45)',7,x+i,y,x+i,y+h);line('rgba(30,14,10,.55)',9,x,y+h*.5,x+w,y+h*.5);
 path(`M${x-22} ${y+6}L${x+w/2} ${y-96}L${x+w+22} ${y+6}Z`,lin(0,y-96,0,y,'#3a2458','#241640'),'#100a24',4);path(`M${x-26} ${y+4}L${x+w/2} ${y-104}L${x+w+26} ${y+4}L${x+w+8} ${y+8}Q${x+w*.75} ${y-44} ${x+w/2} ${y-78}Q${x+w*.3} ${y-40} ${x-8} ${y+10}Z`,lin(0,y-104,0,y,'#fff','#b8ccf0'));snowcap(x-10,y+4,w+20,10);icicles(x-8,y+10,w+16)}
function win(x,y,w=46,h=58){box(x-6,y-6,w+12,h+12,'#3a1c10',5);box(x,y,w,h,rad(x+w/2,y+h*.6,w,'#fff0b0','#ffb038','#b0601c'),3);line('#4a2410',4,x+w/2,y,x+w/2,y+h);line('#4a2410',4,x,y+h*.45,x+w,y+h*.45);glow(x+w/2,y+h/2,w*1.3,'#5a3408');snowcap(x-9,y+h+9,w+18,9)}
function bgMarket(){
 box(0,0,W,SH,lin(0,0,0,400,'#070b24','#172a62','#4a5c9a','#a88aa8'));speckle(0,0,W,260,240,'#fff',1.7);dot(178,78,34,'#fff6d0');dot(167,71,7,'rgba(190,180,140,.4)');dot(190,90,5,'rgba(190,180,140,.4)');glow(178,78,150,'#4a4a50');
 path('M0 330 L140 190 L250 280 L390 150 L560 300 L720 180 L900 310 L1060 170 L1280 300 V420 H0Z',lin(0,150,0,420,'#7486bc','#3a4478'));
 path('M140 190L170 222L150 218L128 232Z M390 150L430 196L398 188L366 210Z M720 180L756 214L716 206L690 220Z M1060 170L1102 210L1064 204L1030 218Z','#e8f0ff');
 for(let i=0;i<46;i++){const x=rnd(W),y=rnd(372,300),h=rnd(80,36);path(`M${x} ${y-h}L${x+h*.3} ${y}L${x-h*.3} ${y}Z`,'#161c46')}
 house(40,240,200,190,'#a5543c','#6a2c2c');win(70,270);win(164,270);win(70,356,46,50);box(150,348,60,82,'#4a2414',[30,30,0,0],'#1c0c04');dot(198,392,5,'#e0b050');
 house(268,278,170,152,'#4a7a6c','#284a50');win(290,304,42,48);win(372,304,42,48);win(330,376,50,40);
 house(1052,252,190,178,'#c08a44','#7a4c28');win(1076,282);win(1170,282);win(1122,362,52,46);
 // Turm
 box(770,96,190,336,lin(770,0,960,0,'#8a86a8','#5a567c','#343056'),0,'#14122c',4);for(let y=110,r=0;y<430;y+=24,r++)for(let x=772-(r%2)*24;x<955;x+=48)box(Math.max(772,x),y,Math.min(46,958-x),22,`rgba(${rnd(2)<1?'255,255,255,.06':'0,0,20,.12'})`,4,'rgba(20,16,50,.35)',1);
 path('M748 104 L865 -30 L982 104Z',lin(748,0,982,0,'#56306a','#24143c'),'#100a24',4);path('M756 102L865 -26L848 40L820 70L798 70Z','rgba(240,246,255,.92)');snowcap(752,104,226,14);icicles(756,110,218);
 clockface(865,190,60,11,55,'#8a6a2c');
 box(822,318,86,114,'#2a1208',[43,43,0,0],'#c0b8d8',6);for(const x of[844,865,886])line('rgba(0,0,0,.45)',3,x,322,x,430);box(822,352,64,9,'#222');box(822,402,64,9,'#222');dot(890,386,8,'#14141a','#b09050',2);
 // Boden: verschneit
 box(0,418,W,142,lin(0,418,0,560,'#8ea4d4','#dfe9ff','#b9caf0'));snowcap(0,424,W,12);
 for(let i=0;i<70;i++){const x=rnd(W),y=rnd(560,440);oval(x,y,rnd(34,10),rnd(6,2),'rgba(90,110,180,.16)')}speckle(0,430,W,130,260,'#fff',1.8);
 for(let i=0;i<13;i++){oval(300+i*42+(i%2)*9,492+(i%2)*16-i*2,10,5,'rgba(70,90,150,.28)')}
 // Lichterkette
 for(const[a,b,y]of[[240,430,238],[958,1062,224]]){g.beginPath();g.moveTo(a,y);g.quadraticCurveTo((a+b)/2,y+56,b,y);g.strokeStyle='#14301c';g.lineWidth=3;g.stroke();for(let i=1;i<8;i++){const u=i/8,x=a+(b-a)*u,yy=y+112*u*(1-u)+6,c=['#ff5a4a','#ffd850','#5ad0ff','#7cff7a'][i%4];diamond(x,yy,4,c);glow(x,yy,18,c,.45)}}
 // Brunnen
 oval(392,462,82,20,'rgba(40,60,130,.3)');path('M322 414 L338 460 Q392 480 446 460 L462 414Z',lin(322,0,462,0,'#a8a4c4','#6a668c','#44406a'),'#1c1a38');oval(392,414,70,16,'#b8b4d4','#1c1a38');oval(392,415,54,10,lin(0,405,0,425,'#cfeeff','#5a8ac0'));snowcap(322,412,30,10);snowcap(432,412,30,10);box(382,342,20,74,lin(382,0,402,0,'#a8a4c4','#44406a'),4,'#1c1a38');oval(392,342,30,8,'#b8b4d4','#1c1a38');icicles(364,348,56);
}
function fxMarket(t,f){
 // Baum
 box(612,404,30,40,'#4a2810');box(594,430,66,26,'#8a2430',5,'#3a0a10');
 [[627,186,44,66],[627,232,70,80],[627,284,96,90],[627,340,118,84]].forEach(([x,y,w,h],i)=>{path(`M${x} ${y-h*.55}Q${x+w*.3} ${y+h*.2} ${x+w} ${y+h*.55}Q${x+w*.5} ${y+h*.4} ${x+w*.3} ${y+h*.68}Q${x} ${y+h*.45} ${x-w*.3} ${y+h*.68}Q${x-w*.5} ${y+h*.4} ${x-w} ${y+h*.55}Q${x-w*.3} ${y+h*.2} ${x} ${y-h*.55}Z`,lin(x-w,0,x+w,0,'#2f7a46','#14482e','#0a2a22'),'#061c16',2.5);line('rgba(240,248,255,.85)',5,x-w*.75,y+h*.4,x-w*.45,y+h*.3);line('rgba(240,248,255,.85)',5,x+w*.35,y+h*.28,x+w*.7,y+h*.42)});
 [[612,200],[650,236],[588,262],[640,292],[576,318],[668,322],[610,356],[550,372],[702,370],[656,372]].forEach(([x,y],i)=>{const c=['#e8303c','#ffc830','#38a8f0','#c050e0'][i%4];if(i==9&&f.bauble)return;diamond(x,y,9,c);glow(x,y,24,c,.18+.14*Math.sin(t/8+i*2))});
 g.save();g.translate(627,146);g.rotate(Math.sin(t/30)*.08);path('M0 -20L6 -6L21 -5L9 5L13 20L0 11L-13 20L-9 5L-21 -5L-6 -6Z','#ffe060','#a86c10',2);g.restore();glow(627,146,70,'#806010',.8+.2*Math.sin(t/10));
 // Rabe auf dem Brunnen
 const bob=Math.sin(t/13)*2;g.save();g.translate(392,318+bob);poly([-24,0,-60,22,-44,20,-52,30,-18,14],'#14102a');poly([-30,-2,-8,-18,12,-14,26,0,14,18,-14,20],'#2c2654');poly([-20,-6,12,-8,-2,4,-26,14],'#181434');poly([6,-14,12,-34,30,-32,32,-12,20,-4],'#2c2654');poly([10,-30,8,-44,18,-34,24,-46,26,-31],'#181434');poly([30,-27,60,-18,44,-14,30,-12],'#f0a020');eye(21,-23,5,5,t%90<4,'#181434');line('#c07818',3,-10,19,-10,25);line('#c07818',3,6,18,8,25);
 if(!f.gear)gear(52,-4,15,t/60);g.restore();
 // Laterne
 line('#1c1a30',9,722,446,722,262);path('M704 262L712 228L732 228L740 262Z','#ffd87a','#1c1a30',4);path('M698 228L722 208L746 228Z','#1c1a30');snowcap(700,226,44,8);glow(722,246,120,'#7a5410',.9+Math.sin(t/6)*.06);
}
function fxSnow(t,n=130){g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<n;i++){const z=1+i%3,y=(i*97+t*z*.7)%540,x=(i*211+Math.sin(t/40+i)*26+t*.2*z)%W;g.beginPath();g.arc(x,y,z*.9,0,TAU);g.fill()}}

// ---------- Turmstube ----------
function bgTower(){
 box(0,0,W,SH,'#1c1830');for(let y=0,r=0;y<430;y+=44,r++)for(let x=-(r%2)*50;x<W;x+=100){box(x+3,y+3,94,38,lin(0,y,0,y+44,['#5a5478','#4e4a6c','#635a7c'][rnd(3)|0],'#322e4e'),7);speckle(x+6,y+6,88,32,7,'rgba(0,0,0,.22)',2.5)}
 // Zifferblatt von hinten
 dot(640,190,172,'#140e20');dot(640,190,158,rad(640,190,160,'#fff0c0','#d8a860','#7a5434'));g.save();g.translate(640,190);g.scale(-1,1);for(let i=0;i<12;i++){const a=i*TAU/12;line('#3a2414',i%3?6:12,Math.sin(a)*122,-Math.cos(a)*122,Math.sin(a)*146,-Math.cos(a)*146)}g.restore();dot(640,190,158,null,'#2a1c30',14);for(let i=0;i<6;i++){const a=i*TAU/12;line('rgba(50,30,30,.7)',7,640-Math.cos(a)*156,190-Math.sin(a)*156,640+Math.cos(a)*156,190+Math.sin(a)*156)}
 // Boden und Balken
 for(let y=430,h=18;y<SH;y+=h,h+=6)for(let x=-rnd(150);x<W;){const w=rnd(300,160);plank(x,y,w,h,['#5a3a2a','#4c3024','#64402c'][rnd(3)|0]);line('#1c0c06',2,x,y,x,y+h);x+=w}
 for(const x of[232,1010])plank(x,0,40,440,lin(x,0,x+40,0,'#6a4028','#2e1a10'));plank(0,0,W,38,'#38200f');line('#38200f',22,252,130,340,30);line('#38200f',22,1030,130,940,30);
 // Luke/Treppe
 box(40,190,168,244,'#08060e',[84,84,0,0],'#8a84a8',9);for(let i=0;i<6;i++)box(58+i*8,414-i*24,134-i*16,15,`rgb(${90-i*13},${60-i*9},${50-i*6})`);
 // Uhrwerk-Gestell
 box(400,236,480,206,null,8,'#1a1a24',16);line('#2c2c38',12,400,340,880,340);
 // Hebelkasten
 box(940,340,70,96,lin(940,0,1010,0,'#6a6a7c','#24242e'),10,'#0c0c12',4);
 // Glocke
 line('#2a1a0e',14,1140,38,1140,92);path('M1086 210Q1100 190 1102 140Q1110 86 1140 84Q1170 86 1178 140Q1180 190 1194 210Z',lin(1086,0,1194,0,'#ffd878','#a86c20','#4a2c08'),'#241404',4);oval(1140,210,54,10,'#6a4410','#241404');dot(1140,222,11,'#3a2a18');
}
function fxTower(t,f){
 const run=f.run?t/30:0,oil=f.oiled;
 const rust=oil?null:rad(-10,-10,90,'#b0704a','#7a4428','#3e2014');
 gear(486,300,66,run,rust);gear(588,362,48,-run*1.4+.2,rust);gear(778,292,70,-run*.9,rust);gear(820,392,42,run*1.6,rust);
 if(f.gearin)gear(682,338,52,run*1.3+.1,rust);else{dot(682,338,12,'#14141a','#888',3);g.setLineDash([8,9]);dot(682,338,52,null,'rgba(255,240,190,.55)',3);g.setLineDash([])}
 const a=f.run?Math.sin(t/18)*.3:0;line('#8a6a2c',7,640,236,640+Math.sin(a)*170,236+Math.cos(a)*170);dot(640+Math.sin(a)*170,236+Math.cos(a)*170,24,rad(632+Math.sin(a)*170,228+Math.cos(a)*170,34,'#ffe9a0','#a8701c'),'#3a2408');
 const la=f.run?.7:-.7;line('#9a9aaa',11,975,372,975+Math.sin(la)*70,372-Math.cos(la)*70);dot(975+Math.sin(la)*70,372-Math.cos(la)*70,16,rad(970+Math.sin(la)*70,366-Math.cos(la)*70,22,'#ff8a70','#b01c20'),'#3a0608');dot(975,372,9,'#222');
 const m=f.run?0:55,h=f.run?12:11,ha=(h+m/60)*TAU/12,ma=m*TAU/60;line('#2a140c',12,640,190,640-Math.sin(ha)*80,190-Math.cos(ha)*80);line('#2a140c',8,640,190,640-Math.sin(ma)*128,190-Math.cos(ma)*128);dot(640,190,14,'#2a140c');
 glow(640,190,f.run?520:340,f.run?'#8a6418':'#4a3410',1);
 for(let i=0;i<40;i++){dot((i*173+Math.sin(t/60+i)*30+1280)%W,(i*89+t*.3)%420,1.4,'rgba(255,230,180,.35)')}
}

// ---------- Figuren: kantige Karikaturen ----------
const INK='#180a14';
function poly(p,f,lw=2.6){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=f;g.fill();if(lw){g.strokeStyle=INK;g.lineWidth=lw;g.lineJoin='miter';g.stroke()}}
function diamond(x,y,r,f){poly([x,y-r*1.35,x+r,y,x,y+r*1.35,x-r,y],f,2);poly([x,y-r*1.35,x,y,x-r,y],'rgba(255,255,255,.45)',0)}
function eye(x,y,w,h,blink,lid){if(blink){line(INK,3,x-w,y,x+w,y);return}poly([x-w,y-h,x+w,y-h*.8,x+w*.8,y+h,x-w*.8,y+h*.9],'#fffdf2',2.2);box(x+w*.15,y-1,4.5,6,INK);poly([x-w,y-h,x+w,y-h*.8,x+w,y-h*.1,x-w,y-h*.25],lid,2)}
function legs(o,ph,walk,hip,pants,back,k){const s=walk?Math.sin(ph)*k:0,lift=walk?Math.max(0,k*Math.cos(ph))*14:0,fx=s*30+k*7;
 poly([-9,hip,9,hip,fx*.6+12,hip*.5-lift,fx+6,-13-lift,fx-6,-13-lift,fx*.6-3,hip*.5-lift],back?o.pants2:pants);
 poly([fx-10,-17-lift,fx+8,-17-lift,fx+34,-8-lift,fx+36,1-lift,fx-13,1-lift],o.boot);poly([fx-13,-3-lift,fx+36,-3-lift,fx+36,1-lift,fx-13,1-lift],INK,0)}
function arm(o,k,sx,sy,c,ph,walk,wave,t){const s=walk?-Math.sin(ph)*k*24:k*3;if(wave){const w=Math.sin(t/5)*8;poly([sx-7,sy,sx+32,sy+16,sx+40+w,sy-30,sx+52+w,sy-28,sx+44,sy+32,sx-4,sy+17],c);poly([sx+38+w,sy-30,sx+34+w,sy-52,sx+43+w,sy-44,sx+48+w,sy-56,sx+52+w,sy-42,sx+62+w,sy-46,sx+53+w,sy-28],o.skin);return}
 const ex=sx+s*.35-6,hx=sx+s;poly([sx-7,sy,sx+8,sy+2,ex+8,sy+34,hx+6,sy+66,hx-5,sy+68,ex-7,sy+36],c);poly([hx-6,sy+64,hx+7,sy+63,hx+12,sy+78,hx+6,sy+86,hx+4,sy+76,hx+1,sy+88,hx-4,sy+76,hx-9,sy+80],o.skin,2)}
function figure(x,y,o){const t=o.t,walk=o.walk,s=o.s||1,d=o.d||1,ph=t/4.2,up=walk?Math.abs(Math.cos(ph))*5:Math.sin(t/22)*1.5;
 g.save();g.translate(x,y);g.scale(s*d,s);poly([-46,2,-20,-7,42,-6,58,3,20,9,-30,8],'rgba(10,0,20,.33)',0);
 (o.wide?wideBody:thinBody)(o,t,ph,walk,up);g.restore()}
function thinBody(o,t,ph,walk,up){const blink=t%110<5,mouth=o.talk&&t%10<6;
 arm(o,-1,-8,-162-up,o.coat2,ph,walk,false,t);legs(o,ph,walk,-108-up,o.pants,true,-1);legs(o,ph,walk,-108-up,o.pants,false,1);
 g.translate(0,-up);
 poly([-17,-172,13,-174,19,-146,16,-124,30,-88,8,-94,-6,-84,-30,-90,-17,-124,-21,-150],o.coat);poly([-17,-172,-6,-172,-8,-124,-20,-90,-30,-90,-17,-124,-21,-150],o.coat2,0);
 poly([-19,-128,18,-128,19,-119,-19,-118],o.belt,2);box(-2,-129,10,12,'#e8c050',0,INK,2);poly([-6,-173,5,-150,13,-174],o.trim,2);
 poly([-4,-190,8,-190,7,-170,-5,-170],o.skin);
 g.save();g.translate(2,-188);g.rotate(walk?Math.sin(ph)*.04:Math.sin(t/37)*.025);
 poly([-20,-32,-54,-28,-42,-14,-66,6,-52,14,-70,46,-46,36,-44,54,-24,22,-14,-10],o.hair);
 poly([-20,-44,14,-52,28,-32,27,-20,56,-4,50,3,28,2,24,18,12,30,-2,26,-17,6],o.skin);poly([-20,-44,-6,-36,-6,8,-2,26,-17,6],o.skin2,0);
 eye(9,-22,7,9,blink,o.skin2);eye(25,-23,5.5,8,blink,o.skin2);line(INK,2.5,3,-31,-3,-36);line(INK,2.5,29,-32,34,-36);
 line(o.brow,4,1,-37-(o.talk?Math.sin(t/7)*2:0),16,-35);line(o.brow,4,21,-37,31,-40);
 if(mouth)poly([10,9,27,8,22,20,13,18],'#4a0e1a',2);else line(INK,2.8,9,13,18,14,27,9);
 poly([-24,-34,-30,-52,-12,-50,-8,-68,6,-54,24,-70,24,-54,44,-56,28,-40,34,-30,14,-42,4,-34,-4,-44,-9,-16,-18,-4],o.hair);
 poly([-12,-16,-4,-22,0,-6,-8,0],o.skin,2);
 g.restore();
 arm(o,1,6,-165,o.coat,ph,walk,o.wave,t)}
function wideBody(o,t,ph,walk,up){const blink=(t+47)%130<5,mouth=o.talk&&t%10<6;
 arm(o,-1,-34,-168-up,o.coat2,ph,walk,false,t);legs(o,ph,walk,-66-up,o.pants,true,-1);legs(o,ph,walk,-66-up,o.pants,false,1);
 g.translate(0,-up);
 poly([-34,-186,30,-188,58,-168,50,-120,36,-56,8,-62,-2,-54,-34,-58,-46,-124,-56,-164],o.coat);poly([-34,-186,-14,-182,-18,-58,-34,-58,-46,-124,-56,-164],o.coat2,0);
 poly([-45,-108,47,-108,45,-94,-43,-94],o.belt,2);box(2,-111,18,20,'#e8c050',0,INK,2);for(const y of[-150,-132,-80])diamond(22,y,4,o.trim);
 g.save();g.translate(4,-186);g.rotate(Math.sin(t/45)*.025);
 poly([-22,-34,24,-38,30,-14,26,14,-16,16,-26,-8],o.skin);
 eye(7,-20,6,6,blink,o.skin2);eye(24,-21,5,6,blink,o.skin2);poly([-2,-33,16,-31,15,-25,-3,-27],o.hair,2);poly([20,-32,36,-36,35,-29,20,-26],o.hair,2);
 poly([15,-18,30,-22,50,6,44,14,20,8],o.nose);
 poly([-24,-4,-6,6,8,0,20,12,44,8,56,18,38,18,42,44,26,34,20,62,8,40,-6,56,-10,32,-26,36,-20,16],o.hair);
 if(mouth)poly([12,16,32,16,24,28],'#4a0e1a',2);
 poly([-32,-34,36,-40,37,-28,-31,-22],'#d8b050');poly([-28,-33,-16,-64,-40,-92,-6,-78,26,-66,31,-39],o.coat);diamond(-41,-93,7,'#d83840');diamond(8,-50,7,'#e8c860');
 g.restore();
 arm(o,1,30,-168,o.coat,ph,walk,o.wave,t)}
const TILDA={coat:'#2a9488',coat2:'#14545c',trim:'#f4b830',belt:'#6a301c',pants:'#53307a',pants2:'#321c4c',boot:'#8a3c1c',skin:'#f6bc94',skin2:'#cc8262',hair:'#d0481c',brow:'#5a1804'};
const BRUNO={wide:true,coat:'#3a4c84',coat2:'#222c54',trim:'#e8c050',belt:'#5a3420',pants:'#453848',pants2:'#2a2230',boot:'#2a1c20',skin:'#eeb088',skin2:'#b87458',nose:'#d86c60',hair:'#e4dfee'};
function drawBruno(x,y,o){line(INK,11,x-74,y,x-64,y-196);line('#8a5a2c',6,x-74,y,x-64,y-196);poly([x-78,y-196,x-72,y-228,x-56,y-228,x-50,y-196],'#ffd87a');poly([x-82,y-228,x-64,y-242,x-46,y-228],'#2a2430');glow(x-64,y-212,60,'#7a5410');figure(x,y,{...BRUNO,...o,s:1.04})}
