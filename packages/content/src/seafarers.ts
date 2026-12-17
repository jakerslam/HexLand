import type {TerrainId,WorldGenerationOptions} from '@hexlands/world';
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
