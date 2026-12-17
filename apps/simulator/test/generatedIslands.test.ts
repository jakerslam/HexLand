import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,homeIslandId} from '@hexlands/engine';
import {analyzeMaritimeGeography} from '@hexlands/world';
import {createIslandCrossingGeneration,createSeafarersWorldGeneration,ISLAND_CROSSING} from '@hexlands/content';

test('Seafarers grows deterministic, separated landmasses before assigning terrain',()=>{
 const shapes=new Set<string>();
 for(let seed=1;seed<=100;seed++){
  const layout=createSeafarersWorldGeneration(seed);
  assert.deepEqual(layout,createSeafarersWorldGeneration(seed));
  const game=createGame({seed,ruleset:'seafarers'}),geo=analyzeMaritimeGeography(game.world),exp=game.expansion!;
  const home=homeIslandId(game);
  assert.ok(home);
  assert.equal(geo.islands[home],12);
  assert.equal(Object.keys(geo.islands).length,2,'undiscovered land remains concealed');
  const pirate=geo.islandByTile[exp.pirateIslandTileIds![0]!];
  assert.notEqual(pirate,home);
  assert.equal(geo.islands[pirate!],3);
  for(const id of exp.pirateIslandTileIds!)assert.equal(geo.islandByTile[id],pirate);
  assert.equal(geo.islandByTile[game.robberTileId],home);
  const fog=Object.values(exp.fogTiles??{}),hiddenLand=fog.filter(t=>t.terrainId!=='lake');
  assert.equal(hiddenLand.length,3);
  assert.deepEqual(hiddenLand.map(t=>t.id).sort(),[...layout.fogLandTileIds].sort());
  const ids=new Set(hiddenLand.map(t=>t.id)),seen=new Set<string>();
  const visit=(id:string)=>{if(seen.has(id))return;seen.add(id);const [q,r]=id.split(',').map(Number);for(const other of ids){const [a,b]=other.split(',').map(Number);if(Math.max(Math.abs(q!-a!),Math.abs(r!-b!),Math.abs(q!+r!-a!-b!))===1)visit(other);}};
  visit(hiddenLand[0]!.id);assert.equal(seen.size,3,'hidden island is connected');
  for(const tile of Object.values(game.world.tiles))if(tile.terrainId==='lake'){
   assert.equal(tile.numberToken,undefined);assert.deepEqual(tile.deposits,[]);
  }
  shapes.add([...layout.pirateIslandTileIds,...layout.fogLandTileIds].sort().join('|'));
 }
 assert.ok(shapes.size>20);
 assert.equal(ISLAND_CROSSING.radius,3);
});

test('legacy Island Crossing generation retains its two-island contract',()=>{
 for(let seed=1;seed<=30;seed++){
  const layout=createIslandCrossingGeneration(seed);
  const land=Object.values(layout.generation.terrainLayout).filter(t=>t!=='lake');
  assert.equal(land.length,19);assert.equal(layout.homeTileIds.length,12);
 }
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
