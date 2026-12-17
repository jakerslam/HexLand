import {createGame,type GameState} from '@hexlands/engine';
import {playAiTurn,type AiDiagnostic} from '@hexlands/ai';
import {RESOURCE_IDS} from '@hexlands/content';

type Mode='classic'|'seafarers';
const mode=(process.argv[2]??'seafarers') as Mode;
if(!['classic','seafarers'].includes(mode))throw new Error('Mode must be classic or seafarers.');
const games=Number(process.argv[3]??20),firstSeed=Number(process.argv[4]??42851),turnLimit=Number(process.argv[5]??500);
const strategy=process.argv[6]??'balanced';
if(!Number.isInteger(games)||games<1||!Number.isInteger(turnLimit)||turnLimit<1)throw new Error('Provide positive game and turn counts.');
const results:{seed:number;startingSeat:number;round:number;turns:number;result:string;victory:string;events:Record<string,number>;resources:Record<string,number>;points:number[]}[]=[];
for(let i=0;i<games;i++){
 const seed=firstSeed+i,startingSeat=i%4,players=Array.from({length:4},(_,n)=>({name:`AI ${n+1}`,controller:'ai' as const,strategy}));
 let state:GameState=createGame({seed,ruleset:mode,players,startingPlayerIndex:startingSeat}),turns=0,stalled=false;
 const diagnostics:Record<AiDiagnostic,number>={invalidAction:0,actionLimit:0,expansionRoad:0,objectiveCompleted:0};
 while(state.phase!=='finished'&&turns<turnLimit){
  const previous=state;state=playAiTurn(state,12,event=>diagnostics[event]++);turns++;
  if(state===previous){stalled=true;break;}
 }
 const events:Record<string,number>={},resources=Object.fromEntries(RESOURCE_IDS.map(r=>[r,0]));
 for(const event of state.events){
  events[event.type]=(events[event.type]??0)+1;
  if(event.type==='ResourcesProduced')for(const r of RESOURCE_IDS)resources[r]!+=event.resources?.[r]??0;
 }
 for(const [key,count] of Object.entries(diagnostics))if(count)events['AI:'+key]=count;
 const winner=state.players.find(p=>p.id===state.winnerId),wonder=winner&&Object.values(state.expansion?.wonders??{}).find(w=>w.ownerId===winner.id);
 const victory=winner?(wonder&&wonder.level>=4?'completed wonder':wonder&&winner.victoryPoints<14?'wonder lead':'victory points'):'none';
 results.push({seed,startingSeat,round:state.round,turns,result:winner?'completed':stalled?'stalled':'timeout',victory,events,resources,points:state.players.map(p=>p.victoryPoints)});
}
const totals:Record<string,number>={},outcomes:Record<string,number>={},victories:Record<string,number>={};
for(const result of results){
 outcomes[result.result]=(outcomes[result.result]??0)+1;victories[result.victory]=(victories[result.victory]??0)+1;
 for(const [key,value] of Object.entries(result.events))totals[key]=(totals[key]??0)+value;
}
console.log(JSON.stringify({mode,strategy,games,firstSeed,turnLimit,outcomes,victories,averageRound:results.reduce((sum,r)=>sum+r.round,0)/games,eventTotals:totals,results},null,2));
