import test from 'node:test';
import assert from 'node:assert/strict';
import { bankTradeRatioForPlayer, commandRejectionReason, constructionSiteReason, createGame, currentPlayer, dispatch, expectedProductionPerRound, legalActions, replayCommands, type GameCommand, type GameState } from '@hexlands/engine';
import { generateWorld, hexDistance, seededRandom, type WorldConnection, type WorldNode } from '@hexlands/world';
import { HeuristicController, playAiTurn } from '@hexlands/ai';
import { RESOURCE_IDS, RULESET } from '@hexlands/content';
import { selectHudPlayer } from '../../web/src/playerView';
import { CONNECTION_PICK_TOLERANCE_PX, NODE_PICK_TOLERANCE_PX, pickConnectionAt, pickNodeAt, type ScreenConnection, type ScreenNode, type ScreenPoint } from '../../../packages/renderer/src/picking';
import { composeForest } from '../../../packages/renderer/src/terrain/forest/forestComposition';
import { composeFarmland } from '../../../packages/renderer/src/terrain/farmland/farmlandComposition';
import { composePasture } from '../../../packages/renderer/src/terrain/pasture/pastureComposition';
import { composeClay } from '../../../packages/renderer/src/terrain/clay/clayComposition';
import { composeMountain } from '../../../packages/renderer/src/terrain/mountain/mountainComposition';
import { buildingFootprintsForTile, overlapsBuildingFootprint } from '../../../packages/renderer/src/terrain/buildingFootprint';
import { EntityRegistry } from '../../../packages/renderer/src/core/EntityRegistry';
import { PerformanceMonitor } from '../../../packages/renderer/src/diagnostics/PerformanceMonitor';
import type { Object3D } from 'three';

function playerDefinitions() {
  return [
    { name: 'Human', controller: 'human' as const },
    { name: 'Rowan', controller: 'ai' as const },
    { name: 'Ash', controller: 'ai' as const },
    { name: 'Oak', controller: 'ai' as const },
  ];
}
function emptyResources() { return { wood: 0, brick: 0, ore: 0, wheat: 0, wool: 0, water: 0 }; }
function playingState(seed = 19): GameState {
  const state = createGame({ seed, players: playerDefinitions() });
  state.phase = 'playing'; state.turnStep = 'actions'; state.setupOrder = []; state.setupIndex = 0;
  state.pendingSetupSettlementNodeId = undefined; state.structures = {}; state.roads = {};
  state.activePlayerIndex = 0; state.pendingDiscards = {}; state.freeRoadsRemaining = 0;
  for (const player of state.players) { player.resources = { wood: 10, brick: 10, ore: 10, wheat: 10, wool: 10, water: 0 }; player.victoryPoints = 0; }
  return state;
}
function adjacentConnections(state: GameState, nodeId: string) { return Object.values(state.world.connections).filter(connection => (connection.fromNodeId === nodeId || connection.toNodeId === nodeId) && connection.kind === 'perimeter'); }
function otherNode(connection: WorldConnection, nodeId: string) { return connection.fromNodeId === nodeId ? connection.toNodeId : connection.fromNodeId; }
function installStructure(state: GameState, node: WorldNode, ownerId: string, level: 1 | 2 = 1) {
  const structure = { id: `s:${node.id}`, nodeId: node.id, ownerId, level };
  state.structures[node.id] = structure;
  return structure;
}
function installRoad(state: GameState, connection: WorldConnection, ownerId: string) {
  const road = { id: `r:${connection.id}`, connectionId: connection.id, ownerId };
  state.roads[connection.id] = road;
  return road;
}
function twoEdgePath(state: GameState) {
  for (const firstNode of Object.values(state.world.nodes).filter(node => node.type === 'vertex' && node.buildable)) {
    for (const firstEdge of adjacentConnections(state, firstNode.id)) {
      const middle = otherNode(firstEdge, firstNode.id);
      for (const secondEdge of adjacentConnections(state, middle)) {
        const end = otherNode(secondEdge, middle);
        if (end !== firstNode.id && state.world.nodes[end]?.buildable) return { firstNode, middle, end: state.world.nodes[end]!, firstEdge, secondEdge };
      }
    }
  }
  throw new Error('Expected a two-edge path on the Classic board.');
}
function seedForDiceTotal(total: number) {
  for (let seed = 1; seed < 100_000; seed++) {
    const random = seededRandom(seed), roll = Math.floor(random() * 6) + 1 + Math.floor(random() * 6) + 1;
    if (roll === total) return seed;
  }
  throw new Error(`Could not find a dice seed for ${total}.`);
}
function screenPoint(point: { x: number; y: number }, width: number, height: number, zoom: number, centerX = 0, centerY = 0): ScreenPoint {
  const scale = height / 17 * zoom;
  return { x: width / 2 + (point.x - centerX) * scale, y: height / 2 - (point.y - centerY) * scale };
}

