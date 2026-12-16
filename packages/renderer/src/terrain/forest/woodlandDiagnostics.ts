import * as THREE from 'three';
import {axialToWorld,type WorldGraph} from '@hexlands/world';
import type {TreePlacement} from './forestComposition';
import {tileAtVegetationPoint,vegetationNoise} from './vegetationPlacement';
import {WoodlandSpatialIndex} from './woodlandClearings';
import type {WoodlandSettings} from './woodlandSettings';

export const WOODLAND_DIAGNOSTICS=['off','radii','density','species','coverage','edges','infrastructure','chunks','instances','shadows','assets'] as const;
export type WoodlandDiagnostic=typeof WOODLAND_DIAGNOSTICS[number];

/** Diagnostic-only meshes. Nothing here is added during normal gameplay. */
export function createWoodlandDiagnostics(world:WorldGraph,trees:TreePlacement[],settings:WoodlandSettings,mode:WoodlandDiagnostic){
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const register=(geometry:THREE.BufferGeometry,material:THREE.Material)=>{geometries.push(geometry);materials.push(material);};
 const speciesColors={oak:'#75d35c',pine:'#46a4ed',birch:'#f5dc6a'};
 if(mode==='radii'||mode==='instances'||mode==='shadows'||mode==='assets'){
  for(const part of mode==='radii'?['trunk','canopy']:[mode]){
   const geometry=new THREE.RingGeometry(.93,1,24),material=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.8,depthTest:false,side:THREE.DoubleSide});
   const mesh=new THREE.InstancedMesh(geometry,material,trees.length),dummy=new THREE.Object3D();
   trees.forEach((tree,index)=>{
    const radius=part==='trunk'?tree.trunkRadius:part==='canopy'?tree.radius:part==='shadows'?tree.radius*1.05:.07;
    dummy.position.set(tree.x,tree.y,.09);dummy.scale.set(radius,radius,1);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
    mesh.setColorAt(index,new THREE.Color(part==='trunk'?'#ffac52':part==='canopy'?'#66e8d8':part==='shadows'?'#db81ef':speciesColors[tree.species]));
   });
   mesh.renderOrder=6;group.add(mesh);register(geometry,material);
  }
 }
 if(mode==='density'||mode==='species'||mode==='coverage'||mode==='edges'){
  const index=new WoodlandSpatialIndex<TreePlacement>();for(const tree of trees)index.insert(tree,tree.x-tree.radius,tree.y-tree.radius,tree.x+tree.radius,tree.y+tree.radius);
  const samples:{x:number;y:number;value:number}[]=[];
  for(const tile of Object.values(world.tiles)){
   if(tile.terrainId!=='forest')continue;const center=axialToWorld(tile.q,tile.r);
   for(let dx=-.8;dx<=.8;dx+=.2)for(let dy=-.8;dy<=.8;dy+=.2){
    const x=center.x+dx,y=center.y+dy;if(tileAtVegetationPoint(world,x,y)?.id!==tile.id)continue;
    let value=0;
    if(mode==='density')value=vegetationNoise(world.seed,x*.62*settings.clusterScale/settings.clearingSize+4,y*.62*settings.clusterScale/settings.clearingSize-8);
    if(mode==='species')value=vegetationNoise(world.seed+91,x*.43,y*.43);
    if(mode==='coverage')value=Math.min(1,index.near(x,y,.5).filter(tree=>Math.hypot(tree.x-x,tree.y-y)<tree.radius).length/2);
    if(mode==='edges'){
     let distance=settings.boundaryWidth;
     for(let side=0;side<6;side++){
      const angle=(side+.5)*Math.PI/3,nx=Math.cos(angle),ny=Math.sin(angle);
      if(tileAtVegetationPoint(world,center.x+nx*1.74,center.y+ny*1.74)?.terrainId!=='forest')
       distance=Math.min(distance,Math.sqrt(3)/2-dx*nx-dy*ny);
     }
     value=Math.max(0,Math.min(1,distance/settings.boundaryWidth));
    }
    samples.push({x,y,value});
   }
  }
  const geometry=new THREE.PlaneGeometry(.19,.19),material=new THREE.MeshBasicMaterial({transparent:true,opacity:.55,depthTest:false,side:THREE.DoubleSide});
  const mesh=new THREE.InstancedMesh(geometry,material,samples.length),dummy=new THREE.Object3D(),low=new THREE.Color('#3d72dd'),high=new THREE.Color('#ffb947');
  samples.forEach((sample,i)=>{dummy.position.set(sample.x,sample.y,.09);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,low.clone().lerp(high,sample.value));});
  mesh.renderOrder=6;group.add(mesh);register(geometry,material);
 }
 if(mode==='chunks'){
  const lines:number[]=[],seen=new Set<string>();
  for(const tile of Object.values(world.tiles)){if(tile.terrainId!=='forest')continue;const c=axialToWorld(tile.q,tile.r);
   for(let x=Math.floor(c.x-1);x<=Math.floor(c.x+1);x++)for(let y=Math.floor(c.y-1);y<=Math.floor(c.y+1);y++){
    const key=`${x},${y}`;if(seen.has(key))continue;seen.add(key);
    const z=.09;lines.push(x,y,z,x+1,y,z,x+1,y,z,x+1,y+1,z,x+1,y+1,z,x,y+1,z,x,y+1,z,x,y,z);
   }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  const material=new THREE.LineBasicMaterial({color:'#52d9ec',depthTest:false,transparent:true,opacity:.75});
  const mesh=new THREE.LineSegments(geometry,material);mesh.renderOrder=6;group.add(mesh);register(geometry,material);
 }
 return{group,geometries,materials};
}
