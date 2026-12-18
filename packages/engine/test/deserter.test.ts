import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,knightDestinations,replayCommands,type GameState,type GameCommand} from '../src/index';

function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);
 if(!result.ok)throw Error(result.reason);
 return result.state;
}
for(const active of [true,false])test(`Deserter preserves ${active?'active':'inactive'} knight readiness`,()=>{
 const initial=createGame({seed:12,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,deck=ck.decks.politics;
 const card=deck.splice(deck.findIndex(c=>c.type==='treason'),1)[0]!;
 ck.hands.p1!.push(card);
 const edges=Object.values(initial.world.connections);
 const road=edges.find(e=>e.buildable)!;
 initial.roads[road.id]={connectionId:road.id,ownerId:'p1'};
 const enemyNode=edges.find(e=>e.buildable&&![road.fromNodeId,road.toNodeId].includes(e.fromNodeId))!.fromNodeId;
 ck.knights.enemy={id:'enemy',ownerId:'p2',nodeId:enemyNode,strength:1,active,createdTurn:0};
 let state=apply(initial,{type:'playProgress',playerId:'p1',cardId:card.id,choices:{targetPlayerId:'p2'}});
 state=apply(state,{type:'treasonRemove',playerId:'p2',knightId:'enemy'});
 state=apply(state,{type:'treasonPlace',playerId:'p1',nodeId:road.fromNodeId,strength:1});
 const knight=Object.values(state.citiesKnights!.knights).find(k=>k.ownerId==='p1')!;
 assert.equal(knight.active,active);
 assert.ok(knightDestinations(state,knight).includes(road.toNodeId));
 const result=dispatch(state,{type:'moveKnight',playerId:'p1',knightId:knight.id,nodeId:road.toNodeId});
 assert.equal(result.ok,active);
 assert.deepEqual(replayCommands(initial,state.commandLog).state,state);
});

test('Treason rejects invalid knight strengths without mutating the pending decision',()=>{
 const initial=createGame({seed:12,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,road=Object.values(initial.world.connections).find(e=>e.buildable)!;
 initial.roads[road.id]={connectionId:road.id,ownerId:'p1'};
 ck.decisions.push({kind:'treasonPlace',playerId:'p1',strength:2,active:true,nodes:[road.fromNodeId]});
 const snapshot=structuredClone(initial);
 const invalid={type:'treasonPlace',playerId:'p1',nodeId:road.fromNodeId,strength:-1} as unknown as GameCommand;
 assert.equal(dispatch(initial,invalid).ok,false);
 assert.deepEqual(initial,snapshot);
 assert.equal(dispatch(initial,{type:'treasonPlace',playerId:'p1',nodeId:road.fromNodeId,strength:1}).ok,true);
});
