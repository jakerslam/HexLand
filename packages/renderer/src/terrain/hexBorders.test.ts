import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,sampleTerrainHeight} from '@hexlands/world';
import {createHexBorders} from './hexBorders';

test('border batch preserves each perimeter edge and its terrain elevation',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{5:1}});
 const batch=createHexBorders(world),positions=batch.geometry.getAttribute('position');
 const edges=Object.values(world.connections).filter(edge=>edge.kind==='perimeter');
 assert.equal(positions.count,edges.length*2);
 for(const [index,edge] of edges.entries()){
  const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
  const offset=edge.adjacentTileIds.some(id=>['clay','mountain'].includes(world.tiles[id]?.terrainId??''))?.045:.16;
  for(const [i,node] of [a,b].entries()){
   const at=index*2+i;
   assert.ok(Math.abs(positions.getX(at)-node.x)<1e-5);
   assert.ok(Math.abs(positions.getY(at)-node.y)<1e-5);
   assert.ok(Math.abs(positions.getZ(at)-sampleTerrainHeight(world,node.x,node.y)-offset)<1e-5);
  }
 }
 batch.geometry.dispose();batch.material.dispose();
});
