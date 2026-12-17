import { generateWorld, seededRandom,createWorldClock,advanceWorldClock,analyzeMaritimeGeography,generateElevation,updateWorldElevation,type HexTile,type WorldClockState,type WorldClockConfig, type ResourceId, type WorldGraph } from '@hexlands/world';
import { RESOURCE_IDS, RULESET,ISLAND_CROSSING,SEAFARERS_WORLD,WONDERS_SCENARIO,resolveSeafarersModules,createSeafarersWorldGeneration,resolveWonderBalance,INTEGRATED_WONDER_BALANCE,seafarersPresetModules,type SeafarersPreset,type WonderBalance,type SeafarersModules } from '@hexlands/content';
import {longestMaritimeRoute,longestMaritimeRoutePath,shipPlacementReason,shipMovementReason,type ShipRoute,type MaritimeRouteState} from './maritimeRoutes';
import {createNavalScenario,fortressAt,navalRoute,convertibleShipIds,navalCardEligible,navalAttackReason,navalFleetPosition,navalFleetTargets,navalWarshipCount,navalResourceChoice,type NavalScenarioState} from './navalScenario';
import {createClothState,visibleClothVillage,syncClothTrade,type ClothState} from './clothTrade';
export * from './maritimeRoutes';
export * from './clothTrade';
export * from './navalScenario';

export type Controller = 'human' | 'ai';
export const GAME_STATE_FORMAT_VERSION = 4;
export type DevelopmentCardType = 'knight' | 'victoryPoint' | 'roadBuilding' | 'yearOfPlenty' | 'monopoly';
export interface DevelopmentCard { id: string; type: DevelopmentCardType; boughtTurn: number; played: boolean }
export interface Port { id: string; connectionId: string; ratio: 2 | 3; resourceId?: ResourceId }
export type TurnStep = 'awaitRoll' | 'discard' | 'moveRobber' | 'actions' | 'chooseGold' | 'chooseFleetVictim' | 'chooseFleetResource';
export interface Player {
  id: string; name: string; color: string; controller: Controller; strategy: string;
  resources: Record<ResourceId, number>; victoryPoints: number; developmentCards: DevelopmentCard[]; knightsPlayed: number;
}
export interface Structure { id: string; nodeId: string; ownerId: string; level: 1 | 2 }
export interface Road { id: string; connectionId: string; ownerId: string }
export type GameEvent = {
  sequence: number; round: number;
  type: 'FleetMoved' | 'FleetResolved' | 'ShipConverted' | 'FortressAttacked' | 'FortressConquered' | 'GameStarted' | 'RoadConstructed' | 'ShipConstructed' | 'ShipMoved' | 'TerritoryDiscovered' | 'ClothTraded' | 'ClothProduced' | 'WonderBuilt' | 'PirateMoved' | 'SettlementConstructed' | 'SettlementUpgraded' | 'StartingResourcesGranted' | 'DiceRolled' | 'ResourcesProduced' | 'ResourcesShortage' | 'BankTradeCompleted' | 'PlayerTradeCompleted' | 'RobberMoved' | 'ResourceStolen' | 'ResourcesDiscarded' | 'DevelopmentCardBought' | 'DevelopmentCardPlayed' | 'LongestRoadChanged' | 'LargestArmyChanged' | 'TurnEnded' | 'GameWon';
  playerId?: string; targetId?: string; sourceConnectionId?: string; sourceTileId?: string; sourceTiles?: Partial<Record<ResourceId, string[]>>; resources?: Partial<Record<ResourceId, number>>; otherPlayerId?: string;
  cardType?: DevelopmentCardType; roll?: number; dice?: [number, number];tradeReceived?:TradeBundle;
};
export interface GameState {
  wonderBalance?:WonderBalance;
  naval?:NavalScenarioState;
  worldClock?:WorldClockState;
  expansion?:{id:'island-crossing-v1'|'seafarers-world-v1';modules?:SeafarersModules;preset?:SeafarersPreset;cloth?:ClothState;fogTiles?:Record<string,HexTile>;pirateIslandTileIds?:string[];pirateFortressNodeId?:string;wonders?:Record<string,{ownerId:string;level:number;nodeId?:string}>;homeTileId?:string;ships:Record<string,ShipRoute>;pirateTileId:string;movedShipTurn?:number;awardedIslands:Record<string,string[]>};
  pendingTrade?:PlayerTradeOffer;
  formatVersion: typeof GAME_STATE_FORMAT_VERSION; seed: number; rulesetId: string; rulesetVersion: string;
  world: WorldGraph; players: Player[]; structures: Record<string, Structure>; roads: Record<string, Road>;
  bank: Record<ResourceId, number>; ports: Port[]; robberTileId: string; developmentDeck: DevelopmentCardType[];
  events: GameEvent[]; commandLog: GameCommand[]; actionCounts: Record<string, number>; round: number; turnCount: number;
  activePlayerIndex: number; startingPlayerIndex: number; phase: 'setup' | 'playing' | 'finished'; turnStep: TurnStep;
  pendingFleetChoices?:string[];fleetPendingRoll?:number;
  pendingGold?:Record<string,number>;goldSources?:Record<string,string[]>;goldResumeStep?:'actions';
  pendingDiscards: Record<string, number>; robberResumeStep: 'awaitRoll' | 'actions'; freeRoadsRemaining: number;
  lastRoll?: [number, number]; devCardBoughtThisTurn: boolean; devCardPlayedThisTurn: boolean;
  longestRoadOwnerId?: string; largestArmyOwnerId?: string; longestRoadLengths: Record<string, number>;
  setupOrder: number[]; setupIndex: number; pendingSetupSettlementNodeId?: string; lastSetupSettlementNodeId?: string;
  winnerId?: string; history: string[]; randomState: number;
}
export type TradeBundle = Partial<Record<ResourceId, number>>;
export interface PlayerTradeOffer {from:string;to:string;give:TradeBundle;receive:TradeBundle}
export type GameCommand =
  | {type:'chooseGold';playerId:string;resource:ResourceId}
  | {type:'fleetSteal';playerId:string;victimId?:string}
  | {type:'fleetChooseResource';playerId:string;resource:ResourceId}
  | {type:'buildWonder';playerId:string;wonderId:string}
  | {type:'convertShip';playerId:string;connectionId:string;cardId:string}
  | {type:'attackFortress';playerId:string}
  | {type:'buildShip';playerId:string;connectionId:string}
  | {type:'moveShip';playerId:string;fromConnectionId:string;connectionId:string}
  | {type:'movePirate';playerId:string;tileId:string;stealFromPlayerId?:string}
  | {type:'offerTrade';playerId:string;toPlayerId:string;give:TradeBundle;receive:TradeBundle}
  | {type:'respondTrade';playerId:string;response:'accept'|'reject'}
  | {type:'counterTrade';playerId:string;give:TradeBundle;receive:TradeBundle}
  | {type:'cancelTrade';playerId:string}
  | { type: 'buildRoad'; playerId: string; connectionId: string }
  | { type: 'buildSettlement'; playerId: string; nodeId: string }
  | { type: 'upgrade'; playerId: string; nodeId: string }
  | { type: 'bankTrade'; playerId: string; give: ResourceId; receive: ResourceId; amount?: number }
  | { type: 'rollDice'; playerId: string }
  | { type: 'discardResources'; playerId: string; resources: TradeBundle }
  | { type: 'moveRobber'; playerId: string; tileId: string; stealFromPlayerId?: string }
  | { type: 'buyDevelopmentCard'; playerId: string }
  | { type: 'playDevelopmentCard'; playerId: string; cardId: string; resources?: [ResourceId, ResourceId]; resource?: ResourceId; roadConnectionIds?: string[]; routes?: {kind:'road'|'ship';connectionId:string}[] }
  | { type: 'endTurn'; playerId: string };
export type CommandResult = { ok: true; state: GameState } | { ok: false; reason: string };

const colors = ['#376db6', '#b54e43', '#8b5bb2', '#d08d39'];
const emptyInventory = () => Object.fromEntries(RESOURCE_IDS.map(resource => [resource, 0])) as Record<ResourceId, number>;
const fullBank = () => Object.fromEntries(RESOURCE_IDS.map(resource => [resource, RULESET.economy.resourceCardsPerType])) as Record<ResourceId, number>;
const adjacencyCache=new WeakMap<WorldGraph,Map<string,WorldGraph['connections'][string][]>>();
const adjacentConnections = (world: WorldGraph, nodeId: string) => {
 let index=adjacencyCache.get(world);
 if(!index){index=new Map();for(const edge of Object.values(world.connections))for(const node of [edge.fromNodeId,edge.toNodeId]){const list=index.get(node)??[];list.push(edge);index.set(node,list);}adjacencyCache.set(world,index);}
 return index.get(nodeId)??[];
};
const otherNode = (connection: { fromNodeId: string; toNodeId: string }, nodeId: string) => connection.fromNodeId === nodeId ? connection.toNodeId : connection.fromNodeId;
const isResource = (value: unknown): value is ResourceId => typeof value === 'string' && (RESOURCE_IDS as string[]).includes(value);
const activePlayer = (state: GameState) => state.players[state.activePlayerIndex]!;

