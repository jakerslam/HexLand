import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createTownsperson} from './townsperson';
import type {ResourceId} from '@hexlands/world';

let workerRequest:Promise<THREE.Group>|undefined;
let cargoRequest:Promise<THREE.Group>|undefined;
function loadWorker(){
 if(!workerRequest)workerRequest=new GLTFLoader().loadAsync('/assets/environment/worker.glb')
  .then(asset=>asset.scene).catch(error=>{workerRequest=undefined;throw error;});
 return workerRequest;
}

/** Attach an authored resource prop to the worker's hands. */
export function setWorkerCargo(holder:THREE.Group,resource:ResourceId|undefined){
 holder.clear();holder.userData.resource=resource;
 if(!resource)return;
 if(!cargoRequest)cargoRequest=new GLTFLoader().loadAsync('/assets/environment/worker-cargo.glb')
  .then(asset=>asset.scene).catch(error=>{cargoRequest=undefined;throw error;});
 void cargoRequest.then(template=>{
  if(holder.userData.disposed||holder.userData.resource!==resource)return;
  const source=template.getObjectByName('Cargo_'+resource);if(!source)return;
  const model=source.clone(true);model.rotation.x=Math.PI/2;model.scale.setScalar(.085);
  model.traverse(object=>{object.userData.sharedWorkerAsset=true;});
  holder.add(model);
 }).catch(()=>{});
}

/** Shared Blender-authored worker. The procedural silhouette remains while loading. */
export function createWorker(){
 const group=new THREE.Group(),fallback=createTownsperson('#a77543');
 fallback.scale.setScalar(1);group.scale.setScalar(1.44);group.add(fallback);
 void loadWorker().then(template=>{
  if(group.userData.disposed)return;
  const model=template.clone(true);
  model.rotation.x=Math.PI/2;model.scale.setScalar(.11);
  model.userData.sharedWorkerAsset=true;
  model.traverse(object=>{object.userData.sharedWorkerAsset=true;});
  group.add(model);fallback.visible=false;
  group.userData.workerRig=model;
 }).catch(()=>{});
 return group;
}

export function poseWorker(group:THREE.Group,phase:number,walking:boolean,working:boolean,carrying=false){
 const model=group.userData.workerRig as THREE.Group|undefined;if(!model)return;
 // glTF is Y-up. Rotate around its local Z axis to swing in the walking plane.
 const stride=walking?Math.sin(phase*12)*.38:0;
 const strike=working?Math.sin(phase*18)*.65:0;
 const leftArm=carrying?.95:-stride+strike,rightArm=carrying?.95:stride+strike;
 for(const [name,angle] of [['Leg_Left',stride],['Leg_Right',-stride],['Arm_Left',leftArm],['Arm_Right',rightArm]] as const){
  const limb=model.getObjectByName(name);if(limb)limb.rotation.z=angle;
 }
}
