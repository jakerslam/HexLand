import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/index';
import {NEW_SHORES_HOME,NEW_SHORES_ROBBER,NEW_SHORES_PIRATE} from '../src/headingNewShores';
import {analyzeMaritimeGeography} from '@hexlands/world';

test('Heading for New Shores uses fixed terrain, numbers, ports and starting markers',()=>{
 const a=createGame({seed:1,ruleset:'seafarers',seafarersPreset:'newShores'});
 const b=createGame({seed:999,ruleset:'seafarers',seafarersPreset:'newShores'});
 assert.deepEqual(a.world.tiles,b.world.tiles);
 const land=Object.values(a.world.tiles).filter(t=>t.terrainId!=='lake');
 assert.equal(land.length,22);
 assert.equal(land.filter(t=>t.goldField).length,2);
 assert.equal(land.filter(t=>t.numberToken!==undefined).length,22);
 assert.equal(a.robberTileId,NEW_SHORES_ROBBER);
 assert.equal(a.expansion!.pirateTileId,NEW_SHORES_PIRATE);
 assert.equal(a.expansion!.homeTileId,NEW_SHORES_HOME);
 assert.equal(Object.keys(a.expansion!.fogTiles??{}).length,0);
 const geo=analyzeMaritimeGeography(a.world);
 assert.deepEqual(Object.values(geo.islands).sort((x,y)=>x-y),[2,2,4,14]);
 assert.equal(a.ports.length,8);
 assert.equal(a.ports.filter(p=>p.ratio===2).length,5);
 assert.equal(new Set(a.ports.map(p=>p.connectionId)).size,8);
 for(const port of a.ports)assert.equal(geo.connectionTypes[port.connectionId],'coast');
});
