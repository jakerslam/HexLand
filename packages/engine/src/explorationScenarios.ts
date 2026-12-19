import {bindScenarioSphereRegion,type SphericalWorldConfig} from './sphereBinding';
import {axialToWorld,createWorldFromTiles,seededRandom,type HexTile,type TerrainId,type GeographyConfig,validateGeographyConfig} from '@hexlands/world';
import {dispatchExpedition,beginExpeditionSetup,createExplorationBoard,createExpeditionState,type ExplorationRegion,type ExplorationScenario,type ExpeditionState,type ExpeditionSetup} from './explorationTransport';
import type {ExplorationSite,SpiceAdvantage} from './explorationMissions';

type Rows=Record<number,number[]>;
const range=(a:number,b:number)=>Array.from({length:b-a+1},(_,i)=>a+i);
const slots=(rows:Rows)=>Object.entries(rows).sort(([a],[b])=>Number(a)-Number(b)).flatMap(([q,rs])=>rs.map(r=>`${q},${r}`));
const regions:Record<ExplorationScenario,{moon:Rows;sun:Rows;right:number[]}>={
 landHo:{moon:{'-3':[7,8],'-2':[6,7,8],'-1':[5,7,8]},sun:{1:[4,6,7],2:[4,5,6],3:[4,5]},right:[8,8,8,8,7,6,5]},
 pirateLairs:{moon:{'-3':[7,8,9],'-2':[6,7,8,9],'-1':[5,6,8,9]},sun:{1:[4,5,7,8],2:[4,5,6,7],3:[4,5,6]},right:[9,9,9,9,8,7,6]},
 fish:{moon:{'-3':[7,8,9],'-2':[6,7,8,9],'-1':[5,6,8,9]},sun:{1:[4,5,7,8],2:[4,5,6,7],3:[4,5,6]},right:[9,9,9,9,8,7,6]},
 spices:{moon:{'-3':[7,8,9,10],'-2':[6,7,8,9,10],'-1':[5,6,8,10]},sun:{1:[4,5,7,9],2:[4,5,6,7,8],3:[4,5,6,7]},right:[10,10,10,10,9,8,7]},
 explorersPirates:{moon:{'-3':[7,8,9,10,11],'-2':[6,7,8,9,10,11],'-1':[5,6,8,10,11]},sun:{1:[4,5,7,9,10],2:[4,5,6,7,8,9],3:[4,5,6,7,8]},right:[11,11,11,11,10,9,8]},
};
// The starting island is the same shape and token positions in all five scenarios.
const startRows:Rows={'-3':[3,4],'-2':[2,3],'-1':[1,2],0:[0,1,2],1:[0,1],2:[0,1],3:[0,1]};
const startNumbers=[11,9,3,8,4,10,6,12,8,10,4,11,6,3,5];
const firstTerrain:TerrainId[]=['mountain','forest','farmland','pasture','clay','pasture','pasture','mountain','forest','farmland','pasture','forest','clay','mountain','forest'];
const standard:Record<ExplorationRegion,TerrainId[]>={
 moon:['mountain','mountain','forest','pasture','farmland','clay'],
 sun:['mountain','forest','pasture','farmland','farmland','clay']
};
const tokens:Record<ExplorationRegion,number[]>={moon:[3,4,5,6,9,10],sun:[4,5,8,9,10,11]};
const lairTokens=[2,3,5,6,8,11];
const resource:Partial<Record<TerrainId,Exclude<HexTile['deposits'][number]['resourceId'],'water'>>>={forest:'wood',clay:'brick',mountain:'ore',farmland:'wheat',pasture:'wool'};

/** Seeded scenario terrain. The returned state is authoritative. Call
 * explorationView before passing it to a renderer or decision policy. */
