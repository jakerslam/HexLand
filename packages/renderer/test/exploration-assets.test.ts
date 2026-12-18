import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

test('expedition harbor source and GLB are registered and include the ownership material',()=>{
 const root=new URL('../../../',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('assets/metadata/exploration-assets.json',root),'utf8'));
 const asset=manifest.assets['expedition-harbor'];
 for(const file of [asset.source,asset.runtime,asset.generator])assert.ok(existsSync(fileURLToPath(new URL(file,root))));
 const glb=readFileSync(new URL(asset.runtime,root));
 assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);
 assert.equal(glb.readUInt32LE(8),glb.length);
 const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 assert.ok(json.materials.some((m:{name:string})=>m.name===asset.ownershipMaterial));
 assert.ok(json.meshes.length>0);
});

test('mission models are registered and exported as GLB 2',()=>{
 const root=new URL('../../../',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('assets/metadata/exploration-assets.json',root),'utf8'));
 for(const id of ['fish-shoal','spice-market']){
  const asset=manifest.assets[id];
  for(const file of [asset.source,asset.generator])assert.ok(existsSync(fileURLToPath(new URL(file,root))));
  const glb=readFileSync(new URL(asset.runtime,root));
  assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);
 }
});
