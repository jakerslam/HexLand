import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

const requests=new Map<string,Promise<THREE.Group>>();
/** Cached, immutable source models. Clones share GPU geometry and materials. */
export function loadSeafarersAsset(name:string):Promise<THREE.Group>{
 let request=requests.get(name);
 if(!request){
  request=new GLTFLoader().loadAsync('/assets/seafarers/'+name+'.glb').then(({scene})=>{
   const model=new THREE.Group();scene.rotation.x=Math.PI/2;model.add(scene);model.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
   const waterline=scene.getObjectByName('HexLand_Waterline')?.getWorldPosition(new THREE.Vector3());
   const scale=name==='merchant'||name==='warship'||name==='pirate'?.92/Math.max(size.x,size.y):.64/Math.max(size.x,size.y);
   const wrapper=new THREE.Group();model.position.set(-center.x,-center.y,waterline?-waterline.z:-bounds.min.z);
   wrapper.add(model);wrapper.scale.setScalar(scale);
   if(waterline)wrapper.userData.hull={length:size.y*scale,width:size.x*scale};
   return wrapper;
  }).catch(error=>{requests.delete(name);throw error;});
  requests.set(name,request);
 }
 return request.then(model=>model.clone(true));
}
