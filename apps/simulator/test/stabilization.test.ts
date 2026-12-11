import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,currentPlayer,constructionSiteReason,commandRejectionReason,expectedProductionNextRound,expectedProductionPerRound,legalActions,replayCommands,type GameCommand,type GameState,type Road,type Structure} from '@hexlands/engine';
import {generateWorld,type WorldConnection,type WorldNode} from '@hexlands/world';
import {HeuristicController,planExpansion,playAiTurn,processAiTradeResponses} from '@hexlands/ai';
import {RULESET} from '@hexlands/content';
import {selectHudPlayer} from '../../web/src/playerView';
import {CONNECTION_PICK_TOLERANCE_PX,NODE_PICK_TOLERANCE_PX,pickConnectionAt,pickNodeAt,type ScreenConnection,type ScreenNode,type ScreenPoint} from '../../../packages/renderer/src/picking';

function players(){return[{name:'Human',controller:'human' as const},{name:'AI',controller:'ai' as const}];}
function playingState(seed=19):GameState{
 const state=createGame({seed,players:players()});state.phase='playing';state.setupOrder=[];state.setupIndex=0;state.pendingSetupSettlementNodeId=undefined;state.structures={};state.roads={};
 for(const p of state.players){p.resources={wood:10,brick:10,ore:10,wheat:10,wool:10,water:10};p.victoryPoints=0;}return state;
}
function adjacentConnections(state:GameState,nodeId:string){return Object.values(state.world.connections).filter(c=>c.fromNodeId===nodeId||c.toNodeId===nodeId);}
function graphDistance(state:GameState,from:string,to:string){const queue:[[string,number]]=[[from,0]],seen=new Set([from]);while(queue.length){const [node,distance]=queue.shift()!;if(node===to)return distance;for(const c of adjacentConnections(state,node)){const other=c.fromNodeId===node?c.toNodeId:c.fromNodeId;if(!seen.has(other)){seen.add(other);queue.push([other,distance+1]);}}}return Infinity;}
function installStructure(state:GameState,node:WorldNode,ownerId:string):Structure{const s={id:`s:${node.id}`,nodeId:node.id,ownerId,level:1 as const};state.structures[node.id]=s;state.players.find(p=>p.id===ownerId)!.victoryPoints++;return s;}
function installRoad(state:GameState,connection:WorldConnection,ownerId:string):Road{const r={id:`r:${connection.id}`,connectionId:connection.id,ownerId};state.roads[connection.id]=r;return r;}
function screenPoint(point:{x:number;y:number},width:number,height:number,zoom:number,centerX=0,centerY=0):ScreenPoint{const scale=height/17*zoom;return{x:width/2+(point.x-centerX)*scale,y:height/2-(point.y-centerY)*scale};}

test('hex topology has shared canonical boundaries at several radii and seeds',()=>{
 for(const radius of [1,2,3,4])for(const seed of [0,71,42851]){
  const world=generateWorld(seed,radius,RULESET.generation),tiles=Object.values(world.tiles),expectedTiles=3*radius*(radius+1)+1;
  assert.equal(tiles.length,expectedTiles);
  assert.equal(new Set(Object.values(world.nodes).map(n=>n.id)).size,Object.keys(world.nodes).length);
  assert.equal(new Set(Object.values(world.connections).map(c=>c.id)).size,Object.keys(world.connections).length);
  for(const connection of Object.values(world.connections)){
   assert.ok(world.nodes[connection.fromNodeId]);assert.ok(world.nodes[connection.toNodeId]);
   assert.ok(connection.adjacentTileIds.length>=1&&connection.adjacentTileIds.length<=2);
  }
  for(const tile of tiles){
   const center=world.nodes[`c:${tile.id}`];assert.ok(center);assert.equal(center.type,'center');assert.deepEqual(center.adjacentTileIds,[tile.id]);
   const vertices=Object.values(world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.includes(tile.id));assert.equal(vertices.length,6);
  }
  for(let i=0;i<tiles.length;i++)for(let j=i+1;j<tiles.length;j++){
   const a=tiles[i],b=tiles[j];if(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r)!==2)continue;
   const av=Object.values(world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.includes(a.id)).map(n=>n.id),bv=new Set(Object.values(world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.includes(b.id)).map(n=>n.id)),shared=av.filter(id=>bv.has(id));
   assert.equal(shared.length,2,`${seed}/${radius}: ${a.id},${b.id}`);
   const edge=Object.values(world.connections).find(c=>c.kind==='perimeter'&&c.adjacentTileIds.includes(a.id)&&c.adjacentTileIds.includes(b.id));assert.ok(edge);
   assert.deepEqual(new Set([edge!.fromNodeId,edge!.toNodeId]),new Set(shared));
  }
 }
});

