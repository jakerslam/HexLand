import {seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';
import {resourcePipsForTile} from '../resourceVolume';
import {cloverCover,type GroundCoverPatch} from '../groundCover';

export interface SheepPlacement{x:number;y:number;rotation:number;scale:number;woolColor:number;faded:boolean;tileId:string}
export interface MeadowDetail{x:number;y:number;rotation:number;scale:number;colorIndex:number;faded:boolean}
export interface PastureComposition{tileId:string;sheep:SheepPlacement[];grass:MeadowDetail[];flowers:MeadowDetail[];clover:GroundCoverPatch[]}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.1){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}

export function composePasture(world:WorldGraph,tile:HexTile,options:{sheepDensity?:number;grassDensity?:number;roads?:Record<string,Road>;structures?:Record<string,Structure>}={}):PastureComposition{
 const random=seededRandom((world.seed^hashText(tile.id)^0x19a4d72b)>>>0),sheepDensity=Math.max(.4,Math.min(1.8,options.sheepDensity??1)),grassDensity=Math.max(.4,Math.min(2,options.grassDensity??1)),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},buildings=buildingFootprintsForTile(world,tile,options.structures??{}),sheep:SheepPlacement[]=[],grass:MeadowDetail[]=[],flowers:MeadowDetail[]=[],targetSheep=resourcePipsForTile(tile);
 const overlapsBuilding=(x:number,y:number,radius:number)=>overlapsBuildingFootprint(buildings,center.x+x,center.y+y,radius);
 const flockCenters=[[-.43,.35],[-.02,.41],[.39,.25],[-.4,-.15],[.16,-.25]] as const;
 for(let index=0;index<targetSheep;index++){
  let position:{x:number;y:number}|undefined;
  // Keep the flock loosely clustered, but adapt spacing for high-number tiles so
  // the rendered herd always matches the number token.
  for(const minimumSpacing of [.18,.15,.12]){
   for(let attempt=0;attempt<80&&!position;attempt++){
    const cluster=flockCenters[Math.floor(random()*flockCenters.length)]!,angle=random()*Math.PI*2,spread=(.1+random()*.13)*(.65+sheepDensity*.35),x=cluster[0]+Math.cos(angle)*spread,y=cluster[1]+Math.sin(angle)*spread;
    if(pointInHex(x,y,.12)&&sheep.every(item=>Math.hypot(item.x-center.x-x,item.y-center.y-y)>=minimumSpacing))position={x,y};
   }
   if(position)break;
  }
  // A final uniform search keeps the count exact even if clustered candidates
  // happen to be crowded on a high-number pasture.
  for(let attempt=0;attempt<200&&!position;attempt++){
   const x=random()*1.72-.86,y=random()*1.48-.74;
   if(pointInHex(x,y,.08)&&sheep.every(item=>Math.hypot(item.x-center.x-x,item.y-center.y-y)>=.1))position={x,y};
  }
  if(!position){const angle=(sheep.length/Math.max(1,targetSheep))*Math.PI*2;position={x:Math.cos(angle)*.58,y:Math.sin(angle)*.58};}
  const {x,y}=position,scale=.86+random()*.23;sheep.push({x:center.x+x,y:center.y+y,rotation:random()*Math.PI*2,scale,woolColor:Math.floor(random()*4),faded:overlapsBuilding(x,y,scale*.23),tileId:tile.id});
 }
 const grassTarget=Math.round(1360*grassDensity);
 for(let index=0;index<grassTarget;index++){
  const x=random()*2-1,y=(random()*2-1)*Math.sqrt(3)/2;if(!pointInHex(x,y,0))continue;
  const scale=.72+random()*.66;grass.push({x:center.x+x,y:center.y+y,rotation:random()*Math.PI*2,scale,colorIndex:Math.floor(random()*4),faded:overlapsBuilding(x,y,scale*.065)});
 }
 const flowerTarget=Math.round(15*grassDensity);
 for(let index=0;index<flowerTarget;index++){
  const x=(random()*1.82-.91),y=(random()*1.54-.77);if(!pointInHex(x,y,.07))continue;
  const scale=.7+random()*.62;flowers.push({x:center.x+x,y:center.y+y,rotation:random()*Math.PI*2,scale,colorIndex:Math.floor(random()*2),faded:overlapsBuilding(x,y,scale*.05)});
 }
 const clover=cloverCover(world,tile).filter(p=>!overlapsBuildingFootprint(buildings,p.x,p.y,.045*p.scale));
 return{tileId:tile.id,sheep,grass,flowers,clover};
}
