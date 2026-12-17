import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

const modules=['Wreck_Plank','Wreck_Hull','Wreck_Railing','Wreck_Barrel','Wreck_Crate','Wreck_Mast','Wreck_Canvas','Wreck_Rope'] as const;

/** One shared set of geometry per renderer, with a lightweight fallback while loading. */
export function createWreckageLibrary(){
 const fallbackGeometry=new THREE.BoxGeometry(.24,.045,.03);
 const fallbackMaterial=new THREE.MeshStandardMaterial({color:'#805638',roughness:1});
 const prototypes=new Map<string,THREE.Object3D>();
 let disposed=false;
 const disposeSource=(root:THREE.Object3D)=>{
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
  root.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 };
 let source:THREE.Object3D|undefined;
 const ready=new Promise<boolean>(resolve=>new GLTFLoader().load('/assets/naval/wreckage.glb',gltf=>{
  if(disposed){disposeSource(gltf.scene);resolve(false);return;}
  source=gltf.scene;
  for(const name of modules){const object=source.getObjectByName(name);if(object)prototypes.set(name,object);}
  resolve(prototypes.size===modules.length);
 },undefined,()=>resolve(false)));
 function createPieces(seed:number,count=5):THREE.Object3D[]{
  return Array.from({length:Math.min(8,count)},(_,i)=>{
   const name=modules[(Math.abs(seed)+i*3)%modules.length]!,prototype=prototypes.get(name);
   if(!prototype)return new THREE.Mesh(fallbackGeometry,fallbackMaterial);
   const wrapper=new THREE.Group(),axis=new THREE.Group();
   // Convert glTF Y-up assets to the board's Z-up coordinates.
   axis.rotation.x=Math.PI/2;axis.add(prototype.clone(true));wrapper.add(axis);return wrapper;
  });
 }
 function dispose(){disposed=true;prototypes.clear();if(source)disposeSource(source);fallbackGeometry.dispose();fallbackMaterial.dispose();}
 return {createPieces,dispose,ready};
}
