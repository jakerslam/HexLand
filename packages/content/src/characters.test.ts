import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {CHARACTER_ASSETS,CHARACTER_SLOTS,CHARACTER_SCALE_DEFAULTS,characterAsset,characterLod,characterPresentationScale,characterScaleAtZoom,characterLodIndexUrl} from './characters';

test('character definitions reference available original sources and valid GLB exports',()=>{
 assert.equal(new Set(CHARACTER_ASSETS.map(a=>a.id)).size,CHARACTER_ASSETS.length);
 for(const a of CHARACTER_ASSETS){
  assert.ok(existsSync(a.source),a.id+' source');
  for(const url of [a.model,a.mount,...Object.values(a.lods)].filter((v):v is string=>!!v)){
   const data=readFileSync('apps/web/public'+url);
   assert.equal(data.toString('ascii',0,4),'glTF',a.id);
   assert.equal(data.readUInt32LE(4),2);assert.equal(data.readUInt32LE(8),data.length);
  }
  for(const slot of Object.keys(a.slots))assert.ok(CHARACTER_SLOTS.includes(slot as typeof CHARACTER_SLOTS[number]),slot);
  assert.ok(a.physicalHeight>0&&a.selectionRadius>0);
  const lod=JSON.parse(readFileSync('apps/web/public'+characterLodIndexUrl(a.model),'utf8')) as Record<string,unknown>;
  assert.ok(lod['1']&&lod['2']);
  assert.equal(a.category==='significant',['hero','leader','antagonist','boss'].includes(a.role),a.id);
 }
});
test('presentation scale is independent of physical dimensions and eases at close zoom',()=>{
 const boss=characterAsset('robber'),height=boss.physicalHeight;
 assert.equal(characterPresentationScale(boss,'physical'),1);
 assert.equal(characterPresentationScale(boss,'strategic'),CHARACTER_SCALE_DEFAULTS.boss);
 assert.equal(characterPresentationScale(boss,'strategic',{...CHARACTER_SCALE_DEFAULTS,boss:NaN}),1.65);
 assert.equal(characterScaleAtZoom(boss,1),1.65);assert.equal(characterScaleAtZoom(boss,3),1);
 assert.ok(characterScaleAtZoom(boss,1.8)>1&&characterScaleAtZoom(boss,1.8)<1.65);
 assert.equal(boss.physicalHeight,height);assert.equal(characterLod(boss,2),boss.model);
 assert.throws(()=>characterAsset('missing'));
});
test('knights share a presentation class while equipment identifies their tiers',()=>{
 for(const tier of [1,2,3]){const a=characterAsset('knight-'+tier);assert.equal(a.category,'significant');assert.equal(a.strategicClass,'hero');assert.ok(a.mount);}
 assert.equal(characterAsset('pirate-captain').category,'significant');
 assert.equal(characterAsset('pirate-crew').category,'standard');
});
