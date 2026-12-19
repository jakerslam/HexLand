import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {generateWorld,sampleAtmosphere} from '@hexlands/world';
import {createDriftingClouds} from './driftingClouds';
import {createRain} from './rain';
import {createWeatherField} from './weatherField';
import {MAX_DRIFTING_CLOUDS,MIN_RAIN_CLOUD_ALTITUDE} from './rainCloudData';

test('weather initializes safely and updates clouds before rain at every board size',()=>{
 for(const radius of [2,3,4,8]){
  const world=generateWorld(42,radius,{terrainCounts:{forest:4,pasture:4,mountain:3,lake:1},productivityWeights:{5:1}});
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera();
  const field=createWeatherField(world);
  // Even invalid authored altitudes cannot produce a zero modulo divisor.
  const clouds=createDriftingClouds(scene,world,{mean:0,variation:0});
  const rain=createRain(scene,world,field,clouds.rainClouds);
  const mesh=scene.getObjectByName('WeatherRain') as THREE.LineSegments<THREE.BufferGeometry,THREE.ShaderMaterial>;
  const uniforms=mesh.material.uniforms;
  const speeds=mesh.geometry.getAttribute('speedSeed'),tips=mesh.geometry.getAttribute('tip');
  for(let i=0;i<speeds.count;i+=2){
   assert.equal(speeds.getX(i),speeds.getX(i+1),'both endpoints share one fall speed');
   assert.equal(tips.getX(i),0);assert.equal(tips.getX(i+1),1);
  }
  assert.equal(clouds.rainClouds.length<=MAX_DRIFTING_CLOUDS,true);
  assert.ok(clouds.rainClouds.every(c=>c.altitude>=MIN_RAIN_CLOUD_ALTITUDE));
  const sample=(x:number,y:number)=>sampleAtmosphere(42,{x,y},0,'rainstorm');
  field.update(0,'rainstorm');
  clouds.update(.1,0,1,camera,null,800,600,false,0,undefined,1,.88,sample);
  rain.update(1,1,0,1);
  assert.ok(uniforms.uActiveCloudCount!.value>0);
  const before=clouds.rainClouds.map(c=>c.precipitation);
  clouds.update(0,0,1,camera,{x:400,y:300},800,600,true,0,undefined,1,.88,sample);
  assert.deepEqual(clouds.rainClouds.map(c=>c.precipitation),before);
  const clear=(x:number,y:number)=>sampleAtmosphere(42,{x,y},0,'clear');
  clouds.update(.1,0,1,camera,null,800,600,true,0,undefined,0,0,clear);
  assert.ok(clouds.rainClouds.some(c=>c.precipitation>0),'rain fades out after clearing');
  for(let i=0;i<100;i++)clouds.update(.1,0,1,camera,null,800,600,true,0,undefined,0,0,clear);
  field.update(0,'clear');rain.update(2,0,0,1);
  assert.equal(mesh.visible,false);
  rain.dispose();clouds.dispose();field.dispose();
 }
});
