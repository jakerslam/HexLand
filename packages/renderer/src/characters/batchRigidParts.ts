import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Combine untextured rigid parts on the same animated pivot. Each vertex retains
 * its original linear material color. Animated meshes and skinned parts stay intact. */
export function batchRigidParts(root:THREE.Object3D,clips:readonly THREE.AnimationClip[]){
 const animated=new Set(clips.flatMap(c=>c.tracks.map(t=>t.name.split('.')[0])));
 const parents:THREE.Object3D[]=[];root.traverse(o=>parents.push(o));
 const materials=new Map<string,THREE.MeshStandardMaterial>();
 for(const parent of parents){
  const buckets=new Map<string,THREE.Mesh[]>();
  for(const child of parent.children){
   if(!(child instanceof THREE.Mesh)||child instanceof THREE.SkinnedMesh||child.children.length||
    animated.has(child.name)||Array.isArray(child.material))continue;
   const m=child.material;
   if(!(m instanceof THREE.MeshStandardMaterial)||m.map||m.normalMap||m.roughnessMap||m.metalnessMap||
     m.transparent||child.geometry.morphAttributes.position?.length||child.geometry.getAttribute('color'))continue;
   const key=[m.roughness,m.metalness,m.side].join(':');
   const list=buckets.get(key)??[];list.push(child);buckets.set(key,list);
  }
  for(const [key,meshes] of buckets){
   if(meshes.length<2)continue;
   const parts:THREE.BufferGeometry[]=[];
   for(const mesh of meshes){
    mesh.updateMatrix();
    const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    for(const name of Object.keys(geometry.attributes))if(name!=='position'&&name!=='normal')geometry.deleteAttribute(name);
    if(!geometry.getAttribute('normal'))geometry.computeVertexNormals();
    geometry.applyMatrix4(mesh.matrix);
    const color=(mesh.material as THREE.MeshStandardMaterial).color,colors=new Float32Array(geometry.getAttribute('position').count*3);
    for(let i=0;i<colors.length;i+=3){colors[i]=color.r;colors[i+1]=color.g;colors[i+2]=color.b;}
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(geometry);
   }
   const merged=mergeGeometries(parts);parts.forEach(p=>p.dispose());
   if(!merged)continue;
   let material=materials.get(key);
   if(!material){material=(meshes[0]!.material as THREE.MeshStandardMaterial).clone();material.color.setRGB(1,1,1);material.vertexColors=true;materials.set(key,material);}
   const combined=new THREE.Mesh(merged,material);combined.name='Batched rigid surface';
   for(const mesh of meshes)parent.remove(mesh);
   parent.add(combined);
  }
 }
 return root;
}
