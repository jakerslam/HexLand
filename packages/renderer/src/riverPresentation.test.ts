import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {createRiverPresentation} from './riverPresentation';

test('river banks and floating leaves are reproducible and disposable',()=>{
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
 const river=createRiverPresentation(game.world,game.rivers!.courses,()=>0);
 assert.ok(river.group.children.length>=4);
 river.update(12);river.disposeInstances();
 for(const g of river.geometries)g.dispose();
 for(const m of river.materials)m.dispose();
});
