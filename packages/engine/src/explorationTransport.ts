import type {GeographyConfig} from '@hexlands/world';
import { seededRandom, type HexTile, type ResourceId, type WorldGraph,type SphericalRegionBinding } from '@hexlands/world';
import {advanceMission,createMissionTrack,lairHero,missionPoints,spiceAdvantages,type ExplorationSite,type Mission,type MissionTrack} from './explorationMissions';

export type ExplorationScenario = 'landHo' | 'pirateLairs' | 'fish' | 'spices' | 'explorersPirates';
export type ExplorationRegion = 'moon' | 'sun';
export const EXPLORATION_SCENARIOS = {
  landHo: { victory: 8, missions: [] },
  pirateLairs: { victory: 12, missions: ['pirateLairs'] },
  fish: { victory: 15, missions: ['pirateLairs', 'fish'] },
  spices: { victory: 15, missions: ['fish', 'spices'] },
  explorersPirates: { victory: 17, missions: ['pirateLairs', 'fish', 'spices'] },
} as const satisfies Record<ExplorationScenario, {victory:number; missions:readonly Mission[]}>;

export type CargoKind = 'settler' | 'crew' | 'fish' | 'spice';
export type CargoLocation = {kind:'ship'|'harbor'; id:string};
export interface ExpeditionCargo { id:string; kind:CargoKind; ownerId:string; location:CargoLocation }
export interface ExpeditionShip { id:string; ownerId:string; routeId:string; moved:number; boosted:boolean; stopped:boolean; tributePaid?:boolean; chaseAttempted?:boolean }
export interface ExpeditionHarbor { id:string; ownerId:string; nodeId:string }
export interface ExpeditionSettlement { ownerId:string; nodeId:string }
export interface ExpeditionSetup {
  queue:{playerId:string;kind:'harbor'|'settlement'|'road'|'ship'}[]; index:number;
  harborCandidates:string[]; startingLandIds:string[]; settlementNodes:Record<string,string>;
  neutralPlayerIds?:string[];
  fixedTargets?:Record<string,Record<'harbor'|'settlement'|'road'|'ship',string>>;
}
export type ExpeditionResource = Exclude<ResourceId,'water'>;
/** Shared construction prices for the expedition rules and player reference. */
export const EXPEDITION_COSTS={
  road:{wood:1,brick:1},settlement:{wood:1,brick:1,wheat:1,wool:1},
  harbor:{wheat:2,ore:2},ship:{wood:1,wool:1},crew:{ore:1,wool:1}
} as const satisfies Record<string,Partial<Record<ExpeditionResource,number>>>;
export interface ExpeditionWallet { resources:Record<ExpeditionResource,number>; gold:number }
export type ExpeditionTradeBundle=Partial<Record<ExpeditionResource|'gold',number>>;
export interface ExpeditionTrade {from:string;to:string;give:ExpeditionTradeBundle;receive:ExpeditionTradeBundle}
type Route = {id:string; ends:[string,string]; tiles:string[]};
type Corner = {id:string; tiles:string[]};
export interface ExplorationBoard {
  routes:Record<string,Route>; corners:Record<string,Corner>;
  known:Record<string,HexTile>;
  /** Authoritative only. Never serialize this field to a player view. */
  concealed:Record<string,{region:ExplorationRegion; tile:HexTile}>;
  numberBags:Record<ExplorationRegion,number[]>;
}
export interface ExpeditionState {
  geographyConfig?:GeographyConfig;
  geographySeed?:number;
  sphericalRegion?:SphericalRegionBinding;
  scenario:ExplorationScenario; board:ExplorationBoard; players:string[]; activePlayerId:string;
  phase:'setup'|'awaitRoll'|'discard'|'placePirate'|'tradeBuild'|'movement'|'finished'; setup?:ExpeditionSetup; winnerId?:string; activeShipId?:string; wallets:Record<string,ExpeditionWallet>;
  resourceSupply:Record<ExpeditionResource,number>; goldSupply:number; goldPurchases:number;
  ships:Record<string,ExpeditionShip>; harbors:Record<string,ExpeditionHarbor>;
  settlements:Record<string,ExpeditionSettlement>; cargo:Record<string,ExpeditionCargo>;
  roads:Record<string,string>;
  /** Site definitions for unrevealed tiles are authoritative only. */
  sites:Record<string,ExplorationSite>; tracks:Partial<Record<Mission,MissionTrack>>;
  councilDockNodeIds:string[]; turnNumber:number; randomSeed:number; randomIndex:number;
  fishRolled:boolean; fastGoldUsed:number; pirateTileId?:string; pirateOwnerId?:string;
  pirateSeaTileIds:string[]; pendingDiscards:Record<string,number>; lastDice?:[number,number];
  pendingTrade?:ExpeditionTrade; nextId:number;
}
export type ExpeditionCommand =
 | {type:'setupPlace';playerId:string;kind:'harbor'|'settlement'|'road'|'ship';targetId:string}
 | {type:'rollProduction';playerId:string}
 | {type:'discard';playerId:string;resources:Partial<Record<ExpeditionResource,number>>}
 | {type:'placePirate';playerId:string;tileId:string;victimId?:string}
 | {type:'chasePirate';playerId:string;shipId:string;tileId:string;victimId?:string}
 | {type:'beginMovement';playerId:string}
 | {type:'move';playerId:string;shipId:string;routeId:string;viaRouteIds?:string[]}
 | {type:'finishShip';playerId:string;shipId:string}
 | {type:'boost';playerId:string;shipId:string}
 | {type:'transfer';playerId:string;cargoId:string;to:CargoLocation}
 | {type:'swap';playerId:string;shipId:string;harborId:string}
 | {type:'offerTrade';playerId:string;to:string;give:ExpeditionTradeBundle;receive:ExpeditionTradeBundle}
 | {type:'respondTrade';playerId:string;accept:boolean}
 | {type:'cancelTrade';playerId:string}
 | {type:'buyResource';playerId:string;resource:ExpeditionResource}
 | {type:'tradeResource';playerId:string;give:ExpeditionResource;receive:ExpeditionResource|'gold'}
 | {type:'fastGold';playerId:string;give:ExpeditionResource}
 | {type:'buildCrew';playerId:string;at:CargoLocation}
 | {type:'placeCrew';playerId:string;cargoId:string;tileId:string}
 | {type:'recoverCrew';playerId:string;tileId:string;shipId:string}
 | {type:'rollFish';playerId:string}
 | {type:'catchFish';playerId:string;tileId:string;shipId:string}
 | {type:'deliverCargo';playerId:string;cargoId:string}
 | {type:'buildShip';playerId:string;routeId:string;replaceShipId?:string}
 | {type:'buildSettler';playerId:string;at:CargoLocation}
 | {type:'buildHarbor';playerId:string;nodeId:string}
 | {type:'buildRoad';playerId:string;routeId:string}
 | {type:'buildSettlement';playerId:string;nodeId:string}
 | {type:'deploySettler';playerId:string;shipId:string;nodeId:string}
 | {type:'endTurn';playerId:string};

