import assert from 'node:assert/strict';
import {test} from 'node:test';
import {seededRandom} from '@hexlands/world';
import {createDolphinSwimmer,DOLPHIN_POD_SPEED,stepDolphinPod} from './dolphinPod';
import {advancePatrol,largeSwimmerDistance} from './oceanPatrol';

const patrol={center:{x:0,y:0},angle:.37,length:1.1,width:.63};
const angleDelta=(from:number,to:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

test('dolphins stay in a pod while turning and jumping independently',()=>{
 const random=seededRandom(42851),dt=1/30;
 let phase=0;
 const swimmers=Array.from({length:6},(_,i)=>createDolphinSwimmer(patrol,phase,i,random));
 const jumpFrames=new Set<number>();
 let previous:ReturnType<typeof stepDolphinPod>|undefined;
 let seenIndependentHeading=false;
 for(let frame=1;frame<=30*70;frame++){
  phase=advancePatrol(patrol,phase,DOLPHIN_POD_SPEED*dt);
  const poses=stepDolphinPod(patrol,phase,swimmers,frame*dt,dt,true,true,random);
  const center=poses.reduce((c,p)=>({x:c.x+p.x/poses.length,y:c.y+p.y/poses.length}),{x:0,y:0});
  for(const [i,pose] of poses.entries()){
   assert.ok(Math.hypot(pose.x-center.x,pose.y-center.y)<1.65);
   if(previous){
    const last=previous[i]!;
    assert.ok(Math.abs(angleDelta(last.heading,pose.heading))<=dt*3.4+1e-8);
    if(pose.lift>.1&&last.lift<=.1)jumpFrames.add(frame);
   }
  }
  if(poses.some(p=>Math.abs(angleDelta(p.heading,poses[0]!.heading))>.20))seenIndependentHeading=true;
  previous=poses;
 }
 assert.ok(seenIndependentHeading);
 assert.ok(jumpFrames.size>8);
 const reduced=stepDolphinPod(patrol,phase,swimmers,71,0,false,false,random);
 assert.ok(reduced.every(pose=>pose.lift===0));
});

test('large swimmers slow into tight bends and cap their cruise speed',()=>{
 const dt=1/60;
 assert.equal(largeSwimmerDistance(patrol,Math.PI/2,dt,.14,.33),dt*.14);
 const tight={...patrol,width:.19};
 const movement=largeSwimmerDistance(tight,0,dt,.175,.33);
 assert.ok(movement>0&&movement<dt*.06);
});