test('building overlap fades terrain details without moving or removing them', () => {
  const game = createGame({ seed: 42851, players: playerDefinitions() }), world = game.world;
  const cases = [
    { terrain: 'forest', compose: (tile: typeof world.tiles[string], structures: typeof game.structures) => composeForest(world, tile, { structures }).trees },
    { terrain: 'farmland', compose: (tile: typeof world.tiles[string], structures: typeof game.structures) => composeFarmland(world, tile, { structures }).plants },
    { terrain: 'pasture', compose: (tile: typeof world.tiles[string], structures: typeof game.structures) => composePasture(world, tile, { structures }).grass },
    { terrain: 'clay', compose: (tile: typeof world.tiles[string], structures: typeof game.structures) => composeClay(world, tile, { structures }).rubble },
    { terrain: 'mountain', compose: (tile: typeof world.tiles[string], structures: typeof game.structures) => composeMountain(world, tile, { structures }).boulders },
  ];
  for (const { terrain, compose } of cases) {
    const tile = Object.values(world.tiles).find(item => item.terrainId === terrain)!;
    const center = Object.values(world.nodes).find(node => node.type === 'center' && node.adjacentTileIds.includes(tile.id))!;
    const structure = { id: `test:${center.id}`, nodeId: center.id, ownerId: game.players[0]!.id, level: 2 as const };
    const before = compose(tile, {}), after = compose(tile, { [center.id]: structure });
    assert.deepEqual(after.map(({ faded, ...placement }) => placement), before.map(({ faded, ...placement }) => placement), `${terrain} placements changed`);
    assert.ok(after.some(item => item.faded), `${terrain} should fade overlapping details`);
  }
});

test('scene entity registry preserves unchanged objects and only replaces changed identities', () => {
  type Entity = { id: string; owner: string; level: number };
  const attached: Object3D[] = [], detached: Object3D[] = [], disposed: Object3D[] = [];
  const registry = new EntityRegistry<Object3D>(object => { attached.push(object); }, object => { detached.push(object); }, object => { disposed.push(object); });
  const create = (entity: Entity) => ({ entity, serial: attached.length }) as unknown as Object3D;
  const first = { id: 'node:2,1', owner: 'blue', level: 1 }, second = { id: 'node:0,0', owner: 'red', level: 1 };

  registry.reconcile([first, second], item => item.id, item => `${item.owner}:${item.level}`, create);
  const firstObject = registry.get(first.id), secondObject = registry.get(second.id);
  assert.equal(registry.getStats().created, 2);

  registry.reconcile([first, second], item => item.id, item => `${item.owner}:${item.level}`, create);
  assert.equal(registry.get(first.id), firstObject);
  assert.equal(registry.get(second.id), secondObject);
  assert.equal(registry.getStats().retained, 2);
  assert.equal(registry.getStats().created, 0);

  registry.reconcile([{ ...first, level: 2 }, second], item => item.id, item => `${item.owner}:${item.level}`, create);
  assert.notEqual(registry.get(first.id), firstObject);
  assert.equal(registry.get(second.id), secondObject);
  assert.equal(registry.getStats().replaced, 1);
  assert.equal(disposed.length, 1);

  registry.reconcile([{ ...first, level: 2 }], item => item.id, item => `${item.owner}:${item.level}`, create);
  assert.equal(registry.size, 1);
  assert.equal(registry.getStats().removed, 1);
  assert.equal(detached.length, 2);
  registry.clear();
  assert.equal(registry.size, 0);
  assert.equal(disposed.length, 3);
});

