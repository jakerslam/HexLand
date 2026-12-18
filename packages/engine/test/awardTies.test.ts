import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameState} from '../src/index';

function playKnight(state:GameState,seat:number){
 const player=state.players[seat]!;
 state.phase='playing';state.turnStep='actions';state.activePlayerIndex=seat;
 state.turnCount=10+state.commandLog.length;state.devCardPlayedThisTurn=false;
 const id='test-knight-'+state.commandLog.length;
 player.developmentCards.push({id,type:'knight',boughtTurn:0,played:false});
 const result=dispatch(state,{type:'playDevelopmentCard',playerId:player.id,cardId:id});
 if(!result.ok)throw Error(result.reason);
 return result.state;
}

test('largest army stays with its holder on a tie and transfers only when exceeded',()=>{
 let state=createGame({seed:72});
 state.players[0]!.knightsPlayed=2;state.players[1]!.knightsPlayed=2;
 state=playKnight(state,0);assert.equal(state.largestArmyOwnerId,'p1');
 state=playKnight(state,1);assert.equal(state.largestArmyOwnerId,'p1');
 state=playKnight(state,1);assert.equal(state.largestArmyOwnerId,'p2');
 assert.equal(state.players[0]!.victoryPoints,0);assert.equal(state.players[1]!.victoryPoints,2);
});

test('longest road retains its holder on a tie and transfers after interruption',()=>{
 let state=createGame({seed:83});
 const edges=Object.values(state.world.connections).filter(e=>e.buildable);
 const usedNodes=new Set<string>();
 function path(length:number):string[]{
  function search(node:string,nodes:Set<string>,ids:string[]):string[]|undefined{
   if(ids.length===length)return ids;
   for(const e of edges){
    if(e.fromNodeId!==node&&e.toNodeId!==node)continue;
    const next=e.fromNodeId===node?e.toNodeId:e.fromNodeId;
    if(nodes.has(next)||usedNodes.has(next))continue;
    const found=search(next,new Set([...nodes,next]),[...ids,e.id]);if(found)return found;
   }
  }
  for(const e of edges){
   if(usedNodes.has(e.fromNodeId)||usedNodes.has(e.toNodeId))continue;
   const found=search(e.toNodeId,new Set([e.fromNodeId,e.toNodeId]),[e.id]);
   if(found)return found;
  }
  throw Error('No fixture path');
 }
 const first=path(5);
 for(const id of first){const e=state.world.connections[id]!;usedNodes.add(e.fromNodeId);usedNodes.add(e.toNodeId);state.roads[id]={id,connectionId:id,ownerId:'p1'};}
 const second=path(5);
 for(const id of second.slice(0,4))state.roads[id]={id,connectionId:id,ownerId:'p2'};
 state=playKnight(state,0);assert.equal(state.longestRoadOwnerId,'p1');
 const last=second[4]!;state.roads[last]={id:last,connectionId:last,ownerId:'p2'};
 state=playKnight(state,1);assert.equal(state.longestRoadOwnerId,'p1');
 const a=state.world.connections[first[0]!]!,b=state.world.connections[first[1]!]!;
 const node=[a.fromNodeId,a.toNodeId].find(id=>id===b.fromNodeId||id===b.toNodeId)!;
 state.structures[node]={id:'interrupt',nodeId:node,ownerId:'p3',level:1};
 state=playKnight(state,2);assert.equal(state.longestRoadOwnerId,'p2');
 assert.equal(state.longestRoadLengths.p2,5);
});
