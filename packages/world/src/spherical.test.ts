import test from 'node:test';
import assert from 'node:assert/strict';
import {createSphereTopology,generatePlanet,nearestSphereCell,sphereDistance,spherePath} from './spherical';
test('dual icosphere is closed, reciprocal and has twelve pentagons',()=>{
 for(let r=0;r<=3;r++){
  const t=createSphereTopology(r),cells=Object.values(t.cells);
  assert.equal(cells.length,10*4**r+2);
  assert.equal(cells.filter(c=>c.neighbors.length===5).length,12);
  assert.equal(Object.keys(t.vertices).length-Object.keys(t.edges).length+cells.length,2);
  for(const c of cells){
   assert.equal(c.vertices.length,c.neighbors.length);
   for(const n of c.neighbors)assert.ok(t.cells[n]!.neighbors.includes(c.id));
   for(const e of c.edges)assert.ok(t.edges[e]!.cells.includes(c.id));
   assert.equal(nearestSphereCell(t,c.position).id,c.id);
  }
  const path=spherePath(t,cells[0]!.id,cells.at(-1)!.id)!;
  assert.ok(path.length>1);
  assert.equal(spherePath(t,path[0]!,path.at(-1)!,()=>false),null);
 }
 assert.throws(()=>createSphereTopology(5));
 assert.ok(Math.abs(sphereDistance([1,0,0],[0,1,0],2)-Math.PI)<1e-8);
});
test('planet generation is deterministic with descending drainage',()=>{
 const a=generatePlanet({seed:123,resolution:2}),b=generatePlanet({seed:123,resolution:2});
 assert.deepEqual(a,b);
 assert.notDeepEqual(a.geography,generatePlanet({seed:124,resolution:2}).geography);
 const cells=Object.values(a.geography);
 assert.ok(cells.some(c=>c.biome==='ocean'));assert.ok(cells.some(c=>c.biome!=='ocean'));
 for(const c of cells)if(c.downstream){assert.ok(a.topology.cells[c.cellId]!.neighbors.includes(c.downstream));assert.ok(a.geography[c.downstream]!.elevation<c.elevation);}
 assert.throws(()=>generatePlanet({seed:1,oceanCoverage:2}));
 assert.throws(()=>nearestSphereCell(a.topology,[0,0,0]));
 assert.ok(Object.values(generatePlanet({seed:1,oceanCoverage:0,mountainDensity:0}).geography).every(c=>c.biome!=='ocean'&&c.biome!=='mountain'));
 assert.ok(Object.values(generatePlanet({seed:1,oceanCoverage:1}).geography).every(c=>c.biome==='ocean'));
});
import {createRegionalView} from './regionalView';
test('regional inspection retains planetary cell references',()=>{
 const planet=generatePlanet({seed:123});
 const cell=Object.keys(planet.topology.cells)[20]!;
 const region=createRegionalView(planet,cell);
 assert.deepEqual(region,createRegionalView(planet,cell));
 assert.equal(region.region.parentId,cell);
 assert.equal(region.sourceCellByTile['0,0'],cell);
 assert.equal(Object.keys(region.world.tiles).length,19);
 for(const id of Object.values(region.sourceCellByTile))assert.ok(planet.geography[id]);
 assert.throws(()=>createRegionalView(planet,'missing'));
});
