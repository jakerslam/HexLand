import {createGame,currentPlayer,type GameState} from '@hexlands/engine';
import {DEFAULT_WONDER_BALANCE} from '@hexlands/content';
import {playAiTurn,type AiDiagnostic} from '@hexlands/ai';
import {mkdirSync,writeFileSync} from 'node:fs';
const seeds=process.argv.slice(2).map(Number);
for(const seed of seeds.length?seeds:[42881,42902,42943]){
 let state=createGame({seed,ruleset:'seafarers',wonderBalance:DEFAULT_WONDER_BALANCE,startingPlayerIndex:(seed-42851)%4,players:Array.from({length:4},(_,i)=>({name:'AI '+(i+1),controller:'ai' as const,strategy:'balanced'}))});
 const trace:unknown[]=[],diagnostics:Record<AiDiagnostic,number>={invalidAction:0,actionLimit:0,expansionRoad:0,objectiveCompleted:0};
 let steps=0,lastSignature='',repeats=0;
 while(state.phase!=='finished'&&steps<500){
  const before=state,offset=state.events.length;
  state=playAiTurn(state,12,event=>diagnostics[event]++);steps++;
  const signature=JSON.stringify([state.phase,state.turnStep,state.activePlayerIndex,state.pendingGold,state.pendingDiscards,state.pendingTrade]);
  repeats=signature===lastSignature?repeats+1:0;lastSignature=signature;
  trace.push({step:steps,round:state.round,player:currentPlayer(before).id,phase:state.phase,turnStep:state.turnStep,
   points:state.players.map(p=>p.victoryPoints),resources:state.players.map(p=>p.resources),
   pendingGold:state.pendingGold,pendingDiscards:state.pendingDiscards,repeats,
   commands:state.commandLog.slice(before.commandLog.length),events:state.events.slice(offset)});
  if(state===before)break;
 }
 mkdirSync('/tmp/hexland-diagnostics',{recursive:true});
 writeFileSync('/tmp/hexland-diagnostics/'+seed+'.json',JSON.stringify({seed,steps,phase:state.phase,round:state.round,diagnostics,trace},null,2));
 console.log(JSON.stringify({seed,steps,phase:state.phase,round:state.round,points:state.players.map(p=>p.victoryPoints),diagnostics}));
}
