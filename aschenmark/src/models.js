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
export function slime(c=0x7ad458){const g=new T.Group(),mat=new T.MeshStandardMaterial({color:c,transparent:true,opacity:.72,roughness:.15,metalness:.1});
 const add=(geo,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m)};
 add(sph(.85,28,20),0,.62,0,1,.78,1);add(sph(.9,24,10),0,.07,0,1.15,.14,1.15);add(sph(.22),.5,.3,.45);add(sph(.17),-.6,.25,-.2);
 p(g,sph(.3),shade(c,.45),0,.55,-.12);for(let i=0;i<7;i++)p(g,sph(.04+R()*.07,8,6),0xe8ffd8,(R()-.5)*1.1,.3+R()*.8,(R()-.5)*1.1);
 for(const s of[-1,1]){p(g,sph(.19),0xffffff,s*.28,.9,.68);p(g,sph(.1),0x132008,s*.27,.9,.84);glow(g,.035,0xffffff,s*.24,.95,.93);p(g,cap(.04,.17),shade(c,.4),s*.3,1.13,.7,0,0,1.57+s*.35)}
 p(g,tor(.15,.035,3.14),0x132008,0,.62,.83,0,0,3.14);
 // Krönchen aus Blättern und Wassertropfen-Spitze
 p(g,new T.ConeGeometry(.3,.6,16),c,0,1.45,-.05,-.25,0,0);for(const s of[-1,1])p(g,sph(.22),0x3f8a30,s*.2,1.52,-.1,0,0,s*.7).scale.set(1.3,.3,.7);return bake(g)}
export function cape(color){const g=new T.PlaneGeometry(.84,1.3,12,14).translate(0,-.65,0),a=g.attributes.position;
 for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),k=-y/1.3;a.setXYZ(i,x*(.82+k*.4),y,-Math.sin(x*17)*.035*k-k*k*.08+x*x*.25)}
 g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.85}));m.castShadow=true;
 const gold=new T.MeshStandardMaterial({color:0xd8ac3c,roughness:.5,metalness:.3}),add=(geo,x,y,z)=>{const q=new T.Mesh(geo,gold);q.position.set(x,y,z);m.add(q)};
 for(let i=0;i<=16;i++){const x=(i/16-.5)*1.02;add(sph(.022,6,5),x,-1.3,-Math.sin(x/1.22*17)*.035-.08+x*x*.17)}
 for(const x of[-.3,.3])add(sph(.055,10,8),x,0,.02);
 add(tor(.14,.018),0,-.5,-.08);add(bx(.035,.34,.02),0,-.5,-.085);add(bx(.22,.035,.02),0,-.45,-.085);return m}
