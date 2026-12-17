import * as THREE from 'three';
import {characterAsset,characterPresentationScale,characterScaleAtZoom} from '@hexlands/content';
import {registerCharacterLods,applyCharacterLod} from '../characters/lod';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {batchRigidParts} from '../characters/batchRigidParts';

export const BANDIT_ASSETS=['robber','scout','guard','looter'] as const;
export const SACK_ASSETS=['sack-empty','sack-partial','sack-full'] as const;
export type BanditAsset=typeof BANDIT_ASSETS[number];
export type SackAsset=typeof SACK_ASSETS[number];
export type BanditClip='Idle'|'Walk'|'Run'|'Lift'|'Place'|'Rummage'|'Surprise';
export const BANDIT_CLIPS:readonly BanditClip[]=['Idle','Walk','Run','Lift','Place','Rummage','Surprise'];
export const SACK_SOCKETS={right:'SackShoulderR',left:'SackShoulderL',hands:'SackHands'} as const;
/** Select a gait from visual travel speed, with hysteresis at the walk/run boundary. */
export function banditGait(speed:number,previous:BanditClip,hurried:boolean):'Walk'|'Run'{
 return hurried||speed>(previous==='Run'?0.95:1.25)?'Run':'Walk';
}
const cache=new Map<string,Promise<GLTF>>();
const batchedSources=new WeakMap<GLTF,THREE.Group>();
function load(id:BanditAsset|SackAsset){
 let promise=cache.get(id);
 if(!promise){
  promise=new GLTFLoader().loadAsync('/assets/robbers/'+id+'.glb').then(async file=>{if(!id.startsWith('sack-'))await registerCharacterLods(file,'/assets/robbers/'+id+'.glb');return file;}).catch(error=>{cache.delete(id);throw error;});
  cache.set(id,promise);
 }
 return promise;
}
/** Presentation only. Cached source geometry is shared; each actor owns its mixer. */
export function createBanditActor(role:BanditAsset='robber',sack:SackAsset|null='sack-full',attachment:keyof typeof SACK_SOCKETS='right',ambient=false){
 const group=new THREE.Group(),axis=new THREE.Group(),sway=new THREE.Group(),secondary=new THREE.Group();sway.add(secondary);
 const definition=characterAsset(role==='robber'?'robber':role==='guard'?'bandit-guard':role==='scout'?'bandit-scout':'bandit-looter');
 axis.rotation.x=Math.PI/2;axis.scale.setScalar(.19*characterPresentationScale(definition,'strategic'));group.add(axis);
 let model:THREE.Group|null=null,mixer:THREE.AnimationMixer|null=null,actions=new Map<string,THREE.AnimationAction>();
 let shoulder:THREE.Object3D|undefined,hands:THREE.Object3D|undefined;
 const socketPosition=new THREE.Vector3(),handPosition=new THREE.Vector3(),socketRotation=new THREE.Quaternion(),handRotation=new THREE.Quaternion(),axisRotation=new THREE.Quaternion();
 let active:THREE.AnimationAction|undefined,clip:BanditClip='Idle',dead=false,ready=false,looping=true;
 let previousX=0,previousY=0,heading=0,initialized=false,lag=0,travelSpeed=0;
 const readyPromise=Promise.all([load(role),sack?load(sack):Promise.resolve(null)]).then(([character,cargo])=>{
  if(dead)return;
  let source=character.scene;
  if(ambient){
   let batched=batchedSources.get(character);
   if(!batched){batched=batchRigidParts(character.scene.clone(true),character.animations) as THREE.Group;batchedSources.set(character,batched);}
   source=batched;
  }
  model=source.clone(true);axis.add(model);
  model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  mixer=new THREE.AnimationMixer(model);
  for(const animation of character.animations){
   const action=mixer.clipAction(animation);action.setLoop(looping?THREE.LoopRepeat:THREE.LoopOnce,looping?Infinity:1);action.clampWhenFinished=!looping;actions.set(animation.name,action);
  }
  if(cargo){
   const socket=model.getObjectByName(SACK_SOCKETS[attachment]);
   if(socket){
    shoulder=socket;hands=model.getObjectByName(SACK_SOCKETS.hands);axis.add(sway);
    const bag=cargo.scene.clone(true);
    bag.position.set(0,-.12,-.10);bag.scale.setScalar(role==='robber'?1.15:.85);
    bag.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
    secondary.add(bag);
   }
  }
  ready=true;setClip(clip);
 }).catch(()=>{if(!dead)group.userData.loadFailed=true;});
 function setClip(next:BanditClip){
  clip=next;if(!ready||!mixer)return;
  const action=actions.get(next);if(!action||action===active)return;
  action.reset().setEffectiveWeight(1).play();
  if(active)action.crossFadeFrom(active,.18,false);
  active=action;
 }
 function update(dt:number,moving:boolean,paused:boolean,dragging=false,override?:BanditClip,relativeZoom=1,handBlend=0,gestureProgress?:number){
  axis.scale.setScalar(.19*characterScaleAtZoom(definition,relativeZoom));
  if(model)applyCharacterLod(model,relativeZoom>1.6?0:relativeZoom<.55?2:1);
  const x=group.position.x,y=group.position.y,dx=x-previousX,dy=y-previousY,distance=Math.hypot(dx,dy);
  if(initialized&&distance>.0001&&!paused){
   const target=Math.atan2(dy,dx)+Math.PI/2;
   const diff=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
   heading+=diff*Math.min(1,Math.max(.12,dt*14));
  }
  const measured=initialized&&dt>0?Math.min(8,distance/dt):0;
  initialized=true;previousX=x;previousY=y;group.rotation.z=heading;
  travelSpeed=THREE.MathUtils.damp(travelSpeed,measured,10,Math.min(.1,Math.max(0,dt)));
  setClip(override??(moving||dragging?banditGait(travelSpeed,clip,dragging):'Idle'));
  if(active)active.timeScale=override?1:clip==='Walk'?THREE.MathUtils.clamp(travelSpeed/.8,.7,1.35):clip==='Run'?THREE.MathUtils.clamp(travelSpeed/2, .8,1.5):1;
  if(!paused){
   mixer?.update(Math.min(.06,Math.max(0,dt)));
   if(active&&gestureProgress!==undefined){active.time=active.getClip().duration*THREE.MathUtils.clamp(gestureProgress,0,.999);mixer?.update(0);}
   lag=THREE.MathUtils.damp(lag,moving||dragging?1:0,8,dt);
   const t=mixer?.time??0;
   secondary.rotation.z=Math.sin(t*9)*.11*lag;secondary.rotation.x=Math.cos(t*11)*.09*lag;
  }
  if(paused){secondary.rotation.set(0,0,0);}
  if(shoulder){
   // Resolve both animated sockets in the same local space before blending.
   axis.updateWorldMatrix(true,false);shoulder.updateWorldMatrix(true,false);
   shoulder.getWorldPosition(socketPosition);axis.worldToLocal(socketPosition);
   shoulder.getWorldQuaternion(socketRotation);axis.getWorldQuaternion(axisRotation);socketRotation.premultiply(axisRotation.invert());
   if(hands&&handBlend>0){
    hands.updateWorldMatrix(true,false);hands.getWorldPosition(handPosition);axis.worldToLocal(handPosition);
    hands.getWorldQuaternion(handRotation);axis.getWorldQuaternion(axisRotation);handRotation.premultiply(axisRotation.invert());
    socketPosition.lerp(handPosition,THREE.MathUtils.clamp(handBlend,0,1));socketRotation.slerp(handRotation,THREE.MathUtils.clamp(handBlend,0,1));
   }
   sway.position.copy(socketPosition);
   // Keep secondary rotation in a child-independent local orientation.
   sway.quaternion.copy(socketRotation);
  }
 }
 return {group,ready:readyPromise,setClip,update,setLoop(loop:boolean){looping=loop;for(const action of actions.values()){action.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);action.clampWhenFinished=!loop;}},seek(seconds:number){if(active){active.paused=false;active.time=Math.max(0,seconds);mixer?.update(0);}},dispose(){
  dead=true;if(mixer&&model){mixer.stopAllAction();mixer.uncacheRoot(model);}
  group.removeFromParent();axis.clear();actions.clear();
 }};
}