const resources:ExpeditionResource[]=['wood','brick','ore','wheat','wool'];
const fail=(reason:string):never=>{throw new Error(reason);};
const insist=(condition:unknown,reason:string):void=>{if(!condition)fail(reason);};
const adjacent=(b:ExplorationBoard,route:string,node:string)=>b.routes[route]?.ends.includes(node)??false;
const routesTouch=(b:ExplorationBoard,a:string,c:string)=>a!==c&&!!b.routes[a]?.ends.some(n=>b.routes[c]?.ends.includes(n));
const sameLocation=(a:CargoLocation,b:CargoLocation)=>a.kind===b.kind&&a.id===b.id;
export const EXPEDITION_SHIP_CAPACITY=2;
export const expeditionCargoSize=(kind:CargoKind)=>kind==='settler'||kind==='fish'?2:1;
const contents=(s:ExpeditionState,at:CargoLocation)=>Object.values(s.cargo).filter(c=>sameLocation(c.location,at));
function room(s:ExpeditionState,at:CargoLocation,kind:CargoKind,ignore?:string){
  return contents(s,at).filter(c=>c.id!==ignore).reduce((n,c)=>n+expeditionCargoSize(c.kind),0)+expeditionCargoSize(kind)<=EXPEDITION_SHIP_CAPACITY;
}
function locationOwner(s:ExpeditionState,at:CargoLocation){
  return at.kind==='ship'?s.ships[at.id]?.ownerId:s.harbors[at.id]?.ownerId;
}
function touches(s:ExpeditionState,shipId:string,harborId:string){
  const ship=s.ships[shipId],harbor=s.harbors[harborId];
  return !!ship&&!!harbor&&adjacent(s.board,ship.routeId,harbor.nodeId);
}
function seaRoute(b:ExplorationBoard,id:string){
  const route=b.routes[id];
  // Unknown terrain is never consulted for navigation. Frame edges have one tile.
  return !!route&&(route.tiles.length===1||route.tiles.some(t=>b.known[t]?.terrainId==='lake'));
}
function pay(s:ExpeditionState,id:string,cost:Partial<Record<ExpeditionResource,number>>){
  const wallet=s.wallets[id]!;
  for(const [r,n] of Object.entries(cost))insist(wallet.resources[r as ExpeditionResource]>=n!, 'Insufficient resources.');
  for(const [r,n] of Object.entries(cost)){
    wallet.resources[r as ExpeditionResource]-=n!;s.resourceSupply[r as ExpeditionResource]+=n!;
  }
}
function reward(s:ExpeditionState,id:string,tile:HexTile){
  const resource=s.sites[tile.id]||tile.goldField?undefined:tile.deposits.find(d=>resources.includes(d.resourceId as ExpeditionResource))?.resourceId as ExpeditionResource|undefined;
  if(resource){
    // Discovery is mandatory even when the matching resource is exhausted.
    if(s.resourceSupply[resource]>0){s.resourceSupply[resource]--;s.wallets[id]!.resources[resource]++;}
  }
  else {insist(s.goldSupply>=2,'Insufficient gold supply.');s.goldSupply-=2;s.wallets[id]!.gold+=2;}
}
/** Build topology from an existing world. Only the specified tiles are hidden. Number bags
 * are shuffled independently, and tokens are assigned on discovery in region order. */
export function createExplorationBoard(world:WorldGraph, hidden:Record<string,ExplorationRegion>,
  numberBags:Record<ExplorationRegion,number[]>, seed:number):ExplorationBoard{
  const random=seededRandom(seed);
  const shuffled=(values:number[])=>{const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;};
  const routes:Record<string,Route>={},corners:Record<string,Corner>={},known:Record<string,HexTile>={},concealed:ExplorationBoard['concealed']={};
  for(const e of Object.values(world.connections))if(e.kind==='perimeter')routes[e.id]={id:e.id,ends:[e.fromNodeId,e.toNodeId],tiles:[...e.adjacentTileIds]};
  for(const n of Object.values(world.nodes))if(n.type==='vertex')corners[n.id]={id:n.id,tiles:[...n.adjacentTileIds]};
  for(const tile of Object.values(world.tiles)){
    const region=hidden[tile.id];
    if(region)concealed[tile.id]={region,tile:structuredClone(tile)};
    else known[tile.id]=structuredClone(tile);
  }
  for(const id of Object.keys(hidden))insist(!!concealed[id],'Unknown hidden tile.');
  return {routes,corners,known,concealed,numberBags:{moon:shuffled(numberBags.moon),sun:shuffled(numberBags.sun)}};
}
/** Safe projection for UI and AI. The topology is public; hidden terrain, tokens,
 * rewards and remaining token order are deliberately absent. */
export function explorationView(s:ExpeditionState,viewerId:string){
  const {concealed,numberBags:_,...publicBoard}=s.board;
  const {wallets,sites,pirateSeaTileIds,sphericalRegion:____,randomSeed:__,randomIndex:___,...rest}=s;
  const visibleSites=Object.fromEntries(Object.entries(sites).filter(([id])=>!!s.board.known[id]).map(([id,site])=>{
    if(site.kind==='lair'&&!site.resolved){const {number:_,...visible}=site;return [id,visible];}
    return [id,site];
  })) as Record<string, Exclude<ExplorationSite,{kind:'lair'}>|Omit<Extract<ExplorationSite,{kind:'lair'}>,'number'> & {number?:number}>;
  const visiblePirateTiles=pirateSeaTileIds.filter(id=>s.board.known[id]?.terrainId==='lake');
  const pirateVictimsByTile=Object.fromEntries(visiblePirateTiles.map(id=>[id,expeditionPirateVictims(s,id,viewerId)]));
  return structuredClone({...rest,pirateSeaTileIds:visiblePirateTiles,pirateVictimsByTile,sites:visibleSites,
    ownWallet:wallets[viewerId],board:{...publicBoard,unknownTileIds:Object.keys(concealed)}});
}
/** Eligible owners are public through ship positions and whether they hold
 * any cards or gold. The contents of their hands remain private. */
