import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generateWorld} from '../../world/src/index';
import {coastlineForWorld,COASTAL_BEACH_WIDTH} from '../src/terrain/transitions/coastline';
import {advanceNavigationTime,buildNavigableWater,createIslandCircuit,createNavigationPilot,isNavigablePoint,sweptHullIsNavigable,chooseNavigationHeading,stepNavigationFleet,type NavigableWater} from '../src/nautical/navigation';
import {CLASSIC_SAILBOAT} from '../src/nautical/vesselConfig';
import {createVesselState,stepVessel} from '../src/nautical/vesselMotion';
import {angleDifference,sailingPropulsion} from '../src/nautical/sailingPhysics';

const generation={terrainCounts:{forest:4,clay:3,mountain:3,farmland:4,pasture:4,desert:1},productivityWeights:{5:1}};
const openWater=():NavigableWater=>({land:[],beach:[],routeRadius:10,worldSeed:1,spatialIndex:new Map()});

test('navigation uses cached rendered coast and the full beach extension',()=>{
 const world=generateWorld(42,0,{terrainCounts:{forest:1},productivityWeights:{5:1}}),water=buildNavigableWater(world);
 assert.equal(buildNavigableWater(world),water);
 assert.equal(isNavigablePoint(water,{x:0,y:0}),false);
 const section=coastlineForWorld(world).sections.find(section=>section.length===9)!,sample=section[4]!;
 const at=(distance:number)=>({x:sample.x+sample.normal.x*distance,y:sample.y+sample.normal.y*distance});
 assert.equal(isNavigablePoint(water,at(COASTAL_BEACH_WIDTH*.5)),false);
 assert.equal(isNavigablePoint(water,at(COASTAL_BEACH_WIDTH+.05)),true);
 assert.equal(isNavigablePoint(water,at(COASTAL_BEACH_WIDTH+.05),.1),false);
});

test('oriented bow and swept hull cannot cross the coast while the center remains in water',()=>{
 const world=generateWorld(3,0,{terrainCounts:{forest:1},productivityWeights:{5:1}}),water=buildNavigableWater(world),sample=coastlineForWorld(world).sections.find(section=>section.length===9)![4]!;
 const center={x:sample.x+sample.normal.x*(COASTAL_BEACH_WIDTH+.25),y:sample.y+sample.normal.y*(COASTAL_BEACH_WIDTH+.25)},inward=Math.atan2(-sample.normal.y,-sample.normal.x);
 assert.equal(isNavigablePoint(water,center),true);
 assert.equal(sweptHullIsNavigable(water,center,inward,center,inward,CLASSIC_SAILBOAT),false);
 assert.equal(sweptHullIsNavigable(water,{x:-3,y:0},0,{x:3,y:0},0,CLASSIC_SAILBOAT),false);
 assert.equal(sweptHullIsNavigable(water,{x:3,y:3},0,{x:4,y:3},0,CLASSIC_SAILBOAT),true);
});

test('spawning rejects occupied locations and steering avoids a stationary port',()=>{
 const water=openWater(),route={direction:1 as const,radius:5,waypoints:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}]};
 const port={x:0,y:0,radius:.5,id:'port'},pilot=createNavigationPilot(water,route,0,.1,[port],CLASSIC_SAILBOAT)!;
 assert.equal(pilot.routeIndex,1);
 const motion=createVesselState(-6,0,0,.15),choice=chooseNavigationHeading(water,motion,0,Math.PI/2,[{...port,x:-3.8}],CLASSIC_SAILBOAT,-1);
 assert.equal(choice.safe,true);assert.equal(choice.state,'AvoidingCollision');assert.ok(Math.abs(angleDifference(0,choice.heading))>.1);
});

test('upwind headings get a feasible alternative and turning remains bounded',()=>{
 const water=openWater(),motion=createVesselState(0,0,0,.05),choice=chooseNavigationHeading(water,motion,0,Math.PI,[],CLASSIC_SAILBOAT,-1);
 assert.ok(sailingPropulsion(choice.heading,Math.PI,.72,CLASSIC_SAILBOAT)>.1);
 for(let i=0;i<1200;i++){stepVessel(motion,Math.PI,0,.72,.05,CLASSIC_SAILBOAT);assert.ok(Math.abs(motion.angularVelocity)<=CLASSIC_SAILBOAT.maxTurnRate+1e-9);}
});

