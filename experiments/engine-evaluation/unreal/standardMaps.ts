// Catalog and adapters use the same scenario constructors as the web client.
import {SEAFARERS_PRESETS,type SeafarersPreset} from '../../../packages/content/src/index';
import {bindClassicSphereRegion,createGame,createExplorationScenario,createCitiesScenario,CITIES_SCENARIOS,EXPLORATION_SCENARIOS,
 dispatch,legalActions,currentPlayer,dispatchExpedition,expeditionSetupTargets,explorationView,
 type GameState,type ExpeditionState,type ExplorationScenario,type CitiesScenario} from '../../../packages/engine/src/index';
import {createWorldFromTiles,applyGeographicalLayers,geographyPreset,GEOGRAPHY_PRESETS,
 type WorldGraph,type GeographyPreset,type HexTile} from '../../../packages/world/src/index';

const traders=['rivers','merchantTrains','caravans','fishing','barbarianAttack','tradersTrade'] as const;
type TradersScenario=typeof traders[number];
export type StandardMode='classic'|'seafarers'|'citiesKnights'|'tradersBarbarians'|'explorersPirates';
export const standardCatalog={
 modes:[
  {id:'classic',label:'Classic',scenarios:[{id:'standard',label:'Standard'}]},
  {id:'seafarers',label:'Seafarers',scenarios:Object.entries(SEAFARERS_PRESETS).map(([id,s])=>({id,label:s.label}))},
  {id:'citiesKnights',label:'Cities & Knights',scenarios:[{id:'standard',label:'Standard'},...CITIES_SCENARIOS.map(id=>({id,label:id+' · studio fixture'}))]},
  {id:'tradersBarbarians',label:'Traders & Barbarians',scenarios:traders.map(id=>({id,label:id.replace(/([A-Z])/g,' $1')}))},
  {id:'explorersPirates',label:'Explorers & Pirates',scenarios:Object.keys(EXPLORATION_SCENARIOS).map(id=>({id,label:({landHo:'Land Ho!',pirateLairs:'Pirate Lairs',fish:'Fish for Catan',spices:'Spices for Catan',explorersPirates:'Explorers & Pirates'} as Record<string,string>)[id]!}))}
 ],geographies:['legacy',...GEOGRAPHY_PRESETS],radii:[2,3,4,8],bindings:['flat','spherical']
};
export interface StandardMapOptions {
 mode:StandardMode;scenario:string;seed:number;radius:number;geography:string;binding:'flat'|'spherical';
}
export type StandardMap=({kind:'game';state:GameState;options:StandardMapOptions}
 |{kind:'expedition';state:ExpeditionState;options:StandardMapOptions}) & {worldCache?:WorldGraph};
