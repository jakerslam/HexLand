import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRoofRunoff} from './roofRunoff';
import {ROOF_EAVES} from '../terrain/buildings/roofEaves';

test('roof runoff uses authored eaves, follows placement and respects local rain',()=>{
 assert.ok(ROOF_EAVES.village.length>3&&ROOF_EAVES.city.length>3);
 const scene=new THREE.Scene(),building=new THREE.Group();
 building.position.set(3,4,2);building.rotation.z=.8;building.scale.setScalar(.75);
 const runoff=createRoofRunoff(scene);
 runoff.sync([{object:building,level:1}]);
 const lines=scene.getObjectByName('RoofRunoff') as THREE.LineSegments;
 const geometry=lines.geometry;
 assert.equal(geometry.getAttribute('position').count,ROOF_EAVES.village.length*4);
 const first=ROOF_EAVES.village[0]!;
 const expected=new THREE.Vector3(...first).applyMatrix4(building.matrixWorld);
 assert.ok(new THREE.Vector3().fromBufferAttribute(geometry.getAttribute('position'),0).distanceTo(expected)<1e-5);
 runoff.update(1,1,0,()=>0,true);assert.equal(lines.visible,false);
 runoff.update(2,1,0,()=>1,true);assert.equal(lines.visible,true);
 runoff.update(3,1,0,()=>1,false);assert.equal(lines.visible,false);
 const positions=geometry.getAttribute('position');
 runoff.sync([{object:building,level:1}]);assert.equal(geometry.getAttribute('position'),positions);
 runoff.sync([]);assert.equal(geometry.getAttribute('position').count,0);
 runoff.dispose();assert.equal(scene.children.length,0);
});
