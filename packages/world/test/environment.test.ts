import test from 'node:test';
import assert from 'node:assert/strict';
import {bearingVector,vectorBearing,normalizeBearing,oppositeBearing,interpolateBearing,signedBearingDifference,hexNeighborBearing,cameraRelativeBearing,boardAngleFromBearing,bearingFromBoardAngle,ENVIRONMENT_DEFAULTS,normalizeEnvironment,sampleEnvironment,EnvironmentClock,respondBearing} from '../src';

const close=(a:number,b:number,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
test('geographic bearings and board axes agree',()=>{
 for(const bearing of [0,45,90,135,180,225,270,315,359])close(signedBearingDifference(bearing,vectorBearing(bearingVector(bearing))),0);
 assert.deepEqual(bearingVector(0),{x:0,y:1});
 assert.equal(normalizeBearing(-10),350);assert.equal(oppositeBearing(90),270);
 assert.equal(interpolateBearing(350,10,.5),0);close(signedBearingDifference(10,350),-20);
 close(bearingFromBoardAngle(boardAngleFromBearing(45)),45);
 close(hexNeighborBearing(1,0),60);close(cameraRelativeBearing(0,90),270);
});
test('daylight cycles continuously and stays above the horizon',()=>{
 const c=ENVIRONMENT_DEFAULTS;
 for(let t=0;t<1800;t+=5){const e=sampleEnvironment(t,c);assert.ok(e.solarElevation>=c.minElevation&&e.solarElevation<=c.maxElevation);close(Math.hypot(e.sunDirection.x,e.sunDirection.y,e.sunDirection.z),1);}
 const a=sampleEnvironment(0,c),b=sampleEnvironment(c.cycleSeconds,c);
 close(signedBearingDifference(a.solarBearing,b.solarBearing),0);close(a.solarElevation,b.solarElevation);
 assert.ok(Math.abs(signedBearingDifference(sampleEnvironment(899.99,c).solarBearing,a.solarBearing))<.01);
 const fixed=normalizeEnvironment({...c,dynamicSun:false,solarStart:42,solarElevation:31});
 assert.equal(sampleEnvironment(10,fixed).solarBearing,42);assert.equal(sampleEnvironment(900,fixed).solarElevation,31);
});
test('wind is deterministic, bounded and crosses north smoothly',()=>{
 const c=normalizeEnvironment({...ENVIRONMENT_DEFAULTS,windOrigin:350,prevailingWind:10,maxTurnRate:1,calmProbability:1});
 let previous=sampleEnvironment(0,c),maxGust=0,minWind=Infinity;
 for(let t=.25;t<1200;t+=.25){
  const e=sampleEnvironment(t,c);
  assert.deepEqual(e,sampleEnvironment(t,c));
  assert.ok(Math.abs(signedBearingDifference(previous.windOrigin,e.windOrigin))<=c.maxTurnRate*.25+1e-7);
  assert.equal(oppositeBearing(e.windOrigin),e.windTravel);
  assert.ok(e.windIntensity>=0&&e.windIntensity<=2);close(Math.hypot(e.windVelocity.x,e.windVelocity.y),e.windIntensity);
  maxGust=Math.max(maxGust,e.gust);minWind=Math.min(minWind,e.windIntensity);previous=e;
 }
 assert.ok(maxGust>0);assert.ok(minWind<.1);
 close(respondBearing(350,10,1,1),2.6424111766,1e-7);
});
test('clock pauses, seeks and caps suspended frames',()=>{
 const clock=new EnvironmentClock(),c=ENVIRONMENT_DEFAULTS;
 close(clock.advance(10,c),.1);close(clock.advance(1,c,true),.1);
 clock.seek(30);close(clock.advance(.05,{...c,speed:2}),30.1);
 clock.seek(NaN);assert.equal(clock.time,0);
});
