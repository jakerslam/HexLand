import test from 'node:test';
import assert from 'node:assert/strict';
import {graphicsProfile} from './graphicsQuality';
import {touchGraphicsProfile} from './mobileGraphics';

test('touch graphics budget bounds expensive allocations without raising low settings',()=>{
 const high=touchGraphicsProfile(graphicsProfile('high'));
 assert.equal(high.pixelRatioCap,1.5);
 assert.equal(high.shadowResolution,1024);
 assert.ok(high.shadowHz<=6);
 const low=touchGraphicsProfile(graphicsProfile('low'));
 assert.equal(low.pixelRatioCap,1.25);
 assert.equal(low.renderScale,.85);
});
