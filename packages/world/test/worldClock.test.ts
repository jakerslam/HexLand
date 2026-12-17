import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorldClock,advanceWorldClock,worldClockReading,worldSolarLighting,worldMoonLighting} from '../src';
test('turn, round, preview and frozen clocks advance independently',()=>{
 const turn=createWorldClock();
 assert.deepEqual(worldClockReading(turn),{day:1,minute:480,phase:1/3});
 assert.equal(worldClockReading(advanceWorldClock(turn,{type:'turnCompleted'})).minute,540);
 assert.equal(advanceWorldClock(turn,{type:'roundCompleted'}),turn);
 const round=createWorldClock({mode:'round'});
 assert.equal(advanceWorldClock(round,{type:'roundCompleted'}).elapsedMinutes,240);
 const preview=createWorldClock({mode:'continuous'});
 assert.equal(advanceWorldClock(preview,{type:'previewElapsed',minutes:12}).elapsedMinutes,12);
 assert.equal(advanceWorldClock(createWorldClock({mode:'frozen'}),{type:'turnCompleted'}).elapsedMinutes,0);
 assert.equal(worldClockReading(createWorldClock({startMinute:1500})).day,2);
 assert.throws(()=>createWorldClock({dayMinutes:0}),RangeError);
});
test('lighting modes preserve readable daylight and distinguish night',()=>{
 assert.deepEqual(worldSolarLighting(0,'fixed'),worldSolarLighting(.5,'fixed'));
 assert.ok(worldSolarLighting(0,'daylight').solarElevation>0);
 assert.equal(worldSolarLighting(0,'dayNight').sunIntensity,0);
 assert.ok(worldSolarLighting(.5,'dayNight').sunIntensity>1);
});

test('moonlight is bounded, normalized and absent in daylight',()=>{
 for(let i=0;i<100;i++){
  const moon=worldMoonLighting(i/100),d=moon.direction;
  assert.ok(Math.abs(Math.hypot(d.x,d.y,d.z)-1)<1e-9);
  assert.ok(moon.intensity>=0&&moon.intensity<=.32);
 }
 assert.equal(worldMoonLighting(.5).intensity,0);
 assert.ok(worldMoonLighting(0).intensity>0);
});
