import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceFieldActivity,fieldActivityTarget} from './fieldActivity';

test('blocked fields retain one resting worker and concealed fields reveal none',()=>{
 assert.equal(fieldActivityTarget(false,2,false,false),1);
 assert.equal(fieldActivityTarget(true,0,false,false),1);
 assert.equal(fieldActivityTarget(true,1,false,false),0);
 assert.equal(fieldActivityTarget(true,1,true,false),1);
 for(const blocked of [false,true])for(const commuting of [false,true])
  assert.equal(fieldActivityTarget(blocked,0,commuting,true),0);
});

test('field activity settles smoothly and supports immediate reduced-motion changes',()=>{
 const faded=advanceFieldActivity(1,0,.1,false);
 assert.ok(faded>0&&faded<1);
 assert.ok(advanceFieldActivity(faded,0,.1,false)<faded);
 assert.ok(advanceFieldActivity(faded,1,.1,false)>faded);
 assert.equal(advanceFieldActivity(1,0,0,true),0);
 assert.equal(advanceFieldActivity(0,1,0,true),1);
});
