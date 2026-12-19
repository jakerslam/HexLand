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

test('river surfaces carry slope-based rapid data and support reduced motion',()=>{
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
 const river=createRiverPresentation(game.world,game.rivers!.courses,(x,y)=>x*.5+y*.3);
 const surfaces=river.group.children.filter(c=>c.type==='Mesh') as import('three').Mesh[];
 assert.ok(surfaces.some(m=>m.geometry.getAttribute('rapid')));
 for(const m of surfaces){
  const rapid=m.geometry.getAttribute('rapid');if(!rapid)continue;
  for(let i=0;i<rapid.count;i++)assert.ok(rapid.getX(i)>=0&&rapid.getX(i)<=1);
 }
 river.update(10,false);river.disposeInstances();
 river.geometries.forEach(g=>g.dispose());river.materials.forEach(m=>m.dispose());
});
