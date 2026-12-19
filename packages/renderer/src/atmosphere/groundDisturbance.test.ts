import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '@hexlands/engine';
import {axialToWorld} from '@hexlands/world';
import {createGroundDisturbance} from './groundDisturbance';

test('ground responses respect terrain, concealment, capacity and motion settings',()=>{
 const {world}=createGame({seed:42851}),scene=new THREE.Scene();
 const tile=Object.values(world.tiles).find(t=>t.terrainId==='forest')!,p=axialToWorld(tile.q,tile.r);
 const effect=createGroundDisturbance(scene,world,()=>0);
 const leaf=scene.children[0] as THREE.InstancedMesh,sand=scene.children[1] as THREE.InstancedMesh;
 effect.emit(p.x,p.y,1,0,0,new Set([tile.id]));effect.update(.1,0,1,true);
 assert.equal(leaf.count,0);assert.equal(sand.count,0);
 for(let i=0;i<100;i++)effect.emit(p.x+(i%2)*.08,p.y,1,0,i*.1,new Set());
 effect.update(9.95,0,1,true);assert.ok(leaf.count>0&&leaf.count<=48);
 effect.update(10,0,1,false);assert.equal(leaf.count,0);assert.equal(sand.count,0);
 effect.dispose();assert.equal(scene.children.length,0);
});
