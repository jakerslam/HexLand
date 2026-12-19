import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {ambientTourDuration,ambientTourLocations,ambientTourStops} from '../src/ambientTour';

test('tour excludes concealed terrain and returns to the original view',()=>{
 const state=createGame({seed:42851}),tile=Object.values(state.world.tiles)[0]!;
 Object.assign(state,{expansion:{...state.expansion,fogTiles:{[tile.id]:true}}});
 const locations=ambientTourLocations(state);
 assert.ok(!locations.some(p=>p.x===1.5*tile.q&&p.y===Math.sqrt(3)*(tile.r+tile.q/2)));
 const start={x:0,y:0,zoom:1,rotation:0,tilt:.6};
 const stops=ambientTourStops(start,locations);
 assert.deepEqual(stops[0],start);assert.deepEqual(stops.at(-1),start);
 assert.ok(stops.length>2&&stops.length<=7);
 assert.ok(stops.slice(1,-1).every(p=>p.zoom>start.zoom));
 assert.ok(ambientTourDuration(start,{...start,x:10000})<=12000);
});
