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

export const SEAFARERS_WORLD={id:'seafarers-world-v1',discoveryReward:1,requiredPoints:14} as const;
/** Original HexLand archipelago with separate pirate and unexplored islands. */
export function createSeafarersWorldGeneration(seed:number){
 const base=createIslandCrossingGeneration(seed),home=new Set(base.homeTileIds);
 const coords=Object.keys(base.generation.terrainLayout).map(id=>({id, q:Number(id.split(',')[0]),r:Number(id.split(',')[1])}));
 const adjacent=(a:string,b:string)=>{const [q,r]=a.split(',').map(Number),[s,t]=b.split(',').map(Number);return Math.max(Math.abs(q!-s!),Math.abs(r!-t!),Math.abs(q!+r!-s!-t!))===1;};
 const candidates=coords.filter(c=>!home.has(c.id)&&![...home].some(h=>adjacent(c.id,h))).map(c=>c.id);
 const triples:string[][]=[];
 for(let a=0;a<candidates.length;a++)for(let b=a+1;b<candidates.length;b++)for(let c=b+1;c<candidates.length;c++){
  const group=[candidates[a]!,candidates[b]!,candidates[c]!];
  if(group.filter(x=>group.some(y=>adjacent(x,y))).length===3)triples.push(group);
 }
 const random=seededRandom((seed^0x513ac97)>>>0);
 let pair:[string[],string[]]|undefined,choices=0;
 for(const first of triples)for(const second of triples){
  if(first.some(a=>second.some(b=>a===b||adjacent(a,b))))continue;
  if(random()<1/++choices)pair=[first,second];
 }
 if(!pair)return {...base,pirateIslandTileIds:[] as string[],fogLandTileIds:[] as string[]};
 const [pirateIslandTileIds,fogLandTileIds]=pair,layout={...base.generation.terrainLayout};
 const offshore=Object.entries(layout).filter(([id,t])=>!home.has(id)&&t!=='lake'&&t!=='desert').map(([,t])=>t);
 for(const c of coords)if(!home.has(c.id))layout[c.id]='lake';
 [...pirateIslandTileIds,...fogLandTileIds].forEach((id,i)=>layout[id]=offshore[i]??'forest');
 return {homeTileIds:base.homeTileIds,pirateIslandTileIds,fogLandTileIds,generation:{...base.generation,terrainLayout:layout}};
}
export const WONDERS_SCENARIO={
 levels:4,pointsToWin:10,levelCost:{wood:1,brick:1,ore:1,wheat:1,wool:1},
 wonders:[
  {id:'beacon',name:'Beacon of Tides',requirement:'port'},
  {id:'citadel',name:'Highland Citadel',requirement:'cities'},
  {id:'observatory',name:'Celestial Observatory',requirement:'settlements'},
  {id:'shipyard',name:'Grand Shipyard',requirement:'ships'},
  {id:'aqueduct',name:'Royal Aqueduct',requirement:'roads'},
 ]
} as const;

export interface WonderBalance {
 stageMultipliers:readonly number[];
 leadVictoryPoints:number;
 completedVictoryPoints:number;
 allowLeadVictory:boolean;
}
export const DEFAULT_WONDER_BALANCE:Readonly<WonderBalance>={
 stageMultipliers:[1,1,1,1],leadVictoryPoints:10,completedVictoryPoints:0,allowLeadVictory:true,
};
/** Integrated HexLand balance, tested separately from the legacy wonder rules. */
export const INTEGRATED_WONDER_BALANCE:Readonly<WonderBalance>={
 stageMultipliers:[1,1,2,2],leadVictoryPoints:10,completedVictoryPoints:10,allowLeadVictory:false,
};
export function resolveWonderBalance(overrides:Partial<WonderBalance>={}):WonderBalance{
 const result={...DEFAULT_WONDER_BALANCE,...overrides};
 if(result.stageMultipliers.length!==WONDERS_SCENARIO.levels||result.stageMultipliers.some(n=>!Number.isInteger(n)||n<1)||
 !Number.isInteger(result.leadVictoryPoints)||result.leadVictoryPoints<1||!Number.isInteger(result.completedVictoryPoints)||result.completedVictoryPoints<0)
  throw new Error('Invalid wonder balance settings.');
 return result;
}

/** Independent switches for implemented Seafarers mechanics. New scenarios
 * may override these without changing Classic or the world topology. */
