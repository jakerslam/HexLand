import test from 'node:test';
import assert from 'node:assert/strict';
import {createRiverBankContactSampler} from './riverBankContact';

const plane=(biome:string,z:number)=>({biome,vertices:[[0,0,z],[1,0,z+.1],[0,1,z]],triangles:[[0,1,2]]});
test('bank contact samples rendered triangle and excludes fog/lake, without terrain mutation',()=>{
 const tiles=[plane('forest',.2),plane('fog',.25),plane('lake',.3)];
 const original=JSON.stringify(tiles);
 const sampler=createRiverBankContactSampler(tiles);
 try {
  assert.ok(Math.abs(sampler.height(.25,.25,.21)-.228)<1e-6);
  assert.ok(Math.abs(sampler.height(2,2,.21)-.213)<1e-9);
  assert.equal(JSON.stringify(tiles),original);
 } finally {sampler.dispose();}
});
test('bank contact refuses to drape onto obstructing peaks far above carved terrain',()=>{
 const sampler=createRiverBankContactSampler([plane('mountain',1)]);
 try {assert.equal(sampler.height(.1,.1,.02),.023);}
 finally {sampler.dispose();}
});
