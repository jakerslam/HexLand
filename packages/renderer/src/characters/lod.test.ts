import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {registerCharacterLods,applyCharacterLod} from './lod';

test('character LODs share attributes and switch back to the original geometry',async()=>{
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,1,1,0],3));
 geometry.setIndex([0,1,2,1,3,2]);
 const mesh=new THREE.Mesh(geometry),scene=new THREE.Group();scene.add(mesh);
 const index=Buffer.alloc(12);[0,1,2].forEach((n,i)=>index.writeUInt32LE(n,i*4));
 const previous=globalThis.fetch;
 globalThis.fetch=async()=>new Response(JSON.stringify({'1':{'0:0':index.toString('base64')},'2':{}}));
 try{
  await registerCharacterLods({scene,parser:{associations:new Map([[mesh,{meshes:0,primitives:0}]])}} as unknown as GLTF,'/assets/robbers/robber.glb');
  const copy=mesh.clone(),root=new THREE.Group();root.add(copy);
  applyCharacterLod(root,1);assert.equal(copy.geometry.index?.count,3);
  assert.equal(copy.geometry.getAttribute('position'),geometry.getAttribute('position'));
  applyCharacterLod(root,2);assert.equal(copy.geometry,geometry);
  applyCharacterLod(root,0);assert.equal(copy.geometry,geometry);
 }finally{globalThis.fetch=previous;geometry.dispose();}
});
