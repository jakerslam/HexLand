import * as THREE from 'three';
import type {WorldGraph} from '../../packages/world/src/index';
import {terrainTileGeometry,conformTerrainRelief} from '../../packages/renderer/src/terrain/terrainSurface';
import {createTerrainPigmentSampler} from '../../packages/renderer/src/terrain/transitions/organicGround';
import {coastalTileShape,COASTAL_BEACH_WIDTH} from '../../packages/renderer/src/terrain/transitions/coastline';
import {createCoastalBeachGeometry} from '../../packages/renderer/src/terrain/transitions/edgeTransitions';
import {createMountainLayer} from '../../packages/renderer/src/terrain/mountain/MountainTile';
import {createClayLayer} from '../../packages/renderer/src/terrain/clay/ClayTile';
import type {GameState} from '../../packages/engine/src/index';
import {terrainSurfaceHeight} from '../../packages/renderer/src/terrain/terrainPlacement';

// Transfer the production landform and pigment field, retaining its shared edge sampling.
export function showcaseTerrain(world:WorldGraph,game:GameState){
 const pigment=createTerrainPigmentSampler(world);
 const pack=(geometry:THREE.BufferGeometry,ox=0,oy=0,beach=false)=>{
  const p=geometry.getAttribute('position'),c=geometry.getAttribute('color'),index=geometry.getIndex();
  const vertices:number[][]=[],colors:number[][]=[],triangles:number[][]=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)+ox,y=p.getY(i)+oy,z=p.getZ(i);
   vertices.push([x,y,z]);
   const rgb=beach&&c?{r:c.getX(i),g:c.getY(i),b:c.getZ(i)}:pigment(x,y);
   colors.push([rgb.r,rgb.g,rgb.b]);
  }
  if(index)for(let i=0;i<index.count;i+=3)triangles.push([index.getX(i),index.getX(i+1),index.getX(i+2)]);
  else for(let i=0;i<p.count;i+=3)triangles.push([i,i+1,i+2]);
  geometry.dispose();
  return {vertices,colors,triangles};
 };
 const meshes=Object.values(world.tiles).filter(t=>t.terrainId!=='lake').map(tile=>{
  const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2);
  return {tileId:tile.id,...pack(terrainTileGeometry(world,tile.id,coastalTileShape(world,tile.id)),x,y)};
 });
 const beach=createCoastalBeachGeometry(world,COASTAL_BEACH_WIDTH,(x,y,id)=>terrainSurfaceHeight(world,x,y,[id]));
 const relief: {vertices:number[][];colors:number[][];triangles:number[][]}[]=[];
 for(const [kind,layer] of [
  ['mountain',createMountainLayer(world,game.roads,game.structures)],
  ['clay',createClayLayer(world,game.roads,{structures:game.structures})]
 ] as const){
  conformTerrainRelief(world,layer.group,layer.geometries,pigment,kind);
  layer.group.updateMatrixWorld(true);
  const vertices:number[][]=[],colors:number[][]=[],triangles:number[][]=[];
  const v=new THREE.Vector3(),matrix=new THREE.Matrix4(),instance=new THREE.Matrix4(),tint=new THREE.Color();
  layer.group.traverse(object=>{
   if(!(object instanceof THREE.Mesh))return;
   // Contact-shadow decals are presentation materials, not landform geometry.
   const material=Array.isArray(object.material)?object.material[0]:object.material;
   if(!material||material.transparent||material.depthWrite===false)return;
   const g=object.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),idx=g.getIndex();
   if(!p)return;
   const count=object instanceof THREE.InstancedMesh?object.count:1;
   for(let j=0;j<count;j++){
    matrix.copy(object.matrixWorld);tint.setRGB(1,1,1);
    if(object instanceof THREE.InstancedMesh){
     object.getMatrixAt(j,instance);matrix.multiply(instance);
     if(object.instanceColor)object.getColorAt(j,tint);
    }
    const offset=vertices.length;
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(matrix);vertices.push([v.x,v.y,v.z]);
     colors.push([tint.r*(c?c.getX(i):1),tint.g*(c?c.getY(i):1),tint.b*(c?c.getZ(i):1)]);
    }
    if(idx)for(let i=0;i<idx.count;i+=3)triangles.push([offset+idx.getX(i),offset+idx.getX(i+1),offset+idx.getX(i+2)]);
    else for(let i=0;i<p.count;i+=3)triangles.push([offset+i,offset+i+1,offset+i+2]);
   }
  });
  if(vertices.length)relief.push({vertices,colors,triangles});
  for(const g of layer.geometries)g.dispose();
  for(const m of layer.materials)m.dispose();
 }
 const borders:number[][][]=[],labels:{position:number[];number:number}[]=[];
 for(const tile of Object.values(world.tiles)){
  if(tile.terrainId==='lake')continue;
  const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
  if(tile.numberToken)labels.push({position:[cx,cy,terrainSurfaceHeight(world,cx,cy,[tile.id])+0.12],number:tile.numberToken});
  for(let edge=0;edge<6;edge++){
   let previous:number[]|undefined;
   for(let j=0;j<=8;j++){
    const t=j/8,a=edge*Math.PI/3,b=(edge+1)*Math.PI/3;
    const x=cx+Math.cos(a)*(1-t)+Math.cos(b)*t,y=cy+Math.sin(a)*(1-t)+Math.sin(b)*t;
    const p=[x,y,terrainSurfaceHeight(world,x,y,[tile.id])+0.018];
    if(previous)borders.push([previous,p]);
    previous=p;
   }
  }
 }
 return {meshes,relief,borders,labels,beach:beach?pack(beach,0,0,true):null};
}