function validNode(state: GameState, nodeId: string) {
  const node = state.world.nodes[nodeId];
  return !!node && node.id === nodeId && node.buildable && (node.type === 'center' ? RULESET.world.allowCenterSettlements : RULESET.world.allowVertexSettlements);
}
function validConnection(state: GameState, connectionId: string) {
  const connection = state.world.connections[connectionId];
  return !!connection && connection.id === connectionId && connection.buildable &&
    state.world.nodes[connection.fromNodeId]?.id === connection.fromNodeId && state.world.nodes[connection.toNodeId]?.id === connection.toNodeId &&
    connection.fromNodeId !== connection.toNodeId && (connection.kind === 'interior' ? RULESET.world.allowInteriorRoads : RULESET.world.allowPerimeterRoads);
}
function maritimeState(state:GameState):MaritimeRouteState|undefined{
 return state.expansion?{world:state.world,structures:state.structures,roads:state.roads,ships:state.expansion.ships,pirateTileId:state.expansion.pirateTileId,neutralVillageNodeIds:state.expansion.cloth?.villages.filter(v=>!state.expansion?.fogTiles?.[v.tileId]).map(v=>v.nodeId),turnCount:state.turnCount}:undefined;
}
export function pirateVictims(state:GameState,tileId:string,playerId:string){
 if(!state.expansion)return [];
 const owners=new Set(Object.values(state.expansion.ships).filter(ship=>state.world.connections[ship.connectionId]?.adjacentTileIds.includes(tileId)).map(ship=>ship.ownerId));
 return state.players.filter(p=>p.id!==playerId&&owners.has(p.id)&&countCards(p.resources)>0);
}
export function homeIslandId(state:GameState){
 const geo=analyzeMaritimeGeography(state.world);
 return geo.islandByTile[state.expansion?.homeTileId??ISLAND_CROSSING.mainIslandTileIds[0]!];
}
function isMainIslandNode(state:GameState,nodeId:string){
 const geo=analyzeMaritimeGeography(state.world),home=homeIslandId(state);
 return !!home&&!!state.world.nodes[nodeId]?.adjacentTileIds.some(id=>geo.islandByTile[id]===home);
}
export function createPorts(world: WorldGraph, seed: number,maritime=false,concealed:ReadonlySet<string>=new Set()): Port[] {
  const geography=maritime?analyzeMaritimeGeography(world):undefined;
  const coast = Object.values(world.connections).filter(connection => connection.kind === 'perimeter' && !connection.adjacentTileIds.some(id=>concealed.has(id)) && (maritime?geography!.connectionTypes[connection.id]==='coast':connection.adjacentTileIds.length === 1))
    .sort((a, b) => {
      const point = (id: string) => world.nodes[id]!;
      const aa = point(a.fromNodeId), ab = point(a.toNodeId), ba = point(b.fromNodeId), bb = point(b.toNodeId);
      return Math.atan2((aa.y + ab.y) / 2, (aa.x + ab.x) / 2) - Math.atan2((ba.y + bb.y) / 2, (ba.x + bb.x) / 2);
    });
  const types: Omit<Port, 'id' | 'connectionId'>[] = [
    ...Array.from({ length: RULESET.ports.generic }, () => ({ ratio: RULESET.ports.genericRatio as 2 | 3 })),
    ...RESOURCE_IDS.flatMap(resourceId => Array.from({ length: RULESET.ports.resourceSpecific[resourceId] ?? 0 }, () => ({ ratio: RULESET.ports.specificRatio as 2 | 3, resourceId }))),
  ];
  if (types.length > coast.length) throw new Error('The world does not have enough coastline for its ports.');
  const random = seededRandom(seed ^ 0x4354414e);
  for (let index = types.length - 1; index > 0; index--) { const swap = Math.floor(random() * (index + 1)); [types[index], types[swap]] = [types[swap]!, types[index]!]; }
  return types.map((port, index) => ({ id: `port:${index}`, connectionId: coast[Math.floor((index + .5) * coast.length / types.length)]!.id, ...port }));
}
function createDevelopmentDeck(seed: number): DevelopmentCardType[] {
  const cards = Object.entries(RULESET.developmentCards).flatMap(([type, count]) => Array.from({ length: count }, () => type as DevelopmentCardType));
  const random = seededRandom(seed ^ 0x44455643);
  for (let index = cards.length - 1; index > 0; index--) { const swap = Math.floor(random() * (index + 1)); [cards[index], cards[swap]] = [cards[swap]!, cards[index]!]; }
  return cards;
}
function violatesSettlementSpacing(state: GameState, nodeId: string) {
  const minimum = RULESET.world.minimumSettlementGraphDistance;
  if (minimum <= 1) return false;
  const queue: [string, number][] = [[nodeId, 0]], visited = new Set([nodeId]);
  while (queue.length) {
    const [current, distance] = queue.shift()!;
    if (distance >= minimum - 1) continue;
    for (const connection of adjacentConnections(state.world, current).filter(edge => edge.kind === 'perimeter')) {
      const next = otherNode(connection, current);
      if (visited.has(next)) continue;
      if (state.structures[next]) return true;
      visited.add(next); queue.push([next, distance + 1]);
    }
  }
  return false;
}

export function createGame(options: { seed?: number; radius?: number; startingPlayerIndex?: number; preview?: boolean; ruleset?:'classic'|'seafarers';seafarersModules?:Partial<SeafarersModules>;seafarersPreset?:SeafarersPreset;wonderBalance?:Partial<WonderBalance>; worldClock?:Partial<WorldClockConfig>; players?: { name: string; color?: string; controller: Controller; strategy?: string }[] } = {}): GameState {
  const seed = options.seed ?? 1;
  const definitions = options.players ?? [{ name: 'You', controller: 'human' as const }, { name: 'Rowan', controller: 'ai' as const }, { name: 'Ash', controller: 'ai' as const }, { name: 'Oak', controller: 'ai' as const }];
  if (!options.preview && (definitions.length < 3 || definitions.length > 4)) throw new Error('Classic Catan requires three or four players.');
  const seafarers=options.ruleset==='seafarers';
  const islandLayout=seafarers?createSeafarersWorldGeneration(seed):undefined;
  const generation = islandLayout?islandLayout.generation:options.preview ? { terrainCounts: { forest: 4, farmland: 4, mountain: 3, clay: 3, pasture: 4, lake: 1, desert: 1 }, productivityWeights: RULESET.generation.productivityWeights } : RULESET.generation;
  const modules=options.seafarersPreset?seafarersPresetModules(options.seafarersPreset,options.seafarersModules):resolveSeafarersModules(options.seafarersModules);
  const world = generateWorld(seed, seafarers?ISLAND_CROSSING.radius:options.radius ?? RULESET.world.defaultRadius, generation);
  if(seafarers)world.oceanTiles=true;
  if(islandLayout&&modules.gold){
    for(const id of [islandLayout.pirateIslandTileIds[0],islandLayout.fogLandTileIds[0]]){
      if(!id||modules.cloth&&islandLayout.fogLandTileIds.includes(id))continue;const tile=world.tiles[id];if(tile&&tile.numberToken!==undefined){tile.goldField=true;tile.terrainId='pasture';tile.deposits=[];}
    }
  }
  const fogTiles:Record<string,HexTile>={};
  let pirateFortressNodeId:string|undefined,pirateTileId:string|undefined;
  if(islandLayout){
    const pirateLand=new Set(islandLayout.pirateIslandTileIds),fogLand=new Set(islandLayout.fogLandTileIds),home=new Set(islandLayout.homeTileIds);
    const adjacent=(a:HexTile,b:HexTile)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r))<=1;
    const tiles=Object.values(world.tiles);
    const pirateCoast=Object.values(world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.some(id=>pirateLand.has(id))&&n.adjacentTileIds.some(id=>world.tiles[id]?.terrainId==='lake'));
    pirateFortressNodeId=pirateCoast.sort((a,b)=>a.id.localeCompare(b.id))[0]?.id;
    pirateTileId=tiles.find(t=>t.terrainId==='lake'&&tiles.some(p=>pirateLand.has(p.id)&&adjacent(p,t)))?.id;
    for(const tile of tiles){
      if(home.has(tile.id)||pirateLand.has(tile.id)||tiles.some(t=>(home.has(t.id)||pirateLand.has(t.id))&&adjacent(t,tile)))continue;
      if(!fogLand.has(tile.id)&&!tiles.some(t=>fogLand.has(t.id)&&adjacent(t,tile)))continue;
      if(!modules.exploration)continue;
      fogTiles[tile.id]=structuredClone(tile);
      world.tiles[tile.id]={id:tile.id,q:tile.q,r:tile.r,terrainId:'lake',deposits:[]};
    }
    refreshFogWorld(world);
  }
  const players: Player[] = definitions.map((definition, index) => ({ id: `p${index + 1}`, name: definition.name, color: definition.color ?? colors[index % colors.length]!, controller: definition.controller, strategy: definition.strategy ?? 'balanced', resources: emptyInventory(), victoryPoints: 0, developmentCards: [], knightsPlayed: 0 }));
  const robberTileId = Object.values(world.tiles).find(tile => tile.terrainId === 'desert')?.id ?? Object.values(world.tiles)[0]?.id;
  if (!robberTileId || (!seafarers&&!options.preview && world.radius !== 2)) throw new Error('Classic Catan needs a radius-2 island with one desert tile.');
  const startingPlayerIndex = ((options.startingPlayerIndex ?? 0) % players.length + players.length) % players.length;
  const clockwise = players.map((_, index) => (startingPlayerIndex + index) % players.length);
  const setupOrder = Array.from({ length: RULESET.mechanics.setupSettlementsPerPlayer }, (_, round) => round % 2 ? [...clockwise].reverse() : clockwise).flat();
  const initial:GameState={
    formatVersion: GAME_STATE_FORMAT_VERSION, ...(seafarers?{wonderBalance:resolveWonderBalance(options.wonderBalance??(options.seafarersPreset==='wonders'?{}:INTEGRATED_WONDER_BALANCE))}:{}), seed, rulesetId: seafarers?'hexland-seafarers':RULESET.id, rulesetVersion: seafarers?SEAFARERS_WORLD.id:RULESET.version, world, players,worldClock:createWorldClock(options.worldClock),
    ...(seafarers?{expansion:{id:SEAFARERS_WORLD.id,modules,...(options.seafarersPreset?{preset:options.seafarersPreset}:{}),fogTiles,pirateIslandTileIds:islandLayout!.pirateIslandTileIds,pirateFortressNodeId:modules.pirate?pirateFortressNodeId:undefined,wonders:modules.wonders?{}:undefined,homeTileId:islandLayout!.homeTileIds[0]!,ships:{},pirateTileId:modules.pirate?(pirateTileId??Object.values(world.tiles).find(t=>t.terrainId==='lake')!.id):'',awardedIslands:{}}}:{}),
    structures: {}, roads: {}, bank: fullBank(), ports: options.preview ? [] : createPorts(world, seed,seafarers,new Set(Object.keys(fogTiles))), robberTileId, developmentDeck: createDevelopmentDeck(seed),
    events: [], commandLog: [], actionCounts: Object.fromEntries(players.map(player => [player.id, 0])), round: 1, turnCount: 0,
    activePlayerIndex: startingPlayerIndex, startingPlayerIndex, phase: 'setup', turnStep: 'awaitRoll', pendingDiscards: {},
    robberResumeStep: 'awaitRoll', freeRoadsRemaining: 0, devCardBoughtThisTurn: false, devCardPlayedThisTurn: false, longestRoadLengths: {},
    setupOrder, setupIndex: 0, history: ['Place your first settlement.'], randomState: seed >>> 0,
  };
  if(options.seafarersPreset==='pirate'&&initial.expansion){
    // The patrol fleet replaces the ordinary stationary pirate in this scenario.
    initial.expansion.pirateTileId='';
    initial.naval=createNavalScenario(initial);
    if(players.length===3)initial.developmentDeck=initial.developmentDeck.filter(c=>c!=='victoryPoint');
  }
  if(initial.expansion&&modules.neutralVillages)initial.expansion.cloth=createClothState(initial,islandLayout!.fogLandTileIds);
  return initial;
}

