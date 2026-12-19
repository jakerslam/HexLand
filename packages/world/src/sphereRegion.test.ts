import test from 'node:test';
import assert from 'node:assert/strict';
import {createSphereFrame,globalToLocal,localToGlobal,surfaceAtLocal,sphereBearing,createSphereTopology,matchSphereRegion,generateWorld} from './index';
test('local frames preserve positions, elevation and bearings at poles and equator',()=>{
 for(const direction of [[1,0,0],[0,0,1],[.2,.4,-.7]] as const){
  const f=createSphereFrame(direction,1000000),local=[1234,-567,89] as const;
  const round=globalToLocal(f,localToGlobal(f,local));
  round.forEach((v,i)=>assert.ok(Math.abs(v-local[i]!)<1e-8));
  const surface=surfaceAtLocal(f,1000,0,42);
  assert.ok(Math.abs(Math.hypot(...surface)-1000042)<1e-8);
  assert.ok(Math.abs(sphereBearing(f,surface)-90)<1e-8);
 }
 assert.throws(()=>createSphereFrame([0,0,0],1));
});
test('compatible regions require matching cell, vertex and edge incidence',()=>{
 const world=generateWorld(123,2,{terrainCounts:{pasture:1},productivityWeights:{5:1}});
 assert.equal(matchSphereRegion(createSphereTopology(1),world,'s:1:12'),null);
 const topology=createSphereTopology(3),region=matchSphereRegion(topology,world,'s:3:12');
 assert.ok(region);
 assert.equal(new Set(Object.values(region.tileToCell)).size,19);
 assert.equal(new Set(Object.values(region.nodeToVertex)).size,Object.keys(region.nodeToVertex).length);
 assert.equal(new Set(Object.values(region.connectionToEdge)).size,Object.keys(region.connectionToEdge).length);
 for(const [id,edgeId] of Object.entries(region.connectionToEdge)){
  const edge=world.connections[id]!,source=topology.edges[edgeId]!;
  assert.deepEqual([region.nodeToVertex[edge.fromNodeId],region.nodeToVertex[edge.toNodeId]].sort(),source.vertices.slice().sort());
 }
 for(const edge of Object.values(world.connections).filter(e=>e.kind==='perimeter'&&e.adjacentTileIds.length===2)){
  const [a,b]=edge.adjacentTileIds;
  assert.ok(topology.cells[region.tileToCell[a!]!]!.neighbors.includes(region.tileToCell[b!]!));
 }
});
import {flatGeography,sphericalGeography,geographyRegion,cellsWithinDistance} from './index';
test('region boundaries use shared edges for both topologies',()=>{
 const flat=flatGeography(generateWorld(1,2,{terrainCounts:{pasture:1},productivityWeights:{5:1}}));
 const sphere=sphericalGeography(createSphereTopology(3));
 for(const [graph,center] of [[flat,'0,0'],[sphere,'s:3:12']] as const){
  const region=geographyRegion(graph,cellsWithinDistance(graph,center,1));
  assert.equal(region.cells.size,7);
  assert.ok(region.boundaryEdges.size>0);
  for(const edge of region.boundaryEdges)assert.ok(graph.edges[edge]);
 }
});
