import type {WorldConnection,WorldGraph} from '../../../packages/world/src/index';
import {nativeSurfaceHeight} from './nativeTerrain';
import {projectRegionalPoint,type RegionalPoint} from './regionalProjection';

const cache=new WeakMap<WorldGraph,Map<string,RegionalPoint[][]>>();
/** Three terrain-sampled points across each road section, in presentation space.
 * The center and both verges follow the same surface as the terrain mesh.
 */
export function nativeRoadSections(world:WorldGraph,edge:WorldConnection):RegionalPoint[][]{
 let roads=cache.get(world);
 if(!roads){roads=new Map();cache.set(world,roads);}
 const existing=roads.get(edge.id);
 if(existing)return existing;
 const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
 const length=Math.hypot(b.x-a.x,b.y-a.y);
 const sx=-(b.y-a.y)/length,sy=(b.x-a.x)/length;
 const sections=Array.from({length:13},(_,i)=>[-.065,0,.065].map(offset=>{
  const x=a.x+(b.x-a.x)*i/12+sx*offset,y=a.y+(b.y-a.y)*i/12+sy*offset;
  const z=nativeSurfaceHeight(world,x,y,edge.adjacentTileIds);
  return projectRegionalPoint(world,x,y,z);
 }));
 roads.set(edge.id,sections);
 return sections;
}
