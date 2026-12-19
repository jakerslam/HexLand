import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,applyGeographicalLayers,flatGeographyInputs,generateGeographicalLayers,geographyPreset,GEOGRAPHY_PRESETS,validateGeographyConfig,sampleTerrainHeight,sampleLayeredSurface,axialToWorld,generatePlanet,sampleSphericalLayers,attachRiverValleys,SURFACES} from './index';

const world=()=>generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,pasture:4,clay:3,mountain:3,desert:1},productivityWeights:{5:1}});
test('presets validate and generation is independent of input order',()=>{
 const inputs=flatGeographyInputs(world());
 for(const name of GEOGRAPHY_PRESETS){
  const config=geographyPreset(name);validateGeographyConfig(config);
  const a=generateGeographicalLayers(inputs,123,config);
  assert.deepEqual(a,generateGeographicalLayers(inputs.slice().reverse(),123,config));
  assert.equal(a.diagnostics.hardFailures.length,0);
  for(const c of Object.values(a.cells)){
   assert.ok(Math.abs(Object.values(c.surfaces).reduce((a,b)=>a+b,0)-1)<1e-8);
   if(c.gameplayType==='farmland'&&c.baseElevationBand>=3)assert.ok(['flat','gentlyRolling'].includes(c.topography));
  }
 }
});
test('invalid and impossible constraints are rejected',()=>{
 const c=geographyPreset('classicBalanced');
 c.rules.push({terrain:'forest',forbid:true});
 assert.throws(()=>validateGeographyConfig(c),/No permitted/);
 const d=geographyPreset('classicBalanced');d.bands[1]=[1,5];
 assert.throws(()=>validateGeographyConfig(d));
});
test('physical layers preserve gameplay and shared edge samples',()=>{
 const original=world(),layered=applyGeographicalLayers(original,geographyPreset('mountainous'));
 assert.deepEqual(layered.tiles,original.tiles);
 assert.deepEqual(layered.connections,original.connections);
 const edge=Object.values(layered.connections).find(e=>e.kind==='perimeter'&&e.adjacentTileIds.length===2)!;
 const a=layered.nodes[edge.fromNodeId]!,b=layered.nodes[edge.toNodeId]!,x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 assert.ok(Math.abs(sampleTerrainHeight(layered,x+1e-7,y)-sampleTerrainHeight(layered,x-1e-7,y))<1e-4);
 const sa=sampleLayeredSurface(layered,x+1e-7,y)!,sb=sampleLayeredSurface(layered,x-1e-7,y)!;
 for(const s of SURFACES)assert.ok(Math.abs(sa[s]-sb[s])<1e-5);
 const p=axialToWorld(0,0);assert.ok(Number.isFinite(sampleTerrainHeight(layered,p.x,p.y)));
});
test('spherical fields agree across direction seams and do not scale with radius',()=>{
 const a=generatePlanet({seed:27,resolution:2,radiusMeters:1000});
 const b=generatePlanet({seed:27,resolution:2,radiusMeters:1000000});
 assert.deepEqual(a.layers,b.layers);
 const left=sampleSphericalLayers(a,[-1,1e-8,.1]),right=sampleSphericalLayers(a,[-1,-1e-8,.1]);
 assert.ok(Math.abs(left.baseElevationMeters-right.baseElevationMeters)<1e-4);
});
test('explicit neighboring form prohibitions are respected',()=>{
 const config=geographyPreset('classicBalanced');
 config.neighbors.forms={flat:{steep:0},steep:{flat:0}};
 const input=flatGeographyInputs(world()),layers=generateGeographicalLayers(input,42,config);
 for(const c of input)for(const id of c.neighbors){
  const pair=[layers.cells[c.id]!.topography,layers.cells[id]!.topography];
  assert.ok(!(pair.includes('flat')&&pair.includes('steep')));
 }
});
test('river valley presentation preserves the scenario course and creates a downhill bed',()=>{
 const w=applyGeographicalLayers(world()),courses=[['0,0','0,1','0,2']];
 attachRiverValleys(w,courses);
 const river=w.geographicalRivers![0]!;
 assert.ok(river.points.length===3);
 for(let i=1;i<river.points.length;i++)assert.ok(river.points[i]!.height<river.points[i-1]!.height);
 const p=river.points[1]!;
 assert.ok(sampleTerrainHeight(w,p.x,p.y)<=p.height+1e-6);
});
