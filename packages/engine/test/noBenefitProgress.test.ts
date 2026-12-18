import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,progressOptions} from '../src/index';

test('progress cards with a publicly known lack of effect cannot be played',()=>{
 for(const type of ['irrigation','mining','encouragement','sabotage','wedding'] as const){
  const initial=createGame({seed:73,ruleset:'citiesKnights'});
  initial.phase='playing';initial.turnStep='actions';
  initial.players[0]!.victoryPoints=3;
  const ck=initial.citiesKnights!;
  const deck=Object.values(ck.decks).find(cards=>cards.some(card=>card.type===type))!;
  const card=deck.splice(deck.findIndex(card=>card.type===type),1)[0]!;
  ck.hands.p1!.push(card);
  const before=structuredClone(initial);
  assert.deepEqual(progressOptions(initial,'p1',card),[],type);
  const result=dispatch(initial,{type:'playProgress',playerId:'p1',cardId:card.id,choices:{}});
  assert.equal(result.ok,false,type);
  assert.deepEqual(initial,before,type);
 }
});