test('rolling renderer monitor bounds frame history and reports tail latency', () => {
  const monitor = new PerformanceMonitor(4, 50, 64);
  assert.equal(monitor.sample(0), null);
  monitor.sample(16);
  monitor.sample(32);
  monitor.sample(48);
  monitor.sample(64);
  const report = monitor.sample(164);
  assert.ok(report);
  assert.equal(report.frameSamples, 4);
  assert.equal(report.maxFrameMs, 100);
  assert.equal(report.frameSpikes, 1);
  assert.equal(report.p95FrameMs, 100);
  monitor.reset();
  assert.equal(monitor.sample(200), null);
});

test('terrain fades only at the rotated building footprint and roads do not move forest details', () => {
  const game = createGame({ seed: 42851, players: playerDefinitions() }), world = game.world;
  const forest = Object.values(world.tiles).find(tile => tile.terrainId === 'forest')!;
  const center = Object.values(world.nodes).find(node => node.type === 'center' && node.adjacentTileIds.includes(forest.id))!;
  for (const level of [1, 2] as const) {
    const structure = { id: `test:${center.id}`, nodeId: center.id, ownerId: game.players[0]!.id, level };
    const [footprint] = buildingFootprintsForTile(world, forest, { [center.id]: structure });
    const point = (along: number, across: number) => ({ x: center.x + along * footprint.cos - across * footprint.sin, y: center.y + along * footprint.sin + across * footprint.cos });
    const touching = point(footprint.halfX + .01, 0), separated = point(footprint.halfX + .08, 0);
    assert.equal(overlapsBuildingFootprint([footprint], touching.x, touching.y, .02), true);
    assert.equal(overlapsBuildingFootprint([footprint], separated.x, separated.y, .02), false);
  }
  const connection = Object.values(world.connections).find(item => item.adjacentTileIds.includes(forest.id))!;
  const withoutRoad = composeForest(world, forest), withRoad = composeForest(world, forest, { roads: { [connection.id]: { id: `test:${connection.id}`, connectionId: connection.id, ownerId: game.players[0]!.id } } });
  assert.deepEqual(withRoad, withoutRoad);
});

test('Classic map has a desert, standard terrain and tokens, nine ports, and five resources', () => {
  const state = createGame({ seed: 42851, players: playerDefinitions() }), tiles = Object.values(state.world.tiles);
  assert.equal(state.rulesetId, 'catan-classic');
  assert.equal(state.world.radius, 2); assert.equal(tiles.length, 19);
  const terrainCounts = Object.fromEntries([...new Set(tiles.map(tile => tile.terrainId))].map(terrain => [terrain, tiles.filter(tile => tile.terrainId === terrain).length]));
  assert.deepEqual(terrainCounts, { forest: 4, farmland: 4, mountain: 3, clay: 3, pasture: 4, desert: 1 });
  const tokens = tiles.map(tile => tile.numberToken).filter((token): token is number => token !== undefined).sort((a, b) => a - b);
  assert.deepEqual(tokens, [...RULESET.generation.productivityTokens!].sort((a, b) => a - b));
  const desert = tiles.find(tile => tile.terrainId === 'desert')!;
  assert.equal(desert.numberToken, undefined); assert.deepEqual(desert.deposits, []); assert.equal(state.robberTileId, desert.id);
  assert.equal(state.ports.length, 9); assert.equal(state.ports.filter(port => !port.resourceId && port.ratio === 3).length, 4);
  assert.equal(state.ports.filter(port => port.resourceId && port.ratio === 2).length, 5);
  for (const tile of tiles.filter(tile => tile.numberToken === 6 || tile.numberToken === 8)) {
    for (const neighbor of tiles) if (hexDistance(tile, neighbor) === 1) assert.notEqual(neighbor.numberToken === 6 || neighbor.numberToken === 8, true);
  }
  assert.deepEqual(RESOURCE_IDS, ['wood', 'brick', 'ore', 'wheat', 'wool']);
  assert.deepEqual(Object.keys(state.players[0]!.resources), [...RESOURCE_IDS]);
});