test('opening setup gives two villages and roads to every player in snake order',()=>{
 const players=Array.from({length:4},(_,i)=>({name:`P${i}`,controller:'ai' as const}));let state=createGame({seed:71,players});
 assert.equal(state.phase,'setup');assert.equal(Object.keys(state.structures).length,0);
 let actions=0;while(state.phase==='setup'&&actions++<32)state=playAiTurn(state,2);
 assert.equal(state.phase,'playing');assert.equal(Object.keys(state.structures).length,8);assert.equal(Object.keys(state.roads).length,8);
 for(const p of state.players){assert.equal(Object.values(state.structures).filter(s=>s.ownerId===p.id).length,2);assert.equal(Object.values(state.roads).filter(r=>r.ownerId===p.id).length,2);assert.ok(Object.values(p.resources).some(n=>n>0));}
 assert.equal(state.round,1);assert.equal(currentPlayer(state).id,'p1');assert.ok(legalActions(state).some(a=>a.type==='endTurn'));
});

test('starting-seat permutations preserve snake order and round boundaries',()=>{
 const players=Array.from({length:4},(_,i)=>({name:`P${i+1}`,controller:'ai' as const}));let state=createGame({seed:104,players,startingPlayerIndex:2});
 assert.equal(state.setupOrder[0],2);assert.deepEqual(state.setupOrder,[2,3,0,1,1,0,3,2]);
 let guard=0;while(state.phase==='setup'&&guard++<32)state=playAiTurn(state,2);
 assert.equal(state.activePlayerIndex,2);const start=state.startingPlayerIndex;
 for(let i=0;i<players.length;i++){const result=dispatch(state,{type:'endTurn',playerId:state.players[state.activePlayerIndex].id});assert.equal(result.ok,true);if(!result.ok)return;state=result.state;}
 assert.equal(state.round,2);assert.equal(state.activePlayerIndex,start);
});

test('setup allows a free settlement, requires its road and enforces spacing',()=>{
 const state=createGame({seed:9,players:players()}),player=currentPlayer(state),settlement=legalActions(state).find(a=>a.type==='buildSettlement');assert.ok(settlement&&settlement.type==='buildSettlement');
 const place=dispatch(state,settlement);assert.equal(place.ok,true);if(!place.ok)return;
 const occupied=place.state.pendingSetupSettlementNodeId!;
 const adjacent=adjacentConnections(place.state,occupied).map(c=>c.fromNodeId===occupied?c.toNodeId:c.fromNodeId).find(id=>place.state.world.nodes[id].buildable)!;
 assert.ok(legalActions(place.state).some(a=>a.type==='buildRoad'));assert.equal(dispatch(place.state,{type:'endTurn',playerId:player.id}).ok,false);
 const setupRoad=legalActions(place.state).find(a=>a.type==='buildRoad')!;const roadResult=dispatch(place.state,setupRoad);assert.equal(roadResult.ok,true);if(!roadResult.ok)return;
 roadResult.state.activePlayerIndex=0;roadResult.state.pendingSetupSettlementNodeId=undefined;
 const tooClose=dispatch(roadResult.state,{type:'buildSettlement',playerId:player.id,nodeId:adjacent});assert.equal(tooClose.ok,false);if(!tooClose.ok)assert.match(tooClose.reason,/two geographic connections/);
});

