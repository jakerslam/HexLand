import {CLOTH_SMALL} from '@hexlands/engine';
import {homeIslandId,desertRegionReward,navalHomeNode,planNavalRoute,navalDistanceToFortress,navalLiveDistance,navalWarshipCount,navalCardEligible,wagonDecisionPlayer,wagonDestinations,fishSpendSelection,attackCardChoices,attackMoveOptions,tradeWagonMoves,tradeWagonPlan,tradeBarbarianEdges} from '@hexlands/engine';
import { citiesDecisionActions,cityProduction,invasionStrength,GOODS_IDS,isCommodity,progressOptions,type GoodId, bankTradeRatioForPlayer, commandRejectionReason, constructionSiteReason, currentPlayer, dispatch, expectedProductionPerRound, expectedGoldProductionPerRound, legalActions, robberVictimsForTile,pirateVictims, settlementSiteAllowed, type GameCommand, type GameState, type TradeBundle } from '@hexlands/engine';
import { RESOURCE_IDS, RULESET } from '@hexlands/content';
import { seededRandom, analyzeMaritimeGeography,type ResourceId } from '@hexlands/world';

export interface PlayerController { chooseAction(state: GameState): GameCommand }
/** Evaluate only the recipient's own holdings and expected production. */
export function evaluateTradeResponse(state:GameState):GameCommand|undefined{
 const offer=state.pendingTrade,player=offer&&state.players.find(p=>p.id===offer.to);
 if(!offer||!player||player.controller!=='ai')return;
 const affordable=RESOURCE_IDS.every(id=>player.resources[id]>=(offer.receive[id]??0))&&(state.rivers?.gold[player.id]??state.barbarianAttack?.gold[player.id]??0)>=(offer.receiveGold??0);
 const value=(bundle:TradeBundle)=>RESOURCE_IDS.reduce((sum,id)=>sum+(bundle[id]??0)*needWeight(state,player.id,id),0);
 const incoming=value(offer.give)+(offer.giveGold??0)*1.15,outgoing=value(offer.receive)+(offer.receiveGold??0)*1.15;
 if(affordable&&incoming>outgoing*1.15)return {type:'respondTrade',playerId:player.id,response:'accept'};
 if(!offer.giveGold&&!offer.receiveGold&&player.strategy==='strong'&&incoming>outgoing*.65){
  const give={...offer.receive};
  const expensive=RESOURCE_IDS.filter(id=>(give[id]??0)>0).sort((a,b)=>needWeight(state,player.id,b)-needWeight(state,player.id,a))[0];
  if(expensive){give[expensive]=(give[expensive]??0)-1;
   if(RESOURCE_IDS.some(id=>(give[id]??0)>0)&&value(give)<incoming*1.1&&RESOURCE_IDS.every(id=>(give[id]??0)<=player.resources[id]))
    return {type:'counterTrade',playerId:player.id,give,receive:{...offer.give}};
  }
 }
 return {type:'respondTrade',playerId:player.id,response:'reject'};
}
export function evaluateGoodsTradeResponse(state:GameState):GameCommand|undefined {
 const offer=state.pendingGoodsTrade,ck=state.citiesKnights,player=offer&&state.players.find(p=>p.id===offer.to);
 if(!offer||!ck||!player||player.controller!=='ai')return;
 const count=(g:GoodId)=>isCommodity(g)?ck.commodities[player.id]![g]:player.resources[g];
 const affordable=GOODS_IDS.every(g=>count(g)>=(offer.receive[g]??0));
 const value=(b:Partial<Record<GoodId,number>>)=>GOODS_IDS.reduce((n,g)=>n+(b[g]??0)*(isCommodity(g)?1.4:needWeight(state,player.id,g)),0);
 return {type:'respondGoodsTrade',playerId:player.id,response:affordable&&value(offer.give)>=value(offer.receive)?'accept':'reject'};
}
export type AiDiagnostic = 'invalidAction' | 'actionLimit' | 'expansionRoad' | 'objectiveCompleted';
export interface ExpansionObjective { targetNodeId: string; connectionIds: string[]; production: Partial<Record<ResourceId, number>>; cost: TradeBundle; score: number; reason: string }
const COSTS = { road: RULESET.construction.road as TradeBundle, settlement: RULESET.construction.settlement as TradeBundle, city: RULESET.construction.city as TradeBundle };

