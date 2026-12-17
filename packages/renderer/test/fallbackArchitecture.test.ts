import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createFallbackArchitecture} from '../src/architecture/fallbackArchitecture';

test('emergency buildings have ground contact and tintable roofs',()=>{
 for(const city of [false,true]){
  const model=createFallbackArchitecture(city);
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  assert.ok(bounds.min.y>=-.001);assert.ok(bounds.max.y>0);
  let roofs=0;
  model.traverse(object=>{
   if(!(object instanceof THREE.Mesh))return;
   if(object.material instanceof THREE.Material&&object.material.name==='owner_roof')roofs++;
   object.geometry.dispose();
  });
  assert.ok(roofs>=2);
 }
});