test('configured interior and perimeter connections both accept roads',()=>{
 const state=playingState(),player=state.players[0],interior=Object.values(state.world.connections).find(c=>c.kind==='interior'&&c.buildable)!,perimeter=Object.values(state.world.connections).find(c=>c.kind==='perimeter'&&c.buildable)!;installStructure(state,state.world.nodes[interior.fromNodeId],player.id);
 const result=dispatch(state,{type:'buildRoad',playerId:player.id,connectionId:interior.id});assert.equal(result.ok,true);if(result.ok){const road=result.state.roads[interior.id],canonical=result.state.world.connections[road.connectionId];assert.equal(road.connectionId,interior.id);assert.equal(canonical.fromNodeId,interior.fromNodeId);assert.equal(canonical.toNodeId,interior.toNodeId);assert.equal(result.state.players[0].resources.wood,9);assert.equal(result.state.players[0].resources.brick,9);}
 const perimeterState=playingState(),owner=perimeterState.players[0];installStructure(perimeterState,perimeterState.world.nodes[perimeter.fromNodeId],owner.id);const perimeterRoad=dispatch(perimeterState,{type:'buildRoad',playerId:owner.id,connectionId:perimeter.id});assert.equal(perimeterRoad.ok,true);if(perimeterRoad.ok){assert.equal(perimeterRoad.state.roads[perimeter.id].connectionId,perimeter.id);assert.equal(perimeterRoad.state.world.connections[perimeter.id].kind,'perimeter');}
});

test('construction previews stay available when resources are insufficient',()=>{
 const state=playingState(812),player=state.players[0],connection=Object.values(state.world.connections).find(c=>c.kind==='interior'&&c.buildable)!;installStructure(state,state.world.nodes[connection.fromNodeId],player.id);player.resources.wood=0;player.resources.brick=0;
 const road={type:'buildRoad' as const,playerId:player.id,connectionId:connection.id};assert.equal(constructionSiteReason(state,road),undefined);assert.match(commandRejectionReason(state,road)??'',/resources for a road/);const beforeRoad=structuredClone(state);assert.equal(dispatch(state,road).ok,false);assert.deepEqual(state,beforeRoad);
 const settlementState=playingState(813),settler=settlementState.players[0],edge=Object.values(settlementState.world.connections).find(c=>c.kind==='interior'&&c.buildable)!;installRoad(settlementState,edge,settler.id);const node=settlementState.world.nodes[edge.toNodeId];for(const resource of Object.keys(settler.resources) as (keyof typeof settler.resources)[])settler.resources[resource]=0;
 const settlement={type:'buildSettlement' as const,playerId:settler.id,nodeId:node.id};assert.equal(constructionSiteReason(settlementState,settlement),undefined);assert.match(commandRejectionReason(settlementState,settlement)??'',/resources for a settlement/);const beforeSettlement=structuredClone(settlementState);assert.equal(dispatch(settlementState,settlement).ok,false);assert.deepEqual(settlementState,beforeSettlement);
});

test('occupied, disconnected and invalid roads reject atomically',()=>{
 const state=playingState(),player=state.players[0],connection=Object.values(state.world.connections).find(c=>c.buildable)!,node=state.world.nodes[connection.fromNodeId];installStructure(state,node,player.id);
 const occupied=installRoad(state,connection,player.id),before=structuredClone(state),result=dispatch(state,{type:'buildRoad',playerId:player.id,connectionId:connection.id});assert.equal(result.ok,false);assert.deepEqual(state,before);assert.equal(occupied.connectionId,connection.id);
 const disconnected=playingState(),p=disconnected.players[0],remote=Object.values(disconnected.world.connections).find(c=>c.buildable)!,candidate=Object.values(disconnected.world.nodes).find(n=>n.buildable&&n.id!==remote.fromNodeId&&n.id!==remote.toNodeId)!;installStructure(disconnected,candidate,p.id);
 const otherRoad=Object.values(disconnected.world.connections).find(c=>c.buildable&&c.id!==remote.id&&c.fromNodeId!==candidate.id&&c.toNodeId!==candidate.id)!;const snap=structuredClone(disconnected),bad=dispatch(disconnected,{type:'buildRoad',playerId:p.id,connectionId:otherRoad.id});assert.equal(bad.ok,false);assert.deepEqual(disconnected,snap);
 const unknown=dispatch(state,{type:'buildRoad',playerId:player.id,connectionId:'perimeter:not-a-real-edge'});assert.equal(unknown.ok,false);assert.deepEqual(state,before);
 const invalidResource=dispatch(state,{type:'bankTrade',playerId:player.id,give:'gold',receive:'ore'} as never);assert.equal(invalidResource.ok,false);assert.deepEqual(state,before);
 const unknownCommand=dispatch(state,{type:'claimMoon',playerId:player.id} as never);assert.equal(unknownCommand.ok,false);assert.deepEqual(state,before);
});

