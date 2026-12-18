import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,legalActions,commandRejectionReason,type GameState,type GameCommand} from '../src/index';

function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);
 if(!result.ok)throw new Error(result.reason);
 return result.state;
}

test('Classic setup alternates direction and requires an adjacent road',()=>{
 let state=createGame({seed:192,players:['A','B','C'].map(name=>({name,controller:'human' as const}))});
 const order:string[]=[];
 while(state.phase==='setup'){
  const player=state.players[state.activePlayerIndex]!;
  const actions=legalActions(state,player.id);
  if(!state.pendingSetupSettlementNodeId){
   const settlement=actions.find(c=>c.type==='buildSettlement')!;
   assert.ok(settlement);
   order.push(player.id);
   state=apply(state,settlement);
   const node=state.pendingSetupSettlementNodeId!;
   const adjacent=Object.values(state.world.connections).find(c=>c.fromNodeId===node||c.toNodeId===node)!;
   const tooClose=adjacent.fromNodeId===node?adjacent.toNodeId:adjacent.fromNodeId;
   assert.match(commandRejectionReason(state,{type:'buildSettlement',playerId:player.id,nodeId:tooClose})??'',/road beside/);
  }else{
   const road=actions.find(c=>c.type==='buildRoad')!;
   assert.ok(road&&road.type==='buildRoad');
   const edge=state.world.connections[road.connectionId]!;
   assert.ok([edge.fromNodeId,edge.toNodeId].includes(state.pendingSetupSettlementNodeId));
   state=apply(state,road);
   if(order.length===1){
    const placed=Object.values(state.structures)[0]!;
    const neighboring=Object.values(state.world.connections)
     .filter(e=>e.fromNodeId===placed.nodeId||e.toNodeId===placed.nodeId)
     .map(e=>e.fromNodeId===placed.nodeId?e.toNodeId:e.fromNodeId)
     .find(id=>state.world.nodes[id]?.type==='vertex'&&state.world.nodes[id]?.buildable);
    assert.ok(neighboring);
    const nextPlayer=state.players[state.activePlayerIndex]!;
    assert.match(commandRejectionReason(state,{type:'buildSettlement',playerId:nextPlayer.id,nodeId:neighboring})??'',/two geographic connections/);
   }
  }
 }
 assert.deepEqual(order,['p1','p2','p3','p3','p2','p1']);
 assert.equal(state.turnStep,'awaitRoll');
 assert.equal(Object.keys(state.structures).length,6);
 assert.equal(Object.keys(state.roads).length,6);
});

test('Classic rejects newly bought action cards and a second action card in one turn',()=>{
 let state=createGame({seed:17});
 state.phase='playing';state.turnStep='actions';
 const p=state.players[0]!;
 p.developmentCards=[
  {id:'new',type:'knight',boughtTurn:state.turnCount,played:false},
  {id:'old',type:'knight',boughtTurn:state.turnCount-1,played:false},
  {id:'other',type:'knight',boughtTurn:state.turnCount-1,played:false}
 ];
 assert.match(commandRejectionReason(state,{type:'playDevelopmentCard',playerId:p.id,cardId:'new'})??'',/turn you bought/);
 state=apply(state,{type:'playDevelopmentCard',playerId:p.id,cardId:'old'});
 assert.equal(state.turnStep,'moveRobber');
 state.turnStep='actions';
 assert.match(commandRejectionReason(state,{type:'playDevelopmentCard',playerId:p.id,cardId:'other'})??'',/already played/);
});

test('Year of Plenty requires exactly two available resource cards',()=>{
 const state=createGame({seed:17});
 state.phase='playing';state.turnStep='actions';
 const player=state.players[0]!;
 player.developmentCards=[{id:'plenty',type:'yearOfPlenty',boughtTurn:state.turnCount-1,played:false}];
 const base={type:'playDevelopmentCard' as const,playerId:player.id,cardId:'plenty'};
 const before=structuredClone(state);
 for(const resources of [[],Array(2),['wood'],['wood','wood','wood'],['wood','wood','wood','wood']]){
  const result=dispatch(state,{...base,resources} as unknown as GameCommand);
  assert.equal(result.ok,false);
  assert.deepEqual(state,before);
 }
 state.bank.wood=1;
 assert.equal(dispatch(state,{...base,resources:['wood','wood']}).ok,false);
 state.bank.wood=2;
 const next=apply(state,{...base,resources:['wood','wood']});
 assert.equal(next.bank.wood,0);
 assert.equal(next.players[0]!.resources.wood,player.resources.wood+2);
});

test('Classic Monopoly transfers only the named resource without changing the bank',()=>{
 let state=createGame({seed:22});
 state.phase='playing';state.turnStep='actions';
 const [owner,...opponents]=state.players;
 owner!.developmentCards=[{id:'mono',type:'monopoly',boughtTurn:state.turnCount-1,played:false}];
 const before=structuredClone(state),expected=owner!.resources.ore+opponents.reduce((n,p)=>n+p.resources.ore,0);
 state=apply(state,{type:'playDevelopmentCard',playerId:owner!.id,cardId:'mono',resource:'ore'});
 assert.equal(state.players[0]!.resources.ore,expected);
 for(const opponent of state.players.slice(1)){
  assert.equal(opponent.resources.ore,0);
  for(const r of ['wood','brick','wheat','wool'] as const)assert.equal(opponent.resources[r],before.players.find(p=>p.id===opponent.id)!.resources[r]);
 }
 assert.deepEqual(state.bank,before.bank);
});

test('Classic Road Building validates sequential connections and charges no resources',()=>{
 let state=createGame({seed:23});
 state.phase='playing';state.turnStep='actions';
 const player=state.players[0]!;
 const edges=Object.values(state.world.connections).filter(e=>e.kind==='perimeter'&&e.buildable);
 const first=edges.find(e=>edges.some(next=>next.id!==e.id&&
  [next.fromNodeId,next.toNodeId].includes(e.toNodeId)&&![next.fromNodeId,next.toNodeId].includes(e.fromNodeId)))!;
 const second=edges.find(e=>e.id!==first.id&&[e.fromNodeId,e.toNodeId].includes(first.toNodeId)&&
  ![e.fromNodeId,e.toNodeId].includes(first.fromNodeId))!;
 state.structures[first.fromNodeId]={id:'start',nodeId:first.fromNodeId,ownerId:player.id,level:1};
 player.developmentCards=[{id:'roads',type:'roadBuilding',boughtTurn:state.turnCount-1,played:false}];
 const command={type:'playDevelopmentCard' as const,playerId:player.id,cardId:'roads'};
 const before=structuredClone(state);
 assert.equal(dispatch(state,{...command,roadConnectionIds:[first.id,first.id]}).ok,false);
 assert.deepEqual(state,before);
 state=apply(state,{...command,roadConnectionIds:[first.id,second.id]});
 assert.equal(state.roads[first.id]?.ownerId,player.id);
 assert.equal(state.roads[second.id]?.ownerId,player.id);
 assert.deepEqual(state.bank,before.bank);
 assert.deepEqual(state.players[0]!.resources,before.players[0]!.resources);
});
