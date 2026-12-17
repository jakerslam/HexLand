import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

/** Attach the production horse in wagon-local coordinates. */
export function attachDraftHorse(parent:THREE.Group,source:THREE.Object3D,clips:readonly THREE.AnimationClip[]){
 const horse=clone(source);horse.scale.setScalar(.43);horse.rotation.y=-Math.PI/2;
 horse.position.set(-1.52,0,0);parent.add(horse);
 horse.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
 const mixer=new THREE.AnimationMixer(horse),clip=clips.find(c=>c.name==='Horse_Walk');
 if(clip)mixer.clipAction(clip).play();
 return {
  object:horse,
  // Drive the gait from distance so acceleration and stopping remain synchronized.
  seek(distance:number,vehicleScale:number){if(clip)mixer.setTime(distance/Math.max(.001,vehicleScale*.72)*clip.duration);},
  dispose(){mixer.stopAllAction();mixer.uncacheRoot(horse);parent.remove(horse);}
 };
}