test('settlements require an owned road, ignore opposing roads, and accept connected sites',()=>{
 const state=playingState(),p1=state.players[0],p2=state.players[1],edge=Object.values(state.world.connections).find(c=>c.buildable)!;installRoad(state,edge,p2.id);
 const target=state.world.nodes[edge.fromNodeId],before=structuredClone(state),opponentRoad=dispatch(state,{type:'buildSettlement',playerId:p1.id,nodeId:target.id});assert.equal(opponentRoad.ok,false);if(!opponentRoad.ok)assert.match(opponentRoad.reason,/beside one of your roads/);assert.deepEqual(state,before);
 const connected=playingState(),owner=connected.players[0],ownEdge=Object.values(connected.world.connections).find(c=>c.buildable)!;installRoad(connected,ownEdge,owner.id);
 const legal=dispatch(connected,{type:'buildSettlement',playerId:owner.id,nodeId:connected.world.nodes[ownEdge.toNodeId].id});assert.equal(legal.ok,true);if(legal.ok){assert.equal(legal.state.players[0].resources.wood,9);assert.equal(legal.state.players[0].resources.brick,9);}
});

test('settlement spacing is geographic, ownership-independent and separate from connectivity',()=>{
 for(const existingOwnerIndex of [0,1]){const state=playingState(),player=state.players[0],owner=state.players[existingOwnerIndex],node=Object.values(state.world.nodes).find(n=>n.buildable)!,neighbor=adjacentConnections(state,node.id).map(c=>c.fromNodeId===node.id?c.toNodeId:c.fromNodeId).map(id=>state.world.nodes[id]).find(n=>n.buildable)!;installStructure(state,node,owner.id);
  const before=structuredClone(state),result=dispatch(state,{type:'buildSettlement',playerId:player.id,nodeId:neighbor.id});assert.equal(result.ok,false);if(!result.ok)assert.match(result.reason,/two geographic connections/);assert.deepEqual(state,before);
 }
 const state=playingState(),p1=state.players[0],p2=state.players[1];let pair:{a:WorldNode;b:WorldNode;edge:WorldConnection}|undefined;
 for(const a of Object.values(state.world.nodes))for(const first of adjacentConnections(state,a.id)){const mid=first.fromNodeId===a.id?first.toNodeId:first.fromNodeId;for(const second of adjacentConnections(state,mid)){const end=second.fromNodeId===mid?second.toNodeId:second.fromNodeId;if(end!==a.id&&graphDistance(state,a.id,end)===2&&state.world.nodes[end].buildable){pair={a,b:state.world.nodes[end],edge:second};break;}}if(pair)break;if(pair)break;}
 assert.ok(pair);if(!pair)return;installStructure(state,pair.a,p2.id);installRoad(state,pair.edge,p1.id);
 const spaced=dispatch(state,{type:'buildSettlement',playerId:p1.id,nodeId:pair.b.id});assert.equal(spaced.ok,true,'a second settlement at graph distance two is allowed');
});

test('setup exception does not leak into regular construction',()=>{
 const setup=createGame({seed:23,players:players()}),candidate=legalActions(setup).find(a=>a.type==='buildSettlement');assert.ok(candidate);const built=dispatch(setup,candidate!);assert.equal(built.ok,true);
 const state=playingState(),player=state.players[0],node=Object.values(state.world.nodes).find(n=>n.buildable)!;const result=dispatch(state,{type:'buildSettlement',playerId:player.id,nodeId:node.id});assert.equal(result.ok,false);if(!result.ok)assert.match(result.reason,/beside one of your roads/);
});

test('human and AI controllers receive identical construction legality',()=>{
 const state=playingState(),human=currentPlayer(state),humanActions=legalActions(state,human.id).map(a=>JSON.stringify(a));human.controller='ai';const aiActions=legalActions(state,human.id).map(a=>JSON.stringify(a));assert.deepEqual(aiActions,humanActions);
});