test('setup is free, snake ordered, vertex-only, and requires a road after every settlement', () => {
  const state = createGame({ seed: 9, players: playerDefinitions() }), player = currentPlayer(state);
  assert.equal(state.phase, 'setup');
  const center = Object.values(state.world.nodes).find(node => node.type === 'center')!;
  assert.equal(dispatch(state, { type: 'buildSettlement', playerId: player.id, nodeId: center.id }).ok, false);
  const settlement = legalActions(state).find((action): action is Extract<GameCommand, { type: 'buildSettlement' }> => action.type === 'buildSettlement')!;
  assert.equal(state.world.nodes[settlement.nodeId]!.type, 'vertex');
  const placed = dispatch(state, settlement); assert.equal(placed.ok, true); if (!placed.ok) return;
  assert.equal(placed.state.players[0]!.victoryPoints, 1);
  assert.equal(legalActions(placed.state).some(action => action.type === 'buildSettlement'), false);
  const road = legalActions(placed.state).find((action): action is Extract<GameCommand, { type: 'buildRoad' }> => action.type === 'buildRoad')!;
  assert.equal(placed.state.world.connections[road.connectionId]!.kind, 'perimeter');
  assert.equal(dispatch(placed.state, road).ok, true);
});

test('every Classic road edge places on its exact perimeter connection; interior roads are disabled', () => {
  const base = createGame({ seed: 42851, players: playerDefinitions() });
  const perimeter = Object.values(base.world.connections).filter(connection => connection.kind === 'perimeter');
  assert.equal(perimeter.length, 72);
  for (const edge of perimeter) {
    const state = playingState(42851), player = state.players[0]!;
    installStructure(state, state.world.nodes[edge.fromNodeId]!, player.id);
    const result = dispatch(state, { type: 'buildRoad', playerId: player.id, connectionId: edge.id });
    assert.equal(result.ok, true, edge.id); if (!result.ok) continue;
    assert.equal(result.state.roads[edge.id]?.connectionId, edge.id);
    assert.equal(result.state.world.connections[result.state.roads[edge.id]!.connectionId]!.kind, 'perimeter');
  }
  const state = playingState(42851), player = state.players[0]!, interior = Object.values(state.world.connections).find(connection => connection.kind === 'interior')!;
  installStructure(state, state.world.nodes[interior.fromNodeId]!, player.id);
  const before = structuredClone(state), rejected = dispatch(state, { type: 'buildRoad', playerId: player.id, connectionId: interior.id });
  assert.equal(rejected.ok, false); assert.deepEqual(state, before);
});

test('settlement spacing is independent of roads and opposing settlements', () => {
  const state = playingState(), p1 = state.players[0]!, p2 = state.players[1]!, path = twoEdgePath(state);
  installStructure(state, path.firstNode, p2.id);
  installRoad(state, path.firstEdge, p1.id); installRoad(state, path.secondEdge, p1.id);
  const before = structuredClone(state), tooClose = dispatch(state, { type: 'buildSettlement', playerId: p1.id, nodeId: path.middle });
  assert.equal(tooClose.ok, false); if (!tooClose.ok) assert.match(tooClose.reason, /two geographic connections/);
  assert.deepEqual(state, before);
});

test('opposing roads do not connect settlements; a site beside the player\'s road does', () => {
  const opponentRoadState = playingState(), p1 = opponentRoadState.players[0]!, p2 = opponentRoadState.players[1]!, edge = Object.values(opponentRoadState.world.connections).find(connection => connection.kind === 'perimeter')!;
  installRoad(opponentRoadState, edge, p2.id);
  const before = structuredClone(opponentRoadState), disconnected = dispatch(opponentRoadState, { type: 'buildSettlement', playerId: p1.id, nodeId: opponentRoadState.world.nodes[edge.fromNodeId]!.id });
  assert.equal(disconnected.ok, false); if (!disconnected.ok) assert.match(disconnected.reason, /beside one of your roads/);
  assert.deepEqual(opponentRoadState, before);

  const connected = playingState(), owner = connected.players[0]!, path = twoEdgePath(connected);
  installStructure(connected, path.firstNode, owner.id); installRoad(connected, path.firstEdge, owner.id); installRoad(connected, path.secondEdge, owner.id);
  const built = dispatch(connected, { type: 'buildSettlement', playerId: owner.id, nodeId: path.end.id });
  assert.equal(built.ok, true); if (built.ok) { assert.equal(built.state.structures[path.end.id]?.ownerId, owner.id); assert.equal(built.state.players[0]!.resources.wood, 9); }
});

