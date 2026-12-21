import * as THREE from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {characterAsset,type CharacterDefinition} from '@hexlands/content';
import {poseWorker} from '../animation/workerModel';
import {registerCharacterLods,applyCharacterLod} from './lod';

const sources=new Map<string,Promise<GLTF>>();
function load(url:string){
 let request=sources.get(url);
 if(!request){request=new GLTFLoader().loadAsync(url).then(async file=>{await registerCharacterLods(file,url);return file;}).catch(error=>{sources.delete(url);throw error;});sources.set(url,request);}
 return request;
}
export type PreviewMotion='Idle'|'Walk'|'Run'|'Lift'|'Place'|'Rummage'|'Surprise';
/** Shared production model loader. Geometry and materials belong to the source cache. */
export async function createCharacterPreview(def:CharacterDefinition){
 const files=await Promise.all([load(def.model),...(def.presentation==='mounted'&&def.mount?[load(def.mount)]:[])]);
 const root=new THREE.Group(),normalized=new THREE.Group(),body=new THREE.Group();
 root.add(normalized);normalized.add(body);
 const models=files.map(file=>cloneSkeleton(file.scene));
 models.forEach(model=>{body.add(model);model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});});
 // A signature sack is a separate production asset, attached before measuring.
 if(def.id==='robber'||def.id==='bandit-looter'){
  const sack=await load('/assets/robbers/sack-full.glb');
  const socket=models[0]!.getObjectByName('SackShoulderR');
  if(socket){const bag=cloneSkeleton(sack.scene);bag.position.set(0,-.12,-.10);bag.scale.setScalar(def.id==='robber'?1.15:.85);socket.add(bag);}
 }
 body.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(body),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 const height=def.presentation==='mounted'?2.7:def.physicalHeight;
 const factor=height/Math.max(size.y,.001);
 normalized.scale.setScalar(factor);body.position.set(-center.x,-bounds.min.y,-center.z);
 const mixers=models.map((model,index)=>{if(def.presentation==='worker'){model.userData.workerAnimations=files[index]!.animations;return null;}return new THREE.AnimationMixer(model);});
 const worker=new THREE.Group();worker.userData.workerRig=models[0];
 let motion:PreviewMotion='Idle',time=0,duration=1;
 function setMotion(next:PreviewMotion){
  if(next===motion&&root.userData.started)return;
  motion=next;root.userData.started=true;time=0;duration=1;
  mixers.forEach((m,i)=>{
   if(!m)return;
   m.stopAllAction();
   const clips=files[i]!.animations;
   let selected=clips.filter(c=>c.name.toLowerCase().includes(next.toLowerCase()));
   if(def.presentation==='mounted'&&next==='Run')selected=clips.filter(c=>/canter|gallop/i.test(c.name));
   if(def.presentation==='mounted'&&next==='Idle')selected=clips.filter(c=>/idle/i.test(c.name));
   if(!selected.length&&['Walk','Run'].includes(next)&&def.presentation==='model')selected=clips;
   selected.forEach(c=>{duration=Math.max(duration,c.duration);m.clipAction(c).setEffectiveTimeScale(next==='Run'&&def.presentation==='model'?1.7:1).play();});
  });
  if(def.presentation==='worker'){
   const key=['Lift','Place','Rummage'].includes(next)?'Interact':next==='Run'?'Run':next==='Walk'?'Walk':'Idle_Neutral';
   const clip=files[0]!.animations.find(item=>item.name.toLowerCase().endsWith(key.toLowerCase()));
   duration=clip?.duration??1;
   poseWorker(worker,0,next==='Walk'||next==='Run',['Lift','Place','Rummage'].includes(next),false,next==='Run');
  }
 }
 setMotion('Idle');
 function applyLod(level:0|1|2){applyCharacterLod(root,level);}
 return {root,setMotion,setLod:applyLod,update(dt:number,loop=true){if(!loop&&time>=duration)return;const step=loop?dt:Math.min(dt,duration-time);time+=step;mixers.forEach(m=>m?.update(step));if(!loop&&time>=duration){mixers.forEach(m=>m?.setTime(duration-.0001));}
  if(def.presentation==='worker')poseWorker(worker,time*(motion==='Run'?1.7:1),motion==='Walk'||motion==='Run',['Lift','Place','Rummage'].includes(motion),false,motion==='Run');
 },seek(fraction:number){
  time=Math.max(0,Math.min(1,fraction))*duration;
  mixers.forEach(m=>{m?.setTime(time);});if(def.presentation==='worker')poseWorker(worker,time*(motion==='Run'?1.7:1),motion==='Walk'||motion==='Run',['Lift','Place','Rummage'].includes(motion),false,motion==='Run');
 },dispose(){const skeletons=new Set<THREE.Skeleton>();root.traverse(o=>{if(o instanceof THREE.SkinnedMesh)skeletons.add(o.skeleton);});skeletons.forEach(s=>s.dispose());mixers.forEach((m,i)=>{m?.stopAllAction();m?.uncacheRoot(models[i]!);});root.removeFromParent();}};
}
/** Lightweight presentation instance for the existing pirate stronghold. */
export function createPirateCharacter(id:'pirate-captain'|'pirate-crew'){
 const group=new THREE.Group();let actor:Awaited<ReturnType<typeof createCharacterPreview>>|undefined,disposed=false;
 // The board is Z-up, whereas GLB models are Y-up.
 const axis=new THREE.Group();axis.rotation.x=Math.PI/2;group.add(axis);
 void createCharacterPreview(characterAsset(id)).then(a=>{
  if(disposed){a.dispose();return;}actor=a;axis.add(a.root);
 }).catch(()=>{group.userData.loadFailed=true;});
 return {group,update(dt:number,paused:boolean){if(!paused)actor?.update(dt);},dispose(){disposed=true;actor?.dispose();group.removeFromParent();}};
}
