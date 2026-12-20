import {axialToWorld,type WorldGraph} from '../../../packages/world/src/index';
import {terrainSurfaceHeight} from '../../../packages/renderer/src/terrain/terrainPlacement';
import {projectPlacement} from './regionalProjection';

/** Resolve only the public destination of a validated choice. Never inspect concealed terrain. */
export function choiceTarget(world:WorldGraph,command:object){
 const c=command as Record<string,unknown>;
 let x:number,y:number,tiles:string[];
 const nodeId=typeof c.nodeId==='string'?c.nodeId:undefined;
 const edgeId=[c.connectionId,c.routeId,c.edgeId].find((v):v is string=>typeof v==='string');
 const tileId=typeof c.tileId==='string'?c.tileId:undefined;
 if(nodeId&&world.nodes[nodeId]){
  const n=world.nodes[nodeId]!;x=n.x;y=n.y;tiles=n.adjacentTileIds;
 }else if(edgeId&&world.connections[edgeId]){
  const e=world.connections[edgeId]!,a=world.nodes[e.fromNodeId]!,b=world.nodes[e.toNodeId]!;
  x=(a.x+b.x)/2;y=(a.y+b.y)/2;tiles=e.adjacentTileIds;
 }else if(tileId&&world.tiles[tileId]){
  const t=world.tiles[tileId]!;({x,y}=axialToWorld(t.q,t.r));tiles=[t.id];
 }else return undefined;
 return projectPlacement(world,{x,y,z:terrainSurfaceHeight(world,x,y,tiles)});
}
