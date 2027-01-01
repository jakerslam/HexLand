import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '@hexlands/world';
import {fogPresentationWorld} from './fogIslands';
import {concealmentMask,overlapsConcealedTile} from './concealedDetails';

test('concealed terrain never contributes its relief, resources or gold to presentation',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:4,pasture:4,mountain:3,clay:3,lake:1},productivityWeights:{5:1}});
 const tile=Object.values(world.tiles)[0]!;
 const fog={[tile.id]:{...tile,terrainId:'mountain' as const,goldField:true as const}};
 const result=fogPresentationWorld(world,fog);
 assert.deepEqual(result.tiles[tile.id],{id:tile.id,q:tile.q,r:tile.r,terrainId:'lake',deposits:[]});
 assert.notEqual(result,world);
 assert.equal(fog[tile.id]!.terrainId,'mountain');
});

test('shore props are excluded throughout concealed hexes and their margin',()=>{
 const tile={id:'0,0',q:0,r:0,terrainId:'mountain' as const,deposits:[]},fog={'0,0':tile};
 assert.equal(overlapsConcealedTile(0,0,fog),true);
 assert.equal(overlapsConcealedTile(1.1,0,fog),false);
 assert.equal(overlapsConcealedTile(1.1,0,fog,.15),true);
 assert.equal(overlapsConcealedTile(2,0,fog,.15),false);
});

test('moving objects use the same fog footprint and margin as static props',()=>{
 const tile={id:'0,0',q:0,r:0,terrainId:'lake' as const,deposits:[]},fog={'0,0':tile};
 const mask=concealmentMask(fog);
 for(const [x,y,margin] of [[0,0,0],[1.1,0,0],[1.1,0,.15],[2,0,.15],[.3,.8,.1]])
  assert.equal(mask(x!,y!,margin),overlapsConcealedTile(x!,y!,fog,margin));
 assert.equal(concealmentMask(undefined)(0,0),false);
});
