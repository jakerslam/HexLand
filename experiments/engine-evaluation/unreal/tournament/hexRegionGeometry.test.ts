import assert from 'node:assert/strict';
import test from 'node:test';
import {flatTopHexPoint,flatTopHexRadialEdge,HEX_REGION_SIDE_SAMPLES} from './hexRegionGeometry';

test('flat-top region cells have six corners aligned to the axial grid',()=>{
 assert.equal(HEX_REGION_SIDE_SAMPLES,6);
 const corners=Array.from({length:6},(_,i)=>flatTopHexPoint([0,0],i*Math.PI/3,1));
 for(const [x,y] of corners)assert.ok(Math.abs(Math.hypot(x,y)-1)<1e-12);
 assert.ok(Math.abs(flatTopHexRadialEdge(Math.PI/6)-Math.sqrt(3)/2)<1e-12);
});

test('flat-top neighboring hexes meet on their shared side',()=>{
 const neighborDistance=Math.hypot(1.5,Math.sqrt(3)/2);
 const sharedSideApothem=flatTopHexRadialEdge(Math.PI/6);
 assert.ok(Math.abs(neighborDistance-2*sharedSideApothem)<1e-12);
});

