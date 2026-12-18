import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,type GameCommand} from '../src/index';

test('an opponent interrupting a closed road does not make it open for Diplomacy',()=>{
 const state=createGame({seed:12,ruleset:'citiesKnights'});
 state.phase='playing';state.turnStep='actions';
 const ck=state.citiesKnights!,deck=ck.decks.politics;
 const card=deck.splice(deck.findIndex(c=>c.type==='diplomacy'),1)[0]!;
 ck.hands.p1!.push(card);
 const edges=Object.values(state.world.connections);
 const first=edges.find(e=>e.buildable)!;
 const second=edges.find(e=>e.buildable&&e.id!==first.id&&[e.fromNodeId,e.toNodeId].includes(first.toNodeId))!;
 const last=second.fromNodeId===first.toNodeId?second.toNodeId:second.fromNodeId;
 for(const edge of [first,second])state.roads[edge.id]={id:'r:'+edge.id,connectionId:edge.id,ownerId:'p1'};
 state.structures[first.fromNodeId]={id:'a',nodeId:first.fromNodeId,ownerId:'p1',level:1};
 state.structures[last]={id:'b',nodeId:last,ownerId:'p1',level:1};
 state.structures[first.toNodeId]={id:'c',nodeId:first.toNodeId,ownerId:'p2',level:1};
 const command:GameCommand={type:'playProgress',playerId:'p1',cardId:card.id,choices:{connectionIds:[first.id]}};
 assert.match(commandRejectionReason(state,command)!,/open road/);
 assert.equal(dispatch(state,command).ok,false);
 delete state.structures[first.toNodeId];delete state.structures[last];
 const open:GameCommand={...command,choices:{connectionIds:[second.id]}};
 assert.equal(dispatch(state,open).ok,true);
});
