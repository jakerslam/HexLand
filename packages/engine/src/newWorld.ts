import {createWorldFromTiles,seededRandom,analyzeMaritimeGeography,type HexTile,type TerrainId,type ResourceId,type WorldGraph} from '@hexlands/world';
import type {Port} from './index';

const resources:Partial<Record<TerrainId,ResourceId>>={forest:'wood',clay:'brick',mountain:'ore',farmland:'wheat',pasture:'wool'};
const terrainBag:TerrainId[]=[...Array<TerrainId>(19).fill('lake'),...Array<TerrainId>(4).fill('clay'),...Array<TerrainId>(5).fill('forest'),...Array<TerrainId>(5).fill('pasture'),...Array<TerrainId>(5).fill('farmland'),...Array<TerrainId>(4).fill('mountain')];
const discs=[2,3,3,3,4,4,4,5,5,5,6,6,8,8,9,9,9,10,10,10,11,11,12];
/** The New World frame contains 42 hexes. Terrain and discs are randomized
 * independently, with adjacent red discs forbidden. */
export function createNewWorld(seed:number):WorldGraph{
 const random=seededRandom(seed^0x4e455757);
 function shuffle<T>(values:readonly T[]):T[]{
  const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;
 }
 const coords:{q:number;r:number;id:string}[]=[];
 const lengths=[5,6,7,6,7,6,5];
 for(let q=-3;q<=3;q++){
  const length=lengths[q+3]!,start=-Math.floor(q/2)-Math.floor(length/2);
  for(let r=start;r<start+length;r++)coords.push({q,r,id:q+','+r});
 }
 const terrain=shuffle(terrainBag),land=coords.filter((_,i)=>terrain[i]!=='lake');
 const redNeighbor=(a:typeof land[number],b:typeof land[number])=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r))===1;
 let numbers:number[]=[];
 for(let attempt=0;attempt<100000;attempt++){
  numbers=shuffle(discs);
  const red=land.filter((_,i)=>numbers[i]===6||numbers[i]===8);
  if(!red.some((a,i)=>red.slice(i+1).some(b=>redNeighbor(a,b))))break;
  if(attempt===99999)throw Error('Unable to place New World number discs.');
 }
 let index=0;
 const tiles:HexTile[]=coords.map((c,i)=>{
  const terrainId=terrain[i]!,resource=resources[terrainId],numberToken=resource?numbers[index++]!:undefined;
  return {...c,terrainId,...(numberToken===undefined?{}:{numberToken}),deposits:resource&&numberToken!==undefined?[{id:c.id+':deposit',resourceId:resource,productivity:numberToken}]:[]};
 });
 // Include one ring of water for coastal routes along the printed frame.
 const all=new Map(tiles.map(t=>[t.id,t]));
 for(const t of tiles)for(const [dq,dr] of [[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]){
  const q=t.q+dq!,r=t.r+dr!,id=q+','+r;
  if(!all.has(id))all.set(id,{id,q,r,terrainId:'lake',deposits:[]});
 }
 return createWorldFromTiles(seed,[...all.values()]);
}
/** Port placement is seeded for single-player setup. Ports cannot share a vertex. */
export function newWorldPorts(world:WorldGraph,seed:number,count=10):Port[]{
 const geo=analyzeMaritimeGeography(world),random=seededRandom(seed^0x504f5254);
 const edges=Object.values(world.connections).filter(e=>e.kind==='perimeter'&&geo.connectionTypes[e.id]==='coast');
 for(let i=edges.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[edges[i],edges[j]]=[edges[j]!,edges[i]!];}
 const chosen:typeof edges=[];
 for(const e of edges){
  if(chosen.some(c=>[c.fromNodeId,c.toNodeId].some(n=>n===e.fromNodeId||n===e.toNodeId)))continue;
  chosen.push(e);if(chosen.length===count)break;
 }
 if(chosen.length!==count)throw Error('Not enough separate New World ports.');
 const types:(ResourceId|undefined)[]=['wood','brick','ore','wheat','wool',...Array<undefined>(count-5).fill(undefined)];
 for(let i=types.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[types[i],types[j]]=[types[j],types[i]];}
 return chosen.map((e,i)=>({id:'port:'+i,connectionId:e.id,ratio:types[i]?2:3,...(types[i]?{resourceId:types[i]}:{})}));
}

/** Legal port edges must touch land and sea and share no vertex with an existing port. */
export function newWorldPortOptions(world:WorldGraph,ports:readonly Port[]):string[]{
 const geo=analyzeMaritimeGeography(world);
 const occupied=new Set(ports.flatMap(port=>{
  const edge=world.connections[port.connectionId];return edge?[edge.fromNodeId,edge.toNodeId]:[];
 }));
 return Object.values(world.connections).filter(edge=>edge.kind==='perimeter'&&geo.connectionTypes[edge.id]==='coast'
  &&!occupied.has(edge.fromNodeId)&&!occupied.has(edge.toNodeId)).map(edge=>edge.id).sort();
}
