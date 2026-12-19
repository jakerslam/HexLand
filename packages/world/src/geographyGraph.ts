import type {WorldGraph} from './index';
import type {SphereTopology,SphereVector} from './spherical';

/** Topological operations shared by flat boards and spherical geography.
 * Positions remain in their declared coordinate system.
 */
export interface GeographyGraph {
 kind:'axial'|'sphere';
 cells:Record<string,{id:string;vertices:string[];edges:string[];neighbors:string[]}>;
 vertices:Record<string,{id:string;cells:string[];neighbors:string[]}>;
 edges:Record<string,{id:string;cells:readonly string[];vertices:readonly [string,string]}>;
}
function assemble(kind:GeographyGraph['kind'],cellIds:string[],edges:GeographyGraph['edges'],cellVertices:Record<string,string[]>):GeographyGraph{
 const cells:GeographyGraph['cells']={},vertices:GeographyGraph['vertices']={};
 for(const id of cellIds)cells[id]={id,vertices:cellVertices[id]!,edges:[],neighbors:[]};
 for(const cell of Object.values(cells))for(const id of cell.vertices){
  const v=vertices[id]??{id,cells:[],neighbors:[]};v.cells.push(cell.id);vertices[id]=v;
 }
 for(const e of Object.values(edges)){
  for(const id of e.cells){cells[id]!.edges.push(e.id);for(const other of e.cells)if(other!==id)cells[id]!.neighbors.push(other);}
  const [a,b]=e.vertices;vertices[a]!.neighbors.push(b);vertices[b]!.neighbors.push(a);
 }
 return {kind,cells,vertices,edges};
}
export function sphericalGeography(t:SphereTopology):GeographyGraph{
 return assemble('sphere',Object.keys(t.cells),t.edges,Object.fromEntries(Object.values(t.cells).map(c=>[c.id,c.vertices])));
}
export function flatGeography(w:WorldGraph):GeographyGraph{
 const cellVertices:Record<string,string[]>={};
 for(const id of Object.keys(w.tiles))cellVertices[id]=[];
 for(const n of Object.values(w.nodes))if(n.type==='vertex')for(const id of n.adjacentTileIds)cellVertices[id]!.push(n.id);
 const edges:GeographyGraph['edges']={};
 for(const e of Object.values(w.connections))if(e.kind==='perimeter')edges[e.id]={id:e.id,cells:e.adjacentTileIds,vertices:[e.fromNodeId,e.toNodeId]};
 return assemble('axial',Object.keys(w.tiles),edges,cellVertices);
}
export interface GeographyRegion {
 cells:Set<string>; vertices:Set<string>; edges:Set<string>;
 /** Edges incident to a cell outside the region, or an open board boundary. */
 boundaryEdges:Set<string>;
}
export function geographyRegion(graph:GeographyGraph,ids:Iterable<string>):GeographyRegion{
 const cells=new Set(ids),vertices=new Set<string>(),edges=new Set<string>(),boundaryEdges=new Set<string>();
 for(const id of cells){const c=graph.cells[id];if(!c)throw new RangeError('Unknown geographical cell.');
  c.vertices.forEach(v=>vertices.add(v));c.edges.forEach(e=>edges.add(e));}
 for(const id of edges){const e=graph.edges[id]!;if(e.cells.length<2||e.cells.some(c=>!cells.has(c)))boundaryEdges.add(id);}
 return {cells,vertices,edges,boundaryEdges};
}
export function cellsWithinDistance(graph:GeographyGraph,center:string,distance:number):string[]{
 if(!graph.cells[center]||!Number.isInteger(distance)||distance<0)throw new RangeError('Invalid region.');
 const seen=new Set([center]),queue=[{id:center,depth:0}];
 for(let i=0;i<queue.length;i++){const {id,depth}=queue[i]!;if(depth===distance)continue;
  for(const n of graph.cells[id]!.neighbors)if(!seen.has(n)){seen.add(n);queue.push({id:n,depth:depth+1});}}
 return queue.map(c=>c.id);
}
