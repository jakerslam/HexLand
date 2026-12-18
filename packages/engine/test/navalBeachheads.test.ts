import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,planNavalRoute,navalShipPlacementReason,navalRoute,navalHomeNode,navalReachesNode} from '../src/index';

test('pirate setup supplies coastal starts and routes follow the marked approach',()=>{
 for(let seed=0;seed<12;seed++){
  const state=createGame({seed,ruleset:'seafarers',seafarersPreset:'pirate'});
  const fort=state.naval!.fortresses.p1!,owner=fort.ownerId;
  assert.equal(Object.values(state.structures).length,state.players.length);
  assert.equal(Object.values(state.expansion!.ships).length,state.players.length);
  assert.equal(state.robberTileId,'');
  for(const structure of Object.values(state.structures)){
   assert.ok(navalHomeNode(state,structure.nodeId));
   assert.ok(Object.values(state.expansion!.ships).some(ship=>ship.ownerId===structure.ownerId&&
    [state.world.connections[ship.connectionId]!.fromNodeId,state.world.connections[ship.connectionId]!.toNodeId].includes(structure.nodeId)));
  }
  if(fort.beachheadNodeId)assert.notEqual(fort.beachheadNodeId,fort.nodeId);
  let route=planNavalRoute(state,owner);
  if(!route.length)for(const node of Object.values(state.world.nodes)){
   if(!navalHomeNode(state,node.id)||state.structures[node.id])continue;
   state.structures[node.id]={id:'test:'+node.id,nodeId:node.id,ownerId:owner,level:1};
   route=planNavalRoute(state,owner);if(route.length)break;
   delete state.structures[node.id];
  }
  assert.ok(route.length,'a coastal building must have a route to the fortress');
  for(const id of route){
   if(state.expansion!.ships[id])continue;
   assert.equal(navalShipPlacementReason(state,owner,id),undefined);
   state.expansion!.ships[id]={connectionId:id,ownerId:owner,builtTurn:0};
  }
  assert.ok(navalRoute(state,owner)?.length);
  assert.ok(navalReachesNode(state,owner,fort.nodeId));
  if(fort.beachheadNodeId)assert.ok(navalReachesNode(state,owner,fort.beachheadNodeId));
  const firstOffshore=route.map(id=>state.world.connections[id]!).find(e=>!navalHomeNode(state,e.fromNodeId)||!navalHomeNode(state,e.toNodeId));
  assert.ok(firstOffshore);
  const branch=Object.values(state.world.connections).find(e=>!route.includes(e.id)&&
   [e.fromNodeId,e.toNodeId].some(n=>[firstOffshore.fromNodeId,firstOffshore.toNodeId].includes(n)&&!navalHomeNode(state,n))&&
   !navalHomeNode(state,e.fromNodeId)&&!navalHomeNode(state,e.toNodeId));
  if(branch)assert.match(navalShipPlacementReason(state,owner,branch.id)??'',/branch|shortest/);
 }
});

test('unspent victory cards count toward pirate victory only after conquest',()=>{
 const s=createGame({seed:12,ruleset:'seafarers',seafarersPreset:'pirate'});
 s.phase='playing';s.turnStep='actions';s.players[0]!.victoryPoints=9;
 s.players[0]!.developmentCards=[{id:'vp',type:'victoryPoint',boughtTurn:0,played:false}];
 const before=dispatch(s,{type:'endTurn',playerId:'p1'});
 assert.ok(before.ok);assert.notEqual(before.state.phase,'finished');
 s.naval!.fortresses.p1!.remaining=0;
 const after=dispatch(s,{type:'endTurn',playerId:'p1'});
 assert.ok(after.ok);assert.equal(after.state.phase,'finished');
 assert.equal(after.state.winnerId,'p1');assert.equal(after.state.players[0]!.victoryPoints,10);
});
