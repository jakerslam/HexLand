import * as THREE from 'three';
import type {Road} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';

export function distanceToSegment(px:number,py:number,ax:number,ay:number,bx:number,by:number){
 const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/length)):0;
 return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}

export function roadElevation(world:WorldGraph,connectionId:string){
 const connection=world.connections[connectionId];if(!connection)return .035;
 const terrainIds=connection.adjacentTileIds.map(tileId=>world.tiles[tileId]?.terrainId);
 if(terrainIds.includes('lake'))return .16;
 if(terrainIds.includes('forest'))return .061;
 return .035;
}

export function createRoadGeometry(world:WorldGraph,roads:Record<string,Road>,players:{id:string;color:string}[],width=.16){
 const positions:number[]=[],colors:number[]=[],half=width/2;
 for(const road of Object.values(roads)){
  const connection=world.connections[road.connectionId];if(!connection)continue;
  const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(!length)continue;
  const nx=-dy/length*half,ny=dx/length*half,z=roadElevation(world,connection.id),color=new THREE.Color(players.find(player=>player.id===road.ownerId)?.color??'#66513a');
  const corners:[number,number,number][]=[[a.x+nx,a.y+ny,z],[a.x-nx,a.y-ny,z],[b.x-nx,b.y-ny,z],[b.x+nx,b.y+ny,z]];
  for(const index of [0,1,2,0,2,3]){const point=corners[index];positions.push(...point);colors.push(color.r,color.g,color.b);}
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
