import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRoofSurface} from './roofSurface';

test('roof surface enhances only named roofs and shares smoothly changing wetness',()=>{
 const surface=createRoofSurface(),roof=new THREE.MeshStandardMaterial(),wall=new THREE.MeshStandardMaterial();
 roof.name='HexLand_Owner_Roof';
 const group=new THREE.Group();
 group.add(new THREE.Mesh(new THREE.BoxGeometry(),roof),new THREE.Mesh(new THREE.BoxGeometry(),wall));
 const wallCompile=wall.onBeforeCompile;
 surface.apply(group);
 const compile=roof.onBeforeCompile;
 surface.apply(group);assert.equal(roof.onBeforeCompile,compile);assert.equal(wall.onBeforeCompile,wallCompile);
 const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>'} as unknown as Parameters<typeof compile>[0];
 compile(shader,{} as THREE.WebGLRenderer);
 assert.match(shader.fragmentShader,/roofWetness/);assert.match(shader.fragmentShader,/fwidth/);
 const wetness=shader.uniforms.roofWetness!;
 surface.update(1,1);assert.ok(wetness.value>0&&wetness.value<1);
 const previous=wetness.value;surface.update(0,1);assert.ok(wetness.value<previous);
 group.children.forEach(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});roof.dispose();wall.dispose();
});
