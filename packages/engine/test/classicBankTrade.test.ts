import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,bankTradeRatioForPlayer,type GameState,type GameCommand} from '../src/index';

function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);
 if(!result.ok)throw Error(result.reason);
 return result.state;
}

test('bank and occupied ports apply only their own exchange rates',()=>{
 const game=createGame({seed:2401});
 game.phase='playing';game.turnStep='actions';game.structures={};
 const edge=Object.values(game.world.connections).find(e=>e.adjacentTileIds.length===1)!;
 game.ports=[{id:'test-port',connectionId:edge.id,ratio:3}];
 assert.equal(bankTradeRatioForPlayer(game,'p1','wood'),4);
 game.structures[edge.fromNodeId]={id:'port',nodeId:edge.fromNodeId,ownerId:'p2',level:1};
 assert.equal(bankTradeRatioForPlayer(game,'p1','wood'),4);
 assert.equal(bankTradeRatioForPlayer(game,'p2','wood'),3);
 game.ports=[{id:'test-port',connectionId:edge.id,ratio:2,resourceId:'wood'}];
 assert.equal(bankTradeRatioForPlayer(game,'p2','wood'),2);
 assert.equal(bankTradeRatioForPlayer(game,'p2','brick'),4);
 game.structures[edge.fromNodeId]!.ownerId='p1';
 game.players[0]!.resources.wood=4;
 const next=apply(game,{type:'bankTrade',playerId:'p1',give:'wood',receive:'brick',amount:2});
 assert.equal(next.players[0]!.resources.wood,0);
 assert.equal(next.players[0]!.resources.brick,game.players[0]!.resources.brick+2);
 assert.equal(next.bank.wood,game.bank.wood+4);
 assert.equal(next.bank.brick,game.bank.brick-2);
});

test('unaffordable or undersupplied bank trades leave the state unchanged',()=>{
 const game=createGame({seed:2402});
 game.phase='playing';game.turnStep='actions';
 game.players[0]!.resources.wood=3;game.bank.brick=0;
 const before=structuredClone(game);
 assert.equal(dispatch(game,{type:'bankTrade',playerId:'p1',give:'wood',receive:'brick'}).ok,false);
 assert.equal(dispatch(game,{type:'bankTrade',playerId:'p1',give:'wood',receive:'ore',amount:2}).ok,false);
 assert.equal(dispatch(game,{type:'bankTrade',playerId:'p1',give:'wood',receive:'wood'}).ok,false);
 assert.deepEqual(game,before);
});
