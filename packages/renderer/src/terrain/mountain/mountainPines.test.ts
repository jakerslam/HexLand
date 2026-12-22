import test from 'node:test';
import assert from 'node:assert/strict';
import {axialToWorld,generateWorld} from '@hexlands/world';
import {composeMountain} from './mountainComposition';
import {mountainPineSites} from './mountainPines';

test('mountain foothills have dense, deterministic small pine clusters',()=>{
 const world=generateWorld(42,2,{terrainCounts:{mountain:8,forest:4,pasture:4,clay:3},productivityWeights:{5:1}});
 const mountains=Object.values(world.tiles).filter(t=>t.terrainId==='mountain');
 assert.ok(mountains.length);
 for(const tile of mountains){
  const composition=composeMountain(world,tile);
  const sites=mountainPineSites(world,tile,composition,{},{});
  assert.deepEqual(sites,mountainPineSites(world,tile,composition,{},{}));
  assert.ok(sites.length>0&&sites.length<=22);
  const center=axialToWorld(tile.q,tile.r);
  for(const p of sites){
   assert.ok(Number.isFinite(p.z)&&p.scale>=.29&&p.scale<=.51);
   assert.ok(Math.sqrt(3)*Math.abs(p.x-center.x)+Math.abs(p.y-center.y)<=Math.sqrt(3)*.92+1e-8);
  }
  const mine=sites[0]!;
  assert.ok(mountainPineSites(world,tile,composition,{},{},mine).every(p=>Math.hypot(p.x-mine.x,p.y-mine.y)>.34));
 }
});
