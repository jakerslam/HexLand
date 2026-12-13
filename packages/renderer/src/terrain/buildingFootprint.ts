import type {Structure} from '@hexlands/engine';
import type {HexTile,WorldGraph} from '@hexlands/world';

// Horizontal bounds of the visible glTF compositions after their .75 board scale.
// Keep these beside the render code so terrain only fades where it meets a model.
const FOOTPRINT={1:{halfX:.205,halfY:.303},2:{halfX:.335,halfY:.219}} as const;

export function buildingVisualRotation(worldSeed:number,nodeId:string){
 let hash=(worldSeed^2166136261)>>>0;
 for(const character of nodeId)hash=Math.imul(hash^character.charCodeAt(0),16777619);
 return(hash>>>0)/0xffffffff*Math.PI*2;
}

export interface BuildingFootprint{x:number;y:number;cos:number;sin:number;halfX:number;halfY:number}

export function buildingFootprintsForTile(world:WorldGraph,tile:HexTile,structures:Record<string,Structure>):BuildingFootprint[]{
 return Object.values(structures).flatMap(structure=>{
  const node=world.nodes[structure.nodeId];
  if(!node?.adjacentTileIds.includes(tile.id))return[];
  const angle=buildingVisualRotation(world.seed,node.id),size=FOOTPRINT[structure.level];
  return[{x:node.x,y:node.y,cos:Math.cos(angle),sin:Math.sin(angle),halfX:size.halfX,halfY:size.halfY}];
 });
}

/** Distance from a detail's center to the rotated, visible building footprint. */
export function overlapsBuildingFootprint(buildings:readonly BuildingFootprint[],x:number,y:number,detailRadius=0):boolean{
 return buildings.some(building=>{
  const dx=x-building.x,dy=y-building.y;
  const localX=dx*building.cos+dy*building.sin,localY=-dx*building.sin+dy*building.cos;
  const outsideX=Math.max(Math.abs(localX)-building.halfX,0),outsideY=Math.max(Math.abs(localY)-building.halfY,0);
  return outsideX*outsideX+outsideY*outsideY<=detailRadius*detailRadius;
 });
}