function needWeight(state: GameState, playerId: string, resource: ResourceId) {
  const player = state.players.find(item => item.id === playerId)!;
  const income = Object.values(state.structures).filter(structure => structure.ownerId === playerId).reduce((sum, structure) => sum + (expectedProductionPerRound(state, structure.nodeId, structure.level)[resource] ?? 0), 0);
  const inventory = player.resources[resource], floor = Math.min(COSTS.settlement[resource] ?? 0, 1) + Math.min(COSTS.road[resource] ?? 0, 1);
  return Math.max(.18, 2.2 / (1 + income * 1.8 + inventory * .32) + (inventory < floor ? 1.1 : 0));
}
function bundleValue(state: GameState, playerId: string, bundle: TradeBundle) { return Object.entries(bundle).reduce((sum, [resource, amount]) => sum + (amount ?? 0) * needWeight(state, playerId, resource as ResourceId), 0); }
function siteScore(state: GameState, nodeId: string, playerId: string) {
  const node = state.world.nodes[nodeId]!, production = expectedProductionPerRound(state, nodeId), owned = new Map<ResourceId, number>();
  for (const structure of Object.values(state.structures).filter(item => item.ownerId === playerId)) for (const [resource, rate] of Object.entries(expectedProductionPerRound(state, structure.nodeId, structure.level))) owned.set(resource as ResourceId, (owned.get(resource as ResourceId) ?? 0) + rate);
  const resources = new Set<ResourceId>(); let score = 0;
  for (const resource of RESOURCE_IDS) { const rate = production[resource] ?? 0; score += rate * needWeight(state, playerId, resource); if (rate > 0) resources.add(resource); score += rate * .2 / (1 + (owned.get(resource) ?? 0)); }
  // Gold can cover whichever resource is currently most scarce.
  const gold=expectedGoldProductionPerRound(state,nodeId);
  if(gold)score+=gold*Math.max(...RESOURCE_IDS.map(resource=>needWeight(state,playerId,resource)))*.9;
  score += resources.size * .34;
  const portAtSite = state.ports.find(port => {
    const connection = state.world.connections[port.connectionId];
    return connection.fromNodeId === nodeId || connection.toNodeId === nodeId;
  });
  if (portAtSite) {
    const ownsPort = state.ports.some(port => {
      const connection = state.world.connections[port.connectionId];
      return state.structures[connection.fromNodeId]?.ownerId === playerId || state.structures[connection.toNodeId]?.ownerId === playerId;
    });
    score += ownsPort ? .12 : .65;
  }
  const contested = Object.values(state.roads).some(road => {
    const connection = state.world.connections[road.connectionId];
    return road.ownerId !== playerId && (connection.fromNodeId === nodeId || connection.toNodeId === nodeId);
  });
  if (contested) score += .35;
  score+=desertRegionReward(state,playerId,nodeId)*.65;
  score += ((state.seed + nodeId.length * 31) % 13) * .0001;
  return score;
}
function roadOptions(state: GameState) {
  // Keep coastal edges free for the pirate scenario's required shipping line.
  const geography=state.naval?analyzeMaritimeGeography(state.world):undefined;
  return Object.values(state.world.connections).filter(connection => connection.buildable &&
   (!geography||geography.connectionTypes[connection.id]==='land')&&
   (connection.kind === 'interior' ? RULESET.world.allowInteriorRoads : RULESET.world.allowPerimeterRoads));
}
function ownedNetworkNodes(state: GameState, playerId: string) {
  const nodes = new Set<string>();
  for (const structure of Object.values(state.structures)) if (structure.ownerId === playerId) nodes.add(structure.nodeId);
  for (const road of Object.values(state.roads)) if (road.ownerId === playerId) { const connection = state.world.connections[road.connectionId]; if (connection) { nodes.add(connection.fromNodeId); nodes.add(connection.toNodeId); } }
  return nodes;
}
function pathsFromNetwork(state: GameState, playerId: string) {
  const queue = [...ownedNetworkNodes(state, playerId)];
  const parent = new Map<string, { node: string; connection: string } | null>(queue.map(node => [node, null]));
  const adjacent = new Map<string, ReturnType<typeof roadOptions>>();
  for (const connection of roadOptions(state)) for (const node of [connection.fromNodeId, connection.toNodeId]) {
    const edges = adjacent.get(node) ?? []; edges.push(connection); adjacent.set(node, edges);
  }
  for (let index = 0; index < queue.length; index++) {
    const nodeId = queue[index]!;
    if(state.structures[nodeId]&&state.structures[nodeId]!.ownerId!==playerId)continue;
    for (const connection of adjacent.get(nodeId) ?? []) {
      if (state.roads[connection.id]||state.expansion?.ships[connection.id]) continue;
      const next = connection.fromNodeId === nodeId ? connection.toNodeId : connection.fromNodeId;
      if (parent.has(next) || (state.structures[next] && state.structures[next]!.ownerId !== playerId) || !state.world.nodes[next]?.buildable) continue;
      parent.set(next, { node: nodeId, connection: connection.id }); queue.push(next);
    }
  }
  return (target: string): string[] | null => {
    if (!parent.has(target)) return null;
    const path: string[] = []; let cursor = target;
    while (parent.get(cursor)) { const step = parent.get(cursor)!; path.push(step.connection); cursor = step.node; }
    return path.reverse();
  };
}
export function planExpansion(state: GameState, playerId = currentPlayer(state).id): ExpansionObjective | null {
  let best: ExpansionObjective | null = null;
  const pathToSite = pathsFromNetwork(state, playerId);
  for (const node of Object.values(state.world.nodes)) {
    if (!settlementSiteAllowed(state, node.id)) continue;
    const path = pathToSite(node.id); if (path === null) continue;
    const production = expectedProductionPerRound(state, node.id), cost: TradeBundle = { ...COSTS.settlement };
    for (const connectionId of path) for (const [resource, quantity] of Object.entries(COSTS.road)) cost[resource as ResourceId] = (cost[resource as ResourceId] ?? 0) + (quantity ?? 0);
    const score = siteScore(state, node.id, playerId) - bundleValue(state, playerId, cost) * .29 - path.length * .42;
    const objective = { targetNodeId: node.id, connectionIds: path, production, cost, score, reason: `${path.length} road${path.length === 1 ? '' : 's'} to a productive settlement site` };
    if (!best || objective.score > best.score) best = objective;
  }
  return best;
}
function chooseBankTrade(state: GameState, playerId: string, objective: ExpansionObjective | null) {
  if (!objective) return undefined;
  const player = state.players.find(item => item.id === playerId)!;
  const shortages = RESOURCE_IDS.filter(resource => (objective.cost[resource] ?? 0) > player.resources[resource]);
  let best: Extract<GameCommand, { type: 'bankTrade' }> | undefined, bestScore = 0;
  for (const receive of shortages) for (const give of RESOURCE_IDS.filter(resource => resource !== receive)) {
    const ratio = bankTradeRatioForPlayer(state, playerId, give);
    if (player.resources[give] < ratio || state.bank[receive] <= 0) continue;
    const score = needWeight(state, playerId, receive) - needWeight(state, playerId, give) * ratio * .72;
    if (score > bestScore) { bestScore = score; best = { type: 'bankTrade', playerId, give, receive }; }
  }
  return best;
}
/** Trade surplus cards toward a concrete build when expansion planning has
 * no useful trade. Reserve every card required by the chosen purchase. */
