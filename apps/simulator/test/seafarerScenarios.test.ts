import {DEFAULT_WONDER_BALANCE} from '@hexlands/content';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,wonderBuildReason,type GameState} from '@hexlands/engine';
import {analyzeMaritimeGeography} from '@hexlands/world';

test('Seafarers generates one integrated world with concealed terrain and pirate landmarks',()=>{
 for(let seed=0;seed<40;seed++){
  const s=createGame({seed,ruleset:'seafarers'}),exp=s.expansion!;
  assert.equal(exp.id,'seafarers-world-v1');assert.ok(exp.pirateFortressNodeId);assert.ok(exp.pirateIslandTileIds!.length);
  assert.ok(Object.keys(exp.fogTiles!).length);assert.ok(Object.keys(exp.wonders!).length===0);
  assert.ok(Object.values(s.world.tiles).some(t=>t.goldField));
  for(const id of Object.keys(exp.fogTiles!))assert.equal(s.world.tiles[id]!.terrainId,'lake');
  assert.deepEqual(exp.fogTiles,createGame({seed,ruleset:'seafarers'}).expansion!.fogTiles);
 }
 assert.equal(createGame({seed:42}).expansion,undefined);
});

test('fog reveals once on a route and rewards its builder without mutating input',()=>{
 const state=createGame({seed:42851,ruleset:'seafarers'});state.phase='playing';state.turnStep='actions';
 const fog=state.expansion!.fogTiles!,geo=analyzeMaritimeGeography(state.world);
 const edge=Object.values(state.world.connections).find(e=>['sea','coast'].includes(geo.connectionTypes[e.id]??'')&&!e.adjacentTileIds.some(id=>!!fog[id])&&!e.adjacentTileIds.includes(state.expansion!.pirateTileId)&&[e.fromNodeId,e.toNodeId].some(n=>state.world.nodes[n]!.adjacentTileIds.some(t=>fog[t]&&(fog[t]!.deposits.length||fog[t]!.goldField))))!;
 assert.ok(edge);const node=[edge.fromNodeId,edge.toNodeId].find(n=>state.world.nodes[n]!.adjacentTileIds.some(t=>fog[t]&&(fog[t]!.deposits.length||fog[t]!.goldField)))!;
 state.structures[node]={id:'test',nodeId:node,ownerId:'p1',level:1};state.players[0]!.resources.wood=1;state.players[0]!.resources.wool=1;
 const original=structuredClone(state),result=dispatch(state,{type:'buildShip',playerId:'p1',connectionId:edge.id});assert.ok(result.ok);
 const discoveries=result.state.events.filter(e=>e.type==='TerritoryDiscovered');assert.ok(discoveries.length);
 for(const event of discoveries){assert.equal(event.playerId,'p1');assert.equal(result.state.expansion!.fogTiles![event.targetId!],undefined);}
 assert.deepEqual(state,original);assert.deepEqual(result.state.players[1]!.resources,state.players[1]!.resources);
 assert.deepEqual(JSON.parse(JSON.stringify(result.state)).expansion.fogTiles,JSON.parse(JSON.stringify(result.state.expansion!.fogTiles)));
});

test('gold production lets the entitled player choose each resource',()=>{
 const s=createGame({seed:42,ruleset:'seafarers'});s.phase='playing';s.turnStep='awaitRoll';
 const gold=Object.values(s.world.tiles).find(t=>t.goldField)!;
 let roll=dispatch(s,{type:'rollDice',playerId:'p1'});assert.ok(roll.ok);
 while(roll.state.lastRoll!.reduce((a,b)=>a+b,0)===7){s.randomState++;roll=dispatch(s,{type:'rollDice',playerId:'p1'});assert.ok(roll.ok);}
 gold.numberToken=roll.state.lastRoll!.reduce((a,b)=>a+b,0);
 const node=Object.values(s.world.nodes).find(n=>n.adjacentTileIds.includes(gold.id))!;
 s.structures[node.id]={id:'gold-city',nodeId:node.id,ownerId:'p2',level:2};
 const result=dispatch(s,{type:'rollDice',playerId:'p1'});assert.ok(result.ok);
 assert.equal(result.state.turnStep,'chooseGold');assert.equal(result.state.pendingGold!.p2,2);
 let next:GameState=result.state;
 for(let i=0;i<2;i++){const choice=dispatch(next,{type:'chooseGold',playerId:'p2',resource:'ore'});assert.ok(choice.ok);next=choice.state;}
 assert.equal(next.turnStep,'actions');assert.equal(next.players[1]!.resources.ore,2);
 assert.equal(dispatch(next,{type:'chooseGold',playerId:'p2',resource:'ore'}).ok,false);
});

test('wonders require eligibility, charge each level and remain exclusive',()=>{
 const state=createGame({seed:42,ruleset:'seafarers',wonderBalance:DEFAULT_WONDER_BALANCE});state.phase='playing';state.turnStep='actions';
 const node=Object.values(state.world.nodes).find(n=>n.buildable)!;
 state.structures[node.id]={id:'test',nodeId:node.id,ownerId:'p1',level:2};
 const id='citadel';assert.equal(wonderBuildReason(state,'p1',id,false),undefined);
 for(const r of ['wood','brick','ore','wheat','wool'] as const)state.players[0]!.resources[r]=4;
 let current:GameState=state;
 for(let level=1;level<=4;level++){
  const result=dispatch(current,{type:'buildWonder',playerId:'p1',wonderId:id});assert.ok(result.ok);current=result.state;
  assert.equal(current.expansion!.wonders![id]!.level,level);
 }
 assert.equal(current.phase,'finished');assert.equal(current.players[0]!.resources.wood,0);
 assert.ok(wonderBuildReason(current,'p2',id,false));
});

test('exploration cannot strand routes or ports on newly revealed land',()=>{
 for(let seed=1;seed<=30;seed++){
  const state=createGame({seed,ruleset:'seafarers'}),fog=state.expansion!.fogTiles!;
  for(const port of state.ports)assert.ok(!state.world.connections[port.connectionId]!.adjacentTileIds.some(id=>!!fog[id]));
  state.phase='playing';state.turnStep='actions';
  const edge=Object.values(state.world.connections).find(e=>e.adjacentTileIds.some(id=>!!fog[id]))!;
  const result=dispatch(state,{type:'buildShip',playerId:'p1',connectionId:edge.id});
  assert.equal(result.ok,false);assert.deepEqual(Object.keys(state.expansion!.fogTiles!),Object.keys(fog));
 }
});
