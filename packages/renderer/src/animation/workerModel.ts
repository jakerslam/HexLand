import * as THREE from 'three';
import {characterAsset,characterPresentationScale} from '@hexlands/content';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {createTownsperson} from './townsperson';
import {registerCharacterLods,applyCharacterLod} from '../characters/lod';
import type {ResourceId} from '@hexlands/world';

type WorkerAppearance='worker'|'farmer'|'builder';
type WorkerTemplate=Pick<GLTF,'scene'|'animations'>;
const workerRequests=new Map<WorkerAppearance,Promise<WorkerTemplate>>();
type WorkerState={fallback:THREE.Group;appearance?:WorkerAppearance;model?:THREE.Group;request:number};
const workerStates=new WeakMap<THREE.Group,WorkerState>();
let cargoRequest:Promise<THREE.Group>|undefined;
function loadWorker(appearance:WorkerAppearance){
 let request=workerRequests.get(appearance);
 if(!request){
  const url=appearance==='worker'?'/assets/environment/worker.glb':characterAsset(appearance).model;
  request=new GLTFLoader().loadAsync(url).then(async asset=>{await registerCharacterLods(asset,url);return {scene:asset.scene,animations:asset.animations};})
   .catch(error=>{workerRequests.delete(appearance);throw error;});
  workerRequests.set(appearance,request);
 }
 return request;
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

/** Switch occupational clothing without rebuilding the actor or its cargo. */
export function setWorkerAppearance(group:THREE.Group,appearance:WorkerAppearance){
 const state=workerStates.get(group);if(!state||state.appearance===appearance)return;
 state.appearance=appearance;const request=++state.request;
 if(state.model){group.remove(state.model);state.model=undefined;group.userData.workerRig=undefined;}
 state.fallback.visible=true;
 void loadWorker(appearance).then(template=>{
  if(group.userData.disposed||state.request!==request)return;
  const model=cloneSkeleton(template.scene) as THREE.Group;model.rotation.x=Math.PI/2;model.scale.setScalar(.11);
  applyCharacterLod(model,1);model.traverse(object=>{object.userData.sharedWorkerAsset=true;});
  model.userData.workerAnimations=template.animations;
  state.model=model;group.add(model);state.fallback.visible=false;group.userData.workerRig=model;
 }).catch(()=>{});
}
/** Shared Blender-authored worker. The procedural silhouette remains while loading. */
export function createWorker(){
 const group=new THREE.Group(),fallback=createTownsperson('#a77543');
 fallback.scale.setScalar(1);group.scale.setScalar(1.44*characterPresentationScale(characterAsset('farmer'),'strategic'));group.add(fallback);
 workerStates.set(group,{fallback,request:0});setWorkerAppearance(group,'worker');return group;
}

export function poseWorker(group:THREE.Group,phase:number,walking:boolean,working:boolean,carrying=false,running=false){
 const model=group.userData.workerRig as THREE.Group|undefined;if(!model)return;
 const clips=model.userData.workerAnimations as THREE.AnimationClip[]|undefined;
 if(clips?.length){
  let mixer=model.userData.workerMixer as THREE.AnimationMixer|undefined,actions=model.userData.workerActions as Map<string,THREE.AnimationAction>|undefined;
  if(!mixer||!actions){
   mixer=new THREE.AnimationMixer(model);actions=new Map();
   for(const [key,pattern] of [['idle',/Idle_Neutral$/i],['walk',/Walk$/i],['run',/Run$/i],['work',/Interact$/i]] as const){const clip=clips.find(item=>pattern.test(item.name));if(clip)actions.set(key,mixer.clipAction(clip));}
   model.userData.workerMixer=mixer;model.userData.workerActions=actions;
  }
  const key=working?'work':walking?(running?'run':'walk'):'idle',next=actions.get(key)??actions.get('idle');
  const active=model.userData.workerActive as string|undefined;
  if(next&&active!==key){const previous=active?actions.get(active):undefined;next.reset().play();if(previous)previous.crossFadeTo(next,.14,true);model.userData.workerActive=key;}
  if(next){const seconds=phase,duration=Math.max(next.getClip().duration,.001),time=((seconds%duration)+duration)%duration;mixer.setTime(time);}
  return;
 }
 // Older Blender pivot characters remain supported during content transitions.
 const cycle=phase*12,stride=walking?Math.sin(cycle)*.43:0,strike=working?Math.sin(phase*18)*.65:0;
 const body=model.getObjectByName('Worker_Body');if(body)body.rotation.z=(carrying?-.12:working?-.10:walking?-.045:0)+(walking?Math.cos(cycle*2)*.018:0);
 const leftArm=carrying?.95:-stride+strike,rightArm=carrying?.95:stride+strike;
 for(const [name,angle] of [['Leg_Left',stride],['Leg_Right',-stride],['Arm_Left',leftArm],['Arm_Right',rightArm]] as const){const limb=model.getObjectByName(name);if(limb)limb.rotation.z=angle;}
}
