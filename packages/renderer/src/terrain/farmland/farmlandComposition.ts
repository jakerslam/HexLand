import {riverVisualOccupies as riverOccupies} from '../../riverChannel';
import {fieldWorkSites} from './fieldWorkSites';
import {seededRandom,sampleTerrainInfluences,type TerrainTransitionSettings,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';

export interface WheatPlant{x:number;y:number;height:number;scale:number;rotation:number;colorIndex:number;faded:boolean}
export interface FarmlandComposition{tileId:string;plants:WheatPlant[]}

// The board uses a flat topped unit hex (width 2, height √3). Keep crop
// centers just inside its true six edges; the stalk crowns then reach across
// the seam without leaving a bare strip between neighboring fields.
function pointInHex(x:number,y:number,margin=0){return Math.abs(x)<=1-margin&&Math.abs(y)<=Math.sqrt(3)/2-margin&&Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)-2*margin;}

export function composeFarmland(world:WorldGraph,tile:HexTile,options:{density?:number;structures?:Record<string,Structure>;transitions?:TerrainTransitionSettings}={}):FarmlandComposition{
 const density=Math.max(.5,Math.min(1.85,options.density??1.3)),xStep=.135/Math.sqrt(density),yStep=.15/Math.sqrt(density),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},plants:WheatPlant[]=[];
 const buildings=buildingFootprintsForTile(world,tile,options.structures??{});
 const workSites=fieldWorkSites(world,tile,options.structures);
 const firstRow=Math.floor((center.y-.94)/yStep),lastRow=Math.ceil((center.y+.94)/yStep);
 for(let row=firstRow;row<=lastRow;row++){
  const y=row*yStep,stagger=(row&1)*xStep*.5,firstColumn=Math.floor((center.x-1.08-stagger)/xStep),lastColumn=Math.ceil((center.x+1.08-stagger)/xStep);
  for(let column=firstColumn;column<=lastColumn;column++){
  // A board-wide planting lattice keeps rows and stalk spacing continuous
  // across adjacent farmland tiles. Each cell owns its own seed, so clipping
  // one tile never changes the neighboring tile's plant placement.
  const cellSeed=(world.seed^Math.imul(row+0x9e3779b9,0x85ebca6b)^Math.imul(column+0x7f4a7c15,0xc2b2ae35)^0x4f1bbcdc)>>>0,random=seededRandom(cellSeed),worldX=column*xStep+stagger,localX=worldX+(random()-.5)*.012-center.x,localY=y+(random()-.5)*.01-center.y;
  const overlapsBuilding=overlapsBuildingFootprint(buildings,center.x+localX,center.y+localY,.025);
  if(!pointInHex(localX,localY))continue;
  // Leave the channel and its banks clear, including the width of a crop tuft.
  if(riverOccupies(world,center.x+localX,center.y+localY,.035))continue;
  if(workSites.some(site=>Math.hypot(center.x+localX-site.x,center.y+localY-site.y)<.13))continue;
  if(options.transitions?.enabled){
   const w=sampleTerrainInfluences(world,center.x+localX,center.y+localY,options.transitions).farmland;
   const threshold=tile.terrainId==='farmland'?1:w*options.transitions.cultivation*.65;
   if(random()>threshold)continue;
  }
  plants.push({x:center.x+localX,y:center.y+localY,height:.23+random()*.16,scale:1.02+random()*.32,rotation:(random()-.5)*.62,colorIndex:Math.floor(random()*5),faded:overlapsBuilding});
  }
 }
 return{tileId:tile.id,plants};
}
