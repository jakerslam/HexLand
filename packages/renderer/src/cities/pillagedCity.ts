import * as THREE from 'three';

/** Turn the reserved city piece onto its side while keeping its visible meshes grounded. */
export function layPillagedCityOnSide(city:THREE.Group):THREE.Group {
 const holder=new THREE.Group(),turned=new THREE.Group();
 turned.add(city);turned.rotation.x=Math.PI/2;turned.scale.setScalar(.65);holder.add(turned);
 holder.updateMatrixWorld(true);
 const bounds=new THREE.Box3();
 turned.traverseVisible(object=>{
  if(!(object instanceof THREE.Mesh))return;
  const geometry=object.geometry;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  if(geometry.boundingBox)bounds.union(geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));
 });
 if(!bounds.isEmpty()){
  const center=bounds.getCenter(new THREE.Vector3());
  turned.position.set(-center.x,-center.y,-bounds.min.z);
 }
 return holder;
}
