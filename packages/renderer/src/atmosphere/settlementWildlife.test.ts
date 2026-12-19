import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {createSettlementWildlife} from './settlementWildlife';

test('wildlife is bounded, respects concealment and releases its scene objects',()=>{
 const game=createGame({seed:42851}),hidden=new Set(Object.keys(game.world.tiles));
 const wildlife=createSettlementWildlife(game.world,hidden,game.structures,game.roads);
 assert.equal(wildlife.group.children.reduce((n,c)=>n+('count' in c?Number(c.count):0),0),0);
 wildlife.setHidden(new Set(),game.structures,game.roads);
 wildlife.update(2,true);wildlife.update(3,false);
 assert.equal(wildlife.group.children.length,2);
 wildlife.dispose();assert.equal(wildlife.group.children.length,0);
});
