import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {batchGround} from './batchGround';

test('static ground batches preserve transforms and individual picking, leaving fog tiles live',()=>{
 const material=new THREE.MeshStandardMaterial();
 const tiles=[0,3,6].map((x,index)=>{
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material);
  mesh.position.set(x,0,index*.2);mesh.scale.set(1.0015,1.0015,1);
  mesh.userData.id=String(index);return mesh;
 });
 const scene=new THREE.Group();scene.add(...tiles);
 const batch=batchGround(tiles,new Set(['2']));scene.add(batch.group);scene.updateMatrixWorld(true);
 assert.equal(batch.group.children.length,1);
 assert.deepEqual(tiles.map(tile=>tile.visible),[false,false,true]);
 const merged=batch.group.children[0] as THREE.Mesh;
 merged.geometry.computeBoundingBox();
 assert.ok(merged.geometry.boundingBox!.min.x<-.5);
 assert.ok(merged.geometry.boundingBox!.max.x>3.5);
 const ray=new THREE.Raycaster(new THREE.Vector3(3,0,10),new THREE.Vector3(0,0,-1));
 assert.equal(ray.intersectObjects(tiles,false)[0]?.object.userData.id,'1');
 batch.geometries.forEach(geometry=>geometry.dispose());
 tiles.forEach(tile=>tile.geometry.dispose());material.dispose();
});
