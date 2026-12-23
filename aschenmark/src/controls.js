// Steuerung: Tastatur + Maus (PC) und Daumen-Joystick + Knöpfe (Handy)
export function controls({el,touch,skills,cast,tab,interact,bag,esc,jump,pick}){
 const keys={},ptr=new Map();let joy=null,jx=0,jy=0,pinch=0;
 const C={yaw:Math.PI,pitch:.42,zoom:11,dragging:false,steer:false,moving:false,
  read(dt){const k=(...a)=>a.some(c=>keys[c])?1:0;
   C.yaw+=(k('KeyA','ArrowLeft')-k('KeyD','ArrowRight'))*dt*2.6;
   const both=[...ptr.values()].some(p=>p.buttons==3);
   let f=k('KeyW','ArrowUp')-k('KeyS','ArrowDown')-jy+(both?1:0),s=k('KeyE')-k('KeyQ')+jx;
   f=Math.max(-1,Math.min(1,f));s=Math.max(-1,Math.min(1,s));C.moving=!!(f||s);return{f,s}},
  follow(){}};
 addEventListener('keydown',e=>{if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys[e.code]=1;if(e.repeat)return;
  if(/^(Digit|Numpad)[1-6]$/.test(e.code))cast(+e.code.slice(-1)-1);
  if(e.code=='Tab')tab();if(e.code=='KeyF')interact();if(e.code=='KeyI'||e.code=='KeyB')bag();if(e.code=='Escape')esc();if(e.code=='Space')jump()});
 addEventListener('keyup',e=>keys[e.code]=0);
 addEventListener('blur',()=>{for(const k in keys)keys[k]=0;ptr.clear();C.dragging=C.steer=false});
 el.style.touchAction='none';document.body.style.touchAction='none';
 el.oncontextmenu=e=>e.preventDefault();
 const base=document.createElement('div'),nub=document.createElement('div');base.id='joy';base.append(nub);document.body.append(base);base.hidden=!touch;
 const rest=()=>{joy=null;jx=jy=0;nub.style.transform='';base.style.left='';base.style.top=''};
 el.addEventListener('pointerdown',e=>{if(e.pointerType!='mouse')e.preventDefault();window.focus();try{el.setPointerCapture(e.pointerId)}catch{}
  if(e.pointerType!='mouse'&&joy===null&&e.clientX<innerWidth*.45){joy={id:e.pointerId,x:e.clientX,y:e.clientY};base.hidden=false;base.style.left=e.clientX-65+'px';base.style.top=e.clientY-65+'px';return}
  ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,m:0,buttons:e.buttons,button:e.button});pinch=0});
 el.addEventListener('pointermove',e=>{
  if(joy&&e.pointerId==joy.id){let x=(e.clientX-joy.x)/50,y=(e.clientY-joy.y)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
   nub.style.transform=`translate(${x*40}px,${y*40}px)`;jx=Math.abs(x)<.2?0:x;jy=Math.abs(y)<.2?0:y;return}
  const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.m+=Math.abs(dx)+Math.abs(dy);p.buttons=e.buttons;
  if(ptr.size==2&&e.pointerType!='mouse'){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)C.zoom=Math.max(4,Math.min(22,C.zoom*pinch/d));pinch=d;return}
  if(p.m>8){C.dragging=true;C.steer=!!(e.buttons&2);C.yaw-=dx*.006;C.pitch=Math.max(.05,Math.min(1.3,C.pitch+dy*.005))}});
 const up=e=>{if(joy&&e.pointerId==joy.id)return rest();const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);
  if(p.m<=8&&e.type=='pointerup')pick(e.clientX,e.clientY,p.button==2);if(!ptr.size)C.dragging=C.steer=false};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 el.addEventListener('wheel',e=>{e.preventDefault();C.zoom=Math.max(4,Math.min(22,C.zoom+e.deltaY*.01))},{passive:false});
 const btn=(par,cls,html,title,fn)=>{const d=document.createElement('button');d.className=cls;d.innerHTML=html;d.title=title;d.onpointerdown=e=>{e.preventDefault();fn()};par.append(d);return d};
 const bar=document.querySelector('#skills');
 skills.forEach((s,i)=>btn(bar,'box sk',`<b>${i+1}</b>${s.i}<i></i>`,`${s.n} (${s.cost} Mana)`,()=>cast(i)));
 const act=document.createElement('div');act.id='act';document.querySelector('#ui').append(act);
 for(const[i,n,fn]of[['🎯','Nächstes Ziel',tab],['💬','Reden',interact],['🎒','Tasche',bag],['⤴️','Springen',jump]])btn(act,'box act',i+`<small>${n}</small>`,n,fn);
 return C}
