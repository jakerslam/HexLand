import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CLOUD_ALTITUDE,cloudShadowOffset} from './driftingClouds';

test('cloud shadows move away from the sun and scale with altitude',()=>{
 const low=cloudShadowOffset(1,{x:1,y:0,z:2});
 const high=cloudShadowOffset(2,{x:1,y:0,z:2});
 assert.ok(low.x<0);assert.equal(Math.abs(low.y),0);assert.equal(high.x,low.x*2);
 assert.ok(CLOUD_ALTITUDE.mean>CLOUD_ALTITUDE.variation);
});
test('low sunlight keeps shadows within a bounded distance',()=>{
 const offset=cloudShadowOffset(2.45,{x:1,y:1,z:.001});
 assert.ok(Math.hypot(offset.x,offset.y)<=3.200001);
 assert.deepEqual(cloudShadowOffset(2,{x:0,y:0,z:1}),{x:-0,y:-0});
});
