import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTerrainWetness} from './terrainWetness';

test('ground dampness builds and dries gradually and chains existing material hooks',()=>{
 const wet=createTerrainWetness(),material=new THREE.MeshStandardMaterial();
 let called=0;material.onBeforeCompile=()=>{called++;};
 wet.apply(material);const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <metalnessmap_fragment>'} as unknown as Parameters<THREE.Material['onBeforeCompile']>[0];
 material.onBeforeCompile(shader,{} as THREE.WebGLRenderer);assert.equal(called,1);
 assert.match(shader.vertexShader,/hexWetPosition/);assert.match(shader.fragmentShader,/roughnessFactor=mix/);
 const texture=shader.uniforms.hexWetMap!.value as THREE.DataTexture,data=texture.image.data as Uint8Array;
 const source=new Uint8Array(24*24*4);source[0]=255;
 const rain=new THREE.DataTexture(source,24,24);
 wet.update({texture:rain,bounds:new THREE.Vector4(1,2,3,4)},1);
 assert.ok(data[0]!>0&&data[0]!<255);assert.equal(data[4],0);
 const before=data[0]!;wet.update(null,1);assert.ok(data[0]!<before);
 wet.dispose();rain.dispose();material.dispose();
});