function refreshFogWorld(world:WorldGraph){
  for(const node of Object.values(world.nodes))node.buildable=node.adjacentTileIds.some(id=>world.tiles[id]?.terrainId!=='lake');
  for(const edge of Object.values(world.connections))edge.buildable=edge.kind==='perimeter'
    ?edge.adjacentTileIds.some(id=>world.tiles[id]?.terrainId!=='lake')
    :edge.adjacentTileIds.every(id=>world.tiles[id]?.terrainId!=='lake');
  world.elevation=generateElevation(world,world.elevation?.config);
}
function revealRouteFog(state:GameState,connectionId:string,playerId:string){
  const fog=state.expansion?.fogTiles,edge=state.world.connections[connectionId];if(!fog||!edge)return;
  const ids=[...new Set([edge.fromNodeId,edge.toNodeId].flatMap(id=>state.world.nodes[id]?.adjacentTileIds??[]))].filter(id=>!!fog[id]).sort();
  if(!ids.length)return;
  const previousWorld=state.world;
  state.world={...previousWorld,tiles:{...previousWorld.tiles},nodes:{...previousWorld.nodes},connections:{...previousWorld.connections}};
  for(const id of ids){
    const tile=fog[id]!;state.world.tiles[id]=tile;delete fog[id];
    const resource=tile.deposits[0]?.resourceId,player=state.players.find(p=>p.id===playerId)!;
    if(tile.goldField)queueGold(state,playerId,1,id);
    const resources:Partial<Record<ResourceId,number>>={};
    if(resource&&state.bank[resource]>0){player.resources[resource]++;state.bank[resource]--;resources[resource]=1;}
    emitGameEvent(state,{type:'TerritoryDiscovered',playerId,targetId:id,resources});
  }
  // Preserve unaffected topology objects and elevation values across discovery.
  const revealed=new Set(ids);
  for(const [id,node] of Object.entries(state.world.nodes))if(node.adjacentTileIds.some(t=>revealed.has(t))){
   state.world.nodes[id]={...node,buildable:node.adjacentTileIds.some(t=>state.world.tiles[t]?.terrainId!=='lake')};
  }
  for(const [id,edge] of Object.entries(state.world.connections))if(edge.adjacentTileIds.some(t=>revealed.has(t))){
   state.world.connections[id]={...edge,buildable:edge.kind==='perimeter'
    ?edge.adjacentTileIds.some(t=>state.world.tiles[t]?.terrainId!=='lake')
    :edge.adjacentTileIds.every(t=>state.world.tiles[t]?.terrainId!=='lake')};
  }
  if(previousWorld.elevation)state.world.elevation=updateWorldElevation(state.world,previousWorld.elevation,ids);
  else state.world.elevation=generateElevation(state.world);
}
export function wonderRequirement(state:GameState,playerId:string,requirement:typeof WONDERS_SCENARIO.wonders[number]['requirement']){
  const buildings=Object.values(state.structures).filter(s=>s.ownerId===playerId);
  switch(requirement){
    case 'port':return state.ports.some(p=>{const e=state.world.connections[p.connectionId];return e&&[e.fromNodeId,e.toNodeId].some(id=>state.structures[id]?.ownerId===playerId);});
    case 'cities':return buildings.some(s=>s.level===2);
    case 'settlements':return buildings.length>=3;
    case 'ships':return Object.values(state.expansion?.ships??{}).filter(s=>s.ownerId===playerId).length>=3;
    case 'roads':return Object.values(state.roads).filter(s=>s.ownerId===playerId).length>=5;
  }
}
export function wonderCost(state:GameState,level:number):Partial<Record<ResourceId,number>>{
 const multiplier=resolveWonderBalance(state.wonderBalance).stageMultipliers[level]??1;
 return Object.fromEntries(Object.entries(WONDERS_SCENARIO.levelCost).map(([id,n])=>[id,n*multiplier]));
}
export function wonderBuildReason(state:GameState,playerId:string,id:string,checkAffordability=true){
  const wonder=WONDERS_SCENARIO.wonders.find(w=>w.id===id),wonders=state.expansion?.wonders;
  if(!wonder||!wonders)return 'Wonders are unavailable.';
  const existing=wonders[id];
  if(existing&&existing.ownerId!==playerId)return 'Another player has claimed this wonder.';
  if(existing?.level===WONDERS_SCENARIO.levels)return 'This wonder is complete.';
  if(Object.entries(wonders).some(([key,w])=>key!==id&&w.ownerId===playerId))return 'You may build only one wonder.';
  if(!existing&&!wonderRequirement(state,playerId,wonder.requirement))return 'The wonder requirement is not met.';
  const player=state.players.find(p=>p.id===playerId);
  if(checkAffordability&&(!player||!canPay(player,wonderCost(state,existing?.level??0))))return 'Insufficient resources for the next wonder stage.';
}
export const GOLD_RESOURCES:readonly ResourceId[]=['wood','brick','ore','wheat','wool'];
function queueGold(state:GameState,playerId:string,amount:number,tileId:string){
  if(!GOLD_RESOURCES.some(r=>state.bank[r]>0))return;
  state.pendingGold??={};state.pendingGold[playerId]=(state.pendingGold[playerId]??0)+amount;
  state.goldSources??={};(state.goldSources[playerId]??=[]).push(...Array<string>(amount).fill(tileId));
  state.goldResumeStep='actions';state.turnStep='chooseGold';
}
function canPay(player: Player, cost: Partial<Record<ResourceId, number>>) { return Object.entries(cost).every(([resource, quantity]) => player.resources[resource as ResourceId] >= (quantity ?? 0)); }
function pay(player: Player, cost: Partial<Record<ResourceId, number>>) { for (const [resource, quantity] of Object.entries(cost)) player.resources[resource as ResourceId] -= quantity ?? 0; }
function transferToBank(state: GameState, cost: Partial<Record<ResourceId, number>>) { for (const [resource, quantity] of Object.entries(cost)) state.bank[resource as ResourceId] = Math.min(RULESET.economy.resourceCardsPerType, state.bank[resource as ResourceId] + (quantity ?? 0)); }
function ownsRoadNetworkAt(state: GameState, playerId: string, nodeId: string) {
  if (state.structures[nodeId]?.ownerId === playerId) return true;
  return adjacentConnections(state.world, nodeId).some(connection => state.roads[connection.id]?.ownerId === playerId);
}
function roadCanExtendAt(state: GameState, playerId: string, nodeId: string) {
  const structure = state.structures[nodeId];
  return !RULESET.mechanics.opponentSettlementBlocksRoad || structure?.ownerId === playerId || !structure;
}
function roadConnected(state: GameState, playerId: string, connectionId: string) {
  const connection = state.world.connections[connectionId]!;
  return (ownsRoadNetworkAt(state, playerId, connection.fromNodeId) && roadCanExtendAt(state, playerId, connection.fromNodeId)) ||
    (ownsRoadNetworkAt(state, playerId, connection.toNodeId) && roadCanExtendAt(state, playerId, connection.toNodeId));
}
function structuresAndPieces(state: GameState, playerId: string, level?: 1 | 2) { return Object.values(state.structures).filter(structure => structure.ownerId === playerId && (level === undefined || structure.level === level)).length; }
function roadsOwned(state: GameState, playerId: string) { return Object.values(state.roads).filter(road => road.ownerId === playerId).length; }
function portTradeRatio(state: GameState, playerId: string, resource: ResourceId) {
  let ratio = RULESET.economy.bankTradeRatio;
  for (const port of state.ports) {
    if (port.resourceId && port.resourceId !== resource) continue;
    const connection = state.world.connections[port.connectionId]!;
    if ([connection.fromNodeId, connection.toNodeId].some(nodeId => state.structures[nodeId]?.ownerId === playerId)) ratio = Math.min(ratio, port.ratio);
  }
  return ratio;
}
export function bankTradeRatioForPlayer(state: GameState, playerId: string, resource: ResourceId) { return portTradeRatio(state, playerId, resource); }
export function robberVictimsForTile(state: GameState, playerId: string, tileId: string) {
  const tile = state.world.tiles[tileId];
  if (!tile) return [] as Player[];
  const ownerIds = new Set<string>();
  for (const structure of Object.values(state.structures)) if (structure.ownerId !== playerId && state.world.nodes[structure.nodeId]?.adjacentTileIds.includes(tileId)) ownerIds.add(structure.ownerId);
  return state.players.filter(player => ownerIds.has(player.id) && RESOURCE_IDS.some(resource => player.resources[resource] > 0));
}
function countCards(cards: TradeBundle) { return Object.values(cards).reduce((total, value) => total + (value ?? 0), 0); }
function validTradeBundles(give:TradeBundle,receive:TradeBundle){
 const valid=(bundle:TradeBundle)=>!!bundle&&Object.entries(bundle).every(([id,n])=>isResource(id)&&Number.isSafeInteger(n)&&n!>=0&&n!<=RULESET.economy.resourceCardsPerType)&&countCards(bundle)>0;
 return valid(give)&&valid(receive)&&!RESOURCE_IDS.some(id=>(give[id]??0)>0&&(receive[id]??0)>0);
}
function legal(state: GameState, command: GameCommand, checkAffordability = true): string | undefined {
  if (!command || typeof command !== 'object') return 'Unknown command.';
  if (state.phase === 'finished') return 'This game has ended.';
  if(state.pendingTrade){
   const offer=state.pendingTrade;
   if(command.type==='cancelTrade'&&command.playerId===activePlayer(state).id)return;
   if(command.playerId!==offer.to)return 'Wait for the trade response.';
   if(command.type==='respondTrade'){
    if(command.response==='reject')return;
    if(command.response!=='accept')return 'Invalid trade response.';
    const from=state.players.find(p=>p.id===offer.from),to=state.players.find(p=>p.id===offer.to);
    if(!from||!to||!canPay(from,offer.give)||!canPay(to,offer.receive))return 'A player no longer has the offered resources.';
    return;
   }
   if(command.type==='counterTrade'){
    const from=state.players.find(p=>p.id===offer.to),to=state.players.find(p=>p.id===offer.from);
    if(!validTradeBundles(command.give,command.receive)||!from||!to||!canPay(from,command.give))return 'Invalid counteroffer or insufficient resources.';
    return;
   }
   return 'Respond to the pending trade first.';
  }
  if(command.type==='respondTrade'||command.type==='counterTrade'||command.type==='cancelTrade')return 'There is no pending trade.';
  if(command.type==='fleetChooseResource'){
   if(state.turnStep!=='chooseFleetResource'||state.pendingFleetChoices?.[0]!==command.playerId)return 'No fleet resource choice is pending for this player.';
   if(!isResource(command.resource)||state.bank[command.resource]<=0)return 'Choose an available resource.';
   return;
  }
  if(command.type==='chooseGold'){
    if(state.turnStep!=='chooseGold'||!state.pendingGold?.[command.playerId])return 'No gold-field choice is pending.';
    if(!GOLD_RESOURCES.includes(command.resource)||state.bank[command.resource]<=0)return 'Choose an available resource.';
    return;
  }
  if (command.type === 'discardResources') {
    const required = state.pendingDiscards[command.playerId];
    const player = state.players.find(item => item.id === command.playerId);
    if (state.phase !== 'playing' || state.turnStep !== 'discard' || required === undefined || !player) return 'That player does not need to discard now.';
    if (!Object.entries(command.resources).every(([resource, amount]) => isResource(resource) && Number.isInteger(amount) && (amount ?? 0) >= 0 && player.resources[resource] >= (amount ?? 0))) return 'Choose resources you actually hold.';
    if (countCards(command.resources) !== required) return `Discard exactly ${required} resource cards.`;
    return;
  }
  const player = activePlayer(state);
  if (command.playerId !== player.id) return 'It is not this player’s turn.';
  const modules=state.expansion?.modules;
  if((command.type==='buildShip'||command.type==='moveShip')&&modules?.maritime===false)return 'Maritime construction is disabled.';
  if(command.type==='moveShip'&&modules?.shipRelocation===false)return 'Ship relocation is disabled.';
  if(command.type==='movePirate'&&modules?.pirate===false)return 'The pirate is disabled.';
  if (state.phase === 'setup') {
    if (command.type === 'buildSettlement') {
      if (state.pendingSetupSettlementNodeId) return 'Place the road beside your new settlement first.';
      if (!validNode(state, command.nodeId)) return 'That location cannot hold a settlement.';
      if(fortressAt(state,command.nodeId))return 'A pirate fortress occupies this location.';
    if(state.naval&&state.world.nodes[command.nodeId]?.adjacentTileIds.some(id=>state.expansion?.pirateIslandTileIds?.includes(id)))return 'Reclaim pirate island settlements through their fortresses.';
      if(visibleClothVillage(state,command.nodeId))return 'A neutral village occupies this location.';
      if(state.expansion&&!isMainIslandNode(state,command.nodeId))return 'Start on the main island.';
      if (state.structures[command.nodeId]) return 'That location is occupied.';
      if (violatesSettlementSpacing(state, command.nodeId)) return 'Settlements must be at least two geographic connections apart.';
      if (structuresAndPieces(state, player.id, 1) >= RULESET.pieces.settlements) return 'You have no settlements left to place.';
      return;
    }
    if(command.type==='buildShip'){
      const sea=maritimeState(state);if(!sea)return 'Ships are only available in Seafarers.';
      const edge=state.world.connections[command.connectionId],reason=shipPlacementReason(sea,player.id,command.connectionId);
      if(!state.pendingSetupSettlementNodeId||!edge||![edge.fromNodeId,edge.toNodeId].includes(state.pendingSetupSettlementNodeId))return 'Place the ship beside your new settlement.';
      return reason;
    }
    if (command.type === 'buildRoad') {
      if (!state.pendingSetupSettlementNodeId) return 'Place a settlement before its road.';
      if (!validConnection(state, command.connectionId)) return 'That connection cannot hold a road.';
      const connection = state.world.connections[command.connectionId]!;
      if (state.roads[connection.id]||state.expansion?.ships[connection.id]) return 'A route already occupies that connection.';
      if (connection.fromNodeId !== state.pendingSetupSettlementNodeId && connection.toNodeId !== state.pendingSetupSettlementNodeId) return 'Choose a road beside your new settlement.';
      if (roadsOwned(state, player.id) >= RULESET.pieces.roads) return 'You have no roads left to place.';
      return;
    }
    return 'Only free settlement and road placements are available during setup.';
  }
  if (command.type === 'rollDice') return state.turnStep === 'awaitRoll' ? undefined : 'You cannot roll now.';
  if (command.type === 'moveRobber') {
    if (state.turnStep !== 'moveRobber') return 'Move the robber only when required.';
    if (!state.world.tiles[command.tileId] || command.tileId === state.robberTileId) return 'Move the robber to a different hex.';
    if(state.expansion&&state.world.tiles[command.tileId]?.terrainId==='lake')return 'Move the robber to land or choose the pirate.';
    const victims = robberVictimsForTile(state, player.id, command.tileId);
    if (victims.length && (!command.stealFromPlayerId || !victims.some(victim => victim.id === command.stealFromPlayerId))) return 'Choose an opponent with a settlement beside that hex.';
    if (!victims.length && command.stealFromPlayerId) return 'There is no eligible opponent to rob on that hex.';
    return;
  }
  if(command.type==='movePirate'){
    if(!state.expansion||state.turnStep!=='moveRobber')return 'You cannot move the pirate now.';
    if(state.world.tiles[command.tileId]?.terrainId!=='lake'||state.expansion.fogTiles?.[command.tileId]||command.tileId===state.expansion.pirateTileId)return 'Choose a different known sea hex.';
    const victims=pirateVictims(state,command.tileId,player.id);
    if(victims.length&&!victims.some(p=>p.id===command.stealFromPlayerId)||!victims.length&&command.stealFromPlayerId)return 'Choose an eligible pirate victim.';
    return;
  }
  // Explore from a known edge that reaches an unexplored vertex. An edge
  // bordering an unknown hex could become inland after discovery, stranding a
  // ship on land. This rule depends only on visibility, never hidden terrain.
  if(state.expansion?.fogTiles&&(command.type==='buildRoad'||command.type==='buildShip'||command.type==='moveShip')){
    const edge=state.world.connections[command.connectionId];
    if(edge?.adjacentTileIds.some(id=>!!state.expansion?.fogTiles?.[id]))return 'Explore from an adjacent known edge first.';
  }
  const knightBeforeRoll = command.type === 'playDevelopmentCard' && state.turnStep === 'awaitRoll' && player.developmentCards.some(card => card.id === command.cardId && card.type === 'knight' && !card.played);
  const preRollActionsAllowed = !RULESET.mechanics.rollBeforeBuilding && state.turnStep === 'awaitRoll';
  if(command.type==='fleetSteal'){
   if(!state.naval||state.turnStep!=='chooseFleetVictim')return 'No fleet theft is pending.';
   if(command.victimId&&!state.players.some(p=>p.id===command.victimId&&p.id!==player.id&&countCards(p.resources)>0))return 'Choose an opponent with resources.';
   return;
  }
  if (state.turnStep !== 'actions' && !knightBeforeRoll && !preRollActionsAllowed) return state.turnStep === 'discard' ? 'Discard the required cards first.' : state.turnStep === 'moveRobber' ? 'Move the robber first.' : 'Roll the dice before building.';
  if(command.type==='offerTrade'){
   if(state.turnStep!=='actions'||command.toPlayerId===player.id||!state.players.some(p=>p.id===command.toPlayerId))return 'Choose another player during your action phase.';
   if(!validTradeBundles(command.give,command.receive)||!canPay(player,command.give))return 'Invalid offer or insufficient resources.';
   return;
  }
  if(command.type==='convertShip'){
   if(!state.naval)return 'Warships are unavailable.';
   const card=player.developmentCards.find(c=>c.id===command.cardId);
   if(!card||!navalCardEligible(state,card)||state.devCardPlayedThisTurn)return 'Use an eligible development card to convert a ship.';
   if(!convertibleShipIds(state,player.id).includes(command.connectionId))return 'Choose the normal ship closest to your starting network.';
   return;
  }
  if(command.type==='attackFortress')return navalAttackReason(state,player.id);
  if (command.type === 'endTurn') return state.naval&&!navalAttackReason(state,player.id)?'Resolve your fortress encounter before ending the turn.':undefined;
  if(command.type==='buildWonder')return wonderBuildReason(state,player.id,command.wonderId,checkAffordability);
  if(command.type==='buildShip'){
    const sea=maritimeState(state);if(!sea)return 'Ships are only available in Seafarers.';
    const reason=shipPlacementReason(sea,player.id,command.connectionId);if(reason)return reason;
    if(Object.values(sea.ships).filter(s=>s.ownerId===player.id).length>=15)return 'You have no ships left.';
    if(checkAffordability&&!canPay(player,ISLAND_CROSSING.shipCost))return 'You need one wood and one wool for a ship.';
    return;
  }
  if(command.type==='moveShip'){
    const sea=maritimeState(state);if(!sea)return 'Ships are only available in Seafarers.';
    if(state.expansion?.movedShipTurn===state.turnCount)return 'You may move only one ship per turn.';
    const reason=shipMovementReason(sea,player.id,command.fromConnectionId);if(reason)return reason;
    if(command.fromConnectionId===command.connectionId)return 'Choose a different edge.';
    const remaining={...sea.ships};delete remaining[command.fromConnectionId];
    return shipPlacementReason({...sea,ships:remaining},player.id,command.connectionId);
  }
  if (command.type === 'buildRoad') {
    if (!validConnection(state, command.connectionId)) return 'That connection cannot hold a road.';
    if (state.roads[command.connectionId]||state.expansion?.ships[command.connectionId]) return 'A route already occupies that connection.';
    if (!roadConnected(state, player.id, command.connectionId)) return 'Connect the road to your network; an opponent settlement blocks it.';
    if (roadsOwned(state, player.id) >= RULESET.pieces.roads) return 'You have no roads left to place.';
    const free = state.freeRoadsRemaining > 0;
    if (!free && checkAffordability && !canPay(player, RULESET.construction.road)) return 'You need one wood and one brick for a road.';
    return;
  }
  if (command.type === 'buildSettlement') {
    if (!validNode(state, command.nodeId)) return 'That location cannot hold a settlement.';
    if(fortressAt(state,command.nodeId))return 'A pirate fortress occupies this location.';
    if(state.naval&&state.world.nodes[command.nodeId]?.adjacentTileIds.some(id=>state.expansion?.pirateIslandTileIds?.includes(id)))return 'Reclaim pirate island settlements through their fortresses.';
      if(visibleClothVillage(state,command.nodeId))return 'A neutral village occupies this location.';
    if (state.structures[command.nodeId]) return 'That location is occupied.';
    if (violatesSettlementSpacing(state, command.nodeId)) return 'Settlements must be at least two geographic connections apart.';
    if (RULESET.mechanics.settlementsRequireOwnedRoad && ![...Object.values(state.roads),...Object.values(state.expansion?.ships??{})].some(road => road.ownerId === player.id && (() => { const connection = state.world.connections[road.connectionId]; return connection && (connection.fromNodeId === command.nodeId || connection.toNodeId === command.nodeId); })())) return 'Build beside one of your roads or ships.';
    if (structuresAndPieces(state, player.id, 1) >= RULESET.pieces.settlements) return 'You have no settlements left to place.';
    if (checkAffordability && !canPay(player, RULESET.construction.settlement)) return 'You need one wood, brick, wheat, and wool for a settlement.';
    return;
  }
  if (command.type === 'upgrade') {
    const structure = state.structures[command.nodeId];
    if (!structure || structure.ownerId !== player.id || structure.level !== 1) return 'Choose one of your settlements.';
    if (structuresAndPieces(state, player.id, 2) >= RULESET.pieces.cities) return 'You have no cities left to place.';
    if (checkAffordability && !canPay(player, RULESET.construction.city)) return 'You need three ore and two wheat for a city.';
    return;
  }
  if (command.type === 'bankTrade') {
    const amount = command.amount ?? 1, ratio = isResource(command.give) ? portTradeRatio(state, player.id, command.give) : RULESET.economy.bankTradeRatio;
    if (!isResource(command.give) || !isResource(command.receive) || command.give === command.receive) return 'Choose two different resources.';
    if (!Number.isInteger(amount) || amount < 1) return 'Choose a positive trade quantity.';
    const available = player.resources[command.give], needed = ratio * amount;
    if (available < needed) return `You need ${needed} ${command.give} for this bank trade.`;
    if (state.bank[command.receive] < amount) return `The bank does not have ${amount} ${command.receive} available.`;
    return;
  }
  if (command.type === 'buyDevelopmentCard') {
    if (!state.developmentDeck.length) return 'No development cards remain.';
    if (checkAffordability && !canPay(player, RULESET.construction.developmentCard)) return 'You need one ore, wheat, and wool for a development card.';
    return;
  }
  if (command.type === 'playDevelopmentCard') {
    const card = player.developmentCards.find(item => item.id === command.cardId && !item.played);
    if (!card) return 'That development card is not in your hand.';
    if(state.naval&&card.type==='knight')return 'In this scenario, use knights to convert ships.';
    if (card.type === 'victoryPoint') return 'Victory point cards are revealed automatically when they win the game.';
    if (!RULESET.mechanics.developmentCardMayBePlayedSameTurn && card.boughtTurn === state.turnCount) return 'You cannot play a development card on the turn you bought it.';
    if (RULESET.mechanics.oneActionDevelopmentCardPerTurn && state.devCardPlayedThisTurn) return 'You have already played a development card this turn.';
    if (card.type === 'knight') {
      if (state.turnStep !== 'awaitRoll' && state.turnStep !== 'actions') return 'Resolve the current roll before playing a knight.';
      if (state.turnStep === 'awaitRoll' && !RULESET.mechanics.knightMayBePlayedBeforeRoll) return 'Roll the dice before playing a knight.';
      return;
    }
    if (state.turnStep !== 'actions') return 'Roll the dice before playing this card.';
    if (card.type === 'yearOfPlenty') {
      if (!command.resources || command.resources.some(resource => !isResource(resource))) return 'Choose two valid resources.';
      const requested = command.resources.reduce((totals, resource) => { totals[resource] = (totals[resource] ?? 0) + 1; return totals; }, {} as TradeBundle);
      if (Object.entries(requested).some(([resource, amount]) => state.bank[resource as ResourceId] < (amount ?? 0))) return 'The bank does not have those resources.';
    }
    if (card.type === 'monopoly' && !isResource(command.resource)) return 'Choose a resource to collect.';
    if (card.type === 'roadBuilding') {
      if(command.routes&&command.roadConnectionIds)return 'Choose one set of route locations.';
      const routes=command.routes??command.roadConnectionIds?.map(connectionId=>({kind:'road' as const,connectionId}));
      if (!routes || routes.length < 1 || routes.length > 2) return 'Choose one or two route locations.';
      let projected = {...structuredClone({...state,world:undefined}),world:state.world} as GameState;
      for (const {connectionId,kind} of routes) {
        if(kind!=='road'&&kind!=='ship')return 'Choose a road or ship.';
        const reason = legal(projected, { type: kind==='road'?'buildRoad':'buildShip', playerId: player.id, connectionId }, false);
        if (reason) return `Road Building: ${reason}`;
        if(kind==='road')projected.roads[connectionId] = { id: `preview:${connectionId}`, connectionId, ownerId: player.id };
        else projected.expansion!.ships[connectionId]={connectionId,ownerId:player.id,builtTurn:state.turnCount};
      }
    }
    return;
  }
  return 'Unknown command.';
}

