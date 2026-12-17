import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,MeshBasicMaterial} from 'three';
import {WINDOW_PANELS} from '../src/terrain/buildings/windowPanels';
import {createBuildingWindows} from '../src/terrain/buildings/buildingWindows';

test('authored window panels have finite, perpendicular surface axes',()=>{
 for(const panels of Object.values(WINDOW_PANELS)){
  assert.ok(panels.length>0);
  for(const [c,t,u] of panels){
   assert.ok([...c,...t,...u].every(Number.isFinite));
   const tangent=new Vector3(...t),up=new Vector3(...u);
   assert.ok(tangent.length()>0&&up.length()>0);
   assert.ok(Math.abs(tangent.dot(up))<1e-7);
  }
 }
});

test('building lights share resources and respond to daylight',()=>{
 const lights=createBuildingWindows(),a=lights.create(1),b=lights.create(1),city=lights.create(2);
 assert.equal(a.geometry,b.geometry);
 assert.equal(a.material,city.material);
 assert.notEqual(a.geometry,city.geometry);
 assert.ok(a.geometry.getAttribute('position').count>0);
 lights.update(1);
 assert.equal((a.material as MeshBasicMaterial).opacity,.9);
 lights.update(0);
 assert.equal((a.material as MeshBasicMaterial).opacity,0);
 lights.dispose();
});
