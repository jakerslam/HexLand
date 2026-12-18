import {test} from 'node:test';
import type * as ThreeTypes from 'three';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {MONUMENTS,monumentAssetUrl,type MonumentId} from './monumentAssets';

const root=resolve(import.meta.dirname,'../../../..');
const ids=Object.keys(MONUMENTS) as MonumentId[];
function readGlb(path:string){
 const bytes=readFileSync(path);
 assert.equal(bytes.toString('ascii',0,4),'glTF');
 assert.equal(bytes.readUInt32LE(4),2);
 assert.equal(bytes.readUInt32LE(8),bytes.length);
 const length=bytes.readUInt32LE(12);
 return JSON.parse(bytes.toString('utf8',20,20+length)) as {
  nodes:{name?:string}[];meshes:{primitives:unknown[]}[];materials:{name?:string}[];
 };
}
test('monument registry maps all stages and distant assets to valid GLBs and editable masters',()=>{
 assert.equal(ids.length,10);
 for(const id of ['greatWall','greatBridge','grandTheater','grandCastle','grandMonument'] as const)assert.ok(ids.includes(id));
 for(const id of ids){
  const definition=MONUMENTS[id];
  assert.ok(statSync(resolve(root,definition.source)).size>0);
  assert.equal(definition.stages.length,4);
  for(const stage of [1,2,3,4]){
   const url=monumentAssetUrl(id,stage);
   const glb=readGlb(resolve(root,'apps/web/public'+url));
   assert.ok(glb.meshes.length>0);
   if(stage===4){
    const names=glb.nodes.map(n=>n.name??'');
    for(const point of definition.attachmentPoints)assert.ok(names.some(n=>n.startsWith(point)),id+': '+point);
    assert.ok(glb.materials.some(m=>m.name?.includes('heraldry')));
   }
  }
  assert.ok(readGlb(resolve(root,'apps/web/public'+monumentAssetUrl(id,4,'distant'))).meshes.length>0);
 }
});
test('invalid asset requests fail before loading and lower stages share their LOD',()=>{
 assert.throws(()=>monumentAssetUrl('beacon',0),RangeError);
 assert.throws(()=>monumentAssetUrl('beacon',1.5),RangeError);
 assert.throws(()=>monumentAssetUrl('unknown' as MonumentId,4),RangeError);
 assert.equal(monumentAssetUrl('beacon',2,'distant'),monumentAssetUrl('beacon',2));
});

test('disposal releases instance-owned materials and retains shared resources',async()=>{
 const THREE=await import('three');
 const {disposeMonument}=await import('./monumentAssets');
 const owned=new THREE.MeshStandardMaterial(),shared=new THREE.MeshStandardMaterial();
 let ownedDisposals=0,sharedDisposals=0;
 owned.addEventListener('dispose',()=>ownedDisposals++);
 shared.addEventListener('dispose',()=>sharedDisposals++);
 const model=new THREE.Group();
 model.add(new THREE.Mesh(new THREE.BoxGeometry(),shared));
 model.userData.ownedMaterials=[owned];
 disposeMonument(model);
 assert.equal(ownedDisposals,1);
 assert.equal(sharedDisposals,0);
 model.children.forEach(child=>{if(child instanceof THREE.Mesh)child.geometry.dispose();});
 shared.dispose();
});

test('saved Seafarers wonder state retains all stage and ownership mappings',async()=>{
 const {createGame}=await import('@hexlands/engine');
 const game=createGame({seed:42851,ruleset:'seafarers',seafarersPreset:'wonders'});
 for(const [i,id] of ids.entries()){
  game.expansion!.wonders![id]={ownerId:game.players[i%game.players.length]!.id,level:i%4+1};
 }
 const restored=JSON.parse(JSON.stringify(game)) as typeof game;
 assert.deepEqual(restored.expansion!.wonders,game.expansion!.wonders);
 for(const [id,wonder] of Object.entries(restored.expansion!.wonders!)){
  assert.ok(monumentAssetUrl(id as MonumentId,wonder.level).endsWith('.glb'));
  assert.ok(restored.players.some(p=>p.id===wonder.ownerId));
 }
});

test('loaded instances isolate heraldry and release shared geometry after the last user',async t=>{
 const THREE=await import('three');
 const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
 const {loadMonument,disposeMonument,animateMonument}=await import('./monumentAssets');
 const scene=new THREE.Group(),geometry=new THREE.BoxGeometry(),material=new THREE.MeshStandardMaterial();
 material.name='Beacon heraldry';
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Herald';scene.add(mesh);
 const flag=new THREE.Group();flag.name='Beacon_FlagPivot';scene.add(flag);
 let loads=0,geometryDisposals=0;
 geometry.addEventListener('dispose',()=>geometryDisposals++);
 t.mock.method(GLTFLoader.prototype,'loadAsync',async()=>{loads++;return {scene} as unknown as Awaited<ReturnType<InstanceType<typeof GLTFLoader>['loadAsync']>>;});
 const [a,b]=await Promise.all([loadMonument('beacon',4,'#ff0000'),loadMonument('beacon',4,'#0000ff')]);
 const am=a.getObjectByName('Herald') as ThreeTypes.Mesh, bm=b.getObjectByName('Herald') as ThreeTypes.Mesh;
 assert.equal(loads,1);
 assert.equal(am.geometry,bm.geometry);
 assert.notEqual(am.material,bm.material);
 assert.equal((am.material as ThreeTypes.MeshStandardMaterial).color.getHex(),0xff0000);
 assert.equal((bm.material as ThreeTypes.MeshStandardMaterial).color.getHex(),0x0000ff);
 animateMonument(a,1,0,1);
 assert.notEqual(a.getObjectByName('Beacon_FlagPivot')!.rotation.y,0);
 assert.equal(b.getObjectByName('Beacon_FlagPivot')!.rotation.y,0);
 disposeMonument(a);await Promise.resolve();assert.equal(geometryDisposals,0);
 disposeMonument(b);await Promise.resolve();assert.equal(geometryDisposals,1);
});

test('failed asset loads can be retried',async t=>{
 const THREE=await import('three');
 const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
 const {loadMonument,disposeMonument}=await import('./monumentAssets');
 let attempts=0;
 t.mock.method(GLTFLoader.prototype,'loadAsync',async()=>{
  if(++attempts===1)throw new Error('missing');
  const scene=new THREE.Group();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()));
  return {scene} as unknown as Awaited<ReturnType<InstanceType<typeof GLTFLoader>['loadAsync']>>;
 });
 await assert.rejects(loadMonument('citadel',1),/missing/);
 const model=await loadMonument('citadel',1);
 assert.equal(attempts,2);
 disposeMonument(model);
});
