import {tradeBarbarianEdges,createTradersTradeWorld,createTradersTradeState,tradeEdgeCost,tradeWagonMoves,resolveTradeArrival,WAGON_UPGRADE_COSTS,WAGON_MOVEMENT,WAGON_DRIVE_MIN,type TradersTradeState} from './tradersTrade';
export * from './tradersTrade';
import {createAttackWorld,createAttackState,attackConquered,attackBuildingConquered,attackAfterBuilding,attackResolve,attackKnightReach,attackGold,attackCardChoices,sameAttackChoice,applyAttackCard,attackMoveOptions,type BarbarianAttackState,type AttackCard} from './barbarianAttack';
export * from './barbarianAttack';
import {createRiversWorld,createRiversState,riverWealth,awardRiverGold,isRiverNumber,RIVER_BRIDGE_COST,RIVER_BRIDGES_PER_PLAYER,type RiversState} from './rivers';
import {createMerchantTrainsWorld,createMerchantTrainsState,wagonDestinations,resolveWagonVotes,beginWagonAllocation,unassignedWagonVoter,wagonBuildingBonus,type MerchantTrainsState} from './merchantTrains';
import {createFishingWorld,createFishingState,drawFish,FISH_COSTS,type FishingState,type FishAction} from './fishing';
export * from './rivers';
export * from './merchantTrains';
export * from './fishing';
import { createSphereTopology,matchSphereRegion,generateWorld, seededRandom,createWorldClock,advanceWorldClock,analyzeMaritimeGeography,generateElevation,updateWorldElevation,type HexTile,type WorldClockState,type WorldClockConfig, type ResourceId, type WorldGraph } from '@hexlands/world';
import { validateClassicDefinition,type ClassicRuleDefinition, RESOURCE_IDS, RULESET,ISLAND_CROSSING,SEAFARERS_WORLD,WONDERS_SCENARIO,OFFICIAL_WONDERS,resolveSeafarersModules,createSeafarersWorldGeneration,resolveWonderBalance,INTEGRATED_WONDER_BALANCE,seafarersPresetModules,type SeafarersPreset,type WonderBalance,type SeafarersModules } from '@hexlands/content';
import {longestMaritimeRoute,longestMaritimeRoutePath,shipPlacementReason,shipMovementReason,type ShipRoute,type MaritimeRouteState} from './maritimeRoutes';
import {createNewShoresWorld,newShoresPorts,NEW_SHORES_HOME,NEW_SHORES_ROBBER,NEW_SHORES_PIRATE,NEW_SHORES_LAND_IDS} from './headingNewShores';
import {createFourIslandsWorld,fourIslandsPorts,FOUR_ISLANDS_HOME,FOUR_ISLANDS_PIRATE} from './fourIslands';
import {createDesertWorld,desertPorts,DESERT_HOME,DESERT_ROBBER,DESERT_PIRATE,DESERT_REGIONS,DESERT_MAIN} from './throughDesert';
import {createWondersWorld,wondersPorts,WONDER_SITES} from './wondersOfCatan';
import {createPirateIslandsWorld,PIRATE_HOME,PIRATE_MAIN,PIRATE_WEST,pirateIslandsPorts} from './pirateIslands';
export {WONDER_SITES} from './wondersOfCatan';
import {createNewWorld,newWorldPorts,newWorldPortOptions} from './newWorld';
import {createForgottenWorld,createForgottenRewards,collectForgottenReward,forgottenPortOptions,FORGOTTEN_MAIN,type ForgottenRewards} from './forgottenTribe';
export {forgottenPortOptions} from './forgottenTribe';
import {createFogIslandsWorld,fogPorts,FOG_POSITIONS,FOG_HOME,FOG_ROBBER,FOG_PIRATE} from './fogIslands';
import {createNavalScenario,placeNavalStartingHarbors,navalShipPlacementReason,navalHomeNode,navalReachesNode,fortressAt,navalRoute,convertibleShipIds,navalCardEligible,navalAttackReason,navalFleetPosition,navalFleetTargets,navalWarshipCount,navalResourceChoice,type NavalScenarioState} from './navalScenario';
import {knightAt,knightSupply,onOwnedRoad,knightDestinations,knightCanAct,metropolisAt,invasionStrength} from './citiesMilitary';
import {createCitiesKnightsState,cityProduction,isCommodity,cityCommodity,goodsBankRatio,validGoodsBundle,GOODS_IDS,improvementCost,eventFace,progressEligible,type CitiesKnightsState,type GoodId,type GoodsBundle,type EventFace,type Knight,type ProgressCard,type CitiesDecision} from './citiesKnights';
import {COMMODITY_IDS,DEVELOPMENT_TRACKS,CITIES_KNIGHTS,type DevelopmentTrack,type CommodityId,type ProgressCardId} from '@hexlands/content';
import {createClothWorld,clothPorts,createOfficialCloth,CLOTH_MAIN,CLOTH_SMALL,CLOTH_ROBBER,CLOTH_PIRATE} from './clothIslands';
import {createClothState,visibleClothVillage,syncClothTrade,type ClothState} from './clothTrade';
export * from './citiesKnights';
export * from './citiesMilitary';
export * from './maritimeRoutes';
export * from './clothTrade';
export * from './navalScenario';

export type Controller = 'human' | 'ai';
export const GAME_STATE_FORMAT_VERSION = 4;
export type DevelopmentCardType = 'swiftJourney' | AttackCard | 'knight' | 'victoryPoint' | 'roadBuilding' | 'yearOfPlenty' | 'monopoly';
export interface DevelopmentCard { id: string; type: DevelopmentCardType; boughtTurn: number; played: boolean }
export interface Port { id: string; connectionId: string; ratio: 2 | 3; resourceId?: ResourceId }
export type TurnStep = 'awaitRoll' | 'discard' | 'moveRobber' | 'actions' | 'chooseGold' | 'chooseFleetVictim' | 'chooseFleetResource' | 'attackCard' | 'attackMove' | 'attackSteal' | 'tradeMove' | 'tradeBarbarian';
export interface Player {
  id: string; name: string; color: string; controller: Controller; strategy: string;
  resources: Record<ResourceId, number>; victoryPoints: number; developmentCards: DevelopmentCard[]; knightsPlayed: number;
}
export interface Structure { id: string; nodeId: string; ownerId: string; level: 1 | 2; cityRuins?:true }
export interface Road { id: string; connectionId: string; ownerId: string; bridge?:true }
export type GameEvent = {
  sequence: number; round: number;
  type: 'ForgottenReward' | 'WagonMoved' | 'WagonDelivered' | 'WagonUpgraded' | 'TradeBarbarianMoved' | 'TradeGoldTraded' | 'BarbariansPlaced' | 'BarbariansResolved' | 'AttackCardPlayed' | 'AttackKnightMoved' | 'AttackGoldTraded' | 'FishSpent' | 'BootPassed' | 'WagonPlaced' | 'BridgeConstructed' | 'RiverGoldTraded' | 'ProgressPlayed' | 'KnightChanged' | 'BarbarianAttack' | 'ProgressDrawn' | 'CityWallBuilt' | 'MetropolisPlaced' | 'CommodityProduced' | 'CityImproved' | 'ExpansionEventRolled' | 'GoodsTraded' | 'FleetMoved' | 'FleetResolved' | 'ShipConverted' | 'FortressAttacked' | 'FortressConquered' | 'GameStarted' | 'RoadConstructed' | 'ShipConstructed' | 'ShipMoved' | 'TerritoryDiscovered' | 'ClothTraded' | 'ClothProduced' | 'WonderBuilt' | 'WonderClaimed' | 'PirateMoved' | 'SettlementConstructed' | 'SettlementUpgraded' | 'StartingResourcesGranted' | 'DiceRolled' | 'ResourcesProduced' | 'ResourcesShortage' | 'BankTradeCompleted' | 'PlayerTradeCompleted' | 'RobberMoved' | 'ResourceStolen' | 'ResourcesDiscarded' | 'DevelopmentCardBought' | 'DevelopmentCardPlayed' | 'LongestRoadChanged' | 'LargestArmyChanged' | 'TurnEnded' | 'GameWon';
  playerId?: string; targetId?: string; sourceConnectionId?: string; sourceTileId?: string; sourceTiles?: Partial<Record<ResourceId, string[]>>; resources?: Partial<Record<ResourceId, number>>; otherPlayerId?: string;
  action?:string; progressType?:ProgressCardId; defended?:boolean; amount?:number; commodity?:CommodityId; track?:DevelopmentTrack; eventFace?:EventFace; redDie?:number; goods?:GoodsBundle;
  cardType?: DevelopmentCardType; roll?: number; dice?: [number, number];tradeReceived?:TradeBundle;
};
export interface GameState {
  forgotten?:ForgottenRewards;
  citiesKnights?:CitiesKnightsState;
  rivers?:RiversState;
  merchantTrains?:MerchantTrainsState;
  fishing?:FishingState;
  barbarianAttack?:BarbarianAttackState;
  tradersTrade?:TradersTradeState;
  pendingGoodsTrade?:{from:string;to:string;give:GoodsBundle;receive:GoodsBundle};
  wonderBalance?:WonderBalance;
  naval?:NavalScenarioState;
  worldClock?:WorldClockState;
  expansion?:{id:'island-crossing-v1'|'seafarers-world-v1';modules?:SeafarersModules;preset?:SeafarersPreset;clothSetup?:'fixed'|'variable';clothRobberPending?:true;portSetup?:{mode:'players';remaining:Omit<Port,'connectionId'>[]};cloth?:ClothState;fogTiles?:Record<string,HexTile>;pirateIslandTileIds?:string[];pirateFortressNodeId?:string;wonders?:Record<string,{ownerId:string;level:number;nodeId?:string}>;homeTileId?:string;homeIslands?:Record<string,string[]>;ships:Record<string,ShipRoute>;pirateTileId:string;movedShipTurn?:number;awardedIslands:Record<string,string[]>};
  pendingTrade?:PlayerTradeOffer;
  classicDefinition?:ClassicRuleDefinition;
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
export interface ProgressChoices {
 harborOffers?:Record<string,GoodId>;goods?:GoodsBundle;dice?:[number,number];track?:DevelopmentTrack;nodeId?:string;tileIds?:string[];
 connectionIds?:string[];knightIds?:string[];good?:GoodId;targetPlayerId?:string;targetCardId?:string;
}
export type TradeBundle = Partial<Record<ResourceId, number>>;
export interface PlayerTradeOffer {from:string;to:string;give:TradeBundle;receive:TradeBundle;giveGold?:number;receiveGold?:number}
export type GameCommand =
  | {type:'chooseGuildDues';playerId:string;goods:GoodsBundle}
  | {type:'chooseEspionage';playerId:string;cardId?:string}
  | {type:'chooseClothRobber';playerId:string;tileId:string}
  | {type:'placeNewWorldPort';playerId:string;connectionId:string}
  | {type:'playAttackCard';playerId:string;tileId?:string;edgeId?:string;sourceIds?:string[];targetIds?:string[]}
  | {type:'moveAttackKnight';playerId:string;knightId:string;edgeId:string;fast?:boolean}
  | {type:'finishAttack';playerId:string}
  | {type:'attackGold';playerId:string;resource:ResourceId;buy:boolean}
  | {type:'attackSteal';playerId:string;targetPlayerId?:string}
  | {type:'upgradeTradeWagon';playerId:string}
  | {type:'finishTradeWagon';playerId:string}
  | {type:'moveTradeWagon';playerId:string;edgeId:string;extend?:boolean}
  | {type:'moveTradeBarbarian'|'driveTradeBarbarian';playerId:string;barbarianId:string;edgeId:string}
  | {type:'tradeGold';playerId:string;resource:ResourceId;buy:boolean}
  | {type:'tradeSwiftJourney';playerId:string;cardId:string}

