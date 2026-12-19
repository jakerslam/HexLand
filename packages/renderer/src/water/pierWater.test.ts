import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '@hexlands/engine';
import {createPierWater} from './pierWater';

test('pier water follows visible ports and releases its shared resources',()=>{
 const game=createGame({seed:42851,ruleset:'seafarers'}),scene=new THREE.Scene(),water=createPierWater(scene,game.world);
 const mesh=scene.children[0] as THREE.InstancedMesh;
 const hidden=new Set(Object.keys(game.world.tiles));
 water.sync(game.ports,hidden);assert.equal(mesh.count,0);
 water.sync(game.ports,new Set());assert.ok(mesh.count>0&&mesh.count<=32);
 water.update(4,1,()=>.02);
 const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);
 assert.ok(Math.abs(matrix.elements[14]!-(-.142))<1e-5);
 water.dispose();assert.equal(scene.children.length,0);
});
