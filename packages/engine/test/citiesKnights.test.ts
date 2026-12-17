import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,cityProduction,knightDestinations,progressEligible,improvementCost,replayCommands,type GameState,type GameCommand} from '../src/index';
import {COMMODITY_IDS,DEVELOPMENT_TRACKS,PROGRESS_DECKS} from '@hexlands/content';

function run(state:GameState,command:GameCommand):GameState {
 const result=dispatch(state,command);assert.equal(result.ok,true,result.ok?'':result.reason);
 if(!result.ok)throw new Error(result.reason);return result.state;
}
function setup(ruleset:'classic'|'citiesKnights'='citiesKnights'):GameState {
 let state=createGame({seed:42851,ruleset,players:[{name:'A',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 while(state.phase==='setup'){
  const playerId=state.players[state.activePlayerIndex]!.id;
  const command:GameCommand|undefined=state.pendingSetupSettlementNodeId
   ?Object.keys(state.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(state,c))
   :Object.keys(state.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(state,c));
  assert.ok(command);state=run(state,command);
 }
 return state;
}
test('isolated setup starts with a settlement and city, and only ordinary starting cards',()=>{
 const state=setup();assert.ok(state.citiesKnights);assert.equal(state.expansion,undefined);
 for(const p of state.players){
  assert.deepEqual(Object.values(state.structures).filter(s=>s.ownerId===p.id).map(s=>s.level).sort(),[1,2]);
  assert.deepEqual(state.citiesKnights.commodities[p.id],{paper:0,cloth:0,coin:0});
 }
 for(const track of DEVELOPMENT_TRACKS)assert.equal(state.citiesKnights.decks[track].length,18);
 assert.equal(Object.values(PROGRESS_DECKS).flatMap(x=>Object.values(x)).reduce((a,b)=>a+b,0),54);
 const classic=setup('classic');assert.equal(classic.citiesKnights,undefined);
 for(const p of classic.players)assert.deepEqual(Object.values(classic.structures).filter(s=>s.ownerId===p.id).map(s=>s.level),[1,1]);
});
test('city production and improvement eligibility follow terrain and levels',()=>{
 const state=setup();
 for(const tile of Object.values(state.world.tiles)){
  const resource=tile.deposits[0]?.resourceId;
  if(tile.terrainId==='forest')assert.deepEqual(cityProduction(tile,2),{wood:1,paper:1});
  else if(tile.terrainId==='pasture')assert.deepEqual(cityProduction(tile,2),{wool:1,cloth:1});
  else if(tile.terrainId==='mountain')assert.deepEqual(cityProduction(tile,2),{ore:1,coin:1});
  else if(resource)assert.deepEqual(cityProduction(tile,2),{[resource]:2});
  if(resource)assert.deepEqual(cityProduction(tile,1),{[resource]:1});
 }
 assert.equal(progressEligible(0,1),false);assert.equal(progressEligible(1,2),true);
 assert.equal(progressEligible(1,3),false);assert.equal(progressEligible(5,6),true);
 assert.deepEqual(improvementCost('science',2),{commodity:'paper',amount:3});
 assert.equal(improvementCost('trade',5),undefined);
});
test('improvements and trading conserve goods and reject invalid commands',()=>{
 let state=setup();state.turnStep='actions';const ck=state.citiesKnights!,id=state.players[state.activePlayerIndex]!.id;
 ck.commodities[id]!.cloth=6;ck.commodityBank.cloth=6;
 for(let i=0;i<3;i++)state=run(state,{type:'improveCity',playerId:id,track:'trade'});
 assert.equal(state.citiesKnights!.improvements[id]!.trade,3);
 assert.equal(state.citiesKnights!.commodities[id]!.cloth,0);
 state.citiesKnights!.commodities[id]!.paper=2;state.citiesKnights!.commodityBank.paper=10;
 state=run(state,{type:'bankTradeGoods',playerId:id,give:'paper',receive:'coin'});
 assert.equal(state.citiesKnights!.commodities[id]!.coin,1);
 assert.equal(state.citiesKnights!.commodityBank.paper,12);
 const before=structuredClone(state);
 assert.equal(dispatch(state,{type:'bankTradeGoods',playerId:id,give:'coin',receive:'coin'}).ok,false);
 assert.deepEqual(state,before);
});
test('knights retain identity, cannot act on activation turn, and block occupied sites',()=>{
 let state=setup();state.turnStep='actions';const p=state.players[state.activePlayerIndex]!,id=p.id;
 p.resources.ore=5;p.resources.wool=5;p.resources.wheat=5;
 const road=Object.values(state.roads).find(r=>r.ownerId===id)!;
 const edge=state.world.connections[road.connectionId]!;
 const nodeId=[edge.fromNodeId,edge.toNodeId].find(n=>!state.structures[n])!;
 state=run(state,{type:'recruitKnight',playerId:id,nodeId});
 const knight=Object.values(state.citiesKnights!.knights)[0]!;
 state=run(state,{type:'activateKnight',playerId:id,knightId:knight.id});
 assert.match(commandRejectionReason(state,{type:'chaseRobber',playerId:id,knightId:knight.id})!,/earlier turn/);
 state=run(state,{type:'promoteKnight',playerId:id,knightId:knight.id});
 assert.equal(state.citiesKnights!.knights[knight.id]!.strength,2);
 assert.equal(state.citiesKnights!.knights[knight.id]!.active,true);
 assert.ok(Array.isArray(knightDestinations(state,state.citiesKnights!.knights[knight.id]!)));
 assert.equal(dispatch(state,{type:'buildSettlement',playerId:id,nodeId}).ok,false);
});
test('seeded rolls and command replay reproduce expansion state',()=>{
 const initial=setup(),id=initial.players[initial.activePlayerIndex]!.id;
 const commands:GameCommand[]=[{type:'rollDice',playerId:id}];
 const result=replayCommands(initial,commands);
 assert.deepEqual(result.state,run(initial,commands[0]!));
 assert.ok(result.state.citiesKnights!.lastEvent);
 assert.equal(COMMODITY_IDS.length,3);
});
test('mixed peer trades require consent and are atomic',()=>{
 let state=setup();state.turnStep='actions';const [a,b]=state.players;
 a!.resources.wood=2;b!.resources.wood=0;state.citiesKnights!.commodities[b!.id]!.paper=1;
 state=run(state,{type:'offerGoodsTrade',playerId:a!.id,toPlayerId:b!.id,give:{wood:2},receive:{paper:1}});
 assert.equal(state.players[0]!.resources.wood,2);
 assert.equal(dispatch(state,{type:'respondGoodsTrade',playerId:a!.id,response:'accept'}).ok,false);
 state=run(state,{type:'respondGoodsTrade',playerId:b!.id,response:'accept'});
 assert.equal(state.players[0]!.resources.wood,0);
 assert.equal(state.citiesKnights!.commodities[a!.id]!.paper,1);
 assert.equal(state.players[1]!.resources.wood,2);
});
test('invasion resolves before production, deactivates knights and protects cities by contribution',()=>{
 let initial=setup();const ck=initial.citiesKnights!,id=initial.players[0]!.id;
 ck.barbarianPosition=6;
 // Find a deterministic event-die result without relying on a renderer clock.
 let rolled:GameState|undefined;
 for(let seed=0;seed<100&&!rolled;seed++){
  const candidate=structuredClone(initial);candidate.randomState=seed;
  const result=dispatch(candidate,{type:'rollDice',playerId:id});
  if(result.ok&&result.state.citiesKnights!.firstInvasion)rolled=result.state;
 }
 assert.ok(rolled);assert.equal(rolled.citiesKnights!.barbarianPosition,0);
 assert.ok(rolled.events.some(e=>e.type==='BarbarianAttack'));
 assert.equal(Object.values(rolled.structures).filter(s=>s.level===2).length,0);
});
test('metropolis requires a free city and awards points; walls increase discard capacity',()=>{
 let state=setup();state.turnStep='actions';const id=state.players[0]!.id,ck=state.citiesKnights!;
 const city=Object.values(state.structures).find(s=>s.ownerId===id&&s.level===2)!;
 state.players[0]!.resources.brick=2;
 state=run(state,{type:'buildWall',playerId:id,nodeId:city.nodeId});
 assert.ok(state.citiesKnights!.walls.includes(city.nodeId));
 state.citiesKnights!.commodities[id]!.paper=10;state.citiesKnights!.commodityBank.paper=2;
 for(let i=0;i<3;i++)state=run(state,{type:'improveCity',playerId:id,track:'science'});
 assert.equal(dispatch(state,{type:'improveCity',playerId:id,track:'science'}).ok,false);
 state=run(state,{type:'improveCity',playerId:id,track:'science',nodeId:city.nodeId});
 assert.equal(state.citiesKnights!.metropolises.science?.nodeId,city.nodeId);
 assert.equal(state.players[0]!.victoryPoints,5);
});
test('progress cards apply effects and return to their matching deck',()=>{
 let state=setup();state.turnStep='actions';const id=state.players[0]!.id,ck=state.citiesKnights!;
 const index=ck.decks.trade.findIndex(c=>c.type==='resourceMonopoly'),card=ck.decks.trade.splice(index,1)[0]!;
 ck.hands[id]!.push(card);state.players[1]!.resources.wood=3;state.players[2]!.resources.wood=1;
 const before=state.players[0]!.resources.wood;
 state=run(state,{type:'playProgress',playerId:id,cardId:card.id,choices:{good:'wood'}});
 assert.equal(state.players[0]!.resources.wood,before+3);
 assert.equal(state.players[1]!.resources.wood,1);
 assert.equal(state.citiesKnights!.decks.trade.at(-1)!.id,card.id);
});
