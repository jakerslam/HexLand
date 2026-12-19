import * as THREE from 'three';
import type {WorldGraph} from '@hexlands/world';

/** Gallery-only geometry. Gameplay uses the uninterrupted ocean mesh. */
export function lakeWaterGeometry(world:WorldGraph,z:number){
 const positions:number[]=[],uvs:number[]=[],indices:number[]=[];
 const rings=12,sides=48;
 for(const tile of Object.values(world.tiles)){
  if(tile.terrainId!=='lake')continue;
  const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2),base=positions.length/3;
  for(let ring=1;ring<=rings;ring++)for(let i=0;i<sides;i++){
   const angle=i*Math.PI*2/sides,sector=Math.floor(angle/(Math.PI/3)),normal=(sector+.5)*Math.PI/3;
   const radius=(ring/rings)*Math.cos(Math.PI/6)/Math.cos(angle-normal);
   const x=cx+Math.cos(angle)*radius,y=cy+Math.sin(angle)*radius;
   positions.push(x,y,z);uvs.push(x,y);
  }
  const center=positions.length/3;positions.push(cx,cy,z);uvs.push(cx,cy);
  for(let i=0;i<sides;i++){
   const next=(i+1)%sides;
   indices.push(center,base+i,base+next);
   for(let ring=0;ring<rings-1;ring++){
    const a=base+ring*sides+i,b=base+ring*sides+next,c=b+sides,d=a+sides;
    indices.push(a,d,c,a,c,b);
   }
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 return geometry;
}

/** Keep the production ocean shader in isolated asset galleries. */
export function clipOceanToLakeTiles(surface:{mesh:THREE.Mesh;seabed:THREE.Mesh},world:WorldGraph){
 surface.mesh.geometry.dispose();surface.seabed.geometry.dispose();
 surface.mesh.geometry=lakeWaterGeometry(world,-.18);
 surface.seabed.geometry=lakeWaterGeometry(world,-.65);
}
