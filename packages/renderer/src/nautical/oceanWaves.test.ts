import test from 'node:test';
import assert from 'node:assert/strict';
import {oceanWaveletScale} from './oceanWaves';

test('ocean wavelets grow from half size to twice that size at mid fade',()=>{
 assert.ok(Math.abs(oceanWaveletScale(0)-.5)<1e-12);
 assert.equal(oceanWaveletScale(.5),1);
 assert.ok(Math.abs(oceanWaveletScale(1)-.5)<1e-12);
 assert.ok(oceanWaveletScale(.25)>.5&&oceanWaveletScale(.25)<1);
 assert.ok(Math.abs(oceanWaveletScale(-1)-.5)<1e-12);
 assert.ok(Math.abs(oceanWaveletScale(2)-.5)<1e-12);
});
