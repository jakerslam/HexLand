import test from 'node:test';
import assert from 'node:assert/strict';
import {TERRAIN_TRANSITION_PRESETS} from '@hexlands/world';
import {playableLandscapeTransitions} from '../src/landscapePreview';

test('ordinary and protected alpha presentation preserve the classic settings exactly',()=>{
 for(const amount of [0,25,75,100])for(const [dev,query] of [[false,'?landscapeBlendPreview=1'],[true,''],[true,'?landscapeBlendPreview=0']] as const){
  assert.deepEqual(playableLandscapeTransitions(amount,dev,query),{...TERRAIN_TRANSITION_PRESETS.classic,enabled:amount>0,width:.42*amount/75});
 }
});
test('development-only landscape preview reuses the natural preset and retains user strength and off switch',()=>{
 const query='?landscapeBlendPreview=1';
 assert.deepEqual(playableLandscapeTransitions(75,true,query),TERRAIN_TRANSITION_PRESETS.natural);
 for(const amount of [0,25,100]){
  const profile=playableLandscapeTransitions(amount,true,query);
  assert.equal(profile.enabled,amount>0);
  assert.equal(profile.width,.58*amount/75);
 }
 assert.equal(TERRAIN_TRANSITION_PRESETS.classic.width,.42);
});
