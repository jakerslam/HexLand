import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,homeIslandId} from '@hexlands/engine';
import {analyzeMaritimeGeography} from '@hexlands/world';
import {createIslandCrossingGeneration,ISLAND_CROSSING} from '@hexlands/content';

test('Seafarers grows deterministic, varied connected islands before assigning terrain',()=>{
 const shapes=new Set<string>();
 for(let seed=1;seed<=100;seed++){
  const layout=createIslandCrossingGeneration(seed);
  assert.deepEqual(layout,createIslandCrossingGeneration(seed));
  const game=createGame({seed,ruleset:'seafarers'}),geo=analyzeMaritimeGeography(game.world);
  const home=homeIslandId(game);
  assert.ok(home);
  assert.equal(geo.islands[home],12);
  assert.equal(Object.keys(geo.islands).length,2);
  assert.equal(Object.values(geo.islands).filter(size=>size===7).length,1);
  assert.equal(geo.islandByTile[game.expansion!.homeTileId!],home);
  assert.equal(geo.islandByTile[game.robberTileId],home);
  assert.equal(Object.values(game.world.tiles).filter(t=>t.terrainId==='lake').length,18);
  for(const tile of Object.values(game.world.tiles))if(tile.terrainId==='lake'){
   assert.equal(tile.numberToken,undefined);assert.deepEqual(tile.deposits,[]);
  }
  shapes.add(Object.entries(layout.generation.terrainLayout).filter(([,terrain])=>terrain!=='lake').map(([id])=>id).sort().join('|'));
 }
 assert.ok(shapes.size>50);
 assert.equal(ISLAND_CROSSING.radius,3);
});

test('Classic generation stays independent and older Seafarers saves retain their home island',()=>{
 const classic=createGame({seed:42});
 assert.equal(classic.expansion,undefined);
 const sea=createGame({seed:42,ruleset:'seafarers'});
 const legacyWorld={...sea,world:{...sea.world,tiles:sea.world.tiles}};
 // Legacy games have the original fixed geography and no homeTileId.
 return import('@hexlands/world').then(({generateWorld})=>{
  legacyWorld.world=generateWorld(42,ISLAND_CROSSING.radius,ISLAND_CROSSING.generation);
  delete legacyWorld.expansion!.homeTileId;
  assert.ok(homeIslandId(legacyWorld));
 });
});

test('setup only permits settlements on the generated home island',async()=>{
 const {legalActions,dispatch,currentPlayer}=await import('@hexlands/engine');
 const game=createGame({seed:923,ruleset:'seafarers'}),geo=analyzeMaritimeGeography(game.world),home=homeIslandId(game);
 const actions=legalActions(game).filter(action=>action.type==='buildSettlement');
 assert.ok(actions.length>0);
 for(const action of actions)assert.ok(game.world.nodes[action.nodeId]!.adjacentTileIds.some(id=>geo.islandByTile[id]===home));
 const overseas=Object.values(game.world.nodes).find(node=>node.buildable&&node.adjacentTileIds.some(id=>geo.islandByTile[id]&&geo.islandByTile[id]!==home)&&!node.adjacentTileIds.some(id=>geo.islandByTile[id]===home))!;
 assert.ok(overseas);
 assert.equal(dispatch(game,{type:'buildSettlement',playerId:currentPlayer(game).id,nodeId:overseas.id}).ok,false);
});