export function commandRejectionReason(state: GameState, command: GameCommand) { return legal(state, command); }
export function constructionSiteReason(state: GameState, command: Extract<GameCommand, { type: 'buildRoad' | 'buildShip' | 'buildSettlement' | 'upgrade' }>) { return legal(state, command, false); }

export function describeGameEvent(state: GameState, event: GameEvent) {
  const name = state.players.find(player => player.id === event.playerId)?.name ?? 'A player';
  const bundle = (resources?: Partial<Record<ResourceId, number>>) => Object.entries(resources ?? {}).filter(([, amount]) => amount).map(([resource, amount]) => `${amount} ${resource}`).join(', ');
  switch (event.type) {
    case 'GameStarted': return 'Setup complete. Roll the dice to start your turn.';
    case 'RoadConstructed': return event.resources ? `${name} built a road and spent ${bundle(Object.fromEntries(Object.entries(event.resources).map(([resource, amount]) => [resource, -Math.abs(amount ?? 0)])))}.` : `${name} placed a setup road.`;
    case 'SettlementConstructed': return event.resources ? `${name} built a settlement and spent ${bundle(Object.fromEntries(Object.entries(event.resources).map(([resource, amount]) => [resource, -Math.abs(amount ?? 0)])))}.` : `${name} chose a settlement site.`;
    case 'SettlementUpgraded': return `${name} upgraded a settlement to a city.`;
    case 'StartingResourcesGranted': return `${name} received starting resources: ${bundle(event.resources)}.`;
    case 'DiceRolled': return `${name} rolled ${event.dice?.[0]} + ${event.dice?.[1]} = ${event.roll}.`;
    case 'ResourcesProduced': return `${name} gained ${bundle(event.resources)} from the roll.`;
    case 'ResourcesShortage': return `The bank could not supply all ${event.targetId} cards due; no one received that resource.`;
    case 'BankTradeCompleted': return `${name} traded at the bank: ${bundle(event.resources)}.`;
    case 'PlayerTradeCompleted': return `${name} traded with ${state.players.find(p=>p.id===event.otherPlayerId)?.name??'another player'}.`;
    case 'RobberMoved': return `${name} moved the robber.`;
    case 'TerritoryDiscovered': return `${name} explored new territory.`;
    case 'ClothTraded': return `${name} established cloth trade.`;
    case 'ClothProduced': return `${name} received cloth.`;
    case 'WonderBuilt': return `${name} built a wonder level.`;
    case 'PirateMoved': return `${name} moved the pirate.`;
    case 'FleetMoved': return 'The pirate fleet advanced.';
    case 'FleetResolved': return `${name} resolved a fleet encounter.`;
    case 'ShipConverted': return `${name} converted a ship to a warship.`;
    case 'FortressAttacked': return `${name} resolved a fortress encounter (roll ${event.roll}).`;
    case 'FortressConquered': return `${name} reclaimed a fortress.`;
    case 'ShipConstructed': return `${name} placed a ship.`;
    case 'ShipMoved': return `${name} moved a ship.`;
    case 'ResourceStolen': return event.cardType === 'monopoly' ? `${name} collected ${bundle(event.resources)} from ${state.players.find(player => player.id === event.otherPlayerId)?.name ?? 'opponents'} with Monopoly.` : `${name} stole a resource from ${state.players.find(player => player.id === event.otherPlayerId)?.name ?? 'an opponent'}.`;
    case 'ResourcesDiscarded': return `${name} discarded ${bundle(event.resources)}.`;
    case 'DevelopmentCardBought': return `${name} bought a development card.`;
    case 'DevelopmentCardPlayed': return `${name} played ${event.cardType === 'knight' ? 'a knight' : event.cardType === 'roadBuilding' ? 'road building' : event.cardType === 'yearOfPlenty' ? 'year of plenty' : 'monopoly'}.`;
    case 'LongestRoadChanged': return event.playerId ? `${name} now holds Longest Road.` : 'Longest Road is no longer held.';
    case 'LargestArmyChanged': return event.playerId ? `${name} now holds Largest Army.` : 'Largest Army is no longer held.';
    case 'TurnEnded': return `${name} ended the turn.`;
    case 'GameWon': return `${name} wins the game!`;
  }
}
export function emitGameEvent(state: GameState, event: Omit<GameEvent, 'sequence' | 'round'>) {
  const complete: GameEvent = { ...event, sequence: state.events.length, round: state.round };
  state.events.push(complete); state.history.unshift(describeGameEvent(state, complete));
}

