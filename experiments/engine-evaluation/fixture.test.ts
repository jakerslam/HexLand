import test from 'node:test';
import {dispatch,legalActions} from '../../packages/engine/src/index';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {makeFixture,makeInteractiveFixture,portableScene,ASSETS} from './src/fixture';

test('fixture is deterministic and supports all board sizes',()=>{
 for(const [radius,count] of [[2,19],[3,37],[4,61],[8,217]]){
  const a=makeFixture(radius),b=makeFixture(radius);
  assert.equal(Object.keys(a.world.tiles).length,count);
  assert.deepEqual(a.structures,b.structures);
  assert.deepEqual(a.roads,b.roads);
  assert.deepEqual(a.world.tiles,b.world.tiles);
 }
});
test('portable scene has valid triangle indices and references',()=>{
 const scene=portableScene(2);
 const tileIds=new Set(scene.tiles.map(t=>t.id));
 for(const mesh of scene.meshes){
  assert.ok(tileIds.has(mesh.tileId));
  for(const tri of mesh.triangles) for(const i of tri) assert.ok(i>=0&&i<mesh.vertices.length);
  for(const v of mesh.vertices) assert.ok(v.every(Number.isFinite));
 }
 for(const s of scene.structures) assert.ok(s.asset in ASSETS);
});
test('portable source models are present',()=>{
 for(const path of Object.values(ASSETS)) assert.ok(existsSync(resolve('apps/web/public',path.slice(1))),path);
});

test('interactive fixture dispatches each supported construction action',()=>{
 const state=makeInteractiveFixture();
 const actions=legalActions(state);
 for(const type of ['buildRoad','buildSettlement','upgrade'] as const){
  const command=actions.find(a=>a.type===type);
  assert.ok(command,type);
  const result=dispatch(state,command);
  assert.ok(result.ok,type);
  assert.notEqual(result.state,state);
 }
});
