import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationClip,Group} from 'three';
import {poseWorker} from '../src/animation/workerModel';

function glbJson(path:string){
 const bytes=readFileSync(new URL(path,import.meta.url));
 assert.equal(bytes.toString('ascii',0,4),'glTF');
 return JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12))) as {nodes:{name?:string}[];animations:{name:string}[]};
}
test('worker exports keep the proportioned rig, useful animations, and cargo models',()=>{
 const worker=glbJson('../../../apps/web/public/assets/environment/worker.glb');
 const cargo=glbJson('../../../apps/web/public/assets/environment/worker-cargo.glb');
 for(const name of ['CharacterArmature','Root','Head','UpperLeg.L','UpperLeg.R','UpperArm.L','UpperArm.R','Worker_Body','Worker_Head'])assert.ok(worker.nodes.some(node=>node.name===name),name);
 for(const name of ['Idle_Neutral','Walk','Run','Interact'])assert.ok(worker.animations.some(animation=>animation.name===name),name);
 for(const resource of ['wood','brick','ore','wheat','wool','water'])assert.ok(cargo.nodes.some(node=>node.name==='Cargo_'+resource),resource);
});
test('occupational and pirate character models share the human proportions and animation rig',()=>{
 for(const path of ['farmer','builder','pirate-crew','pirate-captain']){
  const asset=glbJson('../../../apps/web/public/assets/characters/'+path+'.glb');
  for(const name of ['CharacterArmature','Head','UpperLeg.L','UpperArm.L','Worker_Body'])assert.ok(asset.nodes.some(node=>node.name===name),path+': '+name);
  for(const name of ['Idle_Neutral','Walk','Run','Interact'])assert.ok(asset.animations.some(animation=>animation.name===name),path+': '+name);
 }
});
test('legacy Blender pivots alternate legs and hold both arms forward when carrying',()=>{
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

test('shared humanoid rig selects the matching baked animation clip',()=>{
 const group=new Group(),rig=new Group();group.userData.workerRig=rig;
 rig.userData.workerAnimations=['Idle_Neutral','Walk','Run','Interact'].map(name=>new AnimationClip('CharacterArmature|'+name,1,[]));
 poseWorker(group,0,true,false);assert.equal(rig.userData.workerActive,'walk');
 poseWorker(group,600,true,false,false,true);assert.equal(rig.userData.workerActive,'run');
 poseWorker(group,1200,false,true);assert.equal(rig.userData.workerActive,'work');
 poseWorker(group,1800,false,false);assert.equal(rig.userData.workerActive,'idle');
});
