import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {brickworksSite,createBrickworksGeometry} from './brickworks';

test('brickworks use stable clear sites on clay terrain',()=>{
 const game=createGame({seed:42851});let sites=0;
 for(const tile of Object.values(game.world.tiles)){
  if(tile.terrainId!=='clay')continue;
  const site=brickworksSite(game.world,tile,game.structures,game.roads);
  assert.deepEqual(site,brickworksSite(game.world,tile,game.structures,game.roads));
  if(site){sites++;assert.ok(Number.isFinite(site.z));}
 }
 assert.ok(sites>0);
 const geometry=createBrickworksGeometry();assert.ok(geometry.getAttribute('color').count>0);geometry.dispose();
});
