import { generateWorld, seededRandom, type ResourceId, type WorldGraph } from '@hexlands/world';
import { RESOURCE_IDS, RULESET } from '@hexlands/content';

export type Controller = 'human' | 'ai';
export const GAME_STATE_FORMAT_VERSION = 4;
export type DevelopmentCardType = 'knight' | 'victoryPoint' | 'roadBuilding' | 'yearOfPlenty' | 'monopoly';
export interface DevelopmentCard { id: string; type: DevelopmentCardType; boughtTurn: number; played: boolean }
export interface Port { id: string; connectionId: string; ratio: 2 | 3; resourceId?: ResourceId }
export type TurnStep = 'awaitRoll' | 'discard' | 'moveRobber' | 'actions';
export interface Player {
  id: string; name: string; color: string; controller: Controller; strategy: string;
  resources: Record<ResourceId, number>; victoryPoints: number; developmentCards: DevelopmentCard[]; knightsPlayed: number;
}
export interface Structure { id: string; nodeId: string; ownerId: string; level: 1 | 2 }
export interface Road { id: string; connectionId: string; ownerId: string }
export type GameEvent = {
  sequence: number; round: number;
  type: 'GameStarted' | 'RoadConstructed' | 'SettlementConstructed' | 'SettlementUpgraded' | 'StartingResourcesGranted' | 'DiceRolled' | 'ResourcesProduced' | 'ResourcesShortage' | 'BankTradeCompleted' | 'RobberMoved' | 'ResourceStolen' | 'ResourcesDiscarded' | 'DevelopmentCardBought' | 'DevelopmentCardPlayed' | 'LongestRoadChanged' | 'LargestArmyChanged' | 'TurnEnded' | 'GameWon';
  playerId?: string; targetId?: string; sourceTileId?: string; sourceTiles?: Partial<Record<ResourceId, string[]>>; resources?: Partial<Record<ResourceId, number>>; otherPlayerId?: string;
  cardType?: DevelopmentCardType; roll?: number; dice?: [number, number];
};
export interface GameState {
  formatVersion: typeof GAME_STATE_FORMAT_VERSION; seed: number; rulesetId: string; rulesetVersion: string;
  world: WorldGraph; players: Player[]; structures: Record<string, Structure>; roads: Record<string, Road>;
  bank: Record<ResourceId, number>; ports: Port[]; robberTileId: string; developmentDeck: DevelopmentCardType[];
  events: GameEvent[]; commandLog: GameCommand[]; actionCounts: Record<string, number>; round: number; turnCount: number;
  activePlayerIndex: number; startingPlayerIndex: number; phase: 'setup' | 'playing' | 'finished'; turnStep: TurnStep;
  pendingDiscards: Record<string, number>; robberResumeStep: 'awaitRoll' | 'actions'; freeRoadsRemaining: number;
  lastRoll?: [number, number]; devCardBoughtThisTurn: boolean; devCardPlayedThisTurn: boolean;
  longestRoadOwnerId?: string; largestArmyOwnerId?: string; longestRoadLengths: Record<string, number>;
  setupOrder: number[]; setupIndex: number; pendingSetupSettlementNodeId?: string; lastSetupSettlementNodeId?: string;
  winnerId?: string; history: string[]; randomState: number;
}
export type TradeBundle = Partial<Record<ResourceId, number>>;
export type GameCommand =
  | { type: 'buildRoad'; playerId: string; connectionId: string }
  | { type: 'buildSettlement'; playerId: string; nodeId: string }
  | { type: 'upgrade'; playerId: string; nodeId: string }
  | { type: 'bankTrade'; playerId: string; give: ResourceId; receive: ResourceId; amount?: number }
  | { type: 'rollDice'; playerId: string }
  | { type: 'discardResources'; playerId: string; resources: TradeBundle }
  | { type: 'moveRobber'; playerId: string; tileId: string; stealFromPlayerId?: string }
  | { type: 'buyDevelopmentCard'; playerId: string }
  | { type: 'playDevelopmentCard'; playerId: string; cardId: string; resources?: [ResourceId, ResourceId]; resource?: ResourceId; roadConnectionIds?: string[] }
  | { type: 'endTurn'; playerId: string };
