import test from 'node:test';
import assert from 'node:assert/strict';
import {createWoodlandTree} from '../src/terrain/forest/woodlandModels';

test('distance woodland meshes retain bounds and surface attributes with fewer triangles',()=>{
 for(const species of ['oak','pine','birch'] as const)for(const age of ['young','established','mature'] as const){
  const full=createWoodlandTree(species,age),distance=createWoodlandTree(species,age,'distance');
  assert.ok(distance.getAttribute('position').count<full.getAttribute('position').count,species+':'+age);
  for(const attribute of ['position','normal','color','woodlandUv','woodlandSurface']){
   assert.ok(distance.getAttribute(attribute));
   assert.ok([...distance.getAttribute(attribute).array].every(Number.isFinite));
  }
  full.computeBoundingBox();distance.computeBoundingBox();
  assert.ok(Math.abs(full.boundingBox!.max.z-distance.boundingBox!.max.z)<.1);
  full.dispose();distance.dispose();
 }
});