export function expeditionPirateVictims(s:ExpeditionState,tileId:string,playerId:string):string[]{
  return s.players.filter(p=>p!==playerId&&Object.values(s.ships).some(ship=>
    ship.ownerId===p&&s.board.routes[ship.routeId]?.tiles.includes(tileId))&&
    (s.wallets[p]!.gold>0||resources.some(r=>s.wallets[p]!.resources[r]>0)));
}
export function createExpeditionState(input:{scenario:ExplorationScenario;board:ExplorationBoard;players:string[];
  wallets:Record<string,ExpeditionWallet>;goldSupply:number;resourceSupply?:Record<ExpeditionResource,number>;ships?:ExpeditionShip[];harbors?:ExpeditionHarbor[];
  settlements?:ExpeditionSettlement[];roads?:Record<string,string>;cargo?:ExpeditionCargo[];sites?:Record<string,ExplorationSite>;councilDockNodeIds?:string[];
  pirateSeaTileIds?:string[];randomSeed?:number;startPhase?:'awaitRoll'|'tradeBuild'}):ExpeditionState{
  insist(input.players.length>=2&&input.players.length<=4&&new Set(input.players).size===input.players.length,'Invalid players.');
  const index=<T extends {id:string}>(items:T[]|undefined)=>Object.fromEntries((items??[]).map(x=>[x.id,structuredClone(x)])) as Record<string,T>;
  for(const id of input.players)insist(!!input.wallets[id],'Missing wallet.');
  const resourceSupply=input.resourceSupply??Object.fromEntries(resources.map(r=>[r,19-input.players.reduce((n,p)=>n+input.wallets[p]!.resources[r],0)])) as Record<ExpeditionResource,number>;
  insist(resources.every(r=>Number.isInteger(resourceSupply[r])&&resourceSupply[r]>=0),'Invalid resource supply.');
  return {scenario:input.scenario,board:structuredClone(input.board),players:[...input.players],activePlayerId:input.players[0]!,
    phase:input.startPhase??'awaitRoll',wallets:structuredClone(input.wallets),resourceSupply:structuredClone(resourceSupply),goldSupply:input.goldSupply,goldPurchases:0,ships:index(input.ships),harbors:index(input.harbors),
    sites:structuredClone(input.sites??{}),tracks:Object.fromEntries(EXPLORATION_SCENARIOS[input.scenario].missions.map(m=>[m,createMissionTrack(input.players)])),
    councilDockNodeIds:[...input.councilDockNodeIds??[]],pirateSeaTileIds:[...input.pirateSeaTileIds??[]],pendingDiscards:{},
    turnNumber:0,randomSeed:input.randomSeed??0,randomIndex:0,fishRolled:false,fastGoldUsed:0,
    settlements:Object.fromEntries((input.settlements??[]).map(x=>[x.nodeId,structuredClone(x)])),roads:{...input.roads},cargo:index(input.cargo),nextId:1};
}
function nextId(s:ExpeditionState,prefix:string){
  let id:string;do{id=prefix+':'+s.nextId++;}while(s.ships[id]||s.cargo[id]||s.harbors[id]);return id;
}
function canLoadAtHarbor(s:ExpeditionState,at:CargoLocation,owner:string){
  if(locationOwner(s,at)!==owner)return false;
  if(at.kind==='harbor')return true;
  return Object.values(s.harbors).some(h=>h.ownerId===owner&&touches(s,at.id,h.id));
}
function revealAt(s:ExpeditionState,ship:ExpeditionShip){
  const route=s.board.routes[ship.routeId]!;
  const ids=[...new Set(route.ends.flatMap(n=>s.board.corners[n]?.tiles??[]))].filter(id=>!!s.board.concealed[id]).sort();
  for(const id of ids){
    const hidden=s.board.concealed[id]!,tile=structuredClone(hidden.tile);
    const token=tile.numberToken===undefined||s.sites[id]?undefined:s.board.numberBags[hidden.region].shift();
    if(tile.numberToken!==undefined&&token!==undefined){
      tile.numberToken=token;tile.deposits=tile.deposits.map(d=>({...d,productivity:token}));
    }
    if(s.sites[id]){
      delete tile.numberToken;tile.deposits=[];
      if(s.sites[id]?.kind==='lair')tile.goldField=true;
    }
    s.board.known[id]=tile;delete s.board.concealed[id];reward(s,ship.ownerId,tile);
  }
  return ids.length>0;
}
function rollDie(s:ExpeditionState){
  return 1+Math.floor(seededRandom((s.randomSeed+s.randomIndex++)>>>0)()*6);
}
function produce(s:ExpeditionState,roll:number){
  const due=Object.fromEntries(s.players.map(p=>[p,Object.fromEntries(resources.map(r=>[r,0]))])) as Record<string,Record<ExpeditionResource,number>>;
  const gold=Object.fromEntries(s.players.map(p=>[p,0])) as Record<string,number>;
  const buildings=[...Object.values(s.settlements),...Object.values(s.harbors)];
  for(const building of buildings)for(const tileId of s.board.corners[building.nodeId]?.tiles??[]){
    if(!s.players.includes(building.ownerId))continue;
    const tile=s.board.known[tileId];if(!tile)continue;
    const site=s.sites[tileId];
    if(site?.kind==='lair'){
      if(site.resolved&&site.number===roll)gold[building.ownerId]!+=2;
      continue;
    }
    if(site||tile.numberToken!==roll)continue;
    for(const deposit of tile.deposits)if(resources.includes(deposit.resourceId as ExpeditionResource))due[building.ownerId]![deposit.resourceId as ExpeditionResource]++;
  }
  const received=new Set<string>();
  for(const r of resources){
    const claimants=s.players.filter(p=>due[p]![r]>0),total=claimants.reduce((n,p)=>n+due[p]![r],0);
    if(total>s.resourceSupply[r]&&claimants.length>1)continue;
    for(const p of claimants){
      const amount=Math.min(due[p]![r],s.resourceSupply[r]);s.resourceSupply[r]-=amount;
      s.wallets[p]!.resources[r]+=amount;if(amount)received.add(p);
    }
  }
  for(const p of s.players){
    const amount=Math.min(s.goldSupply,gold[p]!+(received.has(p)?0:1));
    s.goldSupply-=amount;s.wallets[p]!.gold+=amount;
  }
}
function afterDiscards(s:ExpeditionState){
  if(!Object.keys(s.pendingDiscards).length)s.phase=s.scenario==='landHo'||!s.pirateSeaTileIds.some(id=>s.board.known[id]?.terrainId==='lake'&&id!==s.pirateTileId)?'tradeBuild':'placePirate';
}
function piratePlacement(s:ExpeditionState,tileId:string,victimId?:string){
  insist(s.pirateSeaTileIds.includes(tileId)&&s.board.known[tileId]?.terrainId==='lake','Choose an allowed sea hex.');
  insist(s.pirateOwnerId!==s.activePlayerId||s.pirateTileId!==tileId,'Move the pirate to another hex.');
  const victims=expeditionPirateVictims(s,tileId,s.activePlayerId);
  if(victimId)insist(victims.includes(victimId),'Choose an eligible opponent.');
  s.pirateTileId=tileId;s.pirateOwnerId=s.activePlayerId;
  const site=s.sites[tileId];if(site?.kind==='fish')site.haul=false;
  insist(victims.length<2||!!victimId,'Choose an eligible opponent.');
  const victim=victimId??victims[0];if(!victim)return;
  const wallet=s.wallets[victim]!,cards=resources.flatMap(r=>Array<ExpeditionResource>(wallet.resources[r]).fill(r));
  if(cards.length){
    const card=cards[Math.floor(seededRandom((s.randomSeed+s.randomIndex++)>>>0)()*cards.length)]!;
    wallet.resources[card]--;s.wallets[s.activePlayerId]!.resources[card]++;
  }else {wallet.gold--;s.wallets[s.activePlayerId]!.gold++;}
}
function points(s:ExpeditionState,mission:Mission,playerId:string){
  const track=s.tracks[mission];insist(!!track,'This mission is not enabled.');
  s.tracks[mission]=advanceMission(track!,playerId);
}
function pointsAtSite(s:ExpeditionState,ship:ExpeditionShip,tileId:string){
  const route=s.board.routes[ship.routeId];
  return !!s.board.known[tileId]&&!!route&&(route.tiles.includes(tileId)||route.ends.some(n=>s.board.corners[n]?.tiles.includes(tileId)));
}
export function expeditionSailingBudget(boosted:boolean,swiftVoyage:number){return 4+swiftVoyage+(boosted?2:0);}
/** Paths may cross occupied edges, but may only end on an edge with room.
 * Discovery ends movement, so an unrevealed tile cannot be crossed in transit.
 * Only public topology and the set of unknown tile IDs are consulted. */
