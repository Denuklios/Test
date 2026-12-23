// Unbewegliche Objekte je Gebiet zu wenigen großen verschmelzen – viel weniger Rechenlast
import * as T from 'three';
import {grain} from './scenery2.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export function mergeStatic(scene){
 scene.updateMatrixWorld(true);const cells=new Map(),gone=[];
 const ok=m=>m.isMesh&&!m.isInstancedMesh&&m.material.isMeshLambertMaterial&&!m.material.transparent&&!m.material.vertexColors&&m.material.emissive.getHex()==0&&!m.userData.dyn;
 const list=[];for(const c of scene.children){if(ok(c))list.push(c);else if(c.isGroup&&c.userData.static)c.traverse(m=>ok(m)&&list.push(m))}
 for(const m of list){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld);g.deleteAttribute('uv');
  const col=m.material.color,a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set([col.r,col.g,col.b],i);g.setAttribute('color',new T.BufferAttribute(a,3));
  const p=new T.Vector3().setFromMatrixPosition(m.matrixWorld),k=Math.floor(p.x/60)+','+Math.floor(p.z/60)+','+m.castShadow;
  (cells.get(k)||cells.set(k,{s:m.castShadow,g:[]}).get(k)).g.push(g);gone.push(m)}
 gone.forEach(m=>m.removeFromParent());
 const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});grain(mat,.3);
 for(const{s,g}of cells.values()){const m=new T.Mesh(mergeGeometries(g),mat);m.castShadow=s;m.receiveShadow=true;scene.add(m)}}