export function createStandardMap(o:StandardMapOptions,autoSetup=true,interactive=false):StandardMap {
 const mode=standardCatalog.modes.find(m=>m.id===o.mode);
 if(!mode||!mode.scenarios.some(s=>s.id===o.scenario)||!Number.isSafeInteger(o.seed)||
  !standardCatalog.radii.includes(o.radius)||!standardCatalog.geographies.includes(o.geography)||
  !standardCatalog.bindings.includes(o.binding))throw Error('Invalid standard map selection');
 const geographyConfig=o.geography==='legacy'?undefined:geographyPreset(o.geography as GeographyPreset);
 const sphericalWorld=o.binding==='spherical'?{seed:o.seed,resolution:o.mode==='explorersPirates'||['forgottenTribe','newWorld'].includes(o.scenario)?4:3,radiusMeters:1000000}:undefined;
 if(o.mode==='explorersPirates'){
  let state=createExplorationScenario(o.scenario as ExplorationScenario,o.seed,['p1','p2','p3'],sphericalWorld,geographyConfig);
  if(autoSetup)for(let i=0;state.phase==='setup'&&i<100;i++){
   const step=state.setup!.queue[state.setup!.index]!,targetId=expeditionSetupTargets(state)[0];
   if(!targetId)throw Error('No legal expedition setup target');
   const r=dispatchExpedition(state,{type:'setupPlace',playerId:step.playerId,kind:step.kind,targetId});
   if(!r.ok)throw Error(r.reason);state=r.state;
  }
  return {kind:'expedition',state,options:o};
 }
 let state:GameState;
 const fixture=o.mode==='citiesKnights'&&o.scenario!=='standard';
 if(fixture){
  state=createCitiesScenario(o.scenario as CitiesScenario,o.seed);
  if(geographyConfig)state.world=applyGeographicalLayers(state.world,geographyConfig);
  if(sphericalWorld)bindClassicSphereRegion(state.world,sphericalWorld);
 }else{
  state=createGame({seed:o.seed,geographyConfig,sphericalWorld,
   ruleset:o.mode,players:['Azure','Amber','Violet'].map((name,index)=>({name,controller:interactive&&index>0?'ai':'human'})),
   ...(o.mode==='seafarers'?{seafarersPreset:o.scenario as SeafarersPreset}:{}),
   ...(o.mode==='tradersBarbarians'?{tradersScenario:o.scenario as TradersScenario}:{})});
 }
 if(autoSetup)for(let i=0;state.phase==='setup'&&i<100;i++){
  const actions=legalActions(state);
  // Prefer separated setup settlements, deterministically using the seed.
  const command=actions.filter(a=>a.type==='buildSettlement').sort((a,b)=>{
   const score=(id:string)=>{let h=o.seed|0;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
   return score(a.nodeId)-score(b.nodeId)||a.nodeId.localeCompare(b.nodeId);
  })[0]??actions[0];
  if(!command)throw Error('No legal setup action');
  const r=dispatch(state,command);if(!r.ok)throw Error(r.reason);state=r.state;
 }
 return {kind:'game',state,options:o};
}
/** Construct geometry exclusively from the public expedition projection. */
export function standardWorld(map:StandardMap):WorldGraph {
 if(map.kind==='game'){
  if(!map.state.expansion?.fogTiles)return map.state.world;
  if(map.worldCache)return map.worldCache;
  const original=map.state.world,hidden=new Set(Object.keys(map.state.expansion.fogTiles));
  const tiles=Object.values(original.tiles).map(t=>hidden.has(t.id)?{id:t.id,q:t.q,r:t.r,terrainId:'lake' as const,deposits:[]}:t);
  let publicWorld=createWorldFromTiles(original.seed,tiles);
  if(original.geographicalLayers)publicWorld=applyGeographicalLayers(publicWorld,original.geographicalLayers.config);
  publicWorld.sphericalRegion=original.sphericalRegion;
  map.worldCache=publicWorld;return publicWorld;
 }
 if(map.worldCache)return map.worldCache;
 const view=explorationView(map.state,map.state.players[0]!);
 const unknown:HexTile[]=view.board.unknownTileIds.map(id=>{
  const [q,r]=id.split(',').map(Number);return {id,q:q!,r:r!,terrainId:'lake',deposits:[]};
 });
 let world=createWorldFromTiles(map.state.randomSeed,[...Object.values(view.board.known),...unknown]);
 if(map.state.geographyConfig)world=applyGeographicalLayers(world,map.state.geographyConfig);
 world.sphericalRegion=map.state.sphericalRegion;
 map.worldCache=world;return world;
}
export function standardStructures(map:StandardMap){
 if(map.kind==='game')return Object.values(map.state.structures);
 return [
  ...Object.values(map.state.settlements).map(s=>({...s,id:'settlement:'+s.nodeId,level:1 as const})),
  ...Object.values(map.state.harbors).map(s=>({...s,level:1 as const,harbor:true as const}))
 ];
}
export function standardRoads(map:StandardMap){
 return map.kind==='game'?Object.values(map.state.roads):Object.entries(map.state.roads).map(([connectionId,ownerId])=>({id:connectionId,connectionId,ownerId}));
}
export function standardPlayer(map:StandardMap){return map.kind==='game'?currentPlayer(map.state).id:map.state.activePlayerId;}
