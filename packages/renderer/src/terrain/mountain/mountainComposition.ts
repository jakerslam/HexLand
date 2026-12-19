import {seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';
import {resourceVolumeForTile} from '../resourceVolume';

export interface MountainPeak{x:number;y:number;radius:number;height:number;rotation:number;snowFactor:number}
export interface MountainBoulder{x:number;y:number;size:number;rotation:number;color:string;faded:boolean}
export interface MountainComposition{tileId:string;seed:number;peaks:MountainPeak[];boulders:MountainBoulder[]}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.08){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}
export function composeMountain(world:WorldGraph,tile:HexTile,options:{peakScale?:number;snowCoverage?:number;detailDensity?:number;roads?:Record<string,Road>;structures?:Record<string,Structure>}={}):MountainComposition{
 const seed=(world.seed^hashText(tile.id)^0x3b91a4d7)>>>0,random=seededRandom(seed),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},volume=resourceVolumeForTile(tile),normalizedVolume=(volume-.65)/.7,scale=Math.max(.65,Math.min(1.5,options.peakScale??1))*(.85+normalizedVolume*.3),detailDensity=Math.max(0,Math.min(2,options.detailDensity??1));
 const buildings=buildingFootprintsForTile(world,tile,options.structures??{});
 const candidates=[
  {x:-.43,y:.27,radius:.49,height:1.12,weight:1},
  {x:-.08,y:.43,radius:.56,height:1.38,weight:1},
  {x:.31,y:.28,radius:.5,height:1.15,weight:1},
  {x:-.53,y:-.03,radius:.4,height:.9,weight:.88},
  {x:.53,y:.02,radius:.39,height:.88,weight:.86},
  {x:-.24,y:-.08,radius:.35,height:.78,weight:.6},
  {x:.2,y:-.08,radius:.37,height:.8,weight:.62},
 ];
 // Connected ranges vary their dominant ridge direction between tiles. Keep
 // the original detailed composition available in the terrain renderer.
 const ridgeAngle=world.geology?.enabled&&world.geology.mode==='connected'&&world.geology.variedRidges!==false
  ? ((seed>>>8)/0xffffff-.5)*1.05 : 0;
 const cos=Math.cos(ridgeAngle),sin=Math.sin(ridgeAngle);
 const peaks:MountainPeak[]=[];
 for(let index=0;index<candidates.length;index++){
  const candidate=candidates[index];if(random()>candidate.weight)continue;
  const cx=candidate.x+(random()-.5)*.12,cy=candidate.y+(random()-.5)*.12,x=cx*cos-cy*sin,y=cx*sin+cy*cos,radius=candidate.radius*(.9+random()*.2)*scale,height=candidate.height*(.9+random()*.2)*scale;
  if(!pointInHex(x,y,.19))continue;
  peaks.push({x,y,radius,height,rotation:ridgeAngle+(random()-.5)*.38,snowFactor:.78+random()*.34});
 }
 const boulders:MountainBoulder[]=[];const target=Math.round(34*detailDensity*volume),baseStones=['#7c8586','#8d9691','#a4a399','#b1a78f','#747d80'];
 for(let index=0;index<target*5&&boulders.length<target;index++){
  const parent=peaks[Math.floor(random()*peaks.length)];if(!parent)break;
  const angle=random()*Math.PI*2,along=Math.cos(angle)*parent.radius*(1.05+random()*.48),across=Math.sin(angle)*parent.radius*(.78+random()*.38),x=parent.x+along*Math.cos(parent.rotation)-across*Math.sin(parent.rotation),y=parent.y+along*Math.sin(parent.rotation)+across*Math.cos(parent.rotation);if(!pointInHex(x,y,.045))continue;
  const nearestRidge=peaks.reduce((nearest,peak)=>{const dx=x-peak.x,dy=y-peak.y,localX=dx*Math.cos(peak.rotation)+dy*Math.sin(peak.rotation),localY=-dx*Math.sin(peak.rotation)+dy*Math.cos(peak.rotation);return Math.min(nearest,Math.hypot(localX/(peak.radius*1.28),localY/(peak.radius*.7)));},Infinity);
  if(nearestRidge<.86||nearestRidge>1.8)continue;
  if(boulders.some(rock=>Math.hypot(x-rock.x,y-rock.y)<.065))continue;
  const size=.024+random()*.038;boulders.push({x,y,size,rotation:random()*Math.PI*2,color:baseStones[Math.floor(random()*baseStones.length)],faded:overlapsBuildingFootprint(buildings,center.x+x,center.y+y,size)});
 }
 return{tileId:tile.id,seed,peaks,boulders};
}
