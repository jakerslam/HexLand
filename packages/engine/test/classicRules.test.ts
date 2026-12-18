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
