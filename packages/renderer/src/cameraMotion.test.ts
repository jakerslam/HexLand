import test from 'node:test';
import assert from 'node:assert/strict';
import {interpolateCamera,smoothCameraZoom} from './cameraMotion';

test('camera motion eases, zooms proportionally and takes the short compass path',()=>{
 const a={x:0,y:0,zoom:1,rotation:Math.PI-.1,tilt:.5};
 const b={x:10,y:4,zoom:4,rotation:-Math.PI+.1,tilt:.8};
 const middle=interpolateCamera(a,b,.5);
 assert.equal(middle.x,5);assert.equal(middle.y,2);
 assert.ok(Math.abs(middle.zoom-2)<1e-9);
 assert.ok(Math.abs(middle.rotation-Math.PI)<1e-9);
 assert.ok(interpolateCamera(a,b,.01).x<.001);
 assert.equal(interpolateCamera(a,b,-1).x,0);
 assert.equal(interpolateCamera(a,b,2).x,10);
});

test('wheel zoom converges consistently across frame rates',()=>{
 const slow=smoothCameraZoom(1,2,.1);
 let fast=1;
 for(let i=0;i<10;i++)fast=smoothCameraZoom(fast,2,.01);
 assert.ok(slow>1&&slow<2);
 assert.ok(Math.abs(slow-fast)<1e-9);
 assert.equal(smoothCameraZoom(1,2,5),2);
 assert.equal(smoothCameraZoom(1,0,1),1);
});