test('spatial picking stays exact across zooms and viewport sizes',()=>{
 const world=generateWorld(991,2,RULESET.generation),nodes=Object.values(world.nodes),connections=Object.values(world.connections),viewports=[[1920,1080],[1280,720],[390,844]] as const;
 for(const [width,height] of viewports)for(const zoom of [.65,1,2.5]){
  const screenNodes:ScreenNode[]=nodes.map(n=>({id:n.id,point:screenPoint(n,width,height,zoom,2.3,-1.1)}));
  const screenConnections:ScreenConnection[]=connections.map(c=>({id:c.id,from:screenPoint(world.nodes[c.fromNodeId],width,height,zoom,2.3,-1.1),to:screenPoint(world.nodes[c.toNodeId],width,height,zoom,2.3,-1.1)}));
  for(const node of screenNodes)assert.equal(pickNodeAt(node.point,screenNodes),node.id,`${width}x${height} @ ${zoom}: ${node.id}`);
  for(const connection of screenConnections){const midpoint={x:(connection.from.x+connection.to.x)/2,y:(connection.from.y+connection.to.y)/2};assert.equal(pickConnectionAt(midpoint,screenConnections),connection.id,`${width}x${height} @ ${zoom}: ${connection.id}`);}
  assert.equal(pickNodeAt({x:width-1,y:0},screenNodes),null);assert.equal(pickConnectionAt({x:width-1,y:0},screenConnections),null);
 }
});

test('adjacent connections are selected by their own exact geometry',()=>{
 const world=generateWorld(333,2,RULESET.generation),connections=Object.values(world.connections),a=connections[0],b=connections.find(c=>c.id!==a.id&&(c.fromNodeId===a.fromNodeId||c.fromNodeId===a.toNodeId||c.toNodeId===a.fromNodeId||c.toNodeId===a.toNodeId))!;
 const project=(c:WorldConnection):ScreenConnection=>({id:c.id,from:{x:world.nodes[c.fromNodeId].x*90+500,y:400-world.nodes[c.fromNodeId].y*90},to:{x:world.nodes[c.toNodeId].x*90+500,y:400-world.nodes[c.toNodeId].y*90}}),screens=[project(a),project(b)];
 for(const connection of screens){const midpoint={x:(connection.from.x+connection.to.x)/2,y:(connection.from.y+connection.to.y)/2};assert.equal(pickConnectionAt(midpoint,screens),connection.id);}
});

test('expanded hover hit areas snap nearby pointers and reject ambiguous junctions',()=>{
 const node:ScreenNode={id:'v:0,0',point:{x:100,y:100}},nearby={x:node.point.x+NODE_PICK_TOLERANCE_PX-2,y:node.point.y};assert.equal(pickNodeAt(nearby,[node],NODE_PICK_TOLERANCE_PX),node.id);assert.equal(pickNodeAt({x:node.point.x+NODE_PICK_TOLERANCE_PX+1,y:node.point.y},[node],NODE_PICK_TOLERANCE_PX),null);
 const edge:ScreenConnection={id:'interior:c:0,0|v:0,0',from:{x:100,y:100},to:{x:200,y:100}};assert.equal(pickConnectionAt({x:150,y:100-CONNECTION_PICK_TOLERANCE_PX+2},[edge],CONNECTION_PICK_TOLERANCE_PX),edge.id,'the hit area extends directly above the road');assert.equal(pickConnectionAt({x:150,y:100+CONNECTION_PICK_TOLERANCE_PX-2},[edge],CONNECTION_PICK_TOLERANCE_PX),edge.id,'the hit area extends below the road too');assert.equal(pickConnectionAt({x:150,y:100-CONNECTION_PICK_TOLERANCE_PX-1},[edge],CONNECTION_PICK_TOLERANCE_PX),null);assert.equal(pickConnectionAt({x:150,y:100+CONNECTION_PICK_TOLERANCE_PX+1},[edge],CONNECTION_PICK_TOLERANCE_PX),null);
 const adjacent:ScreenNode[]=[{id:'v:a',point:{x:100,y:100}},{id:'v:b',point:{x:124,y:100}}];assert.equal(pickNodeAt({x:112,y:100},adjacent,NODE_PICK_TOLERANCE_PX),null);
});

test('HexLand production queries follow productivity, credits, centers and cities',()=>{
 const state=playingState(716),center=state.world.nodes['c:0,0'],vertex=Object.values(state.world.nodes).find(node=>node.type==='vertex'&&node.adjacentTileIds.length===1)!;
 const centerResource=state.world.tiles['0,0'].deposits[0].resourceId;for(let rating=2;rating<=12;rating++){state.world.tiles['0,0'].deposits[0].productivity=rating;assert.equal(expectedProductionPerRound(state,center.id)[centerResource],(rating*RULESET.economy.centerProductionMultiplier)/RULESET.economy.productionCreditThreshold);}
 const tileId=vertex.adjacentTileIds[0],deposit=state.world.tiles[tileId].deposits[0];deposit.productivity=12;const base=expectedProductionPerRound(state,vertex.id,1)[deposit.resourceId]!,city=expectedProductionPerRound(state,vertex.id,2)[deposit.resourceId]!;assert.equal(city,base*2);
 const structure=installStructure(state,vertex,state.players[0].id);state.productionCredits[`${structure.id}|${deposit.id}`]=5;assert.equal(expectedProductionNextRound(state,vertex.id,1)[deposit.resourceId],Math.floor((5+12)/RULESET.economy.productionCreditThreshold));
 assert.equal(expectedProductionPerRound(state,vertex.id,1)[deposit.resourceId],12/RULESET.economy.productionCreditThreshold);
});

