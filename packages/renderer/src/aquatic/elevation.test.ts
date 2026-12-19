import test from 'node:test';
import assert from 'node:assert/strict';
import {fishElevation} from './shoals';
import {PORT_DOCK} from '../nautical/portDock';

test('fish stay below the shared wave surface and dock waterline',()=>{
 for(const wave of [-.05,0,.05])for(const depth of [.10,.14,.18]){
  assert.equal(fishElevation(wave,depth),PORT_DOCK.waterline+wave-depth);
  assert.ok(fishElevation(wave,depth)<PORT_DOCK.waterline+wave);
 }
});
