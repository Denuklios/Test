// Grafikmenü: jeder Effekt einzeln schaltbar, vier Voreinstellungen, Automatik bei Ruckeln
const $=i=>document.getElementById(i),AA=['Aus','An'];
const REIHEN=[['res','Auflösung',['Niedrig','Mittel','Hoch']],['aa','Kantenglättung',AA],['schatten','Schatten',['Aus','Mittel','Hoch']],['ao','Eckenschatten',AA],['spiegel','Spiegelungen',AA],['strahlen','Sonnenstrahlen',AA],['leuchten','Leuchteffekte',AA],['film','Filmlook & Schärfe',AA],['regen','Regen',AA],['tropfen','Tropfen auf der Linse',AA],['raeume','Räume in Fenstern',AA],['gras','Grashalme',['Aus','Wenig','Viel']],['leute','Menschen auf den Straßen',['Aus','Wenige','Viele']],['deko','Tauben & Autolicht',AA],['sicht','Sichtweite',['Nah','Mittel','Weit']],['fps','Bilder pro Sekunde anzeigen',AA]];
const HOCH={res:2,aa:1,schatten:2,ao:1,spiegel:0,strahlen:1,leuchten:1,film:1,regen:1,tropfen:1,raeume:1,gras:2,leute:2,deko:1,sicht:2};
const VOR={Niedrig:{res:0,aa:0,schatten:0,ao:0,spiegel:0,strahlen:0,leuchten:0,film:0,regen:0,tropfen:0,raeume:0,gras:0,leute:1,deko:0,sicht:0},Mittel:{...HOCH,res:1,schatten:1,strahlen:0,tropfen:0,gras:1,leute:2,sicht:1},Hoch:HOCH,Ultra:{...HOCH,spiegel:1}};
export const G={...HOCH,fps:0,auto:1};
let tu,stufe=0;
const merk=()=>{try{localStorage.ksGrafik=JSON.stringify(G)}catch{}};
export function anwenden(){tu?.(G);zeige()}
export function grafik(fn,handy,auf,zu){tu=fn;if(handy)G.strahlen=VOR.Hoch.strahlen=0;try{Object.assign(G,JSON.parse(localStorage.ksGrafik||'{}'))}catch{}
 const p=$('gfx');p.innerHTML='<div><h2>GRAFIK</h2><nav></nav><section></section><p></p><button id=gfertig>Fertig</button></div>';
 const nav=p.querySelector('nav'),sec=p.querySelector('section'),knopf=(wo,text,f)=>{const b=document.createElement('button');b.textContent=text;b.onclick=f;wo.append(b);return b};
 for(const n in VOR)knopf(nav,n,()=>{stufe=0;Object.assign(G,VOR[n],{auto:0});merk();anwenden()});
 for(const[k,n,w]of[...REIHEN,['auto','Bei Ruckeln selbst runterregeln',AA]]){const l=document.createElement('label');l.textContent=n;const s=document.createElement('span');s.dataset.k=k;w.forEach((t,i)=>knopf(s,t,()=>{G[k]=i;stufe=0;if(k!='auto'&&k!='fps')G.auto=0;merk();anwenden()}));l.append(s);sec.append(l)}
 $('gfertig').onclick=()=>{p.style.display='none';zu?.()};$('gk').onclick=()=>{p.style.display='flex'};$('zahn').onpointerdown=e=>{e.preventDefault();auf();p.style.display='flex'};anwenden()}
function zeige(){for(const s of document.querySelectorAll('#gfx span'))[...s.children].forEach((b,i)=>b.className=G[s.dataset.k]==i?'an':'');
 [...document.querySelectorAll('#gfx nav button')].forEach(b=>b.className=Object.entries(VOR[b.textContent]).every(([k,v])=>G[k]==v)?'an':'');
 const p=document.querySelector('#gfx p');if(p)p.textContent=stufe?'Die Automatik hat heruntergeregelt, damit es flüssig läuft.':'';$('fps').style.display=G.fps?'block':'none'}
// Eine Stufe runter, wenn es ruckelt (wird nicht gespeichert)
export function runter(){if(!G.auto||stufe>=4)return;stufe++;const min=(k,v)=>G[k]=Math.min(G[k],v);
 if(stufe==1)G.res=Math.max(0,G.res-1);if(stufe==2){min('spiegel',0);min('ao',0);min('strahlen',0);min('schatten',1);min('sicht',1);min('gras',1);min('leute',1)}if(stufe==3){min('schatten',0);min('gras',0);min('res',0)}if(stufe==4){min('film',0);min('leuchten',0);min('sicht',0)}anwenden()}
let n=0,t0=0;export function fps(ms){n++;if(ms-t0>500){$('fps').textContent=Math.round(n*1000/(ms-t0))+' FPS';n=0;t0=ms}}
