import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitiesScenario,commandRejectionReason,progressOptions} from '../../../packages/engine/src/index';
import {gameChoices} from './gameChoices';

test('native menu exposes legal espionage and guild dues decisions',()=>{
 const state=createCitiesScenario('Progress cards',123),ck=state.citiesKnights!;
 for(const type of ['espionage','guildDues'] as const){
  const card=Object.values(ck.decks).flat().find(c=>c.type===type)!;
  assert.ok(card);
  for(const deck of Object.values(ck.decks)){const i=deck.indexOf(card);if(i>=0)deck.splice(i,1);}
  ck.hands.p1!.push(card);
 }
 const other=ck.decks.trade.shift()!;ck.hands.p2!.push(other);
 state.players[1]!.victoryPoints=state.players[0]!.victoryPoints+1;
 const options=gameChoices(state,'p1');
 for(const card of ck.hands.p1!.filter(c=>c.type==='espionage'||c.type==='guildDues')){
  const legal=progressOptions(state,'p1',card);
  assert.ok(legal.length,card.type+' fixture must offer a legal play');
  for(const command of legal){
   assert.equal(commandRejectionReason(state,command),undefined);
   assert.ok(options.some(o=>JSON.stringify(o.command)===JSON.stringify(command)),card.type+' missing from menu');
  }
 }
});
