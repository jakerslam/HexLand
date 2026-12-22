import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {generateWorld} from '@hexlands/world';
import {buildNavigableWater} from '../nautical/navigation';
import {eligibleLakePath,lakeDuckHabitat,shoreDuckSites} from './shoreDucks';
import {axialToWorld} from '@hexlands/world';
import {overlapsConcealedTile} from '../terrain/concealedDetails';

test('ordinary ducks never spawn in open ocean',()=>{
 const game=createGame({seed:42851,ruleset:'seafarers',players:[1,2,3].map(n=>({name:String(n),controller:'human'}))});
 const sites=shoreDuckSites(game.world,buildNavigableWater(game.world));
 assert.deepEqual(sites,[]);
 const seaTile=Object.values(game.world.tiles).find(t=>t.terrainId==='lake')!;
 const center=axialToWorld(seaTile.q,seaTile.r);
 assert.equal(lakeDuckHabitat(game.world,center.x,center.y),false);
 const dry=generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,desert:2},productivityWeights:{5:1}});
 assert.deepEqual(shoreDuckSites(dry,buildNavigableWater(dry)),[]);
});

test('lake ducks have repeatable, concealed-safe swimming paths and reduced scale',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:2,desert:2},productivityWeights:{5:1}});
 const water=buildNavigableWater(world),sites=shoreDuckSites(world,water);
 const ocean={...world,oceanTiles:true};
 assert.deepEqual(shoreDuckSites(ocean,buildNavigableWater(ocean)),[]);
 assert.ok(sites.length>0);
 assert.deepEqual(sites,shoreDuckSites(world,water));
 for(const s of sites){
  assert.ok(eligibleLakePath(world,water,s.x,s.y,s.heading,s.range));
  assert.ok(s.size>=.75*.83&&s.size<=.75*1.06);
 }
 const lake=Object.values(world.tiles).find(t=>t.terrainId==='lake')!,p=axialToWorld(lake.q,lake.r);
 assert.ok(lakeDuckHabitat(world,p.x,p.y));
 assert.equal(eligibleLakePath(world,water,p.x,p.y,0,3),false);
 const hidden={[lake.id]:lake};
 assert.ok(shoreDuckSites(world,water,hidden).every(p=>!overlapsConcealedTile(p.x,p.y,hidden,.2)));
});

test('river ducks use calm reaches and reject steep water',()=>{
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
 const water=buildNavigableWater(game.world),courses=game.rivers!.courses;
 const sites=shoreDuckSites(game.world,water,undefined,courses,()=>0);
 assert.ok(sites.some(s=>s.riverTileId));
 assert.ok(sites.filter(s=>s.riverTileId).every(s=>!!game.world.tiles[s.riverTileId!]));
 assert.ok(!shoreDuckSites(game.world,water,undefined,courses,(x,y)=>x*2+y*2).some(s=>s.riverTileId));
});
