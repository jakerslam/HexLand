import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,progressOptions,replayCommands} from '../src/index';

test('progress cards with no applicable benefit can still be played and returned to their decks',()=>{
 for(const type of ['irrigation','mining','encouragement','sabotage','wedding'] as const){
  const initial=createGame({seed:73,ruleset:'citiesKnights'});
  initial.phase='playing';initial.turnStep='actions';
  initial.players[0]!.victoryPoints=3;
  const ck=initial.citiesKnights!;
  const deck=Object.values(ck.decks).find(cards=>cards.some(card=>card.type===type))!;
  const card=deck.splice(deck.findIndex(card=>card.type===type),1)[0]!;
  ck.hands.p1!.push(card);
  const [command]=progressOptions(initial,'p1',card);
  assert.ok(command,`No legal play for ${type}`);
  const result=dispatch(initial,command);
  assert.ok(result.ok,result.ok?'':result.reason);
  assert.equal(result.state.citiesKnights!.hands.p1!.length,0);
  assert.equal(result.state.citiesKnights!.decks[card.track].at(-1)?.id,card.id);
  assert.equal(result.state.citiesKnights!.decisions.length,0);
  assert.deepEqual(result.state.players.map(p=>p.resources),initial.players.map(p=>p.resources));
  assert.deepEqual(replayCommands(initial,result.state.commandLog).state,result.state);
 }
});
