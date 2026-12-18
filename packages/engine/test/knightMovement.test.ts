import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,knightDestinations,type GameState,type GameCommand} from '../src/index';

function execute(state:GameState,command:GameCommand){
 const result=dispatch(state,command);
 assert.ok(result.ok,result.ok?'':result.reason);
 return result.state;
}

test('displaced knights retain status and may retreat only along their own unblocked roads',()=>{
 const state=createGame({seed:42851,ruleset:'citiesKnights',players:[
  {name:'A',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}
 ]});
 const [a,b,c]=state.players.map(p=>p.id);
 // Find a real five-edge path away from existing structures.
 const adjacency=new Map<string,{node:string;edge:string}[]>();
 for(const e of Object.values(state.world.connections)){
  for(const [from,to] of [[e.fromNodeId,e.toNodeId],[e.toNodeId,e.fromNodeId]]){
   if(!from||!to||state.structures[from]||state.structures[to])continue;
   const list=adjacency.get(from)??[];list.push({node:to,edge:e.id});adjacency.set(from,list);
  }
 }
 function path(nodes:string[],edges:string[]):{nodes:string[];edges:string[]}|undefined{
  if(edges.length===5)return {nodes,edges};
  for(const next of adjacency.get(nodes.at(-1)!)??[]){
   if(nodes.includes(next.node))continue;
   const result=path([...nodes,next.node],[...edges,next.edge]);if(result)return result;
  }
 }
 const chain=[...adjacency.keys()].map(n=>path([n],[])).find(Boolean);
 assert.ok(chain);const [start,occupied,retreat,block,behind,end]=chain.nodes;
 const ck=state.citiesKnights!;state.phase='play';state.turnStep='actions';
 state.activePlayerIndex=0;state.roads={};ck.knights={};
 for(const [i,edge] of chain.edges.entries()){
  const ownerId=i===0?a!:b!;
  state.roads[edge]={id:'road:'+edge,connectionId:edge,ownerId};
 }
 ck.knights.attacker={id:'attacker',ownerId:a!,nodeId:start!,strength:2,active:true,activatedTurn:-1,createdTurn:0};
 ck.knights.defender={id:'defender',ownerId:b!,nodeId:occupied!,strength:1,active:true,activatedTurn:-1,createdTurn:0};
 ck.knights.blocker={id:'blocker',ownerId:c!,nodeId:block!,strength:1,active:false,createdTurn:0};
 assert.ok(knightDestinations(state,ck.knights.attacker).includes(occupied!));
 const moved=execute(state,{type:'moveKnight',playerId:a!,knightId:'attacker',nodeId:occupied!});
 const decision=moved.citiesKnights!.decisions[0];
 assert.ok(decision&&decision.kind==='retreat');
 assert.ok(decision.destinations.includes(retreat!));
 assert.ok(!decision.destinations.includes(block!));
 assert.ok(!decision.destinations.includes(behind!)&&!decision.destinations.includes(end!));
 assert.equal(moved.citiesKnights!.knights.attacker!.active,false);
 const resolved=execute(moved,{type:'retreatKnight',playerId:b!,nodeId:retreat!});
 assert.equal(resolved.citiesKnights!.knights.defender!.active,true);
 assert.equal(resolved.citiesKnights!.knights.defender!.nodeId,retreat);
});
