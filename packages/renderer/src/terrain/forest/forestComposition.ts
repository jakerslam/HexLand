import {seededRandom,type HexTile,type WorldConnection,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';
import {FOLIAGE_COLORS} from './forestPalette';
import {FOREST_VARIANTS} from './forestVariants';

export type ForestVariant='dense'|'open'|'mixed';
export type TreeModel='broadleaf'|'mature'|'medium'|'young';
export type ForestDetailKind='rock'|'bush'|'log'|'grass'|'stump'|'flower';
export interface TreePlacement{x:number;y:number;model:TreeModel;width:number;height:number;rotation:number;color:string}
export interface DetailPlacement{x:number;y:number;kind:ForestDetailKind;size:number;rotation:number;color:string}
export interface ForestComposition{tileId:string;variant:ForestVariant;trees:TreePlacement[];details:DetailPlacement[]}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.12){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}
function pointToSegmentDistance(px:number,py:number,ax:number,ay:number,bx:number,by:number){const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/length)):0;return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));}

export function variantForTile(worldSeed:number,tile:Pick<HexTile,'id'>):ForestVariant{const random=seededRandom((worldSeed^hashText(tile.id)^0x5f3759df)>>>0);return(['dense','open','mixed'] as const)[Math.floor(random()*3)];}

export function composeForest(world:WorldGraph,tile:HexTile,options:{density?:number;detailDensity?:number;variant?:ForestVariant|'auto';species?:'pine'|'broadleaf'|'mixed';roads?:Record<string,Road>;structures?:Record<string,Structure>}={}):ForestComposition{
 const variant=options.variant&&options.variant!=='auto'?options.variant:variantForTile(world.seed,tile),config=FOREST_VARIANTS[variant],random=seededRandom((world.seed^hashText(tile.id)^0x27d4eb2d)>>>0),density=Math.max(.25,Math.min(2,options.density??1)),detailDensity=Math.max(0,Math.min(2,options.detailDensity??1));
 const center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},roads=Object.values(options.roads??{}).map(road=>({road,connection:world.connections[road.connectionId]})).filter((item):item is {road:Road;connection:WorldConnection}=>!!item.connection&&item.connection.adjacentTileIds.includes(tile.id)),structures=Object.values(options.structures??{}).map(structure=>({structure,node:world.nodes[structure.nodeId]})).filter((item):item is {structure:Structure;node:WorldGraph['nodes'][string]}=>!!item.node&&item.node.adjacentTileIds.includes(tile.id));
 const overlapsBuilding=(x:number,y:number,{structure,node}:{structure:Structure;node:WorldGraph['nodes'][string]})=>{
  const dx=center.x+x-node.x,dy=center.y+y-node.y,angle=(hashText(node.id)%6283)/1000,c=Math.cos(angle),s=Math.sin(angle),along=dx*c+dy*s,across=-dx*s+dy*c,rx=structure.level===2?.94:.74,ry=structure.level===2?.79:.61;
  return(along/rx)**2+(across/ry)**2<1;
 };
 const available=(x:number,y:number,margin:number)=>{
  if(!pointInHex(x,y,margin))return false;
  if(Math.hypot(x,y+.48)<.42)return false; // keep the production label legible while allowing woodland around it
  if(structures.some(item=>overlapsBuilding(x,y,item)))return false;
  if(roads.some(({connection})=>{const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return pointToSegmentDistance(center.x+x,center.y+y,a.x,a.y,b.x,b.y)<.36;}))return false;
  return true;
 };
 const trees:TreePlacement[]=[];const target=Math.round(config.treeCount*density);
 for(let i=0;i<target;i++){
  let x=0,y=0,placed=false;
  for(let attempt=0;attempt<80;attempt++){const cluster=config.clusters[Math.floor(random()*config.clusters.length)],angle=random()*Math.PI*2,radius=Math.sqrt(random())*config.spread;x=cluster[0]+Math.cos(angle)*radius;y=cluster[1]+Math.sin(angle)*radius;if(available(x,y,.13)){placed=true;break;}}
  if(!placed)continue;
  const roll=random(),pine=random()<(options.species==='pine'?1:options.species==='broadleaf'?0:config.pineWeight),model:TreeModel=!pine?'broadleaf':roll<config.matureWeight?'mature':roll<config.matureWeight+config.mediumWeight?'medium':'young';
  trees.push({x,y,model,width:.82+random()*.36,height:.86+random()*.3,rotation:random()*Math.PI*2,color:FOLIAGE_COLORS[Math.floor(random()*FOLIAGE_COLORS.length)]});
 }
 const detailKinds:ForestDetailKind[]=['rock','bush','log','grass','stump','flower'],details:DetailPlacement[]=[],detailTarget=Math.round(config.detailCount*detailDensity);
 for(let i=0;i<detailTarget;i++){
  for(let attempt=0;attempt<40;attempt++){const x=(random()*2-1)*.88,y=(random()*2-1)*.72;if(!available(x,y,.11))continue;const kindRoll=random(),kind:ForestDetailKind=kindRoll<.18?'rock':kindRoll<.42?'bush':kindRoll<.54?'log':kindRoll<.84?'grass':kindRoll<.93?'stump':'flower';details.push({x,y,kind,size:.7+random()*.8,rotation:random()*Math.PI*2,color:kind==='bush'?FOLIAGE_COLORS[Math.floor(random()*FOLIAGE_COLORS.length)]:kind==='flower'?'#e9c56b':'#8a9182'});break;}
 }
 return{tileId:tile.id,variant,trees,details};
}
