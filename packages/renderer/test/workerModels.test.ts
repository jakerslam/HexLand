import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group} from 'three';
import {poseWorker} from '../src/animation/workerModel';

function glbJson(path:string){
 const bytes=readFileSync(new URL(path,import.meta.url));
 assert.equal(bytes.toString('ascii',0,4),'glTF');
 return JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12))) as {nodes:{name?:string}[]};
}
test('worker exports retain articulated pivots and all resource cargo roots',()=>{
 const worker=glbJson('../../../apps/web/public/assets/environment/worker.glb');
 const cargo=glbJson('../../../apps/web/public/assets/environment/worker-cargo.glb');
 for(const name of ['Leg_Left','Leg_Right','Arm_Left','Arm_Right','Worker_Body'])assert.ok(worker.nodes.some(node=>node.name===name),name);
 for(const resource of ['wood','brick','ore','wheat','wool','water'])assert.ok(cargo.nodes.some(node=>node.name==='Cargo_'+resource),resource);
});
test('worker poses alternate legs and hold both arms forward when carrying',()=>{
 const group=new Group(),rig=new Group();group.userData.workerRig=rig;
 for(const name of ['Leg_Left','Leg_Right','Arm_Left','Arm_Right']){const limb=new Group();limb.name=name;rig.add(limb);}
 poseWorker(group,.1,true,false);
 assert.ok(Math.abs(rig.getObjectByName('Leg_Left')!.rotation.z+rig.getObjectByName('Leg_Right')!.rotation.z)<1e-9);
 poseWorker(group,.1,true,false,true);
 assert.equal(rig.getObjectByName('Arm_Left')!.rotation.z,.95);
 assert.equal(rig.getObjectByName('Arm_Right')!.rotation.z,.95);
 poseWorker(group,.1,false,false);
 assert.equal(rig.getObjectByName('Leg_Left')!.rotation.z,0);
});
