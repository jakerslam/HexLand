import {createWorldFromTiles,type HexTile,type ResourceId,type TerrainId,type WorldGraph} from '@hexlands/world';
import type {Port} from './index';

/** Transcribed from the 2025 Seafarers rulebook, Heading for New Shores, p. 4.
 * Axial coordinates follow the diagram. Water around the printed frame is
 * represented by sea cells so coastal edges remain available to the renderer.
 */
const land:readonly [string,TerrainId,number,boolean?][]=[
 ['1,-2','clay',12],['2,-2','pasture',5,true],
 ['3,-1','pasture',4],['4,-1','mountain',9],
 ['0,0','farmland',4],['1,0','pasture',6],['3,0','farmland',3],
 ['-1,1','pasture',2],['0,1','mountain',5],['1,1','forest',10],['3,1','pasture',4,true],
 ['-2,2','clay',8],['-1,2','pasture',10],['0,2','pasture',9],['1,2','forest',8],
 ['-2,3','farmland',11],['-1,3','mountain',3],['0,3','clay',11],['2,3','mountain',8],
 ['-2,4','farmland',6],['-1,4','forest',5],['1,4','clay',10],
];
const directions=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]] as const;
const resources:Record<Exclude<TerrainId,'lake'|'desert'>,ResourceId>={
 forest:'wood',clay:'brick',mountain:'ore',farmland:'wheat',pasture:'wool'
};
export const NEW_SHORES_HOME='0,0';
export const NEW_SHORES_ROBBER='1,-2';
export const NEW_SHORES_PIRATE='4,1';
export const NEW_SHORES_LAND_IDS=land.map(([id])=>id);
export function createCoastalWorld(seed:number,land:readonly (readonly [string,TerrainId,number?,boolean?])[]):WorldGraph{
 const tiles=new Map<string,HexTile>();
 for(const [id,terrainId,numberToken,gold] of land){
  const [q,r]=id.split(',').map(Number) as [number,number];
  tiles.set(id,{id,q,r,terrainId,...(numberToken!==undefined?{numberToken}:{}),...(gold?{goldField:true as const}:{}),
   deposits:gold||terrainId==='desert'||numberToken===undefined?[]:[{id:id+':deposit',resourceId:resources[terrainId as keyof typeof resources],productivity:numberToken}]});
 }
 for(const tile of [...tiles.values()])for(const [dq,dr] of directions){
  const q=tile.q+dq,r=tile.r+dr,id=q+','+r;
  if(!tiles.has(id))tiles.set(id,{id,q,r,terrainId:'lake',deposits:[]});
 }
 return createWorldFromTiles(seed,[...tiles.values()]);
}
export function createNewShoresWorld(seed:number):WorldGraph{return createCoastalWorld(seed,land);}
const ports:readonly [string,string,ResourceId?][]=[
 ['0,0','-1,0','wheat'],['1,0','2,0'],['-1,1','-2,1','ore'],
 ['1,1','2,1','wool'],['-2,2','-3,3'],['-2,4','-3,4','brick'],
 ['-1,4','0,4'],['-1,4','-1,5','wood']
];
export function shorePorts(world:WorldGraph,ports:readonly (readonly [string,string,ResourceId?])[]):Port[]{
 return ports.map(([landId,seaId,resourceId],i)=>{
  const edge=Object.values(world.connections).find(e=>e.kind==='perimeter'&&e.adjacentTileIds.includes(landId)&&e.adjacentTileIds.includes(seaId));
  if(!edge)throw Error('Invalid New Shores port: '+landId+' / '+seaId);
  return {id:'port:'+i,connectionId:edge.id,ratio:resourceId?2:3,...(resourceId?{resourceId}:{})};
 });
}
export function newShoresPorts(world:WorldGraph):Port[]{return shorePorts(world,ports);}
