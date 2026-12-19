import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {buildNavigableWater,isNavigablePoint} from '../nautical/navigation';
import {coastalHabitat,hexHabitat,validHabitatPoint,validHabitatPath,habitatSamples} from './habitat';
import {spawnShoal,stepShoal} from './swimming';
import {aquaticDockIndex} from './docks';

test('shoals stay in their assigned wet hex during extended coastal and lake movement',()=>{
 for(const seed of [1,42,42851,123456]){
  const game=createGame({seed,ruleset:'tradersBarbarians',tradersScenario:'fishing'}),water={...buildNavigableWater(game.world)},used=new Set<string>();
  water.docks=aquaticDockIndex(game.world,game.ports);
  const habitats=game.fishing!.grounds.map(g=>coastalHabitat(game.world,water,g,used));
  for(const tile of Object.values(game.world.tiles))if(tile.terrainId==='lake')habitats.push(hexHabitat(game.world,water,tile.id));
  assert.ok(habitats.every(Boolean));
  for(const h of habitats){if(!h)continue;
   assert.ok(habitatSamples(h).length>0);
   const fish=spawnShoal(h,seed);
   assert.equal(fish.length,7);
   for(let tick=0;tick<3600;tick++){
    const previous=fish.map(f=>({x:f.x,y:f.y}));
    stepShoal(h,fish,1/20,tick/20,tick%200<30?{x:h.x,y:h.y}:null);
    fish.forEach((f,i)=>{
     assert.ok(validHabitatPoint(h,f));assert.ok(isNavigablePoint(water,f,h.clearance,.10));
     assert.ok(validHabitatPath(h,previous[i]!,f));
    });
   }
  }
 }
});

test('smaller fish start in compact, distinct shoals',()=>{
 const game=createGame({seed:42,ruleset:'tradersBarbarians',tradersScenario:'fishing'});
 const water={...buildNavigableWater(game.world)},used=new Set<string>();
 water.docks=aquaticDockIndex(game.world,game.ports);
 for(const ground of game.fishing!.grounds){
  const h=coastalHabitat(game.world,water,ground,used);assert.ok(h);
  const fish=spawnShoal(h,42);
  assert.equal(new Set(fish.map(f=>f.x+','+f.y)).size,fish.length);
  for(const a of fish)for(const b of fish)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.85);
 }
});
