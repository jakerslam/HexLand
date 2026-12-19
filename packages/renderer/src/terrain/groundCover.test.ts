import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,axialToWorld} from '@hexlands/world';
import {cloverCover} from './groundCover';

test('clover is seeded, finite and uniquely assigned across neighboring hexes',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{5:1}});
 const tiles=Object.values(world.tiles),points=new Set<string>();
 let count=0;
 for(const tile of tiles){
  const cover=cloverCover(world,tile),center=axialToWorld(tile.q,tile.r);
  assert.deepEqual(cover,cloverCover(world,tile));
  for(const p of cover){
   assert.ok(Object.values(p).every(Number.isFinite));
   assert.ok(Math.abs(p.y-center.y)<Math.sqrt(3)/2);
   assert.ok(Math.sqrt(3)*Math.abs(p.x-center.x)+Math.abs(p.y-center.y)<Math.sqrt(3));
   const key=p.x+','+p.y;assert.ok(!points.has(key));points.add(key);count++;
  }
 }
 assert.ok(count>0);
});
