import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,syncClothTrade,visibleClothVillage} from '@hexlands/engine';

test('Seafarers switches are independent and Classic remains unchanged',()=>{
 const s=createGame({seed:42,ruleset:'seafarers',seafarersModules:{maritime:false,gold:false,wonders:false,pirate:false,exploration:false,overseasRewards:false}});
 assert.equal(s.expansion!.modules!.shipRelocation,false);
 assert.equal(s.expansion!.wonders,undefined);assert.equal(s.expansion!.pirateTileId,'');
 assert.equal(Object.keys(s.expansion!.fogTiles!).length,0);
 assert.ok(!Object.values(s.world.tiles).some(t=>t.goldField));
 s.phase='playing';s.turnStep='actions';
 assert.equal(dispatch(s,{type:'buildShip',playerId:'p1',connectionId:'missing'}).ok,false);
 assert.equal(createGame({seed:42,seafarersModules:{cloth:true}}).expansion,undefined);
});

test('cloth requires a visible village and a connected owned shipping route',()=>{
 const s=createGame({seed:42,ruleset:'seafarers',seafarersModules:{cloth:true,exploration:false}});
 const cloth=s.expansion!.cloth!,v=cloth.villages[0]!;
 assert.ok(v);assert.ok(visibleClothVillage(s,v.nodeId));
 const edge=Object.values(s.world.connections).find(e=>e.fromNodeId===v.nodeId||e.toNodeId===v.nodeId)!;
 const other=edge.fromNodeId===v.nodeId?edge.toNodeId:edge.fromNodeId;
 s.structures[other]={id:'test',nodeId:other,ownerId:'p1',level:1};
 s.expansion!.ships[edge.id]={connectionId:edge.id,ownerId:'p2',builtTurn:0};
 assert.deepEqual(syncClothTrade(s),[]);
 s.expansion!.ships[edge.id]!.ownerId='p1';
 assert.equal(syncClothTrade(s)[0]?.kind,'ClothTraded');
 assert.deepEqual(syncClothTrade(s),[]);
 assert.equal(syncClothTrade(s,v.number)[0]?.kind,'ClothProduced');
 assert.equal(cloth.holdings.p1,2);assert.equal(v.remaining,3);
 for(let i=0;i<10;i++)syncClothTrade(s,v.number);
 assert.equal(v.remaining,0);assert.deepEqual(syncClothTrade(s,v.number),[]);
 assert.deepEqual(JSON.parse(JSON.stringify(cloth)),cloth);
 s.phase='playing';s.turnStep='actions';
 const rejected=dispatch(s,{type:'buildSettlement',playerId:'p1',nodeId:v.nodeId});
 assert.equal(rejected.ok,false);
});

test('concealed villages do not award cloth',()=>{
 const s=createGame({seed:42,ruleset:'seafarers',seafarersModules:{cloth:true}});
 const v=s.expansion!.cloth!.villages[0]!;
 assert.equal(visibleClothVillage(s,v.nodeId),undefined);
 assert.deepEqual(syncClothTrade(s,v.number),[]);
});