export function expeditionSailingPaths(
  view:{board:Pick<ExplorationBoard,'routes'|'corners'|'known'> & {unknownTileIds:string[]};ships:Record<string,ExpeditionShip>},
  ship:ExpeditionShip,remaining:number
):Record<string,string[]>{
  const paths:Record<string,string[]>={};
  if(ship.stopped||remaining<=0)return paths;
  const counts=new Map<string,number>(), byCorner=new Map<string,string[]>(), unknown=new Set(view.board.unknownTileIds);
  for(const s of Object.values(view.ships))if(s.id!==ship.id)counts.set(s.routeId,(counts.get(s.routeId)??0)+1);
  for(const r of Object.values(view.board.routes))for(const n of r.ends){
    const entries=byCorner.get(n)??[];entries.push(r.id);byCorner.set(n,entries);
  }
  const discovers=(id:string)=>view.board.routes[id]!.ends.some(n=>
    view.board.corners[n]?.tiles.some(t=>unknown.has(t)));
  const queue:{id:string;path:string[]}[]=[{id:ship.routeId,path:[]}],seen=new Set([ship.routeId]);
  for(let i=0;i<queue.length;i++){
    const current=queue[i]!;
    if(current.path.length>=remaining)continue;
    for(const n of view.board.routes[current.id]?.ends??[])for(const id of byCorner.get(n)??[]){
      const route=view.board.routes[id]!;
      if(seen.has(id)||!(route.tiles.length===1||route.tiles.some(t=>view.board.known[t]?.terrainId==='lake')))continue;
      seen.add(id);
      const path=[...current.path,id];
      if((counts.get(id)??0)<2)paths[id]=path;
      else if(!discovers(id))queue.push({id,path});
    }
  }
  return paths;
}
export function expeditionMovementAllowance(s:ExpeditionState,ship:ExpeditionShip){
  return expeditionSailingBudget(ship.boosted,spiceAdvantages(s.sites,ship.ownerId).swiftVoyage);
}
function crewsUsed(s:ExpeditionState,id:string){
  return Object.values(s.cargo).filter(c=>c.ownerId===id&&c.kind==='crew').length+
    Object.values(s.sites).reduce((n,site)=>n+(site.kind==='lair'?site.crews.filter(p=>p===id).length:site.kind==='spice'&&site.friendId===id?1:0),0);
}
function buildingOwner(s:ExpeditionState,node:string){
  return s.settlements[node]?.ownerId??Object.values(s.harbors).find(h=>h.nodeId===node)?.ownerId;
}
function openLand(s:ExpeditionState,tiles:string[]){
  return tiles.every(t=>!!s.board.known[t]&&
    (s.sites[t]?.kind!=='lair'||s.sites[t].resolved)&&
    (s.sites[t]?.kind!=='spice'||!!s.sites[t].friendId))&&
    tiles.some(t=>s.board.known[t]?.terrainId!=='lake'||s.sites[t]?.kind==='spice');
}
function settlementSite(s:ExpeditionState,node:string){
  const corner=s.board.corners[node];
  return !!corner&&openLand(s,corner.tiles)&&!buildingOwner(s,node)&&
    !Object.values(s.board.routes).some(r=>r.ends.includes(node)&&r.ends.some(n=>n!==node&&!!buildingOwner(s,n)));
}
/** Attach the scenario setup sequence, optionally with printed placements. */
export function beginExpeditionSetup(s:ExpeditionState,harborCandidates:string[],startingLandIds:string[],fixedTargets?:ExpeditionSetup['fixedTargets']):ExpeditionState{
  const next=structuredClone(s);
  // In a two-player game the unused colors leave their starting buildings and roads
  // as obstacles. Their settler ships are removed before play.
  const neutralPlayerIds:string[]=[];
  if(next.players.length===2)for(let i=0;neutralPlayerIds.length<2;i++){
    const id=`neutral:${i}`;if(!next.players.includes(id))neutralPlayerIds.push(id);
  }
  const forward=[...next.players,...neutralPlayerIds],reverse=[...forward].reverse();
  const queue:ExpeditionSetup['queue']=[
    ...forward.map(playerId=>({playerId,kind:'harbor' as const})),
    ...reverse.map(playerId=>({playerId,kind:'settlement' as const})),
    ...forward.flatMap(playerId=>[{playerId,kind:'road' as const},...(neutralPlayerIds.includes(playerId)?[]:[{playerId,kind:'ship' as const}])])
  ];
  next.setup={queue,index:0,harborCandidates:[...harborCandidates],startingLandIds:[...startingLandIds],settlementNodes:{},...(neutralPlayerIds.length?{neutralPlayerIds}:{}),...(fixedTargets?{fixedTargets}: {})};
  next.phase='setup';next.activePlayerId=queue[0]!.playerId;return next;
}
/** Legal setup targets for the current placement, without cloning the game. */
export function expeditionSetupTargets(s:ExpeditionState):string[]{
 const step=s.setup?.queue[s.setup.index],fixed=step?s.setup?.fixedTargets?.[step.playerId]?.[step.kind]:undefined;
 const legal=legalExpeditionSetupTargets(s);
 return fixed?legal.filter(id=>id===fixed):legal;
}
function legalExpeditionSetupTargets(s:ExpeditionState):string[]{
  const setup=s.setup,step=setup?.queue[setup.index];
  if(s.phase!=='setup'||!setup||!step)return [];
  if(step.kind==='harbor'||step.kind==='settlement'){
    return Object.keys(s.board.corners).filter(id=>settlementSite(s,id)&&
      s.board.corners[id]!.tiles.some(t=>setup.startingLandIds.includes(t))&&
      (step.kind!=='harbor'||setup.harborCandidates.includes(id)));
  }
  if(step.kind==='road')return Object.values(s.board.routes).filter(r=>
    r.ends.includes(setup.settlementNodes[step.playerId]!)&&openLand(s,r.tiles)&&!s.roads[r.id]).map(r=>r.id);
  return Object.values(s.board.routes).filter(r=>seaRoute(s.board,r.id)&&!r.tiles.some(t=>s.board.concealed[t])&&
    Object.values(s.harbors).some(h=>h.ownerId===step.playerId&&r.ends.includes(h.nodeId))&&
    !Object.values(s.ships).some(ship=>ship.routeId===r.id)).map(r=>r.id);
}
function setupPlace(s:ExpeditionState,command:Extract<ExpeditionCommand,{type:'setupPlace'}>){
  const setup=s.setup,step=setup?.queue[setup.index],id=command.playerId,target=command.targetId;
  insist(s.phase==='setup'&&step?.kind===command.kind&&step.playerId===id,'Choose the required setup piece.');
  if(setup?.fixedTargets)insist(expeditionSetupTargets(s).includes(target),'Use the marked starting position.');
  if(command.kind==='harbor'||command.kind==='settlement'){
    const corner=s.board.corners[target];
    insist(settlementSite(s,target)&&corner?.tiles.some(t=>setup!.startingLandIds.includes(t)),'Choose an open starting intersection.');
    if(command.kind==='harbor'){
      insist(setup!.harborCandidates.includes(target),'Choose a marked harbor intersection.');
      const harborId=nextId(s,'harbor');s.harbors[harborId]={id:harborId,ownerId:id,nodeId:target};
    }else{
      s.settlements[target]={ownerId:id,nodeId:target};setup!.settlementNodes[id]=target;
    }
  }else if(command.kind==='road'){
    const route=s.board.routes[target];
    insist(!!route&&route.ends.includes(setup!.settlementNodes[id]!)&&openLand(s,route.tiles)&&!s.roads[target],
      'Place the road beside your starting settlement.');
    s.roads[target]=id;
  }else{
    const route=s.board.routes[target];
    insist(!!route&&seaRoute(s.board,target)&&!route.tiles.some(t=>s.board.concealed[t])&&
      Object.values(s.harbors).some(h=>h.ownerId===id&&route.ends.includes(h.nodeId)),'Place the settler ship beside your harbor.');
    insist(!Object.values(s.ships).some(x=>x.routeId===target),'Build new ships on an empty route.');
    const shipId=nextId(s,'ship');s.ships[shipId]={id:shipId,ownerId:id,routeId:target,moved:0,boosted:false,stopped:false};
    const cargoId=nextId(s,'settler');s.cargo[cargoId]={id:cargoId,kind:'settler',ownerId:id,location:{kind:'ship',id:shipId}};
  }
  setup!.index++;
  if(setup!.index<setup!.queue.length){s.activePlayerId=setup!.queue[setup!.index]!.playerId;return;}
  for(const player of s.players){
    const node=setup!.settlementNodes[player]!;
    for(const tileId of s.board.corners[node]?.tiles??[]){
      const resource=s.board.known[tileId]?.deposits[0]?.resourceId as ExpeditionResource|undefined;
      if(resource&&resources.includes(resource)&&s.resourceSupply[resource]>0){
        s.resourceSupply[resource]--;s.wallets[player]!.resources[resource]++;
      }
    }
  }
  s.activePlayerId=s.players[0]!;s.phase='awaitRoll';
}
function resolveLairs(s:ExpeditionState){
  for(const [tileId,site] of Object.entries(s.sites)){
    if(site.kind!=='lair'||site.capturedTurn!==s.turnNumber||site.resolved)continue;
    const start=s.players.indexOf(s.activePlayerId);
    for(let i=0;i<s.players.length;i++){
      const player=s.players[(start+i)%s.players.length]!;
      if(site.crews.includes(player)){
        const gold=Math.min(2,s.goldSupply);s.goldSupply-=gold;s.wallets[player]!.gold+=gold;
        points(s,'pirateLairs',player);
      }
    }
    const hero=lairHero(site.crews,()=>rollDie(s));points(s,'pirateLairs',hero);
    site.crews.splice(site.crews.indexOf(hero),1);site.resolved=true;
    const tile=s.board.known[tileId];if(tile)tile.numberToken=site.number;
  }
}
/** Public score components, shared by victory checks and the match summary. */
export function expeditionVictoryBreakdown(s:ExpeditionState,playerId:string){
  const settlements=Object.values(s.settlements).filter(x=>x.ownerId===playerId).length;
  const harbors=2*Object.values(s.harbors).filter(x=>x.ownerId===playerId).length;
  const missions=Object.fromEntries(Object.entries(s.tracks).map(([id,track])=>[id,missionPoints(track,playerId)])) as Partial<Record<Mission,number>>;
  return {settlements,harbors,missions,total:expeditionVictoryPoints(s,playerId)};
}
export function expeditionVictoryPoints(s:ExpeditionState,playerId:string){
  return Object.values(s.settlements).filter(x=>x.ownerId===playerId).length+
    2*Object.values(s.harbors).filter(x=>x.ownerId===playerId).length+
    Object.values(s.tracks).reduce((n,t)=>n+missionPoints(t,playerId),0);
}
function checkVictory(s:ExpeditionState){
  if(expeditionVictoryPoints(s,s.activePlayerId)>=EXPLORATION_SCENARIOS[s.scenario].victory){
    s.winnerId=s.activePlayerId;s.phase='finished';return true;
  }
  return false;
}
/** Atomic reducer. Callers retain the original state on any rejected command.
 * Production, trades and mission actions are separate engine responsibilities. */