test('player trades validate identities, quantities, lifecycle and conserve resources atomically',()=>{
 const state=playingState(717),from=state.players[0],to=state.players[1],beforeTotals=Object.fromEntries(['wood','brick','ore','wheat','wool','water'].map(resource=>[resource,state.players.reduce((sum,player)=>sum+player.resources[resource as keyof typeof player.resources],0)]));
 const invalid=dispatch(state,{type:'offerTrade',playerId:from.id,toPlayerId:to.id,give:{wood:0},request:{ore:1}});assert.equal(invalid.ok,false);assert.equal(state.tradeOffers.length,0);
 const offer=dispatch(state,{type:'offerTrade',playerId:from.id,toPlayerId:to.id,give:{wood:2},request:{ore:1}});assert.equal(offer.ok,true);if(!offer.ok)return;const id=offer.state.tradeOffers[0].id;
 const accepted=dispatch(offer.state,{type:'acceptTrade',playerId:to.id,offerId:id});assert.equal(accepted.ok,true);if(!accepted.ok)return;assert.equal(accepted.state.players[0].resources.wood,8);assert.equal(accepted.state.players[0].resources.ore,11);assert.equal(accepted.state.players[1].resources.wood,12);assert.equal(accepted.state.players[1].resources.ore,9);assert.equal(accepted.state.tradeOffers[0].status,'accepted');
 const afterTotals=Object.fromEntries(['wood','brick','ore','wheat','wool','water'].map(resource=>[resource,accepted.state.players.reduce((sum,player)=>sum+player.resources[resource as keyof typeof player.resources],0)]));assert.deepEqual(afterTotals,beforeTotals);const beforeDuplicate=structuredClone(accepted.state),duplicate=dispatch(accepted.state,{type:'acceptTrade',playerId:to.id,offerId:id});assert.equal(duplicate.ok,false);assert.deepEqual(accepted.state,beforeDuplicate);
});

test('trade offers support counters, targeted rejection, cancellation and turn expiry',()=>{
 const state=playingState(718),one=state.players[0],two=state.players[1],offer=dispatch(state,{type:'offerTrade',playerId:one.id,toPlayerId:two.id,give:{wood:2},request:{ore:2}});assert.equal(offer.ok,true);if(!offer.ok)return;const firstId=offer.state.tradeOffers[0].id;
 const counter=dispatch(offer.state,{type:'counterTrade',playerId:two.id,offerId:firstId,give:{ore:1},request:{wood:1}});assert.equal(counter.ok,true);if(!counter.ok)return;assert.equal(counter.state.tradeOffers[0].status,'rejected');const counterOffer=counter.state.tradeOffers[1];assert.equal(counterOffer.fromPlayerId,two.id);assert.equal(counterOffer.toPlayerId,one.id);assert.equal(counterOffer.parentOfferId,firstId);
 const accepted=dispatch(counter.state,{type:'acceptTrade',playerId:one.id,offerId:counterOffer.id});assert.equal(accepted.ok,true);if(!accepted.ok)return;assert.equal(accepted.state.players[0].resources.wood,9);assert.equal(accepted.state.players[1].resources.wood,11);
 const broadcast=dispatch(state,{type:'offerTrade',playerId:one.id,give:{brick:1},request:{wheat:1}});assert.equal(broadcast.ok,true);if(!broadcast.ok)return;const broadcastId=broadcast.state.tradeOffers[0].id;const rejected=dispatch(broadcast.state,{type:'rejectTrade',playerId:two.id,offerId:broadcastId});assert.equal(rejected.ok,true);if(!rejected.ok)return;assert.equal(rejected.state.tradeOffers[0].status,'open');assert.ok(rejected.state.tradeOffers[0].rejectedByPlayerIds?.includes(two.id));const third=rejected.state.players[0];third.resources.wheat=1;const oldTurn=dispatch(rejected.state,{type:'endTurn',playerId:one.id});assert.equal(oldTurn.ok,true);if(oldTurn.ok)assert.equal(oldTurn.state.tradeOffers[0].status,'expired');
 const cancelled=dispatch(broadcast.state,{type:'cancelTrade',playerId:one.id,offerId:broadcastId});assert.equal(cancelled.ok,true);if(cancelled.ok)assert.equal(cancelled.state.tradeOffers[0].status,'cancelled');
});

