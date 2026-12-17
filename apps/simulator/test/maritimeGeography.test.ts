import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,analyzeMaritimeGeography} from '@hexlands/world';
import {ISLAND_CROSSING} from '@hexlands/content';
test('scenario has separate canonical islands, sea edges and nonproducing water',()=>{
 const s=ISLAND_CROSSING,world=generateWorld(42851,s.radius,s.generation),geo=analyzeMaritimeGeography(world);
 assert.equal(Object.keys(geo.islands).length,2);
 const home=geo.islandByTile[s.mainIslandTileIds[0]!]!;
 for(const id of s.mainIslandTileIds)assert.equal(geo.islandByTile[id],home);
 assert.ok(Object.values(geo.connectionTypes).includes('coast'));
 assert.ok(Object.values(geo.connectionTypes).includes('sea'));
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='lake'){assert.equal(tile.numberToken,undefined);assert.deepEqual(tile.deposits,[]);}
 assert.deepEqual(world,generateWorld(42851,s.radius,s.generation));
});
