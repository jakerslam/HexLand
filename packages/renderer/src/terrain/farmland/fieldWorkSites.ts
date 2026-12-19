import {axialToWorld,seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';

export type FieldWorkSite={id:string;x:number;y:number;angle:number};
/** Harvest stacks occupy small clearings at exposed field boundaries. */
export function fieldWorkSites(world:WorldGraph,tile:HexTile,structures:Record<string,Structure>={}):FieldWorkSite[]{
 if(tile.terrainId!=='farmland')return [];
 const center=axialToWorld(tile.q,tile.r),footprints=buildingFootprintsForTile(world,tile,structures);
 const hash=[...tile.id].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),world.seed^0x48a31);
 const random=seededRandom(hash>>>0);
 const directions=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]] as const;
 const edges=directions.flatMap(([q,r])=>{
  const neighbor=world.tiles[`${tile.q+q},${tile.r+r}`];
  if(neighbor?.terrainId==='farmland')return [];
  const p=axialToWorld(tile.q+q,tile.r+r),angle=Math.atan2(p.y-center.y,p.x-center.x);
  return [{angle,rank:random()}];
 }).sort((a,b)=>a.rank-b.rank);
 const sites:FieldWorkSite[]=[];
 for(const {angle} of edges.slice(0,2)){
  const offset=(random()-.5)*.17,x=center.x+Math.cos(angle)*.68-Math.sin(angle)*offset,
   y=center.y+Math.sin(angle)*.68+Math.cos(angle)*offset;
  if(overlapsBuildingFootprint(footprints,x,y,.16))continue;
  sites.push({id:tile.id+':harvest:'+sites.length,x,y,angle:angle+Math.PI/2});
 }
 return sites;
}
