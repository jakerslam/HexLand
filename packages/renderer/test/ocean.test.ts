import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generateWorld} from '../../world/src/index';
import {DEFAULT_WAVES,WAVE_COMPONENTS,WAVE_GLSL,normalizeWaves,sampleOceanWave} from '../src/nautical/oceanWaves';
import {sampleVesselBuoyancy,smoothBuoyancy} from '../src/nautical/buoyancy';
import {CLASSIC_SAILBOAT} from '../src/nautical/vesselConfig';
import {appendWakePoint,pruneWakePoints} from '../src/nautical/wakeTrail';
import {normalizeOcean,createOceanSurface} from '../src/water/oceanSurface';
import {createWakeRenderer} from '../src/water/wakeRenderer';

test('wave field is deterministic, continuous and has correct analytical slopes',()=>{
 for(let i=0;i<60;i++){
  const x=i*.37-9,y=i*-.19+3,t=i*.23,e=1e-5,s=sampleOceanWave(x,y,t);
  assert.deepEqual(s,sampleOceanWave(x,y,t));
  assert.ok(Math.abs(s.slopeX-(sampleOceanWave(x+e,y,t).height-sampleOceanWave(x-e,y,t).height)/(2*e))<1e-7);
  assert.ok(Math.abs(s.slopeY-(sampleOceanWave(x,y+e,t).height-sampleOceanWave(x,y-e,t).height)/(2*e))<1e-7);
  assert.ok(Math.abs(Math.hypot(s.normal.x,s.normal.y,s.normal.z)-1)<1e-10);
  assert.ok(Math.abs(s.height-sampleOceanWave(x+e,y,t).height)<1e-5);
 }
});
test('generated GPU wave constants agree with CPU field',()=>{
 const cfg=normalizeWaves({amplitude:1.6,wavelength:.8,speed:1.4,direction:2,count:5,steepness:.7});
 const x=3.7,y=-1.4,t=4.6;let h=0;
 for(const c of WAVE_COMPONENTS){
  const k=2*Math.PI/(c.length*cfg.wavelength),phase=k*(x*Math.cos(cfg.direction+c.angle)+y*Math.sin(cfg.direction+c.angle))-Math.sqrt(9.81*k)*.18*cfg.speed*t+c.phase;
  h+=c.amplitude*cfg.amplitude*(Math.sin(phase)+cfg.steepness*.22*Math.sin(2*phase));
  assert.ok(WAVE_GLSL.includes(c.length.toFixed(4)));
 }
 assert.ok(Math.abs(h-sampleOceanWave(x,y,t,cfg).height)<1e-12);
});
test('buoyancy samples hull and damping is stable across frame rates',()=>{
 const surface=(x:number,y:number)=>.03*x+.02*y;
 const pose=sampleVesselBuoyancy(0,0,0,0,DEFAULT_WAVES,CLASSIC_SAILBOAT,surface);
 assert.ok(Math.abs(pose.pitch-.03)<1e-9);assert.ok(Math.abs(pose.roll-.02)<1e-9);
 function run(fps:number){let p={heave:0,pitch:0,roll:0};for(let i=0;i<fps;i++)p=smoothBuoyancy(p,pose,1/fps,4.5);return p;}
 assert.ok(Math.abs(run(15).pitch-run(60).pitch)<1e-12);
});
test('wake retains historical positions across turns and expires when stopped',()=>{
 const points:import('../src/nautical/types').WakePoint[]=[];
 for(let i=0;i<10;i++)appendWakePoint(points,{x:i,y:0,time:i,speed:.1,heading:0},6,20);
 appendWakePoint(points,{x:9,y:1,time:10,speed:.1,heading:Math.PI/2},6,20);
 assert.equal(points.length,6);assert.equal(points[0]!.y,0);assert.equal(points.at(-1)!.y,1);
 pruneWakePoints(points,40,16);assert.equal(points.length,0);
});
test('water settings validate and GPU resources can be disposed',()=>{
 const settings=normalizeOcean({quality:'invalid' as never,reflectionHz:Infinity,reflectionResolution:123,deepColor:'bad',waves:{amplitude:100}});
 assert.equal(settings.quality,'high');assert.equal(settings.waves.amplitude,3);assert.equal(settings.reflectionResolution,0);
 const world=generateWorld(42,0,{terrainCounts:{forest:1},productivityWeights:{5:1}}),surface=createOceanSurface(world,settings);
 const h=surface.sampleHeight(15,15,2);assert.ok(Math.abs(h-sampleOceanWave(15,15,2,settings.waves).height)<1e-9);
 let disposed=0;surface.mesh.geometry.addEventListener('dispose',()=>disposed++);surface.dispose();assert.equal(disposed,1);
});
test('wake buffers are bounded and hidden when empty',()=>{
 const wake=createWakeRenderer(CLASSIC_SAILBOAT,DEFAULT_WAVES,8);
 wake.update([],0,16,1,()=>true);assert.equal(wake.mesh.visible,false);
 wake.update([{x:1,y:0,time:0,speed:.1,heading:0},{x:2,y:1,time:1,speed:.1,heading:1}],2,16,1,()=>true);
 assert.equal(wake.mesh.visible,true);assert.equal(wake.geometry.getAttribute('position').count,48);
 wake.geometry.dispose();wake.material.dispose();
});

import {wakeTravelOrigin} from '../src/nautical/wakeTrail';
test('wake starts behind actual motion even when the hull points elsewhere',()=>{
 const trail=wakeTravelOrigin({x:2,y:3,velocityX:0,velocityY:1,heading:0},.38);
 assert.ok(Math.abs(trail.x-2)<1e-9);
 assert.ok(Math.abs(trail.y-2.62)<1e-9);
 assert.ok(Math.abs(trail.heading-Math.PI/2)<1e-9);
});
