import {axialToWorld,type WorldGraph} from '../../../packages/world/src/index';
import {nativeSurfaceHeight as terrainSurfaceHeight} from './nativeTerrain';
import {projectPlacement} from './regionalProjection';

/** Resolve only the public destination of a validated choice. Never inspect concealed terrain. */
export function choiceTarget(world:WorldGraph,command:object){
 const c=command as Record<string,unknown>;
 const details=c.choices&&typeof c.choices==='object'?c.choices as Record<string,unknown>:{};
 const single=(v:unknown)=>Array.isArray(v)&&v.length===1&&typeof v[0]==='string'?v[0]:undefined;
 let x:number,y:number,tiles:string[];
 const nodeId=[c.nodeId,details.nodeId,c.type==='setupPlace'&&(c.kind==='harbor'||c.kind==='settlement')?c.targetId:undefined].find((v):v is string=>typeof v==='string');
 const edgeId=[c.connectionId,c.routeId,c.edgeId,single(details.connectionIds),single(c.roadConnectionIds),
  c.type==='setupPlace'&&(c.kind==='road'||c.kind==='ship')?c.targetId:undefined].find((v):v is string=>typeof v==='string');
 const tileId=[c.tileId,single(details.tileIds)].find((v):v is string=>typeof v==='string');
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
