import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {ResourceId} from '@hexlands/world';

let request:Promise<THREE.Group>|undefined;
export function setResourceWorksite(holder:THREE.Group,resource:ResourceId|undefined){
 holder.clear();holder.userData.resource=resource;
 if(resource!=='wood'&&resource!=='ore'&&resource!=='brick')return;
 if(!request)request=new GLTFLoader().loadAsync('/assets/environment/resource-worksites.glb')
  .then(asset=>asset.scene).catch(error=>{request=undefined;throw error;});
 void request.then(template=>{
  if(holder.userData.disposed||holder.userData.resource!==resource)return;
  const source=template.getObjectByName('Worksite_'+resource);if(!source)return;
  const model=source.clone(true);model.rotation.x=Math.PI/2;
  model.traverse(object=>{object.userData.sharedWorksiteAsset=true;});holder.add(model);
 }).catch(()=>{});
}
