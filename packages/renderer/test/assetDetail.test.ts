import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshBasicMaterial} from 'three';
import manifest from '../src/terrain/buildings/assetLods.json';
import {registerAssetDetail,setAssetDetail,reducedAssetDetail} from '../src/terrain/buildings/assetDetail';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';

test('generated building LOD indices reference valid vertices and reduce triangles',()=>{
 for(const kind of ['village','city'] as const){
  const file=readFileSync('apps/web/public/assets/buildings/hexland-'+kind+'.glb');
  const json=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString());
  let saved=0;
  for(const [key,value] of Object.entries(manifest[kind])){
   const [mesh,primitive]=key.split(':').map(Number);
   const p=json.meshes[mesh!].primitives[primitive!],vertexCount=json.accessors[p.attributes.POSITION].count;
   const indices=Buffer.from(value,'base64');
   assert.equal(indices.length%12,0);
   for(let i=0;i<indices.length;i+=4)assert.ok(indices.readUInt32LE(i)<vertexCount);
   saved+=json.accessors[p.indices].count-indices.length/4;
  }
  assert.ok(saved>0);
 }
});

test('detail variants preserve shared attributes and can be switched back',async()=>{
 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));geometry.setIndex([0,1,2]);
 const mesh=new Mesh(geometry,new MeshBasicMaterial()),scene=new Group();scene.add(mesh);
 const key=Object.keys(manifest.village)[0]!,[m,p]=key.split(':').map(Number);
 const gltf={scene,parser:{associations:new Map([[mesh,{meshes:m,primitives:p}]])}} as unknown as GLTF;
 await registerAssetDetail(gltf,'village');setAssetDetail(scene,true);
 assert.notEqual(mesh.geometry,geometry);assert.equal(mesh.geometry.getAttribute('position'),geometry.getAttribute('position'));
 setAssetDetail(scene,false);assert.equal(mesh.geometry,geometry);
 assert.equal(reducedAssetDetail(.9,false),true);assert.equal(reducedAssetDetail(1.1,true),true);assert.equal(reducedAssetDetail(1.4,true),false);
});
