import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitiesScenario,createGame,commandRejectionReason,progressOptions} from '../../../packages/engine/src/index';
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

test('Cities & Knights discard includes resources and commodities',()=>{
 const state=createCitiesScenario('Progress cards',123);
 state.phase='playing';state.turnStep='discard';state.pendingDiscards={p1:4};
 state.players[0]!.resources={...state.players[0]!.resources,wood:2,brick:0,ore:0,wheat:0,wool:0};
 state.citiesKnights!.commodities.p1={paper:2,cloth:1,coin:0};
 const options=gameChoices(state,'p1').filter(c=>c.command.type==='discardGoods');
 assert.ok(options.length);
 assert.ok(options.some(c=>c.command.type==='discardGoods'&&(c.command.goods.paper??0)>0));
 for(const {command} of options)assert.equal(commandRejectionReason(state,command),undefined);
 assert.equal(commandRejectionReason(state,{type:'discardGoods',playerId:'p1',goods:{wood:1,paper:2,cloth:1}}),undefined);
});

test('wagon ballots expose only the deciding seat and legal bids and locations',()=>{
 const state=createGame({ruleset:'tradersBarbarians',tradersScenario:'merchantTrains',seed:123});
 state.phase='playing';state.turnStep='actions';
 const trains=state.merchantTrains!;
 trains.ballot={activeId:'p1',votes:[]};
 state.players[0]!.resources.wheat=2;
 assert.equal(gameChoices(state,'p2').length,0);
 const bids=gameChoices(state,'p1');
 assert.ok(bids.some(c=>c.command.type==='voteWagon'&&c.command.wheat===2));
 for(const {command} of bids)assert.equal(commandRejectionReason(state,command),undefined);
 trains.ballot={activeId:'p1',votes:[],chooserId:'p1'};
 const placements=gameChoices(state,'p1');
 assert.ok(placements.length);
 for(const {command} of placements){
  assert.equal(command.type,'placeWagon');
  assert.equal(commandRejectionReason(state,command),undefined);
 }
});
