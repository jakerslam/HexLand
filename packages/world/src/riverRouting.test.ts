import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {WorldGraph} from './index';
import {routeRiverControls} from './riverRouting';

const world={tiles:{
 '0,0':{q:0,r:0,terrainId:'mountain'},
 '1,0':{q:1,r:0,terrainId:'clay'},
 '2,0':{q:2,r:0,terrainId:'desert'}
}} as unknown as WorldGraph;

test('mountain sources use a downstream flank and preserve the course',()=>{
 const course=['0,0','1,0','2,0'];
 const controls=routeRiverControls(world,course,(_x,y)=>y);
 const start=controls[0]!;
 assert.ok(Math.hypot(start.x,start.y)>.8);
 assert.ok(start.x*1.5+start.y*Math.sqrt(3)/2>0);
 assert.ok(start.y<0,'the lower flank is preferred');
 assert.deepEqual(course,['0,0','1,0','2,0']);
 assert.deepEqual(controls,routeRiverControls(world,course,(_x,y)=>y));
 assert.deepEqual(controls[2],{x:1.5,y:Math.sqrt(3)/2});
});

test('missing courses are rejected without invalid coordinates',()=>{
 assert.deepEqual(routeRiverControls(world,['0,0'],()=>0),[]);
 assert.deepEqual(routeRiverControls(world,['0,0','missing'],()=>0),[]);
});
