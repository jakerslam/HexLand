import {createGame,createExplorationScenario} from '../packages/engine/src/index.ts';
import {playAiTurn,stepExpeditionAI} from '../packages/ai/src/index.ts';
import {writeFileSync} from 'node:fs';

const seed=42851,results=[];
for(const ruleset of ['classic','seafarers','citiesKnights','tradersBarbarians']){
 let game=createGame({seed,ruleset,players:[1,2,3].map(n=>({name:'Player '+n,controller:'ai',strategy:'strong'}))});
 let turns=0;
 for(;turns<2000&&game.phase!=='finished';turns++)game=playAiTurn(game,12);
 results.push({ruleset,seed,finished:game.phase==='finished',turns,round:game.round,winner:game.winnerId??null});
}
let expedition=createExplorationScenario('landHo',seed,['p1','p2','p3']),steps=0,error=null;
for(;steps<8000&&expedition.phase!=='finished';steps++){
 const next=stepExpeditionAI(expedition);
 if(next.error||!next.command){error=next.error??'No command';break;}
 expedition=next.state;
}
results.push({ruleset:'explorersPirates',scenario:'landHo',seed,finished:expedition.phase==='finished',steps,turn:expedition.turnNumber,winner:expedition.winnerId??null,error});
console.log(JSON.stringify(results,null,2));
if(process.env.MODE_SMOKE_REPORT)writeFileSync(process.env.MODE_SMOKE_REPORT,JSON.stringify(results,null,2));
if(results.some(r=>!r.finished))process.exitCode=1;
