import {seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Structure} from '@hexlands/engine';

export interface WheatPlant{x:number;y:number;height:number;scale:number;rotation:number;colorIndex:number}
export interface FarmlandComposition{tileId:string;plants:WheatPlant[]}
const villageFootprints:[number,number,number,number][]=[[0,.19,.14,.135],[-.155,-.085,.13,.12],[.155,-.085,.13,.12]];
const cityFootprints:[number,number,number,number][]=[[0,.105,.175,.155],[-.205,-.18,.15,.16],[.205,-.18,.15,.16],[0,.345,.12,.105]];

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.12){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}

export function composeFarmland(world:WorldGraph,tile:HexTile,options:{density?:number;structures?:Record<string,Structure>}={}):FarmlandComposition{
 const random=seededRandom((world.seed^hashText(tile.id)^0x4f1bbcdc)>>>0),density=Math.max(.5,Math.min(1.85,options.density??1.3)),xStep=.15/Math.sqrt(density),yStep=.17/Math.sqrt(density),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},plants:WheatPlant[]=[];
 const buildingSites=Object.values(options.structures??{}).map(structure=>({node:world.nodes[structure.nodeId],level:structure.level})).filter((entry):entry is {node:NonNullable<typeof entry.node>;level:1|2}=>!!entry.node&&entry.node.adjacentTileIds.includes(tile.id));
 let row=0;
 for(let y=-.78;y<=.78;y+=yStep,row++)for(let x=-.9+(row%2)*xStep*.5;x<=.9;x+=xStep){
  const localX=x+(random()-.5)*.018,localY=y+(random()-.5)*.016;
  const overlapsBuilding=buildingSites.some(({node,level})=>{const dx=center.x+localX-node.x,dy=center.y+localY-node.y,footprints=level===2?cityFootprints:villageFootprints;return footprints.some(([xOffset,yOffset,radiusX,radiusY])=>((dx-xOffset)/radiusX)**2+((dy-yOffset)/radiusY)**2<1);});
  if(!pointInHex(localX,localY)||overlapsBuilding)continue;
  plants.push({x:center.x+localX,y:center.y+localY,height:.23+random()*.16,scale:.82+random()*.32,rotation:(random()-.5)*.62,colorIndex:Math.floor(random()*5)});
 }
 return{tileId:tile.id,plants};
}