  | {type:'playProgress';playerId:string;cardId:string;choices:ProgressChoices}
  | {type:'recruitKnight';playerId:string;nodeId:string}
  | {type:'activateKnight'|'promoteKnight';playerId:string;knightId:string}
  | {type:'moveKnight';playerId:string;knightId:string;nodeId:string}
  | {type:'chaseRobber';playerId:string;knightId:string}
  | {type:'giveGoods';playerId:string;goods:GoodsBundle}
  | {type:'harborGoods';playerId:string;commodity:CommodityId}
  | {type:'harborOffer';playerId:string;targetPlayerId:string;resource:ResourceId}
  | {type:'treasonRemove';playerId:string;knightId:string}
  | {type:'treasonPlace';playerId:string;nodeId?:string;strength?:1|2|3}
  | {type:'retreatKnight';playerId:string;nodeId:string}
  | {type:'buildWall';playerId:string;nodeId:string}
  | {type:'choosePillage';playerId:string;nodeId:string}
  | {type:'chooseReward';playerId:string;track:DevelopmentTrack}
  | {type:'discardProgress';playerId:string;cardId:string}
  | {type:'discardGoods';playerId:string;goods:GoodsBundle}
  | {type:'improveCity';playerId:string;track:DevelopmentTrack;nodeId?:string}
  | {type:'bankTradeGoods';playerId:string;give:GoodId;receive:GoodId;amount?:number}
  | {type:'offerGoodsTrade';playerId:string;toPlayerId:string;give:GoodsBundle;receive:GoodsBundle}
  | {type:'respondGoodsTrade';playerId:string;response:'accept'|'reject'}
  | {type:'cancelGoodsTrade';playerId:string}
  | {type:'counterGoodsTrade';playerId:string;give:GoodsBundle;receive:GoodsBundle}
  | {type:'chooseGold';playerId:string;resource:ResourceId}
  | {type:'fleetSteal';playerId:string;victimId?:string}
  | {type:'fleetChooseResource';playerId:string;resource:ResourceId}
  | {type:'claimWonder';playerId:string;wonderId:string}
  | {type:'buildWonder';playerId:string;wonderId:string}
  | {type:'convertShip';playerId:string;connectionId:string;cardId:string}
  | {type:'attackFortress';playerId:string}
  | {type:'placeForgottenPort';playerId:string;portId:string;connectionId:string}
  | {type:'buildShip';playerId:string;connectionId:string}
  | {type:'moveShip';playerId:string;fromConnectionId:string;connectionId:string}
  | {type:'movePirate';playerId:string;tileId:string;stealFromPlayerId?:string;stealCloth?:true}
  | {type:'offerTrade';playerId:string;toPlayerId:string;give:TradeBundle;receive:TradeBundle;giveGold?:number;receiveGold?:number}
  | {type:'respondTrade';playerId:string;response:'accept'|'reject'}
  | {type:'counterTrade';playerId:string;give:TradeBundle;receive:TradeBundle;giveGold?:number;receiveGold?:number}
  | {type:'cancelTrade';playerId:string}
  | {type:'buildBridge';playerId:string;connectionId:string}
  | {type:'riverBuyResource'|'riverSellResource';playerId:string;resource:ResourceId}
  | {type:'voteWagon';playerId:string;wheat:number;wool:number;edgeId?:string}
  | {type:'placeWagon';playerId:string;edgeId:string}
  | {type:'assignWagonVote';playerId:string;edgeId:string}
  | {type:'spendFish';playerId:string;indices:number[];action:FishAction;resource?:ResourceId;targetPlayerId?:string;connectionId?:string}
  | {type:'passBoot';playerId:string;toPlayerId:string}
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
    connection.fromNodeId !== connection.toNodeId && (state.tradersTrade
      ?!!tradeEdgeCost(state.world,state.tradersTrade,state.roads,activePlayer(state).id,connectionId)
      :(connection.kind === 'interior' ? RULESET.world.allowInteriorRoads : RULESET.world.allowPerimeterRoads));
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
/** The desert scenario awards each player once per marked region, even when
 * the region is connected to the mainland through desert terrain. */
export function desertRegionReward(state:GameState,playerId:string,nodeId:string){
 if(state.expansion?.preset!=='throughDesert'||state.expansion.modules?.overseasRewards===false)return 0;
 const tiles=state.world.nodes[nodeId]?.adjacentTileIds??[];
 return DESERT_REGIONS.some((region,index)=>region.some(id=>tiles.includes(id))&&
  !state.expansion?.awardedIslands[playerId]?.includes('desert-region:'+index))?ISLAND_CROSSING.overseasFirstSettlementPoints:0;
}
function isMainIslandNode(state:GameState,nodeId:string){
 if(state.expansion?.preset==='officialWonders'){
  const reserved:readonly string[]=[...WONDER_SITES.greatWall,...WONDER_SITES.greatBridge,...WONDER_SITES.excluded];
  if(reserved.includes(nodeId))return false;
 }
 if(state.expansion?.preset==='newWorld')return !!state.world.nodes[nodeId]?.adjacentTileIds.some(id=>state.world.tiles[id]?.terrainId!=='lake');
 if(state.expansion?.cloth?.official===true)return !!state.world.nodes[nodeId]?.adjacentTileIds.some(id=>CLOTH_MAIN.includes(id));
 if(state.expansion?.preset==='forgottenTribe')return !!state.world.nodes[nodeId]?.adjacentTileIds.some(id=>FORGOTTEN_MAIN.includes(id));
 if(state.expansion?.preset==='fogIslands')return !!state.world.nodes[nodeId]?.adjacentTileIds.some(id=>
  !state.expansion?.fogTiles?.[id]&&state.world.tiles[id]?.terrainId!=='lake');
 if(state.expansion?.preset==='throughDesert')return !!state.world.nodes[nodeId]?.adjacentTileIds.some(id=>DESERT_MAIN.includes(id));
 const geo=analyzeMaritimeGeography(state.world),home=homeIslandId(state);
 return !!home&&!!state.world.nodes[nodeId]?.adjacentTileIds.some(id=>geo.islandByTile[id]===home);
}
export function seafarersVictoryTarget(state:GameState){
 return state.naval||state.expansion?.preset==='officialWonders'?10:state.forgotten?13:['fogIslands','newWorld'].includes(state.expansion?.preset??'')?12:ISLAND_CROSSING.requiredPoints;
}
/** Point threshold for this player. Some scenarios also require a specific objective. */
export function victoryTargetForPlayer(state:GameState,playerId:string){
 if(state.classicDefinition)return state.classicDefinition.victory.requiredPoints;
 return state.merchantTrains?.variant==='caravans'?RULESET.victory.requiredPoints:
  state.merchantTrains?12:state.tradersTrade?13:state.barbarianAttack?12:
  state.fishing?.bootOwnerId===playerId?11:state.citiesKnights?CITIES_KNIGHTS.requiredPoints:
  state.expansion?seafarersVictoryTarget(state):RULESET.victory.requiredPoints;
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

export interface SphericalWorldConfig {seed:number;resolution:number;radiusMeters:number;centerCellId?:string}
/** Bind the canonical Classic board to an equivalent planetary patch. Terrain and rules remain scenario-defined. */
export function bindClassicSphereRegion(world:WorldGraph,config:SphericalWorldConfig):void {

    if(!Number.isSafeInteger(config.seed)||!Number.isFinite(config.radiusMeters)||config.radiusMeters<=0)throw new Error('Invalid spherical world configuration.');
    const topology=createSphereTopology(config.resolution);
    const ids=Object.keys(topology.cells);
    const start=((config.seed%ids.length)+ids.length)%ids.length;
    const candidates=config.centerCellId?[config.centerCellId]:[...ids.slice(start),...ids.slice(0,start)];
    let region:ReturnType<typeof matchSphereRegion>=null;
    for(const id of candidates){region=matchSphereRegion(topology,world,id);if(region)break;}
    if(!region)throw new Error('No graph-equivalent spherical region for this Classic board.');
    world.sphericalRegion={generatorVersion:1,planetId:`planet:1:${config.seed}:${config.resolution}`,planetSeed:config.seed,
      resolution:config.resolution,radiusMeters:config.radiusMeters,centerCellId:region.centerCellId,
      tileToCell:region.tileToCell,nodeToVertex:region.nodeToVertex,connectionToEdge:region.connectionToEdge,boundaryCellIds:region.boundaryCellIds};
}
export function createGame(options: { sphericalWorld?:SphericalWorldConfig; classicDefinition?:ClassicRuleDefinition; seed?: number; radius?: number; startingPlayerIndex?: number; preview?: boolean; ruleset?:'classic'|'seafarers'|'citiesKnights'|'tradersBarbarians';tradersScenario?:'rivers'|'merchantTrains'|'caravans'|'fishing'|'barbarianAttack'|'tradersTrade';seafarersModules?:Partial<SeafarersModules>;seafarersPreset?:SeafarersPreset;clothSetup?:'fixed'|'variable';newWorldPortSetup?:'players'|'automatic';wonderBalance?:Partial<WonderBalance>; worldClock?:Partial<WorldClockConfig>; players?: { name: string; color?: string; controller: Controller; strategy?: string }[] } = {}): GameState {
  const seed = options.seed ?? 1;
  const definitions = options.players ?? [{ name: 'You', controller: 'human' as const }, { name: 'Rowan', controller: 'ai' as const }, { name: 'Ash', controller: 'ai' as const }, { name: 'Oak', controller: 'ai' as const }];
  if (!options.preview && (definitions.length < 3 || definitions.length > 4)) throw new Error('Classic Catan requires three or four players.');
  if(options.classicDefinition){
    validateClassicDefinition(options.classicDefinition);
    if(options.ruleset&&options.ruleset!=='classic')throw new Error('Classic definitions require the Classic ruleset.');
  }
  const seafarers=options.ruleset==='seafarers';
  const citiesKnights=options.ruleset==='citiesKnights';
  const trade=options.ruleset==='tradersBarbarians'&&options.tradersScenario==='tradersTrade';
  const attack=options.ruleset==='tradersBarbarians'&&options.tradersScenario==='barbarianAttack';
  const traders=options.ruleset==='tradersBarbarians',caravans=traders&&options.tradersScenario==='caravans',trains=caravans||traders&&options.tradersScenario==='merchantTrains',fishing=traders&&options.tradersScenario==='fishing',rivers=traders&&!trains&&!fishing&&!attack&&!trade;
  const fixedPirate=seafarers&&options.seafarersPreset==='pirate';
  const officialWonders=seafarers&&options.seafarersPreset==='officialWonders';
  const newWorld=seafarers&&options.seafarersPreset==='newWorld';
  const newShores=seafarers&&options.seafarersPreset==='newShores';
  const fourIslands=seafarers&&options.seafarersPreset==='fourIslands';
  const throughDesert=seafarers&&options.seafarersPreset==='throughDesert';
  const officialCloth=seafarers&&options.seafarersPreset==='cloth';
  const forgotten=seafarers&&options.seafarersPreset==='forgottenTribe';
  const fogIslands=seafarers&&options.seafarersPreset==='fogIslands';
  const generatedLayout=seafarers?createSeafarersWorldGeneration(seed):undefined;
  const smallIslands=new Set(['1,-2','2,-2','3,-1','4,-1','3,0','3,1','2,3','1,4']);
  const islandLayout=fixedPirate&&generatedLayout?{...generatedLayout,homeTileIds:[PIRATE_HOME,...PIRATE_MAIN.filter(id=>id!==PIRATE_HOME)],pirateIslandTileIds:PIRATE_WEST,fogLandTileIds:[]}:fogIslands&&generatedLayout?{...generatedLayout,homeTileIds:[FOG_HOME],pirateIslandTileIds:[],fogLandTileIds:[]}:throughDesert&&generatedLayout?{...generatedLayout,homeTileIds:[DESERT_HOME],pirateIslandTileIds:[],fogLandTileIds:[]}:fourIslands&&generatedLayout?{...generatedLayout,homeTileIds:[FOUR_ISLANDS_HOME],pirateIslandTileIds:[],fogLandTileIds:[]}:newShores&&generatedLayout?{...generatedLayout,homeTileIds:NEW_SHORES_LAND_IDS.filter(id=>!smallIslands.has(id)),pirateIslandTileIds:[],fogLandTileIds:[]}:generatedLayout;
  const generation = islandLayout?islandLayout.generation:options.preview ? { terrainCounts: { forest: 4, farmland: 4, mountain: 3, clay: 3, pasture: 4, lake: 1, desert: 1 }, productivityWeights: RULESET.generation.productivityWeights } : RULESET.generation;
  const modules=options.seafarersPreset?seafarersPresetModules(options.seafarersPreset,options.seafarersModules):resolveSeafarersModules(options.seafarersModules);
  const world = fixedPirate?createPirateIslandsWorld(seed):officialWonders?createWondersWorld(seed):newWorld?createNewWorld(seed):officialCloth?createClothWorld(seed,options.clothSetup==='variable'):forgotten?createForgottenWorld(seed):fogIslands?createFogIslandsWorld(seed):throughDesert?createDesertWorld(seed):fourIslands?createFourIslandsWorld(seed):newShores?createNewShoresWorld(seed):trade?createTradersTradeWorld(seed):attack?createAttackWorld(seed):fishing?createFishingWorld(seed):trains?createMerchantTrainsWorld(seed):rivers?createRiversWorld(seed):generateWorld(seed, seafarers?ISLAND_CROSSING.radius:options.radius ?? RULESET.world.defaultRadius, generation);
  if(options.sphericalWorld){
    if(options.ruleset&&options.ruleset!=='classic')throw new Error('Spherical scenario binding is currently supported only for Classic.');
    bindClassicSphereRegion(world,options.sphericalWorld);
  }
  if(seafarers)world.oceanTiles=true;
  if(islandLayout&&!fixedPirate&&!newWorld&&!officialWonders&&modules.gold&&!officialCloth&&!forgotten&&!newShores&&!fourIslands&&!throughDesert&&!fogIslands){
    for(const id of [islandLayout.pirateIslandTileIds[0],islandLayout.fogLandTileIds[0]]){
      if(!id||modules.cloth&&islandLayout.fogLandTileIds.includes(id))continue;const tile=world.tiles[id];if(tile&&tile.numberToken!==undefined){tile.goldField=true;tile.terrainId='pasture';tile.deposits=[];}
    }
  }
  const fogTiles:Record<string,HexTile>={};
  let pirateFortressNodeId:string|undefined,pirateTileId:string|undefined;
  if(fogIslands){
    for(const id of FOG_POSITIONS){
      const tile=world.tiles[id]!;fogTiles[id]=structuredClone(tile);
      world.tiles[id]={id,q:tile.q,r:tile.r,terrainId:'lake',deposits:[]};
    }
    refreshFogWorld(world);
  }else if(islandLayout&&!fixedPirate&&!officialCloth){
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
  if(newWorld)pirateTileId=Object.values(world.tiles).find(t=>t.terrainId==='lake')?.id;
  if(officialCloth)pirateTileId=CLOTH_PIRATE;
  if(forgotten)pirateTileId='1,-2';
  if(newShores)pirateTileId=NEW_SHORES_PIRATE;
  if(fourIslands)pirateTileId=FOUR_ISLANDS_PIRATE;
  if(throughDesert)pirateTileId=DESERT_PIRATE;
  if(fogIslands)pirateTileId=FOG_PIRATE;
  const robberTileId = newWorld?'':officialWonders?'6,0':officialCloth?(options.clothSetup==='variable'?CLOTH_MAIN.find(id=>world.tiles[id]?.numberToken===12):CLOTH_ROBBER):forgotten?'0,4':fogIslands?FOG_ROBBER:throughDesert?DESERT_ROBBER:newShores?NEW_SHORES_ROBBER:fourIslands&&definitions.length===3?Object.values(world.tiles).find(t=>t.numberToken===12)?.id:Object.values(world.tiles).find(tile => tile.terrainId === 'desert')?.id ?? Object.values(world.tiles)[0]?.id;
  if ((!robberTileId&&!newWorld) || (!seafarers&&!options.preview && world.radius !== 2)) throw new Error('Classic Catan needs a radius-2 island with one desert tile.');
  const startingPlayerIndex = ((options.startingPlayerIndex ?? 0) % players.length + players.length) % players.length;
  const clockwise = players.map((_, index) => (startingPlayerIndex + index) % players.length);
  const setupOrder = officialCloth?[...clockwise,...[...clockwise].reverse(),...clockwise]:Array.from({ length: RULESET.mechanics.setupSettlementsPerPlayer }, (_, round) => round % 2 ? [...clockwise].reverse() : clockwise).flat();
  const initial:GameState={
    formatVersion: GAME_STATE_FORMAT_VERSION, ...(options.classicDefinition?{classicDefinition:structuredClone(options.classicDefinition)}:{}), ...(seafarers?{wonderBalance:resolveWonderBalance(options.wonderBalance??(['wonders','officialWonders'].includes(options.seafarersPreset??'')?{}:INTEGRATED_WONDER_BALANCE))}:{}), seed, rulesetId: options.classicDefinition?.id??(trade?'hexland-traders-trade':attack?'hexland-barbarian-attack':fishing?'hexland-fishing':caravans?'hexland-caravans':trains?'hexland-merchant-trains':rivers?'hexland-rivers':citiesKnights?CITIES_KNIGHTS.id:seafarers?'hexland-seafarers':RULESET.id), rulesetVersion: options.classicDefinition?.version??( traders?'1.0.0':citiesKnights?CITIES_KNIGHTS.version:seafarers?SEAFARERS_WORLD.id:RULESET.version), world, players,worldClock:createWorldClock(options.worldClock),
    ...(trade?{tradersTrade:createTradersTradeState(world,seed,players.map(p=>p.id))}:{}),
    ...(attack?{barbarianAttack:createAttackState(world,players.map(p=>p.id))}:{}),
    ...(trains?{merchantTrains:createMerchantTrainsState(caravans?'caravans':undefined)}:{}),
    ...(fishing?{fishing:createFishingState(world,seed,players.map(p=>p.id))}:{}),
    ...(rivers?{rivers:createRiversState(world,players.map(p=>p.id))}:{}),
    ...(citiesKnights?{citiesKnights:createCitiesKnightsState(players.map(p=>p.id),seed)}:{}),
    ...(seafarers?{expansion:{id:SEAFARERS_WORLD.id,modules,...(officialCloth?{clothSetup:options.clothSetup??'fixed',...(options.clothSetup==='variable'?{clothRobberPending:true as const}:{})}:{}),...(options.seafarersPreset?{preset:options.seafarersPreset}:{}),fogTiles,pirateIslandTileIds:officialCloth?[]:islandLayout!.pirateIslandTileIds,pirateFortressNodeId:modules.pirate&&!officialCloth?pirateFortressNodeId:undefined,wonders:modules.wonders?{}:undefined,homeTileId:officialCloth?CLOTH_MAIN[0]!:officialWonders?'-1,2':islandLayout!.homeTileIds[0]!,ships:{},pirateTileId:modules.pirate&&!newWorld?(pirateTileId??Object.values(world.tiles).find(t=>t.terrainId==='lake')!.id):'',awardedIslands:{}}}:{}),
    structures: {}, roads: {}, bank: fullBank(), ports: options.preview ? [] : fixedPirate?pirateIslandsPorts(world,seed):officialWonders?wondersPorts(world,seed):newWorld?newWorldPorts(world,seed):officialCloth?clothPorts(world,seed):fogIslands?fogPorts(world):throughDesert?desertPorts(world):fourIslands?fourIslandsPorts(world,seed):newShores?newShoresPorts(world):createPorts(world, seed,seafarers,new Set(Object.keys(fogTiles))), robberTileId:robberTileId??'', developmentDeck: createDevelopmentDeck(seed),
    events: [], commandLog: [], actionCounts: Object.fromEntries(players.map(player => [player.id, 0])), round: 1, turnCount: 0,
    activePlayerIndex: startingPlayerIndex, startingPlayerIndex, phase: 'setup', turnStep: 'awaitRoll', pendingDiscards: {},
    robberResumeStep: 'awaitRoll', freeRoadsRemaining: 0, devCardBoughtThisTurn: false, devCardPlayedThisTurn: false, longestRoadLengths: {},
    setupOrder, setupIndex: 0, history: ['Place your first settlement.'], randomState: seed >>> 0,
  };
  if(newWorld&&options.newWorldPortSetup==='players'&&!options.preview&&initial.expansion){
   const tokens=initial.ports.map(({id,ratio,resourceId})=>({id,ratio,...(resourceId?{resourceId}:{})}));
   initial.expansion.portSetup={mode:'players',remaining:tokens};initial.ports=[];
  }
  if(forgotten){initial.forgotten=createForgottenRewards(world,seed,initial.developmentDeck);initial.ports=initial.forgotten.portTokens.map(p=>({...p}));}
  if(trains||fishing||attack||trade)initial.robberTileId='';
  if(trade){
   const deck:DevelopmentCardType[]=[...Array<DevelopmentCardType>(16).fill('knight'),...Array<DevelopmentCardType>(3).fill('roadBuilding'),...Array<DevelopmentCardType>(3).fill('swiftJourney'),...Array<DevelopmentCardType>(3).fill('victoryPoint')];
   const rand=seededRandom(seed^0x43415244);for(let i=deck.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[deck[i],deck[j]]=[deck[j]!,deck[i]!];}initial.developmentDeck=deck;
  }
  if(attack){
   const deck:AttackCard[]=[...Array<AttackCard>(4).fill('capture'),...Array<AttackCard>(14).fill('knighthood'),...Array<AttackCard>(4).fill('swiftKnight'),...Array<AttackCard>(4).fill('treason')];
   const rand=seededRandom(seed^0x43415244);
   for(let i=deck.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[deck[i],deck[j]]=[deck[j]!,deck[i]!];}
   initial.developmentDeck=deck;
  }
  if(fixedPirate){
    // Three players remove victory cards; four players use them as ship conversions.
    initial.developmentDeck=initial.developmentDeck.flatMap(card=>card==='victoryPoint'
      ?definitions.length===4?['knight' as DevelopmentCardType]:[]:[card]);
  }
  if(options.seafarersPreset==='pirate'&&initial.expansion){
    // The patrol fleet replaces the ordinary stationary pirate in this scenario.
    initial.expansion.pirateTileId='';
    initial.naval=createNavalScenario(initial);
    placeNavalStartingHarbors(initial);
  }
  if(initial.expansion&&modules.neutralVillages)initial.expansion.cloth=officialCloth?createOfficialCloth(world):createClothState(initial,islandLayout!.fogLandTileIds);
  return initial;
}

function refreshFogWorld(world:WorldGraph){
  for(const node of Object.values(world.nodes))node.buildable=node.adjacentTileIds.some(id=>world.tiles[id]?.terrainId!=='lake');
  for(const edge of Object.values(world.connections))edge.buildable=edge.kind==='perimeter'
    ?edge.adjacentTileIds.some(id=>world.tiles[id]?.terrainId!=='lake')
    :edge.adjacentTileIds.every(id=>world.tiles[id]?.terrainId!=='lake');
  world.elevation=generateElevation(world,world.elevation?.config);
}
function collectShipReward(state:GameState,edgeId:string,playerId:string){
 const reward=collectForgottenReward(state,edgeId,playerId);
 if(reward)emitGameEvent(state,{type:'ForgottenReward',playerId,targetId:edgeId,action:reward});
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
export function wonderDefinitions(state:GameState){
 return state.expansion?.preset==='officialWonders'?OFFICIAL_WONDERS:WONDERS_SCENARIO.wonders;
}
export function wonderEligible(state:GameState,playerId:string,id:string){
 if(state.expansion?.preset!=='officialWonders'){
  const w=WONDERS_SCENARIO.wonders.find(w=>w.id===id);return !!w&&wonderRequirement(state,playerId,w.requirement);
 }
 const buildings=Object.values(state.structures).filter(s=>s.ownerId===playerId);
 const cities=buildings.filter(s=>s.level===2);
 if(id==='greatWall'||id==='greatBridge')return buildings.some(s=>(WONDER_SITES[id] as readonly string[]).includes(s.nodeId));
 if(id==='grandTheater')return cities.length>=2;
 if(id==='grandCastle')return cities.length>=1&&(state.players.find(p=>p.id===playerId)?.victoryPoints??0)>=6;
 if(id==='grandMonument')return cities.some(s=>state.ports.some(p=>{const e=state.world.connections[p.connectionId];return e&&[e.fromNodeId,e.toNodeId].includes(s.nodeId)}))&&longestMaritimeRoute(maritimeState(state)!,playerId)>=5;
 return false;
}
export function wonderCost(state:GameState,level:number,id?:string):Partial<Record<ResourceId,number>>{
 if(state.expansion?.preset==='officialWonders')return {...OFFICIAL_WONDERS.find(w=>w.id===id)?.cost};

 const multiplier=resolveWonderBalance(state.wonderBalance).stageMultipliers[level]??1;
 return Object.fromEntries(Object.entries(WONDERS_SCENARIO.levelCost).map(([id,n])=>[id,n*multiplier]));
}
export function wonderBuildReason(state:GameState,playerId:string,id:string,checkAffordability=true){
  const wonder=wonderDefinitions(state).find(w=>w.id===id),wonders=state.expansion?.wonders;
  if(!wonder||!wonders)return 'Wonders are unavailable.';
  const existing=wonders[id];
  if(existing&&existing.ownerId!==playerId)return 'Another player has claimed this wonder.';
  if(existing?.level===WONDERS_SCENARIO.levels)return 'This wonder is complete.';
  if(Object.entries(wonders).some(([key,w])=>key!==id&&w.ownerId===playerId))return 'You may build only one wonder.';
  if(!existing&&!wonderEligible(state,playerId,id))return 'The wonder requirement is not met.';
  const player=state.players.find(p=>p.id===playerId);
  if(checkAffordability&&(!player||!canPay(player,wonderCost(state,existing?.level??0,id))))return 'Insufficient resources for the next wonder stage.';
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
  const structure = state.structures[nodeId]??knightAt(state,nodeId);
  return !RULESET.mechanics.opponentSettlementBlocksRoad || structure?.ownerId === playerId || !structure;
}
function roadConnected(state: GameState, playerId: string, connectionId: string) {
  const connection = state.world.connections[connectionId]!;
  return (ownsRoadNetworkAt(state, playerId, connection.fromNodeId) && roadCanExtendAt(state, playerId, connection.fromNodeId)) ||
    (ownsRoadNetworkAt(state, playerId, connection.toNodeId) && roadCanExtendAt(state, playerId, connection.toNodeId));
}
function structuresAndPieces(state: GameState, playerId: string, level?: 1 | 2) { return Object.values(state.structures).filter(structure => structure.ownerId === playerId && (level === undefined || (level===1?structure.level===1&&!structure.cityRuins:structure.level===2||!!structure.cityRuins))).length; }
function roadsOwned(state: GameState, playerId: string) { return Object.values(state.roads).filter(road => road.ownerId === playerId&&!road.bridge).length; }
function portTradeRatio(state: GameState, playerId: string, resource: ResourceId) {
  let ratio = RULESET.economy.bankTradeRatio;
  const ck=state.citiesKnights,merchant=ck?.merchant,fleet=ck?.merchantFleet;
  if(merchant?.ownerId===playerId&&state.world.tiles[merchant.tileId]?.deposits[0]?.resourceId===resource)ratio=2;
  if(fleet?.playerId===playerId&&fleet.turn===state.turnCount&&(fleet.goods??[fleet.good]).some(g=>g===resource))ratio=2;
  for (const port of state.ports) {
    if(state.forgotten?.portTokens.some(p=>p.id===port.id))continue;
    if (port.resourceId && port.resourceId !== resource) continue;
    const connection = state.world.connections[port.connectionId]!;
    if ([connection.fromNodeId, connection.toNodeId].some(nodeId => state.structures[nodeId]?.ownerId === playerId&&(!state.barbarianAttack||!attackBuildingConquered(state.world,state.barbarianAttack,nodeId)))) ratio = Math.min(ratio, port.ratio);
  }
  return ratio;
}
export function bankTradeRatioForPlayer(state: GameState, playerId: string, resource: ResourceId) { return portTradeRatio(state, playerId, resource); }
export function robberVictimsForTile(state: GameState, playerId: string, tileId: string) {
  const tile = state.world.tiles[tileId];
  if (!tile) return [] as Player[];
  const ownerIds = new Set<string>();
  for (const structure of Object.values(state.structures)) if (structure.ownerId !== playerId && state.world.nodes[structure.nodeId]?.adjacentTileIds.includes(tileId)) ownerIds.add(structure.ownerId);
  return state.players.filter(player => ownerIds.has(player.id) && (RESOURCE_IDS.some(resource => player.resources[resource] > 0)||!!state.citiesKnights&&Object.values(state.citiesKnights.commodities[player.id]!).some(n=>n>0)));
}
function countCards(cards: TradeBundle) { return Object.values(cards).reduce((total, value) => total + (value ?? 0), 0); }
function validTradeBundles(state:GameState,give:TradeBundle,receive:TradeBundle,giveGold=0,receiveGold=0){
 const valid=(bundle:TradeBundle)=>!!bundle&&Object.entries(bundle).every(([id,n])=>isResource(id)&&Number.isSafeInteger(n)&&n!>=0&&n!<=RULESET.economy.resourceCardsPerType);
 const goldValid=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=((state.rivers?.supply??state.barbarianAttack?.goldSupply??state.tradersTrade?.goldSupply??0)+(state.rivers?Object.values(state.rivers.gold).reduce((a,b)=>a+b,0):state.barbarianAttack?Object.values(state.barbarianAttack.gold).reduce((a,b)=>a+b,0):state.tradersTrade?Object.values(state.tradersTrade.gold).reduce((a,b)=>a+b,0):0));
 return valid(give)&&valid(receive)&&goldValid(giveGold)&&goldValid(receiveGold)&&!(giveGold&&receiveGold)&&
  countCards(give)+giveGold>0&&countCards(receive)+receiveGold>0&&!RESOURCE_IDS.some(id=>(give[id]??0)>0&&(receive[id]??0)>0);
}
function canPayTrade(state:GameState,player:Player,bundle:TradeBundle,gold=0){
 return canPay(player,bundle)&&(!gold||(state.rivers?.gold[player.id]??state.barbarianAttack?.gold[player.id]??state.tradersTrade?.gold[player.id]??0)>=gold);
}
function goodCount(state:GameState,id:string,good:GoodId):number {
 return isCommodity(good)?state.citiesKnights?.commodities[id]?.[good]??0:state.players.find(p=>p.id===id)?.resources[good]??0;
}
function goodBank(state:GameState,good:GoodId):number {
 return isCommodity(good)?state.citiesKnights?.commodityBank[good]??0:state.bank[good];
}
function changeGood(state:GameState,id:string,good:GoodId,amount:number) {
 if(isCommodity(good))state.citiesKnights!.commodities[id]![good]+=amount;
 else state.players.find(p=>p.id===id)!.resources[good]+=amount;
}
function changeGoodBank(state:GameState,good:GoodId,amount:number) {
 if(isCommodity(good))state.citiesKnights!.commodityBank[good]+=amount;
 else state.bank[good]+=amount;
}
function canPayGoods(state:GameState,id:string,bundle:GoodsBundle) {
 return validGoodsBundle(bundle)&&Object.entries(bundle).every(([g,n])=>goodCount(state,id,g as GoodId)>=n!);
}
function validGoodsOffer(give:GoodsBundle,receive:GoodsBundle) {
 return validGoodsBundle(give)&&validGoodsBundle(receive)&&!GOODS_IDS.some(g=>(give[g]??0)>0&&(receive[g]??0)>0);
}
function goodsRatio(state:GameState,id:string,good:GoodId) {
 if(state.citiesKnights?.merchantFleet?.playerId===id&&state.citiesKnights.merchantFleet.turn===state.turnCount&&(state.citiesKnights.merchantFleet.goods??[state.citiesKnights.merchantFleet.good]).includes(good))return 2;
 const merchant=state.citiesKnights?.merchant;if(merchant?.ownerId===id&&state.world.tiles[merchant.tileId]?.deposits[0]?.resourceId===good)return 2;
 const ordinary=isCommodity(good)?(state.ports.some(p=>!p.resourceId&&[state.world.connections[p.connectionId]!.fromNodeId,state.world.connections[p.connectionId]!.toNodeId].some(n=>state.structures[n]?.ownerId===id))?3:4):portTradeRatio(state,id,good);
 return goodsBankRatio(state.citiesKnights!,id,good,ordinary);
}
function openRoad(state:GameState,id:string):boolean {
 const road=state.roads[id],edge=state.world.connections[id];if(!road||!edge)return false;
 const owner=road.ownerId;
 const others=Object.values(state.roads).filter(r=>r.connectionId!==id&&r.ownerId===owner);
 const ends=(connectionId:string)=>{const e=state.world.connections[connectionId]!;return [e.fromNodeId,e.toNodeId];};
 const endpoints=[edge.fromNodeId,edge.toNodeId];
 if(endpoints.some(node=>!state.structures[node]&&!knightAt(state,node)&&!others.some(r=>ends(r.connectionId).includes(node))))return true;
 // A loop with no anchor is open. When it returns to its sole building or
 // knight, only the two roads touching that anchor may be moved.
 const visited=new Set([endpoints[0]!]),queue=[endpoints[0]!];
 while(queue.length){
  const node=queue.pop()!;
  for(const other of others){
   const pair=ends(other.connectionId);if(!pair.includes(node))continue;
   const next=pair[0]===node?pair[1]!:pair[0]!;
   if(!visited.has(next)){visited.add(next);queue.push(next);}
  }
 }
 if(!visited.has(endpoints[1]!))return false;
 const anchors=[...visited].filter(node=>state.structures[node]?.ownerId===owner||knightAt(state,node)?.ownerId===owner);
 return anchors.length===0||anchors.length===1&&endpoints.includes(anchors[0]!);
}
function queueRetreat(state:GameState,knight:Knight) {
 delete state.citiesKnights!.knights[knight.id];
 const destinations=knightDestinations(state,knight,false);
 if(destinations.length)state.citiesKnights!.decisions.push({kind:'retreat',playerId:knight.ownerId,knight,destinations});
}
function progressTerrainCount(state:GameState,id:string,terrain:'farmland'|'mountain'):number {
 const tiles=new Set(Object.values(state.structures).filter(s=>s.ownerId===id)
  .flatMap(s=>state.world.nodes[s.nodeId]!.adjacentTileIds)
  .filter(tile=>state.world.tiles[tile]?.terrainId===terrain));
 return tiles.size;
}
function progressReason(state:GameState,id:string,cardId:string,c:ProgressChoices):string|undefined {
 const ck=state.citiesKnights!,card=ck.hands[id]?.find(x=>x.id===cardId);
 if(!card||!c||typeof c!=='object')return 'Choose a progress card in your hand.';
 if(card.type==='alchemy'){
  if(ck.forcedDice)return 'The dice have already been selected for this turn.';
  const validDie=(n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=6;
  if(state.turnStep!=='awaitRoll'||!Array.isArray(c.dice)||c.dice.length!==2||!validDie(c.dice[0])||!validDie(c.dice[1]))return 'Choose two dice before rolling.';
  return;
 }
 if(state.turnStep!=='actions')return 'Play this card during your action phase.';
 const player=state.players.find(p=>p.id===id)!;
 const ownCity=(node?:string)=>!!node&&state.structures[node]?.ownerId===id&&state.structures[node]?.level===2;
 switch(card.type) {
  case 'crane': {
   if(!c.track||!DEVELOPMENT_TRACKS.includes(c.track))return 'Choose a development track.';
   const cost=improvementCost(c.track,ck.improvements[id]![c.track]);
   if(!cost)return 'That track is complete.';
   const projected={...state,citiesKnights:structuredClone(ck)};
   projected.citiesKnights.commodities[id]![cost.commodity]++;
   return legal(projected,{type:'improveCity',playerId:id,track:c.track,nodeId:c.nodeId});
  }
  case 'engineering':
   if(!ownCity(c.nodeId)||ck.walls.includes(c.nodeId!)||ck.walls.filter(n=>state.structures[n]?.ownerId===id).length>=3)return 'Choose a city eligible for a wall.';
   return;
  case 'medicine':
   if(Object.values(state.structures).some(s=>s.ownerId===id&&s.cityRuins))return 'Restore your pillaged city before upgrading another settlement.';
   if(!c.nodeId||state.structures[c.nodeId]?.ownerId!==id||state.structures[c.nodeId]?.level!==1||structuresAndPieces(state,id,2)>=RULESET.pieces.cities)return 'Choose an eligible settlement.';
   if(!canPay(player,{wheat:1,ore:2}))return 'You need one wheat and two ore.';
   return;
  case 'irrigation':case 'mining': {
   const terrain=card.type==='irrigation'?'farmland':'mountain';
   if(!progressTerrainCount(state,id,terrain))return `Your buildings must border a ${terrain==='farmland'?'field':'mountain'} hex.`;
   return;
  }
  case 'inventor': {
   const tiles=Array.isArray(c.tileIds)?[state.world.tiles[c.tileIds[0]!],state.world.tiles[c.tileIds[1]!]]:undefined;
   if(!tiles||c.tileIds!.length!==2||tiles[0]?.id===tiles[1]?.id||tiles.some(t=>!t?.numberToken||[2,6,8,12].includes(t.numberToken)))return 'Choose two eligible number tokens.';
   return;
  }
  case 'roadBuilding': {
   if(!c.connectionIds||!c.connectionIds.length||c.connectionIds.length>2)return 'Choose one or two roads.';
   const projected={...state,roads:{...state.roads}};
   for(const connectionId of c.connectionIds){
    const reason=legal(projected,{type:'buildRoad',playerId:id,connectionId},false);if(reason)return reason;
    projected.roads[connectionId]={id:'r:'+connectionId,connectionId,ownerId:id};
   }
   return;
  }
  case 'smithing': {
   if(!c.knightIds||!c.knightIds.length||c.knightIds.length>2||new Set(c.knightIds).size!==c.knightIds.length)return 'Choose up to two different knights.';
   const projected={...state,citiesKnights:structuredClone(ck),players:state.players.map(p=>({...p,resources:{...p.resources}}))};
   projected.players.find(p=>p.id===id)!.resources.ore+=2;projected.players.find(p=>p.id===id)!.resources.wool+=2;
   for(const knightId of c.knightIds){
    const reason=legal(projected,{type:'promoteKnight',playerId:id,knightId});if(reason)return reason;
    const k=projected.citiesKnights.knights[knightId]!;k.strength=(k.strength+1) as 2|3;k.promotedTurn=state.turnCount;
   }
   return;
  }
  case 'merchant':
   if(!c.tileIds||c.tileIds.length!==1||!state.world.tiles[c.tileIds[0]!]||state.world.tiles[c.tileIds[0]!]!.terrainId==='lake'||!Object.values(state.structures).some(s=>s.ownerId===id&&state.world.nodes[s.nodeId]!.adjacentTileIds.includes(c.tileIds![0]!)))return 'Choose a land hex beside your building.';
   return;
  case 'merchantFleet':case 'resourceMonopoly':case 'tradeMonopoly':
   if(!c.good||!GOODS_IDS.includes(c.good)||card.type==='resourceMonopoly'&&isCommodity(c.good)||card.type==='tradeMonopoly'&&!isCommodity(c.good))return 'Choose an eligible good.';
   return;
  case 'encouragement':
   if(!Object.values(ck.knights).some(k=>k.ownerId===id&&!k.active))return 'You need an inactive knight to activate.';
   return;
  case 'espionage':
   if(!c.targetPlayerId||c.targetPlayerId===id||!ck.hands[c.targetPlayerId]?.length||c.targetCardId&&!ck.hands[c.targetPlayerId]?.some(x=>x.id===c.targetCardId))return 'Choose another player with a progress card.';
   return;
  case 'taxation':
   if(!ck.firstInvasion||!c.tileIds||c.tileIds.length!==1||!state.world.tiles[c.tileIds[0]!]||state.world.tiles[c.tileIds[0]!]!.terrainId==='lake'||c.tileIds[0]===state.robberTileId)return 'Choose a different land hex after the first invasion.';
   return;
  case 'diplomacy': {
   const road=c.connectionIds?.[0];if(!road||!openRoad(state,road))return 'Choose an open road.';
   if(c.connectionIds!.length>2)return 'Choose at most one replacement road.';
   if(c.connectionIds!.length===2){
    if(state.roads[road]?.ownerId!==id)return 'Only your own road may be replaced.';
    const projected={...state,roads:{...state.roads}};delete projected.roads[road];
    return legal(projected,{type:'buildRoad',playerId:id,connectionId:c.connectionIds![1]!},false);
   }
   return;
  }
  case 'intrigue': {
   const k=c.knightIds?.length===1?ck.knights[c.knightIds[0]!]:undefined;
   if(!k||k.ownerId===id||!onOwnedRoad(state,id,k.nodeId))return 'Choose an opposing knight on your road.';
   return;
  }
  case 'treason':
   if(!c.targetPlayerId||c.targetPlayerId===id||!Object.values(ck.knights).some(k=>k.ownerId===c.targetPlayerId))return 'Choose an opponent with a knight.';
   return;
  case 'sabotage':case 'wedding':
   if(!state.players.some(p=>p.id!==id&&(card.type==='sabotage'?p.victoryPoints>=player.victoryPoints:p.victoryPoints>player.victoryPoints)))
    return card.type==='sabotage'?'No opponent has at least as many victory points.':'No opponent has more victory points.';
   return;
  case 'commercialHarbor': {
   const offers=Object.entries(c.harborOffers??{});
   if(offers.some(([p,g])=>p===id||!state.players.some(x=>x.id===p)||isCommodity(g)||!GOODS_IDS.includes(g)))return 'Choose a resource offer for each selected opponent.';
   for(const g of GOODS_IDS)if(offers.filter(([,v])=>v===g).length>goodCount(state,id,g))return 'You cannot pay all offers.';
   return;
  }
  case 'guildDues':
   if(!c.targetPlayerId||!state.players.some(p=>p.id===c.targetPlayerId&&p.victoryPoints>player.victoryPoints))return 'Choose a player with more victory points.';
   if(c.goods&&(!validGoodsBundle(c.goods)||!canPayGoods(state,c.targetPlayerId,c.goods)||countCards(c.goods)!==Math.min(2,GOODS_IDS.reduce((n,g)=>n+goodCount(state,c.targetPlayerId!,g),0))))return 'Choose up to two available goods from the target.';
   return;
  default:return 'This card effect is not implemented yet.';
 }
}
function legal(state: GameState, command: GameCommand, checkAffordability = true): string | undefined {
  if (!command || typeof command !== 'object') return 'Unknown command.';
  if (state.phase === 'finished') return 'This game has ended.';
  const ballot=state.merchantTrains?.ballot;
  if(ballot){
   const activeIndex=state.players.findIndex(p=>p.id===ballot.activeId);
   const destinations=wagonDestinations(state.world,state.merchantTrains!);
   if(ballot.chooserId){
    if(command.type==='placeWagon'&&command.playerId===ballot.chooserId&&destinations.some(d=>d.edgeId===command.edgeId))return;
   }else if(ballot.allocating){
    if(command.type==='assignWagonVote'&&command.playerId===unassignedWagonVoter(ballot)&&destinations.some(d=>d.edgeId===command.edgeId))return;
   }else if(command.type==='voteWagon'&&command.playerId===state.players[(activeIndex+ballot.votes.length)%state.players.length]?.id){
    const p=state.players.find(p=>p.id===command.playerId)!;
    if(!Number.isSafeInteger(command.wheat)||!Number.isSafeInteger(command.wool)||command.wheat<0||command.wool<0||command.wheat>p.resources.wheat||command.wool>p.resources.wool)return 'Bid only wheat and wool you hold.';
    if(command.edgeId!==undefined&&(command.wheat+command.wool===0||!destinations.some(d=>d.edgeId===command.edgeId)))return 'Choose a legal wagon location for your bid.';
    return;
   }
   return 'Resolve the wagon vote first.';
  }
  if(command.type==='voteWagon'||command.type==='placeWagon'||command.type==='assignWagonVote')return 'No wagon vote is pending.';
  if(command.type==='spendFish'||command.type==='passBoot'){
   const fishing=state.fishing,player=activePlayer(state);
   if(!fishing||state.phase!=='playing'||state.turnStep!=='actions'||command.playerId!==player.id)return 'Fish actions are available during your action phase.';
   if(command.type==='passBoot'){
    const target=state.players.find(p=>p.id===command.toPlayerId);
    if(fishing.bootOwnerId!==player.id||!target||target.id===player.id||target.victoryPoints<player.victoryPoints)return 'Choose another player with at least as many visible points.';
    return;
   }
   const cost=FISH_COSTS[command.action],hand=fishing.hands[player.id]!;
   if(typeof cost!=='number'||!Array.isArray(command.indices)||!command.indices.length||new Set(command.indices).size!==command.indices.length||
    command.indices.some(i=>!Number.isSafeInteger(i)||i<0||i>=hand.length)||
    command.indices.reduce((n,i)=>n+hand[i]!,0)<cost)return 'Select enough fish tokens for this action.';
   if(command.action==='removeRobber'&&!state.robberTileId)return 'The robber is already off the board.';
   if(command.action==='steal'&&!state.players.some(p=>p.id===command.targetPlayerId&&p.id!==player.id&&countCards(p.resources)>0))return 'Choose an opponent with resources.';
   if(command.action==='takeResource'&&(!command.resource||!isResource(command.resource)||!state.bank[command.resource]))return 'Choose an available resource.';
   if(command.action==='road'&&(!command.connectionId||legal({...state,freeRoadsRemaining:1},{type:'buildRoad',playerId:player.id,connectionId:command.connectionId})))return 'Choose a legal road location.';
   if(command.action==='development'&&!state.developmentDeck.length)return 'No development cards remain.';
   return;
  }
  const trade=state.tradersTrade;
  if(command.type==='upgradeTradeWagon'||command.type==='finishTradeWagon'||command.type==='moveTradeWagon'||
   command.type==='moveTradeBarbarian'||command.type==='driveTradeBarbarian'||command.type==='tradeGold'||command.type==='tradeSwiftJourney'){
   if(!trade||state.phase!=='playing'||command.playerId!==activePlayer(state).id)return 'Traders & Barbarians action unavailable.';
   if(state.pendingTrade||state.pendingGoodsTrade)return 'Resolve the pending trade first.';
   const p=activePlayer(state),w=trade.wagons[p.id]!;
   if(command.type==='upgradeTradeWagon'){
    const cost=WAGON_UPGRADE_COSTS[w.level];
    return state.turnStep==='actions'&&cost&&canPay(p,cost)?undefined:'You cannot upgrade this wagon now.';
   }
   if(command.type==='tradeGold'){
    if(state.turnStep!=='actions'||!isResource(command.resource))return 'Trade gold during your action phase.';
    return command.buy?trade.gold[p.id]!>=2&&trade.goldPurchases[p.id]!<2&&state.bank[command.resource]>0?undefined:'Two gold and an available purchase are required.'
     :p.resources[command.resource]>=portTradeRatio(state,p.id,command.resource)&&trade.goldSupply>0?undefined:'Insufficient resources.';
   }
   if(command.type==='moveTradeBarbarian'){
    if(state.turnStep!=='tradeBarbarian'||!trade.pendingBarbarian||!trade.barbarians[command.barbarianId])return 'No barbarian movement is pending.';
    if(Object.values(trade.barbarians).includes(command.edgeId)||!tradeEdgeCost(state.world,trade,state.roads,p.id,command.edgeId))return 'Choose an empty edge.';
    return;
   }
   if(state.turnStep!=='tradeMove')return 'Move the wagon during the end-of-turn phase.';
   if(command.type==='tradeSwiftJourney'){
    const card=p.developmentCards.find(c=>c.id===command.cardId&&c.type==='swiftJourney'&&!c.played&&c.boughtTurn<state.turnCount);
    return card&&!state.devCardPlayedThisTurn&&!w.arrived&&w.journeys===1?undefined:'Use an eligible Swift Journey card.';
   }
   if(command.type==='finishTradeWagon')return;
   if(command.type==='moveTradeWagon'){
    const move=tradeWagonMoves(state.world,trade,state.roads,p.id,p.resources.wheat).find(m=>m.edgeId===command.edgeId);
    return move&&!!move.extend===!!command.extend?undefined:'Choose an affordable adjacent edge.';
   }
   const origin=state.world.connections[trade.barbarians[command.barbarianId]??''];
   if(!origin||w.level===0||w.attempted.includes(command.barbarianId)||
    ![origin.fromNodeId,origin.toNodeId].includes(w.nodeId)||Object.values(trade.barbarians).includes(command.edgeId)||
    !tradeEdgeCost(state.world,trade,state.roads,p.id,command.edgeId))return 'Choose an adjacent barbarian and an empty destination.';
   return;
  }
  if(trade&&(state.turnStep==='tradeMove'||state.turnStep==='tradeBarbarian'))return 'Resolve the pending transportation action first.';
  const attack=state.barbarianAttack;
  if(command.type==='playAttackCard'||command.type==='moveAttackKnight'||command.type==='finishAttack'||command.type==='attackGold'||command.type==='attackSteal'){
   if(!attack||state.phase!=='playing'||command.playerId!==activePlayer(state).id)return 'Barbarian Attack action unavailable.';
   if(state.pendingTrade||state.pendingGoodsTrade)return 'Resolve the pending trade first.';
   const p=activePlayer(state);
   if(command.type==='playAttackCard'){
    if(state.turnStep!=='attackCard'||!attack.pendingCard)return 'No development card is awaiting resolution.';
    return attackCardChoices(state.world,attack,p.id).some(c=>sameAttackChoice(c,command))?undefined:'Choose a legal card effect.';
   }
   if(command.type==='moveAttackKnight'){
    if(state.turnStep!=='attackMove')return 'Move knights in the end-of-turn phase.';
    return attackMoveOptions(state.world,attack,p.id,p.resources.wheat).some(c=>c.knightId===command.knightId&&c.edgeId===command.edgeId&&!!c.fast===!!command.fast)?undefined:'Choose a reachable unoccupied edge.';
   }
   if(command.type==='finishAttack'){
    if(state.turnStep!=='attackMove')return 'No knight movement phase is pending.';
    if(Object.values(attack.knights).some(k=>k.ownerId===p.id&&attack.moving?.remaining[k.id]&&state.world.connections[k.edgeId]?.adjacentTileIds.includes(attack.castleId)))return 'Move your knights off the castle first.';
    return;
   }
   if(command.type==='attackSteal'){
    if(state.turnStep!=='attackSteal')return 'No theft is pending.';
    return state.players.some(o=>o.id===command.targetPlayerId&&o.id!==p.id&&countCards(o.resources)>0)||!state.players.some(o=>o.id!==p.id&&countCards(o.resources)>0)&&!command.targetPlayerId?undefined:'Choose an opponent with resources.';
   }
   if(state.turnStep!=='actions'||!isResource(command.resource))return 'Trade gold during your action phase.';
   if(command.buy)return attack.gold[p.id]!>=2&&state.bank[command.resource]>0&&attack.goldPurchases[p.id]!<2?undefined:'You need two gold and an available purchase.';
   const ratio=portTradeRatio(state,p.id,command.resource);
   return p.resources[command.resource]>=ratio&&attack.goldSupply>0?undefined:'You cannot exchange these resources for gold.';
  }
  if(attack&&state.turnStep==='attackCard'||attack&&state.turnStep==='attackMove'||attack&&state.turnStep==='attackSteal')return 'Resolve the pending Barbarian Attack action first.';
  const decision=state.citiesKnights?.decisions[0];
  if(decision) {
   if(command.playerId!==decision.playerId)return 'Resolve the pending expansion decision first.';
   if(decision.kind==='guildDues'&&command.type==='chooseGuildDues'&&validGoodsBundle(command.goods)&&canPayGoods(state,decision.targetPlayerId,command.goods)&&countCards(command.goods)===decision.amount)return;
   if(decision.kind==='espionage'&&command.type==='chooseEspionage'&&(command.cardId===undefined||state.citiesKnights!.hands[decision.targetPlayerId]?.some(c=>c.id===command.cardId)))return;
   if(decision.kind==='giveGoods'&&command.type==='giveGoods'&&
      (decision.amount===0&&!Object.keys(command.goods??{}).length||canPayGoods(state,command.playerId,command.goods)&&countCards(command.goods)===decision.amount))return;
   if(decision.kind==='harbor'&&command.type==='harborGoods'&&isCommodity(command.commodity)&&goodCount(state,command.playerId,command.commodity)>0&&goodCount(state,decision.recipientId,decision.offered)>0)return;
   if(decision.kind==='treason'&&command.type==='treasonRemove'&&state.citiesKnights!.knights[command.knightId]?.ownerId===command.playerId)return;
   if(decision.kind==='treasonPlace'&&command.type==='treasonPlace'){
    if(!command.nodeId)return;
    if(decision.nodes.includes(command.nodeId)&&[1,2,3].includes(command.strength??0)&&command.strength!<=decision.strength&&knightSupply(state,command.playerId,command.strength!)>0)return;
   }
   if(decision.kind==='retreat'&&command.type==='retreatKnight'&&decision.destinations.includes(command.nodeId))return;
   if(decision.kind==='pillage'&&command.type==='choosePillage'&&decision.nodes.includes(command.nodeId))return;
   if(decision.kind==='reward'&&command.type==='chooseReward'&&decision.tracks.includes(command.track))return;
   if(decision.kind==='progressDiscard'&&command.type==='discardProgress'&&state.citiesKnights!.hands[command.playerId]!.some(c=>c.id===command.cardId))return;
   return 'Resolve the pending expansion decision first.';
  }
  if(['playProgress','recruitKnight','activateKnight','promoteKnight','moveKnight','chaseRobber','retreatKnight','buildWall','choosePillage','chooseReward','discardProgress'].includes(command.type)&&!state.citiesKnights)return 'Cities & Knights is not enabled.';
  if(command.type==='discardProgress'&&state.citiesKnights&&state.turnStep==='actions'&&command.playerId===activePlayer(state).id&&state.citiesKnights.hands[command.playerId]!.length>4&&state.citiesKnights.hands[command.playerId]!.some(c=>c.id===command.cardId))return;
  if(['chooseGuildDues','chooseEspionage','retreatKnight','choosePillage','chooseReward','discardProgress','giveGoods','harborGoods','treasonRemove','treasonPlace'].includes(command.type))return 'No expansion decision is pending.';

  if(state.pendingGoodsTrade) {
   const offer=state.pendingGoodsTrade;
   if(command.type==='cancelGoodsTrade'&&command.playerId===activePlayer(state).id)return;
   if(command.playerId!==offer.to)return 'Wait for the trade response.';
   if(command.type==='respondGoodsTrade') {
    if(command.response==='reject')return;
    if(command.response!=='accept'||!canPayGoods(state,offer.from,offer.give)||!canPayGoods(state,offer.to,offer.receive))return 'The trade cannot be paid.';
    return;
   }
   if(command.type==='counterGoodsTrade'&&validGoodsOffer(command.give,command.receive)&&canPayGoods(state,offer.to,command.give))return;
   return 'Respond to the pending trade first.';
  }
  if(['respondGoodsTrade','counterGoodsTrade','cancelGoodsTrade'].includes(command.type))return 'There is no pending goods trade.';
  if(['improveCity','bankTradeGoods','offerGoodsTrade'].includes(command.type)&&!state.citiesKnights)return 'Cities & Knights is not enabled.';

  if(state.pendingTrade){
   const offer=state.pendingTrade;
   if(command.type==='cancelTrade'&&command.playerId===activePlayer(state).id)return;
   if(command.playerId!==offer.to)return 'Wait for the trade response.';
   if(command.type==='respondTrade'){
    if(command.response==='reject')return;
    if(command.response!=='accept')return 'Invalid trade response.';
    const from=state.players.find(p=>p.id===offer.from),to=state.players.find(p=>p.id===offer.to);
    if(!from||!to||!canPayTrade(state,from,offer.give,offer.giveGold)||!canPayTrade(state,to,offer.receive,offer.receiveGold))return 'A player no longer has the offered goods.';
    return;
   }
   if(command.type==='counterTrade'){
    const from=state.players.find(p=>p.id===offer.to),to=state.players.find(p=>p.id===offer.from);
    if(!validTradeBundles(state,command.give,command.receive,command.giveGold,command.receiveGold)||!from||!to||!canPayTrade(state,from,command.give,command.giveGold))return 'Invalid counteroffer or insufficient goods.';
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
  if(command.type==='discardGoods') {
   if(!state.citiesKnights||state.turnStep!=='discard'||!canPayGoods(state,command.playerId,command.goods)||countCards(command.goods)!==state.pendingDiscards[command.playerId])return 'Choose the required goods to discard.';
   return;
  }
  if (command.type === 'discardResources') {
    if(state.citiesKnights)return 'Discard resources and commodities together.';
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
    if(state.expansion?.portSetup?.remaining.length){
      if(command.type==='placeNewWorldPort'&&newWorldPortOptions(state.world,state.ports).includes(command.connectionId))return;
      return 'Place the drawn port on an unoccupied coastal edge first.';
    }
    if(state.expansion?.clothRobberPending){
      if(command.type==='chooseClothRobber'&&CLOTH_MAIN.includes(command.tileId)&&state.world.tiles[command.tileId]?.numberToken===12)return;
      return 'Choose a mainland hex numbered 12 for the robber first.';
    }
    if (command.type === 'buildSettlement') {
      if (state.pendingSetupSettlementNodeId) return 'Place the road beside your new settlement first.';
      if(state.tradersTrade&&!adjacentConnections(state.world,command.nodeId).some(e=>validConnection(state,e.id)&&!state.roads[e.id]))return 'Choose a location with an available road edge.';
      if (!validNode(state, command.nodeId)) return 'That location cannot hold a settlement.';
      if(fortressAt(state,command.nodeId))return 'A pirate fortress occupies this location.';
    if(state.naval&&state.world.nodes[command.nodeId]?.adjacentTileIds.some(id=>state.expansion?.pirateIslandTileIds?.includes(id))){
     const beach=state.naval.fortresses[player.id]?.beachheadNodeId;
     const adjacentShip=navalReachesNode(state,player.id,command.nodeId);
     if(command.nodeId!==beach||!adjacentShip)return 'Reach your beachhead before building on the pirate island.';
    }
      if(visibleClothVillage(state,command.nodeId))return 'A neutral village occupies this location.';
      if(state.expansion&&!isMainIslandNode(state,command.nodeId))return 'Start on the main island.';
      if (state.structures[command.nodeId]||knightAt(state,command.nodeId)) return 'That location is occupied.';
      if (violatesSettlementSpacing(state, command.nodeId)) return 'Settlements must be at least two geographic connections apart.';
      if (structuresAndPieces(state, player.id, 1) >= RULESET.pieces.settlements && !state.citiesKnights) return 'You have no settlements left to place.';
      if(state.citiesKnights&&state.setupIndex>=state.players.length&&structuresAndPieces(state,player.id,2)>=RULESET.pieces.cities)return 'No cities remain.';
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
      if(state.rivers?.bridgeSiteIds.includes(command.connectionId))return 'Place a bridge here after setup.';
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
    if(state.expansion?.cloth?.official===true&&CLOTH_SMALL.includes(command.tileId))return 'The robber cannot visit the cloth islands.';
    if((state.forgotten||state.merchantTrains?.variant==='caravans')&&state.world.tiles[command.tileId]?.numberToken===undefined)return 'Move the robber to a numbered hex.';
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
    if(state.expansion.cloth?.official===true&&!state.expansion.cloth?.villages.some(v=>v.connectedPlayerIds.includes(player.id)))return 'Establish a cloth trade route before moving the pirate.';
    if(command.stealCloth&&(state.expansion.preset!=='cloth'||!command.stealFromPlayerId||!(state.expansion.cloth?.holdings[command.stealFromPlayerId]??0)))return 'That player has no cloth to steal.';
    if(state.world.tiles[command.tileId]?.terrainId!=='lake'||state.expansion.fogTiles?.[command.tileId]||command.tileId===state.expansion.pirateTileId)return 'Choose a different known sea hex.';
    const victims=pirateVictims(state,command.tileId,player.id);
    if(victims.length&&!victims.some(p=>p.id===command.stealFromPlayerId)||!victims.length&&command.stealFromPlayerId)return 'Choose an eligible pirate victim.';
    return;
  }
  // Explore from a known edge that reaches an unexplored vertex. An edge
  // bordering an unknown hex could become inland after discovery, stranding a
  // ship on land. This rule depends only on visibility, never hidden terrain.
  if(state.expansion?.preset!=='fogIslands'&&state.expansion?.fogTiles&&(command.type==='buildRoad'||command.type==='buildShip'||command.type==='moveShip')){
    const edge=state.world.connections[command.connectionId];
    if(edge?.adjacentTileIds.some(id=>!!state.expansion?.fogTiles?.[id]))return 'Explore from an adjacent known edge first.';
  }
  const progressBeforeRoll=command.type==='playProgress'&&state.turnStep==='awaitRoll';
  const knightBeforeRoll = command.type === 'playDevelopmentCard' && state.turnStep === 'awaitRoll' && player.developmentCards.some(card => card.id === command.cardId && card.type === 'knight' && !card.played);
  const preRollActionsAllowed = !RULESET.mechanics.rollBeforeBuilding && state.turnStep === 'awaitRoll';
  if(command.type==='fleetSteal'){
   if(!state.naval||state.turnStep!=='chooseFleetVictim')return 'No fleet theft is pending.';
   if(command.victimId&&!state.players.some(p=>p.id===command.victimId&&p.id!==player.id&&countCards(p.resources)>0))return 'Choose an opponent with resources.';
   return;
  }
  if (state.turnStep !== 'actions' && !knightBeforeRoll && !progressBeforeRoll && !preRollActionsAllowed) return state.turnStep === 'discard' ? 'Discard the required cards first.' : state.turnStep === 'moveRobber' ? 'Move the robber first.' : 'Roll the dice before building.';
  if(command.type==='offerTrade'){
   if(state.turnStep!=='actions'||command.toPlayerId===player.id||!state.players.some(p=>p.id===command.toPlayerId))return 'Choose another player during your action phase.';
   if(!validTradeBundles(state,command.give,command.receive,command.giveGold,command.receiveGold)||!canPayTrade(state,player,command.give,command.giveGold))return 'Invalid offer or insufficient goods.';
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
  if (command.type === 'endTurn') {if(state.forgotten?.heldPorts[player.id]?.some(p=>forgottenPortOptions(state,player.id,p.id).length))return 'Place your available collected ports first.';if(state.citiesKnights&&state.citiesKnights.hands[player.id]!.length>4)return 'Play or return progress cards until you have four.';return state.naval&&!navalAttackReason(state,player.id)?'Resolve your fortress encounter before ending the turn.':undefined;}
  if(command.type==='buildBridge'){
    if(!state.rivers?.bridgeSiteIds.includes(command.connectionId))return 'Choose a river bridge site.';
    if(state.roads[command.connectionId])return 'That bridge site is occupied.';
    if(!roadConnected(state,player.id,command.connectionId))return 'Connect the bridge to your network.';
    if(Object.values(state.roads).filter(r=>r.ownerId===player.id&&r.bridge).length>=RIVER_BRIDGES_PER_PLAYER)return 'You have no bridges left.';
    if(checkAffordability&&!canPay(player,RIVER_BRIDGE_COST))return 'You need two brick and one wood for a bridge.';
    return;
  }
  if(command.type==='riverBuyResource'||command.type==='riverSellResource'){
    const river=state.rivers;if(!river||state.turnStep!=='actions'||!isResource(command.resource))return 'River gold trading is unavailable.';
    if(command.type==='riverBuyResource'){
      if(river.gold[player.id]!<2||!state.bank[command.resource])return 'You need two gold and an available resource.';
      if(river.goldPurchases[player.id]!>=2)return 'You may buy two resources with gold per turn.';
    }else if(player.resources[command.resource]<portTradeRatio(state,player.id,command.resource)||!river.supply)return 'Not enough resources or gold in supply.';
    return;
  }
  if(command.type==='harborOffer'){
   const harbor=state.citiesKnights?.commercialHarbor;
   if(!harbor||harbor.playerId!==player.id||harbor.turn!==state.turnCount||state.turnStep!=='actions')return 'Activate Commercial Harbor this turn first.';
   if(command.targetPlayerId===player.id||!state.players.some(p=>p.id===command.targetPlayerId)||harbor.offeredTo.includes(command.targetPlayerId))return 'Choose a player who has not received an offer.';
   if(!isResource(command.resource)||!player.resources[command.resource])return 'Choose a resource you hold.';
   return;
  }
  if(command.type==='claimWonder'){
   if(state.expansion?.preset!=='officialWonders')return 'Wonder claiming is unavailable.';
   if(state.expansion.wonders?.[command.wonderId])return 'This wonder is already claimed.';
   return wonderBuildReason(state,player.id,command.wonderId,false);
  }
  if(command.type==='buildWonder'&&state.expansion?.preset==='officialWonders'&&!state.expansion.wonders?.[command.wonderId])return 'Claim this wonder before building.';
  if(command.type==='buildWonder')return wonderBuildReason(state,player.id,command.wonderId,checkAffordability);
  if(command.type==='placeForgottenPort')return state.forgotten&&forgottenPortOptions(state,player.id,command.portId).includes(command.connectionId)?undefined:'Choose an available coastal edge beside your settlement.';
  if(command.type==='buildShip'){
    const sea=maritimeState(state);if(!sea)return 'Ships are only available in Seafarers.';
    const reason=shipPlacementReason(sea,player.id,command.connectionId);if(reason)return reason;
    const navalReason=navalShipPlacementReason(state,player.id,command.connectionId);if(navalReason)return navalReason;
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
    return shipPlacementReason({...sea,ships:remaining},player.id,command.connectionId)??navalShipPlacementReason(state,player.id,command.connectionId,command.fromConnectionId);
  }
  if(attack){
   const adjacent=command.type==='buildRoad'?state.world.connections[command.connectionId]?.adjacentTileIds:
    command.type==='buildSettlement'||command.type==='upgrade'?state.world.nodes[command.nodeId]?.adjacentTileIds:undefined;
   if(adjacent?.some(id=>attackConquered(attack,id)))return 'You cannot build beside a conquered hex.';
  }
  if (command.type === 'buildRoad') {
    if(state.rivers?.bridgeSiteIds.includes(command.connectionId))return 'Use a bridge at this river crossing.';
    if (!validConnection(state, command.connectionId)) return 'That connection cannot hold a road.';
    if (state.roads[command.connectionId]||state.expansion?.ships[command.connectionId]) return 'A route already occupies that connection.';
    if (!roadConnected(state, player.id, command.connectionId)) return 'Connect the road to your network; an opponent settlement blocks it.';
    if (roadsOwned(state, player.id) >= RULESET.pieces.roads) return 'You have no roads left to place.';
    const free = state.freeRoadsRemaining > 0;
    if (!free && checkAffordability && !canPay(player, RULESET.construction.road)) return 'You need one wood and one brick for a road.';
    return;
  }
  if (command.type === 'buildSettlement') {
    if(state.expansion?.cloth?.official===true&&state.world.nodes[command.nodeId]?.adjacentTileIds.some(id=>CLOTH_SMALL.includes(id)))return 'You cannot settle on the cloth islands.';
    if(state.forgotten&&!state.world.nodes[command.nodeId]?.adjacentTileIds.some(id=>state.world.tiles[id]?.numberToken!==undefined))return 'Settle beside a numbered hex.';
    if (!validNode(state, command.nodeId)) return 'That location cannot hold a settlement.';
    if(fortressAt(state,command.nodeId))return 'A pirate fortress occupies this location.';
    if(state.naval&&state.world.nodes[command.nodeId]?.adjacentTileIds.some(id=>state.expansion?.pirateIslandTileIds?.includes(id))){
     const beach=state.naval.fortresses[player.id]?.beachheadNodeId;
     const adjacentShip=navalReachesNode(state,player.id,command.nodeId);
     if(command.nodeId!==beach||!adjacentShip)return 'Reach your beachhead before building on the pirate island.';
    }
      if(visibleClothVillage(state,command.nodeId))return 'A neutral village occupies this location.';
    if (state.structures[command.nodeId]||knightAt(state,command.nodeId)) return 'That location is occupied.';
    if (violatesSettlementSpacing(state, command.nodeId)) return 'Settlements must be at least two geographic connections apart.';
    if (RULESET.mechanics.settlementsRequireOwnedRoad && ![...Object.values(state.roads),...Object.values(state.expansion?.ships??{})].some(road => road.ownerId === player.id && (() => { const connection = state.world.connections[road.connectionId]; return connection && (connection.fromNodeId === command.nodeId || connection.toNodeId === command.nodeId); })())) return 'Build beside one of your roads or ships.';
    if (structuresAndPieces(state, player.id, 1) >= RULESET.pieces.settlements) return 'You have no settlements left to place.';
    if (checkAffordability && !canPay(player, RULESET.construction.settlement)) return 'You need one wood, brick, wheat, and wool for a settlement.';
    return;
  }
  if (command.type === 'upgrade') {
    const structure = state.structures[command.nodeId];
    if (!structure || structure.ownerId !== player.id || structure.level !== 1) return 'Choose one of your settlements.';
    if(state.citiesKnights){
      const ruins=Object.values(state.structures).find(s=>s.ownerId===player.id&&s.cityRuins);
      if(ruins&&ruins.nodeId!==command.nodeId)return 'Upgrade your pillaged city first.';
      if(ruins)return;
    }
    if (structuresAndPieces(state, player.id, 2) >= RULESET.pieces.cities) return 'You have no cities left to place.';
    if (checkAffordability && !canPay(player, RULESET.construction.city)) return 'You need three ore and two wheat for a city.';
    return;
  }
  if(command.type==='playProgress')return progressReason(state,player.id,command.cardId,command.choices);
  if(command.type==='recruitKnight') {
   if(!validNode(state,command.nodeId)||state.structures[command.nodeId]||knightAt(state,command.nodeId)||!onOwnedRoad(state,player.id,command.nodeId))return 'Choose an empty intersection on your road.';
   if(!knightSupply(state,player.id,1))return 'No basic knights remain.';
   if(!canPay(player,{ore:1,wool:1}))return 'You need one ore and one wool.';
   return;
  }
  if(command.type==='activateKnight'||command.type==='promoteKnight'||command.type==='moveKnight'||command.type==='chaseRobber') {
   const k=state.citiesKnights!.knights[command.knightId];
   if(!k||k.ownerId!==player.id)return 'Choose one of your knights.';
   if(command.type==='activateKnight') {
    if(k.active||!canPay(player,{wheat:1}))return 'An inactive knight and one wheat are required.';
   } else if(command.type==='promoteKnight') {
    if(k.strength===3||k.promotedTurn===state.turnCount||!knightSupply(state,player.id,k.strength+1)||k.strength===2&&state.citiesKnights!.improvements[player.id]!.politics<3)return 'This knight cannot be promoted.';
    if(!canPay(player,{ore:1,wool:1}))return 'You need one ore and one wool.';
   } else {
    if(!knightCanAct(state,k))return 'The knight must have been activated on an earlier turn.';
    if(command.type==='moveKnight'&&!knightDestinations(state,k).includes(command.nodeId))return 'That intersection is unreachable.';
    if(command.type==='chaseRobber'&&(!state.citiesKnights!.firstInvasion||!state.world.nodes[k.nodeId]?.adjacentTileIds.includes(state.robberTileId)))return 'The active knight must border the robber after the first invasion.';
   }
   return;
  }
  if(command.type==='buildWall') {
   const ck=state.citiesKnights!,city=state.structures[command.nodeId];
   if(city?.ownerId!==player.id||city.level!==2||ck.walls.includes(command.nodeId)||ck.walls.filter(n=>state.structures[n]?.ownerId===player.id).length>=3)return 'Choose an unwalled city with a wall available.';
   if(!canPay(player,{brick:2}))return 'You need two brick.';
   return;
  }
  if(command.type==='improveCity') {
   const ck=state.citiesKnights!,level=ck.improvements[player.id]?.[command.track],cost=improvementCost(command.track,level??-1);
   if(!cost)return 'That improvement is unavailable.';
   if(!Object.values(state.structures).some(s=>s.ownerId===player.id&&s.level===2))return 'You need a city to improve.';
   const owner=ck.metropolises[command.track],nextLevel=level!+1;
   if(nextLevel>=4&&owner?.ownerId!==player.id&&!Object.values(state.structures).some(s=>s.ownerId===player.id&&s.level===2&&!metropolisAt(state,s.nodeId)))return 'You need a city without a metropolis.';
   const claim=nextLevel>=4&&(!owner||owner.ownerId!==player.id&&nextLevel===5&&ck.improvements[owner.ownerId]![command.track]<5);
   if(claim&&(!command.nodeId||state.structures[command.nodeId]?.ownerId!==player.id||state.structures[command.nodeId]?.level!==2||metropolisAt(state,command.nodeId)))return 'Choose an available city for the metropolis.';
   if(ck.commodities[player.id]![cost.commodity]<cost.amount)return 'Not enough commodities.';
   return;
  }
  if(command.type==='bankTradeGoods') {
   if(!GOODS_IDS.includes(command.give)||!GOODS_IDS.includes(command.receive)||command.give===command.receive)return 'Choose two different goods.';
   const amount=command.amount??1;
   if(!Number.isSafeInteger(amount)||amount<1)return 'Choose a positive trade quantity.';
   if(goodCount(state,player.id,command.give)<goodsRatio(state,player.id,command.give)*amount)return 'Not enough goods for this trade.';
   if(goodBank(state,command.receive)<amount)return 'The supply has insufficient goods.';
   return;
  }
  if(command.type==='offerGoodsTrade') {
   if(command.toPlayerId===player.id||!state.players.some(p=>p.id===command.toPlayerId))return 'Choose another player.';
   if(!validGoodsOffer(command.give,command.receive)||!canPayGoods(state,player.id,command.give))return 'Invalid offer or insufficient goods.';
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
    if(state.citiesKnights)return 'Use progress cards in Cities & Knights.';
    if (!state.developmentDeck.length&&!state.barbarianAttack?.discarded.length) return 'No development cards remain.';
    if (checkAffordability && !canPay(player, RULESET.construction.developmentCard)) return 'You need one ore, wheat, and wool for a development card.';
    return;
  }
  if (command.type === 'playDevelopmentCard') {
    if(state.citiesKnights)return 'Development cards are unavailable in Cities & Knights.';
    const card = player.developmentCards.find(item => item.id === command.cardId && !item.played);
    if (!card) return 'That development card is not in your hand.';
    if(state.naval&&card.type==='knight')return 'In this scenario, use knights to convert ships.';
    if(card.type==='swiftJourney')return 'Play Swift Journey during wagon movement.';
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
      if (!Array.isArray(command.resources) || command.resources.length !== 2 || !isResource(command.resources[0]) || !isResource(command.resources[1])) return 'Choose two valid resources.';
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
    case 'ProgressPlayed': return `${name} played ${event.progressType}.`;
    case 'KnightChanged': return `${name} changed a knight.`;
    case 'BarbarianAttack': return `The barbarians attacked.`;
    case 'ProgressDrawn': return `${name} drew a progress card.`;
    case 'CityWallBuilt': return `${name} built a city wall.`;
    case 'MetropolisPlaced': return `${name} placed a metropolis.`;
    case 'CommodityProduced': return `${name} received ${event.amount??1} ${event.commodity} from production.`;
    case 'CityImproved': return `${name} improved ${event.track} to level ${event.roll}.`;
    case 'ExpansionEventRolled': return `The event die showed ${event.eventFace}.`;
    case 'GoodsTraded': return `${name} traded goods.`;
    case 'StartingResourcesGranted': return `${name} received starting resources: ${bundle(event.resources)}.`;
    case 'DiceRolled': return `${name} rolled ${event.dice?.[0]} + ${event.dice?.[1]} = ${event.roll}.`;
    case 'ResourcesProduced': return `${name} gained ${bundle(event.resources)} from the roll.`;
    case 'ResourcesShortage': return `The bank could not supply all ${event.targetId} cards due; no one received that resource.`;
    case 'BankTradeCompleted': return `${name} traded at the bank: ${bundle(event.resources)}.`;
    case 'PlayerTradeCompleted': return `${name} traded with ${state.players.find(p=>p.id===event.otherPlayerId)?.name??'another player'}.`;
    case 'RobberMoved': return `${name} moved the robber.`;
    case 'TerritoryDiscovered': return `${name} explored new territory.`;
    case 'ForgottenReward': return name+' collected a '+(event.action==='victory'?'victory token':event.action==='card'?'development card':'port')+'.';
    case 'ClothTraded': return `${name} established cloth trade.`;
    case 'ClothProduced': return `${name} received cloth.`;
    case 'WonderClaimed': return `${name} claimed a wonder.`;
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
    case 'BridgeConstructed': return `${name} built a bridge.`;
    case 'WagonPlaced': return 'A merchant wagon joined the trade route.';
    case 'WagonMoved': return `${name} moved their wagon.`;
    case 'WagonDelivered': return `${name} delivered a commodity.`;
    case 'WagonUpgraded': return `${name} upgraded their wagon.`;
    case 'TradeBarbarianMoved': return 'A barbarian moved.';
    case 'TradeGoldTraded': return `${name} traded gold.`;
    case 'BarbariansPlaced': return 'Barbarians landed on the coast.';
    case 'BarbariansResolved': return 'The knights resolved the coastal encounters.';
    case 'AttackCardPlayed': return `${name} resolved a development card.`;
    case 'AttackKnightMoved': return `${name} moved a knight.`;
    case 'AttackGoldTraded': return `${name} traded gold.`;
    case 'FishSpent': return `${name} spent fish tokens.`;
    case 'BootPassed': return `${name} passed the old boot.`;
    case 'RiverGoldTraded': return `${name} traded with river gold.`;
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
function applyProgress(state:GameState,id:string,cardId:string,c:ProgressChoices) {
 const ck=state.citiesKnights!,hand=ck.hands[id]!,index=hand.findIndex(x=>x.id===cardId),card=hand.splice(index,1)[0]!;
 emitGameEvent(state,{type:'ProgressPlayed',playerId:id,progressType:card.type});
 ck.decks[card.track].push(card);
 const spend=(cost:Partial<Record<ResourceId,number>>)=>{pay(state.players.find(p=>p.id===id)!,cost);transferToBank(state,cost);};
 const take=(good:GoodId,amount:number)=>{const n=Math.min(amount,goodBank(state,good));changeGood(state,id,good,n);changeGoodBank(state,good,-n);};
 switch(card.type) {
  case 'alchemy':ck.forcedDice=c.dice!;break;
  case 'crane': {
   const track=c.track!,level=ck.improvements[id]![track],cost=improvementCost(track,level)!;
   ck.commodities[id]![cost.commodity]-=cost.amount-1;ck.commodityBank[cost.commodity]+=cost.amount-1;ck.improvements[id]![track]++;
   const owner=ck.metropolises[track];
   if(level+1>=4&&(!owner||owner.ownerId!==id&&level+1===5&&ck.improvements[owner.ownerId]![track]<5)){
    ck.metropolises[track]={ownerId:id,nodeId:c.nodeId!};
    emitGameEvent(state,{type:'MetropolisPlaced',playerId:id,targetId:c.nodeId,track});
   }
   emitGameEvent(state,{type:'CityImproved',playerId:id,track,roll:level+1});break;
  }
  case 'engineering':ck.walls.push(c.nodeId!);emitGameEvent(state,{type:'CityWallBuilt',playerId:id,targetId:c.nodeId});break;
  case 'medicine':spend({wheat:1,ore:2});state.structures[c.nodeId!]!.level=2;emitGameEvent(state,{type:'SettlementUpgraded',playerId:id,targetId:c.nodeId});break;
  case 'irrigation':case 'mining': {
   const terrain=card.type==='irrigation'?'farmland':'mountain',good=card.type==='irrigation'?'wheat':'ore';
   take(good,progressTerrainCount(state,id,terrain)*2);break;
  }
  case 'inventor': {
   const [a,b]=c.tileIds!,first=state.world.tiles[a!]!,second=state.world.tiles[b!]!;
   const swap=(tile:HexTile,numberToken:number|undefined):HexTile=>({...tile,numberToken,deposits:tile.deposits.map(d=>({...d,productivity:numberToken!}))});
   state.world={...state.world,tiles:{...state.world.tiles,[a!]:swap(first,second.numberToken),[b!]:swap(second,first.numberToken)}};break;
  }
  case 'roadBuilding':
   for(const connectionId of c.connectionIds!){state.roads[connectionId]={id:'r:'+connectionId,connectionId,ownerId:id};emitGameEvent(state,{type:'RoadConstructed',playerId:id,targetId:connectionId});}break;
  case 'smithing':
   for(const knightId of c.knightIds!){const k=ck.knights[knightId]!;k.strength=(k.strength+1) as 2|3;k.promotedTurn=state.turnCount;}break;
  case 'merchant':ck.merchant={ownerId:id,tileId:c.tileIds![0]!};break;
  case 'merchantFleet':{
   const previous=ck.merchantFleet,goods=previous?.playerId===id&&previous.turn===state.turnCount?[...(previous.goods??[previous.good])]:[];
   if(!goods.includes(c.good!))goods.push(c.good!);
   ck.merchantFleet={playerId:id,good:c.good!,goods,turn:state.turnCount};break;
  }
  case 'resourceMonopoly':case 'tradeMonopoly':
   for(const p of state.players.filter(p=>p.id!==id)){const n=Math.min(goodCount(state,p.id,c.good!),card.type==='resourceMonopoly'?2:1);changeGood(state,p.id,c.good!,-n);changeGood(state,id,c.good!,n);}break;
  case 'encouragement':
   for(const k of Object.values(ck.knights))if(k.ownerId===id&&!k.active){k.active=true;k.activatedTurn=state.turnCount;}break;
  case 'espionage': {
   if(c.targetCardId){
    // Replay compatibility for commands recorded before the inspection decision.
    const target=ck.hands[c.targetPlayerId!]!,i=target.findIndex(x=>x.id===c.targetCardId),stolen=target.splice(i,1)[0]!;hand.push(stolen);
   }else ck.decisions.push({kind:'espionage',playerId:id,targetPlayerId:c.targetPlayerId!});
   break;
  }
  case 'taxation':
   state.robberTileId=c.tileIds![0]!;
   for(const p of robberVictimsForTile(state,id,state.robberTileId))drawRobberTheft(state,id,p.id,state.robberTileId);
   emitGameEvent(state,{type:'RobberMoved',playerId:id,targetId:state.robberTileId});break;
  case 'diplomacy': {
   const [remove,replace]=c.connectionIds!;delete state.roads[remove!];
   if(replace)state.roads[replace]={id:'r:'+replace,connectionId:replace,ownerId:id};break;
  }
  case 'intrigue':queueRetreat(state,ck.knights[c.knightIds![0]!]!);break;
  case 'treason':ck.decisions.push({kind:'treason',playerId:c.targetPlayerId!,recipientId:id});break;
  case 'sabotage':case 'wedding':
   for(const p of state.players.filter(p=>p.id!==id&&(card.type==='sabotage'?p.victoryPoints>=state.players.find(x=>x.id===id)!.victoryPoints:p.victoryPoints>state.players.find(x=>x.id===id)!.victoryPoints))){
    const total=GOODS_IDS.reduce((n,g)=>n+goodCount(state,p.id,g),0),amount=card.type==='sabotage'?Math.floor(total/2):Math.min(2,total);
    if(amount)ck.decisions.push({kind:'giveGoods',playerId:p.id,recipientId:id,amount,toBank:card.type==='sabotage'});
   }break;
  case 'commercialHarbor':
   ck.commercialHarbor={playerId:id,turn:state.turnCount,offeredTo:Object.keys(c.harborOffers??{})};
   for(const [p,g] of Object.entries(c.harborOffers??{}))if(COMMODITY_IDS.some(x=>goodCount(state,p,x)>0))ck.decisions.push({kind:'harbor',playerId:p,recipientId:id,offered:g});
   break;
  case 'guildDues':{
   if(c.goods){
    for(const [g,n] of Object.entries(c.goods)){changeGood(state,c.targetPlayerId!,g as GoodId,-n!);changeGood(state,id,g as GoodId,n!);}
   }else{
    const amount=Math.min(2,GOODS_IDS.reduce((n,g)=>n+goodCount(state,c.targetPlayerId!,g),0));
    if(amount)ck.decisions.push({kind:'guildDues',playerId:id,targetPlayerId:c.targetPlayerId!,amount});
   }
   break;
  }
 }
 recomputeAwards(state);
}
function drawProgress(state:GameState,playerId:string,track:DevelopmentTrack) {
 const ck=state.citiesKnights!,card=ck.decks[track].shift();if(!card)return;
 if(card.type==='printing'||card.type==='constitution') {
  ck.victoryCards[playerId]!++;recomputeAwards(state);
 } else {
  ck.hands[playerId]!.push(card);
  if(playerId!==activePlayer(state).id&&ck.hands[playerId]!.length>4&&!ck.decisions.some(d=>d.kind==='progressDiscard'&&d.playerId===playerId))
   ck.decisions.push({kind:'progressDiscard',playerId});
 }
 emitGameEvent(state,{type:'ProgressDrawn',playerId,track});
}
function pillageCity(state:GameState,nodeId:string) {
 const ck=state.citiesKnights!,city=state.structures[nodeId]!;
 const settlements=structuresAndPieces(state,city.ownerId,1);
 city.level=1;if(settlements>=RULESET.pieces.settlements)city.cityRuins=true;
 ck.walls=ck.walls.filter(n=>n!==nodeId);
}
function resolveInvasion(state:GameState) {
 const ck=state.citiesKnights!,strength=invasionStrength(state);
 ck.barbarianPosition=0;ck.firstInvasion=true;
 emitGameEvent(state,{type:'BarbarianAttack',roll:strength.cities,goods:{},amount:strength.defenders,defended:strength.defenders>=strength.cities});
 if(strength.defenders>=strength.cities) {
  const max=Math.max(...Object.values(strength.contributions));
  const leaders=state.players.filter(p=>strength.contributions[p.id]===max);
  if(leaders.length===1)ck.defenderPoints[leaders[0]!.id]!++;
  else {
   const order=Array.from({length:state.players.length},(_,i)=>state.players[(state.activePlayerIndex+i)%state.players.length]!);
   const tracks=DEVELOPMENT_TRACKS.filter(track=>ck.decks[track].length>0);
   if(tracks.length)for(const p of order.filter(p=>leaders.includes(p)))ck.decisions.push({kind:'reward',playerId:p.id,tracks:[...tracks]});
  }
 } else {
  const vulnerable=state.players.map(p=>({id:p.id,nodes:Object.values(state.structures).filter(s=>s.ownerId===p.id&&s.level===2&&!metropolisAt(state,s.nodeId)).map(s=>s.nodeId)})).filter(p=>p.nodes.length);
  const min=Math.min(...vulnerable.map(p=>strength.contributions[p.id]!));
  for(const p of vulnerable.filter(p=>strength.contributions[p.id]===min)) {
   if(p.nodes.length===1)pillageCity(state,p.nodes[0]!);
   else ck.decisions.push({kind:'pillage',playerId:p.id,nodes:p.nodes});
  }
 }
 for(const k of Object.values(ck.knights))k.active=false;
 recomputeAwards(state);
}
function resolveCitiesEvent(state:GameState,face:EventFace,redDie:number,roll:number) {
 const ck=state.citiesKnights!;ck.lastEvent=face;ck.lastRedDie=redDie;ck.pendingRoll=roll;
 if(face==='barbarian') {
  ck.barbarianPosition++;
  if(ck.barbarianPosition>=CITIES_KNIGHTS.barbarianTrackLength)resolveInvasion(state);
 } else {
  for(let i=0;i<state.players.length;i++){
   const p=state.players[(state.activePlayerIndex+i)%state.players.length]!;
   if(progressEligible(ck.improvements[p.id]![face],redDie))drawProgress(state,p.id,face);
  }
 }
 if(!ck.decisions.length){delete ck.pendingRoll;resolveDiceOutcome(state,activePlayer(state).id,roll);}
}
function resumeCitiesRoll(state:GameState) {
 const ck=state.citiesKnights!;
 if(!ck.decisions.length&&ck.pendingRoll!==undefined){
  const roll=ck.pendingRoll;delete ck.pendingRoll;resolveDiceOutcome(state,activePlayer(state).id,roll);
 }
}
function produceCitiesKnights(state:GameState,roll:number) {
 const ck=state.citiesKnights!;
 const claims:{playerId:string;nodeId:string;tileId:string;good:GoodId;amount:number}[]=[];
 for(const structure of Object.values(state.structures))for(const tileId of state.world.nodes[structure.nodeId]!.adjacentTileIds) {
  const tile=state.world.tiles[tileId]!;
  if(tile.numberToken!==roll||tileId===state.robberTileId&&ck.firstInvasion)continue;
  for(const [good,amount] of Object.entries(cityProduction(tile,structure.level)))
   claims.push({playerId:structure.ownerId,nodeId:structure.nodeId,tileId,good:good as GoodId,amount:amount!});
 }
 const produced=new Set<string>();
 for(const good of GOODS_IDS) {
  const matching=claims.filter(c=>c.good===good),total=matching.reduce((n,c)=>n+c.amount,0);
  const owners=new Set(matching.map(c=>c.playerId));
  if(total>goodBank(state,good)&&owners.size>1) {emitGameEvent(state,{type:'ResourcesShortage',targetId:good});continue;}
  for(const claim of matching) {
   const amount=Math.min(claim.amount,goodBank(state,good));if(!amount)continue;
   changeGood(state,claim.playerId,good,amount);changeGoodBank(state,good,-amount);produced.add(claim.playerId);
   if(isCommodity(good))emitGameEvent(state,{type:'CommodityProduced',playerId:claim.playerId,targetId:claim.nodeId,sourceTileId:claim.tileId,commodity:good,amount});
   else emitGameEvent(state,{type:'ResourcesProduced',playerId:claim.playerId,targetId:claim.nodeId,sourceTileId:claim.tileId,resources:{[good]:amount}});
  }
 }
 for(const player of state.players)if(ck.improvements[player.id]!.science>=3&&!produced.has(player.id)&&GOLD_RESOURCES.some(r=>state.bank[r]>0))queueGold(state,player.id,1,'aqueduct');
}
function produceForRoll(state: GameState, roll: number) {
  if(state.citiesKnights){produceCitiesKnights(state,roll);return;}
  const claims: { playerId: string; nodeId: string; tileId: string; resource: ResourceId; amount: number }[] = [];
  for (const structure of Object.values(state.structures)) {
    const node = state.world.nodes[structure.nodeId]!;
    for (const tileId of node.adjacentTileIds) {
      const tile = state.world.tiles[tileId]!;
      if (state.barbarianAttack&&attackConquered(state.barbarianAttack,tile.id))continue;
      if (!isRiverNumber(tile,roll) || !state.naval&&RULESET.mechanics.robberBlocksProduction && tile.id === state.robberTileId) continue;
      if(tile.goldField){queueGold(state,structure.ownerId,structure.level,tileId);continue;}
      const deposit = tile.deposits[0];
      if (deposit) claims.push({ playerId: structure.ownerId, nodeId: structure.nodeId, tileId, resource: deposit.resourceId, amount: structure.level });
    }
  }
  for (const resource of RESOURCE_IDS) {
    const resourceClaims = claims.filter(claim => claim.resource === resource);
    const total = resourceClaims.reduce((sum, claim) => sum + claim.amount, 0);
    if (!total) continue;
    // A sole recipient takes the remaining cards; shortages cancel this
    // resource only when multiple players are entitled to it.
    if (state.bank[resource] < total && RULESET.mechanics.bankShortageCancelsResourceType && new Set(resourceClaims.map(claim=>claim.playerId)).size>1) { emitGameEvent(state, { type: 'ResourcesShortage', targetId: resource }); continue; }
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
  // A response or discard can be issued by another player during the active turn.
  if (state.players[state.activePlayerIndex]?.id !== playerId) return;
  const player = state.players.find(item => item.id === playerId)!;
  const hiddenPoints = !state.citiesKnights&&RULESET.mechanics.victoryCardsAreHidden ? player.developmentCards.filter(card => card.type === 'victoryPoint' && !card.played).length : 0;
  const levels=Object.values(state.expansion?.wonders??{}),own=levels.find(w=>w.ownerId===playerId)?.level??0;
  const balance=resolveWonderBalance(state.wonderBalance);
  const wonderWin=(own>=WONDERS_SCENARIO.levels&&player.victoryPoints+hiddenPoints>=balance.completedVictoryPoints)||(balance.allowLeadVictory&&own>0&&player.victoryPoints+hiddenPoints>=balance.leadVictoryPoints&&levels.every(w=>w.ownerId===playerId||w.level<own));
  if(state.expansion?.preset==='officialWonders'&&!wonderWin)return;
  if(state.naval){
   if(state.naval.fortresses[playerId]?.remaining!==0||player.victoryPoints+hiddenPoints<10)return;
  }else if (!wonderWin&&player.victoryPoints + hiddenPoints < victoryTargetForPlayer(state,playerId)) return;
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
    const length=used.size+(state.merchantTrains?[...used].filter(id=>!!state.merchantTrains!.wagons[id]).length:0);
    if (used.size && (state.structures[nodeId]??knightAt(state,nodeId)) && (state.structures[nodeId]??knightAt(state,nodeId))!.ownerId !== playerId) return length;
    let best = length;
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
  const lengths = Object.fromEntries(state.players.map(player => [player.id, state.tradersTrade?0:longestRoadFor(state, player.id)]));
  state.longestRoadLengths = lengths;
  const maxRoad = Math.max(0, ...Object.values(lengths)), roadLeaders = state.players.filter(player => lengths[player.id] === maxRoad && maxRoad >= RULESET.victory.longestRoadLength);
  state.longestRoadOwnerId = roadLeaders.length === 1 ? roadLeaders[0]!.id : roadLeaders.some(player => player.id === previousRoad) ? previousRoad : undefined;
  const maxArmy = Math.max(0, ...state.players.map(player => player.knightsPlayed)), armyLeaders = state.players.filter(player => player.knightsPlayed === maxArmy && maxArmy >= RULESET.victory.largestArmySize);
  state.largestArmyOwnerId = armyLeaders.length === 1 ? armyLeaders[0]!.id : armyLeaders.some(player => player.id === previousArmy) ? previousArmy : undefined;
  if(state.naval){state.longestRoadOwnerId=undefined;state.largestArmyOwnerId=undefined;}
  if(state.citiesKnights||state.barbarianAttack)state.largestArmyOwnerId=undefined;
  if(state.tradersTrade||state.expansion?.cloth?.official===true)state.longestRoadOwnerId=undefined;
  if (previousRoad !== state.longestRoadOwnerId) emitGameEvent(state, { type: 'LongestRoadChanged', playerId: state.longestRoadOwnerId });
  if (previousArmy !== state.largestArmyOwnerId) emitGameEvent(state, { type: 'LargestArmyChanged', playerId: state.largestArmyOwnerId });
  for (const player of state.players) {
    const sites = state.barbarianAttack
      ?Object.values(state.structures).filter(s=>s.ownerId===player.id&&!attackBuildingConquered(state.world,state.barbarianAttack!,s.nodeId)).reduce((n,s)=>n+s.level,0)
      :Object.values(state.structures).filter(s=>s.ownerId===player.id).reduce((total,s)=>total+s.level,0);
    const revealedCards = state.citiesKnights||RULESET.mechanics.victoryCardsAreHidden ? 0 : player.developmentCards.filter(card => card.type === 'victoryPoint' && !card.played).length;
    let islandPoints=0;
    if(state.expansion){
      const geo=analyzeMaritimeGeography(state.world),home=homeIslandId(state);
      const visited=new Set<string>();
      for(const structure of Object.values(state.structures))if(structure.ownerId===player.id){
        for(const tile of state.world.nodes[structure.nodeId]!.adjacentTileIds){
          if(state.expansion.preset==='newWorld'){
            const island=geo.islandByTile[tile];if(island&&!state.expansion.homeIslands?.[player.id]?.includes(island))visited.add(island);
          }else if(state.expansion.preset==='throughDesert'){
            const region=DESERT_REGIONS.findIndex(ids=>ids.includes(tile));
            if(region>=0)visited.add('desert-region:'+region);
          }else{
            const island=geo.islandByTile[tile];if(island&&island!==home)visited.add(island);
          }
        }
      }
      state.expansion.awardedIslands[player.id]=[...visited];islandPoints=state.expansion.modules?.overseasRewards===false?0:visited.size*(['newWorld','officialWonders'].includes(state.expansion.preset??'')?1:ISLAND_CROSSING.overseasFirstSettlementPoints);
    }
    const wealth=state.rivers?riverWealth(state.rivers):undefined;
    const trainPoints=state.merchantTrains?Object.values(state.structures).filter(s=>s.ownerId===player.id).reduce((n,s)=>n+wagonBuildingBonus(state.world,state.merchantTrains!,s.nodeId),0):0;
    player.victoryPoints = sites + (state.forgotten?.points[player.id]??0) + (state.tradersTrade?(state.tradersTrade.wagons[player.id]?.delivered??0)+Number(state.tradersTrade.wagons[player.id]?.level===4):0) + (state.barbarianAttack?Math.floor(state.barbarianAttack.prisoners[player.id]!/2):0) + trainPoints + (wealth?.wealthiest===player.id?1:0) - (wealth?.poor.includes(player.id)?2:0) + (state.citiesKnights?state.citiesKnights.victoryCards[player.id]!+state.citiesKnights.defenderPoints[player.id]!+Object.values(state.citiesKnights.metropolises).filter(m=>m?.ownerId===player.id).length*2:0) + revealedCards + Math.floor((state.expansion?.cloth?.holdings[player.id]??0)/2) + islandPoints + (state.citiesKnights?.merchant?.ownerId===player.id?1:0) + (state.longestRoadOwnerId === player.id ? RULESET.victory.longestRoadPoints : 0) + (state.largestArmyOwnerId === player.id ? RULESET.victory.largestArmyPoints : 0);
  }
}
function resolveDiceOutcome(next:GameState,playerId:string,roll:number){
 if(roll===7){
  next.robberResumeStep='actions';
  if(RULESET.mechanics.discardHalfWhenSevenRolled)for(const owner of next.players){
   const commodities=next.citiesKnights?.commodities[owner.id];
   const total=countCards(owner.resources)+(commodities?Object.values(commodities).reduce((a,b)=>a+b,0):0);
   const threshold=RULESET.economy.robberDiscardThreshold+(next.citiesKnights?.walls.filter(n=>next.structures[n]?.ownerId===owner.id).length??0)*2;
   if(total>threshold)next.pendingDiscards[owner.id]=Math.floor(total/2);
  }
  next.turnStep=Object.keys(next.pendingDiscards).length?'discard':next.tradersTrade?(next.tradersTrade.pendingBarbarian='roll','tradeBarbarian'):next.barbarianAttack?(next.players.some(p=>p.id!==playerId&&countCards(p.resources)>0)?'attackSteal':'actions'):next.citiesKnights&&!next.citiesKnights.firstInvasion?'actions':next.naval?'chooseFleetVictim':'moveRobber';
  if(next.turnStep==='chooseFleetVictim'&&!next.players.some(p=>p.id!==playerId&&countCards(p.resources)>0))next.turnStep='actions';
 }else{
  produceForRoll(next,roll);
  if(next.fishing){
   const fishing=next.fishing,start=next.players.findIndex(p=>p.id===playerId);
   for(let i=0;i<next.players.length;i++){
    const p=next.players[(start+i)%next.players.length]!;
    for(const structure of Object.values(next.structures).filter(s=>s.ownerId===p.id)){
     const node=next.world.nodes[structure.nodeId]!,lake=next.world.tiles['0,0']!;
     const sources=fishing.grounds.filter(g=>g.number===roll&&g.nodeIds.includes(node.id)).length+
      (node.adjacentTileIds.includes(lake.id)&&next.robberTileId!==lake.id&&isRiverNumber(lake,roll)?1:0);
     for(let n=0;n<sources*structure.level;n++)drawFish(fishing,p.id,next.turnCount,()=>random(next));
    }
   }
  }
  if(next.turnStep!=='chooseGold')next.turnStep='actions';
 }
}
function drawRobberTheft(state: GameState, playerId: string, victimId?: string, targetId=state.robberTileId) {
  if (!victimId) return;
  const victim = state.players.find(player => player.id === victimId)!;
  if(state.citiesKnights){
   const cards=GOODS_IDS.flatMap(g=>Array<GoodId>(goodCount(state,victim.id,g)).fill(g));
   if(!cards.length)return;
   const good=cards[Math.floor(random(state)*cards.length)]!;
   changeGood(state,victim.id,good,-1);changeGood(state,playerId,good,1);
   emitGameEvent(state,{type:'ResourceStolen',playerId,otherPlayerId:victimId,targetId,goods:{[good]:1}});return;
  }
  const cards = RESOURCE_IDS.flatMap(resource => Array.from({ length: victim.resources[resource] }, () => resource));
  if (!cards.length) return;
  const resource = cards[Math.floor(random(state) * cards.length)]!;
  victim.resources[resource]--; state.players.find(player => player.id === playerId)!.resources[resource]++;
  emitGameEvent(state, { type: 'ResourceStolen', playerId, otherPlayerId: victimId, targetId, resources: { [resource]: 1 } });
}

function completeTurn(next:GameState,player:Player){
    if(!next.worldClock)next.worldClock={...createWorldClock(),elapsedMinutes:next.turnCount*60};
    next.worldClock=advanceWorldClock(next.worldClock,{type:'turnCompleted'});
    emitGameEvent(next,{type:'TurnEnded',playerId:player.id});next.turnCount++;
    next.activePlayerIndex=(next.activePlayerIndex+1)%next.players.length;next.turnStep='awaitRoll';
    if(next.tradersTrade)next.tradersTrade.goldPurchases[next.players[next.activePlayerIndex]!.id]=0;
    if(next.barbarianAttack)next.barbarianAttack.goldPurchases[next.players[next.activePlayerIndex]!.id]=0;
    if(next.rivers)next.rivers.goldPurchases[next.players[next.activePlayerIndex]!.id]=0;
    if(next.merchantTrains)next.merchantTrains.builtThisTurn=false;
    next.freeRoadsRemaining=0;next.devCardBoughtThisTurn=false;next.devCardPlayedThisTurn=false;next.pendingDiscards={};
    if(next.activePlayerIndex===next.startingPlayerIndex){next.round++;next.worldClock=advanceWorldClock(next.worldClock,{type:'roundCompleted'});}
    finishIfWon(next,next.players[next.activePlayerIndex]!.id);
}
function placeTrainWagon(next:GameState,edgeId:string){
 const trains=next.merchantTrains!,ballot=trains.ballot!,wagon=wagonDestinations(next.world,trains).find(w=>w.edgeId===edgeId)!;
 for(const vote of ballot.votes){
  const p=next.players.find(p=>p.id===vote.playerId)!;
  p.resources.wheat-=vote.wheat;p.resources.wool-=vote.wool;next.bank.wheat+=vote.wheat;next.bank.wool+=vote.wool;
 }
 trains.wagons[edgeId]=wagon;delete trains.ballot;
 emitGameEvent(next,{type:'WagonPlaced',playerId:ballot.activeId,targetId:edgeId});recomputeAwards(next);
 const active=next.players.find(p=>p.id===ballot.activeId)!;
 finishIfWon(next,active.id);
 if(next.phase!=='finished')completeTurn(next,active);
}

export function dispatch(state: GameState, command: GameCommand): CommandResult {
  const reason = legal(state, command);
  if (reason) return { ok: false, reason };
  const next = {...structuredClone({...state,world:undefined}),world:state.world} as GameState;
  const player = command.type === 'discardResources'||command.type==='discardGoods'||command.type==='chooseGold'||command.type==='respondTrade'||command.type==='counterTrade'||command.type==='respondGoodsTrade'||command.type==='counterGoodsTrade' ? next.players.find(item => item.id === command.playerId)! : activePlayer(next);
  next.commandLog.push(structuredClone(command));

  if(command.type==='placeNewWorldPort'){
   const setup=next.expansion!.portSetup!,token=setup.remaining.shift()!;
   next.ports.push({...token,connectionId:command.connectionId});
   next.activePlayerIndex=setup.remaining.length?(next.activePlayerIndex+1)%next.players.length:next.startingPlayerIndex;
   return {ok:true,state:next};
  }
  if(command.type==='chooseClothRobber'){
   next.robberTileId=command.tileId;delete next.expansion!.clothRobberPending;
   return {ok:true,state:next};
  }
  if(command.type==='voteWagon'){
   const ballot=next.merchantTrains!.ballot!;
   ballot.votes.push({playerId:command.playerId,wheat:command.wheat,wool:command.wool,edgeId:command.edgeId});
   if(ballot.votes.length===next.players.length){
    const resolution=beginWagonAllocation(ballot);
    if(resolution.edgeId)placeTrainWagon(next,resolution.edgeId);
    else if(resolution.chooserId)ballot.chooserId=resolution.chooserId;
    else ballot.allocating=true;
   }
   return {ok:true,state:next};
  }
  if(command.type==='assignWagonVote'){
   const ballot=next.merchantTrains!.ballot!;
   ballot.votes.find(v=>v.playerId===command.playerId)!.edgeId=command.edgeId;
   if(!unassignedWagonVoter(ballot)){
    delete ballot.allocating;
    const resolution=resolveWagonVotes(ballot.votes,ballot.activeId);
    if(resolution.edgeId)placeTrainWagon(next,resolution.edgeId);
    else ballot.chooserId=resolution.chooserId;
   }
   return {ok:true,state:next};
  }
  if(command.type==='placeWagon'){placeTrainWagon(next,command.edgeId);return {ok:true,state:next};}

  if(command.type==='upgradeTradeWagon'){
   const t=next.tradersTrade!,w=t.wagons[player.id]!,cost=WAGON_UPGRADE_COSTS[w.level]!;
   pay(player,cost);transferToBank(next,cost);w.level++;emitGameEvent(next,{type:'WagonUpgraded',playerId:player.id});recomputeAwards(next);finishIfWon(next,player.id);return {ok:true,state:next};
  }
  if(command.type==='tradeGold'){
   const t=next.tradersTrade!,r=command.resource;
   if(command.buy){t.gold[player.id]!-=2;t.goldSupply+=2;t.goldPurchases[player.id]!++;next.bank[r]--;player.resources[r]++;}
   else{const ratio=portTradeRatio(next,player.id,r);player.resources[r]-=ratio;next.bank[r]+=ratio;t.gold[player.id]!++;t.goldSupply--;}
   emitGameEvent(next,{type:'TradeGoldTraded',playerId:player.id,targetId:r});return {ok:true,state:next};
  }
  if(command.type==='moveTradeBarbarian'||command.type==='driveTradeBarbarian'){
   const t=next.tradersTrade!,w=t.wagons[player.id]!;
   let moved=true;
   if(command.type==='driveTradeBarbarian'){w.attempted.push(command.barbarianId);moved=Math.floor(random(next)*6)+1>=WAGON_DRIVE_MIN[w.level]!;}
   if(moved){
    t.barbarians[command.barbarianId]=command.edgeId;
    const owner=next.roads[command.edgeId]?.ownerId;
    if(command.type==='moveTradeBarbarian'&&owner&&owner!==player.id)drawRobberTheft(next,player.id,owner);
    emitGameEvent(next,{type:'TradeBarbarianMoved',playerId:player.id,targetId:command.edgeId});
   }
   if(command.type==='moveTradeBarbarian'){const before=t.pendingBarbarian==='knightBeforeRoll';delete t.pendingBarbarian;next.turnStep=before?'awaitRoll':'actions';}
   return {ok:true,state:next};
  }
  if(command.type==='tradeSwiftJourney'){
   const card=player.developmentCards.find(c=>c.id===command.cardId)!;card.played=true;next.devCardPlayedThisTurn=true;next.tradersTrade!.wagons[player.id]!.journeys=2;
   emitGameEvent(next,{type:'DevelopmentCardPlayed',playerId:player.id,cardType:'swiftJourney'});return {ok:true,state:next};
  }
  if(command.type==='moveTradeWagon'){
   const t=next.tradersTrade!,w=t.wagons[player.id]!,move=tradeWagonMoves(next.world,t,next.roads,player.id,player.resources.wheat).find(m=>m.edgeId===command.edgeId)!;
   if(move.extend){player.resources.wheat--;next.bank.wheat++;w.remaining+=2;w.extended=true;}
   w.remaining-=move.mp;w.nodeId=move.nodeId;
   if(move.gold&&move.recipient){t.gold[player.id]!--;t.gold[move.recipient]!++;}
   const delivered=w.delivered;resolveTradeArrival(t,player.id);
   emitGameEvent(next,{type:'WagonMoved',playerId:player.id,targetId:w.nodeId});
   if(w.delivered>delivered){emitGameEvent(next,{type:'WagonDelivered',playerId:player.id});recomputeAwards(next);finishIfWon(next,player.id);}
   return {ok:true,state:next};
  }
  if(command.type==='finishTradeWagon'){
   const w=next.tradersTrade!.wagons[player.id]!;
   if(w.journeys>1&&!w.arrived){w.journeys--;w.remaining=WAGON_MOVEMENT[w.level]!;}
   else completeTurn(next,player);
   return {ok:true,state:next};
  }
  if(command.type==='playAttackCard'){
   const attack=next.barbarianAttack!,card=attack.pendingCard!;
   applyAttackCard(attack,player.id,command,next.world);next.turnStep='actions';
   emitGameEvent(next,{type:'AttackCardPlayed',playerId:player.id,action:card});recomputeAwards(next);finishIfWon(next,player.id);return {ok:true,state:next};
  }
  if(command.type==='moveAttackKnight'){
   const attack=next.barbarianAttack!,k=attack.knights[command.knightId]!;
   if(command.fast){player.resources.wheat--;next.bank.wheat++;}
   k.edgeId=command.edgeId;attack.moving!.remaining[k.id]=0;
   emitGameEvent(next,{type:'AttackKnightMoved',playerId:player.id,targetId:k.edgeId});return {ok:true,state:next};
  }
  if(command.type==='finishAttack'){
   attackResolve(next.world,next.barbarianAttack!,()=>Math.floor(random(next)*6)+1,()=>Math.floor(random(next)*6)+Math.floor(random(next)*6)+2);
   delete next.barbarianAttack!.moving;emitGameEvent(next,{type:'BarbariansResolved',playerId:player.id});recomputeAwards(next);
   finishIfWon(next,player.id);if(next.phase!=='finished')completeTurn(next,player);return {ok:true,state:next};
  }
  if(command.type==='attackSteal'){
   if(command.targetPlayerId)drawRobberTheft(next,player.id,command.targetPlayerId);
   next.turnStep='actions';return {ok:true,state:next};
  }
  if(command.type==='attackGold'){
   const a=next.barbarianAttack!,r=command.resource;
   if(command.buy){a.gold[player.id]!-=2;a.goldSupply+=2;a.goldPurchases[player.id]!++;next.bank[r]--;player.resources[r]++;}
   else{const ratio=portTradeRatio(next,player.id,r);player.resources[r]-=ratio;next.bank[r]+=ratio;attackGold(a,player.id,1);}
   emitGameEvent(next,{type:'AttackGoldTraded',playerId:player.id,targetId:r});return {ok:true,state:next};
  }
  const decision=next.citiesKnights?.decisions[0];
  if(command.type==='spendFish'){
   const fishing=next.fishing!,hand=fishing.hands[player.id]!;
   for(const i of [...command.indices].sort((a,b)=>b-a))fishing.discard.push(hand.splice(i,1)[0]!);
   if(command.action==='removeRobber'){
    next.robberTileId='';emitGameEvent(next,{type:'RobberMoved',playerId:player.id,targetId:''});
   }else if(command.action==='steal')drawRobberTheft(next,player.id,command.targetPlayerId);
   else if(command.action==='takeResource'){
    player.resources[command.resource!]++;next.bank[command.resource!]--;
    emitGameEvent(next,{type:'BankTradeCompleted',playerId:player.id,resources:{[command.resource!]:1}});
   }else if(command.action==='road'){
    const id=command.connectionId!;next.roads[id]={id:'r:'+id,connectionId:id,ownerId:player.id};
    emitGameEvent(next,{type:'RoadConstructed',playerId:player.id,targetId:id});recomputeAwards(next);
   }else if(command.action==='development'){
    const type=next.developmentDeck.shift()!;
    player.developmentCards.push({id:`dev:${next.turnCount}:${player.id}:${player.developmentCards.length}`,type,boughtTurn:next.turnCount,played:false});
    next.devCardBoughtThisTurn=true;emitGameEvent(next,{type:'DevelopmentCardBought',playerId:player.id,cardType:type});
   }
   emitGameEvent(next,{type:'FishSpent',playerId:player.id,action:command.action});
  }else if(command.type==='passBoot'){
   next.fishing!.bootOwnerId=command.toPlayerId;emitGameEvent(next,{type:'BootPassed',playerId:player.id,otherPlayerId:command.toPlayerId});
  }else if(command.type==='harborOffer'){
   const harbor=next.citiesKnights!.commercialHarbor!;harbor.offeredTo.push(command.targetPlayerId);
   if(COMMODITY_IDS.some(g=>goodCount(next,command.targetPlayerId,g)>0))
    next.citiesKnights!.decisions.push({kind:'harbor',playerId:command.targetPlayerId,recipientId:player.id,offered:command.resource as GoodId});
  }else if(command.type==='playProgress'){applyProgress(next,player.id,command.cardId,command.choices);}
  else if(command.type==='discardProgress'&&!decision){
   const ck=next.citiesKnights!,hand=ck.hands[player.id]!,i=hand.findIndex(c=>c.id===command.cardId),card=hand.splice(i,1)[0]!;ck.decks[card.track].push(card);
  } else if(decision&&(command.type==='chooseGuildDues'||command.type==='chooseEspionage'||command.type==='giveGoods'||command.type==='harborGoods'||command.type==='treasonRemove'||command.type==='treasonPlace')) {
   const ck=next.citiesKnights!;ck.decisions.shift();
   if(command.type==='chooseGuildDues'&&decision.kind==='guildDues'){
    for(const [g,n] of Object.entries(command.goods)){changeGood(next,decision.targetPlayerId,g as GoodId,-n!);changeGood(next,decision.playerId,g as GoodId,n!);}
   }
   if(command.type==='chooseEspionage'&&decision.kind==='espionage'&&command.cardId!==undefined){
    const target=ck.hands[decision.targetPlayerId]!,index=target.findIndex(c=>c.id===command.cardId);
    ck.hands[command.playerId]!.push(target.splice(index,1)[0]!);
   }
   if(command.type==='giveGoods'&&decision.kind==='giveGoods')for(const [g,n] of Object.entries(command.goods)){
    changeGood(next,command.playerId,g as GoodId,-n!);
    if(decision.toBank)changeGoodBank(next,g as GoodId,n!);else changeGood(next,decision.recipientId,g as GoodId,n!);
   }
   if(command.type==='harborGoods'&&decision.kind==='harbor'){
    changeGood(next,command.playerId,command.commodity,-1);changeGood(next,decision.recipientId,command.commodity,1);
    changeGood(next,decision.recipientId,decision.offered,-1);changeGood(next,command.playerId,decision.offered,1);
   }
   if(command.type==='treasonRemove'&&decision.kind==='treason'){
    const k=ck.knights[command.knightId]!;delete ck.knights[k.id];
    const nodes=Object.values(next.world.nodes).filter(n=>n.buildable&&!next.structures[n.id]&&!knightAt(next,n.id)&&onOwnedRoad(next,decision.recipientId,n.id)).map(n=>n.id);
    ck.decisions.unshift({kind:'treasonPlace',playerId:decision.recipientId,strength:k.strength,active:k.active,nodes});
   }
   if(command.type==='treasonPlace'&&decision.kind==='treasonPlace'&&command.nodeId&&command.strength){
    const id=`knight:${ck.nextKnightId++}`;ck.knights[id]={id,ownerId:command.playerId,nodeId:command.nodeId,strength:command.strength,active:decision.active,createdTurn:next.turnCount};
   }
   recomputeAwards(next);resumeCitiesRoll(next);
  } else if(decision&&(command.type==='retreatKnight'||command.type==='choosePillage'||command.type==='chooseReward'||command.type==='discardProgress')) {
    const ck=next.citiesKnights!;ck.decisions.shift();
    if(command.type==='retreatKnight'&&decision.kind==='retreat'){decision.knight.nodeId=command.nodeId;ck.knights[decision.knight.id]=decision.knight;}
    if(command.type==='choosePillage'&&decision.kind==='pillage')pillageCity(next,command.nodeId);
    if(command.type==='chooseReward'){
     drawProgress(next,command.playerId,command.track);
     // Earlier defenders may have taken the last card from a shared stack.
     ck.decisions=ck.decisions.flatMap<CitiesDecision>(d=>{
      if(d.kind!=='reward')return [d];
      const tracks=d.tracks.filter(track=>ck.decks[track].length>0);
      return tracks.length?[{...d,tracks}]:[];
     });
    }
    if(command.type==='discardProgress'){
     const hand=ck.hands[command.playerId]!,index=hand.findIndex(c=>c.id===command.cardId),card=hand.splice(index,1)[0]!;
     ck.decks[card.track].push(card);
     if(hand.length>4)ck.decisions.unshift({kind:'progressDiscard',playerId:command.playerId});
    }
    recomputeAwards(next);resumeCitiesRoll(next);
  } else if(command.type==='recruitKnight'||command.type==='activateKnight'||command.type==='promoteKnight'||command.type==='moveKnight'||command.type==='chaseRobber'||command.type==='buildWall') {
    const ck=next.citiesKnights!;
    const spend=(cost:Partial<Record<ResourceId,number>>)=>{pay(player,cost);transferToBank(next,cost);};
    if(command.type==='recruitKnight'){
     spend({ore:1,wool:1});const id=`knight:${ck.nextKnightId++}`;
     ck.knights[id]={id,ownerId:player.id,nodeId:command.nodeId,strength:1,active:false,createdTurn:next.turnCount};
    } else if(command.type==='buildWall'){
     spend({brick:2});ck.walls.push(command.nodeId);emitGameEvent(next,{type:'CityWallBuilt',playerId:player.id,targetId:command.nodeId});
    } else {
     const k=ck.knights[command.knightId]!;
     if(command.type==='activateKnight'){spend({wheat:1});k.active=true;k.activatedTurn=next.turnCount;}
     if(command.type==='promoteKnight'){spend({ore:1,wool:1});k.strength=(k.strength+1) as 2|3;k.promotedTurn=next.turnCount;}
     if(command.type==='moveKnight'){
      const displaced=knightAt(next,command.nodeId);
      k.nodeId=command.nodeId;k.active=false;
      if(displaced){
       delete ck.knights[displaced.id];
       const destinations=knightDestinations(next,displaced,false);
       if(destinations.length)ck.decisions.push({kind:'retreat',playerId:displaced.ownerId,knight:displaced,destinations});
      }
     }
     if(command.type==='chaseRobber'){k.active=false;next.turnStep='moveRobber';next.robberResumeStep='actions';}
    }
    emitGameEvent(next,{type:'KnightChanged',playerId:player.id,action:command.type,...(command.type==='chaseRobber'?{targetId:ck.knights[command.knightId]?.nodeId}:{})});recomputeAwards(next);
  } else if(command.type==='discardGoods') {
    for(const [g,n] of Object.entries(command.goods)){changeGood(next,player.id,g as GoodId,-n!);changeGoodBank(next,g as GoodId,n!);}
    delete next.pendingDiscards[player.id];emitGameEvent(next,{type:'GoodsTraded',playerId:player.id,goods:command.goods});
    if(!Object.keys(next.pendingDiscards).length)next.turnStep=next.citiesKnights!.firstInvasion?'moveRobber':'actions';
  } else if(command.type==='improveCity') {
    const ck=next.citiesKnights!,level=ck.improvements[player.id]![command.track],cost=improvementCost(command.track,level)!;
    ck.commodities[player.id]![cost.commodity]-=cost.amount;ck.commodityBank[cost.commodity]+=cost.amount;
    ck.improvements[player.id]![command.track]++;
    const owner=ck.metropolises[command.track],nextLevel=level+1;
    if(nextLevel>=4&&(!owner||owner.ownerId!==player.id&&nextLevel===5&&ck.improvements[owner.ownerId]![command.track]<5)){
     ck.metropolises[command.track]={ownerId:player.id,nodeId:command.nodeId!};
     emitGameEvent(next,{type:'MetropolisPlaced',playerId:player.id,targetId:command.nodeId,track:command.track});recomputeAwards(next);
    }
    emitGameEvent(next,{type:'CityImproved',playerId:player.id,targetId:command.nodeId,track:command.track,commodity:cost.commodity,roll:level+1});
  } else if(command.type==='bankTradeGoods') {
    const given=goodsRatio(next,player.id,command.give)*(command.amount??1),amount=command.amount??1;
    changeGood(next,player.id,command.give,-given);changeGoodBank(next,command.give,given);
    changeGood(next,player.id,command.receive,amount);changeGoodBank(next,command.receive,-amount);
    emitGameEvent(next,{type:'GoodsTraded',playerId:player.id,goods:{[command.give]:-given,[command.receive]:amount}});
  } else if(command.type==='offerGoodsTrade') {
    next.pendingGoodsTrade={from:player.id,to:command.toPlayerId,give:{...command.give},receive:{...command.receive}};
  } else if(command.type==='cancelGoodsTrade') {
    delete next.pendingGoodsTrade;
  } else if(command.type==='counterGoodsTrade') {
    const offer=next.pendingGoodsTrade!;next.pendingGoodsTrade={from:offer.to,to:offer.from,give:{...command.give},receive:{...command.receive}};
  } else if(command.type==='respondGoodsTrade') {
    const offer=next.pendingGoodsTrade!;
    if(command.response==='accept') {
     for(const good of GOODS_IDS){const difference=(offer.receive[good]??0)-(offer.give[good]??0);changeGood(next,offer.from,good,difference);changeGood(next,offer.to,good,-difference);}
     emitGameEvent(next,{type:'GoodsTraded',playerId:offer.from,otherPlayerId:offer.to,goods:offer.give});
    }
    delete next.pendingGoodsTrade;
  } else if(command.type==='chooseGold'){
    player.resources[command.resource]++;next.bank[command.resource]--;
    if(--next.pendingGold![player.id]!<=0)delete next.pendingGold![player.id];
    const sourceTileId=next.goldSources?.[player.id]?.shift();
    emitGameEvent(next,{type:'ResourcesProduced',playerId:player.id,sourceTileId,resources:{[command.resource]:1}});
    if(!GOLD_RESOURCES.some(r=>next.bank[r]>0))next.pendingGold={};
    if(!Object.keys(next.pendingGold??{}).length){next.turnStep=next.goldResumeStep??'actions';delete next.goldResumeStep;delete next.goldSources;}
  }else if(command.type==='offerTrade'){
    next.pendingTrade={from:player.id,to:command.toPlayerId,give:{...command.give},receive:{...command.receive},giveGold:command.giveGold,receiveGold:command.receiveGold};
  } else if(command.type==='cancelTrade'){
    delete next.pendingTrade;
  } else if(command.type==='counterTrade'){
    const previous=next.pendingTrade!;
    next.pendingTrade={from:previous.to,to:previous.from,give:{...command.give},receive:{...command.receive},giveGold:command.giveGold,receiveGold:command.receiveGold};
  } else if(command.type==='respondTrade'){
    const offer=next.pendingTrade!;
    if(command.response==='accept'){
      const from=next.players.find(p=>p.id===offer.from)!,to=next.players.find(p=>p.id===offer.to)!;
      for(const id of RESOURCE_IDS){
        const give=offer.give[id]??0,receive=offer.receive[id]??0;
        from.resources[id]+=receive-give;to.resources[id]+=give-receive;
      }
      if(next.rivers){
       const delta=(offer.receiveGold??0)-(offer.giveGold??0);
       next.rivers.gold[from.id]!+=delta;next.rivers.gold[to.id]!-=delta;
       recomputeAwards(next);
      }else if(next.barbarianAttack){
       const delta=(offer.receiveGold??0)-(offer.giveGold??0);
       next.barbarianAttack.gold[from.id]!+=delta;next.barbarianAttack.gold[to.id]!-=delta;
      }else if(next.tradersTrade){
       const delta=(offer.receiveGold??0)-(offer.giveGold??0);next.tradersTrade.gold[from.id]!+=delta;next.tradersTrade.gold[to.id]!-=delta;
      }
      emitGameEvent(next,{type:'PlayerTradeCompleted',playerId:from.id,otherPlayerId:to.id,resources:offer.give,tradeReceived:offer.receive});
    }
    delete next.pendingTrade;
  } else if (next.phase === 'setup' && command.type === 'buildSettlement') {
    const node = next.world.nodes[command.nodeId]!;
    if(next.expansion?.preset==='newWorld'){
      const geo=analyzeMaritimeGeography(next.world);
      const islands=[...new Set(node.adjacentTileIds.flatMap(id=>geo.islandByTile[id]?[geo.islandByTile[id]!]:[]))];
      const homes=next.expansion.homeIslands??={};
      homes[player.id]=[...new Set([...(homes[player.id]??[]),...islands])];
    }
    const startingCity=!!(next.citiesKnights||next.barbarianAttack||next.tradersTrade)&&next.setupIndex>=next.players.length;
    if(next.rivers&&next.world.nodes[node.id]!.adjacentTileIds.some(id=>next.rivers!.riverTileIds.includes(id)))awardRiverGold(next.rivers,player.id,1);
    next.structures[node.id] = { id: `s:${node.id}`, nodeId: node.id, ownerId: player.id, level: startingCity?2:1 };
    if(next.tradersTrade&&startingCity)next.tradersTrade.wagons[player.id]!.nodeId=node.id;
    next.pendingSetupSettlementNodeId = node.id; next.lastSetupSettlementNodeId = node.id; recomputeAwards(next);
    emitGameEvent(next, { type: startingCity?'SettlementUpgraded':'SettlementConstructed', playerId: player.id, targetId: node.id });
  } else if (next.phase === 'setup' && (command.type === 'buildRoad'||command.type==='buildShip')) {
    if(command.type==='buildShip'){next.expansion!.ships[command.connectionId]={connectionId:command.connectionId,ownerId:player.id,builtTurn:-1};collectShipReward(next,command.connectionId,player.id);}
    else {
      if(next.rivers&&next.world.connections[command.connectionId]!.adjacentTileIds.some(id=>next.rivers!.riverTileIds.includes(id)))awardRiverGold(next.rivers,player.id,1);
      next.roads[command.connectionId] = { id: `r:${command.connectionId}`, connectionId: command.connectionId, ownerId: player.id };
    }
    if(next.rivers)recomputeAwards(next);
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
        if(next.fishing){
         const node=next.world.nodes[second.nodeId]!,count=next.fishing.grounds.filter(g=>g.nodeIds.includes(node.id)).length+(node.adjacentTileIds.includes('0,0')?1:0);
         for(let i=0;i<count;i++)drawFish(next.fishing,owner.id,next.turnCount,()=>random(next));
        }
        emitGameEvent(next, { type: 'StartingResourcesGranted', playerId: owner.id, targetId: second.nodeId, resources, sourceTiles });
      }
    } else next.activePlayerIndex = next.setupOrder[next.setupIndex]!;
  } else if (command.type === 'rollDice') {
    let dice: [number, number] = next.citiesKnights?.forcedDice??[Math.floor(random(next) * RULESET.economy.diceSides) + 1, Math.floor(random(next) * RULESET.economy.diceSides) + 1];
    if(next.tradersTrade)while(dice[0]+dice[1]===2||dice[0]+dice[1]===12)
     dice=[Math.floor(random(next)*RULESET.economy.diceSides)+1,Math.floor(random(next)*RULESET.economy.diceSides)+1];
    if(next.citiesKnights)delete next.citiesKnights.forcedDice;
    const roll = dice[0] + dice[1]; next.lastRoll = dice; emitGameEvent(next, { type: 'DiceRolled', playerId: player.id, dice, roll });
    if(next.citiesKnights) {
     const ck=next.citiesKnights,face=eventFace(Math.floor(random(next)*6)+1);
     emitGameEvent(next,{type:'ExpansionEventRolled',playerId:player.id,eventFace:face,redDie:dice[0]});
     resolveCitiesEvent(next,face,dice[0],roll);
    }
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
    else if(!next.citiesKnights)resolveDiceOutcome(next,player.id,roll);
    next.actionCounts[player.id] = 0;
  } else if (command.type === 'discardResources') {
    const discardPlayer = next.players.find(item => item.id === command.playerId)!;
    for (const [resource, amount] of Object.entries(command.resources)) { discardPlayer.resources[resource as ResourceId] -= amount ?? 0; next.bank[resource as ResourceId] += amount ?? 0; }
    delete next.pendingDiscards[command.playerId]; emitGameEvent(next, { type: 'ResourcesDiscarded', playerId: discardPlayer.id, resources: command.resources });
    if (!Object.keys(next.pendingDiscards).length) {next.turnStep=next.tradersTrade?(next.tradersTrade.pendingBarbarian='roll','tradeBarbarian'):next.barbarianAttack?(next.players.some(p=>p.id!==activePlayer(next).id&&countCards(p.resources)>0)?'attackSteal':'actions'):next.citiesKnights&&!next.citiesKnights.firstInvasion?'actions':next.naval?'chooseFleetVictim':'moveRobber';if(next.naval&&!next.players.some(p=>p.id!==activePlayer(next).id&&countCards(p.resources)>0))next.turnStep='actions';}
  } else if(command.type==='movePirate'){
    next.expansion!.pirateTileId=command.tileId;
    emitGameEvent(next,{type:'PirateMoved',playerId:player.id,targetId:command.tileId});
    const victim=command.stealFromPlayerId,cloth=next.expansion?.cloth;
    if(victim&&next.expansion?.cloth?.official===true&&cloth&&(command.stealCloth||!countCards(next.players.find(p=>p.id===victim)!.resources))&&(cloth.holdings[victim]??0)>0){
      cloth.holdings[victim]!--;cloth.holdings[player.id]=(cloth.holdings[player.id]??0)+1;
      emitGameEvent(next,{type:'ResourceStolen',playerId:player.id,otherPlayerId:victim,targetId:command.tileId,amount:1,action:'cloth'});recomputeAwards(next);
    }else if(victim)drawRobberTheft(next,player.id,victim,command.tileId);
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
  } else if(command.type==='claimWonder'){
    const site=command.wonderId==='greatWall'||command.wonderId==='greatBridge'
     ?Object.values(next.structures).find(s=>s.ownerId===player.id&&(WONDER_SITES[command.wonderId as 'greatWall'|'greatBridge'] as readonly string[]).includes(s.nodeId))?.nodeId
     :Object.values(next.structures).find(s=>s.ownerId===player.id&&s.level===2)?.nodeId;
    next.expansion!.wonders![command.wonderId]={ownerId:player.id,level:0,nodeId:site};
    emitGameEvent(next,{type:'WonderClaimed',playerId:player.id,targetId:command.wonderId});
  } else if(command.type==='buildWonder'){
    const wonders=next.expansion!.wonders!,entry=wonders[command.wonderId];
    const cost=wonderCost(next,entry?.level??0,command.wonderId);pay(player,cost);transferToBank(next,cost);
    const nodeId=entry?.nodeId??Object.values(next.structures).filter(s=>s.ownerId===player.id).map(s=>s.nodeId).sort()[0];
    wonders[command.wonderId]={ownerId:player.id,level:(entry?.level??0)+1,nodeId};
    emitGameEvent(next,{type:'WonderBuilt',playerId:player.id,targetId:command.wonderId,resources:cost});
  } else if(command.type==='placeForgottenPort'){
    const held=next.forgotten!.heldPorts[player.id]!,index=held.findIndex(p=>p.id===command.portId),port=held.splice(index,1)[0]!;
    next.ports.push({...port,connectionId:command.connectionId});
  } else if(command.type==='buildShip'){
    const cost=ISLAND_CROSSING.shipCost;pay(player,cost);transferToBank(next,cost);
    next.expansion!.ships[command.connectionId]={connectionId:command.connectionId,ownerId:player.id,builtTurn:next.turnCount};
    emitGameEvent(next,{type:'ShipConstructed',playerId:player.id,targetId:command.connectionId,resources:cost});collectShipReward(next,command.connectionId,player.id);revealRouteFog(next,command.connectionId,player.id);recomputeAwards(next);
  } else if(command.type==='moveShip'){
    const ships=next.expansion!.ships,ship=ships[command.fromConnectionId]!;
    delete ships[command.fromConnectionId];ships[command.connectionId]={...ship,connectionId:command.connectionId};
    next.expansion!.movedShipTurn=next.turnCount;emitGameEvent(next,{type:'ShipMoved',playerId:player.id,targetId:command.connectionId,sourceConnectionId:command.fromConnectionId});collectShipReward(next,command.connectionId,player.id);revealRouteFog(next,command.connectionId,player.id);recomputeAwards(next);
  } else if(command.type==='buildBridge'){
    pay(player,RIVER_BRIDGE_COST);transferToBank(next,RIVER_BRIDGE_COST);
    next.roads[command.connectionId]={id:'b:'+command.connectionId,connectionId:command.connectionId,ownerId:player.id,bridge:true};
    awardRiverGold(next.rivers!,player.id,3);
    emitGameEvent(next,{type:'BridgeConstructed',playerId:player.id,targetId:command.connectionId,resources:RIVER_BRIDGE_COST});
    recomputeAwards(next);
  } else if(command.type==='riverBuyResource'||command.type==='riverSellResource'){
    const river=next.rivers!,r=command.resource;
    if(command.type==='riverBuyResource'){
      river.gold[player.id]!-=2;river.supply+=2;river.goldPurchases[player.id]!++;
      next.bank[r]--;player.resources[r]++;
    }else{
      const ratio=portTradeRatio(next,player.id,r);
      player.resources[r]-=ratio;next.bank[r]+=ratio;river.gold[player.id]!++;river.supply--;
    }
    recomputeAwards(next);emitGameEvent(next,{type:'RiverGoldTraded',playerId:player.id,action:command.type,amount:command.type==='riverBuyResource'?-2:1,targetId:r});
  } else if (command.type === 'buildRoad') {
    const free = next.freeRoadsRemaining > 0;
    if (!free) { pay(player, RULESET.construction.road); transferToBank(next, RULESET.construction.road); }
    else next.freeRoadsRemaining--;
    next.roads[command.connectionId] = { id: `r:${command.connectionId}`, connectionId: command.connectionId, ownerId: player.id };
    if(next.rivers&&next.world.connections[command.connectionId]!.adjacentTileIds.some(id=>next.rivers!.riverTileIds.includes(id)))awardRiverGold(next.rivers,player.id,1);
    emitGameEvent(next, { type: 'RoadConstructed', playerId: player.id, targetId: command.connectionId, resources: free ? undefined : RULESET.construction.road });
    revealRouteFog(next,command.connectionId,player.id);recomputeAwards(next);
  } else if (command.type === 'buildSettlement') {
    pay(player, RULESET.construction.settlement); transferToBank(next, RULESET.construction.settlement);
    next.structures[command.nodeId] = { id: `s:${command.nodeId}`, nodeId: command.nodeId, ownerId: player.id, level: 1 };
    if(next.rivers&&next.world.nodes[command.nodeId]!.adjacentTileIds.some(id=>next.rivers!.riverTileIds.includes(id)))awardRiverGold(next.rivers,player.id,1);
    emitGameEvent(next, { type: 'SettlementConstructed', playerId: player.id, targetId: command.nodeId, resources: RULESET.construction.settlement });
    recomputeAwards(next);
  } else if (command.type === 'upgrade') {
    if(!next.structures[command.nodeId]!.cityRuins){pay(player, RULESET.construction.city); transferToBank(next, RULESET.construction.city);}
    delete next.structures[command.nodeId]!.cityRuins;next.structures[command.nodeId]!.level = 2;
    emitGameEvent(next, { type: 'SettlementUpgraded', playerId: player.id, targetId: command.nodeId, resources: RULESET.construction.city }); recomputeAwards(next);
  } else if (command.type === 'bankTrade') {
    const amount = command.amount ?? 1, ratio = portTradeRatio(next, player.id, command.give), given = amount * ratio;
    player.resources[command.give] -= given; next.bank[command.give] += given; player.resources[command.receive] += amount; next.bank[command.receive] -= amount;
    emitGameEvent(next, { type: 'BankTradeCompleted', playerId: player.id, resources: { [command.give]: -given, [command.receive]: amount } });
  } else if (command.type === 'buyDevelopmentCard') {
    pay(player, RULESET.construction.developmentCard); transferToBank(next, RULESET.construction.developmentCard);
    if(next.barbarianAttack&&!next.developmentDeck.length){
     const deck=next.barbarianAttack.discarded.splice(0);
     for(let i=deck.length-1;i>0;i--){const j=Math.floor(random(next)*(i+1));[deck[i],deck[j]]=[deck[j]!,deck[i]!];}
     next.developmentDeck=deck;
    }
    while(next.barbarianAttack&&next.developmentDeck[0]==='capture'&&!Object.values(next.barbarianAttack.barbarians).some(n=>n>0)){
     next.developmentDeck.shift();next.barbarianAttack.discarded.push('capture');
     if(!next.developmentDeck.length){
      const deck=next.barbarianAttack.discarded.splice(0);
      for(let i=deck.length-1;i>0;i--){const j=Math.floor(random(next)*(i+1));[deck[i],deck[j]]=[deck[j]!,deck[i]!];}
      next.developmentDeck=deck;
     }
    }
    const type = next.developmentDeck.shift()!, card: DevelopmentCard = { id: `dev:${next.turnCount}:${player.id}:${player.developmentCards.length}`, type, boughtTurn: next.turnCount, played: false }; player.developmentCards.push(card);
    if (type === 'victoryPoint' && !RULESET.mechanics.victoryCardsAreHidden) { card.played = true; player.victoryPoints++; }
    if(next.barbarianAttack){
     const a=next.barbarianAttack;
     if(['capture','knighthood','swiftKnight','treason'].includes(type)){
      a.pendingCard=type as AttackCard;card.played=true;
      if(attackCardChoices(next.world,a,player.id).length)next.turnStep='attackCard';
      else{a.discarded.push(type as AttackCard);delete a.pendingCard;}
     }
    }
    next.devCardBoughtThisTurn = true; emitGameEvent(next, { type: 'DevelopmentCardBought', playerId: player.id, cardType: type });
  } else if (command.type === 'playDevelopmentCard') {
    const card = player.developmentCards.find(item => item.id === command.cardId)!; card.played = true; if (RULESET.mechanics.oneActionDevelopmentCardPerTurn) next.devCardPlayedThisTurn = true;
    if (card.type === 'knight') {
      if(next.tradersTrade){
       next.tradersTrade.pendingBarbarian=state.turnStep==='awaitRoll'?'knightBeforeRoll':'knight';next.turnStep='tradeBarbarian';player.knightsPlayed++;recomputeAwards(next);
      }else{
      player.knightsPlayed++; next.robberResumeStep = state.turnStep === 'awaitRoll' ? 'awaitRoll' : 'actions'; next.turnStep = 'moveRobber'; recomputeAwards(next);
      }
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
    // Resolve an already-earned victory before advancing the active player.
    finishIfWon(next,player.id);
    if(next.phase==='finished')return {ok:true,state:next};
    if(next.expansion?.cloth?.official===true&&next.expansion.cloth?.villages.filter(v=>v.remaining===0).length!>=5){
      const cloth=next.expansion.cloth!,ranked=[...next.players].sort((a,b)=>{
       const points=(p:Player)=>p.victoryPoints+p.developmentCards.filter(c=>c.type==='victoryPoint'&&!c.played).length;
       return points(b)-points(a)||(cloth.holdings[b.id]??0)-(cloth.holdings[a.id]??0);
      });
      next.phase='finished';next.winnerId=ranked[0]!.id;
      for(const p of next.players){for(const c of p.developmentCards)if(c.type==='victoryPoint'&&!c.played){c.played=true;p.victoryPoints++;}}
      emitGameEvent(next,{type:'GameWon',playerId:next.winnerId});
    }else if(next.tradersTrade){
     const w=next.tradersTrade.wagons[player.id]!;w.remaining=WAGON_MOVEMENT[w.level]!;w.extended=false;w.arrived=false;w.attempted=[];w.journeys=1;next.turnStep='tradeMove';
    }else if(next.barbarianAttack){
     next.barbarianAttack.moving={remaining:Object.fromEntries(Object.values(next.barbarianAttack.knights).filter(k=>k.ownerId===player.id).map(k=>[k.id,3]))};
     next.turnStep='attackMove';
    }else if(next.merchantTrains?.builtThisTurn&&wagonDestinations(next.world,next.merchantTrains).length){
     next.merchantTrains.ballot={activeId:player.id,votes:[]};
    }else completeTurn(next,player);
  }
  if(next.barbarianAttack&&state.phase==='playing'&&(command.type==='buildSettlement'||command.type==='upgrade')){
   attackAfterBuilding(next.world,next.barbarianAttack,()=>Math.floor(random(next)*6)+Math.floor(random(next)*6)+2);
   emitGameEvent(next,{type:'BarbariansPlaced',playerId:player.id});recomputeAwards(next);
  }
  if(next.merchantTrains&&state.phase==='playing'&&
   (command.type==='buildSettlement'||command.type==='upgrade'))
   next.merchantTrains.builtThisTurn=true;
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
    output[deposit.resourceId] = (output[deposit.resourceId] ?? 0) + [tile.numberToken,...(tile.additionalNumbers??[])].reduce((sum,n)=>sum+(ways[n]??0),0) / totalOutcomes * level;
  }
  return output;
}
/** Expected flexible gold-field production, kept separate from fixed resources. */
export function expectedGoldProductionPerRound(state:GameState,nodeId:string,level:1|2=1){
 const ids=state.world.nodes[nodeId]?.adjacentTileIds??[];
 if(!ids.some(id=>state.world.tiles[id]?.goldField))return 0;
 const ways=diceWays(RULESET.economy.diceSides),total=RULESET.economy.diceSides**2;
 return ids.reduce((sum,id)=>{
  const tile=state.world.tiles[id];
  if(!tile?.goldField||!tile.numberToken||!state.naval&&RULESET.mechanics.robberBlocksProduction&&id===state.robberTileId)return sum;
  return sum+[tile.numberToken,...(tile.additionalNumbers??[])].reduce((n,t)=>n+(ways[t]??0),0)/total*level;
 },0);
}
export function expectedProductionNextRound(state: GameState, nodeId: string, level: 1 | 2 = 1) { return expectedProductionPerRound(state, nodeId, level); }
export function settlementSiteAllowed(state: GameState, nodeId: string) { return validNode(state, nodeId) && !state.structures[nodeId] && !violatesSettlementSpacing(state, nodeId); }
export { replayCommands, type ReplayResult } from './replay';
export function currentPlayer(state: GameState) { return activePlayer(state); }
export function wagonDecisionPlayer(state:GameState){
 const ballot=state.merchantTrains?.ballot;if(!ballot)return;
 if(ballot.chooserId)return state.players.find(p=>p.id===ballot.chooserId);
 if(ballot.allocating)return state.players.find(p=>p.id===unassignedWagonVoter(ballot));
 const start=state.players.findIndex(p=>p.id===ballot.activeId);
 return state.players[(start+ballot.votes.length)%state.players.length];
}
/** Public legal decisions for the acting seat. Choices are validated again by dispatch. */
export function citiesDecisionActions(state:GameState,playerId:string):GameCommand[] {
 const ck=state.citiesKnights,d=ck?.decisions[0];if(!ck||!d||d.playerId!==playerId)return [];
 let commands:GameCommand[]=[];
 switch(d.kind){
  case 'retreat':commands=d.destinations.map(nodeId=>({type:'retreatKnight',playerId,nodeId}));break;
  case 'pillage':commands=d.nodes.map(nodeId=>({type:'choosePillage',playerId,nodeId}));break;
  case 'reward':commands=d.tracks.map(track=>({type:'chooseReward',playerId,track}));break;
  case 'guildDues':{
   const goods:GoodsBundle={};let remaining=d.amount;
   for(const g of GOODS_IDS){const n=Math.min(remaining,goodCount(state,d.targetPlayerId,g));if(n)goods[g]=n;remaining-=n;}
   commands=[{type:'chooseGuildDues',playerId,goods}];break;
  }
  case 'espionage':commands=[...ck.hands[d.targetPlayerId]!.map(c=>({type:'chooseEspionage' as const,playerId,cardId:c.id})),{type:'chooseEspionage',playerId}];break;
  case 'progressDiscard':commands=ck.hands[playerId]!.map(c=>({type:'discardProgress',playerId,cardId:c.id}));break;
  case 'harbor':commands=COMMODITY_IDS.map(commodity=>({type:'harborGoods',playerId,commodity}));break;
  case 'treason':commands=Object.values(ck.knights).filter(k=>k.ownerId===playerId).map(k=>({type:'treasonRemove',playerId,knightId:k.id}));break;
  case 'treasonPlace':
   commands=[{type:'treasonPlace',playerId},...d.nodes.flatMap(nodeId=>([1,2,3] as const).map(strength=>({type:'treasonPlace' as const,playerId,nodeId,strength})))];break;
  case 'giveGoods':{
   let remaining=d.amount;const goods:GoodsBundle={};
   for(const good of GOODS_IDS){const n=Math.min(remaining,goodCount(state,playerId,good));if(n)goods[good]=n;remaining-=n;}
   commands=[{type:'giveGoods',playerId,goods}];break;
  }
 }
 return commands.filter(c=>!legal(state,c));
}
export function progressOptions(state:GameState,playerId:string,card:ProgressCard):GameCommand[] {
 const ck=state.citiesKnights;if(!ck)return [];
 const choices:ProgressChoices[]=[];
 const structures=Object.values(state.structures),knights=Object.values(ck.knights),tiles=Object.keys(state.world.tiles);
 switch(card.type){
  case 'alchemy':for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)choices.push({dice:[a,b]});break;
  case 'crane':for(const track of DEVELOPMENT_TRACKS)for(const s of structures.filter(s=>s.ownerId===playerId&&s.level===2))choices.push({track,nodeId:s.nodeId});break;
  case 'engineering':case 'medicine':for(const s of structures.filter(s=>s.ownerId===playerId))choices.push({nodeId:s.nodeId});break;
  case 'inventor':for(let i=0;i<tiles.length;i++)for(let j=i+1;j<tiles.length;j++)choices.push({tileIds:[tiles[i]!,tiles[j]!]});break;
  case 'roadBuilding':for(const edge of Object.keys(state.world.connections))choices.push({connectionIds:[edge]});break;
  case 'smithing':for(const k of knights.filter(k=>k.ownerId===playerId))choices.push({knightIds:[k.id]});break;
  case 'merchant':case 'taxation':for(const tile of tiles)choices.push({tileIds:[tile]});break;
  case 'merchantFleet':case 'resourceMonopoly':case 'tradeMonopoly':for(const good of GOODS_IDS)choices.push({good});break;
  case 'espionage':for(const p of state.players.filter(p=>p.id!==playerId&&ck.hands[p.id]!.length>0))choices.push({targetPlayerId:p.id});break;
  case 'diplomacy':for(const edge of Object.keys(state.roads))choices.push({connectionIds:[edge]});break;
  case 'intrigue':for(const k of knights)choices.push({knightIds:[k.id]});break;
  case 'treason':for(const p of state.players.filter(p=>p.id!==playerId))choices.push({targetPlayerId:p.id});break;
  case 'guildDues':
   for(const p of state.players.filter(p=>p.id!==playerId))choices.push({targetPlayerId:p.id});
   break;
  case 'commercialHarbor':choices.push({});break;
  default:choices.push({});
 }
 return choices.map(c=>({type:'playProgress' as const,playerId,cardId:card.id,choices:c})).filter(c=>!legal(state,c));
}
export function legalActions(state: GameState, playerId = currentPlayer(state).id): GameCommand[] {
  if(state.phase==='setup'&&state.expansion?.portSetup?.remaining.length){
   if(currentPlayer(state).id!==playerId)return [];
   return newWorldPortOptions(state.world,state.ports).map(connectionId=>({type:'placeNewWorldPort',playerId,connectionId}));
  }
  if(state.phase==='setup'&&state.expansion?.clothRobberPending){
   if(currentPlayer(state).id!==playerId)return [];
   return CLOTH_MAIN.filter(id=>state.world.tiles[id]?.numberToken===12).map(tileId=>({type:'chooseClothRobber',playerId,tileId}));
  }
  if(state.citiesKnights?.decisions.length)return citiesDecisionActions(state,playerId);
  if(state.tradersTrade&&state.phase==='playing'&&currentPlayer(state).id===playerId){
   const t=state.tradersTrade,w=t.wagons[playerId]!,p=currentPlayer(state);
   if(state.turnStep==='tradeMove')return [
    {type:'finishTradeWagon' as const,playerId},
    ...tradeWagonMoves(state.world,t,state.roads,playerId,p.resources.wheat).map(m=>({type:'moveTradeWagon' as const,playerId,edgeId:m.edgeId,extend:m.extend})),
    ...p.developmentCards.filter(c=>c.type==='swiftJourney'&&!c.played).map(c=>({type:'tradeSwiftJourney' as const,playerId,cardId:c.id}))
   ].filter(c=>!legal(state,c)) as GameCommand[];
   if(state.turnStep==='tradeBarbarian')return Object.keys(t.barbarians).flatMap(barbarianId=>tradeBarbarianEdges(state.world,t).map(edgeId=>({type:'moveTradeBarbarian' as const,playerId,barbarianId,edgeId})));
  }
  if(state.barbarianAttack&&state.phase==='playing'){
   const a=state.barbarianAttack,p=state.players.find(p=>p.id===playerId);
   if(!p||currentPlayer(state).id!==playerId)return [];
   if(state.turnStep==='attackCard')return attackCardChoices(state.world,a,playerId).slice(0,1).map(c=>({type:'playAttackCard',playerId,...c}));
   if(state.turnStep==='attackMove'){
    const finish:GameCommand={type:'finishAttack',playerId};
    return [...(!legal(state,finish)?[finish]:[]),...attackMoveOptions(state.world,a,playerId,p.resources.wheat).map(c=>({type:'moveAttackKnight' as const,playerId,...c}))];
   }
   if(state.turnStep==='attackSteal'){
    const targets=state.players.filter(o=>o.id!==playerId&&countCards(o.resources)>0);
    return targets.length?targets.map(o=>({type:'attackSteal',playerId,targetPlayerId:o.id})):[{type:'attackSteal',playerId}];
   }
  }
  const candidates: GameCommand[] = [
    ...(state.forgotten?.heldPorts[playerId]??[]).flatMap(port=>forgottenPortOptions(state,playerId,port.id).map(connectionId=>({type:'placeForgottenPort' as const,playerId,portId:port.id,connectionId}))),
    ...(state.barbarianAttack?[
     ...(state.turnStep==='attackCard'?attackCardChoices(state.world,state.barbarianAttack,playerId).slice(0,1).map(c=>({type:'playAttackCard' as const,playerId,...c})):[]),
     ...(state.turnStep==='attackMove'?[{type:'finishAttack' as const,playerId},...attackMoveOptions(state.world,state.barbarianAttack,playerId,state.players.find(p=>p.id===playerId)!.resources.wheat).map(c=>({type:'moveAttackKnight' as const,playerId,...c}))]:[]),
     ...(state.turnStep==='attackSteal'?state.players.filter(p=>p.id!==playerId).map(p=>({type:'attackSteal' as const,playerId,targetPlayerId:p.id})):[]),
     ...RESOURCE_IDS.flatMap(resource=>[true,false].map(buy=>({type:'attackGold' as const,playerId,resource,buy})))
    ]:[]),
    ...(state.turnStep==='chooseFleetVictim'?[{type:'fleetSteal' as const,playerId},...state.players.filter(p=>p.id!==playerId).map(p=>({type:'fleetSteal' as const,playerId,victimId:p.id}))]:[]),
    ...(state.turnStep==='chooseGold'&&state.pendingGold?.[playerId]?GOLD_RESOURCES.map(resource=>({type:'chooseGold' as const,playerId,resource})):[]),
    { type: 'endTurn', playerId }, { type: 'rollDice', playerId }, { type: 'buyDevelopmentCard', playerId },
    ...(state.citiesKnights?[
     ...DEVELOPMENT_TRACKS.flatMap(track=>Object.values(state.structures).filter(s=>s.ownerId===playerId&&s.level===2).map(s=>({type:'improveCity' as const,playerId,track,nodeId:s.nodeId}))),
     ...Object.values(state.world.nodes).filter(n=>n.buildable).map(n=>({type:'recruitKnight' as const,playerId,nodeId:n.id})),
     ...Object.values(state.citiesKnights.knights).filter(k=>k.ownerId===playerId).flatMap(k=>[
      {type:'activateKnight' as const,playerId,knightId:k.id},{type:'promoteKnight' as const,playerId,knightId:k.id},{type:'chaseRobber' as const,playerId,knightId:k.id},
      ...knightDestinations(state,k).map(nodeId=>({type:'moveKnight' as const,playerId,knightId:k.id,nodeId}))
     ]),
     ...Object.values(state.structures).filter(s=>s.ownerId===playerId&&s.level===2).map(s=>({type:'buildWall' as const,playerId,nodeId:s.nodeId})),
     ...state.citiesKnights.hands[playerId]!.filter(card=>card.type!=='espionage'&&card.type!=='guildDues').flatMap(card=>progressOptions(state,playerId,card)),
     ...(state.citiesKnights.commercialHarbor?.turn===state.turnCount?state.players.filter(p=>p.id!==playerId).flatMap(p=>RESOURCE_IDS.map(resource=>({type:'harborOffer' as const,playerId,targetPlayerId:p.id,resource}))):[]),
     ...GOODS_IDS.flatMap(give=>GOODS_IDS.filter(receive=>receive!==give).map(receive=>({type:'bankTradeGoods' as const,playerId,give,receive}))),
     ...state.citiesKnights.hands[playerId]!.map(c=>({type:'discardProgress' as const,playerId,cardId:c.id}))
    ]:[]),
    ...Object.values(state.world.connections).filter(c=>c.buildable&&(state.tradersTrade?!!tradeEdgeCost(state.world,state.tradersTrade,state.roads,playerId,c.id):c.kind==='perimeter'?RULESET.world.allowPerimeterRoads:RULESET.world.allowInteriorRoads)).map(connection => ({ type: 'buildRoad', playerId, connectionId: connection.id } as const)),
    ...(state.naval?[
     ...convertibleShipIds(state,playerId).flatMap(connectionId=>state.players.find(p=>p.id===playerId)!.developmentCards.filter(c=>navalCardEligible(state,c)).map(c=>({type:'convertShip' as const,playerId,connectionId,cardId:c.id}))),
     {type:'attackFortress' as const,playerId}
    ]:[]),
    ...(state.rivers?[
      ...state.rivers.bridgeSiteIds.map(connectionId=>({type:'buildBridge' as const,playerId,connectionId})),
      ...RESOURCE_IDS.flatMap(resource=>[{type:'riverBuyResource' as const,playerId,resource},{type:'riverSellResource' as const,playerId,resource}])
    ]:[]),
    ...(state.expansion?.wonders?wonderDefinitions(state).map(w=>({
      type:state.expansion?.preset==='officialWonders'&&!state.expansion.wonders?.[w.id]?'claimWonder' as const:'buildWonder' as const,playerId,wonderId:w.id
    })):[]),
    ...(state.expansion?Object.values(state.world.connections).filter(c=>['sea','coast'].includes(analyzeMaritimeGeography(state.world).connectionTypes[c.id]??'')).map(connection=>({type:'buildShip' as const,playerId,connectionId:connection.id})):[]),
    ...Object.values(state.world.nodes).filter(node=>node.buildable&&(node.type==='center'?RULESET.world.allowCenterSettlements:RULESET.world.allowVertexSettlements)).map(node => ({ type: 'buildSettlement', playerId, nodeId: node.id } as const)),
    ...Object.values(state.structures).map(structure => ({ type: 'upgrade', playerId, nodeId: structure.nodeId } as const)),
    ...RESOURCE_IDS.flatMap(give => RESOURCE_IDS.filter(receive => receive !== give).map(receive => ({ type: 'bankTrade' as const, playerId, give, receive }))),
  ];
  return candidates.filter(candidate => !legal(state, candidate));
}

export {CITIES_SCENARIOS,createCitiesScenario,type CitiesScenario} from './citiesScenarios';

export * from './explorationTransport';
export * from './explorationMissions';
export * from './explorationScenarios';

export {CLOTH_SMALL} from './clothIslands';
