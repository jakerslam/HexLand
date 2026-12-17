import * as THREE from 'three';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {characterLodIndexUrl} from '@hexlands/content';

type Level=0|1|2;
type Pair=Record<Level,THREE.BufferGeometry>;
const geometryPairs=new WeakMap<THREE.BufferGeometry,Pair>();
const registered=new WeakMap<GLTF,Promise<void>>();
/** Sidecars contain simplified index buffers. Source vertex and skin attributes remain shared. */
export function registerCharacterLods(file:GLTF,url:string):Promise<void>{
 const existing=registered.get(file);if(existing)return existing;
 const pending=(async()=>{
  try{
   const response=await fetch(characterLodIndexUrl(url));if(!response.ok)return;
   const data=await response.json() as Record<'1'|'2',Record<string,string>>;
   file.scene.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const association=file.parser.associations.get(object) as {meshes?:number;primitives?:number}|undefined;
    if(association?.meshes===undefined||association.primitives===undefined||geometryPairs.has(object.geometry))return;
    const full=object.geometry,key=association.meshes+':'+association.primitives;
    const pair:Pair={0:full,1:full,2:full};
    for(const level of [1,2] as const){
     const encoded=data[String(level) as '1'|'2']?.[key];if(!encoded)continue;
     const raw=atob(encoded),index=new Uint32Array(raw.length/4);
     for(let i=0;i<index.length;i++)index[i]=(raw.charCodeAt(i*4)|raw.charCodeAt(i*4+1)<<8|raw.charCodeAt(i*4+2)<<16|raw.charCodeAt(i*4+3)<<24)>>>0;
     const reduced=new THREE.BufferGeometry();
     for(const name of Object.keys(full.attributes))reduced.setAttribute(name,full.getAttribute(name));
     reduced.morphAttributes=full.morphAttributes;reduced.morphTargetsRelative=full.morphTargetsRelative;
     reduced.setIndex(new THREE.BufferAttribute(index,1));reduced.computeBoundingSphere();pair[level]=reduced;
    }
    for(const geometry of Object.values(pair))geometryPairs.set(geometry,pair);
   });
  }catch{/* Full detail remains available if the optional sidecar cannot be loaded. */}
 })();
 registered.set(file,pending);return pending;
}
/** Switch only on a level change. Cached geometries are shared across instances. */
export function applyCharacterLod(root:THREE.Object3D,level:Level){
 if(root.userData.characterLod===level)return;
 root.userData.characterLod=level;
 root.traverse(object=>{if(object instanceof THREE.Mesh){const pair=geometryPairs.get(object.geometry);if(pair)object.geometry=pair[level];}});
}
