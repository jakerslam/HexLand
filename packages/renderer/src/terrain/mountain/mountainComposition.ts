import {seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';

export interface MountainPeak{x:number;y:number;radius:number;height:number;rotation:number;snowFactor:number}
export interface MountainBoulder{x:number;y:number;size:number;rotation:number;color:string}
export interface MountainComposition{tileId:string;peaks:MountainPeak[];boulders:MountainBoulder[]}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.08){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}
function pointToSegmentDistance(px:number,py:number,ax:number,ay:number,bx:number,by:number){const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/length)):0;return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));}

export function composeMountain(world:WorldGraph,tile:HexTile,options:{peakScale?:number;snowCoverage?:number;detailDensity?:number;roads?:Record<string,Road>;structures?:Record<string,Structure>}={}):MountainComposition{
 const random=seededRandom((world.seed^hashText(tile.id)^0x3b91a4d7)>>>0),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},scale=Math.max(.65,Math.min(1.4,options.peakScale??1)),detailDensity=Math.max(0,Math.min(2,options.detailDensity??1)),snowCoverage=Math.max(0,Math.min(1,options.snowCoverage??.68));
 const roads=Object.values(options.roads??{}).map(road=>world.connections[road.connectionId]).filter(connection=>!!connection&&connection.adjacentTileIds.includes(tile.id)),structures=Object.values(options.structures??{}).map(structure=>world.nodes[structure.nodeId]).filter(node=>!!node&&node.adjacentTileIds.includes(tile.id));
 const candidates=[
  {x:-.34,y:.15,radius:.38,height:.75,weight:1},
  {x:.02,y:.27,radius:.5,height:1.08,weight:1},
  {x:.35,y:.13,radius:.38,height:.79,weight:1},
  {x:-.49,y:.39,radius:.27,height:.55,weight:.76},
  {x:.49,y:.36,radius:.27,height:.61,weight:.72},
  {x:-.24,y:-.11,radius:.23,height:.4,weight:.58},
  {x:-.53,y:-.06,radius:.29,height:.53,weight:1},
  {x:.53,y:-.06,radius:.29,height:.5,weight:1},
 ];
 const peaks:MountainPeak[]=[];
 for(let index=0;index<candidates.length;index++){
  const candidate=candidates[index];if(random()>candidate.weight)continue;
  const x=candidate.x+(random()-.5)*.1,y=candidate.y+(random()-.5)*.1,radius=candidate.radius*(.9+random()*.2)*scale,height=candidate.height*(.9+random()*.2)*scale;
  if(!pointInHex(x,y,.24)||Math.hypot(x,y+.48)<.48+radius*.42)continue;
  const blockedByStructure=structures.some(node=>Math.hypot(center.x+x-node.x,center.y+y-node.y)<.56+radius*.35);
  const blockedByRoad=roads.some(connection=>{const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return pointToSegmentDistance(center.x+x,center.y+y,a.x,a.y,b.x,b.y)<.32+radius*.32;});
  if(blockedByStructure||blockedByRoad)continue;
  peaks.push({x,y,radius,height,rotation:random()*Math.PI*2,snowFactor:.78+random()*.34});
 }
 const boulders:MountainBoulder[]=[];const target=Math.round(28*detailDensity);
 for(let index=0;index<target;index++){
  const parent=peaks[Math.floor(random()*peaks.length)],angle=random()*Math.PI*2,distance=parent?parent.radius*(.88+random()*.76):random()*.84,x=(parent?.x??0)+Math.cos(angle)*distance,y=(parent?.y??0)+Math.sin(angle)*distance;if(!pointInHex(x,y,.08)||Math.hypot(x,y+.48)<.41)continue;
  if(structures.some(node=>Math.hypot(center.x+x-node.x,center.y+y-node.y)<.48))continue;
  if(roads.some(connection=>{const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return pointToSegmentDistance(center.x+x,center.y+y,a.x,a.y,b.x,b.y)<.22;}))continue;
  boulders.push({x,y,size:.052+random()*.085,rotation:random()*Math.PI*2,color:['#68747a','#7d8585','#9b9b8d','#59666b'][Math.floor(random()*4)]});
 }
 return{tileId:tile.id,peaks,boulders};
}
