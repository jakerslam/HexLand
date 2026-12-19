import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,DEFAULT_GEOLOGY,sampleGeologicalRelief,sampleTerrainHeight,sampleTerrainSlope} from './index';

const make=()=>generateWorld(42851,3,{terrainCounts:{pasture:37},productivityWeights:{6:1}});
test('original formations retain the original ground surface',()=>{
 const w=make();
 w.tiles['0,0']!.terrainId='mountain';
 assert.equal(sampleGeologicalRelief(w,0,0),0);
 w.geology={...structuredClone(DEFAULT_GEOLOGY),mode:'original'};
 assert.equal(sampleGeologicalRelief(w,0,0),0);
});
test('only compatible neighboring formations receive a deterministic saddle',()=>{
 const a=make(),b=make(),x=.75,y=Math.sqrt(3)/4;
 for(const w of [a,b]){
  w.geology=structuredClone(DEFAULT_GEOLOGY);
  w.tiles['0,0']!.terrainId='mountain';
  w.tiles['1,0']!.terrainId='mountain';
 }
 assert.ok(sampleGeologicalRelief(a,x,y)>0);
 assert.equal(sampleGeologicalRelief(a,x,y),sampleGeologicalRelief(b,x,y));
 assert.ok(Math.abs(sampleGeologicalRelief(a,x-1e-5,y)-sampleGeologicalRelief(a,x+1e-5,y))<.001);
 assert.ok(Number.isFinite(sampleTerrainSlope(a,x,y).gradient));
 a.geology={...a.geology!,connectivity:0};
 assert.equal(sampleGeologicalRelief(a,x,y),0);
 assert.equal(sampleTerrainHeight(a,x,y),sampleTerrainHeight({...a,geology:{...a.geology,mode:'original'}},x,y));
});
test('mixed transitions respect their own strength',()=>{
 const w=make();w.tiles['0,0']!.terrainId='mountain';w.tiles['1,0']!.terrainId='clay';
 w.geology={...structuredClone(DEFAULT_GEOLOGY),mixed:0};
 assert.equal(sampleGeologicalRelief(w,.75,Math.sqrt(3)/4),0);
 w.geology={...w.geology,mixed:1};
 assert.ok(sampleGeologicalRelief(w,.75,Math.sqrt(3)/4)>0);
});
test('default saddles follow connected regions and leave isolated tiles untouched',()=>{
 const w=make();
 for(const id of ['0,0','1,0','0,1','-1,1'])w.tiles[id]!.terrainId='mountain';
 for(const [x,y] of [[.75,Math.sqrt(3)/4],[0,Math.sqrt(3)/2],[-.75,Math.sqrt(3)/4]]){
  assert.ok(sampleGeologicalRelief(w,x!,y!)>0);
 }
 const isolated=make();isolated.tiles['0,0']!.terrainId='mountain';
 assert.equal(sampleGeologicalRelief(isolated,0,0),0);
});
