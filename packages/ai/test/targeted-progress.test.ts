import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch} from '@hexlands/engine';
import {HeuristicController} from '../src/index';

for(const type of ['espionage','guildDues'] as const){
 test('Cities & Knights AI can resolve '+type,()=>{
  const state=createGame({seed:50002,ruleset:'citiesKnights',players:['A','B','C'].map(name=>({name,controller:'ai'}))});
  state.phase='playing';state.turnStep='actions';state.activePlayerIndex=0;
  const ck=state.citiesKnights!,own=state.players[0]!,opponent=state.players[1]!;
  const deck=type==='espionage'?ck.decks.politics:ck.decks.trade;
  const index=deck.findIndex(c=>c.type===type);
  ck.hands[own.id]!.push(deck.splice(index,1)[0]!);
  if(type==='espionage')ck.hands[opponent.id]!.push(ck.decks.science.shift()!);
  else {opponent.victoryPoints=own.victoryPoints+1;opponent.resources.wood=2;}
  const action=new HeuristicController().chooseAction(state);
  assert.equal(action.type,'playProgress');
  if(action.type!=='playProgress')return;
  assert.equal(action.choices.targetPlayerId,opponent.id);
  assert.ok(dispatch(state,action).ok);
 });
}
