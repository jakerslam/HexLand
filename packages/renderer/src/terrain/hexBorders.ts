import * as THREE from 'three';
import {sampleTerrainHeight,type WorldGraph} from '@hexlands/world';

/** All board edges share a style and never need individual picking. */
export function createHexBorders(world:WorldGraph){
 const points:number[]=[];
 for(const edge of Object.values(world.connections)){
  if(edge.kind!=='perimeter')continue;
  const a=world.nodes[edge.fromNodeId],b=world.nodes[edge.toNodeId];
  if(!a||!b)continue;
  const offset=edge.adjacentTileIds.some(id=>['clay','mountain'].includes(world.tiles[id]?.terrainId??''))?.045:.16;
  points.push(a.x,a.y,sampleTerrainHeight(world,a.x,a.y)+offset,b.x,b.y,sampleTerrainHeight(world,b.x,b.y)+offset);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 const material=new THREE.LineBasicMaterial({color:'#25241f',transparent:true,opacity:.62,depthTest:false,depthWrite:false,toneMapped:false});
 const lines=new THREE.LineSegments(geometry,material);
 lines.name='Terrain:HexBorders';lines.renderOrder=1.5;lines.raycast=()=>{};
 return lines;
}
