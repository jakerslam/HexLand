import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve('experiments/engine-evaluation/unreal');
const report=JSON.parse(readFileSync(resolve(root,'migration/rigid-animation-report.json'),'utf8')) as
 Record<string,{mesh:string;animation:string;clips:string[];materialsMatched:number;materialSlots:number}>;
function packageExists(path:string){
 return path.startsWith('/Game/')&&existsSync(resolve(root,'Content',path.slice(6).split('.')[0]+'.uasset'));
}
test('rigid animation imports retain material slots and native packages',()=>{
 assert.equal(Object.keys(report).length,18);
 for(const [id,entry] of Object.entries(report)){
  assert.ok(packageExists(entry.mesh),id);
  assert.ok(entry.clips.includes(entry.animation),id);
  assert.equal(entry.materialsMatched,entry.materialSlots,id);
  for(const clip of entry.clips)assert.ok(packageExists(clip),clip);
 }
});
test('bandit leaders and variants retain interaction and locomotion clips',()=>{
 for(const id of ['robber','guard','scout','looter']){
  const clips=report['assets/robbers/'+id]!.clips;
  for(const action of ['Idle','Walk','Run','Lift','Place','Rummage','Surprise'])
   assert.ok(clips.some(p=>p.includes('_HEX_'+action+'.')),id+' '+action);
 }
});