test('an opponent settlement blocks a road from extending through its junction', () => {
  const state = playingState(), p1 = state.players[0]!, p2 = state.players[1]!, path = twoEdgePath(state);
  installStructure(state, path.firstNode, p1.id); installStructure(state, state.world.nodes[path.middle]!, p2.id); installRoad(state, path.firstEdge, p1.id);
  const before = structuredClone(state), rejected = dispatch(state, { type: 'buildRoad', playerId: p1.id, connectionId: path.secondEdge.id });
  assert.equal(rejected.ok, false); assert.deepEqual(state, before);
});

test('rejected construction preserves resources and state', () => {
  const state = playingState(), player = state.players[0]!, edge = Object.values(state.world.connections).find(connection => connection.kind === 'perimeter')!;
  installStructure(state, state.world.nodes[edge.fromNodeId]!, player.id);
  player.resources.wood = 0; player.resources.brick = 0;
  const action = { type: 'buildRoad' as const, playerId: player.id, connectionId: edge.id };
  assert.equal(constructionSiteReason(state, action), undefined);
  assert.match(commandRejectionReason(state, action) ?? '', /one wood and one brick/);
  const before = structuredClone(state), rejected = dispatch(state, action);
  assert.equal(rejected.ok, false); assert.deepEqual(state, before);
});

test('dice production pays each owner independently, doubles cities, and respects the robber', () => {
  const state = playingState(42851), tile = Object.values(state.world.tiles).find(item => item.numberToken === 2)!;
  const sites = Object.values(state.world.nodes).filter(node => node.type === 'vertex' && node.adjacentTileIds.includes(tile.id));
  const p1 = state.players[0]!, p2 = state.players[1]!, resource = tile.deposits[0]!.resourceId;
  for (const player of state.players) player.resources = emptyResources();
  installStructure(state, sites[0]!, p1.id, 1); installStructure(state, sites[3]!, p2.id, 2);
  const randomState = seedForDiceTotal(2); state.randomState = randomState; state.turnStep = 'awaitRoll';
  assert.equal(expectedProductionPerRound(state, sites[0]!.id, 1)[resource], 1 / 36);
  assert.equal(expectedProductionPerRound(state, sites[3]!.id, 2)[resource], 2 / 36);
  const rolled = dispatch(state, { type: 'rollDice', playerId: p1.id }); assert.equal(rolled.ok, true); if (!rolled.ok) return;
  assert.deepEqual(rolled.state.lastRoll, [1, 1]);
  assert.equal(rolled.state.players[0]!.resources[resource], 1); assert.equal(rolled.state.players[1]!.resources[resource], 2);
  assert.equal(rolled.state.bank[resource], RULESET.economy.resourceCardsPerType - 3);
  assert.ok(rolled.state.events.some(event => event.type === 'ResourcesProduced' && event.playerId === p1.id && event.targetId === sites[0]!.id));
  assert.ok(rolled.state.events.some(event => event.type === 'ResourcesProduced' && event.playerId === p2.id && event.targetId === sites[3]!.id));
  const produced = rolled.state.events.filter(event => event.type === 'ResourcesProduced');
  assert.deepEqual(produced.map(event => [event.sourceTileId, event.resources?.[resource]]), [[tile.id, 1], [tile.id, 2]]);

  const blocked = playingState(42851), blockedP1 = blocked.players[0]!, blockedP2 = blocked.players[1]!;
  for (const player of blocked.players) player.resources = emptyResources();
  installStructure(blocked, sites[0]!, blockedP1.id); installStructure(blocked, sites[3]!, blockedP2.id, 2);
  blocked.randomState = randomState; blocked.turnStep = 'awaitRoll'; blocked.robberTileId = tile.id;
  const expectedBeforeBlock = expectedProductionPerRound(state, sites[0]!.id)[resource] ?? 0;
  const expectedWhileBlocked = expectedProductionPerRound(blocked, sites[0]!.id)[resource] ?? 0;
  assert.equal(expectedBeforeBlock - expectedWhileBlocked, 1 / 36);
  const stopped = dispatch(blocked, { type: 'rollDice', playerId: blockedP1.id }); assert.equal(stopped.ok, true);
  if (stopped.ok) { assert.equal(stopped.state.players[0]!.resources[resource], 0); assert.equal(stopped.state.players[1]!.resources[resource], 0); }
});