export function createExplorationScenario(scenario:ExplorationScenario,seed:number,players:string[],sphericalWorld?:SphericalWorldConfig,geographyConfig?:GeographyConfig):ExpeditionState{
 if(players.length<2||players.length>4||new Set(players).size!==players.length)throw Error('Scenario setup requires two to four distinct players.');
 const random=seededRandom(seed);
 const shuffle=<T>(input:readonly T[]):T[]=>{const a=[...input];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;};
 const layout=regions[scenario],tiles:Record<string,HexTile>={},hidden:Record<string,ExplorationRegion>={},sites:Record<string,ExplorationSite>={};
 const make=(id:string,terrainId:TerrainId,numberToken?:number)=>{
  const [q,r]=id.split(',').map(Number),res=resource[terrainId];
  tiles[id]={id,q:q!,r:r!,terrainId,...(numberToken===undefined?{}:{numberToken}),
   deposits:res&&numberToken!==undefined?[{id:id+':deposit',resourceId:res,productivity:numberToken}]:[]};
 };
 for(let i=0;i<7;i++)for(const r of range(Math.max(0,3-i),layout.right[i]!))make(`${i-3},${r}`,'lake');
 const start=slots(startRows),terrain=scenario==='landHo'||scenario==='pirateLairs'?firstTerrain:shuffle(firstTerrain);
 start.forEach((id,i)=>make(id,terrain[i]!,startNumbers[i]!));
 const availableLairs=shuffle(lairTokens),fishNumbers=shuffle([1,2,3,4,5,6]);
 for(const region of ['moon','sun'] as const){
  const ids=slots(layout[region]);
  const pieces:({kind:'terrain';terrain:TerrainId}|{kind:'sea'}|{kind:'lair';number:number}|{kind:'fish';number:number}|{kind:'spice';advantage:SpiceAdvantage})[]=
   standard[region].map(terrain=>({kind:'terrain',terrain}));
  if(scenario==='landHo'||scenario==='pirateLairs')pieces.push({kind:'sea'},{kind:'sea'});
  else if(scenario==='spices'||scenario==='explorersPirates')pieces.push({kind:'sea'});
  if(scenario==='pirateLairs'||scenario==='explorersPirates'||scenario==='fish'){
   const count=scenario==='fish'&&region==='sun'?2:3;
   for(let i=0;i<count;i++)pieces.push({kind:'lair',number:availableLairs.pop()!});
  }
  if(scenario==='fish'||scenario==='spices'||scenario==='explorersPirates'){
   const count=scenario==='fish'&&region==='moon'?2:3;
   for(let i=0;i<count;i++)pieces.push({kind:'fish',number:fishNumbers.pop()!});
  }
  if(scenario==='spices'||scenario==='explorersPirates'){
   for(const advantage of ['swiftVoyage','pirateBonus4','pirateBonus5','fastGold'] as SpiceAdvantage[]){
    // Each region contains three spice villages; the two pirate bonuses
    // belong to different regions.
    if(advantage==='pirateBonus4'&&region==='moon'||advantage==='pirateBonus5'&&region==='sun')continue;
    pieces.push({kind:'spice',advantage});
   }
  }
  if(pieces.length!==ids.length)throw Error('Scenario region size mismatch.');
  const bag=shuffle(pieces);
  ids.forEach((id,i)=>{
   hidden[id]=region;const piece=bag[i]!;
   if(piece.kind==='terrain')make(id,piece.terrain,2);
   else if(piece.kind==='sea')make(id,'lake');
   else if(piece.kind==='lair'){make(id,'desert');tiles[id]!.goldField=true;sites[id]={kind:'lair',number:piece.number,crews:[]};}
   else if(piece.kind==='fish'){make(id,'lake');sites[id]={kind:'fish',number:piece.number,haul:false};}
   else {make(id,'desert');sites[id]={kind:'spice',advantage:piece.advantage,remaining:players.length};}
  });
 }
 const world=createWorldFromTiles(seed,Object.values(tiles));
 if(sphericalWorld)bindScenarioSphereRegion(world,sphericalWorld);
 const board=createExplorationBoard(world,hidden,tokens,seed^0x5c7a9);
 const wallets=Object.fromEntries(players.map(id=>[id,{resources:{wood:0,brick:0,ore:0,wheat:0,wool:0},gold:2}]));
 const startSet=new Set(start);
 const directions=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
 const pirateSeaTileIds=Object.values(world.tiles).filter(t=>
  directions.every(([dq,dr])=>!!world.tiles[`${t.q+dq!},${t.r+dr!}`])&&
  !Object.values(world.nodes).some(n=>n.type==='vertex'&&n.adjacentTileIds.includes(t.id)&&n.adjacentTileIds.some(id=>startSet.has(id)))
 ).map(t=>t.id);
 const councilDockNodeIds:string[]=[];
 // The Council sits off the starting coast. Its two anchors are the
 // opposite vertices along the coast, as marked on the mission hex.
 const council=world.tiles['0,3'];
 if(scenario==='fish'||scenario==='spices'||scenario==='explorersPirates'){
  if(council){
   const center=world.nodes[`c:${council.id}`]!;
   for(const node of Object.values(world.nodes))if(node.type==='vertex'&&node.adjacentTileIds.includes(council.id)&&
    Math.abs(Math.abs(node.x-center.x)-1)<1e-6&&node.adjacentTileIds.every(id=>!startSet.has(id)))councilDockNodeIds.push(node.id);
  }
 }
 const state=createExpeditionState({scenario,board,players,wallets,goldSupply:168-2*players.length,sites,pirateSeaTileIds,councilDockNodeIds,randomSeed:seed});
 const ready=beginExpeditionSetup(state,explorationHarborCandidates(state),start);
 if(scenario==='landHo'){
  const colors=ready.setup!.queue.filter(step=>step.kind==='harbor').map(step=>step.playerId);
  ready.setup!.fixedTargets=landHoStartingTargets(ready,colors);
 }
 if(world.sphericalRegion)ready.sphericalRegion=world.sphericalRegion;
 if(geographyConfig){validateGeographyConfig(geographyConfig);ready.geographyConfig=structuredClone(geographyConfig);ready.geographySeed=start.reduce((h,id)=>{for(const c of tiles[id]!.terrainId+id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;},2166136261);}
 return ready;
}

/** Example 2, page 6 of the 2020 rulebook. Each pair is the harbor and
 * settlement intersection, followed by the adjoining ship and road edges.
 * Three players leave the white position empty.
 */
function landHoStartingTargets(s:ExpeditionState,colors:string[]):ExpeditionSetup['fixedTargets']{
 const positions=[
  {harbor:'v:-7,5',settlement:'v:7,3',shipEnd:'v:-8,6',roadEnd:'v:8,4'},
  {harbor:'v:7,5',settlement:'v:-7,3',shipEnd:'v:8,6',roadEnd:'v:-8,4'},
  {harbor:'v:-2,4',settlement:'v:-2,0',shipEnd:'v:-1,5',roadEnd:'v:-1,1'},
  {harbor:'v:2,4',settlement:'v:1,1',shipEnd:'v:1,5',roadEnd:'v:2,2'}
 ];
 const chosen=colors.length===3?positions.slice(0,3):positions;
 const edge=(a:string,b:string)=>{
  const route=Object.values(s.board.routes).find(r=>r.ends.includes(a)&&r.ends.includes(b));
  if(!route)throw Error('Missing Land Ho starting edge.');
  return route.id;
 };
 return Object.fromEntries(colors.map((id,i)=>{
  const p=chosen[i]!;
  return [id,{harbor:p.harbor,settlement:p.settlement,ship:edge(p.harbor,p.shipEnd),road:edge(p.settlement,p.roadEnd)}];
 }));
}
/** Initial coastal intersections facing the unexplored sea. */
export function explorationHarborCandidates(s:ExpeditionState){
 const start=new Set(slots(startRows));
 return Object.values(s.board.corners).filter(c=>{
  const land=c.tiles.filter(id=>start.has(id));
  if(!land.length||!c.tiles.some(id=>s.board.known[id]?.terrainId==='lake'))return false;
  const [x,y]=c.id.slice(2).split(',').map(Number);
  const cornerY=y!*Math.sqrt(3)/2;
  const mean=land.reduce((n,id)=>{const t=s.board.known[id]!;return n+axialToWorld(t.q,t.r).y;},0)/land.length;
  return cornerY>mean+.1;
 }).map(c=>c.id);
}

/** Reconstruct a scenario from its seed and accepted commands. */
export interface ExpeditionReplay {
 scenario:ExplorationScenario;
 sphericalWorld?:SphericalWorldConfig;
 geographyConfig?:GeographyConfig;
 seed:number;
 players:string[];
 commands:import('./explorationTransport').ExpeditionCommand[];
 /** Older saves can start a recording from their restored position. */
 initialState?:ExpeditionState;
 partial?:boolean;
}
export function replayExpedition(replay:ExpeditionReplay):ExpeditionState{
 let state=replay.initialState?structuredClone(replay.initialState):createExplorationScenario(replay.scenario,replay.seed,replay.players,replay.sphericalWorld,replay.geographyConfig);
 for(const [index,command] of replay.commands.entries()){
  const result=dispatchExpedition(state,command);
  if(!result.ok)throw Error(`Replay command ${index} was rejected: ${result.reason}`);
  state=result.state;
 }
 return state;
}