export interface SeafarersModules {
 maritime:boolean;shipRelocation:boolean;overseasRewards:boolean;exploration:boolean;
 gold:boolean;pirate:boolean;wonders:boolean;neutralVillages:boolean;cloth:boolean;
}
export const DEFAULT_SEAFARERS_MODULES:Readonly<SeafarersModules>={
 maritime:true,shipRelocation:true,overseasRewards:true,exploration:true,
 gold:true,pirate:true,wonders:true,neutralVillages:false,cloth:false,
};
export function resolveSeafarersModules(overrides:Partial<SeafarersModules>={}):SeafarersModules{
 const modules={...DEFAULT_SEAFARERS_MODULES,...overrides};
 if(!modules.maritime){modules.shipRelocation=false;modules.cloth=false;}
 if(modules.cloth)modules.neutralVillages=true;
 return modules;
}

export const SEAFARERS_PRESETS={
 newShores:{label:'Heading for New Shores',modules:{...DEFAULT_SEAFARERS_MODULES,exploration:false,wonders:false}},
 fourIslands:{label:'The Four Islands',modules:{...DEFAULT_SEAFARERS_MODULES,exploration:false,wonders:false}},
 throughDesert:{label:'Through the Desert',modules:{...DEFAULT_SEAFARERS_MODULES,exploration:false,wonders:false}},
 forgottenTribe:{label:'The Forgotten Tribe',modules:{...DEFAULT_SEAFARERS_MODULES,exploration:false,overseasRewards:false,wonders:false}},
 fogIslands:{label:'The Fog Islands',modules:{...DEFAULT_SEAFARERS_MODULES,overseasRewards:false,wonders:false}},
 newWorld:{label:'New World',modules:{...DEFAULT_SEAFARERS_MODULES,exploration:false,gold:false,wonders:false}},
 integrated:{label:'Integrated Seafarers',modules:DEFAULT_SEAFARERS_MODULES},
 maritime:{label:'Maritime expansion',modules:{...DEFAULT_SEAFARERS_MODULES,exploration:false,gold:false,wonders:false}},
 exploration:{label:'Exploration',modules:{...DEFAULT_SEAFARERS_MODULES,wonders:false}},
 officialWonders:{label:'The Wonders of Catan',modules:{...DEFAULT_SEAFARERS_MODULES,pirate:false,gold:true,exploration:false,wonders:true}},
 wonders:{label:'Wonders · HexLand variant',modules:{...DEFAULT_SEAFARERS_MODULES,wonders:true,exploration:false}},
 cloth:{label:'Cloth trade',modules:{...DEFAULT_SEAFARERS_MODULES,cloth:true,neutralVillages:true,wonders:false}},
 pirate:{label:'Pirate islands · HexLand variant',modules:{...DEFAULT_SEAFARERS_MODULES,pirate:false,exploration:false,gold:false,wonders:false,overseasRewards:false}},
} as const;
export type SeafarersPreset=keyof typeof SEAFARERS_PRESETS|'custom';
export function validateSeafarersModules(m:SeafarersModules):string[]{
 const errors:string[]=[];
 if(!m.maritime&&(m.shipRelocation||m.cloth))errors.push('Ship relocation and cloth trade require maritime construction.');
 if(m.cloth&&!m.neutralVillages)errors.push('Cloth trade requires neutral villages.');
 return errors;
}
export function seafarersPresetModules(preset:SeafarersPreset,custom:Partial<SeafarersModules>={}):SeafarersModules{
 const modules=preset==='custom'?{...DEFAULT_SEAFARERS_MODULES,...custom}:{...SEAFARERS_PRESETS[preset].modules};
 const errors=validateSeafarersModules(modules);
 if(errors.length)throw new Error(errors.join(' '));
 return modules;
}

export const OFFICIAL_WONDERS=[
 {id:'greatWall',name:'Great Wall',asset:'greatWall',requirement:'Build at a Great Wall marker',cost:{wood:1,brick:3,wheat:1}},
 {id:'greatBridge',name:'Great Bridge',asset:'greatBridge',requirement:'Build at a Great Bridge marker',cost:{wood:3,wheat:1,wool:1}},
 {id:'grandTheater',name:'Grand Theater',asset:'grandTheater',requirement:'Own two cities',cost:{wood:1,brick:1,wool:3}},
 {id:'grandCastle',name:'Grand Castle',asset:'grandCastle',requirement:'Own a city and at least 6 victory points',cost:{brick:1,wheat:1,ore:3}},
 {id:'grandMonument',name:'Grand Monument',asset:'grandMonument',requirement:'Own a port city and a route of 5 roads or ships',cost:{wheat:3,ore:2}},
] as const;
