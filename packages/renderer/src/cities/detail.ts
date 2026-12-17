import * as THREE from 'three';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';

/** Reduced index buffers share the original vertex and skin attributes. */
export function createCitiesDetail(){
 const pairs=new WeakMap<THREE.BufferGeometry,{full:THREE.BufferGeometry;reduced:THREE.BufferGeometry}>();
 const reducedGeometries=new Set<THREE.BufferGeometry>();
 let reduced=false,disposed=false;
 const apply=(root:THREE.Object3D)=>{
  root.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   const pair=pairs.get(o.geometry);
   if(pair)o.geometry=reduced?pair.reduced:pair.full;
  });
 };
 const register=async(gltf:GLTF,id:string,onReady:()=>void)=>{
  let indices:Record<string,string>;
  try{
   const response=await fetch('/assets/cities-knights/lods/'+id+'.json');
   if(!response.ok)return;
   indices=await response.json() as Record<string,string>;
  }catch{return;}
  if(disposed)return;
  gltf.scene.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   const ref=gltf.parser.associations.get(o) as {meshes?:number;primitives?:number}|undefined;
   if(ref?.meshes===undefined||ref.primitives===undefined)return;
   const encoded=indices[ref.meshes+':'+ref.primitives];if(!encoded||pairs.has(o.geometry))return;
   const bytes=atob(encoded),index=new Uint32Array(bytes.length/4);
   for(let i=0;i<index.length;i++)index[i]=(bytes.charCodeAt(i*4)|bytes.charCodeAt(i*4+1)<<8|bytes.charCodeAt(i*4+2)<<16|bytes.charCodeAt(i*4+3)<<24)>>>0;
   const full=o.geometry,low=new THREE.BufferGeometry();
   for(const name of Object.keys(full.attributes))low.setAttribute(name,full.getAttribute(name));
   low.setIndex(new THREE.BufferAttribute(index,1));low.computeBoundingSphere();
   const pair={full,reduced:low};pairs.set(full,pair);pairs.set(low,pair);reducedGeometries.add(low);
  });
  onReady();
 };
 return {register,apply,set(value:boolean,root:THREE.Object3D){if(value!==reduced){reduced=value;apply(root);}},refresh(root:THREE.Object3D){apply(root);},dispose(){disposed=true;reducedGeometries.forEach(g=>g.dispose());reducedGeometries.clear();}};
}