test('bank shortage cancels all claims of that resource for the roll', () => {
  const state = playingState(42851), tile = Object.values(state.world.tiles).find(item => item.numberToken === 2)!;
  const sites = Object.values(state.world.nodes).filter(node => node.type === 'vertex' && node.adjacentTileIds.includes(tile.id));
  const resource = tile.deposits[0]!.resourceId;
  for (const player of state.players) player.resources = emptyResources();
  installStructure(state, sites[0]!, state.players[0]!.id); installStructure(state, sites[1]!, state.players[1]!.id, 2);
  state.bank[resource] = 2; state.randomState = seedForDiceTotal(2); state.turnStep = 'awaitRoll';
  const result = dispatch(state, { type: 'rollDice', playerId: state.players[0]!.id }); assert.equal(result.ok, true);
  if (result.ok) { assert.equal(result.state.players[0]!.resources[resource], 0); assert.equal(result.state.players[1]!.resources[resource], 0); assert.equal(result.state.bank[resource], 2); assert.ok(result.state.events.some(event => event.type === 'ResourcesShortage' && event.targetId === resource)); }
});

test('a seven triggers half-discard, robber movement and one random theft', () => {
  const state = playingState(42851), [attacker, victim] = state.players;
  attacker!.resources = { wood: 8, brick: 0, ore: 0, wheat: 0, wool: 0, water: 0 };
  victim!.resources = { wood: 0, brick: 0, ore: 8, wheat: 0, wool: 0, water: 0 };
  for (const player of state.players.slice(2)) player.resources = emptyResources();
  const tile = Object.values(state.world.tiles).find(item => item.id !== state.robberTileId && item.terrainId !== 'desert')!;
  const site = Object.values(state.world.nodes).find(node => node.type === 'vertex' && node.adjacentTileIds.includes(tile.id))!;
  installStructure(state, site, victim!.id); state.turnStep = 'awaitRoll'; state.randomState = seedForDiceTotal(7);
  const seven = dispatch(state, { type: 'rollDice', playerId: attacker!.id }); assert.equal(seven.ok, true); if (!seven.ok) return;
  assert.equal(seven.state.turnStep, 'discard'); assert.equal(seven.state.pendingDiscards[attacker!.id], 4); assert.equal(seven.state.pendingDiscards[victim!.id], 4);
  const discardA = dispatch(seven.state, { type: 'discardResources', playerId: attacker!.id, resources: { wood: 4 } }); assert.equal(discardA.ok, true); if (!discardA.ok) return;
  const discardB = dispatch(discardA.state, { type: 'discardResources', playerId: victim!.id, resources: { ore: 4 } }); assert.equal(discardB.ok, true); if (!discardB.ok) return;
  assert.equal(discardB.state.turnStep, 'moveRobber');
  const move = dispatch(discardB.state, { type: 'moveRobber', playerId: attacker!.id, tileId: tile.id, stealFromPlayerId: victim!.id });
  assert.equal(move.ok, true); if (move.ok) { assert.equal(move.state.turnStep, 'actions'); assert.equal(move.state.players[0]!.resources.ore, 1); assert.equal(move.state.players[1]!.resources.ore, 3); }
});

test('bank trading uses 4:1, generic 3:1 and matching resource 2:1 ports', () => {
  const state = playingState(), player = state.players[0]!;
  assert.equal(bankTradeRatioForPlayer(state, player.id, 'wood'), 4);
  const specific = state.ports.find(port => port.resourceId === 'wood')!, specificEdge = state.world.connections[specific.connectionId]!;
  installStructure(state, state.world.nodes[specificEdge.fromNodeId]!, player.id);
  assert.equal(bankTradeRatioForPlayer(state, player.id, 'wood'), 2);
  player.resources.wood = 2;
  const trade = dispatch(state, { type: 'bankTrade', playerId: player.id, give: 'wood', receive: 'ore' }); assert.equal(trade.ok, true);
  if (trade.ok) { assert.equal(trade.state.players[0]!.resources.wood, 0); assert.equal(trade.state.players[0]!.resources.ore, 11); }

  const genericState = playingState(), genericPlayer = genericState.players[0]!, generic = genericState.ports.find(port => !port.resourceId)!, genericEdge = genericState.world.connections[generic.connectionId]!;
  installStructure(genericState, genericState.world.nodes[genericEdge.toNodeId]!, genericPlayer.id);
  assert.equal(bankTradeRatioForPlayer(genericState, genericPlayer.id, 'brick'), 3);
});

