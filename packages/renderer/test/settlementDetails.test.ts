import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '@hexlands/engine';
import {createSettlementDetails} from '../src/architecture/settlementDetails';

test('settlement details are deterministic presentation instances and dispose cleanly',()=>{
 const game=createGame({seed:42851});
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.buildable)!;
 game.structures[node.id]={id:'test',nodeId:node.id,ownerId:game.players[0]!.id,level:2};
 const before=JSON.stringify(game),scene=new THREE.Scene(),details=createSettlementDetails(scene);
 details.sync(game);
 const meshes=scene.children.filter((o):o is THREE.InstancedMesh=>o instanceof THREE.InstancedMesh);
 assert.equal(meshes.length,9);
 assert.ok(meshes.every(mesh=>Number.isFinite(mesh.geometry.getAttribute('position').count)));
 assert.ok(meshes[0]!.count>0);
 const matrices=meshes.map(m=>Array.from(m.instanceMatrix.array));
 details.sync(game);
 assert.deepEqual(meshes.map(m=>Array.from(m.instanceMatrix.array)),matrices);
 assert.equal(JSON.stringify(game),before);
 details.dispose();assert.equal(scene.children.length,0);
});

import {createMeadowWildlife} from '../src/atmosphere/meadowWildlife';
import {createButterflies} from '../src/atmosphere/butterflies';

test('wildlife batches handle concealment, reduced motion and disposal',()=>{
 const game=createGame({seed:42851}),scene=new THREE.Scene();
 const rabbits=createMeadowWildlife(game.world,new Set()),butterflies=createButterflies(game.world,new Set());
 scene.add(rabbits.mesh,butterflies.mesh);
 const hidden=new Set(Object.keys(game.world.tiles));
 rabbits.setHidden(hidden);butterflies.setHidden(hidden);
 rabbits.update(1,false);butterflies.update(1,1,false);
 for(const mesh of [rabbits.mesh,butterflies.mesh]){
  const matrix=new THREE.Matrix4();
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);
   assert.ok(Math.abs(matrix.elements[0]!)===0);
  }
 }
 rabbits.dispose();butterflies.dispose();assert.equal(scene.children.length,0);
});
