import {seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Structure} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';
import {resourceVolumeForTile} from '../resourceVolume';

export interface ClayRubble{x:number;y:number;z:number;size:number;rotation:number;colorIndex:number;faded:boolean}
export interface ClayComposition{tileId:string;seed:number;reliefScale:number;rubble:ClayRubble[]}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function clamp(value:number,min:number,max:number){return Math.max(min,Math.min(max,value));}
function smoothstep(a:number,b:number,value:number){const t=clamp((value-a)/(b-a),0,1);return t*t*(3-2*t);}
export function clayTileSeed(world:WorldGraph,tile:HexTile){return(world.seed^hashText(tile.id)^0x6ac690c5)>>>0;}

export function clayReliefForTile(tile:HexTile,reliefScale=1){const volume=resourceVolumeForTile(tile),normalizedVolume=(volume-.65)/.7;return reliefScale*(.82+normalizedVolume*.36);}
function ellipseDistance(x:number,y:number,cx:number,cy:number,rx:number,ry:number,phase:number){
 const dx=(x-cx)/rx,dy=(y-cy)/ry,angle=Math.atan2(dy,dx),wobble=Math.sin(angle*2+phase)*.072+Math.sin(angle*5-phase*.7)*.058+Math.sin(angle*9+phase*1.3)*.032;
 // A broad superellipse gives the escarpments broken mesa shoulders instead of round hills.
 return Math.pow(Math.pow(Math.abs(dx),2.35)+Math.pow(Math.abs(dy),2.35),1/2.35)*(1+wobble);
}
function segmentDistanceAndProgress(x:number,y:number,ax:number,ay:number,bx:number,by:number){const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy,t=length?clamp(((x-ax)*dx+(y-ay)*dy)/length,0,1):0;return{distance:Math.hypot(x-(ax+t*dx),y-(ay+t*dy)),progress:t};}
function terracedLobe(distance:number,height:number,steps:number){
 if(distance>=1)return 0;
 const bands=(1-distance)*steps,step=Math.floor(bands),phase=bands-step,ledge=smoothstep(0,1,clamp((phase-.23)/.54,0,1));
 return((step+ledge)/steps)*height;
}

/** Shared deterministic height field for both the surface mesh and rubble placement. */
export function clayHeightAt(x:number,y:number,seed:number,reliefScale=1){
 const phase=(seed%997)*.013,scale=clamp(reliefScale,.7,1.45),
  mesa=terracedLobe(ellipseDistance(x,y,-.12,.58,.68,.46,phase),.48,5),
  westRidge=terracedLobe(ellipseDistance(x,y,-.59,.16,.34,.4,phase+1.7),.34,4),
  eastRidge=terracedLobe(ellipseDistance(x,y,.57,.4,.31,.34,phase+3.1),.23,4),
  southRidge=terracedLobe(ellipseDistance(x,y,.34,-.66,.42,.25,phase+4.5),.14,3),
  quarryDistance=ellipseDistance(x,y,.06,-.13,.48,.36,phase+2.1),quarryAngle=Math.atan2(y+.13,x-.06),
  quarryOpening=1-.92*Math.exp(-Math.pow((quarryAngle+Math.PI/2)/.55,4)),
  quarryCut=(1-smoothstep(.38,1.02,quarryDistance))*.02*quarryOpening,
  channel=segmentDistanceAndProgress(x,y,-.48,.65,.42,-.43),
  channelCut=(1-smoothstep(.035,.18,channel.distance))*.08*smoothstep(.03,.22,channel.progress)*(1-smoothstep(.73,.99,channel.progress)),
  undulation=(Math.sin(x*19+y*9+phase)*Math.sin(y*16-x*7+phase*.8))*.008;
 const landform=Math.max(mesa,westRidge,eastRidge,southRidge)-quarryCut-channelCut;
 return .026+Math.max(0,landform+undulation)*scale;
}

export function composeClay(world:WorldGraph,tile:HexTile,options:{rubbleDensity?:number;reliefScale?:number;structures?:Record<string,Structure>}={}):ClayComposition{
 const seed=clayTileSeed(world,tile),random=seededRandom(seed),density=clamp(options.rubbleDensity??1.1,.45,1.8)*resourceVolumeForTile(tile),reliefScale=clamp(clayReliefForTile(tile,options.reliefScale??1),.7,1.45),rubble:ClayRubble[]=[],center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)};
 const buildings=buildingFootprintsForTile(world,tile,options.structures??{});
 // Concentrate broken rock along the quarry rim and foot of the escarpments.
 const target=Math.round(52*density);
 for(let index=0;index<target;index++){
  const angle=random()*Math.PI*2,ringRadius=.38+random()*.31,x=Math.cos(angle)*ringRadius+(random()-.5)*.16,y=Math.sin(angle)*ringRadius+(random()-.5)*.14;
  if(Math.sqrt(3)*Math.abs(x)+Math.abs(y)>Math.sqrt(3)*.89)continue;
  const size=.027+random()*.052,z=clayHeightAt(x,y,seed,reliefScale);
  rubble.push({x:center.x+x,y:center.y+y,z:z+size*.14,size,rotation:random()*Math.PI*2,colorIndex:Math.floor(random()*7),faded:overlapsBuildingFootprint(buildings,center.x+x,center.y+y,size)});
 }
 return{tileId:tile.id,seed,reliefScale,rubble};
}