test('opponent construction and bank trading preserve the local inventory; ending a turn does not pay resources', () => {
  const state = playingState(810), local = state.players[0]!, opponent = state.players[1]!;
  state.activePlayerIndex = 1;
  const edge = Object.values(state.world.connections).find(connection => connection.kind === 'perimeter')!;
  installStructure(state, state.world.nodes[edge.fromNodeId]!, opponent.id);
  const initialLocal = structuredClone(local.resources);
  const built = dispatch(state, { type: 'buildRoad', playerId: opponent.id, connectionId: edge.id }); assert.equal(built.ok, true); if (!built.ok) return;
  assert.deepEqual(built.state.players[0]!.resources, initialLocal);
  const traded = dispatch(built.state, { type: 'bankTrade', playerId: opponent.id, give: 'wood', receive: 'ore' }); assert.equal(traded.ok, true); if (!traded.ok) return;
  assert.deepEqual(traded.state.players[0]!.resources, initialLocal);
  const ended = dispatch(traded.state, { type: 'endTurn', playerId: opponent.id }); assert.equal(ended.ok, true);
  if (ended.ok) { assert.deepEqual(ended.state.players[0]!.resources, initialLocal); assert.equal(ended.state.events.some(event => event.type === 'ResourcesProduced'), false); }
  const legacyState = structuredClone(state); legacyState.activePlayerIndex = 1;
  const oldTradeCommand = dispatch(legacyState, { type: 'offerTrade', playerId: opponent.id, give: { wood: 1 }, request: { ore: 1 } } as never);
  assert.equal(oldTradeCommand.ok, false);
});

test('default development deck and setup grant match Classic Catan', () => {
  const state = createGame({ seed: 812, players: playerDefinitions() });
  assert.equal(state.developmentDeck.length, 25);
  const cardCounts = Object.fromEntries([...new Set(state.developmentDeck)].map(type => [type, state.developmentDeck.filter(card => card === type).length]));
  assert.deepEqual(cardCounts, { knight: 14, victoryPoint: 5, roadBuilding: 2, yearOfPlenty: 2, monopoly: 2 });
  let current = state, guard = 0;
  while (current.phase === 'setup' && guard++ < 20) current = playAiTurn(current, 12);
  assert.equal(current.phase, 'playing'); assert.equal(current.players.length, 4); assert.equal(current.round, 1);
  assert.equal(current.events.filter(event => event.type === 'StartingResourcesGranted').length, 4);
  for (const player of current.players) {
    assert.equal(Object.values(current.structures).filter(structure => structure.ownerId === player.id).length, 2);
    assert.equal(Object.values(current.roads).filter(road => road.ownerId === player.id).length, 2);
    assert.equal(current.events.filter(event => event.type === 'StartingResourcesGranted' && event.playerId === player.id).length, 1);
    const grant = current.events.find(event => event.type === 'StartingResourcesGranted' && event.playerId === player.id)!;
    for (const resource of RESOURCE_IDS) assert.equal(grant.sourceTiles?.[resource]?.length ?? 0, grant.resources?.[resource] ?? 0);
  }
});

test('AI roll is separate; it takes a legal action or ends an unaffordable turn', () => {
  let state = createGame({ seed: 42851, players: playerDefinitions().map(player => ({ ...player, controller: 'ai' as const })) }), guard = 0;
  while (state.phase === 'setup' && guard++ < 20) state = playAiTurn(state, 12);
  assert.equal(state.phase, 'playing'); assert.equal(state.turnStep, 'awaitRoll');
  const actorId = currentPlayer(state).id;
  const afterRoll = playAiTurn(state, 1);
  assert.equal(currentPlayer(afterRoll).id, actorId); assert.equal(afterRoll.turnStep, 'actions');
  const availableAction = legalActions(afterRoll, actorId).some(action => action.type !== 'endTurn');
  const afterAction = playAiTurn(afterRoll, 1);
  assert.ok(afterAction.events.length > afterRoll.events.length);
  if (availableAction) {
    assert.equal(currentPlayer(afterAction).id, actorId);
    assert.notEqual(afterAction.events.at(-1)?.type, 'TurnEnded');
  } else {
    assert.equal(afterAction.events.at(-1)?.type, 'TurnEnded');
    assert.notEqual(currentPlayer(afterAction).id, actorId);
  }
});

