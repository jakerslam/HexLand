import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createGame} from '@hexlands/engine';
import {planExpansion,playAiTurn} from '@hexlands/ai';
import {RULESET} from '@hexlands/content';
import type {GameState} from '@hexlands/engine';

// Independent single-target breadth-first search used to check the shared traversal.
function referencePath(state:GameState,playerId:string,target:string):string[]|null {
 const starts=new Set<string>();
 for(const s of Object.values(state.structures))if(s.ownerId===playerId)starts.add(s.nodeId);
 for(const r of Object.values(state.roads))if(r.ownerId===playerId){
  const e=state.world.connections[r.connectionId]!;starts.add(e.fromNodeId);starts.add(e.toNodeId);
 }
 const queue=[...starts],parent=new Map<string,{node:string;edge:string}|null>(queue.map(n=>[n,null]));
 for(let i=0;i<queue.length;i++){
  const node=queue[i]!;
  if(node===target){const path:string[]=[];let cursor=node;while(parent.get(cursor)){const p=parent.get(cursor)!;path.push(p.edge);cursor=p.node;}return path.reverse();}
  for(const e of Object.values(state.world.connections)){
   if(!e.buildable||!(e.kind==='interior'?RULESET.world.allowInteriorRoads:RULESET.world.allowPerimeterRoads)||state.roads[e.id])continue;
   const next=e.fromNodeId===node?e.toNodeId:e.toNodeId===node?e.fromNodeId:undefined;
   if(!next||parent.has(next)||state.structures[next]&&state.structures[next]!.ownerId!==playerId||!state.world.nodes[next]?.buildable)continue;
   parent.set(next,{node,edge:e.id});queue.push(next);
  }
 }
 return null;
}
test('shared network traversal preserves the chosen shortest road path',()=>{
 for(let seed=1;seed<=8;seed++){
  let state=createGame({seed,players:Array.from({length:4},(_,i)=>({name:'AI '+i,controller:'ai' as const}))});
  for(let turn=0;turn<7;turn++)state=playAiTurn(state);
  for(const player of state.players){
   const plan=planExpansion(state,player.id);
   if(plan)assert.deepEqual(plan.connectionIds,referencePath(state,player.id,plan.targetNodeId));
  }
 }
});
