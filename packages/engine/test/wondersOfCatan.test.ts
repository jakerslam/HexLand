import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMaritimeGeography} from '@hexlands/world';
import {createGame,dispatch,commandRejectionReason,wonderCost,wonderEligible,WONDER_SITES,type GameState,type GameCommand} from '../src/index';
function run(s:GameState,c:GameCommand){const r=dispatch(s,c);assert.ok(r.ok,r.ok?'':r.reason);if(!r.ok)throw Error(r.reason);return r.state;}
test('Wonders of Catan has fixed islands, marker sites and no pirate',()=>{
 const s=createGame({seed:4,ruleset:'seafarers',seafarersPreset:'officialWonders'});
 assert.deepEqual(Object.values(analyzeMaritimeGeography(s.world).islands).sort((a,b)=>a-b),[2,3,25]);
 assert.equal(Object.values(s.world.tiles).filter(t=>t.goldField).length,2);
 assert.equal(s.ports.length,9);assert.equal(s.expansion!.pirateTileId,'');
 assert.equal(s.world.tiles[s.robberTileId]!.terrainId,'desert');
 for(const id of [...WONDER_SITES.greatWall,...WONDER_SITES.greatBridge,...WONDER_SITES.excluded]){
  assert.ok(s.world.nodes[id]?.buildable);
  assert.match(commandRejectionReason(s,{type:'buildSettlement',playerId:'p1',nodeId:id})??'',/main island/);
 }
});
test('claim is free, exclusive, and each stage uses its own cost',()=>{
 let s=createGame({seed:1,ruleset:'seafarers',seafarersPreset:'officialWonders'});
 s.phase='playing';s.turnStep='actions';s.activePlayerIndex=0;
 const node=WONDER_SITES.greatWall[0];
 s.structures[node]={id:'s:'+node,nodeId:node,ownerId:'p1',level:1};
 assert.ok(wonderEligible(s,'p1','greatWall'));
 assert.deepEqual(wonderCost(s,0,'greatWall'),{wood:1,brick:3,wheat:1});
 assert.ok(commandRejectionReason(s,{type:'buildWonder',playerId:'p1',wonderId:'greatWall'}));
 s=run(s,{type:'claimWonder',playerId:'p1',wonderId:'greatWall'});
 assert.equal(s.expansion!.wonders!.greatWall!.level,0);
 s.activePlayerIndex=1;
 assert.match(commandRejectionReason(s,{type:'claimWonder',playerId:'p2',wonderId:'greatWall'})??'',/already claimed/);
 s.activePlayerIndex=0;
 Object.assign(s.players[0]!.resources,{wood:4,brick:12,wheat:4});
 for(let i=0;i<4;i++)s=run(s,{type:'buildWonder',playerId:'p1',wonderId:'greatWall'});
 assert.equal(s.phase,'finished');assert.equal(s.winnerId,'p1');
 assert.equal(s.players[0]!.resources.brick,0);
});
test('Grand Castle requires a city and six points; Grand Theater requires two cities',()=>{
 const s=createGame({seed:2,ruleset:'seafarers',seafarersPreset:'officialWonders'});
 const nodes=Object.values(s.world.nodes).filter(n=>n.type==='vertex'&&n.buildable);
 const a=nodes[0]!,b=nodes[1]!;
 s.structures[a.id]={id:'a',nodeId:a.id,ownerId:'p1',level:2};
 s.players[0]!.victoryPoints=5;
 assert.equal(wonderEligible(s,'p1','grandCastle'),false);
 s.players[0]!.victoryPoints=6;assert.equal(wonderEligible(s,'p1','grandCastle'),true);
 assert.equal(wonderEligible(s,'p1','grandTheater'),false);
 s.structures[b.id]={id:'b',nodeId:b.id,ownerId:'p1',level:2};
 assert.equal(wonderEligible(s,'p1','grandTheater'),true);
});
test('a tied wonder lead cannot win at ten points',()=>{
 let s=createGame({seed:6,ruleset:'seafarers',seafarersPreset:'officialWonders'});
 s.phase='playing';s.turnStep='actions';s.activePlayerIndex=0;
 s.players[0]!.victoryPoints=10;
 s.expansion!.wonders={greatWall:{ownerId:'p1',level:1},grandTheater:{ownerId:'p2',level:2}};
 Object.assign(s.players[0]!.resources,{wood:2,brick:6,wheat:2});
 s=run(s,{type:'buildWonder',playerId:'p1',wonderId:'greatWall'});
 assert.equal(s.phase,'playing');
 s=run(s,{type:'buildWonder',playerId:'p1',wonderId:'greatWall'});
 assert.equal(s.phase,'finished');assert.equal(s.winnerId,'p1');
});
