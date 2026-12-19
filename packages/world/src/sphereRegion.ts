import {hexDistance,type WorldGraph} from './index';
import type {SphereTopology,SphereVector} from './spherical';

export interface SphereFrame {
 origin:SphereVector;
 east:SphereVector;
 north:SphereVector;
 up:SphereVector;
 radiusMeters:number;
}
const dot=(a:SphereVector,b:SphereVector)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:SphereVector,b:SphereVector):SphereVector=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:SphereVector):SphereVector=>{const n=Math.hypot(...a);if(!Number.isFinite(n)||!n)throw new RangeError('Invalid vector.');return [a[0]/n,a[1]/n,a[2]/n];};
/** Coordinates are east, north, up in meters. Global positions are planet-centered meters. */
export function createSphereFrame(direction:SphereVector,radiusMeters:number):SphereFrame{
 if(!Number.isFinite(radiusMeters)||radiusMeters<=0)throw new RangeError('Invalid radius.');
 const up=unit(direction),east=unit(cross(Math.abs(up[2])>.999999?[0,1,0]:[0,0,1],up)),north=cross(up,east);
 return {origin:[up[0]*radiusMeters,up[1]*radiusMeters,up[2]*radiusMeters],east,north,up,radiusMeters};
}
export function globalToLocal(frame:SphereFrame,p:SphereVector):SphereVector{
 const d:SphereVector=[p[0]-frame.origin[0],p[1]-frame.origin[1],p[2]-frame.origin[2]];
 return [dot(d,frame.east),dot(d,frame.north),dot(d,frame.up)];
}
export function localToGlobal(frame:SphereFrame,p:SphereVector):SphereVector{
 return [0,1,2].map(i=>frame.origin[i]!+p[0]*frame.east[i]!+p[1]*frame.north[i]!+p[2]*frame.up[i]!) as unknown as SphereVector;
}
/** Project a local horizontal offset to the sphere at the requested radial elevation. */
export function surfaceAtLocal(frame:SphereFrame,east:number,north:number,elevation=0):SphereVector{
 if(![east,north,elevation].every(Number.isFinite)||frame.radiusMeters+elevation<=0)throw new RangeError('Invalid surface offset.');
 const d=unit(localToGlobal(frame,[east,north,0])),r=frame.radiusMeters+elevation;
 return [d[0]*r,d[1]*r,d[2]*r];
}
export function sphereBearing(frame:SphereFrame,target:SphereVector):number{
 const d=globalToLocal(frame,target);
 if(Math.hypot(d[0],d[1])<1e-9)throw new RangeError('Bearing is undefined.');
 return (Math.atan2(d[0],d[1])*180/Math.PI+360)%360;
}
export interface CompatibleRegion {
 id:string;
 centerCellId:string;
 tileToCell:Record<string,string>;
 nodeToVertex:Record<string,string>;
 connectionToEdge:Record<string,string>;
 /** The region is an induced graph; edges crossing its boundary are inaccessible. */
 boundaryCellIds:string[];
}
/** Find an induced spherical patch isomorphic to the existing board's cell adjacency.
 * Scenario terrain, tokens, vertices and legal placements remain the canonical board data.
 */
