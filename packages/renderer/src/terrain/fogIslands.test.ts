import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {generateWorld} from '@hexlands/world';
import {createFogIslandsCover} from './fogIslands';

test('fog batches preserve layered puffs, movement and opacity',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{5:1}});
 const tiles=Object.fromEntries(Object.values(world.tiles).slice(0,3).map(tile=>[tile.id,tile]));
 const cover=createFogIslandsCover(world,tiles,new THREE.Texture());
 const batches=cover.group.children as THREE.InstancedMesh[];
 assert.ok(batches.length<=6);
 assert.ok(batches.every(mesh=>mesh instanceof THREE.InstancedMesh));
 assert.ok(batches.reduce((n,mesh)=>n+mesh.count,0)>=33);
 const first=new THREE.Matrix4(),later=new THREE.Matrix4();
 batches[0]!.getMatrixAt(0,first);cover.update(5,0);batches[0]!.getMatrixAt(0,later);
 assert.notDeepEqual(first.elements,later.elements);
 cover.setOpacity(.5);
 assert.equal((batches[0]!.material as THREE.Material).opacity,.465);
 cover.dispose();
});
