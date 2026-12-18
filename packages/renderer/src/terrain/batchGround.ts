import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Bake static tile transforms into shared draw batches. Original meshes stay
 * in the scene as invisible raycast targets. Tiles with changing fog material
 * remain individually rendered.
 */
export function batchGround(tiles:THREE.Object3D[],dynamicIds:ReadonlySet<string>){
 const group=new THREE.Group();group.name='Terrain:StaticGroundBatches';
 const geometries:THREE.BufferGeometry[]=[];
 const buckets=new Map<string,THREE.Mesh[]>();
 for(const tile of tiles){
  if(!(tile instanceof THREE.Mesh)||Array.isArray(tile.material)||dynamicIds.has(String(tile.userData.id)))continue;
  const material=tile.material;
  // Ocean depth proxies are only used for picking.
  if(!material.colorWrite&&!material.depthWrite){tile.visible=false;continue;}
  if(material.transparent||tile.castShadow)continue;
  const attributes=Object.entries(tile.geometry.attributes as Record<string,THREE.BufferAttribute>).sort(([a],[b])=>a.localeCompare(b))
   .map(([name,attribute])=>name+':'+attribute.itemSize+':'+attribute.normalized+':'+attribute.array.constructor.name).join(',');
  const key=material.uuid+'|'+!!tile.geometry.index+'|'+tile.receiveShadow+'|'+tile.renderOrder+'|'+attributes;
  const bucket=buckets.get(key)??[];bucket.push(tile);buckets.set(key,bucket);
 }
 for(const bucket of buckets.values()){
  if(bucket.length<2)continue;
  const copies=bucket.map(tile=>{tile.updateMatrix();return tile.geometry.clone().applyMatrix4(tile.matrix);});
  const merged=mergeGeometries(copies,false);
  for(const copy of copies)copy.dispose();
  if(!merged)continue;
  const first=bucket[0]!,mesh=new THREE.Mesh(merged,first.material);
  mesh.receiveShadow=first.receiveShadow;mesh.renderOrder=first.renderOrder;
  mesh.raycast=()=>{};group.add(mesh);geometries.push(merged);
  for(const tile of bucket)tile.visible=false;
 }
 return {group,geometries};
}
