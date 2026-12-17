import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {findTradeRoute} from '../src/animation/tradeCaravan';
test('trade caravans require a physical road path without affecting trades',()=>{
 const game=createGame({seed:42}),edges=Object.values(game.world.connections).filter(e=>e.buildable);
 const a=edges[0]!,b=edges.find(e=>e.id!==a.id&&[e.fromNodeId,e.toNodeId].includes(a.toNodeId))!;
 const end=b.fromNodeId===a.toNodeId?b.toNodeId:b.fromNodeId;
 game.structures[a.fromNodeId]={id:'a',nodeId:a.fromNodeId,ownerId:'p1',level:1};
 game.structures[end]={id:'b',nodeId:end,ownerId:'p2',level:1};
 assert.equal(findTradeRoute(game,'p1','p2'),null);
 for(const edge of [a,b])game.roads[edge.id]={id:edge.id,connectionId:edge.id,ownerId:'p1'};
 assert.equal(findTradeRoute(game,'p1','p2')?.length,3);
});
