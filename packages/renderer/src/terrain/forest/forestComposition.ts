import {axialToWorld,seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';
import type {Road,Structure} from '@hexlands/engine';
import {FOLIAGE_COLORS} from './forestPalette';
import {FOREST_VARIANTS} from './forestVariants';
import {normalizeWoodlandSettings,type WoodlandSettings} from './woodlandSettings';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../buildingFootprint';
import {vegetationForWorld,pointInCanonicalHex,type VegetationPoint,type TreeSpecies,type TreeAge,type WoodlandProfile} from './vegetationPlacement';

export type ForestVariant=WoodlandProfile;
export type TreeModel='broadleaf'|'mature'|'medium'|'young';
export type ForestDetailKind='rock'|'bush'|'log'|'grass'|'stump'|'flower'|'fern'|'mushroom';
export interface TreePlacement{x:number;y:number;model:TreeModel;width:number;height:number;rotation:number;color:string;faded:boolean;id:string;species:TreeSpecies;age:TreeAge;radius:number;trunkRadius:number;tint:number}
export interface DetailPlacement{x:number;y:number;kind:ForestDetailKind;size:number;rotation:number;color:string;faded:boolean}
export interface ForestComposition{tileId:string;variant:ForestVariant;trees:TreePlacement[];details:DetailPlacement[]}
function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
export function variantForTile(worldSeed:number,tile:Pick<HexTile,'id'>):ForestVariant{const random=seededRandom((worldSeed^hashText(tile.id)^0x5f3759df)>>>0);return(['dense','open','mixed'] as const)[Math.floor(random()*3)]!;}
export interface ForestCompositionOptions{density?:number;detailDensity?:number;variant?:ForestVariant|'auto';species?:'pine'|'broadleaf'|'mixed';roads?:Record<string,Road>;structures?:Record<string,Structure>;vegetation?:readonly VegetationPoint[];woodland?:Partial<WoodlandSettings>}
export function composeForest(world:WorldGraph,tile:HexTile,options:ForestCompositionOptions={}):ForestComposition{
 const variant=options.variant&&options.variant!=='auto'?options.variant:variantForTile(world.seed,tile);
 const config=FOREST_VARIANTS[variant],random=seededRandom((world.seed^hashText(tile.id)^0x27d4eb2d)>>>0);
 const center=axialToWorld(tile.q,tile.r),buildings=buildingFootprintsForTile(world,tile,options.structures??{});
 const points=options.vegetation??vegetationForWorld(world,{density:options.density,profile:options.variant&&options.variant!=='auto'?options.variant:'mixed',species:options.species});
 const trees:TreePlacement[]=points.filter(point=>point.tileId===tile.id).map(point=>({
  id:point.id,x:point.x-center.x,y:point.y-center.y,species:point.species,age:point.age,
  model:point.species==='pine'?(point.age==='mature'?'mature':point.age==='young'?'young':'medium'):'broadleaf',
  width:point.radius/.3,height:point.height,rotation:point.rotation,color:FOLIAGE_COLORS[hashText(point.id)%FOLIAGE_COLORS.length]!,
  radius:point.radius,trunkRadius:point.trunkRadius,tint:point.tint,
  faded:overlapsBuildingFootprint(buildings,point.x,point.y,point.trunkRadius)
 }));
 const settings=normalizeWoodlandSettings(options.woodland);
 const details:DetailPlacement[]=[],count=Math.round(config.detailCount*Math.max(0,Math.min(2,options.detailDensity??1)));
 for(let i=0;i<count;i++)for(let attempt=0;attempt<32;attempt++){
  const x=(random()*2-1)*.96,y=(random()*2-1)*.84;if(!pointInCanonicalHex(x,y,.035)||Math.hypot(x,y+.48)<.25)continue;
  const nearest=trees.reduce((distance,tree)=>Math.min(distance,Math.hypot(tree.x-x,tree.y-y)),Infinity);
  const roll=random(),under=nearest<.22;
  const weights:[ForestDetailKind,number][]=under?
   [['rock',.16*settings.rockDensity],['grass',.12*settings.grassDensity],['fern',.31*settings.fernDensity],['mushroom',.17*settings.mushroomDensity],['bush',.19*settings.bushDensity],['log',.05*settings.logFrequency]]:
   [['rock',.10*settings.rockDensity],['bush',.22*settings.bushDensity],['log',(variant==='old-growth'?.19:.035)*settings.logFrequency],['stump',.06],['grass',.36*settings.grassDensity],['fern',.06*settings.fernDensity],['flower',.12*settings.flowerDensity]];
  const total=weights.reduce((sum,[,weight])=>sum+weight,0);if(total<=0)continue;
  let selection=roll*total,kind:ForestDetailKind=weights[0]![0];for(const [candidate,weight] of weights){selection-=weight;if(selection<=0){kind=candidate;break;}}
  const size=.7+random()*.8,radius=kind==='log'?size*.17:kind==='bush'?size*.115:kind==='rock'?size*.065:.035;
  details.push({x,y,kind,size,rotation:random()*Math.PI*2,color:kind==='bush'?FOLIAGE_COLORS[Math.floor(random()*FOLIAGE_COLORS.length)]!:kind==='flower'?'#e9c56b':'#8a9182',faded:overlapsBuildingFootprint(buildings,center.x+x,center.y+y,radius)});break;
 }
 return{tileId:tile.id,variant,trees,details};
}