test('head-on vessels keep clearance and recover from a blocked route',()=>{
 const water=openWater(),route=(x:number,direction:1|-1)=>({direction,radius:5,waypoints:[{x,y:0},{x:-x,y:0},{x:-x,y:5},{x,y:5}]}),a=createNavigationPilot(water,route(-3,1),0,.17,[],CLASSIC_SAILBOAT)!,b=createNavigationPilot(water,route(3,-1),0,.17,[],CLASSIC_SAILBOAT)!;
 let minimum=Infinity;
 for(let tick=0;tick<1800;tick++){stepNavigationFleet(water,[a,b],[],Math.PI/2,tick*.05,.05,CLASSIC_SAILBOAT);minimum=Math.min(minimum,Math.hypot(a.motion.x-b.motion.x,a.motion.y-b.motion.y));}
 assert.ok(minimum>CLASSIC_SAILBOAT.hullWidth,`minimum separation ${minimum}`);
 assert.equal(a.metrics.emergencyCorrections+b.metrics.emergencyCorrections,0);
 assert.ok(Number.isFinite(a.motion.x)&&Number.isFinite(b.motion.y));
});

test('fixed substeps preserve elapsed time at different frame rates',()=>{
 function run(fps:number){const water=openWater(),route=createIslandCircuit(water,1),pilot=createNavigationPilot(water,route,0,.1,[],CLASSIC_SAILBOAT)!;let accumulator=0,seconds=0;
  for(let frame=0;frame<fps*12;frame++)accumulator=advanceNavigationTime(accumulator,1/fps,dt=>{stepNavigationFleet(water,[pilot],[],.4,seconds,dt,CLASSIC_SAILBOAT);seconds+=dt;});
  return{pilot,seconds,accumulator};}
 const slow=run(10),fast=run(60);assert.ok(Math.abs(slow.seconds-12)<1e-6);assert.ok(Math.abs(fast.seconds-12)<1e-6);
 assert.ok(Math.hypot(slow.pilot.motion.x-fast.pilot.motion.x,slow.pilot.motion.y-fast.pilot.motion.y)<1e-7);
});

test('a stalled vessel enters recovery and resumes motion',()=>{
 const water=openWater(),pilot=createNavigationPilot(water,createIslandCircuit(water,1),0,0,[],CLASSIC_SAILBOAT)!;
 for(let tick=0;tick<1200;tick++)stepNavigationFleet(water,[pilot],[],.4,tick/30,1/30,tick<180?{...CLASSIC_SAILBOAT,acceleration:0}:CLASSIC_SAILBOAT);
 assert.ok(pilot.recovery.stuckEvents>0);assert.ok(pilot.recovery.successfulRecoveries>0);assert.equal(pilot.recovery.failedRecoveries,0);
});

test('a pair of offshore circuits clears the coast while tacking near seed 10',()=>{
 const water=buildNavigableWater(generateWorld(10,2,generation)),pilots=[createNavigationPilot(water,createIslandCircuit(water,1),0,.1,[],CLASSIC_SAILBOAT)!,createNavigationPilot(water,createIslandCircuit(water,-1,Math.PI),0,.1,[],CLASSIC_SAILBOAT)!];
 for(let tick=0;tick<4500;tick++)stepNavigationFleet(water,pilots,[],3.7,tick/30,1/30,CLASSIC_SAILBOAT);
 for(const pilot of pilots){assert.equal(pilot.metrics.rejectedCoastMoves,0);assert.equal(pilot.recovery.failedRecoveries,0);}
});

test('seeded circuits remain clear of convex and concave coasts over extended cruising',()=>{
 for(let seed=1;seed<=100;seed++){
  const world=generateWorld(seed,2,generation),water=buildNavigableWater(world),route=createIslandCircuit(water,seed%2?1:-1),pilot=createNavigationPilot(water,route,0,.1,[],CLASSIC_SAILBOAT)!;
  assert.ok(pilot,`no safe spawn for ${seed}`);
  // Follow the same controller at its production fixed step for a full two minutes.
  for(let tick=0;tick<3600;tick++){stepNavigationFleet(water,[pilot],[],seed*.37,tick/30,1/30,CLASSIC_SAILBOAT);assert.ok(sweptHullIsNavigable(water,pilot.motion,pilot.motion.heading,pilot.motion,pilot.motion.heading,CLASSIC_SAILBOAT),`coast collision for ${seed} at ${tick}`);}
  assert.ok(pilot.metrics.maximumTurnRate<=CLASSIC_SAILBOAT.maxTurnRate+1e-9);
  assert.equal(pilot.recovery.failedRecoveries,0,`unrecovered deadlock for ${seed}`);
 }
});
