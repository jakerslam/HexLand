import * as THREE from 'three';

type Transition={
 parent:THREE.Group;previous:THREE.Group;city:THREE.Object3D;previousMaterials:THREE.Material[];
 cityMaterials:{material:THREE.Material;opacity:number;transparent:boolean;depthWrite:boolean;delay:number}[];
 start:number;baseZ:number;
};

/** Presentation-only crossfade from the existing village into the expanded city. */
export function createCityUpgradeTransitions(){
 const transitions:Transition[]=[];
 const begin=(parent:THREE.Group,previous:THREE.Group,city:THREE.Object3D,previousMaterials:THREE.Material[],cityMaterials:THREE.Material[],now:number)=>{
  for(let i=transitions.length-1;i>=0;i--)if(transitions[i]!.city===city){finish(transitions[i]!);transitions.splice(i,1);}
  const delays=new Map<THREE.Material,number>();
  const stages:Record<string,number>={City_Street_Network:0,City_TownHall:.04,City_Residence_A:.08,City_Residence_B:.16,City_Residence_C:.22,City_Marketplace:.26,City_Landmark_Windmill:.30};
  city.traverse(object=>{
   if(!(object instanceof THREE.Mesh))return;
   let ancestor:THREE.Object3D|null=object,delay=0;
   while(ancestor&&ancestor!==city){if(ancestor.name in stages){delay=stages[ancestor.name]!;break;}ancestor=ancestor.parent;}
   for(const material of Array.isArray(object.material)?object.material:[object.material])delays.set(material,delay);
  });
  const materials=[...new Set(cityMaterials)].map(material=>({material,opacity:material.opacity,transparent:material.transparent,depthWrite:material.depthWrite,delay:delays.get(material)??0}));
  for(const item of materials){item.material.transparent=true;item.material.depthWrite=false;item.material.opacity=0;}
  for(const material of previousMaterials){material.transparent=true;}
  parent.add(previous);
  const baseZ=city.position.z;city.position.z=baseZ-.24;
  transitions.push({parent,previous,city,previousMaterials,cityMaterials:materials,start:now,baseZ});
 };
 const finish=(item:Transition)=>{
  item.city.position.z=item.baseZ;
  for(const entry of item.cityMaterials){entry.material.opacity=entry.opacity;entry.material.transparent=entry.transparent;entry.material.depthWrite=entry.depthWrite;}
  item.parent.remove(item.previous);
  // A detached parent has already had its materials disposed by the registry.
  if(item.parent.parent)for(const material of new Set(item.previousMaterials))material.dispose();
 };
 const update=(now:number)=>{
  for(let i=transitions.length-1;i>=0;i--){
   const item=transitions[i]!,t=THREE.MathUtils.clamp((now-item.start)/1100,0,1);
   const city=THREE.MathUtils.smoothstep(t,.12,.88),old=1-THREE.MathUtils.smoothstep(t,.12,.56);
   item.city.position.z=item.baseZ-.24*(1-city);
   for(const entry of item.cityMaterials)entry.material.opacity=entry.opacity*THREE.MathUtils.smoothstep(t,.12+entry.delay,.72+entry.delay);
   for(const material of item.previousMaterials)material.opacity=old;
   if(t>=1||!item.parent.parent){finish(item);transitions.splice(i,1);}
  }
 };
 const dispose=()=>{for(const item of transitions)finish(item);transitions.length=0;};
 return {begin,update,dispose};
}