test('AI expansion planning and trade responses use engine economy and turn legality',()=>{
 const state=playingState(719),player=state.players[0],start=Object.values(state.world.nodes).find(node=>node.buildable)!;installStructure(state,start,player.id);const objective=planExpansion(state,player.id);assert.ok(objective);if(objective){assert.ok(state.world.nodes[objective.targetNodeId]);assert.ok(objective.connectionIds.every(id=>state.world.connections[id]?.buildable&&!state.roads[id]));if(objective.connectionIds.length)assert.ok(legalActions(state,player.id).some(action=>action.type==='buildRoad'&&action.connectionId===objective.connectionIds[0]));assert.ok(Object.keys(objective.production).length>0);}
 assert.equal(new HeuristicController().chooseAction(state).playerId,player.id);
 const offer=dispatch(state,{type:'offerTrade',playerId:player.id,toPlayerId:state.players[1].id,give:{wood:1},request:{ore:1}});assert.equal(offer.ok,true);if(!offer.ok)return;const replies=processAiTradeResponses(offer.state);assert.ok(['accepted','rejected','open'].includes(replies.tradeOffers[0].status));
 const capped=playingState(720);capped.actionCounts[capped.players[0].id]=12;const ended=playAiTurn(capped,1);assert.equal(ended.activePlayerIndex,1);assert.equal(ended.actionCounts[capped.players[0].id],0);
});

test('recorded commands replay to identical state and events',()=>{
 const initial=createGame({seed:721,players:players()}),commands:GameCommand[]=[];let state=initial;
 for(let i=0;i<4&&state.phase==='setup';i++){const action=legalActions(state).find(command=>command.type==='buildSettlement')!;commands.push(action);const settlement=dispatch(state,action);if(!settlement.ok)break;state=settlement.state;const road=legalActions(state).find(command=>command.type==='buildRoad');if(road){commands.push(road);const result=dispatch(state,road);if(result.ok)state=result.state;}}
 const replayed=replayCommands(initial,commands);assert.equal(replayed.commandsApplied,commands.length);assert.deepEqual(replayed.state,state);assert.deepEqual(replayed.state.commandLog,commands);
});

test('opponent construction and bank trading leave the local inventory unchanged',()=>{
 const state=playingState(810),human=state.players[0],ai=state.players[1];state.activePlayerIndex=1;
 const road=Object.values(state.world.connections).find(connection=>connection.buildable)!,ownNode=state.world.nodes[road.fromNodeId];installStructure(state,ownNode,ai.id);const before={...human.resources};
 const built=dispatch(state,{type:'buildRoad',playerId:ai.id,connectionId:road.id});assert.equal(built.ok,true);if(!built.ok)return;assert.deepEqual(built.state.players[0].resources,before);
 const canTrade=Object.values(built.state.players[1].resources).every(quantity=>quantity>=RULESET.economy.bankTradeRatio);assert.ok(canTrade);const traded=dispatch(built.state,{type:'bankTrade',playerId:ai.id,give:'wood',receive:'ore'});assert.equal(traded.ok,true);if(traded.ok)assert.deepEqual(traded.state.players[0].resources,before);
 const ended=dispatch(traded.ok?traded.state:built.state,{type:'endTurn',playerId:ai.id});assert.equal(ended.ok,true);if(ended.ok)assert.deepEqual(ended.state.players[0].resources,before);
});