export function matchSphereRegion(topology:SphereTopology,world:WorldGraph,centerCellId:string):CompatibleRegion|null{
 const center=topology.cells[centerCellId];if(!center||center.vertices.length!==6)return null;
 const tiles=Object.values(world.tiles),byId=new Map(tiles.map(t=>[t.id,t]));
 const origin=byId.get('0,0');if(!origin)return null;
 const distance=(a:typeof origin,b:typeof origin)=>hexDistance(a,b);
 const neighbors=new Map(tiles.map(t=>[t.id,new Set(tiles.filter(o=>distance(t,o)===1).map(o=>o.id))]));
 const max=Math.max(...tiles.map(t=>distance(t,origin)));
 const layers=new Map<string,number>([[center.id,0]]),queue=[center.id];
 for(let i=0;i<queue.length;i++){
  const id=queue[i]!,d=layers.get(id)!;if(d===max)continue;
  for(const n of topology.cells[id]!.neighbors)if(!layers.has(n)){layers.set(n,d+1);queue.push(n);}
 }
 if(layers.size!==tiles.length)return null;
 const ordered=tiles.slice().sort((a,b)=>distance(a,origin)-distance(b,origin)||a.id.localeCompare(b.id));
 const mapping=new Map<string,string>([['0,0',center.id]]),used=new Set([center.id]);
 let attempts=0;
 function search(i:number):boolean{
  if(i===ordered.length)return true;
  if(++attempts>100000)return false;
  const tile=ordered[i]!;if(mapping.has(tile.id))return search(i+1);
  for(const id of queue){
   if(used.has(id)||layers.get(id)!==distance(tile,origin!))continue;
   const cell=topology.cells[id]!;
   if(cell.vertices.length!==6)continue;
   const degree=cell.neighbors.filter(n=>layers.has(n)).length;
   if(degree!==neighbors.get(tile.id)!.size)continue;
   if([...mapping].some(([other,mapped])=>neighbors.get(tile.id)!.has(other)!==cell.neighbors.includes(mapped)))continue;
   mapping.set(tile.id,id);used.add(id);
   if(search(i+1))return true;
   mapping.delete(tile.id);used.delete(id);
  }
  return false;
 }
 if(!search(0))return null;
 // Compare incidence counts, including boundary vertices and edges.
 const signatures=(items:string[][])=>items.map(ids=>ids.slice().sort().join('|')).sort().join(';');
 const flatVertices=Object.values(world.nodes).filter(n=>n.type==='vertex').map(n=>n.adjacentTileIds);
 const flatEdges=Object.values(world.connections).filter(e=>e.kind==='perimeter').map(e=>e.adjacentTileIds);
 const selected=new Set(mapping.values()),inverse=new Map([...mapping].map(([tile,cell])=>[cell,tile]));
 const sphereVertices=new Set<string>(),sphereEdges=new Set<string>();
 for(const id of selected){const c=topology.cells[id]!;for(const v of c.vertices)sphereVertices.add(v);for(const e of c.edges)sphereEdges.add(e);}
 const vertexIncidence=new Map<string,string[]>();
 for(const id of selected)for(const v of topology.cells[id]!.vertices){
  const list=vertexIncidence.get(v)??[];list.push(inverse.get(id)!);vertexIncidence.set(v,list);
 }
 const sphereEdgeIncidence=[...sphereEdges].map(e=>topology.edges[e]!.cells.filter(c=>selected.has(c)).map(c=>inverse.get(c)!));
 if(signatures(flatVertices)!==signatures([...vertexIncidence.values()])||signatures(flatEdges)!==signatures(sphereEdgeIncidence))return null;
 // Resolve boundary corners as well as interior incidence. This retains actual
 // planetary identities for roads and settlements across regional views.
 const flatNodes=Object.values(world.nodes).filter(n=>n.type==='vertex');
 const flatConnections=Object.values(world.connections).filter(e=>e.kind==='perimeter');
 const sphereBySignature=new Map<string,string[]>();
 for(const [id,cells] of vertexIncidence){
  const key=cells.slice().sort().join('|'),list=sphereBySignature.get(key)??[];
  list.push(id);sphereBySignature.set(key,list);
 }
 const candidatesByNode=new Map(flatNodes.map(n=>[n.id,sphereBySignature.get(n.adjacentTileIds.slice().sort().join('|'))??[]]));
 const sphereEdgeByVertices=new Map([...sphereEdges].map(id=>[topology.edges[id]!.vertices.slice().sort().join('|'),id]));
 const nodeToVertex:Record<string,string>={},usedVertices=new Set<string>();
 let vertexAttempts=0;
 function assignVertices():boolean{
  if(usedVertices.size===flatNodes.length)return true;
  if(++vertexAttempts>100000)return false;
  let next='',choices:string[]|undefined;
  for(const node of flatNodes){
   if(nodeToVertex[node.id])continue;
   const adjacent=flatConnections.filter(e=>e.fromNodeId===node.id||e.toNodeId===node.id);
   const possible=candidatesByNode.get(node.id)!.filter(v=>!usedVertices.has(v)&&adjacent.every(e=>{
    const other=nodeToVertex[e.fromNodeId===node.id?e.toNodeId:e.fromNodeId];
    return !other||sphereEdgeByVertices.has([v,other].sort().join('|'));
   }));
   if(!choices||possible.length<choices.length){next=node.id;choices=possible;}
  }
  for(const v of choices??[]){
   nodeToVertex[next]=v;usedVertices.add(v);
   if(assignVertices())return true;
   delete nodeToVertex[next];usedVertices.delete(v);
  }
  return false;
 }
 if(!assignVertices())return null;
 const connectionToEdge:Record<string,string>={};
 for(const e of flatConnections){
  const id=sphereEdgeByVertices.get([nodeToVertex[e.fromNodeId]!,nodeToVertex[e.toNodeId]!].sort().join('|'));
  if(!id)return null;
  connectionToEdge[e.id]=id;
 }
 const boundaryCellIds=queue.filter(id=>topology.cells[id]!.neighbors.some(n=>!used.has(n)));
 return {id:`sphere-region:${centerCellId}:${world.radius}`,centerCellId,tileToCell:Object.fromEntries(mapping),nodeToVertex,connectionToEdge,boundaryCellIds};
}
