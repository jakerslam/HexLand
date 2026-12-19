import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {settlementApproaches} from './settlementApproaches';

test('settlement details leave connected walking approaches clear',()=>{
 const world=createGame({seed:18}).world;
 const road=Object.values(world.connections).find(edge=>edge.kind==='perimeter')!;
 const a=world.nodes[road.fromNodeId]!,b=world.nodes[road.toNodeId]!;
 const clear=settlementApproaches(world,a.id,[road.id]);
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 const x=a.x+dx/length*.4,y=a.y+dy/length*.4;
 assert.equal(clear(x,y),false);
 assert.equal(clear(x-dy/length*.4,y+dx/length*.4),true);
 assert.equal(settlementApproaches(world,a.id,[])(x,y),true);
 assert.equal(settlementApproaches(world,b.id,[road.id])(b.x,b.y),false);
});
