// Decks: zwei feste Einstiegskarten, erzeugte Zwischendecks (fester Startwert = immer gleiche Karte), Endkampf
const F1=['################','#P    #    a   #','#     #        #','#     D  ####  #','##  ###  #2    #','#        #  a  #','#  a     ####  #','#     ##       #','####  ##   b   #','#m    a    ##  #','#  ####    ##  #','#  #+   a      #','#  ####     a  #','#        #    m#','#   a    #  w  #','################'];
const F2=['####################','#P  #    b    #   m#','#   #  ##  ## #  c #','#      ##  ## D    #','## ####        ## ##','#     #  a  a   #  #','# 3   #  ####   #  #','#     D  #++#      #','### ###  #  # ###  #','#    b      b   #  #','#  ##    ##     # b#','#  ##  c ##  a  #  #','#a     ##       ## #','#   m  ##   w      #','####################'];
const F8=['######################','#m        a         m#','#  ##    ####    ##  #','#  ##    #  #    ##  #','#      b      b      #','#+         B        +#','#     ##      ##     #','# c   ##      ##   c #','#          w         #','###  #####  #####  ###','#+ m     a  a     m +#','#  e   ##    ##   e  #','#          P         #','######################'];
export const DECKS=[{n:'Deck 1 · Frachtraum',c:'#38c8ff',m:F1},{n:'Deck 2 · Labore',c:'#7dff6a',m:F2},
 {n:'Deck 3 · Waffenkammer',c:'#ffb030',g:[31,25,21,7,'aaaaaebbbc','4+mmw+m']},
 {n:'Deck 4 · Kühlhaus',c:'#7fd8ff',g:[77,27,21,8,'aaaaaeebbbcc','+m+mwm']},
 {n:'Deck 5 · Maschinenraum',c:'#ff8a30',g:[119,27,23,9,'aaaaaaeebbbbccc','5++mmwm+']},
 {n:'Deck 6 · Roboterwerk',c:'#c060ff',g:[205,29,23,9,'aaaaaaaeeebbbbccc','++mmmww+']},
 {n:'Deck 7 · Brücke',c:'#40ffd0',g:[341,29,25,10,'aaaaaaaeeeebbbbbcccc','+++mmmww']},
 {n:'Deck 8 · Reaktor',c:'#ff5a4a',m:F8,boss:1}];
export function karte(d){if(d.m)return d.m.map(r=>[...r]);const[seed,W,H,nr,foes,items]=d.g;let s=seed;const R=()=>(s=s*16807%2147483647)/2147483647,ri=(a,b)=>a+Math.floor(R()*(b-a+1));for(let i=0;i<5;i++)R();
 for(let tries=0;tries<200;tries++){const g=Array.from({length:H},()=>Array(W).fill('#')),rooms=[];
  for(let t=0;t<400&&rooms.length<nr;t++){const w=ri(4,7),h=ri(3,6),x=ri(1,W-w-1),y=ri(1,H-h-1);if(rooms.some(r=>x<r.x+r.w+1&&r.x<x+w+1&&y<r.y+r.h+1&&r.y<y+h+1))continue;rooms.push({x,y,w,h,cx:x+(w>>1),cy:y+(h>>1)});for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)g[j][i]=' '}
  if(rooms.length<nr)continue;const con=(a,b)=>{let x=a.cx,y=a.cy;const xf=R()<.5,sx=()=>{while(x!=b.cx){x+=Math.sign(b.cx-x);g[y][x]=' '}},sy=()=>{while(y!=b.cy){y+=Math.sign(b.cy-y);g[y][x]=' '}};xf?(sx(),sy()):(sy(),sx())};
  const D=(a,b)=>Math.abs(a.cx-b.cx)+Math.abs(a.cy-b.cy),inn=[rooms[0]],rest=rooms.slice(1);while(rest.length){let b=[1e9];for(const a of inn)for(const c of rest)if(D(a,c)<b[0])b=[D(a,c),a,c];con(b[1],b[2]);inn.push(b[2]);rest.splice(rest.indexOf(b[2]),1)}
  for(let i=0;i<2;i++)con(rooms[ri(0,nr-1)],rooms[ri(0,nr-1)]);
  for(const r of rooms)if(r.w>=6&&r.h>=5){g[r.y+2][r.x+2]='#';g[r.y+2][r.x+r.w-3]='#'}
  const flood=(x,y)=>{const seen=new Map([[y*W+x,0]]),q=[[x,y]];while(q.length){const[a,b]=q.shift(),k=seen.get(b*W+a);for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=a+i,Y=b+j;if(g[Y]?.[X]&&g[Y][X]!='#'&&g[Y][X]!='L'&&!seen.has(Y*W+X)){seen.set(Y*W+X,k+1);q.push([X,Y])}}}return seen};
  const st=rooms[0],total=flood(st.cx,st.cy).size;if(total<g.flat().filter(c=>c!='#').length)continue;
  // Engstellen: zwei Wände links/rechts, frei vor und zurück
  const eng=[];for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++)if(g[j][i]==' '){const l=g[j][i-1]=='#'&&g[j][i+1]=='#'&&g[j-1][i]==' '&&g[j+1][i]==' ',q=g[j-1][i]=='#'&&g[j+1][i]=='#'&&g[j][i-1]==' '&&g[j][i+1]==' ';if(l||q)eng.push([i,j])}
  let best=null;for(const[i,j]of eng){g[j][i]='L';const n=total-1-flood(st.cx,st.cy).size;g[j][i]=' ';if(n>14&&n<total*.5&&(!best||n>best[0]))best=[n,i,j]}if(!best)continue;g[best[2]][best[1]]='L';
  const nah=(i,j)=>g.some((r,y)=>r.some((c,x)=>'DL'.includes(c)&&Math.abs(x-i)+Math.abs(y-j)<4)),an=(i,j)=>rooms.some(r=>i>=r.x-1&&i<=r.x+r.w&&j>=r.y-1&&j<=r.y+r.h);let nd=0;for(const[i,j]of eng.sort(()=>R()-.5))if(nd<6&&an(i,j)&&!nah(i,j)){g[j][i]='D';nd++}
  const offen=flood(st.cx,st.cy);g[st.cy][st.cx]='P';let far=null;for(const[k,v]of offen){const x=k%W,y=k/W|0;if(g[y][x]==' '&&rooms.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)&&(!far||v>far[0]))far=[v,x,y]}g[far[2]][far[1]]='k';
  const frei=[];for(const r of rooms.slice(1))for(let j=r.y;j<r.y+r.h;j++)for(let i=r.x;i<r.x+r.w;i++)if(g[j][i]==' ')frei.push([i,j]);
  const setze=c=>{let b;for(let t=0;t<12;t++){const q=frei[ri(0,frei.length-1)],e=Math.min(...frei.filter(p=>0).map(()=>0),Math.abs(q[0]-st.cx)+Math.abs(q[1]-st.cy));if(g[q[1]][q[0]]==' '&&e>5){b=q;break}}if(b)g[b[1]][b[0]]=c};
  for(const c of foes+items)setze(c);return g}
 throw new Error('Karte '+d.n)}
