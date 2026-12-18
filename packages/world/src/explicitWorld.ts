import {axialToWorld,type HexTile,type WorldGraph,type WorldNode,type WorldConnection} from './index';
import {generateElevation} from './elevation';

/** Construct a graph from an authored set of axial tiles. Coordinates and IDs
 * use the same lattice as generateWorld, including shared vertices. */
export function createWorldFromTiles(seed:number,input:HexTile[]):WorldGraph{
 const tiles:Record<string,HexTile>={},nodes:Record<string,WorldNode>={},connections:Record<string,WorldConnection>={};
 const offsets=[[2,0],[1,1],[-1,1],[-2,0],[-1,-1],[1,-1]] as const;
 const addNode=(id:string,type:WorldNode['type'],x:number,y:number,tileId:string)=>{
  const node=nodes[id]??{id,type,x,y,adjacentTileIds:[],buildable:false};
  if(!node.adjacentTileIds.includes(tileId))node.adjacentTileIds.push(tileId);nodes[id]=node;
 };
 const addEdge=(a:string,b:string,kind:WorldConnection['kind'],tileId:string)=>{
  const [from,to]=[a,b].sort() as [string,string],id=`${kind}:${from}|${to}`;
  const edge=connections[id]??{id,fromNodeId:from,toNodeId:to,adjacentTileIds:[],kind,buildable:false};
  if(!edge.adjacentTileIds.includes(tileId))edge.adjacentTileIds.push(tileId);connections[id]=edge;
 };
 for(const source of input){
  const {q,r}=source,id=`${q},${r}`;
  if(source.id!==id||tiles[id])throw Error('Invalid or duplicate axial tile.');
  tiles[id]=structuredClone(source);const p=axialToWorld(q,r),center=`c:${id}`;addNode(center,'center',p.x,p.y,id);
  const corners=offsets.map(([dx,dy])=>{const x=3*q+dx,y=2*r+q+dy,node=`v:${x},${y}`;
   addNode(node,'vertex',x/2,y*Math.sqrt(3)/2,id);addEdge(center,node,'interior',id);return node;});
  for(let i=0;i<6;i++)addEdge(corners[i]!,corners[(i+1)%6]!,'perimeter',id);
 }
 const land=(id:string)=>tiles[id]?.terrainId!=='lake';
 for(const n of Object.values(nodes))n.buildable=n.adjacentTileIds.some(land);
 for(const e of Object.values(connections))e.buildable=e.kind==='perimeter'?e.adjacentTileIds.some(land):e.adjacentTileIds.every(land);
 const world:WorldGraph={seed,radius:Math.max(0,...input.map(t=>Math.max(Math.abs(t.q),Math.abs(t.r),Math.abs(t.q+t.r)))),oceanTiles:true,tiles,nodes,connections};
 world.elevation=generateElevation(world);return world;
}
