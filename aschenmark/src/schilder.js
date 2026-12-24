// Namensschilder und Auftragszeichen über den Köpfen
import * as T from 'three';
const v=new T.Vector3(),pool=[];
export function schilder(cam,list){
 let n=0;
 for(const e of list){v.copy(e.p);v.y+=e.h;if(v.distanceTo(cam.position)>e.weit)continue;v.project(cam);if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)continue;
  let d=pool[n];if(!d){d=document.createElement('div');d.className='schild';document.body.append(d);pool.push(d)}
  if(d._h!==e.html)d.innerHTML=d._h=e.html;d.hidden=false;d.style.transform=`translate(${(v.x+1)*innerWidth/2}px,${(1-v.y)*innerHeight/2}px) translate(-50%,-100%)`;n++}
 for(;n<pool.length;n++)pool[n].hidden=true}