test('round production is owner-specific, settlement-specific, persistent, and reported by site',()=>{
 const state=playingState(811),p1=state.players[0],p2=state.players[1];state.startingPlayerIndex=0;state.activePlayerIndex=0;
 const nodes=Object.values(state.world.nodes).filter(node=>node.buildable),center=nodes.find(node=>node.type==='center')!,vertex=nodes.find(node=>node.type==='vertex')!;
 for(const tile of Object.values(state.world.tiles))for(const deposit of tile.deposits)deposit.productivity=12;
 const first=installStructure(state,center,p1.id),second=installStructure(state,vertex,p2.id);second.level=2;const expectedCenter=expectedProductionNextRound(state,center.id,1),expectedCity=expectedProductionNextRound(state,vertex.id,2),keys=Object.keys(state.productionCredits);
 const t1=dispatch(state,{type:'endTurn',playerId:p1.id});assert.equal(t1.ok,true);if(!t1.ok)return;const t2=dispatch(t1.state,{type:'endTurn',playerId:p2.id});assert.equal(t2.ok,true);if(!t2.ok)return;
 const produced=t2.state.events.filter(event=>event.type==='ResourcesProduced');assert.ok(produced.some(event=>event.playerId===p1.id&&event.targetId===center.id));assert.ok(produced.some(event=>event.playerId===p2.id&&event.targetId===vertex.id));assert.ok(produced.every(event=>event.playerId&&event.targetId));assert.deepEqual(produced.find(event=>event.targetId===center.id)?.resources,expectedCenter);assert.deepEqual(produced.find(event=>event.targetId===vertex.id)?.resources,expectedCity);
 assert.notDeepEqual(t2.state.players[0].resources,p1.resources);assert.notDeepEqual(t2.state.players[1].resources,p2.resources);assert.ok(Object.keys(t2.state.productionCredits).some(key=>key.startsWith(`${first.id}|`)));assert.ok(Object.keys(t2.state.productionCredits).some(key=>key.startsWith(`${second.id}|`)));assert.equal(new Set(keys).size,keys.length);
 const saved=JSON.parse(JSON.stringify(t2.state)) as GameState;assert.deepEqual(saved.players.map(player=>player.resources),t2.state.players.map(player=>player.resources));assert.deepEqual(saved.productionCredits,t2.state.productionCredits);
 const later=dispatch(saved,{type:'endTurn',playerId:p1.id});assert.equal(later.ok,true);if(!later.ok)return;const next=dispatch(later.state,{type:'endTurn',playerId:p2.id});assert.equal(next.ok,true);if(next.ok){assert.equal(next.state.round,3);for(const resource of Object.keys(t2.state.players[0].resources) as (keyof typeof t2.state.players[0]['resources'])[])assert.ok(next.state.players[0].resources[resource]>=t2.state.players[0].resources[resource]);}
});

test('setup grants starting resources once from each player’s second village',()=>{
 let state=createGame({seed:812,players:players()});const grantCounts=new Map<string,number>();let guard=0;
 while(state.phase==='setup'&&guard++<16){const actor=currentPlayer(state);const command=legalActions(state,actor.id).find(action=>action.type==='buildSettlement')??legalActions(state,actor.id).find(action=>action.type==='buildRoad');assert.ok(command);const result=dispatch(state,command!);assert.equal(result.ok,true);if(!result.ok)return;state=result.state;}
 for(const event of state.events.filter(event=>event.type==='StartingResourcesGranted'))grantCounts.set(event.playerId!, (grantCounts.get(event.playerId!)??0)+1);
 assert.equal(state.phase,'playing');assert.equal(grantCounts.size,2);for(const player of state.players)assert.equal(grantCounts.get(player.id),1);
 for(const player of state.players){const grant=state.events.find(event=>event.type==='StartingResourcesGranted'&&event.playerId===player.id)!;const node=state.world.nodes[grant.targetId!],expected:Record<string,number>={};for(const tileId of node.adjacentTileIds)for(const deposit of state.world.tiles[tileId].deposits)expected[deposit.resourceId]=(expected[deposit.resourceId]??0)+1;const inventory={wood:0,brick:0,ore:0,wheat:0,wool:0,water:0,...expected};assert.deepEqual(grant.resources,expected);assert.deepEqual(player.resources,inventory);}
 assert.equal(state.events.filter(event=>event.type==='StartingResourcesGranted').length,2);
});

test('the human inventory selector stays local during AI turns and supports spectator inspection',()=>{
 const state=playingState(813);state.activePlayerIndex=1;
 assert.equal(selectHudPlayer(state,false,null).id,state.players[0].id);assert.equal(selectHudPlayer(state,true,state.players[1].id).id,state.players[1].id);assert.equal(selectHudPlayer(state,true,'missing').id,state.players[1].id);
});
