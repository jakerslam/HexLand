import {createGame} from '@hexlands/engine';
import {playAiTurn} from '@hexlands/ai';
import {RESOURCE_IDS} from '@hexlands/content';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';

const count=Math.max(1,Math.min(1000,Number(process.argv[2]??12))),seed=Number(process.argv[3]??42851);
const results:object[]=[];
for(const ruleset of ['classic','seafarers'] as const){
 for(let i=0;i<count;i++){
  const started=performance.now();
  let state=createGame({seed:seed+i,ruleset,players:Array.from({length:4},(_,seat)=>({name:'Player '+(seat+1),controller:'ai' as const,strategy:'strong'}))});
  let steps=0,lastClock=0;
  while(state.phase!=='finished'&&steps++<1600){
   state=playAiTurn(state,12);
   for(const player of state.players)for(const resource of RESOURCE_IDS)assert.ok(Number.isInteger(player.resources[resource])&&player.resources[resource]>=0);
   const elapsed=state.worldClock?.elapsedMinutes??0;assert.ok(elapsed>=lastClock);lastClock=elapsed;
   if(steps===20){const restored=JSON.parse(JSON.stringify(state));const originalNext=playAiTurn(state,12),restoredNext=playAiTurn(restored,12);assert.deepEqual(JSON.parse(JSON.stringify(restoredNext)),JSON.parse(JSON.stringify(originalNext)));state=restoredNext;}
  }
  results.push({ruleset,seed:seed+i,finished:state.phase==='finished',round:state.round,turns:state.turnCount,steps,ms:Math.round(performance.now()-started)});
 }
 global.gc?.();
}
console.log(JSON.stringify({countPerRuleset:count,seed,heapUsed:process.memoryUsage().heapUsed,results},null,2));
