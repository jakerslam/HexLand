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
test('merchant may stand on a desert beside a building but never on water',async()=>{
 const {progressOptions}=await import('../src/index');
 let state=setup();state.turnStep='actions';
 const id=state.players[0]!.id,ck=state.citiesKnights!,building=Object.values(state.structures).find(s=>s.ownerId===id)!;
 const tile=state.world.tiles[state.world.nodes[building.nodeId]!.adjacentTileIds[0]!]!;
 tile.terrainId='desert';tile.deposits=[];delete tile.numberToken;
 const water=state.world.tiles[state.world.nodes[building.nodeId]!.adjacentTileIds[1]!]!;
 water.terrainId='lake';water.deposits=[];delete water.numberToken;
 const index=ck.decks.trade.findIndex(c=>c.type==='merchant'),card=ck.decks.trade.splice(index,1)[0]!;
 ck.hands[id]!.push(card);
 const command:GameCommand={type:'playProgress',playerId:id,cardId:card.id,choices:{tileIds:[tile.id]}};
 assert.ok(progressOptions(state,id,card).some(c=>c.type==='playProgress'&&c.choices.tileIds?.[0]===tile.id));
 assert.equal(dispatch(state,{...command,choices:{tileIds:[water.id]}}).ok,false);
 state=run(state,command);
 assert.deepEqual(state.citiesKnights!.merchant,{ownerId:id,tileId:tile.id});
});
test('a crane that establishes a metropolis emits the same placement event as a normal upgrade',()=>{
 let state=setup();state.turnStep='actions';
 const id=state.players[0]!.id,ck=state.citiesKnights!,city=Object.values(state.structures).find(s=>s.ownerId===id&&s.level===2)!;
 ck.improvements[id]!.science=3;ck.commodities[id]!.paper=3;ck.commodityBank.paper=9;
 const index=ck.decks.science.findIndex(c=>c.type==='crane'),card=ck.decks.science.splice(index,1)[0]!;
 ck.hands[id]!.push(card);
 state=run(state,{type:'playProgress',playerId:id,cardId:card.id,choices:{track:'science',nodeId:city.nodeId}});
 assert.deepEqual(state.citiesKnights!.metropolises.science,{ownerId:id,nodeId:city.nodeId});
 assert.ok(state.events.some(e=>e.type==='MetropolisPlaced'&&e.targetId===city.nodeId&&e.track==='science'));
 assert.equal(state.citiesKnights!.commodities[id]!.paper,0);
});
test('all playable progress effects resolve through validated commands',async t=>{
 const {progressOptions,citiesDecisionActions}=await import('../src/index');
 for(const [track,definitions] of Object.entries(PROGRESS_DECKS))for(const type of Object.keys(definitions)){
  if(type==='printing'||type==='constitution')continue;
  await t.test(type,()=>{
   let state=setup();state.turnStep=type==='alchemy'?'awaitRoll':'actions';
   const ck=state.citiesKnights!,id=state.players[0]!.id,enemy=state.players[1]!.id;
   for(const p of state.players){for(const r of ['wood','brick','ore','wheat','wool'] as const)p.resources[r]=8;for(const g of COMMODITY_IDS)ck.commodities[p.id]![g]=4;}
   state.players[1]!.victoryPoints=20;ck.firstInvasion=true;
   const edge=Object.values(state.roads).find(r=>r.ownerId===id)!;
   const connection=state.world.connections[edge.connectionId]!;
   const node=[connection.fromNodeId,connection.toNodeId].find(n=>!state.structures[n])!;
   ck.knights.own={id:'own',ownerId:id,nodeId:node,strength:1,active:false,createdTurn:0};
   const other=Object.values(state.roads).find(r=>r.ownerId===enemy)!;
   const e=state.world.connections[other.connectionId]!;
   const otherNode=[e.fromNodeId,e.toNodeId].find(n=>!state.structures[n]&&n!==node)!;
   ck.knights.enemy={id:'enemy',ownerId:enemy,nodeId:otherNode,strength:1,active:true,createdTurn:0};
   // Intrigue requires an opposing knight adjacent to the current player's road.
   if(type==='intrigue')ck.knights.enemy.nodeId=node,delete ck.knights.own;
   if(type==='mining'){
    const mountainBuilding=Object.values(state.structures).find(s=>state.world.nodes[s.nodeId]!.adjacentTileIds.some(t=>state.world.tiles[t]?.terrainId==='mountain'))!;
    mountainBuilding.ownerId=id;
   }
   if(type==='espionage')ck.hands[enemy]!.push(ck.decks.trade.pop()!);
   const deck=ck.decks[track as keyof typeof ck.decks],index=deck.findIndex(c=>c.type===type),card=deck.splice(index,1)[0]!;
   ck.hands[id]!.push(card);
   const options=progressOptions(state,id,card);assert.ok(options.length,`No legal option for ${type}`);
   state=run(state,options[0]!);
   for(let i=0;i<10&&state.citiesKnights!.decisions.length;i++){
    const d=state.citiesKnights!.decisions[0]!,choice=citiesDecisionActions(state,d.playerId)[0];assert.ok(choice,`No decision action for ${type}`);state=run(state,choice);
   }
   assert.equal(state.citiesKnights!.decisions.length,0);
   assert.equal(state.citiesKnights!.decks[track as keyof typeof ck.decks].at(-1)?.id,card.id);
  });
 }
});
test('development scenarios initialize deterministically',async()=>{
 const {CITIES_SCENARIOS,createCitiesScenario}=await import('../src/index');
 for(const name of CITIES_SCENARIOS)assert.deepEqual(createCitiesScenario(name),createCitiesScenario(name),name);
});

