import test from 'node:test';
import assert from 'node:assert/strict';
import {PORT_DOCK,portBerth} from '../src/nautical/portDock';

test('ships berth across the seaward dock face with hull clearance',()=>{
 const berth=portBerth({x:-.5,y:0},{x:.5,y:0},{x:0,y:-1},.3);
 assert.deepEqual(berth.outward,{x:0,y:1});
 assert.ok(Math.abs(berth.ship.x)<1e-9);
 assert.ok(Math.abs(berth.ship.y-.3/2-(PORT_DOCK.centerOffset+PORT_DOCK.length/2)-PORT_DOCK.berthGap)<1e-9);
 assert.ok(Math.abs(Math.cos(berth.shipRotation-Math.PI/2)-1)<1e-9);
});
test('berth orientation follows rotated coastlines',()=>{
 const berth=portBerth({x:0,y:-.5},{x:0,y:.5},{x:-1,y:0},.3);
 assert.ok(berth.ship.x>berth.dock.x);
 assert.ok(Math.abs(berth.ship.y)<1e-9);
 assert.ok(Math.abs(Math.sin(berth.shipRotation-Math.PI))<1e-9);
});
test('berth uses measured hull side at the longitudinal midpoint',()=>{
 const a={x:-.5,y:0},b={x:.5,y:0},center={x:0,y:-1};
 const berth=portBerth(a,b,center,.4,.12);
 assert.equal(berth.ship.x,0);
 assert.ok(Math.abs(berth.ship.y-.12-PORT_DOCK.berthGap-(PORT_DOCK.centerOffset+PORT_DOCK.length/2))<1e-9);
});
