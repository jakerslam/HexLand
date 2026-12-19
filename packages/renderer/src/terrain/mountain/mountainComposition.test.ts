import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {composeMountain} from './mountainComposition';
import {DEFAULT_GEOLOGY} from '@hexlands/world';

test('connected ridge directions vary deterministically and retain the previous composition',()=>{
 const world=createGame({seed:42851}).world;
 const connected={...world,geology:{...DEFAULT_GEOLOGY,variedRidges:true}};
 const previous={...world,geology:{...DEFAULT_GEOLOGY,variedRidges:false}};
 const tiles=Object.values(world.tiles).filter(t=>t.terrainId==='mountain');
 const angles=tiles.map(t=>composeMountain(connected,t).peaks[0]?.rotation);
 assert.ok(new Set(angles).size>1);
 assert.ok(tiles.some(t=>JSON.stringify(composeMountain(connected,t).peaks)!==JSON.stringify(composeMountain(previous,t).peaks)));
 for(const t of tiles)assert.deepEqual(composeMountain(connected,t),composeMountain(connected,t));
});