export function planCompletionTrade(state:GameState,playerId:string):Extract<GameCommand,{type:'bankTrade'}>|undefined {
  const player=state.players.find(p=>p.id===playerId);
  if(!player)return;
  const costs:TradeBundle[]=[];
  const city=Object.values(state.structures).find(s=>s.ownerId===playerId&&s.level===1&&
    !constructionSiteReason(state,{type:'upgrade',playerId,nodeId:s.nodeId}));
  if(city)costs.push(COSTS.city);
  if(!state.citiesKnights&&state.developmentDeck.length)costs.push(RULESET.construction.developmentCard as TradeBundle);
  for(const cost of costs){
    const missing=RESOURCE_IDS.filter(r=>player.resources[r]<(cost[r]??0)&&state.bank[r]>0);
    for(const receive of missing){
      const surplus=RESOURCE_IDS.filter(r=>r!==receive&&player.resources[r]-(cost[r]??0)>=bankTradeRatioForPlayer(state,playerId,r))
       .sort((a,b)=>(player.resources[b]-(cost[b]??0))-(player.resources[a]-(cost[a]??0)));
      for(const give of surplus){
        const command:Extract<GameCommand,{type:'bankTrade'}>={type:'bankTrade',playerId,give,receive};
        if(!commandRejectionReason(state,command))return command;
      }
    }
  }
  return;
}
function navalCoastApproach(state:GameState,playerId:string):{nodeId:string;path:string[]}|undefined {
  const beach=state.naval?.fortresses[playerId]?.beachheadNodeId;
 const goal=beach??state.naval?.fortresses[playerId]?.nodeId;if(!goal)return;
 const distances=navalLiveDistance(state,playerId,goal),pathToSite=pathsFromNetwork(state,playerId);
  let best:{nodeId:string;path:string[];score:number}|undefined;
  for(const [nodeId,distance] of distances){
    const node=state.world.nodes[nodeId];
    if(!node||!navalHomeNode(state,nodeId)||!settlementSiteAllowed(state,nodeId))continue;
    const exit=Object.values(state.world.connections).some(e=>{
     if(![e.fromNodeId,e.toNodeId].includes(nodeId)||state.roads[e.id]||state.expansion?.ships[e.id])return false;
     const next=e.fromNodeId===nodeId?e.toNodeId:e.fromNodeId;
     return !navalHomeNode(state,next)&&distance===(distances.get(next)??Infinity)+1;
    });
    if(!exit)continue;
    const path=pathToSite(nodeId);if(!path)continue;
    const score=path.length*2+distance;
    if(!best||score<best.score)best={nodeId,path,score};
  }
  return best;
}
type StrongPlan = { kind: 'city' | 'settlement' | 'road' | 'development'; cost: TradeBundle; score: number; command?: GameCommand };
function strongCityScore(state: GameState, nodeId: string, playerId: string) {
  const current = expectedProductionPerRound(state, nodeId, 1), upgraded = expectedProductionPerRound(state, nodeId, 2);
  const productionGain = RESOURCE_IDS.reduce((sum, resource) => sum + Math.max(0, (upgraded[resource] ?? 0) - (current[resource] ?? 0)) * needWeight(state, playerId, resource), 0);
  const goldGain=expectedGoldProductionPerRound(state,nodeId);
  const goldWeight=goldGain?Math.max(...RESOURCE_IDS.map(resource=>needWeight(state,playerId,resource))):0;
  return .95 + (productionGain+goldGain*goldWeight*.9) * .48;
}
function rivalCanReachSiteNext(state: GameState, playerId: string, nodeId: string) {
  return state.players.some(opponent => opponent.id !== playerId && ownedNetworkNodes(state, opponent.id).size > 0 && Object.values(state.world.connections).some(connection => {
    if (state.roads[connection.id] || !connection.buildable || ![connection.fromNodeId, connection.toNodeId].includes(nodeId)) return false;
    const otherNodeId = connection.fromNodeId === nodeId ? connection.toNodeId : connection.fromNodeId;
    return ownedNetworkNodes(state, opponent.id).has(otherNodeId);
  }));
}
function strongPlans(state: GameState, playerId: string, actions: GameCommand[], objective: ExpansionObjective | null): StrongPlan[] {
  const plans: StrongPlan[] = [];
  const settlements = actions.filter((action): action is Extract<GameCommand, { type: 'buildSettlement' }> => action.type === 'buildSettlement')
    .map(command => ({ kind: 'settlement' as const, cost: COSTS.settlement, score: .8 + siteScore(state, command.nodeId, playerId) * .72, command }));
  plans.push(...settlements);
  const cities = Object.values(state.structures).filter(structure => structure.ownerId === playerId && structure.level === 1)
    .map(structure => ({ nodeId: structure.nodeId, score: strongCityScore(state, structure.nodeId, playerId) }))
    .sort((a, b) => b.score - a.score);
  for (const city of cities) {
    const command = actions.find((action): action is Extract<GameCommand, { type: 'upgrade' }> => action.type === 'upgrade' && action.nodeId === city.nodeId);
    plans.push({ kind: 'city', cost: COSTS.city, score: city.score, ...(command ? { command } : {}) });
  }
  if (objective?.connectionIds.length) {
    const cost: TradeBundle = { ...objective.cost };
    const raceBonus = rivalCanReachSiteNext(state, playerId, objective.targetNodeId) ? .72 : 0;
    const roadValue = Math.max(.15, objective.score + 1.15 - objective.connectionIds.length * .36 + raceBonus);
    for (const command of actions.filter((action): action is Extract<GameCommand, { type: 'buildRoad' }> => action.type === 'buildRoad')) {
      const projected = dispatch(state, command);
      if (!projected.ok) continue;
      const lengthGain = projected.state.longestRoadLengths[playerId] - state.longestRoadLengths[playerId];
      const takesLongestRoad = projected.state.longestRoadOwnerId === playerId && state.longestRoadOwnerId !== playerId;
      const blocksLongestRoad = state.longestRoadOwnerId && state.longestRoadOwnerId !== playerId && projected.state.longestRoadOwnerId === playerId;
      const followsPlan = command.connectionId === objective.connectionIds[0];
      const score = (followsPlan ? roadValue : .12) + lengthGain * .19 + (takesLongestRoad || blocksLongestRoad ? 1.7 : 0);
      if (score > .12) plans.push({ kind: 'road', cost: COSTS.road, score, command });
    }
  }
  const developmentCommand = actions.find((action): action is Extract<GameCommand, { type: 'buyDevelopmentCard' }> => action.type === 'buyDevelopmentCard');
  if (state.developmentDeck.length) plans.push({ kind: 'development', cost: RULESET.construction.developmentCard as TradeBundle, score: .48, ...(developmentCommand ? { command: developmentCommand } : {}) });
  return plans.sort((a, b) => b.score - a.score);
}
function chooseStrongBankTrade(state: GameState, playerId: string, plans: StrongPlan[]) {
  const player = state.players.find(item => item.id === playerId)!;
  let best: Extract<GameCommand, { type: 'bankTrade' }> | undefined, bestScore = .22;
  for (const plan of plans) {
    for (const receive of RESOURCE_IDS) {
      const shortage = Math.max(0, (plan.cost[receive] ?? 0) - player.resources[receive]);
      if (!shortage || state.bank[receive] <= 0) continue;
      for (const give of RESOURCE_IDS) {
        if (give === receive) continue;
        const ratio = bankTradeRatioForPlayer(state, playerId, give);
        if (player.resources[give] < ratio) continue;
        const completesPlan = RESOURCE_IDS.every(resource => player.resources[resource] + (resource === receive ? 1 : 0) - (resource === give ? ratio : 0) >= (plan.cost[resource] ?? 0));
        const score = plan.score * (completesPlan ? 1.15 : .62) + needWeight(state, playerId, receive) * Math.min(shortage, 1) - needWeight(state, playerId, give) * ratio * .62;
        const command: Extract<GameCommand, { type: 'bankTrade' }> = { type: 'bankTrade', playerId, give, receive };
        if (score > bestScore && !commandRejectionReason(state, command)) { bestScore = score; best = command; }
      }
    }
  }
  return best;
}
function discardCommand(state: GameState, playerId: string): GameCommand {
  const player = state.players.find(item => item.id === playerId)!, required = state.pendingDiscards[playerId] ?? 0, resources: TradeBundle = {};
  const cards = RESOURCE_IDS.flatMap(resource => Array.from({ length: player.resources[resource] }, () => resource)).sort((a, b) => needWeight(state, playerId, a) - needWeight(state, playerId, b));
  for (const resource of cards.slice(0, required)) resources[resource] = (resources[resource] ?? 0) + 1;
  return { type: 'discardResources', playerId, resources };
}
function bestRobberMove(state: GameState, playerId: string, strong: boolean): GameCommand {
  const tiles = Object.values(state.world.tiles).filter(tile => tile.id !== state.robberTileId&&(!state.forgotten||tile.numberToken!==undefined)&&(!state.expansion||tile.terrainId!=='lake')&&(!state.expansion?.cloth?.official||!CLOTH_SMALL.includes(tile.id)));
  if (!tiles.length) return { type: 'endTurn', playerId };
  const victimsByTile = new Map(tiles.map(tile => [tile.id, robberVictimsForTile(state, playerId, tile.id)]));
  const victimTiles = tiles.filter(tile => victimsByTile.get(tile.id)!.length > 0);
  if (strong && victimTiles.length) {
    const pips: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
    const choice = victimTiles.map(tile => {
      const adjacent = Object.values(state.structures).filter(structure => state.world.nodes[structure.nodeId]!.adjacentTileIds.includes(tile.id));
      const owners = new Set(adjacent.filter(structure => structure.ownerId !== playerId && victimsByTile.get(tile.id)!.some(victim => victim.id === structure.ownerId)).map(structure => structure.ownerId));
      const enemyProduction = adjacent.filter(structure => structure.ownerId !== playerId && owners.has(structure.ownerId)).reduce((sum, structure) => sum + Object.values(expectedProductionPerRound(state, structure.nodeId, structure.level)).reduce((value, amount) => value + (amount ?? 0), 0), 0);
      const ownProductionLoss = adjacent.filter(structure => structure.ownerId === playerId).reduce((sum, structure) => sum + Object.entries(expectedProductionPerRound(state, structure.nodeId, structure.level)).reduce((value, [resource, amount]) => value + (amount ?? 0) * needWeight(state, playerId, resource as ResourceId), 0), 0);
      const score = (pips[tile.numberToken ?? 0] ?? 0) + [...owners].reduce((sum, ownerId) => sum + (state.players.find(item => item.id === ownerId)?.victoryPoints ?? 0) * .2, 0) + enemyProduction * .42 - ownProductionLoss * .62;
      return { tile, score };
    }).sort((a, b) => b.score - a.score || a.tile.id.localeCompare(b.tile.id))[0]!;
    const victims = victimsByTile.get(choice.tile.id)!.sort((a, b) => b.victoryPoints - a.victoryPoints || RESOURCE_IDS.reduce((sum, resource) => sum + b.resources[resource] - a.resources[resource], 0) || a.id.localeCompare(b.id));
    return { type: 'moveRobber', playerId, tileId: choice.tile.id, stealFromPlayerId: victims[0]?.id };
  }

  // Beginner and standard opponents choose a victim uniformly, then choose
  // one of that player's eligible adjacent hexes. This avoids singling out a
  // human or leader just because they have more exposed settlements.
  let hash = 2166136261;
  for (const character of playerId) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  const random = seededRandom((state.seed ^ hash ^ Math.imul(state.turnCount + 1, 0x9e3779b9)) >>> 0);
  const eligibleVictimIds = new Set(victimTiles.flatMap(tile => victimsByTile.get(tile.id)!.map(victim => victim.id)));
  const eligibleVictims = state.players.filter(player => eligibleVictimIds.has(player.id));
  if (eligibleVictims.length) {
    const victim = eligibleVictims[Math.floor(random() * eligibleVictims.length)]!;
    const adjacentTiles = tiles.filter(tile => victimsByTile.get(tile.id)!.some(candidate => candidate.id === victim.id));
    if (adjacentTiles.length) {
      const tile = adjacentTiles[Math.floor(random() * adjacentTiles.length)]!;
      return { type: 'moveRobber', playerId, tileId: tile.id, stealFromPlayerId: victim.id };
    }
  }
  const candidates = victimTiles.length ? victimTiles : tiles;
  const tile = candidates[Math.floor(random() * candidates.length)]!;
  const victims = victimsByTile.get(tile.id)!;
  return { type: 'moveRobber', playerId, tileId: tile.id, ...(victims.length ? { stealFromPlayerId: victims[Math.floor(random() * victims.length)]!.id } : {}) };
}

