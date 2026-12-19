import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {composeMountain} from './mountainComposition';
import {mineEntranceSite,createMinePortalGeometry} from './mineEntrances';

test('mine portals are deterministic and seated on mountain slopes',()=>{
 const game=createGame({seed:42851});let count=0;
 for(const tile of Object.values(game.world.tiles)){
  if(tile.terrainId!=='mountain')continue;
  const composition=composeMountain(game.world,tile);
  const site=mineEntranceSite(game.world,tile,composition,game.structures,game.roads);
  assert.deepEqual(site,mineEntranceSite(game.world,tile,composition,game.structures,game.roads));
  if(site){count++;assert.ok(Number.isFinite(site.z)&&site.z>=0&&Number.isFinite(site.angle));}
 }
 assert.ok(count>0);
 const geometry=createMinePortalGeometry();assert.ok(geometry.getAttribute('position').count>0);geometry.dispose();
});
