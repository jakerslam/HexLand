import * as THREE from 'three';

/** Cosmetic cloth wear for a vessel that has already been removed by the rules. */
export function createSailWear(ship:THREE.Object3D){
 const size=64,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/(size-1),v=y/(size-1);
  const holes=Math.min(Math.hypot((u-.28)*1.4,v-.72),Math.hypot((u-.72)*1.6,v-.42));
  const edge=.09+Math.sin(u*37)*.025+Math.sin(u*71)*.018;
  const value=Math.round(255*Math.max(0,Math.min(1,Math.min(holes*5,(1-v-edge)*5))));
  const i=(y*size+x)*4;data.set([value,value,value,255],i);
 }
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 texture.needsUpdate=true;
 const copies:THREE.Material[]=[];
 ship.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  let part:THREE.Object3D|null=object,cloth=false;
  while(part&&part!==ship){if(/cloth|sail/i.test(part.name)){cloth=true;break;}part=part.parent;}
  if(!cloth)return;
  const clone=(original:THREE.Material)=>{
   const material=original.clone();
   if(material instanceof THREE.MeshStandardMaterial||material instanceof THREE.MeshBasicMaterial){
    material.alphaMap=texture;material.alphaTest=.02;
   }
   copies.push(material);return material;
  };
  object.material=Array.isArray(object.material)?object.material.map(clone):clone(object.material);
 });
 return {setDamage(amount:number){
  for(const material of copies)if(material instanceof THREE.MeshStandardMaterial||material instanceof THREE.MeshBasicMaterial)material.alphaTest=.02+THREE.MathUtils.clamp(amount,0,1)*.58;
 },dispose(){for(const material of copies)material.dispose();texture.dispose();}};
}
