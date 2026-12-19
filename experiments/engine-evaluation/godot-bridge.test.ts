import test from 'node:test';
import assert from 'node:assert/strict';
import {makeInteractiveFixture} from './src/fixture';
import {legalActions} from '../../packages/engine/src/index';
const base=process.env.HEX_GODOT_URL??'http://127.0.0.1:47932';
async function post(path:string,body:unknown){
 const res=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 return {status:res.status,data:await res.json() as any};
}
test('seeded scenes and authoritative construction bridge',async()=>{
 for(const [seed,radius,count] of [[42851,2,19],[92117,3,37],[42851,4,61],[92117,8,217]]){
  const {status,data}=await post('/api/session',{seed,radius});
  assert.equal(status,200);assert.equal(data.scene.tiles.length,count);
  assert.equal(data.scene.seed,seed);assert.ok(data.scene.vegetation.length);
  assert.ok(data.nodes.length);assert.ok(data.edges.length);
 }
 const seed=42851,radius=3;
 const {data:session}=await post('/api/session',{seed,radius});
 const state=makeInteractiveFixture(radius,seed),actions=legalActions(state);
 const bad=await post('/api/command',{id:session.id,command:{type:'buildRoad',playerId:'p2',connectionId:'invalid'}});
 assert.equal(bad.status,400);
 const action=actions.find(a=>a.type==='upgrade');
 assert.ok(action);
 const result=await post('/api/command',{id:session.id,command:action});
 assert.equal(result.status,200);
 assert.equal(result.data.structures.find((s:any)=>s.nodeId===('nodeId' in action?action.nodeId:''))?.level,2);
});
