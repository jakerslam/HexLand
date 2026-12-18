import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '@hexlands/engine';
import {createSettlementActivity} from './settlementActivity';

test('settlement activity batches bounded residents without modifying game state',()=>{
 const state=createGame({seed:18}),nodes=Object.values(state.world.nodes).filter(n=>n.buildable).slice(0,20);
 for(const node of nodes)state.structures[node.id]={id:node.id,nodeId:node.id,ownerId:state.players[0]!.id,level:2};
 const before=structuredClone(state),scene=new THREE.Scene(),activity=createSettlementActivity(scene);
 activity.update(state,1,0,0,2,'high');
 const meshes=scene.children as THREE.InstancedMesh[];
 assert.equal(meshes.length,2);assert.ok(meshes.every(m=>m instanceof THREE.InstancedMesh&&m.count===12));
 activity.update(state,2,0,0,.2,'low');assert.deepEqual(state,before);
 activity.dispose();assert.equal(scene.children.length,0);
});