function random(state: GameState) {
  state.randomState = (state.randomState + 0x6d2b79f5) >>> 0;
  let value = state.randomState;
  value = Math.imul(value ^ (value >>> 15), value | 1); value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}
function produceForRoll(state: GameState, roll: number) {
  const claims: { playerId: string; nodeId: string; tileId: string; resource: ResourceId; amount: number }[] = [];
  for (const structure of Object.values(state.structures)) {
    const node = state.world.nodes[structure.nodeId]!;
    for (const tileId of node.adjacentTileIds) {
      const tile = state.world.tiles[tileId]!;
      if (tile.numberToken !== roll || !state.naval&&RULESET.mechanics.robberBlocksProduction && tile.id === state.robberTileId) continue;
      if(tile.goldField){queueGold(state,structure.ownerId,structure.level,tileId);continue;}
      const deposit = tile.deposits[0];
      if (deposit) claims.push({ playerId: structure.ownerId, nodeId: structure.nodeId, tileId, resource: deposit.resourceId, amount: structure.level });
    }
  }
  for (const resource of RESOURCE_IDS) {
    const resourceClaims = claims.filter(claim => claim.resource === resource);
    const total = resourceClaims.reduce((sum, claim) => sum + claim.amount, 0);
    if (!total) continue;
    if (state.bank[resource] < total && RULESET.mechanics.bankShortageCancelsResourceType) { emitGameEvent(state, { type: 'ResourcesShortage', targetId: resource }); continue; }
    for (const claim of resourceClaims) {
      const amount = Math.min(claim.amount, state.bank[resource]);
      if (!amount) continue;
      const owner = state.players.find(player => player.id === claim.playerId)!;
      owner.resources[resource] += amount; state.bank[resource] -= amount;
      emitGameEvent(state, { type: 'ResourcesProduced', playerId: claim.playerId, targetId: claim.nodeId, sourceTileId: claim.tileId, resources: { [resource]: amount } });
    }
  }
  if(state.pendingGold&&!GOLD_RESOURCES.some(r=>state.bank[r]>0)){state.pendingGold={};delete state.goldResumeStep;state.turnStep='actions';}
}
function finishIfWon(state: GameState, playerId: string) {
  const player = state.players.find(item => item.id === playerId)!;
  const hiddenPoints = !state.naval&&RULESET.mechanics.victoryCardsAreHidden ? player.developmentCards.filter(card => card.type === 'victoryPoint' && !card.played).length : 0;
  const levels=Object.values(state.expansion?.wonders??{}),own=levels.find(w=>w.ownerId===playerId)?.level??0;
  const balance=resolveWonderBalance(state.wonderBalance);
  const wonderWin=(own>=WONDERS_SCENARIO.levels&&player.victoryPoints+hiddenPoints>=balance.completedVictoryPoints)||(balance.allowLeadVictory&&own>0&&player.victoryPoints+hiddenPoints>=balance.leadVictoryPoints&&levels.every(w=>w.ownerId===playerId||w.level<own));
  if(state.naval){
   if(state.naval.fortresses[playerId]?.remaining!==0||player.victoryPoints<10)return;
  }else if (!wonderWin&&player.victoryPoints + hiddenPoints < (state.expansion?ISLAND_CROSSING.requiredPoints:RULESET.victory.requiredPoints)) return;
  player.victoryPoints += hiddenPoints;
  for (const card of player.developmentCards) if (card.type === 'victoryPoint') card.played = true;
  state.phase = 'finished'; state.winnerId = playerId;
  emitGameEvent(state, { type: 'GameWon', playerId });
}
export function longestRoutePath(state:GameState,playerId:string){
 return longestMaritimeRoutePath(maritimeState(state)??{world:state.world,structures:state.structures,roads:state.roads,ships:{},pirateTileId:'',turnCount:state.turnCount},playerId);
}
function longestRoadFor(state: GameState, playerId: string) {
  const sea=maritimeState(state);if(sea)return longestMaritimeRoute(sea,playerId);
  const owned = Object.values(state.roads).filter(road => road.ownerId === playerId).map(road => state.world.connections[road.connectionId]!).filter(Boolean);
  let longest = 0;
  const walk = (nodeId: string, used: Set<string>): number => {
    if (used.size && state.structures[nodeId] && state.structures[nodeId]!.ownerId !== playerId) return used.size;
    let best = used.size;
    for (const connection of owned) {
      if (used.has(connection.id) || (connection.fromNodeId !== nodeId && connection.toNodeId !== nodeId)) continue;
      const next = otherNode(connection, nodeId), nextUsed = new Set(used); nextUsed.add(connection.id);
      best = Math.max(best, walk(next, nextUsed));
    }
    return best;
  };
  for (const connection of owned) longest = Math.max(longest, walk(connection.fromNodeId, new Set()), walk(connection.toNodeId, new Set()));
  return longest;
}
function recomputeAwards(state: GameState) {
  const previousRoad = state.longestRoadOwnerId, previousArmy = state.largestArmyOwnerId;
  const lengths = Object.fromEntries(state.players.map(player => [player.id, longestRoadFor(state, player.id)]));
  state.longestRoadLengths = lengths;
  const maxRoad = Math.max(0, ...Object.values(lengths)), roadLeaders = state.players.filter(player => lengths[player.id] === maxRoad && maxRoad >= RULESET.victory.longestRoadLength);
  state.longestRoadOwnerId = roadLeaders.length === 1 ? roadLeaders[0]!.id : roadLeaders.some(player => player.id === previousRoad) ? previousRoad : undefined;
  const maxArmy = Math.max(0, ...state.players.map(player => player.knightsPlayed)), armyLeaders = state.players.filter(player => player.knightsPlayed === maxArmy && maxArmy >= RULESET.victory.largestArmySize);
  state.largestArmyOwnerId = armyLeaders.length === 1 ? armyLeaders[0]!.id : armyLeaders.some(player => player.id === previousArmy) ? previousArmy : undefined;
  if(state.naval){state.longestRoadOwnerId=undefined;state.largestArmyOwnerId=undefined;}
  if (previousRoad !== state.longestRoadOwnerId) emitGameEvent(state, { type: 'LongestRoadChanged', playerId: state.longestRoadOwnerId });
  if (previousArmy !== state.largestArmyOwnerId) emitGameEvent(state, { type: 'LargestArmyChanged', playerId: state.largestArmyOwnerId });
  for (const player of state.players) {
    const sites = structuresAndPieces(state, player.id, 1) + structuresAndPieces(state, player.id, 2) * 2;
    const revealedCards = RULESET.mechanics.victoryCardsAreHidden ? 0 : player.developmentCards.filter(card => card.type === 'victoryPoint' && !card.played).length;
    let islandPoints=0;
    if(state.expansion){
      const geo=analyzeMaritimeGeography(state.world),home=homeIslandId(state);
      const visited=new Set<string>();
      for(const structure of Object.values(state.structures))if(structure.ownerId===player.id){
        for(const tile of state.world.nodes[structure.nodeId]!.adjacentTileIds){const island=geo.islandByTile[tile];if(island&&island!==home)visited.add(island);}
      }
      state.expansion.awardedIslands[player.id]=[...visited];islandPoints=state.expansion.modules?.overseasRewards===false?0:visited.size*ISLAND_CROSSING.overseasFirstSettlementPoints;
    }
    player.victoryPoints = sites + revealedCards + Math.floor((state.expansion?.cloth?.holdings[player.id]??0)/2) + islandPoints + (state.longestRoadOwnerId === player.id ? RULESET.victory.longestRoadPoints : 0) + (state.largestArmyOwnerId === player.id ? RULESET.victory.largestArmyPoints : 0);
  }
}
function resolveDiceOutcome(next:GameState,playerId:string,roll:number){
 if(roll===7){
  next.robberResumeStep='actions';
  if(RULESET.mechanics.discardHalfWhenSevenRolled)for(const owner of next.players){const total=countCards(owner.resources);if(total>RULESET.economy.robberDiscardThreshold)next.pendingDiscards[owner.id]=Math.floor(total/2);}
  next.turnStep=Object.keys(next.pendingDiscards).length?'discard':next.naval?'chooseFleetVictim':'moveRobber';
  if(next.turnStep==='chooseFleetVictim'&&!next.players.some(p=>p.id!==playerId&&countCards(p.resources)>0))next.turnStep='actions';
 }else{produceForRoll(next,roll);if(next.turnStep!=='chooseGold')next.turnStep='actions';}
}
function drawRobberTheft(state: GameState, playerId: string, victimId?: string, targetId=state.robberTileId) {
  if (!victimId) return;
  const victim = state.players.find(player => player.id === victimId)!;
  const cards = RESOURCE_IDS.flatMap(resource => Array.from({ length: victim.resources[resource] }, () => resource));
  if (!cards.length) return;
  const resource = cards[Math.floor(random(state) * cards.length)]!;
  victim.resources[resource]--; state.players.find(player => player.id === playerId)!.resources[resource]++;
  emitGameEvent(state, { type: 'ResourceStolen', playerId, otherPlayerId: victimId, targetId, resources: { [resource]: 1 } });
}

