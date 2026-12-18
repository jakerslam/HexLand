import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,replayCommands,type GameState,type GameCommand} from '../src/index';

function apply(s:GameState,c:GameCommand){
 const result=dispatch(s,c);if(!result.ok)throw Error(result.reason);return result.state;
}
test('Commercial Harbor permits later offers once per opponent and preserves resources on refusal',()=>{
 const initial=createGame({seed:12,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,deck=ck.decks.trade;
 const card=deck.splice(deck.findIndex(c=>c.type==='commercialHarbor'),1)[0]!;
 ck.hands.p1!.push(card);ck.commodities.p2!.paper=1;ck.commodityBank.paper--;
 initial.players[0]!.resources.wood=2;initial.players[0]!.resources.brick=1;
 let state=apply(initial,{type:'playProgress',playerId:'p1',cardId:card.id,choices:{}});
 assert.equal(state.citiesKnights!.decisions.length,0);
 state=apply(state,{type:'harborOffer',playerId:'p1',targetPlayerId:'p2',resource:'wood'});
 assert.equal(state.citiesKnights!.decisions[0]?.kind,'harbor');
 assert.equal(dispatch(state,{type:'harborGoods',playerId:'p1',commodity:'paper'}).ok,false);
 state=apply(state,{type:'harborGoods',playerId:'p2',commodity:'paper'});
 assert.equal(state.players[0]!.resources.wood,1);
 assert.equal(state.citiesKnights!.commodities.p1!.paper,1);
 assert.equal(dispatch(state,{type:'harborOffer',playerId:'p1',targetPlayerId:'p2',resource:'brick'}).ok,false);
 state=apply(state,{type:'harborOffer',playerId:'p1',targetPlayerId:'p3',resource:'brick'});
 assert.equal(state.citiesKnights!.decisions.length,0);
 assert.equal(state.players[0]!.resources.brick,1);
 assert.equal(dispatch(state,{type:'harborOffer',playerId:'p1',targetPlayerId:'p3',resource:'wood'}).ok,false);
 assert.deepEqual(replayCommands(initial,state.commandLog).state,state);
 state.turnCount++;
 assert.equal(dispatch(state,{type:'harborOffer',playerId:'p1',targetPlayerId:'p2',resource:'wood'}).ok,false);
});
