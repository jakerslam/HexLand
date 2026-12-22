import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {fieldWorkSites} from './fieldWorkSites';
import {composeFarmland} from './farmlandComposition';

test('harvest clearings are stable and keep crop geometry away from field tools',()=>{
 const game=createGame({seed:42851});
 const fields=Object.values(game.world.tiles).filter(t=>t.terrainId==='farmland');
 assert.ok(fields.length>0);
 let count=0;
 for(const tile of fields){
  const sites=fieldWorkSites(game.world,tile,game.structures);count+=sites.length;
  assert.deepEqual(sites,fieldWorkSites(game.world,tile,game.structures));
  const {plants}=composeFarmland(game.world,tile,{structures:game.structures});
  for(const site of sites)assert.ok(plants.every(p=>Math.hypot(p.x-site.x,p.y-site.y)>=.13));
 }
 assert.ok(count>0);
});

test('river banks remain clear of crop tufts',async()=>{
 const {attachRiverValleys}=await import('@hexlands/world');
 const {riverVisualOccupies}=await import('../../riverChannel');
 const game=createGame({seed:42851});
 const fields=Object.values(game.world.tiles).filter(t=>t.terrainId==='farmland');
 const first=fields[0]!,other=Object.values(game.world.tiles).find(t=>t.id!==first.id)!;
 const before=composeFarmland(game.world,first).plants.length;
 attachRiverValleys(game.world,[ [first.id,other.id] ]);
 const {plants}=composeFarmland(game.world,first);
 assert.ok(plants.length<before);
 assert.ok(plants.every(p=>!riverVisualOccupies(game.world,p.x,p.y,.035)));
});
