import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,currentPlayer,legalActions,type GameState,type Road,type Structure} from '@hexlands/engine';
import {generateWorld,type WorldConnection,type WorldNode} from '@hexlands/world';
import {playAiTurn} from '@hexlands/ai';
import {RULESET} from '@hexlands/content';
import {pickConnectionAt,pickNodeAt,type ScreenConnection,type ScreenNode,type ScreenPoint} from '../../../packages/renderer/src/picking';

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

test('normal roads place on both configured connection types and preserve canonical endpoints',()=>{
 const world=generateWorld(4,2,RULESET.generation),kinds=new Set(Object.values(world.connections).filter(c=>c.buildable).map(c=>c.kind));assert.deepEqual(kinds,new Set(['perimeter','interior']));
 for(const kind of kinds){const state=playingState(),player=state.players[0],connection=Object.values(state.world.connections).find(c=>c.kind===kind&&c.buildable)!;installStructure(state,state.world.nodes[connection.fromNodeId],player.id);
  const result=dispatch(state,{type:'buildRoad',playerId:player.id,connectionId:connection.id});assert.equal(result.ok,true,kind);if(!result.ok)continue;
  const road=result.state.roads[connection.id],authoritative=result.state.world.connections[road.connectionId];assert.equal(road.connectionId,connection.id);assert.equal(authoritative.fromNodeId,connection.fromNodeId);assert.equal(authoritative.toNodeId,connection.toNodeId);
  assert.equal(result.state.players[0].resources.wood,9);assert.equal(result.state.players[0].resources.brick,9);
 }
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
