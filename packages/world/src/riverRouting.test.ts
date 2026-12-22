import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {WorldGraph} from './index';
import {routeRiverControls,smoothRiverControls} from './riverRouting';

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


test('river controls pass beside an intermediate mountain',()=>{
 const middleMountain={tiles:{
  '0,0':{q:0,r:0,terrainId:'clay'},
  '1,0':{q:1,r:0,terrainId:'mountain'},
  '2,0':{q:2,r:0,terrainId:'desert'}
 }} as unknown as WorldGraph;
 const controls=routeRiverControls(middleMountain,['0,0','1,0','2,0'],(x,y)=>{
  const center={x:1.5,y:Math.sqrt(3)/2},distance=Math.hypot(x-center.x,y-center.y);
  return distance<.72?1-distance/.72:0;
 });
 const mountainCenter={x:1.5,y:Math.sqrt(3)/2};
 const flank=controls.find(p=>Math.hypot(p.x-mountainCenter.x,p.y-mountainCenter.y)>.7&&
  Math.hypot(p.x-mountainCenter.x,p.y-mountainCenter.y)<1);
 assert.ok(flank,'the river uses a mountain-side control');
 assert.ok(controls.every(p=>Math.hypot(p.x-mountainCenter.x,p.y-mountainCenter.y)>.7));
});

test('smoothed samples retain endpoints and stay deterministic',()=>{
 const controls=routeRiverControls(world,['0,0','1,0','2,0'],(_x,y)=>y),samples=smoothRiverControls(controls,8);
 assert.equal(samples.length,(controls.length-1)*8+1);
 assert.deepEqual(samples[0],controls[0]);
 assert.deepEqual(samples.at(-1),controls.at(-1));
 assert.deepEqual(samples,smoothRiverControls(controls,8));
});