test('progress cards reject incomplete dice and number-token selections',()=>{
 for(const type of ['alchemy','inventor'] as const){
  const state=setup(),id=state.players[0]!.id,ck=state.citiesKnights!;
  state.turnStep=type==='alchemy'?'awaitRoll':'actions';
  const deck=ck.decks.science;
  const index=deck.findIndex(card=>card.type===type);assert.ok(index>=0);
  const card=deck.splice(index,1)[0]!;ck.hands[id]!.push(card);
  const choices=type==='alchemy'?{dice:Array(2) as [number,number]}:{tileIds:Array(2) as string[]};
  const before=structuredClone(state),result=dispatch(state,{type:'playProgress',playerId:id,cardId:card.id,choices});
  assert.equal(result.ok,false);assert.deepEqual(state,before);
 }
});

test('merchant and merchant fleet apply to ordinary bank trades and expire appropriately',()=>{
 let state=setup();state.turnStep='actions';
 const id=state.players[state.activePlayerIndex]!.id,other=state.players.find(p=>p.id!==id)!.id;
 const tile=Object.values(state.world.tiles).find(t=>t.deposits[0]?.resourceId==='wood')!;
 state.citiesKnights!.merchant={ownerId:id,tileId:tile.id};
 state.players.find(p=>p.id===id)!.resources.wood=2;
 assert.equal(dispatch(state,{type:'bankTrade',playerId:id,give:'wood',receive:'ore'}).ok,true);
 assert.equal(dispatch(state,{type:'bankTrade',playerId:other,give:'wood',receive:'ore'}).ok,false);
 delete state.citiesKnights!.merchant;
 state.citiesKnights!.merchantFleet={playerId:id,good:'wood',turn:state.turnCount};
 assert.equal(dispatch(state,{type:'bankTrade',playerId:id,give:'wood',receive:'ore'}).ok,true);
 state.turnCount++;
 assert.equal(dispatch(state,{type:'bankTrade',playerId:id,give:'wood',receive:'ore'}).ok,false);
});

