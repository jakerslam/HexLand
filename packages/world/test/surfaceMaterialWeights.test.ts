import test from 'node:test';
import assert from 'node:assert/strict';
import {terrainSurfaceWeights} from '../src/surfaceMaterialWeights';
import type {TerrainWeights} from '../src/terrainInfluence';
const base:TerrainWeights={forest:0,farmland:0,pasture:0,clay:0,mountain:0,desert:0,lake:0};
test('surface weights preserve material mass and expose rock on steep grass and forest',()=>{
 const w={...base,pasture:.4,forest:.6};
 const flat=terrainSurfaceWeights(w,0,1),steep=terrainSurfaceWeights(w,2,1);
 assert.equal(flat[2],0);assert.ok(steep[2]>flat[2]);
 for(const weights of [flat,steep,terrainSurfaceWeights(base,1,1),terrainSurfaceWeights({...base,desert:1},2,1)]){
  assert.ok(weights.every(v=>v>=0&&v<=1));assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-9);
 }
 assert.deepEqual(terrainSurfaceWeights({...base,desert:1},2,1),[0,0,0,1]);
 assert.deepEqual(w,{...base,pasture:.4,forest:.6});
});