export function dispatch(state: GameState, command: GameCommand): CommandResult {
  const reason = legal(state, command);
  if (reason) return { ok: false, reason };
  const next = {...structuredClone({...state,world:undefined}),world:state.world} as GameState;
  const player = command.type === 'discardResources'||command.type==='chooseGold'||command.type==='respondTrade'||command.type==='counterTrade' ? next.players.find(item => item.id === command.playerId)! : activePlayer(next);
  next.commandLog.push(structuredClone(command));

  if(command.type==='chooseGold'){
    player.resources[command.resource]++;next.bank[command.resource]--;
    if(--next.pendingGold![player.id]!<=0)delete next.pendingGold![player.id];
    const sourceTileId=next.goldSources?.[player.id]?.shift();
    emitGameEvent(next,{type:'ResourcesProduced',playerId:player.id,sourceTileId,resources:{[command.resource]:1}});
    if(!GOLD_RESOURCES.some(r=>next.bank[r]>0))next.pendingGold={};
    if(!Object.keys(next.pendingGold??{}).length){next.turnStep=next.goldResumeStep??'actions';delete next.goldResumeStep;delete next.goldSources;}
  }else if(command.type==='offerTrade'){
    next.pendingTrade={from:player.id,to:command.toPlayerId,give:{...command.give},receive:{...command.receive}};
  } else if(command.type==='cancelTrade'){
    delete next.pendingTrade;
  } else if(command.type==='counterTrade'){
    const previous=next.pendingTrade!;
    next.pendingTrade={from:previous.to,to:previous.from,give:{...command.give},receive:{...command.receive}};
  } else if(command.type==='respondTrade'){
    const offer=next.pendingTrade!;
    if(command.response==='accept'){
      const from=next.players.find(p=>p.id===offer.from)!,to=next.players.find(p=>p.id===offer.to)!;
      for(const id of RESOURCE_IDS){
        const give=offer.give[id]??0,receive=offer.receive[id]??0;
        from.resources[id]+=receive-give;to.resources[id]+=give-receive;
      }
      emitGameEvent(next,{type:'PlayerTradeCompleted',playerId:from.id,otherPlayerId:to.id,resources:offer.give,tradeReceived:offer.receive});
    }
    delete next.pendingTrade;
  } else if (next.phase === 'setup' && command.type === 'buildSettlement') {
    const node = next.world.nodes[command.nodeId]!;
    next.structures[node.id] = { id: `s:${node.id}`, nodeId: node.id, ownerId: player.id, level: 1 };
    next.pendingSetupSettlementNodeId = node.id; next.lastSetupSettlementNodeId = node.id; recomputeAwards(next);
    emitGameEvent(next, { type: 'SettlementConstructed', playerId: player.id, targetId: node.id });
  } else if (next.phase === 'setup' && (command.type === 'buildRoad'||command.type==='buildShip')) {
    if(command.type==='buildShip')next.expansion!.ships[command.connectionId]={connectionId:command.connectionId,ownerId:player.id,builtTurn:-1};
    else next.roads[command.connectionId] = { id: `r:${command.connectionId}`, connectionId: command.connectionId, ownerId: player.id };
    next.pendingSetupSettlementNodeId = undefined; emitGameEvent(next, { type: command.type==='buildShip'?'ShipConstructed':'RoadConstructed', playerId: player.id, targetId: command.connectionId });
    next.setupIndex++;
    if (next.setupIndex >= next.setupOrder.length) {
      next.phase = 'playing'; next.activePlayerIndex = next.startingPlayerIndex; next.turnStep = 'awaitRoll'; emitGameEvent(next, { type: 'GameStarted' });
      for (const owner of next.players) {
        const second = Object.values(next.structures).filter(structure => structure.ownerId === owner.id).at(-1);
        if (!second) continue;
        const resources: Partial<Record<ResourceId, number>> = {}, sourceTiles: Partial<Record<ResourceId, string[]>> = {};
        if (RULESET.mechanics.grantResourcesAtSecondSettlement) for (const tileId of next.world.nodes[second.nodeId]!.adjacentTileIds) {
          const deposit = next.world.tiles[tileId]!.deposits[0];
          if (deposit && next.bank[deposit.resourceId] > 0) { owner.resources[deposit.resourceId]++; next.bank[deposit.resourceId]--; resources[deposit.resourceId] = (resources[deposit.resourceId] ?? 0) + 1; (sourceTiles[deposit.resourceId] ??= []).push(tileId); }
        }
        emitGameEvent(next, { type: 'StartingResourcesGranted', playerId: owner.id, targetId: second.nodeId, resources, sourceTiles });
      }
    } else next.activePlayerIndex = next.setupOrder[next.setupIndex]!;
  } else if (command.type === 'rollDice') {
    const dice: [number, number] = [Math.floor(random(next) * RULESET.economy.diceSides) + 1, Math.floor(random(next) * RULESET.economy.diceSides) + 1];
    const roll = dice[0] + dice[1]; next.lastRoll = dice; emitGameEvent(next, { type: 'DiceRolled', playerId: player.id, dice, roll });
    const choices:string[]=[];
    if(next.naval&&Object.values(next.naval.fortresses).some(f=>f.remaining>0)){
     const naval=next.naval,strength=Math.min(...dice);

     naval.fleetIndex=(naval.fleetIndex+strength)%naval.fleetPath.length;
     emitGameEvent(next,{type:'FleetMoved',playerId:player.id,targetId:navalFleetPosition(next),roll:strength});
     for(const id of navalFleetTargets(next)){
      const target=next.players.find(p=>p.id===id)!,defense=navalWarshipCount(next,id);
      const resources:TradeBundle={};
      if(defense<strength){
       const count=1+Object.values(next.structures).filter(s=>s.ownerId===id&&s.level===2).length;
       for(let i=0;i<count;i++){
        const cards=RESOURCE_IDS.flatMap(r=>Array<ResourceId>(target.resources[r]).fill(r));if(!cards.length)break;
        const r=cards[Math.floor(random(next)*cards.length)]!;target.resources[r]--;next.bank[r]++;resources[r]=(resources[r]??0)-1;
       }
      }else if(defense>strength){
       if(RESOURCE_IDS.some(r=>next.bank[r]>0))choices.push(id);
      }
      if(!choices.includes(id))emitGameEvent(next,{type:'FleetResolved',playerId:id,otherPlayerId:player.id,roll:strength,resources});
     }
    }
    if(choices.length){next.pendingFleetChoices=choices;next.fleetPendingRoll=roll;next.turnStep='chooseFleetResource';}
    else resolveDiceOutcome(next,player.id,roll);
    next.actionCounts[player.id] = 0;
  } else if (command.type === 'discardResources') {
    const discardPlayer = next.players.find(item => item.id === command.playerId)!;
    for (const [resource, amount] of Object.entries(command.resources)) { discardPlayer.resources[resource as ResourceId] -= amount ?? 0; next.bank[resource as ResourceId] += amount ?? 0; }
    delete next.pendingDiscards[command.playerId]; emitGameEvent(next, { type: 'ResourcesDiscarded', playerId: discardPlayer.id, resources: command.resources });
    if (!Object.keys(next.pendingDiscards).length) {next.turnStep=next.naval?'chooseFleetVictim':'moveRobber';if(next.naval&&!next.players.some(p=>p.id!==activePlayer(next).id&&countCards(p.resources)>0))next.turnStep='actions';}
  } else if(command.type==='movePirate'){
    next.expansion!.pirateTileId=command.tileId;
    emitGameEvent(next,{type:'PirateMoved',playerId:player.id,targetId:command.tileId});
    if(command.stealFromPlayerId)drawRobberTheft(next,player.id,command.stealFromPlayerId,command.tileId);
    next.turnStep=next.robberResumeStep;
  } else if(command.type==='fleetChooseResource'){
    const recipient=next.players.find(p=>p.id===command.playerId)!;next.bank[command.resource]--;recipient.resources[command.resource]++;
    emitGameEvent(next,{type:'FleetResolved',playerId:recipient.id,resources:{[command.resource]:1}});
    next.pendingFleetChoices!.shift();
    if(!next.pendingFleetChoices!.length||!RESOURCE_IDS.some(r=>next.bank[r]>0)){
     const roll=next.fleetPendingRoll!;delete next.pendingFleetChoices;delete next.fleetPendingRoll;
     resolveDiceOutcome(next,activePlayer(next).id,roll);
    }
  } else if(command.type==='fleetSteal'){
    if(command.victimId)drawRobberTheft(next,player.id,command.victimId,navalFleetPosition(next));next.turnStep='actions';
  } else if (command.type === 'moveRobber') {
    next.robberTileId = command.tileId; emitGameEvent(next, { type: 'RobberMoved', playerId: player.id, targetId: command.tileId });
    drawRobberTheft(next, player.id, command.stealFromPlayerId); next.turnStep = next.robberResumeStep;
  } else if(command.type==='convertShip'){
    const card=player.developmentCards.find(c=>c.id===command.cardId)!;card.played=true;
    next.devCardPlayedThisTurn=true;next.expansion!.ships[command.connectionId]!.warship=true;
    emitGameEvent(next,{type:'ShipConverted',playerId:player.id,targetId:command.connectionId,cardType:card.type});
  } else if(command.type==='attackFortress'){
    const naval=next.naval!,fort=naval.fortresses[player.id]!,route=navalRoute(next,player.id)!;
    const strength=Math.floor(random(next)*RULESET.economy.diceSides)+1;
    const defense=route.filter(id=>next.expansion!.ships[id]?.warship).length;
    naval.lastAttackTurn=next.turnCount;
    if(defense>strength){
     fort.remaining--;
     if(!fort.remaining){next.structures[fort.nodeId]={id:'s:'+fort.nodeId,nodeId:fort.nodeId,ownerId:player.id,level:1};emitGameEvent(next,{type:'FortressConquered',playerId:player.id,targetId:fort.nodeId});}
    }else{
     for(const id of route.slice(-(defense===strength?1:2)))delete next.expansion!.ships[id];
    }
    emitGameEvent(next,{type:'FortressAttacked',playerId:player.id,targetId:fort.nodeId,roll:strength});
    recomputeAwards(next);
    if(!next.worldClock)next.worldClock={...createWorldClock(),elapsedMinutes:next.turnCount*60};
    next.worldClock=advanceWorldClock(next.worldClock,{type:'turnCompleted'});
    emitGameEvent(next,{type:'TurnEnded',playerId:player.id});next.turnCount++;
    next.activePlayerIndex=(next.activePlayerIndex+1)%next.players.length;next.turnStep='awaitRoll';
    next.freeRoadsRemaining=0;next.devCardBoughtThisTurn=false;next.devCardPlayedThisTurn=false;next.pendingDiscards={};
    if(next.activePlayerIndex===next.startingPlayerIndex){next.round++;next.worldClock=advanceWorldClock(next.worldClock,{type:'roundCompleted'});}
  } else if(command.type==='buildWonder'){
    const wonders=next.expansion!.wonders!,entry=wonders[command.wonderId];
    const cost=wonderCost(next,entry?.level??0);pay(player,cost);transferToBank(next,cost);
    const nodeId=entry?.nodeId??Object.values(next.structures).filter(s=>s.ownerId===player.id).map(s=>s.nodeId).sort()[0];
    wonders[command.wonderId]={ownerId:player.id,level:(entry?.level??0)+1,nodeId};
    emitGameEvent(next,{type:'WonderBuilt',playerId:player.id,targetId:command.wonderId,resources:cost});
  } else if(command.type==='buildShip'){
    const cost=ISLAND_CROSSING.shipCost;pay(player,cost);transferToBank(next,cost);
    next.expansion!.ships[command.connectionId]={connectionId:command.connectionId,ownerId:player.id,builtTurn:next.turnCount};
    emitGameEvent(next,{type:'ShipConstructed',playerId:player.id,targetId:command.connectionId,resources:cost});revealRouteFog(next,command.connectionId,player.id);recomputeAwards(next);
  } else if(command.type==='moveShip'){
    const ships=next.expansion!.ships,ship=ships[command.fromConnectionId]!;
    delete ships[command.fromConnectionId];ships[command.connectionId]={...ship,connectionId:command.connectionId};
    next.expansion!.movedShipTurn=next.turnCount;emitGameEvent(next,{type:'ShipMoved',playerId:player.id,targetId:command.connectionId,sourceConnectionId:command.fromConnectionId});revealRouteFog(next,command.connectionId,player.id);recomputeAwards(next);
  } else if (command.type === 'buildRoad') {
    const free = next.freeRoadsRemaining > 0;
    if (!free) { pay(player, RULESET.construction.road); transferToBank(next, RULESET.construction.road); }
    else next.freeRoadsRemaining--;
    next.roads[command.connectionId] = { id: `r:${command.connectionId}`, connectionId: command.connectionId, ownerId: player.id };
    emitGameEvent(next, { type: 'RoadConstructed', playerId: player.id, targetId: command.connectionId, resources: free ? undefined : RULESET.construction.road });
    revealRouteFog(next,command.connectionId,player.id);recomputeAwards(next);
  } else if (command.type === 'buildSettlement') {
    pay(player, RULESET.construction.settlement); transferToBank(next, RULESET.construction.settlement);
    next.structures[command.nodeId] = { id: `s:${command.nodeId}`, nodeId: command.nodeId, ownerId: player.id, level: 1 };
    emitGameEvent(next, { type: 'SettlementConstructed', playerId: player.id, targetId: command.nodeId, resources: RULESET.construction.settlement });
    recomputeAwards(next);
  } else if (command.type === 'upgrade') {
    pay(player, RULESET.construction.city); transferToBank(next, RULESET.construction.city); next.structures[command.nodeId]!.level = 2;
    emitGameEvent(next, { type: 'SettlementUpgraded', playerId: player.id, targetId: command.nodeId, resources: RULESET.construction.city }); recomputeAwards(next);
  } else if (command.type === 'bankTrade') {
    const amount = command.amount ?? 1, ratio = portTradeRatio(next, player.id, command.give), given = amount * ratio;
    player.resources[command.give] -= given; next.bank[command.give] += given; player.resources[command.receive] += amount; next.bank[command.receive] -= amount;
    emitGameEvent(next, { type: 'BankTradeCompleted', playerId: player.id, resources: { [command.give]: -given, [command.receive]: amount } });
  } else if (command.type === 'buyDevelopmentCard') {
    pay(player, RULESET.construction.developmentCard); transferToBank(next, RULESET.construction.developmentCard);
    const type = next.developmentDeck.shift()!, card: DevelopmentCard = { id: `dev:${next.turnCount}:${player.id}:${player.developmentCards.length}`, type, boughtTurn: next.turnCount, played: false }; player.developmentCards.push(card);
    if (type === 'victoryPoint' && !RULESET.mechanics.victoryCardsAreHidden) { card.played = true; player.victoryPoints++; }
    next.devCardBoughtThisTurn = true; emitGameEvent(next, { type: 'DevelopmentCardBought', playerId: player.id, cardType: type });
  } else if (command.type === 'playDevelopmentCard') {
    const card = player.developmentCards.find(item => item.id === command.cardId)!; card.played = true; if (RULESET.mechanics.oneActionDevelopmentCardPerTurn) next.devCardPlayedThisTurn = true;
    if (card.type === 'knight') {
      player.knightsPlayed++; next.robberResumeStep = state.turnStep === 'awaitRoll' ? 'awaitRoll' : 'actions'; next.turnStep = 'moveRobber'; recomputeAwards(next);
    } else if (card.type === 'roadBuilding') {
      for (const {connectionId,kind} of command.routes??command.roadConnectionIds?.map(connectionId=>({kind:'road' as const,connectionId}))??[]) {
        if(kind==='ship'){
          next.expansion!.ships[connectionId]={connectionId,ownerId:player.id,builtTurn:next.turnCount};
          emitGameEvent(next,{type:'ShipConstructed',playerId:player.id,targetId:connectionId});
        }else{
          next.roads[connectionId] = { id: `r:${connectionId}`, connectionId, ownerId: player.id };
          emitGameEvent(next, { type: 'RoadConstructed', playerId: player.id, targetId: connectionId });
        }
        revealRouteFog(next,connectionId,player.id);
      }
      recomputeAwards(next);
    } else if (card.type === 'yearOfPlenty') {
      const received: Partial<Record<ResourceId, number>> = {};
      for (const resource of command.resources!) { player.resources[resource]++; next.bank[resource]--; received[resource] = (received[resource] ?? 0) + 1; }
      emitGameEvent(next, { type: 'DevelopmentCardPlayed', playerId: player.id, cardType: card.type, resources: received });
    } else if (card.type === 'monopoly') {
      const resource = command.resource!; let taken = 0;
      for (const opponent of next.players) if (opponent.id !== player.id) { const amount = opponent.resources[resource]; if (amount) emitGameEvent(next, { type: 'ResourceStolen', playerId: player.id, otherPlayerId: opponent.id, cardType: 'monopoly', resources: { [resource]: amount } }); taken += amount; opponent.resources[resource] = 0; }
      player.resources[resource] += taken;
    }
    if (card.type !== 'yearOfPlenty') emitGameEvent(next, { type: 'DevelopmentCardPlayed', playerId: player.id, cardType: card.type });
  } else if (command.type === 'endTurn') {
    // Existing saves already record completed turns. Derive their initial clock once.
    if(!next.worldClock)next.worldClock={...createWorldClock(),elapsedMinutes:next.turnCount*60};
    next.worldClock=advanceWorldClock(next.worldClock,{type:'turnCompleted'});
    emitGameEvent(next, { type: 'TurnEnded', playerId: player.id }); next.turnCount++;
    next.activePlayerIndex = (next.activePlayerIndex + 1) % next.players.length; next.turnStep = 'awaitRoll';
    next.freeRoadsRemaining = 0; next.devCardBoughtThisTurn = false; next.devCardPlayedThisTurn = false;
    next.pendingDiscards = {};
    if (next.activePlayerIndex === next.startingPlayerIndex) {next.round++;next.worldClock=advanceWorldClock(next.worldClock,{type:'roundCompleted'});}
  }
  if(next.expansion?.cloth&&next.expansion.modules?.cloth!==false&&next.phase==='playing'){
    const roll=command.type==='rollDice'&&next.lastRoll?next.lastRoll[0]+next.lastRoll[1]:undefined;
    const clothAwards=syncClothTrade(next,roll===7?undefined:roll);
    for(const award of clothAwards)emitGameEvent(next,{type:award.kind,playerId:award.playerId,targetId:award.nodeId});
    if(clothAwards.length)recomputeAwards(next);
  }
  if (next.phase === 'playing' && command.type !== 'endTurn' && command.type !== 'discardResources' && command.type!=='chooseGold') next.actionCounts[player.id] = (next.actionCounts[player.id] ?? 0) + 1;
  if (next.phase !== 'finished' && next.phase === 'playing') finishIfWon(next, player.id);
  return { ok: true, state: next };
}

