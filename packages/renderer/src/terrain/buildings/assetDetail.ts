import * as THREE from 'three';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
type AssetKind='village'|'city';
let manifestRequest:Promise<Record<AssetKind,Record<string,string>>>|undefined;
const variants=new WeakMap<THREE.BufferGeometry,{full:THREE.BufferGeometry;reduced:THREE.BufferGeometry}>();

/** Keep the original vertex attributes, materials, hierarchy and animation tracks. */
export async function registerAssetDetail(gltf:GLTF,kind:AssetKind){
 const manifest=await (manifestRequest??=import('./assetLods.json').then(module=>module.default));
 gltf.scene.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  const ref=gltf.parser.associations.get(object) as {meshes?:number;primitives?:number}|undefined;
  if(ref?.meshes===undefined||ref.primitives===undefined)return;
  const encoded=(manifest[kind] as Record<string,string>)[ref.meshes+':'+ref.primitives];
  if(!encoded)return;
  const full=object.geometry;
  const existing=variants.get(full);
  if(existing)return;
  const bytes=atob(encoded),indices=new Uint32Array(bytes.length/4);
  for(let i=0;i<indices.length;i++)indices[i]=(bytes.charCodeAt(i*4)|bytes.charCodeAt(i*4+1)<<8|bytes.charCodeAt(i*4+2)<<16|bytes.charCodeAt(i*4+3)<<24)>>>0;
  const reduced=new THREE.BufferGeometry();
  for(const name of Object.keys(full.attributes))reduced.setAttribute(name,full.getAttribute(name));
  reduced.setIndex(new THREE.BufferAttribute(indices,1));
  reduced.computeBoundingSphere();
  const pair={full,reduced};variants.set(full,pair);variants.set(reduced,pair);
 });
}

export function setAssetDetail(root:THREE.Object3D,reduced:boolean){
 root.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  const pair=variants.get(object.geometry);
  if(pair)object.geometry=reduced?pair.reduced:pair.full;
 });
}

/** Hysteresis prevents flicker near the strategic camera threshold. */
export function reducedAssetDetail(zoom:number,previous:boolean){
 return previous?zoom<1.3:zoom<1;
}