test('human and AI controllers share construction legality and the local HUD stays independent', () => {
  const state = playingState(), player = state.players[0]!, edge = Object.values(state.world.connections).find(connection => connection.kind === 'perimeter')!;
  installStructure(state, state.world.nodes[edge.fromNodeId]!, player.id);
  const action = { type: 'buildRoad' as const, playerId: player.id, connectionId: edge.id };
  const humanReason = commandRejectionReason(state, action); player.controller = 'ai';
  assert.equal(commandRejectionReason(state, action), humanReason); assert.ok(new HeuristicController().chooseAction(state).playerId);
  player.controller = 'human';
  state.activePlayerIndex = 1;
  assert.equal(selectHudPlayer(state, false, null).id, state.players[0]!.id);
  assert.equal(selectHudPlayer(state, true, state.players[1]!.id).id, state.players[1]!.id);
  state.players[1]!.controller = 'human';
  assert.equal(selectHudPlayer(state, false, null).id, state.players[1]!.id);
});

test('command replay reconstructs the same opening setup', () => {
  const initial = createGame({ seed: 721, players: playerDefinitions() }), commands: GameCommand[] = [];
  let state = initial;
  for (let placement = 0; placement < 2 && state.phase === 'setup'; placement++) {
    const settlement = legalActions(state).find((action): action is Extract<GameCommand, { type: 'buildSettlement' }> => action.type === 'buildSettlement')!;
    commands.push(settlement); const placed = dispatch(state, settlement); assert.equal(placed.ok, true); if (!placed.ok) return; state = placed.state;
    const road = legalActions(state).find((action): action is Extract<GameCommand, { type: 'buildRoad' }> => action.type === 'buildRoad')!;
    commands.push(road); const built = dispatch(state, road); assert.equal(built.ok, true); if (!built.ok) return; state = built.state;
  }
  const replayed = replayCommands(initial, commands);
  assert.equal(replayed.commandsApplied, commands.length); assert.deepEqual(replayed.state, state);
});

test('spatial picking stays exact across zooms, viewport sizes and adjacent roads', () => {
  const world = generateWorld(991, 2, RULESET.generation), nodes = Object.values(world.nodes), connections = Object.values(world.connections);
  for (const [width, height] of [[1920, 1080], [1280, 720], [390, 844]] as const) for (const zoom of [.65, 1, 2.5]) {
    const screenNodes: ScreenNode[] = nodes.map(node => ({ id: node.id, point: screenPoint(node, width, height, zoom, 2.3, -1.1) }));
    const screenConnections: ScreenConnection[] = connections.map(connection => ({ id: connection.id, from: screenPoint(world.nodes[connection.fromNodeId]!, width, height, zoom, 2.3, -1.1), to: screenPoint(world.nodes[connection.toNodeId]!, width, height, zoom, 2.3, -1.1) }));
    for (const node of screenNodes) assert.equal(pickNodeAt(node.point, screenNodes), node.id, `${width}x${height} @ ${zoom}: ${node.id}`);
    for (const connection of screenConnections) { const midpoint = { x: (connection.from.x + connection.to.x) / 2, y: (connection.from.y + connection.to.y) / 2 }; assert.equal(pickConnectionAt(midpoint, screenConnections), connection.id, `${width}x${height} @ ${zoom}: ${connection.id}`); }
    assert.equal(pickNodeAt({ x: width - 1, y: 0 }, screenNodes), null); assert.equal(pickConnectionAt({ x: width - 1, y: 0 }, screenConnections), null);
  }
  assert.equal(NODE_PICK_TOLERANCE_PX, 24); assert.equal(CONNECTION_PICK_TOLERANCE_PX, 24);
});
