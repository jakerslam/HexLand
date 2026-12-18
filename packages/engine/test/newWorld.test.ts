import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMaritimeGeography,hexDistance} from '@hexlands/world';
import {createGame,dispatch,commandRejectionReason,seafarersVictoryTarget,type GameState,type GameCommand} from '../src/index';
function run(s:GameState,c:GameCommand){const r=dispatch(s,c);assert.ok(r.ok,r.ok?'':r.reason);if(!r.ok)throw Error(r.reason);return r.state;}
test('New World has seeded terrain, legal discs and separated ports',()=>{
 for(let seed=0;seed<50;seed++){
  const s=createGame({seed,ruleset:'seafarers',seafarersPreset:'newWorld'}),geo=analyzeMaritimeGeography(s.world);
  const land=Object.values(s.world.tiles).filter(t=>t.terrainId!=='lake');
  assert.equal(land.length,23);assert.ok(land.every(t=>t.numberToken!==undefined));
  const red=land.filter(t=>t.numberToken===6||t.numberToken===8);
  assert.equal(red.length,4);assert.ok(red.every((a,i)=>red.slice(i+1).every(b=>hexDistance(a,b)>1)));
  assert.equal(s.ports.length,10);assert.equal(s.ports.filter(p=>p.ratio===2).length,5);
  const edges=s.ports.map(p=>s.world.connections[p.connectionId]!);
  assert.ok(edges.every(e=>geo.connectionTypes[e.id]==='coast'));
  assert.equal(new Set(edges.flatMap(e=>[e.fromNodeId,e.toNodeId])).size,20);
  assert.equal(seafarersVictoryTarget(s),12);
  assert.deepEqual(s.world.tiles,createGame({seed,ruleset:'seafarers',seafarersPreset:'newWorld'}).world.tiles);
 }
});
test('New World records each player’s own starting islands',()=>{
 let s=createGame({seed:7,ruleset:'seafarers',seafarersPreset:'newWorld'});
 while(s.phase==='setup'){
  const playerId=s.players[s.activePlayerIndex]!.id;
  if(s.pendingSetupSettlementNodeId){
   const node=s.pendingSetupSettlementNodeId;
   const edge=Object.values(s.world.connections).find(e=>[e.fromNodeId,e.toNodeId].includes(node)&&!commandRejectionReason(s,{type:'buildRoad',playerId,connectionId:e.id}));
   assert.ok(edge);s=run(s,{type:'buildRoad',playerId,connectionId:edge.id});
  }else{
   const node=Object.values(s.world.nodes).find(n=>!commandRejectionReason(s,{type:'buildSettlement',playerId,nodeId:n.id}));
   assert.ok(node);s=run(s,{type:'buildSettlement',playerId,nodeId:node.id});
  }
 }
 assert.ok(s.players.every(p=>s.expansion!.homeIslands![p.id]!.length>=1));
 assert.ok(s.players.every(p=>s.expansion!.awardedIslands[p.id]!.length===0));
});
test('New World awards one point once per non-home island',()=>{
 const s=createGame({seed:7,ruleset:'seafarers',seafarersPreset:'newWorld'});
 const geo=analyzeMaritimeGeography(s.world),islands=Object.keys(geo.islands);
 assert.ok(islands.length>=2);
 const home=islands[0]!,away=islands[1]!;
 const nodeOn=(island:string)=>Object.values(s.world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.some(id=>geo.islandByTile[id]===island));
 const a=nodeOn(home)[0]!,b=nodeOn(away)[0]!;
 s.phase='playing';s.turnStep='actions';s.activePlayerIndex=0;
 s.expansion!.homeIslands={p1:[home]};
 s.structures[a.id]={id:'s:'+a.id,nodeId:a.id,ownerId:'p1',level:1};
 const edge=Object.values(s.world.connections).find(e=>e.kind==='perimeter'&&[e.fromNodeId,e.toNodeId].includes(b.id)&&e.buildable)!;
 assert.ok(edge);s.roads[edge.id]={id:'r:'+edge.id,connectionId:edge.id,ownerId:'p1'};
 for(const r of ['wood','brick','wheat','wool'] as const)s.players[0]!.resources[r]=2;
 const next=run(s,{type:'buildSettlement',playerId:'p1',nodeId:b.id});
 assert.deepEqual(next.expansion!.awardedIslands.p1,[away]);
 assert.equal(next.players[0]!.victoryPoints,3);
});
