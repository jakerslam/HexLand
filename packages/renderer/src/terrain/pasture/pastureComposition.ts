import {seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';

export interface SheepPlacement{x:number;y:number;rotation:number;scale:number;woolColor:number}
export interface MeadowDetail{x:number;y:number;rotation:number;scale:number;colorIndex:number}
export interface PastureComposition{tileId:string;sheep:SheepPlacement[];grass:MeadowDetail[];flowers:MeadowDetail[]}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.1){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}

export function composePasture(world:WorldGraph,tile:HexTile,options:{sheepDensity?:number;grassDensity?:number;roads?:Record<string,Road>;structures?:Record<string,Structure>}={}):PastureComposition{
 const random=seededRandom((world.seed^hashText(tile.id)^0x19a4d72b)>>>0),sheepDensity=Math.max(.4,Math.min(1.8,options.sheepDensity??1)),grassDensity=Math.max(.4,Math.min(2,options.grassDensity??1)),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},structures=Object.values(options.structures??{}).map(structure=>({structure,node:world.nodes[structure.nodeId]})).filter((entry):entry is {structure:Structure;node:WorldGraph['nodes'][string]}=>!!entry.node&&entry.node.adjacentTileIds.includes(tile.id)),sheep:SheepPlacement[]=[],grass:MeadowDetail[]=[],flowers:MeadowDetail[]=[];
 const clearOfBuildings=(x:number,y:number)=>structures.every(({structure,node})=>Math.hypot(center.x+x-node.x,center.y+y-node.y)>(structure.level===2?.47:.37));
 const flockCenters=[[-.43,.35],[-.02,.41],[.39,.25],[-.4,-.15],[.16,-.25]] as const,targetSheep=Math.round(5*sheepDensity);
 for(let index=0;index<targetSheep;index++){
  const cluster=flockCenters[Math.floor(random()*flockCenters.length)],angle=random()*Math.PI*2,spread=.1+random()*.13,x=cluster[0]+Math.cos(angle)*spread,y=cluster[1]+Math.sin(angle)*spread;
  if(!pointInHex(x,y,.16)||!clearOfBuildings(x,y)||sheep.some(item=>Math.hypot(item.x-center.x-x,item.y-center.y-y)<.18))continue;
  sheep.push({x:center.x+x,y:center.y+y,rotation:random()*Math.PI*2,scale:.86+random()*.23,woolColor:Math.floor(random()*4)});
 }
 const grassTarget=Math.round(92*grassDensity);
 for(let index=0;index<grassTarget;index++){
  const x=(random()*1.86-.93),y=(random()*1.58-.79);if(!pointInHex(x,y,.06)||!clearOfBuildings(x,y))continue;
  grass.push({x:center.x+x,y:center.y+y,rotation:random()*Math.PI*2,scale:.72+random()*.66,colorIndex:Math.floor(random()*4)});
 }
 const flowerTarget=Math.round(15*grassDensity);
 for(let index=0;index<flowerTarget;index++){
  const x=(random()*1.82-.91),y=(random()*1.54-.77);if(!pointInHex(x,y,.07)||!clearOfBuildings(x,y))continue;
  flowers.push({x:center.x+x,y:center.y+y,rotation:random()*Math.PI*2,scale:.7+random()*.62,colorIndex:Math.floor(random()*2)});
 }
 return{tileId:tile.id,sheep,grass,flowers};
}
