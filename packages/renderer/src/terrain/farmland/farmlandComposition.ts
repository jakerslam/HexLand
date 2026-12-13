import {seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';

export interface WheatPlant{x:number;y:number;height:number;scale:number;rotation:number;colorIndex:number;faded:boolean}
export interface FarmlandComposition{tileId:string;plants:WheatPlant[]}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.12){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}

export function composeFarmland(world:WorldGraph,tile:HexTile,options:{density?:number;structures?:Record<string,Structure>}={}):FarmlandComposition{
 const random=seededRandom((world.seed^hashText(tile.id)^0x4f1bbcdc)>>>0),density=Math.max(.5,Math.min(1.85,options.density??1.3)),xStep=.15/Math.sqrt(density),yStep=.17/Math.sqrt(density),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},plants:WheatPlant[]=[];
 const buildings=buildingFootprintsForTile(world,tile,options.structures??{});
 let row=0;
 for(let y=-.78;y<=.78;y+=yStep,row++)for(let x=-.9+(row%2)*xStep*.5;x<=.9;x+=xStep){
  const localX=x+(random()-.5)*.018,localY=y+(random()-.5)*.016;
  const overlapsBuilding=overlapsBuildingFootprint(buildings,center.x+localX,center.y+localY,.025);
  if(!pointInHex(localX,localY))continue;
  plants.push({x:center.x+localX,y:center.y+localY,height:.23+random()*.16,scale:.82+random()*.32,rotation:(random()-.5)*.62,colorIndex:Math.floor(random()*5),faded:overlapsBuilding});
 }
 return{tileId:tile.id,plants};
}
