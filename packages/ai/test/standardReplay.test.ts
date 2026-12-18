import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,replayCommands} from '@hexlands/engine';
import {playAiTurn} from '@hexlands/ai';

for(const ruleset of ['classic','seafarers','citiesKnights','tradersBarbarians'] as const){
 test(ruleset+' AI command history reconstructs the complete state',()=>{
  const initial=createGame({seed:839,ruleset,players:Array.from({length:3},(_,i)=>({name:'AI '+i,controller:'ai' as const}))});
  let state=initial;
  for(let i=0;i<2000&&state.phase!=='finished';i++)state=playAiTurn(state,12);
  assert.equal(state.phase,'finished');
  assert.ok(state.commandLog.length>10);
  assert.deepEqual(replayCommands(initial,state.commandLog).state,state);
 });
}
