import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPortCargo} from '../src/nautical/portCargo';

test('dock and ship cargo share resources and release them once',()=>{
 const cargo=createPortCargo(),dock=cargo.create(),ship=cargo.create(true);
 const first=dock.children[0] as THREE.Mesh,aboard=ship.children[0] as THREE.Mesh;
 assert.equal(first.geometry,aboard.geometry);
 assert.equal(first.material,aboard.material);
 assert.ok(dock.children.length>ship.children.length);
 let disposed=0;first.geometry.addEventListener('dispose',()=>disposed++);
 cargo.dispose();assert.equal(disposed,1);
});
