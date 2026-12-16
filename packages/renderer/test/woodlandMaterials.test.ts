import test from 'node:test';
import assert from 'node:assert/strict';
import {createWoodlandTree} from '../src/terrain/forest/woodlandModels';
import {woodlandSurfaceMaps} from '../src/terrain/forest/woodlandMaterials';
import {createLogGeometry,createRockGeometry} from '../src/terrain/forest/forestModels';
import {createWoodlandFloorTexture} from '../src/terrain/forest/forestGround';
import * as THREE from 'three';

test('woodland surface attributes align with every tree vertex',()=>{
 for(const species of ['oak','pine','birch'] as const)for(const age of ['young','established','mature'] as const){
  const tree=createWoodlandTree(species,age),count=tree.getAttribute('position').count;
  for(const name of ['woodlandSurface','woodlandUv','normal','color']){
   const attr=tree.getAttribute(name);
   assert.equal(attr.count,count);
   assert.ok(Array.from(attr.array).every(Number.isFinite));
  }
  tree.dispose();
 }
});

test('shared woodland maps are repeatable and mipmapped',()=>{
 const maps=woodlandSurfaceMaps();
 assert.equal(maps,woodlandSurfaceMaps());
 for(const map of [maps.bark,maps.foliage,createWoodlandFloorTexture()]){
  assert.equal(map.wrapS,THREE.RepeatWrapping);
  assert.equal(map.minFilter,THREE.LinearMipMapLinearFilter);
  assert.equal(map.generateMipmaps,true);
 }
});

test('deadwood and stone have finite colored geometry',()=>{
 for(const geometry of [createLogGeometry(),createRockGeometry()]){
  assert.equal(geometry.getAttribute('position').count,geometry.getAttribute('color').count);
  assert.ok(Array.from(geometry.getAttribute('normal').array).every(Number.isFinite));
  geometry.dispose();
 }
});
