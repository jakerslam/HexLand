import * as THREE from 'three';

/** Give an instance its own materials while preserving sharing within the model. */
export function cloneInstanceMaterials(
 root:THREE.Object3D,
 owned:THREE.Material[],
 configure:(material:THREE.Material,source:THREE.Material)=>void,
 partition:(mesh:THREE.Mesh)=>string=()=> ''
){
 const copies=new Map<THREE.Material,Map<string,THREE.Material>>();
 const clone=(source:THREE.Material,part:string)=>{
  let partitions=copies.get(source);
  if(!partitions){partitions=new Map();copies.set(source,partitions);}
  let material=partitions.get(part);
  if(!material){
   material=source.clone();
   configure(material,source);
   partitions.set(part,material);
   owned.push(material);
  }
  return material;
 };
 root.traverse(object=>{
  if(object instanceof THREE.Mesh){
   const part=partition(object);
   object.material=Array.isArray(object.material)?object.material.map(source=>clone(source,part)):clone(object.material,part);
  }
 });
}

const cityStageDelays:Record<string,number>={
 City_Street_Network:0,City_TownHall:.04,City_Residence_A:.08,City_Residence_B:.16,
 City_Residence_C:.22,City_Marketplace:.26,City_Landmark_Windmill:.30
};

/** Preserve independently timed construction stages when sharing materials. */
export function cityMaterialStage(object:THREE.Object3D,root:THREE.Object3D){
 let ancestor:THREE.Object3D|null=object;
 while(ancestor&&ancestor!==root){
  if(ancestor.name in cityStageDelays)return ancestor.name;
  ancestor=ancestor.parent;
 }
 return '';
}
export function cityStageDelay(object:THREE.Object3D,root:THREE.Object3D){
 return cityStageDelays[cityMaterialStage(object,root)]??0;
}