export function dispatchExpedition(state:ExpeditionState,command:ExpeditionCommand):
  {ok:true;state:ExpeditionState}|{ok:false;reason:string}{
  try{
    insist(state.phase!=='finished','This game has ended.');
    if(state.pendingTrade){
      insist(command.type==='respondTrade'&&command.playerId===state.pendingTrade.to||
        command.type==='cancelTrade'&&command.playerId===state.pendingTrade.from,'Resolve the pending trade first.');
    }else{
      insist(command.type!=='respondTrade'&&command.type!=='cancelTrade','No trade is pending.');
      insist(command.type==='discard'?!!state.pendingDiscards[command.playerId]:command.playerId===state.activePlayerId,'It is not your turn.');
    }
    const s=structuredClone(state),id=command.playerId;
    const shipFor=(shipId:string)=>{const ship=s.ships[shipId];insist(ship?.ownerId===id,'Choose your ship.');return ship!;};
    const build=()=>insist(s.phase==='tradeBuild','Build during the trade and build phase.');
    const move=()=>insist(s.phase==='movement','Use ships during the movement phase.');
    switch(command.type){
      case 'setupPlace':{
        setupPlace(s,command);
        // Unused colors are placed automatically and never take turns.
        while(s.phase==='setup'&&s.setup?.neutralPlayerIds?.includes(s.activePlayerId)){
          const step=s.setup.queue[s.setup.index]!,targets=expeditionSetupTargets(s);
          insist(targets.length,'No legal neutral setup position.');
          const targetId=targets[0]!;
          setupPlace(s,{type:'setupPlace',playerId:step.playerId,kind:step.kind,targetId});
        }
        break;
      }
      case 'rollProduction':{
        insist(s.phase==='awaitRoll','Roll only at the start of the turn.');
        const dice:[number,number]=[rollDie(s),rollDie(s)];s.lastDice=dice;
        const roll=dice[0]+dice[1];
        if(roll!==7){produce(s,roll);s.phase='tradeBuild';break;}
        for(const p of s.players){
          const count=resources.reduce((n,r)=>n+s.wallets[p]!.resources[r],0);
          if(count>7)s.pendingDiscards[p]=Math.floor(count/2);
        }
        s.phase='discard';afterDiscards(s);break;
      }
      case 'discard':{
        insist(s.phase==='discard','No discard is pending.');
        let total=0;
        for(const [r,n] of Object.entries(command.resources)){
          insist(resources.includes(r as ExpeditionResource)&&Number.isInteger(n)&&n!>=0&&s.wallets[id]!.resources[r as ExpeditionResource]>=n!,'Invalid discard.');
          total+=n!;
        }
        insist(total===s.pendingDiscards[id],'Discard the required number of resources.');
        pay(s,id,command.resources);delete s.pendingDiscards[id];afterDiscards(s);break;
      }
      case 'placePirate':{
        insist(s.phase==='placePirate','No pirate placement is pending.');
        piratePlacement(s,command.tileId,command.victimId);s.phase='tradeBuild';break;
      }
      case 'chasePirate':{
        move();const ship=shipFor(command.shipId);
        insist(s.scenario!=='landHo'&&!!s.pirateTileId&&s.pirateOwnerId!==id,'There is no opposing pirate to chase.');
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        insist(ship.moved===0&&!ship.chaseAttempted&&s.board.routes[ship.routeId]?.tiles.includes(s.pirateTileId!),
          'Choose an unmoved ship beside the pirate.');
        insist(s.pirateSeaTileIds.includes(command.tileId)&&s.board.known[command.tileId]?.terrainId==='lake','Choose an allowed sea hex.');
        const die=rollDie(s),bonus=spiceAdvantages(s.sites,id);ship.chaseAttempted=true;
        if(die===6||die===4&&bonus.pirateBonus4>0||die===5&&bonus.pirateBonus5>0)piratePlacement(s,command.tileId,command.victimId);
        break;
      }
      case 'beginMovement': build();s.phase='movement';break;
      case 'offerTrade':{
        build();insist(s.players.includes(command.to)&&command.to!==id,'Choose another player.');
        const keys=[...resources,'gold'] as const;
        const valid=(bundle:ExpeditionTradeBundle)=>Object.entries(bundle).every(([key,n])=>
          keys.includes(key as typeof keys[number])&&Number.isInteger(n)&&n>=0)&&Object.values(bundle).some(n=>n!>0);
        insist(valid(command.give)&&valid(command.receive),'Enter valid trade quantities.');
        insist(keys.every(k=>!(command.give[k]&&command.receive[k])),'A trade cannot exchange the same good both ways.');
        const count=(p:string,k:typeof keys[number])=>k==='gold'?s.wallets[p]!.gold:s.wallets[p]!.resources[k];
        insist(keys.every(k=>count(id,k)>=(command.give[k]??0)),'You cannot afford this offer.');
        s.pendingTrade={from:id,to:command.to,give:structuredClone(command.give),receive:structuredClone(command.receive)};break;
      }
      case 'respondTrade':{
        const trade=s.pendingTrade;insist(!!trade&&trade.to===id,'No offer for this player.');
        if(command.accept){
          const keys=[...resources,'gold'] as const;
          const count=(p:string,k:typeof keys[number])=>k==='gold'?s.wallets[p]!.gold:s.wallets[p]!.resources[k];
          insist(keys.every(k=>count(trade!.from,k)>=(trade!.give[k]??0)&&count(trade!.to,k)>=(trade!.receive[k]??0)),
            'A player cannot afford this trade.');
          for(const k of keys){
            const delta=(trade!.give[k]??0)-(trade!.receive[k]??0);
            if(k==='gold'){s.wallets[trade!.from]!.gold-=delta;s.wallets[trade!.to]!.gold+=delta;}
            else {s.wallets[trade!.from]!.resources[k]-=delta;s.wallets[trade!.to]!.resources[k]+=delta;}
          }
        }
        delete s.pendingTrade;break;
      }
      case 'cancelTrade':delete s.pendingTrade;break;
      case 'buyResource':{
        build();insist(resources.includes(command.resource),'Choose a resource.');
        insist(s.goldPurchases<2,'You may buy only two resources with gold per turn.');
        insist(s.wallets[id]!.gold>=2&&s.resourceSupply[command.resource]>0,'Cannot buy this resource.');
        s.wallets[id]!.gold-=2;s.goldSupply+=2;s.resourceSupply[command.resource]--;
        s.wallets[id]!.resources[command.resource]++;s.goldPurchases++;break;
      }
      case 'tradeResource':{
        build();insist(resources.includes(command.give)&&(command.receive==='gold'||resources.includes(command.receive))&&command.give!==command.receive,'Choose different resources.');
        if(command.receive==='gold')insist(s.goldSupply>0,'The gold supply is empty.');
        else insist(s.resourceSupply[command.receive]>0,'The resource supply is empty.');
        pay(s,id,{[command.give]:3});
        if(command.receive==='gold'){s.goldSupply--;s.wallets[id]!.gold++;}
        else {s.resourceSupply[command.receive]--;s.wallets[id]!.resources[command.receive]++;}
        break;
      }
      case 'fastGold':{
        build();insist(resources.includes(command.give),'Choose a resource.');
        insist(s.fastGoldUsed<spiceAdvantages(s.sites,id).fastGold&&s.goldSupply>0,'No Fast Gold trade is available.');
        pay(s,id,{[command.give]:1});s.goldSupply--;s.wallets[id]!.gold++;s.fastGoldUsed++;break;
      }
      case 'move':{
        move();const ship=shipFor(command.shipId);
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        insist(!ship.stopped&&ship.moved<expeditionMovementAllowance(s,ship),'This ship has no movement remaining.');
        const path=[...command.viaRouteIds??[],command.routeId];
        insist(path.length<=expeditionMovementAllowance(s,ship)-ship.moved,'This ship has no movement remaining.');
        let previous=ship.routeId;
        const visited=new Set([previous]);
        for(const [index,routeId] of path.entries()){
          insist(!visited.has(routeId)&&routesTouch(s.board,previous,routeId)&&seaRoute(s.board,routeId),'Choose a connected sea route.');
          visited.add(routeId);
          if(index<path.length-1)insist(!s.board.routes[routeId]!.ends.some(n=>
            s.board.corners[n]?.tiles.some(t=>!!s.board.concealed[t])),'Discovery ends movement.');
          previous=routeId;
        }
        insist(Object.values(s.ships).filter(x=>x.routeId===command.routeId).length<2,'This route already contains two ships.');
        if(s.pirateTileId&&s.pirateOwnerId!==id&&!ship.tributePaid&&
           [ship.routeId,...path].some(r=>s.board.routes[r]?.tiles.includes(s.pirateTileId!))){
          insist(s.wallets[id]!.gold>=1,'Moving by the pirate costs one gold.');
          s.wallets[id]!.gold--;s.goldSupply++;ship.tributePaid=true;
        }
        s.activeShipId=ship.id;ship.routeId=command.routeId;ship.moved+=path.length;
        if(revealAt(s,ship))ship.stopped=true;
        break;
      }
      case 'finishShip':{
        move();const ship=shipFor(command.shipId);
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        ship.stopped=true;s.activeShipId=undefined;break;
      }
      case 'boost':{
        move();const ship=shipFor(command.shipId);
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        insist(!ship.boosted&&!ship.stopped,'This ship cannot buy movement.');
        pay(s,id,{wool:1});ship.boosted=true;break;
      }
      case 'transfer':{
        move();const cargo=s.cargo[command.cargoId];
        insist(cargo?.ownerId===id&&locationOwner(s,command.to)===id,'Choose your cargo and destination.');
        const from=cargo!.location,to=command.to;
        insist(!sameLocation(from,to),'Cargo is already there.');
        insist(from.kind!==to.kind,'Transfer cargo through a harbor.');
        const shipId=from.kind==='ship'?from.id:to.id,harborId=from.kind==='harbor'?from.id:to.id;
        insist(!s.activeShipId||s.activeShipId===shipId,'Finish the current ship first.');
        insist(touches(s,shipId,harborId),'Ship must touch the harbor.');
        insist(room(s,to,cargo!.kind),'The destination is full.');
        cargo!.location=structuredClone(to);break;
      }
      case 'swap':{
        move();const ship=shipFor(command.shipId),harbor=s.harbors[command.harborId];
        insist(harbor?.ownerId===id&&touches(s,ship.id,command.harborId),'Ship must touch your harbor.');
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        const aboard=contents(s,{kind:'ship',id:ship.id}),stored=contents(s,{kind:'harbor',id:command.harborId});
        insist(aboard.length>0&&stored.length>0,'Both locations must contain cargo.');
        for(const c of aboard)c.location={kind:'harbor',id:command.harborId};
        for(const c of stored)c.location={kind:'ship',id:ship.id};
        break;
      }
      case 'buildShip':{
        build();insist(seaRoute(s.board,command.routeId),'Choose a known sea route.');
        const route=s.board.routes[command.routeId]!;
        insist(!route.tiles.some(t=>s.board.concealed[t]),'A new ship cannot discover a tile.');
        insist(Object.values(s.harbors).some(h=>h.ownerId===id&&route.ends.includes(h.nodeId)),'Build beside your harbor.');
        insist(!Object.values(s.ships).some(x=>x.routeId===route.id),'Build new ships on an empty route.');
        if(command.replaceShipId){
          const old=shipFor(command.replaceShipId);
          insist(Object.values(s.ships).filter(x=>x.ownerId===id).length===3,'Replace a ship only when all ships are in use.');
          for(const c of contents(s,{kind:'ship',id:old.id}))delete s.cargo[c.id];
          delete s.ships[old.id];
        } else insist(Object.values(s.ships).filter(x=>x.ownerId===id).length<3,'All ships are in use.');
        pay(s,id,EXPEDITION_COSTS.ship);const shipId=nextId(s,'ship');
        s.ships[shipId]={id:shipId,ownerId:id,routeId:route.id,moved:0,boosted:false,stopped:false};break;
      }
      case 'buildSettler':{
        build();insist(canLoadAtHarbor(s,command.at,id),'Place the settler in your harbor or an adjacent ship.');
        insist(room(s,command.at,'settler'),'The destination is full.');
        insist(Object.values(s.cargo).filter(c=>c.ownerId===id&&c.kind==='settler').length<2,'All settlers are in use.');
        pay(s,id,EXPEDITION_COSTS.settlement);const cargoId=nextId(s,'settler');
        s.cargo[cargoId]={id:cargoId,kind:'settler',ownerId:id,location:structuredClone(command.at)};break;
      }
      case 'buildCrew':{
        build();insist(s.scenario!=='landHo','Crews are not available in this scenario.');
        insist(canLoadAtHarbor(s,command.at,id),'Place the crew in your harbor or an adjacent ship.');
        insist(room(s,command.at,'crew')&&crewsUsed(s,id)<9,'No crew space or supply available.');
        pay(s,id,EXPEDITION_COSTS.crew);const cargoId=nextId(s,'crew');
        s.cargo[cargoId]={id:cargoId,kind:'crew',ownerId:id,location:structuredClone(command.at)};break;
      }
      case 'placeCrew':{
        move();const crew=s.cargo[command.cargoId];
        insist(crew?.ownerId===id&&crew.kind==='crew'&&crew.location.kind==='ship','Choose a crew aboard your ship.');
        const ship=shipFor(crew!.location.id),site=s.sites[command.tileId];
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        insist(pointsAtSite(s,ship,command.tileId)&&!!site,'Ship must touch a known mission site.');
        if(site!.kind==='lair'){
          insist(!!s.tracks.pirateLairs&&site!.capturedTurn===undefined&&site!.crews.length<3,'This lair cannot receive crews.');
          site!.crews.push(id);delete s.cargo[crew!.id];
          if(site!.crews.length===3)site!.capturedTurn=s.turnNumber;
        } else if(site!.kind==='spice'){
          insist(!!s.tracks.spices&&!site!.friendId&&site!.remaining>0,'This village already has a crew.');
          site!.friendId=id;site!.remaining--;
          s.cargo[crew!.id]={id:crew!.id,kind:'spice',ownerId:id,location:{kind:'ship',id:ship.id}};
        } else fail('Crews cannot be placed on a fish shoal.');
        break;
      }
      case 'recoverCrew':{
        move();const ship=shipFor(command.shipId),site=s.sites[command.tileId];
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        insist(site?.kind==='lair'&&site.resolved&&site.capturedTurn!==undefined&&site.capturedTurn<s.turnNumber&&site.crews.includes(id),
          'Your crew cannot be recovered yet.');
        insist(pointsAtSite(s,ship,command.tileId)&&room(s,{kind:'ship',id:ship.id},'crew'),'Ship must have space beside the lair.');
        if(site!.kind==='lair')site!.crews.splice(site!.crews.indexOf(id),1);
        const cargoId=nextId(s,'crew');s.cargo[cargoId]={id:cargoId,kind:'crew',ownerId:id,location:{kind:'ship',id:ship.id}};break;
      }
      case 'rollFish':{
        move();insist(!!s.tracks.fish&&!s.fishRolled&&!s.activeShipId,'Roll once between ship movements.');
        const onSites=Object.values(s.sites).filter(x=>x.kind==='fish'&&x.haul).length;
        const aboard=Object.values(s.cargo).filter(x=>x.kind==='fish').length;
        insist(onSites+aboard<6,'No fish hauls remain in supply.');
        const roll=rollDie(s);s.fishRolled=true;
        for(const [tileId,site] of Object.entries(s.sites)){
          if(s.board.known[tileId]&&site.kind==='fish'&&site.number===roll&&!site.haul&&tileId!==s.pirateTileId){site.haul=true;break;}
        }
        break;
      }
      case 'catchFish':{
        move();const ship=shipFor(command.shipId),site=s.sites[command.tileId];
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        insist(site?.kind==='fish'&&site.haul&&pointsAtSite(s,ship,command.tileId),'Choose a fish haul beside your ship.');
        insist(room(s,{kind:'ship',id:ship.id},'fish'),'The ship is full.');
        if(site?.kind==='fish')site.haul=false;
        const cargoId=nextId(s,'fish');s.cargo[cargoId]={id:cargoId,kind:'fish',ownerId:id,location:{kind:'ship',id:ship.id}};break;
      }
      case 'deliverCargo':{
        move();const cargo=s.cargo[command.cargoId];
        insist(cargo?.ownerId===id&&cargo.location.kind==='ship'&&(cargo.kind==='fish'||cargo.kind==='spice'),'Choose fish or spice aboard your ship.');
        const ship=shipFor(cargo!.location.id);
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        insist(s.board.routes[ship.routeId]?.ends.some(n=>s.councilDockNodeIds.includes(n)),'Dock at the Council of Catan.');
        points(s,cargo!.kind==='fish'?'fish':'spices',id);delete s.cargo[cargo!.id];break;
      }
      case 'buildHarbor':{
        build();const node=command.nodeId,settlement=s.settlements[node],corner=s.board.corners[node];
        insist(settlement?.ownerId===id&&!!corner,'Choose your coastal settlement.');
        insist(corner!.tiles.some(t=>s.board.known[t]?.terrainId==='lake')||Object.values(s.board.routes).some(r=>r.ends.includes(node)&&r.tiles.length===1),'This settlement is not coastal.');
        insist(Object.values(s.harbors).filter(h=>h.ownerId===id).length<4,'All harbors are in use.');
        pay(s,id,EXPEDITION_COSTS.harbor);delete s.settlements[node];const harborId=nextId(s,'harbor');
        s.harbors[harborId]={id:harborId,ownerId:id,nodeId:node};break;
      }
      case 'buildRoad':{
        build();const route=s.board.routes[command.routeId];
        insist(!!route&&openLand(s,route!.tiles)&&!s.roads[command.routeId],'Choose an open land path.');
        const connected=route!.ends.some(n=>{
          const owner=buildingOwner(s,n);if(owner)return owner===id;
          return Object.entries(s.roads).some(([r,p])=>p===id&&s.board.routes[r]?.ends.includes(n));
        });
        insist(connected,'Connect the road to your network.');
        insist(Object.values(s.roads).filter(p=>p===id).length<15,'All roads are in use.');
        pay(s,id,EXPEDITION_COSTS.road);s.roads[command.routeId]=id;break;
      }
      case 'buildSettlement':{
        build();const node=command.nodeId;
        insist(settlementSite(s,node),'Choose an open land intersection respecting distance.');
        insist(Object.entries(s.roads).some(([r,p])=>p===id&&s.board.routes[r]?.ends.includes(node)),'Connect to your road.');
        insist(Object.values(s.settlements).filter(x=>x.ownerId===id).length<5,'All settlements are in use.');
        pay(s,id,EXPEDITION_COSTS.settlement);s.settlements[node]={ownerId:id,nodeId:node};break;
      }
      case 'deploySettler':{
        move();const ship=shipFor(command.shipId),node=command.nodeId;
        insist(!s.activeShipId||s.activeShipId===ship.id,'Finish the current ship first.');
        insist(adjacent(s.board,ship.routeId,node),'The ship must point to this intersection.');
        const corner=s.board.corners[node];
        insist(!!corner&&settlementSite(s,node),'Choose an open land intersection respecting distance.');
        insist(Object.values(s.settlements).filter(x=>x.ownerId===id).length<5,'All settlements are in use.');
        const settler=contents(s,{kind:'ship',id:ship.id}).find(c=>c.kind==='settler');
        insist(!!settler,'This ship has no settler.');
        delete s.cargo[settler!.id];delete s.ships[ship.id];s.activeShipId=undefined;
        s.settlements[node]={ownerId:id,nodeId:node};break;
      }
      case 'endTurn':{
        move();resolveLairs(s);if(checkVictory(s))break;
        const next=(s.players.indexOf(id)+1)%s.players.length;
        s.activePlayerId=s.players[next]!;s.phase='awaitRoll';s.activeShipId=undefined;s.goldPurchases=0;
        s.turnNumber++;s.fishRolled=false;s.fastGoldUsed=0;
        for(const ship of Object.values(s.ships))if(ship.ownerId===s.activePlayerId){ship.moved=0;ship.boosted=false;ship.stopped=false;ship.tributePaid=false;ship.chaseAttempted=false;}
        checkVictory(s);break;
      }
      default:fail('Unknown expedition command.');
    }
    if(s.phase!=='finished')checkVictory(s);
    return {ok:true,state:s};
  }catch(error){return {ok:false,reason:error instanceof Error?error.message:'Invalid expedition command.'};}
}
