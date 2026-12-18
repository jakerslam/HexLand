import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMaritimeGeography,hexDistance} from '@hexlands/world';
import {createGame,navalHomeNode,planNavalRoute,navalShipPlacementReason,navalRoute} from '../src/index';
import {PIRATE_FLEET_PATH,PIRATE_MAIN,PIRATE_WEST} from '../src/pirateIslands';

test('printed Pirate Islands terrain, discs and ports remain stable across seeds',()=>{
 const a=createGame({seed:1,ruleset:'seafarers',seafarersPreset:'pirate'});
 const b=createGame({seed:2,ruleset:'seafarers',seafarersPreset:'pirate'});
 assert.deepEqual(a.world.tiles,b.world.tiles);
 const land=Object.values(a.world.tiles).filter(t=>t.terrainId!=='lake');
 assert.equal(land.length,30);assert.equal(land.filter(t=>t.goldField).length,2);
 assert.equal(land.filter(t=>t.numberToken!==undefined).length,24);
 for(const terrain of ['forest','clay','mountain','farmland','pasture'] as const){
  assert.equal(land.filter(t=>t.terrainId===terrain&&!t.goldField).length,5);
 }
 assert.equal(PIRATE_MAIN.length+PIRATE_WEST.length,30);
 assert.equal(a.ports.length,8);assert.equal(a.ports.filter(p=>p.ratio===2).length,5);
 const geography=analyzeMaritimeGeography(a.world);
 assert.equal(new Set(PIRATE_MAIN.map(id=>geography.islandByTile[id])).size,1);
 for(const [i,id] of PIRATE_FLEET_PATH.entries()){
  assert.equal(a.world.tiles[id]?.terrainId,'lake');
  assert.equal(hexDistance(a.world.tiles[id]!,a.world.tiles[PIRATE_FLEET_PATH[(i+1)%PIRATE_FLEET_PATH.length]!]!),1);
 }
});

test('three and four player printed starts have legal routes and scenario decks',()=>{
 for(const count of [3,4]){
  const s=createGame({seed:9,ruleset:'seafarers',seafarersPreset:'pirate',
   players:Array.from({length:count},(_,i)=>({name:'Player '+i,controller:'ai' as const}))});
  assert.equal(s.developmentDeck.filter(c=>c==='victoryPoint').length,0);
  assert.equal(s.developmentDeck.filter(c=>c==='knight').length,count===4?19:14);
  assert.equal(Object.keys(s.naval!.fortresses).length,count);
  for(const p of s.players){
   const fort=s.naval!.fortresses[p.id]!;
   assert.ok(fort.beachheadNodeId);assert.notEqual(fort.nodeId,fort.beachheadNodeId);
   assert.ok(Object.values(s.structures).some(x=>x.ownerId===p.id&&navalHomeNode(s,x.nodeId)));
   const route=planNavalRoute(s,p.id);assert.ok(route.length,'route for '+p.id);
   const copy=structuredClone(s);
   for(const id of route){
    if(copy.expansion!.ships[id])continue;
    assert.equal(navalShipPlacementReason(copy,p.id,id),undefined);
    copy.expansion!.ships[id]={connectionId:id,ownerId:p.id,builtTurn:0};
   }
   assert.ok(navalRoute(copy,p.id)?.length);
  }
 }
});

test('gold fields contribute flexible production without becoming a fixed resource',async()=>{
 const {expectedGoldProductionPerRound,expectedProductionPerRound}=await import('../src/index');
 const s=createGame({seed:11,ruleset:'seafarers',seafarersPreset:'pirate'});
 const gold=Object.values(s.world.tiles).find(t=>t.goldField)!;
 const node=Object.values(s.world.nodes).find(n=>n.type==='vertex'&&n.adjacentTileIds.includes(gold.id))!;
 assert.equal(expectedGoldProductionPerRound(s,node.id),gold.numberToken===11||gold.numberToken===3?2/36:0);
 assert.equal(expectedGoldProductionPerRound(s,node.id,2),expectedGoldProductionPerRound(s,node.id)*2);
 assert.ok(Object.values(expectedProductionPerRound(s,node.id)).every(n=>Number.isFinite(n)));
 s.robberTileId=gold.id;
 assert.equal(expectedGoldProductionPerRound(s,node.id),gold.numberToken===11||gold.numberToken===3?2/36:0);
});
