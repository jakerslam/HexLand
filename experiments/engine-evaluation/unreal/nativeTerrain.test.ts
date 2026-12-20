import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '../../../packages/world/src/index';
import {nativeSurfaceHeight} from './nativeTerrain';
test('legacy relief shares a boundary height between adjacent tiles',()=>{
 const world=generateWorld(123,2,{terrainCounts:{forest:4,farmland:4,pasture:4,clay:3,mountain:3,desert:1},productivityWeights:{5:1}});
 let checked=0;
 for(const edge of Object.values(world.connections)){
  const [a,b]=edge.adjacentTileIds;
  if(!a||!b||!['mountain','clay'].includes(world.tiles[a]!.terrainId))continue;
  const from=world.nodes[edge.fromNodeId]!,to=world.nodes[edge.toNodeId]!;
  const x=(from.x+to.x)/2,y=(from.y+to.y)/2;
  assert.ok(Math.abs(nativeSurfaceHeight(world,x,y,[a])-nativeSurfaceHeight(world,x,y,[b]))<1e-6);
  checked++;
 }
 assert.ok(checked>0);
});