function diceWays(sides: number) {
  const ways: Record<number, number> = {};
  for (let left = 1; left <= sides; left++) for (let right = 1; right <= sides; right++) ways[left + right] = (ways[left + right] ?? 0) + 1;
  return ways;
}
export function expectedProductionPerRound(state: GameState, nodeId: string, level: 1 | 2 = 1) {
  const node = state.world.nodes[nodeId], output: Partial<Record<ResourceId, number>> = {}, ways = diceWays(RULESET.economy.diceSides), totalOutcomes = RULESET.economy.diceSides ** 2;
  if (!node) return output;
  for (const tileId of node.adjacentTileIds) {
    const tile = state.world.tiles[tileId]!, deposit = tile.deposits[0];
    if (!tile.numberToken || !deposit || !state.naval&&RULESET.mechanics.robberBlocksProduction && tile.id === state.robberTileId) continue;
    output[deposit.resourceId] = (output[deposit.resourceId] ?? 0) + (ways[tile.numberToken] ?? 0) / totalOutcomes * level;
  }
  return output;
}
export function expectedProductionNextRound(state: GameState, nodeId: string, level: 1 | 2 = 1) { return expectedProductionPerRound(state, nodeId, level); }
export function settlementSiteAllowed(state: GameState, nodeId: string) { return validNode(state, nodeId) && !state.structures[nodeId] && !violatesSettlementSpacing(state, nodeId); }
export { replayCommands, type ReplayResult } from './replay';
export function currentPlayer(state: GameState) { return activePlayer(state); }
export function legalActions(state: GameState, playerId = currentPlayer(state).id): GameCommand[] {
  const candidates: GameCommand[] = [
    ...(state.turnStep==='chooseFleetVictim'?[{type:'fleetSteal' as const,playerId},...state.players.filter(p=>p.id!==playerId).map(p=>({type:'fleetSteal' as const,playerId,victimId:p.id}))]:[]),
    ...(state.turnStep==='chooseGold'&&state.pendingGold?.[playerId]?GOLD_RESOURCES.map(resource=>({type:'chooseGold' as const,playerId,resource})):[]),
    { type: 'endTurn', playerId }, { type: 'rollDice', playerId }, { type: 'buyDevelopmentCard', playerId },
    ...Object.values(state.world.connections).filter(c=>c.buildable&&(c.kind==='perimeter'?RULESET.world.allowPerimeterRoads:RULESET.world.allowInteriorRoads)).map(connection => ({ type: 'buildRoad', playerId, connectionId: connection.id } as const)),
    ...(state.naval?[
     ...convertibleShipIds(state,playerId).flatMap(connectionId=>state.players.find(p=>p.id===playerId)!.developmentCards.filter(c=>navalCardEligible(state,c)).map(c=>({type:'convertShip' as const,playerId,connectionId,cardId:c.id}))),
     {type:'attackFortress' as const,playerId}
    ]:[]),
    ...(state.expansion?.wonders?WONDERS_SCENARIO.wonders.map(w=>({type:'buildWonder' as const,playerId,wonderId:w.id})):[]),
    ...(state.expansion?Object.values(state.world.connections).filter(c=>['sea','coast'].includes(analyzeMaritimeGeography(state.world).connectionTypes[c.id]??'')).map(connection=>({type:'buildShip' as const,playerId,connectionId:connection.id})):[]),
    ...Object.values(state.world.nodes).filter(node=>node.buildable&&(node.type==='center'?RULESET.world.allowCenterSettlements:RULESET.world.allowVertexSettlements)).map(node => ({ type: 'buildSettlement', playerId, nodeId: node.id } as const)),
    ...Object.values(state.structures).map(structure => ({ type: 'upgrade', playerId, nodeId: structure.nodeId } as const)),
    ...RESOURCE_IDS.flatMap(give => RESOURCE_IDS.filter(receive => receive !== give).map(receive => ({ type: 'bankTrade' as const, playerId, give, receive }))),
  ];
  return candidates.filter(candidate => !legal(state, candidate));
}
