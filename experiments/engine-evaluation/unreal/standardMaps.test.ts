import test from 'node:test';
import assert from 'node:assert/strict';
import {createStandardMap,standardCatalog,standardWorld,standardStructures,type StandardMode} from './standardMaps';

test('every catalog selection uses a valid seeded world and legal setup',()=>{
 for(const mode of standardCatalog.modes)for(const scenario of mode.scenarios){
  const map=createStandardMap({mode:mode.id as StandardMode,scenario:scenario.id,seed:123,radius:3,geography:'legacy',binding:'flat'});
  const world=standardWorld(map);
  assert.ok(Object.keys(world.tiles).length>=19,mode.id+': '+scenario.id);
  assert.ok(standardStructures(map).length>=2,mode.id+': '+scenario.id);
  assert.notEqual(map.state.phase,'setup');
 }
});
test('expedition geometry does not depend on concealed tile contents',()=>{
 const map=createStandardMap({mode:'explorersPirates',scenario:'landHo',seed:123,radius:3,geography:'legacy',binding:'flat'});
 assert.equal(map.kind,'expedition');
 if(map.kind!=='expedition')return;
 const alternate=structuredClone(map);
 const hidden=Object.values(alternate.state.board.concealed)[0]!;
 hidden.tile.terrainId='mountain';hidden.tile.numberToken=12;
 assert.deepEqual(standardWorld(map),standardWorld(alternate));
});
test('rejects invalid catalog selections and preserves regional binding',()=>{
 const options={mode:'classic' as const,scenario:'standard',seed:123,radius:2,geography:'rollingCountryside',binding:'spherical' as const};
 const map=createStandardMap(options);
 assert.ok(standardWorld(map).sphericalRegion);
 assert.throws(()=>createStandardMap({...options,scenario:'missing'}));
});

test('migration checkpoint resolves every source and native mesh or animation',async()=>{
 const {readFileSync,existsSync}=await import('node:fs');
 const root='experiments/engine-evaluation/unreal';
 const registry=JSON.parse(readFileSync(root+'/migration/registry.json','utf8')) as {
  assets:{id:string;source:string;importStatus:string;kind:string}[]
 };
 const report=JSON.parse(readFileSync(root+'/migration/import-report.json','utf8')) as {
  id:string;status:string;meshes:string[];animations?:string[];skeletal?:boolean
 }[];
 const byId=new Map(report.map(entry=>[entry.id,entry]));
 assert.equal(byId.size,registry.assets.length);
 assert.equal(new Set(registry.assets.map(asset=>asset.id)).size,registry.assets.length);
 for(const asset of registry.assets){
  assert.ok(existsSync('apps/web/public/'+asset.source),asset.id);
  const result=byId.get(asset.id);
  assert.ok(result,asset.id);
  assert.equal(result.status,'imported',asset.id);
  assert.ok(result.meshes.length,asset.id);
  if(asset.kind==='skeletal')assert.ok(result.skeletal&&result.animations?.length,asset.id);
  for(const path of [...result.meshes,...(result.animations??[])]){
   const file=root+'/Content/'+path.split('.')[0]!.replace(/^\/Game\//,'')+'.uasset';
   assert.ok(existsSync(file),path);
  }
 }
});
