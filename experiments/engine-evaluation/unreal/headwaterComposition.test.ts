import test from 'node:test';
import assert from 'node:assert/strict';
import {headwaterWidthScale,prepareRiverGeometry,riverGeometry} from './riverGeometry';
import {nativeUncarvedSurfaceHeight} from './nativeTerrain';
import {nativeMountainMesh} from './nativeMountain';
import {createStandardMap,standardWorld} from './standardMaps';
import {tileAtVegetationPoint} from '../../../packages/renderer/src/terrain/forest/vegetationPlacement';
const make=(seed=123)=>{
 const map=createStandardMap({mode:'tradersBarbarians',scenario:'rivers',seed,radius:3,geography:'legacy',binding:'flat'},false,true);
 assert.equal(map.kind,'game');
 const world=standardWorld(map);
 const height=(x:number,y:number)=>{const tile=tileAtVegetationPoint(world,x,y);return nativeUncarvedSurfaceHeight(world,x,y,tile?[tile.id]:[]);};
 return {world,courses:map.state.rivers!.courses,height};
};
test('source width changes only in first 12 percent, leaving the shared river course and levels unchanged',()=>{
 assert.equal(headwaterWidthScale(0),.55);assert.equal(headwaterWidthScale(.12),1);assert.equal(headwaterWidthScale(1),1);
 for(const seed of [123,456,789]){
  const a=make(seed),b=make(seed);
  const before=prepareRiverGeometry(a.world,a.courses,a.height);
  const after=prepareRiverGeometry(b.world,b.courses,b.height,true);
  assert.equal(after.length,before.length);
  for(let k=0;k<before.length;k++){
   const r=before[k]!,s=after[k]!;
   assert.equal(r.id,s.id);assert.equal(r.samples.length,s.samples.length);
   for(let i=0;i<r.samples.length;i++){
    const x=r.samples[i]!,y=s.samples[i]!,t=i/(r.samples.length-1);
    assert.deepEqual([y.x,y.y,y.water,y.bed,y.flow],[x.x,x.y,x.water,x.bed,x.flow]);
    assert.ok(y.halfWidth<=x.halfWidth&&y.halfWidth>0);
    if(t>=.12)assert.deepEqual(y,x);
   }
  }
 }
});
test('carved mountain face normals and shared pigments change without altering terrain topology or heights',()=>{
 const {world,courses,height}=make();prepareRiverGeometry(world,courses,height,true);
 assert.ok(riverGeometry(world).length);
 let modified=0, unchanged=0;
 for(const tile of Object.values(world.tiles).filter(t=>t.terrainId==='mountain')){
  const old=nativeMountainMesh(world,tile),next=nativeMountainMesh(world,tile,true);
  assert.deepEqual(old.vertices,next.vertices);assert.deepEqual(old.triangles,next.triangles);
  assert.equal(next.normals.length,next.vertices.length);assert.equal(next.pigments.length,next.vertices.length);
  for(let i=0;i<next.vertices.length;i++){
   const n=next.normals[i]!,c=next.pigments[i]!;
   assert.ok(Math.abs(Math.hypot(...n)-1)<1e-5 && n[2]!>=0);
   assert.ok(c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
   if(old.normals[i]!.some((x,j)=>x!==n[j]))modified++;else unchanged++;
  }
  assert.equal(nativeMountainMesh(world,tile,true),next);
 }
 assert.ok(modified>0&&unchanged>0);
});
