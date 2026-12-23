// Sichtbare Kampfeffekte: Schwerthieb, Feuerball, Explosion, Heilung, Wirbel, Meldungen
import * as T from 'three';
export function combatFx({scene}){
 const live=[],R=Math.random,add=(c,o=1)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const put=(m,life,step)=>{scene.add(m);live.push({m,life,max:life,step});return m};
 const arc=new T.RingGeometry(1.1,2.3,32,1,0,2.6),ringG=new T.RingGeometry(.8,1,40),dot=new T.IcosahedronGeometry(.11,0),ball=new T.SphereGeometry(.34,14,10),beam=new T.CylinderGeometry(1,1,3.4,24,1,true);
 const spark=(p,c,n,v,life,g=12)=>{for(let i=0;i<n;i++){const m=new T.Mesh(dot,add(c));m.position.copy(p);const d=new T.Vector3((R()-.5)*v,R()*v*.8,(R()-.5)*v);put(m,life*(.5+R()*.5),(m,dt)=>{d.y-=g*dt;m.position.addScaledVector(d,dt)})}};
 let box=document.createElement('div'),until;box.style.cssText='position:fixed;left:50%;top:26%;transform:translateX(-50%);font-size:19px;font-weight:bold;color:#ffd34a;text-shadow:0 0 5px #000;text-align:center;pointer-events:none;width:80%';document.body.append(box);
 const up=(p,y)=>p.clone().add(new T.Vector3(0,y,0));
 return{
  msg(t){box.textContent=t;clearTimeout(until);until=setTimeout(()=>box.textContent='',2200)},
  slash(who,c){const g=new T.Group(),m=new T.Mesh(arc,add(c,.85));m.rotation.x=-Math.PI/2;g.add(m);g.position.copy(who.position).y+=1.3;const y=who.rotation.y;g.rotation.set(0,y,.25);
   put(g,.25,(g,dt,k)=>{g.rotation.y=y-1.3+(1-k)*2.6-.3;m.material.opacity=k})},
  bolt(c,arrow){const g=new T.Group();if(arrow){const s=new T.Mesh(new T.CylinderGeometry(.04,.04,1.1,6).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0x8a5a30}));const t=new T.Mesh(new T.ConeGeometry(.11,.3,6).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:c}));t.position.z=.65;g.add(s,t)}
   else{g.add(new T.Mesh(ball,new T.MeshBasicMaterial({color:0xffffff})));const h=new T.Mesh(ball,add(c,.75));h.scale.setScalar(1.8);g.add(h)}scene.add(g);return g},
  fireball(){const g=new T.Group();g.add(new T.Mesh(ball,new T.MeshBasicMaterial({color:0xffe080})));const h=new T.Mesh(ball,add(0xff5a00,.6));h.scale.setScalar(1.9);g.add(h);scene.add(g);return g},
  trail(p,c){spark(p,c||0xff7a10,3,2,.4,-3)},
  boom(p,c){spark(up(p,1.1),c,35,11,.7);const m=new T.Mesh(ball,add(c,.8));m.position.copy(up(p,1.1));put(m,.35,(m,dt,k)=>{m.scale.setScalar(1+(1-k)*5);m.material.opacity=k*.8})},
  heal(p){const m=new T.Mesh(beam,add(0x40ff80,.35));m.position.copy(up(p,1.7));put(m,.8,(m,dt,k)=>{m.material.opacity=k*.35;m.rotation.y+=dt*4});
   for(let i=0;i<30;i++){const s=new T.Mesh(dot,add(0x80ffa0));s.position.set(p.x+(R()-.5)*2,p.y+R(),p.z+(R()-.5)*2);put(s,.6+R()*.6,(s,dt)=>s.position.y+=dt*2.5)}},
  whirl(p){for(let i=0;i<3;i++){const m=new T.Mesh(ringG,add(0x9ad8ff,.9));m.rotation.x=-Math.PI/2;m.position.copy(up(p,.4+i*.7));put(m,.5,(m,dt,k)=>{m.scale.setScalar(1+(1-k)*4.5);m.material.opacity=k})}spark(up(p,1),0xcfeaff,30,12,.6)},
  puff(p,n){for(let i=0;i<n;i++){const m=new T.Mesh(dot,new T.MeshBasicMaterial({color:0xc8b890,transparent:true,opacity:.7,depthWrite:false}));const a=R()*6.283,v=1.5+R()*2;m.position.copy(up(p,.15));put(m,.45,(m,dt,k)=>{m.position.x+=Math.cos(a)*v*dt;m.position.z+=Math.sin(a)*v*dt;m.position.y+=dt*.6;m.scale.setScalar(1+(1-k)*1.8);m.material.opacity=k*.7})}},
  update(dt){for(let i=live.length;i--;){const e=live[i];e.life-=dt;if(e.life<=0){scene.remove(e.m);e.m.traverse?.(o=>o.material?.dispose());live.splice(i,1)}else e.step(e.m,dt,e.life/e.max)}}}}
