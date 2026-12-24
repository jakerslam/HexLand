import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';

type TerrainTile = {biome:string;vertices:number[][];triangles:number[][]};

/** Raycast the same flat-region triangle data already exported to Unreal.
 * No alternate terrain generation; the disposable CPU-only meshes use Three.js's
 * existing geometry/ray intersection. Call only in the opt-in riverbank study. */
export function createRiverBankContactSampler(tiles:readonly TerrainTile[]){
 const material=new MeshBasicMaterial({side:DoubleSide});
 const meshes=tiles.filter(t=>t.biome!=='lake'&&t.biome!=='fog').map(t=>{
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(t.vertices.flat(),3));
  geometry.setIndex(t.triangles.flat());geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return new Mesh(geometry,material);
 });
 const top=Math.max(0,...meshes.map(m=>m.geometry.boundingBox!.max.z))+1;
 const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1));
 return {
  height(x:number,y:number,carvedHeight:number){
   ray.ray.origin.set(x,y,top);
   const hit=ray.intersectObjects(meshes,false)[0]?.point.z;
   // A separate tall mesh may cross the river (known headwater defect).
   // Never drape the bank onto a peak far from the shared carved elevation.
   return (hit!==undefined&&Number.isFinite(hit)&&Math.abs(hit-carvedHeight)<=.1?hit:carvedHeight)+.003;
  },
  dispose(){for(const mesh of meshes)mesh.geometry.dispose();material.dispose();}
 };
}