test('all development levels charge the right commodities and survive save restoration',()=>{
 for(const track of DEVELOPMENT_TRACKS){
  let state=setup();state.turnStep='actions';
  const id=state.players[0]!.id,commodity=({trade:'cloth',politics:'coin',science:'paper'} as const)[track];
  const city=Object.values(state.structures).find(s=>s.ownerId===id&&s.level===2)!;
  for(let level=0;level<5;level++){
   const current=state.citiesKnights!;
   current.commodities[id]![commodity]=level+1;
   current.commodityBank[commodity]=12-level-1;
   const command:GameCommand={type:'improveCity',playerId:id,track,...(level===3?{nodeId:city.nodeId}:{})};
   const before=structuredClone(state);
   state=run(state,command);
   assert.equal(state.citiesKnights!.improvements[id]![track],level+1);
   assert.equal(state.citiesKnights!.commodities[id]![commodity],0);
   assert.equal(state.citiesKnights!.commodityBank[commodity],12);
   assert.equal(before.citiesKnights!.improvements[id]![track],level);
   assert.deepEqual(JSON.parse(JSON.stringify(state)).citiesKnights,state.citiesKnights);
  }
  assert.equal(state.citiesKnights!.metropolises[track]?.nodeId,city.nodeId);
  assert.equal(dispatch(state,{type:'improveCity',playerId:id,track}).ok,false);
 }
});

test('a metropolis transfers at level five and cannot share a city',()=>{
 let state=setup();state.turnStep='actions';
 const [a,b]=state.players,first=Object.values(state.structures).find(s=>s.ownerId===a!.id&&s.level===2)!;
 const second=Object.values(state.structures).find(s=>s.ownerId===b!.id&&s.level===2)!;
 state.citiesKnights!.improvements[a!.id]!.science=3;
 state.citiesKnights!.commodities[a!.id]!.paper=4;
 state=run(state,{type:'improveCity',playerId:a!.id,track:'science',nodeId:first.nodeId});
 state.activePlayerIndex=1;
 state.citiesKnights!.improvements[b!.id]!.science=3;
 state.citiesKnights!.commodities[b!.id]!.paper=9;
 state=run(state,{type:'improveCity',playerId:b!.id,track:'science'});
 assert.equal(state.citiesKnights!.metropolises.science?.ownerId,a!.id);
 assert.equal(dispatch(state,{type:'improveCity',playerId:b!.id,track:'science',nodeId:first.nodeId}).ok,false);
 state=run(state,{type:'improveCity',playerId:b!.id,track:'science',nodeId:second.nodeId});
 assert.deepEqual(state.citiesKnights!.metropolises.science,{ownerId:b!.id,nodeId:second.nodeId});
 assert.equal(state.players[0]!.victoryPoints,3);
 assert.equal(state.players[1]!.victoryPoints,5);
});

test('a pillaged city using its city piece scores and produces as a settlement until restored',()=>{
 const initial=setup(),id=initial.players[0]!.id,ck=initial.citiesKnights!;
 const city=Object.values(initial.structures).find(s=>s.ownerId===id&&s.level===2)!;
 const free=Object.keys(initial.world.nodes).filter(n=>!initial.structures[n]);
 for(const nodeId of free.slice(0,4))initial.structures[nodeId]={id:'s:'+nodeId,nodeId,ownerId:id,level:1};
 ck.barbarianPosition=6;
 let state:GameState|undefined;
 for(let seed=0;seed<100&&!state;seed++){
  const candidate=structuredClone(initial);candidate.randomState=seed;
  const result=dispatch(candidate,{type:'rollDice',playerId:id});
  if(result.ok&&result.state.citiesKnights!.firstInvasion)state=result.state;
 }
 assert.ok(state);
 assert.equal(state.structures[city.nodeId]!.cityRuins,true);
 assert.equal(state.players[0]!.victoryPoints,6);
 const tile=state.world.nodes[city.nodeId]!.adjacentTileIds.map(t=>state!.world.tiles[t]!).find(t=>t.numberToken&&t.numberToken!==7&&t.id!==state!.robberTileId)!;
 assert.ok(tile?.numberToken);
 const roll=tile.numberToken!;
 const production=structuredClone(state);production.turnStep='awaitRoll';
 production.citiesKnights!.forcedDice=[Math.max(1,roll-6),Math.min(6,roll-1)];
 const rolled=run(production,{type:'rollDice',playerId:id});
 const claims=rolled.events.filter(e=>e.targetId===city.nodeId&&e.sourceTileId===tile.id);
 assert.ok(claims.some(e=>e.type==='ResourcesProduced'&&Object.values(e.resources??{}).reduce((a,b)=>a+(b??0),0)===1));
 assert.ok(!claims.some(e=>e.type==='CommodityProduced'));
 state.turnStep='actions';
 assert.match(commandRejectionReason(state,{type:'improveCity',playerId:id,track:'science'})!,/city/);
 const other=Object.values(state.structures).find(s=>s.ownerId===id&&s.nodeId!==city.nodeId)!;
 assert.match(commandRejectionReason(state,{type:'upgrade',playerId:id,nodeId:other.nodeId})!,/pillaged city/);
 const deck=state.citiesKnights!.decks.science,index=deck.findIndex(c=>c.type==='medicine'),card=deck.splice(index,1)[0]!;
 state.citiesKnights!.hands[id]!.push(card);
 assert.match(commandRejectionReason(state,{type:'playProgress',playerId:id,cardId:card.id,choices:{nodeId:other.nodeId}})!,/pillaged city/);
 const resources={...state.players[0]!.resources};
 state=run(state,{type:'upgrade',playerId:id,nodeId:city.nodeId});
 assert.equal(state.structures[city.nodeId]!.cityRuins,undefined);
 assert.equal(state.structures[city.nodeId]!.level,2);
 assert.deepEqual(state.players[0]!.resources,resources);
 assert.equal(state.players[0]!.victoryPoints,7);
});

