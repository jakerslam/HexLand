import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameState,type GameCommand} from '../src/index';

function apply(s:GameState,c:GameCommand){
 const result=dispatch(s,c);if(!result.ok)throw Error(result.reason);return result.state;
}

test('Trade Monopoly takes at most one named commodity per opponent and preserves the bank',()=>{
 const initial=createGame({seed:91,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,deck=ck.decks.trade;
 const card=deck.splice(deck.findIndex(c=>c.type==='tradeMonopoly'),1)[0]!;
 ck.hands.p1!.push(card);
 ck.commodities.p1!.paper=0;ck.commodities.p2!.paper=3;ck.commodities.p3!.paper=1;
 ck.commodityBank.paper=14;
 const command={type:'playProgress' as const,playerId:'p1',cardId:card.id};
 const before=structuredClone(initial);
 assert.equal(dispatch(initial,{...command,choices:{good:'wood'}}).ok,false);
 assert.deepEqual(initial,before);
 const next=apply(initial,{...command,choices:{good:'paper'}});
 assert.deepEqual(['p1','p2','p3'].map(p=>next.citiesKnights!.commodities[p]!.paper),[2,2,0]);
 assert.deepEqual(next.citiesKnights!.commodityBank,before.citiesKnights!.commodityBank);
 assert.equal(next.citiesKnights!.decks.trade.at(-1)?.id,card.id);
});

test('an unknown opposing hand does not prevent playing Trade Monopoly',()=>{
 const initial=createGame({seed:92,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,deck=ck.decks.trade;
 const card=deck.splice(deck.findIndex(c=>c.type==='tradeMonopoly'),1)[0]!;
 ck.hands.p1!.push(card);
 const next=apply(initial,{type:'playProgress',playerId:'p1',cardId:card.id,choices:{good:'coin'}});
 assert.equal(next.citiesKnights!.decks.trade.at(-1)?.id,card.id);
});