function planOverseasShip(state:GameState,owner:string,actions:GameCommand[]){
 const expansion=state.expansion;if(!expansion)return;
 const ships=actions.filter((a):a is Extract<GameCommand,{type:'buildShip'}>=>a.type==='buildShip');if(!ships.length)return;
 const geo=analyzeMaritimeGeography(state.world),home=homeIslandId(state);
 const excluded=expansion.preset==='newWorld'?new Set([...(expansion.homeIslands?.[owner]??[]),...(expansion.awardedIslands[owner]??[])]):new Set(home?[home]:[]);
 const villages=expansion.modules?.cloth?expansion.cloth?.villages.filter(v=>!expansion.fogTiles?.[v.tileId]&&!v.connectedPlayerIds.includes(owner)&&v.remaining>0)??[]:[];
 const targets=villages.length?Object.values(state.world.nodes).filter(n=>villages.some(v=>v.nodeId===n.id)):
  Object.values(state.world.nodes).filter(n=>n.type==='vertex'&&settlementSiteAllowed(state,n.id)&&n.adjacentTileIds.some(t=>geo.islandByTile[t]&&!excluded.has(geo.islandByTile[t]!)));
 const ownEdges=new Set([...Object.entries(state.roads),...Object.entries(expansion.ships)].filter(([,e])=>e.ownerId===owner).map(([id])=>id));
 const incident=(node:string)=>Object.values(state.world.connections).filter(e=>e.kind==='perimeter'&&(e.fromNodeId===node||e.toNodeId===node));
 if(targets.some(n=>incident(n.id).some(e=>ownEdges.has(e.id))))return;
 const distances=new Map<string,number>(),queue=targets.map(n=>n.id);
 for(const id of queue)distances.set(id,0);
 for(let i=0;i<queue.length;i++){
  const node=queue[i]!,d=distances.get(node)!;
  if(state.structures[node]&&state.structures[node]!.ownerId!==owner)continue;
  for(const edge of incident(node)){
   if(!['sea','coast'].includes(geo.connectionTypes[edge.id]??'')||state.roads[edge.id]||expansion.ships[edge.id]||edge.adjacentTileIds.includes(expansion.pirateTileId))continue;
   const next=edge.fromNodeId===node?edge.toNodeId:edge.fromNodeId;
   if(!distances.has(next)){distances.set(next,d+1);queue.push(next);}
  }
 }
 return ships.map(command=>{const edge=state.world.connections[command.connectionId]!;return{command,d:Math.min(distances.get(edge.fromNodeId)??Infinity,distances.get(edge.toNodeId)??Infinity)};})
  .filter(item=>Number.isFinite(item.d)).sort((a,b)=>a.d-b.d||a.command.connectionId.localeCompare(b.command.connectionId))[0]?.command;
}
function chooseCitiesDecision(state:GameState,playerId:string):GameCommand|undefined {
 const ck=state.citiesKnights,decision=ck?.decisions[0],player=state.players.find(p=>p.id===playerId);
 if(!ck||!decision||!player)return;
 const actions=citiesDecisionActions(state,playerId);
 if(decision.kind==='treasonPlace')return actions.filter((a):a is Extract<GameCommand,{type:'treasonPlace'}>=>a.type==='treasonPlace')
  .sort((a,b)=>(b.strength??0)-(a.strength??0)||String(a.nodeId??'').localeCompare(String(b.nodeId??'')))[0];
 if(decision.kind==='reward')return actions.filter((a):a is Extract<GameCommand,{type:'chooseReward'}>=>a.type==='chooseReward')
  .sort((a,b)=>{
   const value=(track:typeof a.track)=>{const level=ck.improvements[playerId]![track];return level===5?0:level===3||level===2?3:level===4?2:1;};
   return value(b.track)-value(a.track)||a.track.localeCompare(b.track);
  })[0];
 if(decision.kind==='guildDues'){
  const target=state.players.find(p=>p.id===decision.targetPlayerId)!;
  const count=(g:GoodId)=>isCommodity(g)?ck.commodities[target.id]![g]:target.resources[g];
  const value=(g:GoodId)=>isCommodity(g)?2/(1+ck.commodities[playerId]![g]):needWeight(state,playerId,g);
  const goods:Partial<Record<GoodId,number>>={};let remaining=decision.amount;
  for(const g of [...GOODS_IDS].sort((a,b)=>value(b)-value(a)||a.localeCompare(b))){
   const n=Math.min(remaining,count(g));if(n)goods[g]=n;remaining-=n;
  }
  const command:GameCommand={type:'chooseGuildDues',playerId,goods};
  if(!remaining&&!commandRejectionReason(state,command))return command;
 }
 if(decision.kind==='espionage'){
  const value=(id:string)=>{
   const type=ck.hands[decision.targetPlayerId]!.find(c=>c.id===id)?.type;
   return type&&['crane','engineering','medicine','roadBuilding','resourceMonopoly','tradeMonopoly'].includes(type)?2:1;
  };
  return actions.filter((a):a is Extract<GameCommand,{type:'chooseEspionage'}>=>a.type==='chooseEspionage'&&a.cardId!==undefined)
   .sort((a,b)=>value(b.cardId!)-value(a.cardId!)||a.cardId!.localeCompare(b.cardId!))[0];
 }
 if(decision.kind==='giveGoods'){
  const count=(g:GoodId)=>isCommodity(g)?ck.commodities[playerId]![g]:player.resources[g];
  const value=(g:GoodId)=>(isCommodity(g)?1.4:needWeight(state,playerId,g))/(1+count(g)*.2);
  let remaining=decision.amount;const goods:Partial<Record<GoodId,number>>={};
  for(const good of [...GOODS_IDS].sort((a,b)=>value(a)-value(b))){const n=Math.min(remaining,count(good));if(n)goods[good]=n;remaining-=n;}
  const command:GameCommand={type:'giveGoods',playerId,goods};
  if(!remaining&&!commandRejectionReason(state,command))return command;
 }
 return actions[0];
}
function citiesAction(state:GameState):GameCommand {
 const player=currentPlayer(state),id=player.id,ck=state.citiesKnights!;
 if(ck.decisions.length)return chooseCitiesDecision(state,ck.decisions[0]!.playerId)??{type:'endTurn',playerId:id};
 if(state.turnStep==='awaitRoll'){
  const card=ck.hands[id]!.find(c=>c.type==='alchemy');
  if(card&&!ck.forcedDice){
   const scores=Array<number>(13).fill(0);
   for(const structure of Object.values(state.structures)){
    for(const tileId of state.world.nodes[structure.nodeId]!.adjacentTileIds){
     const tile=state.world.tiles[tileId]!;
     if(!tile.numberToken||tile.id===state.robberTileId||tile.numberToken===7)continue;
     const goods=cityProduction(tile,structure.level);
     const value=structure.ownerId===id
      ?Object.entries(goods).reduce((sum,[good,n])=>sum+(n??0)*(isCommodity(good as GoodId)?1.4:needWeight(state,id,good as ResourceId)),0)
      :Object.values(goods).reduce((sum,n)=>sum+(n??0),0)*.25;
     scores[tile.numberToken]!+=structure.ownerId===id?value:-value;
    }
   }
   const roll=Array.from({length:11},(_,i)=>i+2).filter(n=>n!==7).sort((a,b)=>scores[b]!-scores[a]!||a-b)[0]!;
   const dice:[number,number]=[Math.max(1,roll-6),Math.min(6,roll-1)];
   const command:GameCommand={type:'playProgress',playerId:id,cardId:card.id,choices:{dice}};
   if(!commandRejectionReason(state,command))return command;
  }
  return {type:'rollDice',playerId:id};
 }
 if(state.turnStep==='moveRobber')return bestRobberMove(state,id,player.strategy==='strong');
 const actions=legalActions(state,id),find=(type:GameCommand['type'])=>actions.find(a=>a.type===type);
 const harborOffers=actions.filter((a):a is Extract<GameCommand,{type:'harborOffer'}>=>a.type==='harborOffer');
 if(harborOffers.length)return harborOffers.sort((a,b)=>needWeight(state,id,a.resource)-needWeight(state,id,b.resource)||a.targetPlayerId.localeCompare(b.targetPlayerId)||a.resource.localeCompare(b.resource))[0]!;
 const usefulProgress=(command:Extract<GameCommand,{type:'playProgress'}>)=>{
  const card=ck.hands[id]?.find(c=>c.id===command.cardId);
  if(card?.type==='encouragement')return Object.values(ck.knights).some(k=>k.ownerId===id&&!k.active);
  if(card?.type==='sabotage'||card?.type==='wedding')return state.players.some(p=>p.id!==id&&(card.type==='sabotage'?p.victoryPoints>=player.victoryPoints:p.victoryPoints>player.victoryPoints));
  if(card?.type==='irrigation'||card?.type==='mining'){
   const terrain=card.type==='irrigation'?'farmland':'mountain';
   return Object.values(state.structures).some(s=>s.ownerId===id&&state.world.nodes[s.nodeId]!.adjacentTileIds.some(t=>state.world.tiles[t]?.terrainId===terrain));
  }
  return true;
 };
 const progress=actions.find((a):a is Extract<GameCommand,{type:'playProgress'}>=>a.type==='playProgress'&&usefulProgress(a));
 if(progress?.type==='playProgress'){
  const card=ck.hands[id]?.find(c=>c.id===progress.cardId);
  if(card?.type==='merchant'){
   const income:TradeBundle={};
   for(const structure of Object.values(state.structures).filter(s=>s.ownerId===id)){
    const production=expectedProductionPerRound(state,structure.nodeId,structure.level);
    for(const resource of RESOURCE_IDS)income[resource]=(income[resource]??0)+(production[resource]??0);
   }
   const score=(command:Extract<GameCommand,{type:'playProgress'}>)=>{
    const resource=state.world.tiles[command.choices.tileIds?.[0]??'']?.deposits[0]?.resourceId;
    if(!resource||resource==='water')return 0;
    const ratio=bankTradeRatioForPlayer(state,id,resource);
    return (ratio-2)*((income[resource]??0)+player.resources[resource]*.1+.1);
   };
   return actions.filter((a):a is Extract<GameCommand,{type:'playProgress'}>=>a.type==='playProgress'&&a.cardId===card.id)
    .sort((a,b)=>score(b)-score(a)||String(a.choices.tileIds?.[0]).localeCompare(String(b.choices.tileIds?.[0])))[0]??progress;
  }
  return progress;
 }
 // These effects require a target choice and are deliberately absent from the
 // generic legal-action list. Choose the opponent by public score first.
 for(const card of ck.hands[id]!.filter(c=>c.type==='espionage'||c.type==='guildDues')){
  const options=progressOptions(state,id,card).filter((a):a is Extract<GameCommand,{type:'playProgress'}>=>a.type==='playProgress');
  const targets=state.players.filter(p=>p.id!==id).sort((a,b)=>b.victoryPoints-a.victoryPoints||a.id.localeCompare(b.id));
  for(const target of targets){
   const choices=options.filter(a=>a.choices.targetPlayerId===target.id);
   if(!choices.length)continue;
   return choices[0]!;
  }
 }
 if(ck.hands[id]!.length>4){const discard=find('discardProgress');if(discard)return discard;}
 const city=find('upgrade');if(city)return city;
 const sites=actions.filter((a):a is Extract<GameCommand,{type:'buildSettlement'}>=>a.type==='buildSettlement');
 if(sites.length)return sites.sort((a,b)=>siteScore(state,b.nodeId,id)-siteScore(state,a.nodeId,id))[0]!;
 const improvement=actions.filter((a):a is Extract<GameCommand,{type:'improveCity'}>=>a.type==='improveCity')
  .sort((a,b)=>ck.improvements[id]![a.track]-ck.improvements[id]![b.track])[0];
 if(improvement)return improvement;
 const strength=invasionStrength(state),threat=ck.barbarianPosition>=3||strength.defenders<strength.cities;
 if(threat){const activation=find('activateKnight');if(activation)return activation;
  const recruit=find('recruitKnight');if(recruit)return recruit;
  const promote=find('promoteKnight');if(promote)return promote;
 }
 const wall=find('buildWall');if(wall)return wall;
 const objective=planExpansion(state,id),road=actions.find(a=>a.type==='buildRoad'&&a.connectionId===objective?.connectionIds[0]);
 if(road)return road;
 const chase=find('chaseRobber');if(chase)return chase;
 // Exchange only surplus goods toward a concrete construction cost.
 const cityCost:Partial<Record<GoodId,number>>={ore:3,wheat:2};
 const settlementCost:Partial<Record<GoodId,number>>={wood:1,brick:1,wool:1,wheat:1};
 const count=(g:GoodId)=>isCommodity(g)?ck.commodities[id]![g]:player.resources[g];
 const trades=actions.filter((a):a is Extract<GameCommand,{type:'bankTradeGoods'}>=>a.type==='bankTradeGoods');
 for(const cost of [cityCost,settlementCost])for(const a of trades){
  if((cost[a.receive]??0)>count(a.receive)&&!(cost[a.give]??0))return a;
 }
 return {type:'endTurn',playerId:id};
}
export function resolveAiCitiesDecisions(state:GameState):GameState {
 let next=state;
 while(next.citiesKnights?.decisions.length){
  const d=next.citiesKnights.decisions[0]!,p=next.players.find(p=>p.id===d.playerId);
  if(p?.controller!=='ai')break;
  const command=chooseCitiesDecision(next,d.playerId);if(!command)break;
  const result=dispatch(next,command);if(!result.ok)break;next=result.state;
 }
 return next;
}
function discardCities(state:GameState,playerId:string):GameCommand {
 const p=state.players.find(p=>p.id===playerId)!,ck=state.citiesKnights!,goods:Partial<Record<GoodId,number>>={};
 let remaining=state.pendingDiscards[playerId]!;
 const count=(g:GoodId)=>isCommodity(g)?ck.commodities[playerId]![g]:p.resources[g];
 for(const g of [...GOODS_IDS].sort((a,b)=>count(b)-count(a))){const n=Math.min(remaining,count(g));if(n)goods[g]=n;remaining-=n;}
 return {type:'discardGoods',playerId,goods};
}
export class HeuristicController implements PlayerController {
  chooseAction(state: GameState): GameCommand {
    if(state.tradersTrade&&state.phase==='playing'){
     const t=state.tradersTrade,p=currentPlayer(state),playerId=p.id,w=t.wagons[playerId]!;
     if(state.turnStep==='tradeBarbarian'){
      const edges=tradeBarbarianEdges(state.world,t),best=edges.sort((a,b)=>Number(!!state.roads[b]&&state.roads[b]?.ownerId!==playerId)-Number(!!state.roads[a]&&state.roads[a]?.ownerId!==playerId))[0];
      return {type:'moveTradeBarbarian',playerId,barbarianId:Object.keys(t.barbarians)[0]!,edgeId:best!};
     }
     if(state.turnStep==='tradeMove'){
      const planned=tradeWagonPlan(state.world,t,state.roads,playerId);
      const move=tradeWagonMoves(state.world,t,state.roads,playerId,p.resources.wheat).find(m=>m.edgeId===planned);
      if(move)return {type:'moveTradeWagon',playerId,edgeId:move.edgeId,extend:move.extend};
      const card=p.developmentCards.find(c=>c.type==='swiftJourney'&&!c.played&&c.boughtTurn<state.turnCount);
      if(card){const cmd:GameCommand={type:'tradeSwiftJourney',playerId,cardId:card.id};if(!commandRejectionReason(state,cmd))return cmd;}
      return {type:'finishTradeWagon',playerId};
     }
     if(state.turnStep==='actions'){
      const upgrade:GameCommand={type:'upgradeTradeWagon',playerId};
      if(!commandRejectionReason(state,upgrade))return upgrade;
      for(const resource of RESOURCE_IDS){
       const buy:GameCommand={type:'tradeGold',playerId,resource,buy:true};
       if(!commandRejectionReason(state,buy)&&needWeight(state,playerId,resource)>1.5)return buy;
      }
     }
    }
    if(state.barbarianAttack&&state.phase==='playing'){
     const a=state.barbarianAttack,p=currentPlayer(state),playerId=p.id;
     if(state.turnStep==='attackCard')return {type:'playAttackCard',playerId,...attackCardChoices(state.world,a,playerId)[0]};
     if(state.turnStep==='attackSteal'){
      const target=state.players.filter(o=>o.id!==playerId&&RESOURCE_IDS.some(r=>o.resources[r]>0)).sort((x,y)=>y.victoryPoints-x.victoryPoints)[0];
      return {type:'attackSteal',playerId,targetPlayerId:target?.id};
     }
     if(state.turnStep==='attackMove'){
      const options=attackMoveOptions(state.world,a,playerId,p.resources.wheat);
      const value=(edgeId:string)=>state.world.connections[edgeId]!.adjacentTileIds.reduce((n,id)=>n+(a.barbarians[id]??0),0);
      const best=options.filter(o=>!o.fast||p.resources.wheat>2).sort((x,y)=>value(y.edgeId)-value(x.edgeId)||Number(!!x.fast)-Number(!!y.fast))[0];
      if(best&&value(best.edgeId)>value(a.knights[best.knightId]!.edgeId))return {type:'moveAttackKnight',playerId,...best};
      const finish:GameCommand={type:'finishAttack',playerId};
      if(!commandRejectionReason(state,finish))return finish;
      if(best)return {type:'moveAttackKnight',playerId,...best};
     }
     if(state.turnStep==='actions'){
      for(const resource of RESOURCE_IDS){
       const buy:GameCommand={type:'attackGold',playerId,resource,buy:true};
       if(!commandRejectionReason(state,buy)&&needWeight(state,playerId,resource)>1.5)return buy;
      }
     }
    }
    if(state.fishing&&state.turnStep==='actions'&&state.phase==='playing'){
      const p=currentPlayer(state),f=state.fishing,hand=f.hands[p.id]!;
      if(f.bootOwnerId===p.id){
       const target=state.players.filter(o=>o.id!==p.id&&o.victoryPoints>=p.victoryPoints).sort((a,b)=>b.victoryPoints-a.victoryPoints)[0];
       if(target)return {type:'passBoot',playerId:p.id,toPlayerId:target.id};
      }
      const development=fishSpendSelection(hand,7);
      if(development&&state.developmentDeck.length)return {type:'spendFish',playerId:p.id,indices:development,action:'development'};
      const resource=RESOURCE_IDS.filter(r=>state.bank[r]>0).sort((a,b)=>needWeight(state,p.id,b)-needWeight(state,p.id,a))[0];
      const take=fishSpendSelection(hand,4);
      if(take&&resource)return {type:'spendFish',playerId:p.id,indices:take,action:'takeResource',resource};
      const steal=fishSpendSelection(hand,3),target=state.players.filter(o=>o.id!==p.id&&RESOURCE_IDS.some(r=>o.resources[r]>0)).sort((a,b)=>b.victoryPoints-a.victoryPoints)[0];
      if(steal&&target)return {type:'spendFish',playerId:p.id,indices:steal,action:'steal',targetPlayerId:target.id};
    }
    if(state.citiesKnights&&state.phase!=='setup')return citiesAction(state);
    const player = currentPlayer(state), playerId = player.id, actions = legalActions(state, playerId), first = (type: GameCommand['type']) => actions.find(action => action.type === type);
    if(state.forgotten&&state.turnStep==='actions'){const port=first('placeForgottenPort');if(port)return port;}
    const beginner = player.strategy === 'beginner', strong = player.strategy === 'strong'||player.strategy==='strong-planned';
    if (state.phase === 'setup') {
      if(state.expansion?.portSetup?.remaining.length)return first('placeNewWorldPort')!;
      if(state.expansion?.clothRobberPending)return first('chooseClothRobber')!;
      if (state.pendingSetupSettlementNodeId) return actions.filter((action): action is Extract<GameCommand, { type: 'buildRoad' }> => action.type === 'buildRoad' && (() => { const connection = state.world.connections[action.connectionId]!; return connection.fromNodeId === state.pendingSetupSettlementNodeId || connection.toNodeId === state.pendingSetupSettlementNodeId; })()).sort((a,b)=>{
        const destination=(connectionId:string)=>{const connection=state.world.connections[connectionId]!;return connection.fromNodeId===state.pendingSetupSettlementNodeId?connection.toNodeId:connection.fromNodeId;};
        if(state.naval){
          const geo=analyzeMaritimeGeography(state.world);
          const sea=(id:string)=>['sea','coast'].includes(geo.connectionTypes[id]??'')?1:0;
          if(sea(a.connectionId)!==sea(b.connectionId))return sea(a.connectionId)-sea(b.connectionId);
        }
        const score=siteScore(state,destination(b.connectionId),playerId)-siteScore(state,destination(a.connectionId),playerId);return beginner?-score:score;
      })[0] ?? { type: 'endTurn', playerId };
      const navalDistances=state.naval?navalDistanceToFortress(state,playerId):undefined;
      const setupScore=(id:string)=>siteScore(state,id,playerId)+(navalDistances?.has(id)?20-(navalDistances.get(id)??0)*.3:0);
      return actions.filter((action): action is Extract<GameCommand, { type: 'buildSettlement' }> => action.type === 'buildSettlement').sort((a, b) => {
        if(navalDistances&&navalDistances.has(a.nodeId)!==navalDistances.has(b.nodeId))return navalDistances.has(a.nodeId)?-1:1;
        const score=setupScore(b.nodeId)-setupScore(a.nodeId);return beginner?-score:score;
      })[0] ?? { type: 'endTurn', playerId };
    }
    if (state.turnStep === 'discard') return discardCommand(state, playerId);
    if (state.turnStep === 'moveRobber') {
      const robber=bestRobberMove(state,playerId,strong);
      if(state.expansion&&(!state.expansion.cloth?.official||state.expansion.cloth.villages.some(v=>v.connectedPlayerIds.includes(playerId)))){
        const pirates=Object.values(state.world.tiles).filter(t=>t.terrainId==='lake'&&t.id!==state.expansion!.pirateTileId)
          .flatMap(t=>pirateVictims(state,t.id,playerId).map(v=>({tile:t.id,victim:v.id})));
        const robberHasVictim=robber.type==='moveRobber'&&!!robber.stealFromPlayerId;
        if(!robberHasVictim&&pirates.length){const ids=[...new Set(pirates.map(p=>p.victim))],rng=seededRandom(state.seed^Math.imul(state.turnCount+1,0x9e3779b9));
          const victim=strong?ids.sort((a,b)=>(state.players.find(p=>p.id===b)?.victoryPoints??0)-(state.players.find(p=>p.id===a)?.victoryPoints??0))[0]:ids[Math.floor(rng()*ids.length)];
          const options=pirates.filter(p=>p.victim===victim),choice=options[Math.floor(rng()*options.length)]!;
          return {type:'movePirate',playerId,tileId:choice.tile,stealFromPlayerId:choice.victim};}
      }
      return robber;
    }
    if(state.turnStep==='chooseFleetVictim')return actions.find(a=>a.type==='fleetSteal'&&a.victimId)??{type:'fleetSteal',playerId};
    if (state.turnStep === 'awaitRoll') {
      const knight = !state.naval&&player.developmentCards.find(card => card.type === 'knight' && !card.played && card.boughtTurn < state.turnCount);
      if (knight && !state.devCardPlayedThisTurn) return { type: 'playDevelopmentCard', playerId, cardId: knight.id };
      return { type: 'rollDice', playerId };
    }
    const settlements = actions.filter((action): action is Extract<GameCommand, { type: 'buildSettlement' }> => action.type === 'buildSettlement').sort((a, b) => siteScore(state, b.nodeId, playerId) - siteScore(state, a.nodeId, playerId));
    if(state.naval?.fortresses[playerId]?.remaining){
      const attack=actions.find(a=>a.type==='attackFortress');if(attack)return attack;
      const route=planNavalRoute(state,playerId),ships=state.expansion!.ships;
      if(!route.length){
       const approach=navalCoastApproach(state,playerId);
       if(approach){
        const next=approach.path[0];
        const action=next?actions.find(a=>a.type==='buildRoad'&&a.connectionId===next):actions.find(a=>a.type==='buildSettlement'&&a.nodeId===approach.nodeId);
        if(action)return action;
        const cost=next?COSTS.road:COSTS.settlement;
        for(const receive of RESOURCE_IDS)if(player.resources[receive]<(cost[receive]??0))
         for(const give of RESOURCE_IDS)if(give!==receive&&player.resources[give]-(cost[give]??0)>=bankTradeRatioForPlayer(state,playerId,give)){
          const trade:GameCommand={type:'bankTrade',playerId,give,receive};
          if(!commandRejectionReason(state,trade))return trade;
         }
       }
      }
      const conversions=actions.filter((a):a is Extract<GameCommand,{type:'convertShip'}>=>a.type==='convertShip');
      const convert=conversions.filter(a=>route.includes(a.connectionId)).sort((a,b)=>
       Number(player.developmentCards.find(c=>c.id===a.cardId)?.type==='victoryPoint')-
       Number(player.developmentCards.find(c=>c.id===b.cardId)?.type==='victoryPoint'))[0];
      if(convert)return convert;
      const next=route.find(id=>!ships[id]);
      const build=actions.find(a=>a.type==='buildShip'&&a.connectionId===next);
      const count=navalWarshipCount(state,playerId);
      const ready=player.developmentCards.some(c=>navalCardEligible(state,c));
      const target=Math.min(5,route.length);
      const buy=actions.find(a=>a.type==='buyDevelopmentCard');
      if(buy&&count<target&&!ready)return buy;
      if(build)return build;
      // Trade specifically for the next route segment or a conversion card.
      if(next){
       const cost=count<target&&!ready?RULESET.construction.developmentCard:{wood:1,wool:1};
       for(const receive of RESOURCE_IDS)if(player.resources[receive]<(cost[receive as keyof typeof cost]??0)){
        for(const give of RESOURCE_IDS)if(give!==receive&&player.resources[give]-(cost[give as keyof typeof cost]??0)>=bankTradeRatioForPlayer(state,playerId,give)){
         const trade:GameCommand={type:'bankTrade',playerId,give,receive};
         if(!commandRejectionReason(state,trade))return trade;
        }
       }
      }
    }
    const objective = planExpansion(state, playerId);
    if(state.rivers){
      // Use gold to fill a concrete construction shortage before considering
      // ordinary bank trades. Every candidate has already passed dispatch rules.
      const target=objective?.connectionIds.length?COSTS.road:COSTS.settlement;
      const buy=actions.filter((a):a is Extract<GameCommand,{type:'riverBuyResource'|'riverSellResource'}>=>a.type==='riverBuyResource')
       .filter(a=>player.resources[a.resource]<(target[a.resource as keyof typeof target]??0))
       .sort((a,b)=>needWeight(state,playerId,b.resource)-needWeight(state,playerId,a.resource))[0];
      if(buy)return buy;
      const crossing=objective?.connectionIds[0];
      const bridge=actions.find(a=>a.type==='buildBridge'&&a.connectionId===crossing);
      if(bridge)return bridge;
    }

    const city = actions.filter((action): action is Extract<GameCommand, { type: 'upgrade' }> => action.type === 'upgrade').sort((a, b) => {
      const score = (nodeId: string) => Object.values(expectedProductionPerRound(state, nodeId, 1)).reduce((sum, amount) => sum + amount, 0) + .5;
      return score(b.nodeId) - score(a.nodeId);
    })[0];
    if (strong) {
      const plans = strongPlans(state, playerId, actions, objective);
      const buildPlans = plans.filter(plan => plan.command && plan.kind !== 'development');
      if (buildPlans[0]?.command) return buildPlans[0].command;
      const trade = chooseStrongBankTrade(state, playerId, plans);
      if (trade) return trade;
      const developmentPlan = plans.find(plan => plan.kind === 'development' && plan.command);
      if (developmentPlan?.command) return developmentPlan.command;
    }
    // Strong AI values a city as an immediate point and a production boost in
    // the endgame. Standard retains the current settlement-first heuristic;
    // Beginner deliberately makes less productive, but still legal, choices.
    if (strong && city && player.victoryPoints >= 7) return city;
    if (beginner && settlements.length > 1) return settlements[settlements.length - 1]!;
    if (settlements[0] && siteScore(state, settlements[0].nodeId, playerId) > .35) return settlements[0];
    if (city) return city;
    const wonder=actions.find(action=>action.type==='buildWonder'||action.type==='claimWonder');
    const plannedWonders=player.strategy.endsWith('-planned');
    if(wonder&&!plannedWonders)return wonder;
    if(wonder&&plannedWonders){
      const entry=state.expansion?.wonders?.[wonder.wonderId],level=entry?.level??0;
      const opportunity=objective?.connectionIds.length?Math.max(0,objective.score)*.5:0;
      const value=.3+level*.25+(player.victoryPoints>=8?.5:0);
      if(value>opportunity)return wonder;
    }
    if(state.expansion&&!state.naval){
      const ship=planOverseasShip(state,playerId,actions);if(ship)return ship;
    }
    if (objective?.connectionIds[0]) {
      const road = actions.find((action): action is Extract<GameCommand, { type: 'buildRoad' }> => action.type === 'buildRoad' && action.connectionId === objective.connectionIds[0]);
      if (road) return road;
    }
    const bankTrade = chooseBankTrade(state, playerId, objective); if (bankTrade && !commandRejectionReason(state, bankTrade)) return bankTrade;
    const completionTrade=planCompletionTrade(state,playerId); if(completionTrade)return completionTrade;
    if (!state.devCardPlayedThisTurn) {
      const ready = player.developmentCards.filter(card => !card.played && card.boughtTurn < state.turnCount);
      const knight = !state.naval&&ready.find(card => card.type === 'knight'); if (knight) return { type: 'playDevelopmentCard', playerId, cardId: knight.id };
      const plenty = ready.find(card => card.type === 'yearOfPlenty');
      if (plenty) {
        const wanted = RESOURCE_IDS.filter(resource => state.bank[resource] > 0).sort((a, b) => needWeight(state, playerId, b) - needWeight(state, playerId, a));
        if (wanted.length) { const first = wanted[0]!, second = wanted.find(resource => state.bank[resource] >= 2) ?? wanted.find(resource => resource !== first) ?? first; return { type: 'playDevelopmentCard', playerId, cardId: plenty.id, resources: [first, second] }; }
      }
      const monopoly = ready.find(card => card.type === 'monopoly');
      if (monopoly) {
        // The bank and our own hand reveal the aggregate held by opponents.
        // Never inspect their individual resource types.
        const resource = RESOURCE_IDS.map(kind => ({ kind, count: RULESET.economy.resourceCardsPerType-state.bank[kind]-player.resources[kind] })).sort((a, b) => b.count - a.count)[0];
        if (resource?.count) return { type: 'playDevelopmentCard', playerId, cardId: monopoly.id, resource: resource.kind };
      }
      const roadsCard = ready.find(card => card.type === 'roadBuilding');
      if (roadsCard) {
        let projected = state, picked: string[] = [];
        for (let count = 0; count < 2; count++) {
          const candidates = roadOptions(projected).sort((a, b) => (objective?.connectionIds.indexOf(a.id) ?? 99) - (objective?.connectionIds.indexOf(b.id) ?? 99) || a.id.localeCompare(b.id));
          const chosen = candidates.find(connection => constructionSiteReason(projected, { type: 'buildRoad', playerId, connectionId: connection.id }) === undefined);
          if (!chosen) break;
          picked.push(chosen.id); projected = { ...projected, roads: { ...projected.roads, [chosen.id]: { id: `preview:${chosen.id}`, connectionId: chosen.id, ownerId: playerId } } };
        }
        if (picked.length) return { type: 'playDevelopmentCard', playerId, cardId: roadsCard.id, roadConnectionIds: picked };
      }
    }
    if (first('buyDevelopmentCard')) return first('buyDevelopmentCard')!;
    return { type: 'endTurn', playerId };
  }
}

