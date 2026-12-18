import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameCommand,type GameState} from '../src/index';

function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);
 if(!result.ok)throw new Error(result.reason);
 return result.state;
}

test('an off-turn trade response cannot declare victory for the responding player',()=>{
 const state=createGame({seed:42851});
 state.phase='playing';state.turnStep='actions';
 state.players[0]!.resources.wood=1;state.bank.wood--;
 state.players[1]!.resources.brick=1;state.bank.brick--;
 // A player may have reached the threshold outside their own turn.
 state.players[1]!.victoryPoints=10;
 const offered=apply(state,{type:'offerTrade',playerId:'p1',toPlayerId:'p2',give:{wood:1},receive:{brick:1}});
 const accepted=apply(offered,{type:'respondTrade',playerId:'p2',response:'accept'});
 assert.equal(accepted.phase,'playing');
 assert.equal(accepted.winnerId,undefined);
 const next=apply(accepted,{type:'endTurn',playerId:'p1'});
 assert.equal(next.phase,'finished');
 assert.equal(next.winnerId,'p2');
});