export type CommandResult = { ok: true; state: GameState } | { ok: false; reason: string };

const colors = ['#376db6', '#b54e43', '#8b5bb2', '#d08d39'];
const emptyInventory = () => Object.fromEntries(RESOURCE_IDS.map(resource => [resource, 0])) as Record<ResourceId, number>;
const fullBank = () => Object.fromEntries(RESOURCE_IDS.map(resource => [resource, RULESET.economy.resourceCardsPerType])) as Record<ResourceId, number>;
const adjacentConnections = (world: WorldGraph, nodeId: string) => Object.values(world.connections).filter(connection => connection.fromNodeId === nodeId || connection.toNodeId === nodeId);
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
function createPorts(world: WorldGraph, seed: number): Port[] {
  const coast = Object.values(world.connections).filter(connection => connection.kind === 'perimeter' && connection.adjacentTileIds.length === 1)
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

export function createGame(options: { seed?: number; radius?: number; startingPlayerIndex?: number; preview?: boolean; players?: { name: string; color?: string; controller: Controller; strategy?: string }[] } = {}): GameState {
  const seed = options.seed ?? 1;
  const definitions = options.players ?? [{ name: 'You', controller: 'human' as const }, { name: 'Rowan', controller: 'ai' as const }, { name: 'Ash', controller: 'ai' as const }, { name: 'Oak', controller: 'ai' as const }];
  if (!options.preview && (definitions.length < 3 || definitions.length > 4)) throw new Error('Classic Catan requires three or four players.');
  const generation = options.preview ? { terrainCounts: { forest: 4, farmland: 4, mountain: 3, clay: 3, pasture: 4, lake: 1, desert: 1 }, productivityWeights: RULESET.generation.productivityWeights } : RULESET.generation;
  const world = generateWorld(seed, options.radius ?? RULESET.world.defaultRadius, generation);
  const players: Player[] = definitions.map((definition, index) => ({ id: `p${index + 1}`, name: definition.name, color: definition.color ?? colors[index % colors.length]!, controller: definition.controller, strategy: definition.strategy ?? 'balanced', resources: emptyInventory(), victoryPoints: 0, developmentCards: [], knightsPlayed: 0 }));
  const robberTileId = Object.values(world.tiles).find(tile => tile.terrainId === 'desert')?.id ?? Object.values(world.tiles)[0]?.id;
  if (!robberTileId || (!options.preview && world.radius !== 2)) throw new Error('Classic Catan needs a radius-2 island with one desert tile.');
  const startingPlayerIndex = ((options.startingPlayerIndex ?? 0) % players.length + players.length) % players.length;
  const clockwise = players.map((_, index) => (startingPlayerIndex + index) % players.length);
  const setupOrder = Array.from({ length: RULESET.mechanics.setupSettlementsPerPlayer }, (_, round) => round % 2 ? [...clockwise].reverse() : clockwise).flat();
  return {
    formatVersion: GAME_STATE_FORMAT_VERSION, seed, rulesetId: RULESET.id, rulesetVersion: RULESET.version, world, players,
    structures: {}, roads: {}, bank: fullBank(), ports: options.preview ? [] : createPorts(world, seed), robberTileId, developmentDeck: createDevelopmentDeck(seed),
    events: [], commandLog: [], actionCounts: Object.fromEntries(players.map(player => [player.id, 0])), round: 1, turnCount: 0,
    activePlayerIndex: startingPlayerIndex, startingPlayerIndex, phase: 'setup', turnStep: 'awaitRoll', pendingDiscards: {},
    robberResumeStep: 'awaitRoll', freeRoadsRemaining: 0, devCardBoughtThisTurn: false, devCardPlayedThisTurn: false, longestRoadLengths: {},
    setupOrder, setupIndex: 0, history: ['Place your first settlement.'], randomState: seed >>> 0,
  };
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
function legal(state: GameState, command: GameCommand, checkAffordability = true): string | undefined {
  if (!command || typeof command !== 'object') return 'Unknown command.';
  if (state.phase === 'finished') return 'This game has ended.';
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
  if (state.phase === 'setup') {
    if (command.type === 'buildSettlement') {
      if (state.pendingSetupSettlementNodeId) return 'Place the road beside your new settlement first.';
      if (!validNode(state, command.nodeId)) return 'That location cannot hold a settlement.';
      if (state.structures[command.nodeId]) return 'That location is occupied.';
      if (violatesSettlementSpacing(state, command.nodeId)) return 'Settlements must be at least two geographic connections apart.';
      if (structuresAndPieces(state, player.id, 1) >= RULESET.pieces.settlements) return 'You have no settlements left to place.';
      return;
    }
    if (command.type === 'buildRoad') {
      if (!state.pendingSetupSettlementNodeId) return 'Place a settlement before its road.';
      if (!validConnection(state, command.connectionId)) return 'That connection cannot hold a road.';
      const connection = state.world.connections[command.connectionId]!;
      if (state.roads[connection.id]) return 'A road already occupies that connection.';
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
    const victims = robberVictimsForTile(state, player.id, command.tileId);
    if (victims.length && (!command.stealFromPlayerId || !victims.some(victim => victim.id === command.stealFromPlayerId))) return 'Choose an opponent with a settlement beside that hex.';
    if (!victims.length && command.stealFromPlayerId) return 'There is no eligible opponent to rob on that hex.';
    return;
  }
  const knightBeforeRoll = command.type === 'playDevelopmentCard' && state.turnStep === 'awaitRoll' && player.developmentCards.some(card => card.id === command.cardId && card.type === 'knight' && !card.played);
  const preRollActionsAllowed = !RULESET.mechanics.rollBeforeBuilding && state.turnStep === 'awaitRoll';
  if (state.turnStep !== 'actions' && !knightBeforeRoll && !preRollActionsAllowed) return state.turnStep === 'discard' ? 'Discard the required cards first.' : state.turnStep === 'moveRobber' ? 'Move the robber first.' : 'Roll the dice before building.';
  if (command.type === 'endTurn') return;
  if (command.type === 'buildRoad') {
    if (!validConnection(state, command.connectionId)) return 'That connection cannot hold a road.';
    if (state.roads[command.connectionId]) return 'A road already occupies that connection.';
    if (!roadConnected(state, player.id, command.connectionId)) return 'Connect the road to your network; an opponent settlement blocks it.';
    if (roadsOwned(state, player.id) >= RULESET.pieces.roads) return 'You have no roads left to place.';
    const free = state.freeRoadsRemaining > 0;
    if (!free && checkAffordability && !canPay(player, RULESET.construction.road)) return 'You need one wood and one brick for a road.';
    return;
  }
  if (command.type === 'buildSettlement') {
    if (!validNode(state, command.nodeId)) return 'That location cannot hold a settlement.';
    if (state.structures[command.nodeId]) return 'That location is occupied.';
    if (violatesSettlementSpacing(state, command.nodeId)) return 'Settlements must be at least two geographic connections apart.';
    if (RULESET.mechanics.settlementsRequireOwnedRoad && !Object.values(state.roads).some(road => road.ownerId === player.id && (() => { const connection = state.world.connections[road.connectionId]; return connection && (connection.fromNodeId === command.nodeId || connection.toNodeId === command.nodeId); })())) return 'Build beside one of your roads.';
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
      if (!command.roadConnectionIds || command.roadConnectionIds.length < 1 || command.roadConnectionIds.length > 2) return 'Choose one or two road locations.';
      let projected = {...structuredClone({...state,world:undefined}),world:state.world} as GameState;
      for (const connectionId of command.roadConnectionIds) {
        const reason = legal(projected, { type: 'buildRoad', playerId: player.id, connectionId }, false);
        if (reason) return `Road Building: ${reason}`;
        projected.roads[connectionId] = { id: `preview:${connectionId}`, connectionId, ownerId: player.id };
      }
    }
    return;
  }
  return 'Unknown command.';
}

export function commandRejectionReason(state: GameState, command: GameCommand) { return legal(state, command); }
export function constructionSiteReason(state: GameState, command: Extract<GameCommand, { type: 'buildRoad' | 'buildSettlement' | 'upgrade' }>) { return legal(state, command, false); }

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
    case 'RobberMoved': return `${name} moved the robber.`;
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
      if (tile.numberToken !== roll || RULESET.mechanics.robberBlocksProduction && tile.id === state.robberTileId) continue;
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
}
function finishIfWon(state: GameState, playerId: string) {
  const player = state.players.find(item => item.id === playerId)!;
  const hiddenPoints = RULESET.mechanics.victoryCardsAreHidden ? player.developmentCards.filter(card => card.type === 'victoryPoint' && !card.played).length : 0;
  if (player.victoryPoints + hiddenPoints < RULESET.victory.requiredPoints) return;
  player.victoryPoints += hiddenPoints;
  for (const card of player.developmentCards) if (card.type === 'victoryPoint') card.played = true;
  state.phase = 'finished'; state.winnerId = playerId;
  emitGameEvent(state, { type: 'GameWon', playerId });
}
function longestRoadFor(state: GameState, playerId: string) {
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
  if (previousRoad !== state.longestRoadOwnerId) emitGameEvent(state, { type: 'LongestRoadChanged', playerId: state.longestRoadOwnerId });
  if (previousArmy !== state.largestArmyOwnerId) emitGameEvent(state, { type: 'LargestArmyChanged', playerId: state.largestArmyOwnerId });
  for (const player of state.players) {
    const sites = structuresAndPieces(state, player.id, 1) + structuresAndPieces(state, player.id, 2) * 2;
    const revealedCards = RULESET.mechanics.victoryCardsAreHidden ? 0 : player.developmentCards.filter(card => card.type === 'victoryPoint' && !card.played).length;
    player.victoryPoints = sites + revealedCards + (state.longestRoadOwnerId === player.id ? RULESET.victory.longestRoadPoints : 0) + (state.largestArmyOwnerId === player.id ? RULESET.victory.largestArmyPoints : 0);
  }
}
function drawRobberTheft(state: GameState, playerId: string, victimId?: string) {
  if (!victimId) return;
  const victim = state.players.find(player => player.id === victimId)!;
  const cards = RESOURCE_IDS.flatMap(resource => Array.from({ length: victim.resources[resource] }, () => resource));
  if (!cards.length) return;
  const resource = cards[Math.floor(random(state) * cards.length)]!;
  victim.resources[resource]--; state.players.find(player => player.id === playerId)!.resources[resource]++;
  emitGameEvent(state, { type: 'ResourceStolen', playerId, otherPlayerId: victimId, targetId: state.robberTileId, resources: { [resource]: 1 } });
}

export function dispatch(state: GameState, command: GameCommand): CommandResult {
  const reason = legal(state, command);
  if (reason) return { ok: false, reason };
  const next = {...structuredClone({...state,world:undefined}),world:state.world} as GameState;
  const player = command.type === 'discardResources' ? next.players.find(item => item.id === command.playerId)! : activePlayer(next);
  next.commandLog.push(structuredClone(command));

  if (next.phase === 'setup' && command.type === 'buildSettlement') {
    const node = next.world.nodes[command.nodeId]!;
    next.structures[node.id] = { id: `s:${node.id}`, nodeId: node.id, ownerId: player.id, level: 1 };
    next.pendingSetupSettlementNodeId = node.id; next.lastSetupSettlementNodeId = node.id; recomputeAwards(next);
    emitGameEvent(next, { type: 'SettlementConstructed', playerId: player.id, targetId: node.id });
  } else if (next.phase === 'setup' && command.type === 'buildRoad') {
    next.roads[command.connectionId] = { id: `r:${command.connectionId}`, connectionId: command.connectionId, ownerId: player.id };
    next.pendingSetupSettlementNodeId = undefined; emitGameEvent(next, { type: 'RoadConstructed', playerId: player.id, targetId: command.connectionId });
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
    if (roll === 7) {
      next.robberResumeStep = 'actions';
      if (RULESET.mechanics.discardHalfWhenSevenRolled) for (const owner of next.players) { const total = countCards(owner.resources); if (total > RULESET.economy.robberDiscardThreshold) next.pendingDiscards[owner.id] = Math.floor(total / 2); }
      next.turnStep = Object.keys(next.pendingDiscards).length ? 'discard' : 'moveRobber';
    } else { produceForRoll(next, roll); next.turnStep = 'actions'; }
    next.actionCounts[player.id] = 0;
  } else if (command.type === 'discardResources') {
    const discardPlayer = next.players.find(item => item.id === command.playerId)!;
    for (const [resource, amount] of Object.entries(command.resources)) { discardPlayer.resources[resource as ResourceId] -= amount ?? 0; next.bank[resource as ResourceId] += amount ?? 0; }
    delete next.pendingDiscards[command.playerId]; emitGameEvent(next, { type: 'ResourcesDiscarded', playerId: discardPlayer.id, resources: command.resources });
    if (!Object.keys(next.pendingDiscards).length) next.turnStep = 'moveRobber';
  } else if (command.type === 'moveRobber') {
    next.robberTileId = command.tileId; emitGameEvent(next, { type: 'RobberMoved', playerId: player.id, targetId: command.tileId });
    drawRobberTheft(next, player.id, command.stealFromPlayerId); next.turnStep = next.robberResumeStep;
  } else if (command.type === 'buildRoad') {
    const free = next.freeRoadsRemaining > 0;
    if (!free) { pay(player, RULESET.construction.road); transferToBank(next, RULESET.construction.road); }
    else next.freeRoadsRemaining--;
    next.roads[command.connectionId] = { id: `r:${command.connectionId}`, connectionId: command.connectionId, ownerId: player.id };
    emitGameEvent(next, { type: 'RoadConstructed', playerId: player.id, targetId: command.connectionId, resources: free ? undefined : RULESET.construction.road });
    recomputeAwards(next);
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
      for (const connectionId of command.roadConnectionIds ?? []) {
        const free = roadsOwned(next, player.id) < RULESET.pieces.roads && !next.roads[connectionId] && !legal(next, { type: 'buildRoad', playerId: player.id, connectionId }, false);
        if (free) { next.roads[connectionId] = { id: `r:${connectionId}`, connectionId, ownerId: player.id }; emitGameEvent(next, { type: 'RoadConstructed', playerId: player.id, targetId: connectionId }); }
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
    emitGameEvent(next, { type: 'TurnEnded', playerId: player.id }); next.turnCount++;
    next.activePlayerIndex = (next.activePlayerIndex + 1) % next.players.length; next.turnStep = 'awaitRoll';
    next.freeRoadsRemaining = 0; next.devCardBoughtThisTurn = false; next.devCardPlayedThisTurn = false;
    next.pendingDiscards = {};
    if (next.activePlayerIndex === next.startingPlayerIndex) next.round++;
  }
  if (next.phase === 'playing' && command.type !== 'endTurn' && command.type !== 'discardResources') next.actionCounts[player.id] = (next.actionCounts[player.id] ?? 0) + 1;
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
    if (!tile.numberToken || !deposit || RULESET.mechanics.robberBlocksProduction && tile.id === state.robberTileId) continue;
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
    { type: 'endTurn', playerId }, { type: 'rollDice', playerId }, { type: 'buyDevelopmentCard', playerId },
    ...Object.values(state.world.connections).map(connection => ({ type: 'buildRoad', playerId, connectionId: connection.id } as const)),
    ...Object.values(state.world.nodes).map(node => ({ type: 'buildSettlement', playerId, nodeId: node.id } as const)),
    ...Object.values(state.structures).map(structure => ({ type: 'upgrade', playerId, nodeId: structure.nodeId } as const)),
    ...RESOURCE_IDS.flatMap(give => RESOURCE_IDS.filter(receive => receive !== give).map(receive => ({ type: 'bankTrade' as const, playerId, give, receive }))),
  ];
  return candidates.filter(candidate => !legal(state, candidate));
}
