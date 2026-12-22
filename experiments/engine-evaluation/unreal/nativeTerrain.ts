import {carvedRiverHeight} from './riverGeometry';
import type {WorldGraph} from '../../../packages/world/src/index';
import {terrainSurfaceHeight} from '../../../packages/renderer/src/terrain/terrainPlacement';

/** Blend legacy per-tile relief into the common surface at every hex boundary.
 * This is a native mesh placement correction, independent of game topology.
 */
export function nativeUncarvedSurfaceHeight(world:WorldGraph,x:number,y:number,tileIds:string[]){
 if(world.geology?.enabled&&world.geology.mode==='continuous')
  return terrainSurfaceHeight(world,x,y,tileIds);
 const base=terrainSurfaceHeight(world,x,y,[]);
 let height=base;
 for(const id of tileIds){
  const tile=world.tiles[id];
  if(!tile)continue;
  const dx=Math.abs(x-1.5*tile.q),dy=Math.abs(y-Math.sqrt(3)*(tile.r+tile.q/2));
  const edge=Math.max(0,Math.min(Math.sqrt(3)/2-dy,(Math.sqrt(3)-Math.sqrt(3)*dx-dy)/2));
  const t=Math.min(1,edge/.22),blend=t*t*(3-2*t);
  height=Math.max(height,base+(terrainSurfaceHeight(world,x,y,[id])-base)*blend);
 }
 return height;
}

/** Seat native structures against the same blended surface used by their mesh. */
export function nativeBuildingBaseHeight(world:WorldGraph,nodeId:string,level:1|2){
 const node=world.nodes[nodeId];
 if(!node)return .065;
 const tiles=node.adjacentTileIds.filter(id=>world.tiles[id]?.terrainId!=='lake'&&
  (node.type==='center'||!['mountain','clay'].includes(world.tiles[id]?.terrainId??'')));
 if(!tiles.length)return .065;
 const radius=level===2?.4:.31;
 let height=nativeSurfaceHeight(world,node.x,node.y,tiles);
 for(const r of [radius*.5,radius])for(let i=0;i<24;i++){
  const angle=i*Math.PI*2/24;
  height=Math.max(height,nativeSurfaceHeight(world,node.x+Math.cos(angle)*r,node.y+Math.sin(angle)*r,tiles));
 }
 return Math.max(.065,height-.045);
}

export function nativeSurfaceHeight(world:WorldGraph,x:number,y:number,tileIds:string[]){
 return carvedRiverHeight(world,x,y,nativeUncarvedSurfaceHeight(world,x,y,tileIds));
}
