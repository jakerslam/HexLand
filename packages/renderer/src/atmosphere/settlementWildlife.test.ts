import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {createSettlementWildlife} from './settlementWildlife';

test('wildlife is bounded, respects concealment and releases its scene objects',()=>{
 const game=createGame({seed:42851}),hidden=new Set(Object.keys(game.world.tiles));
 const wildlife=createSettlementWildlife(game.world,hidden,game.structures,game.roads);
 assert.equal(wildlife.group.children.reduce((n,c)=>n+('count' in c?Number(c.count):0),0),0);
 wildlife.setHidden(new Set(),game.structures,game.roads);
 wildlife.update(2,true);wildlife.update(3,false);
 assert.equal(wildlife.group.children.length,2);
 wildlife.dispose();assert.equal(wildlife.group.children.length,0);
});

test('wildlife shares joint attributes and stable per-instance animation phases',()=>{
 const game=createGame({seed:42851}),wildlife=createSettlementWildlife(game.world,new Set(),game.structures,game.roads);
 for(const child of wildlife.group.children){
  const mesh=child as import('three').InstancedMesh;
  const joints=mesh.geometry.getAttribute('joint'),phases=mesh.geometry.getAttribute('animalPhase');
  assert.equal(joints.count,mesh.geometry.getAttribute('position').count);
  assert.equal(phases.count,mesh.count);
  const codes=new Set(Array.from({length:joints.count},(_,i)=>joints.getW(i)));
  assert.ok(codes.has(0)&&codes.has(1)&&codes.has(2)&&codes.has(3));
 }
 wildlife.dispose();
});
