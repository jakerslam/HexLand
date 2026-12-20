import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '../../../packages/world/src/index';
import {nativeRoadSections} from './nativeRoad';
import {nativeSurfaceHeight} from './nativeTerrain';
import {projectRegionalPoint} from './regionalProjection';
test('road sections follow the shared terrain and are cached per world',()=>{
 const world=generateWorld(123,2,{terrainCounts:{forest:4,farmland:4,pasture:4,clay:3,mountain:3,desert:1},productivityWeights:{5:1}});
 for(const edge of Object.values(world.connections)){
  const sections=nativeRoadSections(world,edge);
  assert.equal(sections.length,13);
  assert.equal(nativeRoadSections(world,edge),sections);
  const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
  for(let i=0;i<13;i++){
   const x=a.x+(b.x-a.x)*i/12,y=a.y+(b.y-a.y)*i/12;
   assert.deepEqual(sections[i]![1],projectRegionalPoint(world,x,y,nativeSurfaceHeight(world,x,y,edge.adjacentTileIds)));
  }
 }
});
