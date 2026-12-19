import {createGame,createExplorationScenario} from '../packages/engine/src/index.ts';
import {playAiTurn,stepExpeditionAI} from '../packages/ai/src/index.ts';
import {writeFileSync} from 'node:fs';

const count=Number(process.env.MODE_SMOKE_SEEDS??1),firstSeed=Number(process.env.MODE_SMOKE_SEED??42851);
if(!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(firstSeed))throw Error('Invalid seed settings');
const results=[];
for(let offset=0;offset<count;offset++){
 const seed=firstSeed+offset;
 for(const ruleset of ['classic','seafarers','citiesKnights','tradersBarbarians']){
  let turns=0,game,error=null;
  try{
   game=createGame({seed,ruleset,players:[1,2,3].map(n=>({name:'Player '+n,controller:'ai',strategy:'strong'}))});
   for(;turns<2000&&game.phase!=='finished';turns++){
    const next=playAiTurn(game,12);
    if(next===game){error='AI made no progress';break;}
    game=next;
   }
  }catch(e){error=String(e);}
  results.push({ruleset,seed,finished:game?.phase==='finished',turns,round:game?.round,winner:game?.winnerId??null,error});
 }
 for(const scenario of ['landHo','pirateLairs','fish','spices','explorersPirates']){
  let expedition,steps=0,error=null;
  try{
   expedition=createExplorationScenario(scenario,seed,['p1','p2','p3']);
   for(;steps<8000&&expedition.phase!=='finished';steps++){
    const next=stepExpeditionAI(expedition);
    if(next.error||!next.command){error=next.error??'No command';break;}
    expedition=next.state;
   }
  }catch(e){error=String(e);}
  results.push({ruleset:'explorersPirates',scenario,seed,finished:expedition?.phase==='finished',steps,
   turn:expedition?.turnNumber,winner:expedition?.winnerId??null,error});
 }
}
console.log(JSON.stringify(results,null,2));
if(process.env.MODE_SMOKE_REPORT)writeFileSync(process.env.MODE_SMOKE_REPORT,JSON.stringify(results,null,2));
if(results.some(r=>!r.finished||r.error))process.exitCode=1;
