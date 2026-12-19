import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_DRIFTING_CLOUDS,MIN_RAIN_CLOUD_ALTITUDE,packRainClouds,type RainCloud} from './rainCloudData';
import {tryWeatherPresentation} from './optionalWeather';

const cloud:RainCloud={x:2,y:3,altitude:2,radiusX:1,radiusY:.5,precipitation:.8};
test('rain cloud buffer initializes every slot, including unused slots',()=>{
 const data=new Float32Array(MAX_DRIFTING_CLOUDS*8).fill(NaN);
 const packed=packRainClouds(data,[cloud]);
 assert.deepEqual(packed,{count:1,active:1});
 assert.ok(data.every(Number.isFinite));
 assert.equal(data[2],2);
 assert.equal(data[6],1);
 assert.equal(data[7],0);
 assert.equal(data[MAX_DRIFTING_CLOUDS*4],1);
 assert.throws(()=>packRainClouds(new Float32Array(4),[]),RangeError);
});
test('invalid heights and coordinates cannot reach the shader',()=>{
 const data=new Float32Array(MAX_DRIFTING_CLOUDS*8);
 const packed=packRainClouds(data,[{...cloud,altitude:0},{...cloud,x:NaN},{...cloud,altitude:Infinity}]);
 assert.equal(packed.active,0);
 for(let i=0;i<MAX_DRIFTING_CLOUDS;i++)assert.ok(data[i*4+2]!>=MIN_RAIN_CLOUD_ALTITUDE);
});
test('cloud capacity is bounded and only precipitating clouds are active',()=>{
 const data=new Float32Array(MAX_DRIFTING_CLOUDS*8);
 const packed=packRainClouds(data,Array.from({length:80},(_,i)=>({...cloud,precipitation:i%2?0:2})));
 assert.deepEqual(packed,{count:40,active:20});
 assert.equal(data[3],1);
});
test('weather initialization or update failure is reported without aborting the caller',()=>{
 const messages:string[]=[];
 const result=tryWeatherPresentation('rain initialization',()=>{throw Error('failed');},message=>messages.push(message));
 assert.equal(result,null);
 assert.deepEqual(messages,['HexLand weather rain initialization failed']);
 assert.equal(tryWeatherPresentation('cloud update',()=>true),true);
});
