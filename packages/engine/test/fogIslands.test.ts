import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,seafarersVictoryTarget} from '../src/index';
import {FOG_POSITIONS,FOG_ROBBER,FOG_PIRATE} from '../src/fogIslands';
import {analyzeMaritimeGeography} from '@hexlands/world';

test('Fog Islands conceals the shuffled tile and number stacks until discovery',()=>{
 const s=createGame({seed:42,ruleset:'seafarers',seafarersPreset:'fogIslands'});
 assert.equal(s.robberTileId,FOG_ROBBER);assert.equal(s.expansion!.pirateTileId,FOG_PIRATE);
 assert.equal(seafarersVictoryTarget(s),12);assert.equal(s.ports.length,8);
 assert.equal(Object.keys(s.expansion!.fogTiles!).length,12);
 const hidden=Object.values(s.expansion!.fogTiles!);
 assert.equal(hidden.filter(t=>t.terrainId==='lake').length,2);
 assert.equal(hidden.filter(t=>t.goldField).length,2);
 assert.equal(new Set(hidden.filter(t=>t.numberToken!==undefined).map(t=>t.id)).size,10);
 for(const id of FOG_POSITIONS)assert.deepEqual(s.world.tiles[id],{id,q:Number(id.split(',')[0]),r:Number(id.split(',')[1]),terrainId:'lake',deposits:[]});
 const geo=analyzeMaritimeGeography(s.world);
 const edge=Object.values(s.world.connections).find(e=>['coast','sea'].includes(geo.connectionTypes[e.id]??'') && !e.adjacentTileIds.some(id=>FOG_POSITIONS.includes(id))&&
  [e.fromNodeId,e.toNodeId].some(n=>s.world.nodes[n]!.adjacentTileIds.some(id=>FOG_POSITIONS.includes(id))))!;
 assert.ok(edge);
 const node=[edge.fromNodeId,edge.toNodeId].find(n=>s.world.nodes[n]!.adjacentTileIds.some(id=>FOG_POSITIONS.includes(id)))!;
 s.structures[node]={id:'start',nodeId:node,ownerId:'p1',level:1};
 s.phase='playing';s.turnStep='actions';s.players[0]!.resources.wood=1;s.players[0]!.resources.wool=1;
 s.bank.wood--;s.bank.wool--;
 const before=structuredClone(s),result=dispatch(s,{type:'buildShip',playerId:'p1',connectionId:edge.id});
 assert.ok(result.ok);assert.deepEqual(s,before);
 assert.ok(Object.keys(result.state.expansion!.fogTiles!).length<12);
 assert.ok(result.state.events.some(e=>e.type==='TerritoryDiscovered'));
});
