import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('all rigid animated imports have independently verified material assignments',()=>{
 const read=(name:string)=>JSON.parse(readFileSync('experiments/engine-evaluation/unreal/migration/'+name+'.json','utf8'));
 const rigid=read('rigid-animation-report'),verified=read('rigid-material-verify');
 assert.deepEqual(Object.keys(verified).sort(),Object.keys(rigid).sort());
 for(const [id,row] of Object.entries(verified) as [string,{slots:number;unresolved:string[];error?:string}][]){
  assert.ok(row.slots>0,id);
  assert.deepEqual(row.unresolved,[],id);
  assert.equal(row.error,undefined,id);
 }
});

test('native migration material scan has no default grid slots',()=>{
 const scan=JSON.parse(readFileSync('experiments/engine-evaluation/unreal/migration/asset-material-scan.json','utf8'));
 assert.equal(Object.keys(scan).length,257);
 for(const [id,row] of Object.entries(scan) as [string,{slots:number;defaultSlots:string[];error?:string}][]){
  assert.equal(row.error,undefined,id);
  assert.ok(row.slots>0,id);
  assert.deepEqual(row.defaultSlots,[],id);
 }
});
