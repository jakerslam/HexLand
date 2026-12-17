import test from 'node:test';
import assert from 'node:assert/strict';
import {createVehicleRoute,roadVehiclePath,sampleVehicleRoute,wheelAngle} from './vehicleMotion';

test('vehicle routes preserve endpoints and round corners',()=>{
 const route=createVehicleRoute([{x:0,y:0},{x:1,y:0},{x:1,y:1}],.2);
 assert.ok(route.length<2&&route.length>1.8);
 assert.deepEqual([sampleVehicleRoute(route,0).x,sampleVehicleRoute(route,0).y],[0,0]);
 const end=sampleVehicleRoute(route,100);assert.equal(end.x,1);assert.equal(end.y,1);
 const turn=sampleVehicleRoute(route,route.length/2);assert.ok(turn.heading>0&&turn.heading<Math.PI/2);
});
test('wheel rotation follows traveled distance and handles degenerate paths',()=>{
 assert.equal(wheelAngle(Math.PI*2,1),Math.PI*2);assert.equal(wheelAngle(10,0),0);
 assert.equal(createVehicleRoute([{x:1,y:1},{x:1,y:1}]).length,0);
});

test('vehicle paths use connected roads and reject disconnected networks',()=>{
 const world={nodes:{
  a:{x:0,y:0,adjacentTileIds:['from']},b:{x:1,y:0,adjacentTileIds:[]},
  c:{x:2,y:0,adjacentTileIds:['to']}
 },connections:{ab:{fromNodeId:'a',toNodeId:'b'},bc:{fromNodeId:'b',toNodeId:'c'}}};
 assert.deepEqual(roadVehiclePath(world,{ab:true,bc:true},'from','to'),[{x:0,y:0},{x:1,y:0},{x:2,y:0}]);
 assert.equal(roadVehiclePath(world,{ab:true},'from','to'),undefined);
});
