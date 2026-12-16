import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,sampleTerrainInfluences,sampleVegetationSuitability,sampleGeologicalExposure,logicalTerrainAt,TERRAIN_TRANSITION_PRESETS,getTerrainBoundaryDistance} from '../src';

const generation={terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{4:1,6:1,8:1}};
test('organic weights are deterministic, normalized and continuous across shared edges and junctions',()=>{
 const world=generateWorld(42851,2,generation),copy=structuredClone(world);
 for(const edge of Object.values(world.connections)){
  if(edge.kind!=='perimeter'||edge.adjacentTileIds.length!==2)continue;
  const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
  for(const t of [0,.25,.5,.75,1]){
   const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,w=sampleTerrainInfluences(world,x,y);
   assert.deepEqual(w,sampleTerrainInfluences(copy,x,y));
   assert.ok(Math.abs(Object.values(w).reduce((s,v)=>s+v,0)-1)<1e-8);
   for(const v of Object.values(w))assert.ok(v>=0&&v<=1);
   const left=sampleTerrainInfluences(world,x-1e-5,y+1e-5),right=sampleTerrainInfluences(world,x+1e-5,y-1e-5);
   for(const id of Object.keys(w) as (keyof typeof w)[])assert.ok(Math.abs(left[id]-right[id])<.002);
  }
 }
 assert.deepEqual(world,copy);
});
test('previous mode preserves logical identity and fields have bounded responses',()=>{
 const world=generateWorld(42,3,generation);
 for(const tile of Object.values(world.tiles)){
  const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),w=sampleTerrainInfluences(world,x,y,TERRAIN_TRANSITION_PRESETS.previous);
  assert.equal(w[tile.terrainId],1);assert.equal(logicalTerrainAt(world,x,y)?.id,tile.id);
  assert.ok(sampleVegetationSuitability(world,x,y)>=0&&sampleVegetationSuitability(world,x,y)<=1);
  assert.ok(sampleGeologicalExposure(world,x,y)>=0&&sampleGeologicalExposure(world,x,y)<=1);
  assert.ok(getTerrainBoundaryDistance(world,x,y)>=0);
 }
});