test('terrain progress cards require adjacent fields or mountains and count each hex once',()=>{
 for(const [type,terrain,good] of [['irrigation','farmland','wheat'],['mining','mountain','ore']] as const){
  let state=setup();state.turnStep='actions';
  const id=state.players[0]!.id,ck=state.citiesKnights!;
  const index=ck.decks.science.findIndex(card=>card.type===type),card=ck.decks.science.splice(index,1)[0]!;
  ck.hands[id]!.push(card);
  state.structures={};
  const command:GameCommand={type:'playProgress',playerId:id,cardId:card.id,choices:{}};
  const before=structuredClone(state);
  assert.match(commandRejectionReason(state,command)!,/border/);
  assert.equal(dispatch(state,command).ok,false);assert.deepEqual(state,before);
  const tile=Object.values(state.world.tiles).find(t=>t.terrainId===terrain)!;
  const nodes=Object.values(state.world.nodes).filter(n=>n.adjacentTileIds.includes(tile.id)).slice(0,2);
  assert.equal(nodes.length,2);
  for(const node of nodes)state.structures[node.id]={id:'test:'+node.id,nodeId:node.id,ownerId:id,level:1};
  const adjacent=new Set(nodes.flatMap(n=>n.adjacentTileIds).filter(t=>state.world.tiles[t]?.terrainId===terrain));
  state.players[0]!.resources[good]=0;state.bank[good]=19;
  state=run(state,command);
  assert.equal(state.players[0]!.resources[good],adjacent.size*2);
  assert.equal(state.bank[good],19-adjacent.size*2);
 }
});

test('encouragement cannot be spent without an inactive owned knight',()=>{
 let state=setup();state.turnStep='actions';
 const id=state.players[0]!.id,ck=state.citiesKnights!;
 const index=ck.decks.politics.findIndex(card=>card.type==='encouragement'),card=ck.decks.politics.splice(index,1)[0]!;
 ck.hands[id]!.push(card);
 const command:GameCommand={type:'playProgress',playerId:id,cardId:card.id,choices:{}};
 assert.match(commandRejectionReason(state,command)!,/inactive knight/);
 assert.equal(dispatch(state,command).ok,false);
 const road=Object.values(state.roads).find(r=>r.ownerId===id)!,edge=state.world.connections[road.connectionId]!;
 const nodeId=[edge.fromNodeId,edge.toNodeId].find(n=>!state.structures[n])!;
 ck.knights.test={id:'test',ownerId:id,nodeId,strength:1,active:false,createdTurn:0};
 state=run(state,command);
 assert.equal(state.citiesKnights!.knights.test!.active,true);
 assert.equal(state.citiesKnights!.knights.test!.activatedTurn,state.turnCount);
});
