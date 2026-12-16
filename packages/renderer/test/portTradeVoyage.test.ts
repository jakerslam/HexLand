import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {samplePortTradeVoyage} from '../src/nautical/portTradeVoyage';

test('port trade departs, fades at the water edge and returns to the same berth',()=>{
 const home=new Vector3(2,0,-.18),edge=new Vector3(3,1,-.18),control=new Vector3(2.5,0,-.18);
 const sample=(ms:number)=>samplePortTradeVoyage(ms,home,edge,control,1);
 assert.ok(sample(0).position.distanceTo(home)<1e-8);
 assert.equal(sample(0).opacity,1);
 assert.ok(sample(1300).position.distanceTo(home)>.2);
 assert.ok(sample(2600).position.distanceTo(edge)<1e-8);
 assert.equal(sample(2600).opacity,0);
 assert.ok(sample(3900).opacity>.9);
 assert.equal(sample(5199).done,false);
 assert.equal(sample(5200).done,true);
 assert.ok(sample(5200).position.distanceTo(home)<1e-8);
 assert.ok(Math.abs(sample(5200).rotation-1)<1e-8);
 for(let ms=0;ms<=5200;ms+=50){const pose=sample(ms);assert.ok(Number.isFinite(pose.rotation));assert.ok(pose.opacity>=0&&pose.opacity<=1);assert.ok(Math.abs(pose.position.z+.18)<1e-8);}
});
