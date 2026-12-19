import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,DEFAULT_GEOLOGY,sampleGeologicalRelief,sampleTerrainHeight,sampleTerrainSlope} from './index';

const make=()=>generateWorld(42851,3,{terrainCounts:{mountain:10,clay:10,pasture:17},productivityWeights:{6:1}});
test('geology is seeded and remains continuous across shared mountain and clay edges',()=>{
 for(const kind of ['mountain','clay'] as const){
  const a=make(),b=make();
  for(const world of [a,b])for(const t of Object.values(world.tiles))t.terrainId=kind;
  for(let i=-12;i<=12;i++){
   const x=.75+i*.025,y=Math.sqrt(3)/4;
   assert.equal(sampleGeologicalRelief(a,x,y),sampleGeologicalRelief(b,x,y));
   assert.ok(Math.abs(sampleGeologicalRelief(a,x-1e-5,y)-sampleGeologicalRelief(a,x+1e-5,y))<.001);
  }
 }
});
test('canonical surface incorporates configurable relief without changing topology',()=>{
 const w=make(),ids=Object.keys(w.connections);
 for(const t of Object.values(w.tiles))t.terrainId='mountain';
 const raised=sampleTerrainHeight(w,0,0);
 assert.ok(Number.isFinite(sampleTerrainSlope(w,.75,Math.sqrt(3)/4).gradient));
 w.geology={...structuredClone(DEFAULT_GEOLOGY),enabled:false};
 const flat=sampleTerrainHeight(w,0,0);
 assert.ok(raised>flat);
 assert.equal(sampleGeologicalRelief(w,0,0),0);
 assert.deepEqual(Object.keys(w.connections),ids);
 w.geology={...structuredClone(DEFAULT_GEOLOGY),mountain:{...DEFAULT_GEOLOGY.mountain,elevation:0}};
 assert.equal(sampleTerrainHeight(w,0,0),flat);
});
