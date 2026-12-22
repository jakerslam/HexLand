import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advancePatrol,patrolClearsWater,patrolPose} from './oceanPatrol';

const patrol={center:{x:2,y:3},angle:.7,length:1.1,width:.4};
const member={along:0,across:0,halfLength:.6,clearance:.2};

test('ocean patrol wraps through a smooth continuous heading and position',()=>{
 const before=patrolPose(patrol,2*Math.PI-.001),after=patrolPose(patrol,advancePatrol(patrol,2*Math.PI-.001,.01));
 assert.ok(Math.hypot(after.x-before.x,after.y-before.y)<.013);
 assert.ok(Math.abs(after.heading-before.heading)<.12);
});

test('ocean patrol checks the whole body and keeps a member within view',()=>{
 assert.equal(patrolClearsWater(patrol,[member],()=>true,()=>true),true);
 assert.equal(patrolClearsWater(patrol,[member],()=>true,p=>p.x>2),false);
 const pose=patrolPose(patrol,0),tip={x:pose.x+Math.cos(pose.heading)*.6,y:pose.y+Math.sin(pose.heading)*.6};
 assert.equal(patrolClearsWater(patrol,[member],p=>Math.hypot(p.x-tip.x,p.y-tip.y)>.035,()=>true),false);
});
