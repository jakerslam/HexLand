import {ROAD_ART} from '../../visualConfiguration';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {buildingFootprintsForTile,overlapsBuildingFootprint,type BuildingFootprint} from '../buildingFootprint';

type Segment={a:{x:number;y:number};b:{x:number;y:number}};
/** Small board-space index used for construction clearance queries. */
export class WoodlandSpatialIndex<T>{
 private cells=new Map<string,T[]>();
 constructor(private cellSize=1){}
 insert(item:T,minX:number,minY:number,maxX:number,maxY:number){
  for(let x=Math.floor(minX/this.cellSize);x<=Math.floor(maxX/this.cellSize);x++)
   for(let y=Math.floor(minY/this.cellSize);y<=Math.floor(maxY/this.cellSize);y++){
    const key=`${x},${y}`,cell=this.cells.get(key)??[];cell.push(item);this.cells.set(key,cell);
   }
 }
 near(x:number,y:number,radius:number):T[]{
  const found=new Set<T>();
  for(let cx=Math.floor((x-radius)/this.cellSize);cx<=Math.floor((x+radius)/this.cellSize);cx++)
   for(let cy=Math.floor((y-radius)/this.cellSize);cy<=Math.floor((y+radius)/this.cellSize);cy++)
    for(const item of this.cells.get(`${cx},${cy}`)??[])found.add(item);
  return [...found];
 }
}
function segmentDistance(x:number,y:number,{a,b}:Segment){
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(x-a.x-dx*t,y-a.y-dy*t);
}
export function woodlandClearings(world:WorldGraph,roads:Record<string,Road>,structures:Record<string,Structure>,options:{roadClearance:number;villageClearance:number;cityClearance:number}){
 const roadIndex=new WoodlandSpatialIndex<Segment>(),buildingIndex=new WoodlandSpatialIndex<BuildingFootprint>();
 const segments=Object.values(roads).flatMap(road=>{
  const edge=world.connections[road.connectionId],a=edge&&world.nodes[edge.fromNodeId],b=edge&&world.nodes[edge.toNodeId];
  return a&&b?[{a,b}]:[];
 });
 for(const segment of segments){const {a,b}=segment;roadIndex.insert(segment,Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y));}
 const unique=new Map<string,BuildingFootprint>();
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='forest')
  for(const f of buildingFootprintsForTile(world,tile,structures))unique.set(`${f.x},${f.y}`,f);
 const footprints=[...unique.values()].map(f=>{
  const structure=Object.values(structures).find(s=>{const node=world.nodes[s.nodeId];return node?.x===f.x&&node.y===f.y;});
  const scale=structure?.level===2?options.cityClearance:options.villageClearance;
  return{...f,halfX:f.halfX*scale,halfY:f.halfY*scale};
 });
 for(const f of footprints){const r=Math.hypot(f.halfX,f.halfY);buildingIndex.insert(f,f.x-r,f.y-r,f.x+r,f.y+r);}
 return{segments,footprints,intersects(x:number,y:number,radius:number){
  const roadRadius=Math.max(options.roadClearance,ROAD_ART.width/2);
  return overlapsBuildingFootprint(buildingIndex.near(x,y,radius),x,y,radius)||
   roadIndex.near(x,y,radius+roadRadius).some(segment=>segmentDistance(x,y,segment)<roadRadius+radius);
 }};
}
