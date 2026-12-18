import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTownspersonInstances} from './townspersonInstances';

test('ambient farmer batches preserve independent transforms and visibility',()=>{
 const scene=new THREE.Scene(),batch=createTownspersonInstances(scene,['#bd4e40','#4779b4'],3);
 const a=batch.create(0),b=batch.create(1),c=batch.create(0);
 a.position.set(2,3,4);a.rotation.z=.7;b.position.set(-2,1,0);c.visible=false;
 batch.update();
 const meshes=scene.children as THREE.InstancedMesh[];
 assert.equal(meshes.length,3);
 const bodies=meshes.filter(m=>m.name==='Ambient farmers'),shadow=meshes.find(m=>m.name==='Ambient farmer shadows')!;
 assert.deepEqual(bodies.map(m=>m.count),[2,1]);assert.equal(shadow.count,3);
 const matrix=new THREE.Matrix4();bodies[0]!.getMatrixAt(0,matrix);
 assert.deepEqual(new THREE.Vector3().setFromMatrixPosition(matrix).toArray(),[2,3,4]);
 bodies[0]!.getMatrixAt(1,matrix);assert.equal(new THREE.Vector3().setFromMatrixPosition(matrix).z,-10000);
 assert.throws(()=>batch.create(0));batch.dispose();assert.equal(scene.children.length,0);
});
