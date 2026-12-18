import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,bankTradeRatioForPlayer,replayCommands,type GameState,type GameCommand} from '../src/index';

function apply(s:GameState,c:GameCommand){
 const result=dispatch(s,c);if(!result.ok)throw Error(result.reason);return result.state;
}
test('multiple Merchant Fleet cards retain each named good for the turn',()=>{
 const initial=createGame({seed:12,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,deck=ck.decks.trade;
 ck.commodities.p1!.paper=2;ck.commodityBank.paper-=2;
 const cards=deck.filter(c=>c.type==='merchantFleet');
 ck.decks.trade=deck.filter(c=>c.type!=='merchantFleet');ck.hands.p1!.push(...cards);
 let state=apply(initial,{type:'playProgress',playerId:'p1',cardId:cards[0]!.id,choices:{good:'wood'}});
 state=apply(state,{type:'playProgress',playerId:'p1',cardId:cards[1]!.id,choices:{good:'paper'}});
 assert.equal(bankTradeRatioForPlayer(state,'p1','wood'),2);
 assert.equal(dispatch(state,{type:'bankTradeGoods',playerId:'p1',give:'paper',receive:'paper'}).ok,false);
 state=apply(state,{type:'bankTradeGoods',playerId:'p1',give:'paper',receive:'ore'});
 assert.equal(state.citiesKnights!.commodities.p1!.paper,0);
 assert.deepEqual(replayCommands(initial,state.commandLog).state,state);
 state.turnCount++;
 assert.notEqual(bankTradeRatioForPlayer(state,'p1','wood'),2);
});
