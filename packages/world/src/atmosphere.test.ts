import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleAtmosphere} from './atmosphere';

test('atmosphere is seeded, spatially continuous and independent of sampling order',()=>{
 const sample=(x:number,y:number,t=1.4)=>sampleAtmosphere(42851,{x,y},t);
 const a=sample(2,3);
 assert.deepEqual(a,sample(2,3));
 assert.notDeepEqual(a,sample(12,3));
 assert.ok(Math.abs(a.cloudCoverage-sample(2.0001,3).cloudCoverage)<.001);
 assert.ok(Math.abs(sample(2,3,1-1e-7).cloudCoverage-sample(2,3,1+1e-7).cloudCoverage)<.001);
});
test('terrain modifies local temperature and humidity while overrides remain predictable',()=>{
 const low=sampleAtmosphere(1,{x:0,y:0},2,'rainstorm');
 const high=sampleAtmosphere(1,{x:0,y:0},2,'rainstorm',{elevation:2,coastal:1,exposure:1});
 assert.ok(high.temperature<low.temperature);
 assert.ok(high.humidity>=low.humidity);
 assert.ok(high.windSpeed>low.windSpeed);
 assert.equal(low.precipitation,'rain');
 assert.equal(sampleAtmosphere(1,{x:0,y:0},2,'clear').precipitation,'none');
});
