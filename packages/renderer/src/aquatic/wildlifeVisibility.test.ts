import assert from 'node:assert/strict';
import {test} from 'node:test';
import {timeWithoutWildlife,WILDLIFE_REFIT_DELAY} from './wildlifeVisibility';

test('a sighting stays active while the camera bobs across its edge',()=>{
 let offscreen=0;
 for(let frame=0;frame<120;frame++){
  offscreen=timeWithoutWildlife(offscreen,frame%4===0,1/60);
  assert.ok(offscreen<WILDLIFE_REFIT_DELAY);
 }
 for(let frame=0;frame<60;frame++)offscreen=timeWithoutWildlife(offscreen,false,1/60);
 assert.ok(offscreen>=WILDLIFE_REFIT_DELAY);
 assert.equal(timeWithoutWildlife(offscreen,true,1/60),0);
});
