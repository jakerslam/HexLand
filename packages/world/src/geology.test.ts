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
test('saddles remain continuous across a three-hex range and a mixed board',()=>{
 const w=make();
 const layout:Record<string,'mountain'|'clay'|'pasture'>={'0,0':'mountain','1,0':'mountain','0,1':'mountain','-1,1':'clay','-1,0':'clay','0,-1':'pasture'};
 for(const [id,kind] of Object.entries(layout))w.tiles[id]!.terrainId=kind;
 for(const [x,y] of [[.75,Math.sqrt(3)/4],[0,Math.sqrt(3)/2],[-.75,Math.sqrt(3)/4]]){
  const left=sampleTerrainHeight(w,x!-1e-5,y!),right=sampleTerrainHeight(w,x!+1e-5,y!);
  assert.ok(Number.isFinite(left)&&Number.isFinite(right));
  assert.ok(Math.abs(left-right)<.002);
 }
});
test('single, paired, clustered and mixed formations preserve finite shared-edge samples',()=>{
 const scenes=[
  {'0,0':'mountain'},
  {'0,0':'mountain','1,0':'mountain'},
  {'0,0':'mountain','1,0':'mountain','0,1':'mountain'},
  {'0,0':'mountain','1,0':'mountain','0,1':'mountain','-1,1':'mountain','-1,0':'mountain'},
  {'0,0':'clay','1,0':'clay','0,1':'clay'},
  {'0,0':'mountain','1,0':'clay','0,1':'forest','-1,1':'pasture'}
 ] as const;
 for(const layout of scenes){
  const w=make();
  for(const [id,kind] of Object.entries(layout))w.tiles[id]!.terrainId=kind;
  for(const [x,y] of [[.75,Math.sqrt(3)/4],[0,Math.sqrt(3)/2],[-.75,Math.sqrt(3)/4]]){
   const a=sampleTerrainHeight(w,x!-1e-5,y!),b=sampleTerrainHeight(w,x!+1e-5,y!);
   assert.ok(Number.isFinite(a)&&Number.isFinite(b));
   assert.ok(Math.abs(a-b)<.002);
  }
 }
});

test('shared mountain edges contain several small summits with lower notches',()=>{
 const w=make();w.tiles['0,0']!.terrainId='mountain';w.tiles['1,0']!.terrainId='mountain';
 const x=.75,y=Math.sqrt(3)/4,nx=Math.sqrt(3)/2,ny=.5;
 const profile=Array.from({length:81},(_,i)=>{
  const t=(i-40)*.015;
  return sampleGeologicalRelief(w,x-t*ny,y+t*nx);
 });
 const summits=profile.filter((h,i)=>i>0&&i<profile.length-1&&h>profile[i-1]!&&h>profile[i+1]!&&h>.2);
 assert.ok(summits.length>=2,'the connection has distinct peaks');
 assert.ok(profile.every(h=>Number.isFinite(h)&&h>=0));
 for(let i=0;i<profile.length;i++){
  const t=(i-40)*.015,px=x-t*ny,py=y+t*nx;
  assert.ok(Math.abs(sampleGeologicalRelief(w,px+nx*1e-6,py+ny*1e-6)-sampleGeologicalRelief(w,px-nx*1e-6,py-ny*1e-6))<.001);
 }
});
