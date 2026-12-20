import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatchExpedition} from '../../../packages/engine/src/index';
import {createStandardMap} from './standardMaps';
import {expeditionChoices} from './expeditionChoices';

test('expedition menu offers executable movement and build commands without mutating state',()=>{
 const map=createStandardMap({mode:'explorersPirates',scenario:'landHo',seed:123,radius:3,geography:'legacy',binding:'flat'});
 if(map.kind!=='expedition')throw Error('Expected expedition');
 const state=structuredClone(map.state);state.phase='tradeBuild';
 for(const phase of ['tradeBuild','movement'] as const){
  state.phase=phase;
  const before=structuredClone(state),choices=expeditionChoices(state);
  assert.ok(choices.length>0);
  for(const {command} of choices)assert.equal(dispatchExpedition(state,command).ok,true);
  assert.deepEqual(state,before);
 }
});
