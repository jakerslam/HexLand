import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '@hexlands/engine';
import {createProductionFeedback} from './productionFeedback';

test('production accents are delayed, bounded, concealed and disposable',()=>{
 const {world}=createGame({seed:410}),tileId=Object.keys(world.tiles)[0]!;
 const scene=new THREE.Scene(),feedback=createProductionFeedback(scene,world,()=>0);
 const mesh=scene.children[0] as THREE.InstancedMesh;
 const events=Array.from({length:50},(_,id)=>({id,tileId,resource:'wheat',delayMs:100}));
 feedback.update(events,null,1000,true);assert.equal(mesh.count,0);
 feedback.update(events,null,1500,true);assert.equal(mesh.count,120);
 feedback.update(events,new Set([tileId]),1500,true);assert.equal(mesh.count,0);
 feedback.update(events,null,1500,false);assert.equal(mesh.count,0);
 feedback.update([...events],null,3000,true);assert.equal(mesh.count,0);
 feedback.update([],null,3100,true);
 feedback.update([{id:100,tileId:'missing',resource:'wood',delayMs:0}],null,3200,true);
 assert.equal(mesh.count,0);
 feedback.dispose();assert.equal(scene.children.length,0);
});
