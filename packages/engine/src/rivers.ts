import {generateWorld,seededRandom,type WorldGraph,type TerrainId} from '@hexlands/world';
import {RULESET} from '@hexlands/content';

export interface RiversState {
 riverTileIds:string[];
 courses:string[][];
 bridgeSiteIds:string[];
 gold:Record<string,number>;
 supply:number;
 goldPurchases:Record<string,number>;
}
export const RIVER_BRIDGE_COST={brick:2,wood:1} as const;
export const RIVER_BRIDGES_PER_PLAYER=3;

// Each course runs from its mountain source to a coastal swamp.
// Only the edge crossed by the river is a bridge site.
const courses=[['-1,-1','-1,0','-1,1','-1,2'],['1,-1','1,0','1,1']] as const;
const riverTerrain:readonly TerrainId[]=['mountain','clay','pasture','desert','mountain','clay','desert'];
export function createRiversWorld(seed:number):WorldGraph{
 const random=seededRandom(seed),layout:Record<string,TerrainId>={};
 courses.flat().forEach((id,i)=>{layout[id]=riverTerrain[i]!;});
 const coords:string[]=[];
 for(let q=-2;q<=2;q++)for(let r=Math.max(-2,-q-2);r<=Math.min(2,-q+2);r++){
  const id=q+','+r;if(!layout[id])coords.push(id);
 }
 const bag:TerrainId[]=['forest','forest','forest','forest','farmland','farmland','farmland','farmland','pasture','pasture','clay','mountain'];
 for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j]!,bag[i]!];}
 coords.forEach((id,i)=>{layout[id]=bag[i]!;});
 const world=generateWorld(seed,2,{...RULESET.generation,terrainLayout:layout,
  productivityTokens:RULESET.generation.productivityTokens!.filter(n=>n!==2)});
 const twelve=Object.values(world.tiles).find(t=>t.numberToken===12);
 if(!twelve)throw Error('River board requires a twelve token.');
 twelve.additionalNumbers=[2];
 return world;
}
export function createRiversState(world:WorldGraph,players:string[]):RiversState{
 const bridges=new Set<string>();
 for(const course of courses)for(let i=1;i<course.length;i++){
  const a=course[i-1]!,b=course[i]!;
  const edge=Object.values(world.connections).find(e=>e.kind==='perimeter'&&e.adjacentTileIds.includes(a)&&e.adjacentTileIds.includes(b));
  if(!edge)throw Error('River course must cross a shared edge.');
  bridges.add(edge.id);
 }
 return {riverTileIds:courses.flat(),courses:courses.map(c=>[...c]),bridgeSiteIds:[...bridges],gold:Object.fromEntries(players.map(p=>[p,0])),supply:100,goldPurchases:Object.fromEntries(players.map(p=>[p,0]))};
}
export function riverWealth(rivers:RiversState){
 const entries=Object.entries(rivers.gold),max=Math.max(...entries.map(([,n])=>n)),min=Math.min(...entries.map(([,n])=>n));
 const richest=entries.filter(([,n])=>n===max);
 return {wealthiest:max>0&&richest.length===1?richest[0]![0]:undefined,
  poor:max>0?entries.filter(([,n])=>n===min).map(([id])=>id):[]};
}
export function awardRiverGold(rivers:RiversState,playerId:string,amount:number){
 if(!Number.isInteger(amount)||amount<0||rivers.gold[playerId]===undefined)throw Error('Invalid gold award.');
 const paid=Math.min(amount,rivers.supply);rivers.gold[playerId]!+=paid;rivers.supply-=paid;
}
export function isRiverNumber(tile:{numberToken?:number;additionalNumbers?:number[]},roll:number){
 return tile.numberToken===roll||!!tile.additionalNumbers?.includes(roll);
}
