import test from 'node:test';
import assert from 'node:assert/strict';
import {graphicsProfile,graphicsPixelRatio} from '../src/graphicsQuality';
test('graphics profiles bound resolution and preserve explicit custom water quality',()=>{
 const low=graphicsProfile('low'),high=graphicsProfile('high'),ultra=graphicsProfile('ultra');
 assert.ok(low.shadowResolution<high.shadowResolution&&high.shadowResolution<ultra.shadowResolution);
 assert.equal(graphicsPixelRatio(3,low),1.25);
 assert.equal(graphicsPixelRatio(1,high),1.25);
 assert.equal(graphicsProfile('custom','medium').water,'medium');
});

import {AdaptiveResolution} from '../src/graphicsQuality';
test('adaptive resolution degrades gradually, recovers slowly and ignores suspended frames',()=>{
 const controller=new AdaptiveResolution();
 const frames=(seconds:number,dt:number)=>{for(let i=0;i<Math.ceil(seconds/dt);i++)controller.update(dt);};
 frames(12,.04);assert.equal(controller.scale,.65);
 controller.update(5);assert.equal(controller.scale,.65);
 frames(6.1,1/60);assert.equal(controller.scale,.7);
 frames(60,1/60);assert.equal(controller.scale,1);
 controller.reset();assert.equal(controller.scale,1);
});
