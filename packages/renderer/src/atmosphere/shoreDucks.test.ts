import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {buildNavigableWater,isNavigablePoint} from '../nautical/navigation';
import {shoreDuckSites} from './shoreDucks';
import {overlapsConcealedTile} from '../terrain/concealedDetails';

test('shore ducks occupy repeatable open water and avoid concealed tiles',()=>{
 const game=createGame({seed:42851,ruleset:'seafarers',players:[1,2,3].map(n=>({name:String(n),controller:'human'}))});
 const world=game.world,water=buildNavigableWater(world),sites=shoreDuckSites(world,water);
 assert.ok(sites.length>0&&sites.length<=48);
 assert.deepEqual(sites,shoreDuckSites(world,water));
 assert.ok(sites.every(p=>isNavigablePoint(water,p,.13)));
 const tile=Object.values(world.tiles).find(t=>t.terrainId!=='lake')!,hidden={[tile.id]:tile};
 assert.ok(shoreDuckSites(world,water,hidden).every(p=>!overlapsConcealedTile(p.x,p.y,hidden,.35)));
});
