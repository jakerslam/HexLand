import * as THREE from 'three';

/** Shared miniature freight for dockside staging and decorative trade voyages. */
export function createPortCargo(){
 const crateGeometry=new THREE.BoxGeometry(.038,.038,.038);
 const barrelGeometry=new THREE.CylinderGeometry(.019,.019,.043,9,2);
 barrelGeometry.rotateX(Math.PI/2);
 const hoopGeometry=new THREE.TorusGeometry(.0185,.0025,4,9);
 hoopGeometry.rotateX(Math.PI/2);
 const crateMaterial=new THREE.MeshStandardMaterial({color:'#a97945',roughness:.95});
 const barrelMaterial=new THREE.MeshStandardMaterial({color:'#87552e',roughness:.95});
 const hoopMaterial=new THREE.MeshStandardMaterial({color:'#51483b',roughness:.8});
 const create=(aboard=false)=>{
  const group=new THREE.Group();
  const crate=(x:number,y:number,z:number)=>{
   const box=new THREE.Mesh(crateGeometry,crateMaterial);box.position.set(x,y,z);group.add(box);
  };
  const barrel=(x:number,y:number,z:number)=>{
   const body=new THREE.Mesh(barrelGeometry,barrelMaterial);body.position.set(x,y,z);group.add(body);
   for(const offset of [-.012,.012]){const hoop=new THREE.Mesh(hoopGeometry,hoopMaterial);hoop.position.set(x,y,z+offset);group.add(hoop);}
  };
  if(aboard){
   crate(-.045,.10,.12);barrel(.045,.10,.12);
  }else{
   crate(-.035,-.15,.115);crate(.004,-.15,.115);barrel(.04,-.10,.12);
  }
  return group;
 };
 const dispose=()=>{
  for(const geometry of [crateGeometry,barrelGeometry,hoopGeometry])geometry.dispose();
  for(const material of [crateMaterial,barrelMaterial,hoopMaterial])material.dispose();
 };
 return {create,dispose};
}
