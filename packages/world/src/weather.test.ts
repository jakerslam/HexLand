import test from 'node:test';
import assert from 'node:assert/strict';
import {weatherForDay,WEATHER_IDS,WEATHER_CONFIGS} from './weather';
import {normalizeEnvironment} from './environment';
test('daily weather is seeded, repeatable and varies across days',()=>{
 const days=Array.from({length:300},(_,i)=>weatherForDay(42851,i+1));
 assert.deepEqual(days[15],weatherForDay(42851,16));
 assert.equal(new Set(days.map(d=>d.id)).size,4);
 for(const day of days){assert.ok(day.wind>=day.config.windMin);assert.ok(day.wind<=day.config.windMax);}
});
test('weather overrides and defaults are valid',()=>{
 for(const id of WEATHER_IDS)assert.equal(weatherForDay(5,12,id).id,id);
 assert.equal(normalizeEnvironment({weatherMode:'rainstorm'}).weatherMode,'rainstorm');
 assert.equal(normalizeEnvironment({weatherMode:'bad' as never}).weatherMode,'daily');
 assert.ok(WEATHER_CONFIGS.rainstorm.windMin>WEATHER_CONFIGS.clear.windMax);
 assert.equal(WEATHER_CONFIGS.clear.cloudCover,0);
});
