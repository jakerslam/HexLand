import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '@hexlands/world';
import {createBuildingFoundation} from '../src/terrain/buildings/buildingFoundation';
import {buildingBaseHeight} from '../src/terrain/terrainPlacement';
import {composeMountain} from '../src/terrain/mountain/mountainComposition';
import {mountainSurfaceHeight} from '../src/terrain/mountain/mountainModels';
import {createRoadGeometry} from '../src/roadGeometry';

const generation={terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{4:1,6:1,8:1}};
test('mountain relief and foundation geometry are finite and leave the world unchanged',()=>{
 const world=generateWorld(42851,2,generation),before=structuredClone(world);
 for(const tile of Object.values(world.tiles).filter(t=>t.terrainId==='mountain')){
  const mountain=composeMountain(world,tile);
  for(const peak of mountain.peaks){
   const height=mountainSurfaceHeight(peak.x,peak.y,mountain.peaks,mountain.seed);
   assert.ok(Number.isFinite(height)&&height>=.025);
   assert.equal(height,mountainSurfaceHeight(peak.x,peak.y,mountain.peaks,mountain.seed));
  }
 }
 let foundations=0;
 for(const node of Object.values(world.nodes)){
  const base=buildingBaseHeight(world,node.id),mesh=createBuildingFoundation(world,node.id,1,base,.35,{});
  if(!mesh)continue;
  foundations++;
  assert.ok([...mesh.geometry.getAttribute('position').array].every(Number.isFinite));
  mesh.geometry.dispose();mesh.material.dispose();
 }
 assert.ok(foundations>0);
 assert.deepEqual(world,before);
});

test('road decks and terrain-following shoulders have finite geometry across terrain types',()=>{
 const world=generateWorld(42851,2,generation);
 const edges=Object.values(world.connections).filter(edge=>edge.adjacentTileIds.length>0);
 const roads=Object.fromEntries(edges.map(edge=>[edge.id,{id:'road:'+edge.id,connectionId:edge.id,ownerId:'p1'}]));
 const before=structuredClone(world);
 const geometry=createRoadGeometry(world,roads,[{id:'p1',color:'#3974bc'}]);
 assert.ok(geometry);
 for(const name of ['position','normal','color','uv']){
  const attribute=geometry.getAttribute(name);
  assert.ok(attribute&&attribute.count>0);
  assert.ok([...attribute.array].every(Number.isFinite),name);
 }
 geometry.dispose();
 assert.deepEqual(world,before);
});
