import {createExplorationScenario,EXPLORATION_SCENARIOS,expeditionVictoryPoints,type ExplorationScenario} from '@hexlands/engine';
import {stepExpeditionAI} from '@hexlands/ai';

const count=Number(process.argv[2]??20),firstSeed=Number(process.argv[3]??1);
if(!Number.isInteger(count)||count<1||!Number.isInteger(firstSeed))throw Error('Provide a positive count and integer first seed.');
const selected=process.argv[4];
if(selected&&!Object.hasOwn(EXPLORATION_SCENARIOS,selected))throw Error('Unknown exploration scenario: '+selected);
const playerCount=Number(process.argv[5]??3);
if(![2,3,4].includes(playerCount))throw Error('Player count must be 2, 3 or 4.');
const scenarios=selected?[selected as ExplorationScenario]:Object.keys(EXPLORATION_SCENARIOS) as ExplorationScenario[];
const reports=[];
for(const scenario of scenarios){
 let completed=0,turns=0,violations=0;const unresolved:{seed:number;reason:string}[]=[],actions:Record<string,number>={},wins:Record<string,number>={};
 for(let seed=firstSeed;seed<firstSeed+count;seed++){
  let state=createExplorationScenario(scenario,seed,['p1','p2','p3','p4'].slice(0,playerCount)),error:string|undefined;
  for(let step=0;step<8000&&state.phase!=='finished'&&state.turnNumber<500;step++){
   const result=stepExpeditionAI(state);
   if(result.error||!result.command){error=result.error??'No command';break;}
   state=result.state;actions[result.command.type]=(actions[result.command.type]??0)+1;
   for(const r of ['wood','brick','ore','wheat','wool'] as const){
    const total=state.resourceSupply[r]+state.players.reduce((n,p)=>n+state.wallets[p]!.resources[r],0);
    if(total!==19){violations++;error='Resource conservation';break;}
   }
   if(error)break;
  }
  turns+=state.turnNumber;
  if(state.winnerId){completed++;wins[state.winnerId]=(wins[state.winnerId]??0)+1;}
  else unresolved.push({seed,reason:error??`Limit at turn ${state.turnNumber}, VP ${state.players.map(p=>expeditionVictoryPoints(state,p)).join('/')}`});
 }
 reports.push({scenario,attempts:count,completed,averageTurns:turns/count,violations,wins,actions,unresolved});
 console.log(JSON.stringify({players:playerCount,...reports.at(-1)}));
}
