import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createTownsperson} from './townsperson';

/** Instance the rigid ambient farmers while retaining independent movement anchors. */
export function createTownspersonInstances(scene:THREE.Scene,colors:readonly string[],capacity:number){
 const bodies:THREE.InstancedMesh[]=[],anchors:{group:THREE.Group;color:number;index:number}[]=[];
 const ownedGeometry:THREE.BufferGeometry[]=[],ownedMaterials:THREE.Material[]=[];
 const bodyMaterial=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.95});
 ownedMaterials.push(bodyMaterial);
 let shadow:THREE.InstancedMesh|undefined;
 for(const color of colors){
  const template=createTownsperson(color),parts:THREE.BufferGeometry[]=[];
  for(const child of template.children){
   if(!(child instanceof THREE.Mesh)||Array.isArray(child.material))continue;
   child.updateMatrix();
   if(child.material.transparent){
    if(!shadow){
     const geometry=child.geometry.clone().applyMatrix4(child.matrix),material=child.material.clone();
     ownedGeometry.push(geometry);ownedMaterials.push(material);
     shadow=new THREE.InstancedMesh(geometry,material,Math.max(1,capacity));
     shadow.count=0;shadow.frustumCulled=false;shadow.name='Ambient farmer shadows';scene.add(shadow);
    }
   }else{
    const geometry=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
    for(const name of Object.keys(geometry.attributes))if(name!=='position'&&name!=='normal')geometry.deleteAttribute(name);
    if(!geometry.getAttribute('normal'))geometry.computeVertexNormals();
    geometry.applyMatrix4(child.matrix);
    const tint=(child.material as THREE.MeshStandardMaterial).color;
    const rgb=new Float32Array(geometry.getAttribute('position').count*3);
    for(let i=0;i<rgb.length;i+=3){rgb[i]=tint.r;rgb[i+1]=tint.g;rgb[i+2]=tint.b;}
    geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));parts.push(geometry);
   }
   child.geometry.dispose();child.material.dispose();
  }
  const geometry=mergeGeometries(parts);parts.forEach(p=>p.dispose());
  if(!geometry)throw Error('Could not batch ambient farmer geometry');
  ownedGeometry.push(geometry);
  const mesh=new THREE.InstancedMesh(geometry,bodyMaterial,Math.max(1,capacity));
  mesh.count=0;mesh.frustumCulled=false;mesh.name='Ambient farmers';scene.add(mesh);bodies.push(mesh);
 }
 const counts=colors.map(()=>0),hidden=new THREE.Matrix4().makeTranslation(0,0,-10000);
 const create=(color:number)=>{
  if(!bodies[color]||anchors.length>=capacity)throw Error('Ambient farmer capacity exceeded');
  const group=new THREE.Group();group.scale.setScalar(1.44);
  const index=counts[color]++;anchors.push({group,color,index});
  bodies[color]!.count=counts[color]!;if(shadow)shadow.count=anchors.length;
  return group;
 };
 const update=()=>{
  for(let i=0;i<anchors.length;i++){
   const {group,color,index}=anchors[i]!;
   if(group.visible)group.updateMatrix();
   const matrix=group.visible?group.matrix:hidden;
   bodies[color]!.setMatrixAt(index,matrix);shadow?.setMatrixAt(i,matrix);
  }
  for(const mesh of bodies)mesh.instanceMatrix.needsUpdate=true;
  if(shadow)shadow.instanceMatrix.needsUpdate=true;
 };
 const dispose=()=>{
  for(const mesh of [...bodies,...(shadow?[shadow]:[])]){scene.remove(mesh);mesh.dispose();}
  ownedGeometry.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());
 };
 return {create,update,dispose};
}
