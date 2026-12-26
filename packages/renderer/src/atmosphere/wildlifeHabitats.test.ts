import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createGame} from '@hexlands/engine';
import {axialToWorld,logicalTerrainAt} from '@hexlands/world';
import {findDeerCorridor,sampleDeerCorridor,wildlifeTerrainAllows} from './wildlifeHabitats';

test('deer choose an adjacent pasture from woodland and follow the same clear corridor home',()=>{
 const world=createGame({seed:42851}).world;
 const home=world.tiles['0,0']!,pasture=world.tiles['1,0']!;
 for(const tile of Object.values(world.tiles)){tile.terrainId='farmland';delete tile.goldField;}
 home.terrainId='forest';pasture.terrainId='pasture';
 const start=axialToWorld(home.q,home.r);
 const route=findDeerCorridor(world,home,start,new Set(),()=>true,0);
 assert.ok(route);
 const across=sampleDeerCorridor(route,route.seconds+.1,0);
 assert.equal(logicalTerrainAt(world,across.x,across.y)?.id,pasture.id);
 const homeAgain=sampleDeerCorridor(route,(route.seconds+3)*2-.01,0);
 assert.equal(logicalTerrainAt(world,homeAgain.x,homeAgain.y)?.id,home.id);
 assert.equal(findDeerCorridor(world,home,start,new Set([pasture.id]),()=>true,0),undefined);
 assert.equal(findDeerCorridor(world,home,start,new Set(),p=>p.x<.6,0),undefined);
 assert.equal(wildlifeTerrainAllows('hen',home),false);
 assert.equal(wildlifeTerrainAllows('hen',pasture),true);
});
