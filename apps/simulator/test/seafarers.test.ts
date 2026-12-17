import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,legalActions,shipPlacementReason,shipMovementReason,closedShipRoutes,longestMaritimeRoute,type GameState,type MaritimeRouteState} from '@hexlands/engine';
import {analyzeMaritimeGeography} from '@hexlands/world';
function sea(s:GameState):MaritimeRouteState{return {world:s.world,structures:s.structures,roads:s.roads,ships:s.expansion!.ships,pirateTileId:s.expansion!.pirateTileId,turnCount:s.turnCount};}
test('Seafarers ships are separate, paid, connected route pieces',()=>{
 const s=createGame({seed:42851,ruleset:'seafarers'});s.phase='playing';s.turnStep='actions';
 const geography=analyzeMaritimeGeography(s.world),edge=Object.values(s.world.connections).find(e=>geography.connectionTypes[e.id]==='coast'&&!e.adjacentTileIds.includes(s.expansion!.pirateTileId))!;
 const node=edge.fromNodeId;s.structures[node]={id:'test',nodeId:node,ownerId:'p1',level:1};
 s.players[0]!.resources.wood=1;s.players[0]!.resources.wool=1;
 assert.equal(shipPlacementReason(sea(s),'p1',edge.id),undefined);
 const built=dispatch(s,{type:'buildShip',playerId:'p1',connectionId:edge.id});assert.ok(built.ok);
 const next=built.state;assert.equal(next.players[0]!.resources.wood,0);assert.equal(next.players[0]!.resources.wool,0);
 assert.ok(next.expansion!.ships[edge.id]);assert.equal(next.roads[edge.id],undefined);
 assert.ok(shipMovementReason(sea(next),'p1',edge.id));
 assert.equal(dispatch(next,{type:'buildRoad',playerId:'p1',connectionId:edge.id}).ok,false);
 const classic=createGame({seed:42851});assert.equal(classic.expansion,undefined);
 assert.equal(dispatch(classic,{type:'buildShip',playerId:'p1',connectionId:edge.id}).ok,false);
});
test('mixed routes require a building to switch and closed ships cannot move',()=>{
 const s=createGame({seed:7,ruleset:'seafarers'}),geo=analyzeMaritimeGeography(s.world);
 const ship=Object.values(s.world.connections).find(e=>geo.connectionTypes[e.id]==='coast'&&Object.values(s.world.connections).some(r=>geo.connectionTypes[r.id]==='land'&&[r.fromNodeId,r.toNodeId].includes(e.fromNodeId)))!;
 const road=Object.values(s.world.connections).find(e=>geo.connectionTypes[e.id]==='land'&&[e.fromNodeId,e.toNodeId].includes(ship.fromNodeId));
 assert.ok(road);
 const route=sea(s);route.ships[ship.id]={connectionId:ship.id,ownerId:'p1',builtTurn:0};route.roads[road.id]={ownerId:'p1'};
 assert.equal(longestMaritimeRoute(route,'p1'),1);
 route.structures[ship.fromNodeId]={ownerId:'p1'};
 assert.equal(longestMaritimeRoute(route,'p1'),2);
 route.structures[ship.toNodeId]={ownerId:'p1'};
 assert.ok(closedShipRoutes(route,'p1').has(ship.id));
 assert.ok(shipMovementReason({...route,turnCount:2},'p1',ship.id));
});
test('Road Building can place a free ship atomically but cannot duplicate a route',()=>{
 const s=createGame({seed:42851,ruleset:'seafarers'});s.phase='playing';s.turnStep='actions';
 const geo=analyzeMaritimeGeography(s.world);
 const edge=Object.values(s.world.connections).find(e=>geo.connectionTypes[e.id]==='coast'&&!e.adjacentTileIds.includes(s.expansion!.pirateTileId))!;
 s.structures[edge.fromNodeId]={id:'test',nodeId:edge.fromNodeId,ownerId:'p1',level:1};
 s.players[0]!.developmentCards.push({id:'routes',type:'roadBuilding',boughtTurn:-1,played:false});
 const route={kind:'ship' as const,connectionId:edge.id};
 const rejected=dispatch(s,{type:'playDevelopmentCard',playerId:'p1',cardId:'routes',routes:[route,route]});
 assert.equal(rejected.ok,false);assert.equal(s.players[0]!.developmentCards.at(-1)!.played,false);
 const result=dispatch(s,{type:'playDevelopmentCard',playerId:'p1',cardId:'routes',routes:[route]});
 assert.ok(result.ok);assert.ok(result.state.expansion!.ships[edge.id]);assert.deepEqual(result.state.players[0]!.resources,s.players[0]!.resources);
});
