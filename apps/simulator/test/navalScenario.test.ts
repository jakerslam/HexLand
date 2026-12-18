import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,convertibleShipIds,navalRoute,navalFleetPosition,navalAttackReason,type GameState} from '@hexlands/engine';

test('pirate scenarios have distinct fortresses and navigable fleet circuits',()=>{
 for(let seed=0;seed<100;seed++)for(const count of [3,4]){
  const s=createGame({seed,ruleset:'seafarers',seafarersPreset:'pirate',players:Array.from({length:count},(_,i)=>({name:'Player '+i,controller:'ai' as const}))});
  const n=s.naval!;assert.equal(Object.keys(n.fortresses).length,count);
  assert.equal(new Set(Object.values(n.fortresses).map(f=>f.nodeId)).size,count);
  assert.ok(n.fleetPath.length>=2);assert.ok(s.world.tiles[navalFleetPosition(s)!]);
  assert.deepEqual(JSON.parse(JSON.stringify(n)),n);
 }
});

test('conversion validates ownership, card timing and preserves rejected state',()=>{
 const s=createGame({seed:42851,ruleset:'seafarers',seafarersPreset:'pirate'});s.phase='playing';s.turnStep='actions';s.turnCount=5;
 const edge=Object.values(s.world.connections).find(e=>e.fromNodeId&&s.world.nodes[e.fromNodeId]?.buildable)!;
 s.structures[edge.fromNodeId]={id:'start',nodeId:edge.fromNodeId,ownerId:'p1',level:1};
 s.expansion!.ships[edge.id]={connectionId:edge.id,ownerId:'p1',builtTurn:1};
 s.players[0]!.developmentCards=[{id:'card',type:'knight',boughtTurn:5,played:false}];
 const before=structuredClone(s);
 assert.ok(convertibleShipIds(s,'p1').includes(edge.id));
 assert.equal(dispatch(s,{type:'convertShip',playerId:'p1',connectionId:edge.id,cardId:'card'}).ok,false);
 assert.deepEqual(s,before);
 s.players[0]!.developmentCards[0]!.boughtTurn=4;
 const result=dispatch(s,{type:'convertShip',playerId:'p1',connectionId:edge.id,cardId:'card'});
 assert.ok(result.ok);assert.equal(result.state.expansion!.ships[edge.id]!.warship,true);
 assert.equal(result.state.players[0]!.developmentCards[0]!.played,true);
 assert.equal(dispatch(result.state,{type:'convertShip',playerId:'p1',connectionId:edge.id,cardId:'card'}).ok,false);
});

test('fortress encounter requires a connected route and resolves only once',()=>{
 const s=createGame({seed:42851,ruleset:'seafarers',seafarersPreset:'pirate'});s.phase='playing';s.turnStep='actions';
 const ship=Object.values(s.expansion!.ships).find(x=>x.ownerId==='p1')!;
 const edge=s.world.connections[ship.connectionId]!;
 const start=Object.values(s.structures).find(x=>x.ownerId==='p1')!.nodeId;
 const end=edge.fromNodeId===start?edge.toNodeId:edge.fromNodeId;
 s.expansion!.ships[edge.id]!.warship=true;
 s.naval!.fortresses.p1!.nodeId=end;
 delete s.naval!.fortresses.p1!.beachheadNodeId;
 assert.deepEqual(navalRoute(s,'p1'),[edge.id]);assert.equal(navalAttackReason(s,'p1'),undefined);
 assert.equal(dispatch(s,{type:'endTurn',playerId:'p1'}).ok,false);
 const result=dispatch(s,{type:'attackFortress',playerId:'p1'});assert.ok(result.ok);
 assert.notEqual(result.state.activePlayerIndex,s.activePlayerIndex);
 assert.equal(dispatch(result.state,{type:'attackFortress',playerId:'p1'}).ok,false);
 assert.ok(result.state.events.some(e=>e.type==='FortressAttacked'));
});

test('fleet advances with the seeded dice roll',()=>{
 const s=createGame({seed:72,ruleset:'seafarers',seafarersPreset:'pirate'});s.phase='playing';s.turnStep='awaitRoll';
 const result=dispatch(s,{type:'rollDice',playerId:'p1'});assert.ok(result.ok);
 assert.equal(result.state.naval!.fleetIndex,Math.min(...result.state.lastRoll!)%s.naval!.fleetPath.length);
 assert.ok(result.state.events.some(e=>e.type==='FleetMoved'));
});

test('pirate scenario resolves seven through optional theft without a robber',()=>{
 const s=createGame({seed:72,ruleset:'seafarers',seafarersPreset:'pirate'});s.phase='playing';s.turnStep='awaitRoll';
 s.players[1]!.resources.wood=1;s.bank.wood--;
 let rolled=dispatch(s,{type:'rollDice',playerId:'p1'});assert.ok(rolled.ok);
 while(rolled.state.lastRoll!.reduce((a,b)=>a+b,0)!==7){s.randomState++;rolled=dispatch(s,{type:'rollDice',playerId:'p1'});assert.ok(rolled.ok);}
 assert.equal(rolled.state.turnStep,'chooseFleetVictim');
 const stolen=dispatch(rolled.state,{type:'fleetSteal',playerId:'p1',victimId:'p2'});assert.ok(stolen.ok);
 assert.equal(stolen.state.turnStep,'actions');assert.equal(stolen.state.players[0]!.resources.wood,1);
 assert.equal(stolen.state.players[1]!.resources.wood,0);
});

test('fleet defense reward waits for the entitled player before production',()=>{
 const s=createGame({seed:72,ruleset:'seafarers',seafarersPreset:'pirate'});s.phase='playing';s.turnStep='awaitRoll';
 const first=dispatch(s,{type:'rollDice',playerId:'p1'});assert.ok(first.ok);
 const tile=navalFleetPosition(first.state)!;
 const node=Object.values(s.world.nodes).find(n=>n.adjacentTileIds.includes(tile))!;
 s.structures[node.id]={id:'test',nodeId:node.id,ownerId:'p2',level:1};
 const edges=Object.values(s.world.connections).slice(0,7);
 for(const e of edges)s.expansion!.ships[e.id]={connectionId:e.id,ownerId:'p2',builtTurn:0,warship:true};
 const result=dispatch(s,{type:'rollDice',playerId:'p1'});assert.ok(result.ok);
 assert.equal(result.state.turnStep,'chooseFleetResource');
 assert.equal(dispatch(result.state,{type:'fleetChooseResource',playerId:'p1',resource:'wood'}).ok,false);
 const chosen=dispatch(result.state,{type:'fleetChooseResource',playerId:'p2',resource:'ore'});assert.ok(chosen.ok);
 assert.notEqual(chosen.state.turnStep,'chooseFleetResource');
 assert.ok(chosen.state.events.some(e=>e.type==='FleetResolved'&&e.playerId==='p2'&&e.resources?.ore===1));
});
