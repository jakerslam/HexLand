import test from 'node:test';
import assert from 'node:assert/strict';
import {LIGHTING_SCENES,LIGHTING_SCENE_PHASE,normalizeEnvironment} from '../src/environment';
import {sampleAtmosphere} from '../src/atmosphere';
import {worldSolarLighting} from '../src/worldClock';

test('lighting scenes have valid phases and survive settings normalization',()=>{
 for(const scene of LIGHTING_SCENES){
  assert.equal(normalizeEnvironment({lightingScene:scene}).lightingScene,scene);
  if(scene!=='live')assert.ok(LIGHTING_SCENE_PHASE[scene]>=0&&LIGHTING_SCENE_PHASE[scene]<1);
 }
 assert.equal(normalizeEnvironment({lightingScene:'invalid' as never}).lightingScene,'live');
 assert.ok(worldSolarLighting(LIGHTING_SCENE_PHASE.night,'dayNight').sunIntensity<
  worldSolarLighting(LIGHTING_SCENE_PHASE.midday,'dayNight').sunIntensity);
});
test('gentle rainfall has precipitation without storm intensity',()=>{
 const rain=sampleAtmosphere(42,{x:0,y:0},1,'rainfall');
 const storm=sampleAtmosphere(42,{x:0,y:0},1,'rainstorm');
 assert.ok(rain.precipitationIntensity>0&&rain.precipitationIntensity<storm.precipitationIntensity);
 assert.equal(rain.stormIntensity,0);
 assert.ok(storm.stormIntensity>0);
});
