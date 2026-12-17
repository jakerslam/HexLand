import {generateIslandLayout,seededRandom,type TerrainId,type WorldGenerationOptions} from '@hexlands/world';
/** Original HexLand test scenario inspired by overseas settlement play.
 * Lake terrain represents sea in this scenario and produces no resources. */
const main:Record<string,TerrainId>={
 '-3,1':'forest','-3,2':'mountain','-2,0':'farmland','-2,1':'desert','-2,2':'pasture','-1,0':'clay','-1,1':'forest',
 '-3,0':'pasture','-2,-1':'clay','-1,-1':'mountain','-1,-2':'farmland','-2,3':'forest',
};
const overseas:Record<string,TerrainId>={
 '2,-1':'farmland','3,-1':'forest','3,-2':'mountain','2,-2':'pasture','1,-1':'clay','1,0':'forest','2,0':'farmland',
};
const layout:Record<string,TerrainId>={};
for(let q=-3;q<=3;q++)for(let r=Math.max(-3,-q-3);r<=Math.min(3,-q+3);r++){
 const id=`${q},${r}`;layout[id]=main[id]??overseas[id]??'lake';
}
const counts:Partial<Record<TerrainId,number>>={};
for(const terrain of Object.values(layout))counts[terrain]=(counts[terrain]??0)+1;
export const ISLAND_CROSSING={
 id:'island-crossing-v1',name:'Island Crossing',shipCost:{wood:1,wool:1},radius:3,requiredPoints:14,overseasFirstSettlementPoints:2,
 mainIslandTileIds:Object.keys(main).filter(id=>layout[id]&&layout[id]!=='lake'),
 generation:{terrainCounts:counts,terrainLayout:layout,nonProducingTerrains:['lake'],productivityWeights:{2:1,3:2,4:2,5:2,6:2,8:2,9:2,10:2,11:2,12:1}} satisfies WorldGenerationOptions,
} as const;

/** Generate geography before assigning terrain. Production tokens are assigned
 * later by the world generator, independently of the coastline. */
export function createIslandCrossingGeneration(seed:number){
 const {homeTileIds,overseasTileIds}=generateIslandLayout(seed,ISLAND_CROSSING.radius,12,7);
 const random=seededRandom((seed^0x9e3779b9)>>>0),layout:Record<string,TerrainId>={};
 for(let q=-ISLAND_CROSSING.radius;q<=ISLAND_CROSSING.radius;q++)for(let r=Math.max(-ISLAND_CROSSING.radius,-q-ISLAND_CROSSING.radius);r<=Math.min(ISLAND_CROSSING.radius,-q+ISLAND_CROSSING.radius);r++)layout[`${q},${r}`]='lake';
 const land=[...homeTileIds,...overseasTileIds],bag:TerrainId[]=[];
 for(const [terrain,count] of Object.entries(ISLAND_CROSSING.generation.terrainCounts) as [TerrainId,number][])if(terrain!=='lake'&&terrain!=='desert')for(let i=0;i<count;i++)bag.push(terrain);
 for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j]!,bag[i]!];}
 const desertIndex=Math.floor(random()*homeTileIds.length);
 layout[land[desertIndex]!] = 'desert';
 for(let i=0;i<land.length;i++)if(i!==desertIndex)layout[land[i]!]=bag.shift()!;
 return {homeTileIds,generation:{...ISLAND_CROSSING.generation,terrainLayout:layout}};
}
