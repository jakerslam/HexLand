import * as THREE from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';

type Species='deer'|'stag';
type Gait='Idle'|'Walk'|'Gallop';
const requests=new Map<Species,Promise<GLTF>>();

export function loadDeer(species:Species){
 let request=requests.get(species);
 if(!request){
  request=new GLTFLoader().loadAsync(`/assets/animals/quaternius/${species}.glb`).catch(error=>{
   requests.delete(species);
   throw error;
  });
  requests.set(species,request);
 }
 return request;
}

export function createDeer(asset:GLTF,species:Species,phase:number){
 const rig=cloneRig(asset.scene);
 rig.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(rig,true),center=bounds.getCenter(new THREE.Vector3());
 rig.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
 const upright=new THREE.Group();
 upright.rotation.set(Math.PI/2,0,Math.PI/2,'ZYX');
 upright.scale.setScalar((species==='stag'?.29:.24)/(bounds.max.y-bounds.min.y));
 upright.add(rig);
 const group=new THREE.Group();
 group.name=`Quaternius woodland ${species}`;
 group.visible=false;
 group.add(upright);
 const mixer=new THREE.AnimationMixer(rig);
 const actions=new Map(asset.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
 let active=actions.get('Idle');
 if(active){active.play();active.time=phase*active.getClip().duration;}
 const skeletons=new Set<THREE.Skeleton>();
 rig.traverse(object=>{
  object.raycast=()=>{};
  if(object instanceof THREE.SkinnedMesh)skeletons.add(object.skeleton);
 });
 return {
  group,
  move(x:number,y:number,z:number,heading:number,gait:Gait){
   group.position.set(x,y,z);
   group.rotation.z=heading;
   const next=actions.get(gait);
   if(next&&next!==active){active?.fadeOut(.18);next.reset().fadeIn(.18).play();active=next;}
  },
  update(delta:number){if(group.visible)mixer.update(delta);},
  dispose(){
   group.removeFromParent();mixer.stopAllAction();mixer.uncacheRoot(rig);
   skeletons.forEach(skeleton=>skeleton.dispose());
  },
 };
}
