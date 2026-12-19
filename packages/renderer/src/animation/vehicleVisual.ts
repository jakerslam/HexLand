import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

/** Attach the production horse in wagon-local coordinates. */
export function attachDraftHorse(parent:THREE.Group,source:THREE.Object3D,clips:readonly THREE.AnimationClip[]){
 const horse=clone(source);horse.scale.setScalar(.43);horse.rotation.y=-Math.PI/2;
 horse.position.set(-1.52,0,0);parent.add(horse);
 horse.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
 const mixer=new THREE.AnimationMixer(horse),clip=clips.find(c=>c.name==='Horse_Walk'),idle=clips.find(c=>c.name==='Horse_Idle');
 const walk=clip?mixer.clipAction(clip):undefined,rest=idle?mixer.clipAction(idle):undefined;
 if(rest)rest.play();else walk?.play();
 let walking=!rest;
 return {
  object:horse,
  // Drive the gait from distance so acceleration and stopping remain synchronized.
  seek(distance:number,vehicleScale:number){
   if(!walking){rest?.stop();walk?.reset().play();walking=true;}
   if(clip)mixer.setTime(distance/Math.max(.001,vehicleScale*.72)*clip.duration);
  },
  rest(){if(walking&&rest){walk?.stop();rest.reset().play();mixer.update(0);walking=false;}},
  dispose(){mixer.stopAllAction();mixer.uncacheRoot(horse);const skeletons=new Set<THREE.Skeleton>();horse.traverse(o=>{if(o instanceof THREE.SkinnedMesh)skeletons.add(o.skeleton);});skeletons.forEach(s=>s.dispose());parent.remove(horse);}
 };
}
