import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,InstancedMesh,Matrix4} from 'three';
import {createGame} from '@hexlands/engine';
import {createSettlementDetails} from '../src/architecture/settlementDetails';

test('settlement yards use deterministic finite instance transforms and dispose cleanly',()=>{
 const state=createGame({seed:42851,ruleset:'classic'});
 const nodes=Object.values(state.world.nodes).filter(n=>n.type==='vertex'&&
  n.adjacentTileIds.some(id=>state.world.tiles[id]?.terrainId==='farmland')).slice(0,6);
 state.structures=Object.fromEntries(nodes.map((n,i)=>[n.id,{id:n.id,nodeId:n.id,ownerId:'p1',level:i%2?1:2}]));
 const scene=new Scene(),details=createSettlementDetails(scene);
 details.sync(state);
 const batches=scene.children as InstancedMesh[];
 assert.ok(batches.length>=20);
 assert.ok(batches.some(mesh=>mesh.count>0));
 const snapshot=()=>batches.map(mesh=>{
  const matrices:number[][]=[];
  for(let i=0;i<mesh.count;i++){const m=new Matrix4();mesh.getMatrixAt(i,m);assert.ok(m.elements.every(Number.isFinite));matrices.push(m.elements);}
  return matrices;
 });
 const first=snapshot();details.sync(state);assert.deepEqual(snapshot(),first);
 details.dispose();assert.equal(scene.children.length,0);
});