export function resolveAiDiscards(state: GameState) {
  let next = state;
  for (const player of state.players) if (player.controller === 'ai' && next.pendingDiscards[player.id] !== undefined) {
    const result = dispatch(next, next.citiesKnights?discardCities(next,player.id):discardCommand(next, player.id)); if (result.ok) next = result.state;
  }
  for(const player of state.players)if(player.controller==='ai'){
    while(next.pendingGold?.[player.id]&&next.turnStep==='chooseGold'){
      const resource=(['wood','brick','ore','wheat','wool'] as const).filter(r=>next.bank[r]>0).sort((a,b)=>(next.players.find(p=>p.id===player.id)!.resources[a]-next.players.find(p=>p.id===player.id)!.resources[b]))[0];
      if(!resource)break;
      const result=dispatch(next,{type:'chooseGold',playerId:player.id,resource});if(!result.ok)break;next=result.state;
    }
  }
  while(next.turnStep==='chooseFleetResource'){
    const id=next.pendingFleetChoices?.[0],player=next.players.find(p=>p.id===id);
    if(!player||player.controller!=='ai')break;
    const resource=(['wood','brick','ore','wheat','wool'] as const).filter(r=>next.bank[r]>0).sort((a,b)=>player.resources[a]-player.resources[b])[0];
    if(!resource)break;
    const result=dispatch(next,{type:'fleetChooseResource',playerId:player.id,resource});if(!result.ok)break;next=result.state;
  }
  return next;
}
export function resolveAiWagonVotes(state:GameState){
 let next=state;
 while(next.merchantTrains?.ballot){
  const voter=wagonDecisionPlayer(next);if(!voter||voter.controller!=='ai')break;
  const destinations=wagonDestinations(next.world,next.merchantTrains);
  const score=(d:typeof destinations[number])=>{
   const node=next.world.nodes[d.head];
   return (next.structures[d.head]?.ownerId===voter.id?5:0)+(next.structures[d.tail]?.ownerId===voter.id?3:0)+
    (next.roads[d.edgeId]?.ownerId===voter.id?2:0)+(node?.adjacentTileIds.length??0)*.01;
  };
  destinations.sort((a,b)=>score(b)-score(a)||a.edgeId.localeCompare(b.edgeId));
  const best=destinations[0];if(!best)break;
  const ballot=next.merchantTrains.ballot;
  const bid=score(best)>=3;
  const wheat=bid&&voter.resources.wheat>1?1:0,wool=bid&&!wheat&&voter.resources.wool>1?1:0;
  const command:GameCommand=ballot.chooserId?{type:'placeWagon',playerId:voter.id,edgeId:best.edgeId}:
   {type:'voteWagon',playerId:voter.id,wheat,wool,...(wheat+wool?{edgeId:best.edgeId}:{})};
  const result=dispatch(next,command);if(!result.ok)break;next=result.state;
 }
 return next;
}
export function playAiTurn(state: GameState, limit = 8, onDiagnostic?: (event: AiDiagnostic) => void): GameState {
  let next = resolveAiWagonVotes(resolveAiCitiesDecisions(resolveAiDiscards(state))); const actor = currentPlayer(next).id, agent = new HeuristicController(), budget = Math.max(1, Math.min(20, limit));
  if(next.merchantTrains?.ballot)return next;
  if(next.citiesKnights?.decisions.length)return next;
  if (next.turnStep === 'chooseGold'||next.turnStep==='chooseFleetResource'||next.turnStep === 'discard' && Object.keys(next.pendingDiscards).length) return next;
  if (next.phase === 'setup') {
    for (let index = 0; index < budget && next.phase === 'setup' && currentPlayer(next).id === actor; index++) { const result = dispatch(next, agent.chooseAction(next)); if (!result.ok) { onDiagnostic?.('invalidAction'); break; } next = result.state; }
    return next;
  }
  for (let index = 0; index < budget && next.phase !== 'finished' && currentPlayer(next).id === actor; index++) {
    const objective = planExpansion(next, actor), command = agent.chooseAction(next), result = dispatch(next, command);
    if (!result.ok) { onDiagnostic?.('invalidAction'); break; }
    next = resolveAiWagonVotes(resolveAiCitiesDecisions(result.state));
    if(next.merchantTrains?.ballot)return next;
    if(next.citiesKnights?.decisions.length)return next;
    if (command.type === 'buildRoad' && objective?.connectionIds[0] === command.connectionId) onDiagnostic?.('expansionRoad');
    if (command.type === 'buildSettlement' && objective?.targetNodeId === command.nodeId) onDiagnostic?.('objectiveCompleted');
    if (command.type !== 'endTurn') next.history.unshift(`${currentPlayer(state).name}: ${command.type === 'rollDice' ? 'rolled the dice' : command.type === 'buildSettlement' ? 'expanded the settlement network' : command.type === 'buildRoad' ? 'extended the road network' : command.type === 'buyDevelopmentCard' ? 'bought a development card' : 'took an action'}.`);
    if (command.type === 'endTurn') break;
    // A seven can move the game into a discard step in the middle of this
    // batch. Resolve AI discards now, then yield if any human still needs to
    // discard. Continuing the action loop here would submit an empty discard
    // for the active AI and leave its turn stalled on a rejected command.
    if(next.turnStep==='chooseGold'||next.turnStep==='chooseFleetResource'){next=resolveAiDiscards(next);if(next.turnStep==='chooseGold'||next.turnStep==='chooseFleetResource')return next;}
    if (next.turnStep === 'discard') {
      next = resolveAiDiscards(next);
      if (Object.keys(next.pendingDiscards).length) return next;
    }
  }
  return resolveAiDiscards(next);
}

export {rankExpeditionActions,stepExpeditionAI} from './exploration';
