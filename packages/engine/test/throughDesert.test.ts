import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,desertRegionReward,settlementSiteAllowed,type GameState} from '../src/index';
import {DESERT_MAIN,DESERT_REGIONS,DESERT_PIRATE,DESERT_ROBBER} from '../src/throughDesert';

test('Through the Desert has fixed landmarks, ports and distinct reward regions',()=>{
 const s=createGame({seed:1,ruleset:'seafarers',seafarersPreset:'throughDesert'});
 assert.deepEqual(s.world.tiles,createGame({seed:2,ruleset:'seafarers',seafarersPreset:'throughDesert'}).world.tiles);
 assert.equal(Object.values(s.world.tiles).filter(t=>t.terrainId!=='lake').length,25);
 assert.equal(s.ports.length,8);assert.equal(s.robberTileId,DESERT_ROBBER);
 assert.equal(s.expansion!.pirateTileId,DESERT_PIRATE);
 assert.equal(Object.keys(s.expansion!.fogTiles??{}).length,0);
 assert.ok(DESERT_MAIN.every(id=>s.world.tiles[id]&&s.world.tiles[id]!.terrainId!=='lake'));
});

test('desert region rewards apply once per player even across connected land',()=>{
 let s:GameState=createGame({seed:3,ruleset:'seafarers',seafarersPreset:'throughDesert'});
 s.phase='playing';s.turnStep='actions';
 for(const resource of ['wood','brick','wheat','wool'] as const){s.players[0]!.resources[resource]=3;s.bank[resource]-=3;}
 function build(region:readonly string[]){
  const node=Object.values(s.world.nodes).find(n=>n.type==='vertex'&&settlementSiteAllowed(s,n.id)&&n.adjacentTileIds.some(t=>region.includes(t)))!;
  assert.ok(node);
  const edge=Object.values(s.world.connections).find(e=>e.kind==='perimeter'&&e.buildable&&[e.fromNodeId,e.toNodeId].includes(node.id))!;
  s.roads[edge.id]={id:'r:'+edge.id,ownerId:'p1',connectionId:edge.id};
  const result=dispatch(s,{type:'buildSettlement',playerId:'p1',nodeId:node.id});
  assert.ok(result.ok);s=result.state;return node.id;
 }
 const first=build(DESERT_REGIONS[0]!);
 assert.equal(s.players[0]!.victoryPoints,3);assert.equal(desertRegionReward(s,'p1',first),0);
 build(DESERT_REGIONS[2]!);assert.equal(s.players[0]!.victoryPoints,6);
 assert.equal(s.expansion!.awardedIslands.p1!.length,2);
});
