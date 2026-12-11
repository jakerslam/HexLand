import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,currentPlayer,legalActions} from '@hexlands/engine';
import {generateWorld} from '@hexlands/world';
import {playAiTurn} from '@hexlands/ai';

test('standard map has exact shared flat-top geometry',()=>{
 const world=generateWorld(42851,2),tiles=Object.values(world.tiles),vertices=Object.values(world.nodes).filter(n=>n.type==='vertex'),perimeter=Object.values(world.connections).filter(c=>c.kind==='perimeter'),interior=Object.values(world.connections).filter(c=>c.kind==='interior');
 assert.equal(tiles.length,19);assert.equal(vertices.length,54);assert.equal(perimeter.length,72);assert.equal(interior.length,114);
 const vertexIncidence=vertices.reduce((counts,n)=>{counts[n.adjacentTileIds.length]=(counts[n.adjacentTileIds.length]??0)+1;return counts;},{} as Record<number,number>);
 assert.deepEqual(vertexIncidence,{1:18,2:12,3:24});
 assert.deepEqual(perimeter.reduce((counts,c)=>{counts[c.adjacentTileIds.length]=(counts[c.adjacentTileIds.length]??0)+1;return counts;},{} as Record<number,number>),{1:30,2:42});
 assert.ok(interior.every(c=>c.adjacentTileIds.length===1));
 for(const c of [...perimeter,...interior]){const a=world.nodes[c.fromNodeId],b=world.nodes[c.toNodeId];assert.ok(Number.isFinite(a.x)&&Number.isFinite(b.x));assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>0);}
});

test('opening setup gives every player two legal villages and connected roads',()=>{
 const players=Array.from({length:4},(_,i)=>({name:`P${i}`,controller:'ai' as const}));let state=createGame({seed:71,players});
 assert.equal(state.phase,'setup');assert.equal(Object.keys(state.structures).length,0);
 let actions=0;while(state.phase==='setup'&&actions++<32)state=playAiTurn(state,2);
 assert.equal(state.phase,'playing');assert.equal(Object.keys(state.structures).length,8);assert.equal(Object.keys(state.roads).length,8);
 for(const p of state.players){assert.equal(Object.values(state.structures).filter(s=>s.ownerId===p.id).length,2);assert.equal(Object.values(state.roads).filter(r=>r.ownerId===p.id).length,2);assert.ok(Object.values(p.resources).some(n=>n>0));}
 assert.equal(state.round,1);assert.equal(currentPlayer(state).id,'p1');assert.ok(legalActions(state).some(a=>a.type==='endTurn'));
});

test('setup enforces distance and settlement-to-road placement',()=>{
 const state=createGame({seed:9,players:[{name:'Human',controller:'human'},{name:'AI',controller:'ai'}]}),player=currentPlayer(state),settlement=legalActions(state).find(a=>a.type==='buildSettlement');assert.ok(settlement&&settlement.type==='buildSettlement');
 const place=dispatch(state,settlement);assert.equal(place.ok,true);if(!place.ok)return;
 const premature=dispatch(place.state,{type:'buildSettlement',playerId:player.id,nodeId:Object.values(place.state.world.nodes).find(n=>n.buildable&&!place.state.structures[n.id])!.id});assert.equal(premature.ok,false);
 assert.ok(legalActions(place.state).some(a=>a.type==='buildRoad'));
});
