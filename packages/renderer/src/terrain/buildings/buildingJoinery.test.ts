import test from 'node:test';
import assert from 'node:assert/strict';
import {createBuildingJoinery} from './buildingJoinery';

test('joinery is shared, surface-aligned and independently visible',()=>{
 const joinery=createBuildingJoinery(),a=joinery.create(1,true),b=joinery.create(1,false),city=joinery.create(2,true);
 assert.equal(a.geometry,b.geometry);assert.equal(a.material,b.material);
 assert.notEqual(a.geometry,city.geometry);assert.equal(a.visible,true);assert.equal(b.visible,false);
 assert.ok(a.geometry.getAttribute('position').count>0);
 assert.equal(a.geometry.getAttribute('normal').count,a.geometry.getAttribute('position').count);
 joinery.dispose();
});
