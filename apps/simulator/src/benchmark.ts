import {tradeInvariantFailure,citiesKnightsInvariantFailure} from './standardInvariants';
import {createGame,type GameState} from '@hexlands/engine';
import {playAiTurn,type AiDiagnostic} from '@hexlands/ai';
import {RESOURCE_IDS,DEFAULT_WONDER_BALANCE,RULESET} from '@hexlands/content';
import type {WonderBalance,SeafarersPreset} from '@hexlands/content';

type Mode='classic'|'seafarers'|'citiesKnights'|'tradersBarbarians';
const mode=(process.argv[2]??'seafarers') as Mode;
if(!['classic','seafarers','citiesKnights','tradersBarbarians'].includes(mode))throw new Error('Mode must be classic, seafarers, citiesKnights, or tradersBarbarians.');
const games=Number(process.argv[3]??20),firstSeed=Number(process.argv[4]??42851),turnLimit=Number(process.argv[5]??500);
const strategy=process.argv[6]??'balanced';
const preset=(process.env.HEX_SEAFARERS_PRESET??'integrated') as SeafarersPreset;
const tradersScenario=(process.env.HEX_TRADERS_SCENARIO??'rivers') as 'rivers'|'merchantTrains'|'caravans'|'fishing'|'barbarianAttack'|'tradersTrade';
if(!['rivers','merchantTrains','caravans','fishing','barbarianAttack','tradersTrade'].includes(tradersScenario))throw new Error('Unknown Traders & Barbarians scenario.');
const clothSetup=process.env.HEX_CLOTH_SETUP==='variable'?'variable':'fixed';
const newWorldPortSetup=preset==='newWorld'?'players':'automatic';
const experiment=process.env.HEX_WONDER_EXPERIMENT??'baseline';
const experiments:Record<string,Partial<WonderBalance>|undefined>={
 baseline:DEFAULT_WONDER_BALANCE,threshold:{leadVictoryPoints:12,completedVictoryPoints:8},
 escalating:{stageMultipliers:[1,1,2,2]},
 noLead:{allowLeadVictory:false,completedVictoryPoints:8},
 planned:DEFAULT_WONDER_BALANCE,combined:{stageMultipliers:[1,1,2,2],allowLeadVictory:false,completedVictoryPoints:10},
};
if(!(experiment in experiments))throw new Error('Unknown wonder experiment.');
if(!Number.isInteger(games)||games<1||!Number.isInteger(turnLimit)||turnLimit<1)throw new Error('Provide positive game and turn counts.');
const results:{seed:number;startingSeat:number;round:number;turns:number;result:string;victory:string;events:Record<string,number>;resources:Record<string,number>;points:number[];accountingViolations:number;tradeInvariantViolations:number;tradeInvariantError?:string;citiesKnightsInvariantViolations:number;citiesKnightsInvariantError?:string;wonderCompletionRound?:number;overseasSettlements:number;cloth:number}[]=[];
for(let i=0;i<games;i++){
 const seed=firstSeed+i,startingSeat=i%4,players=Array.from({length:4},(_,n)=>({name:`AI ${n+1}`,controller:'ai' as const,strategy}));
 if(experiment==='planned')for(const player of players)player.strategy=strategy+'-planned';
 let state:GameState=createGame({seed,ruleset:mode,seafarersPreset:preset,tradersScenario,clothSetup,newWorldPortSetup,players,startingPlayerIndex:startingSeat,wonderBalance:experiments[experiment]??{}}),turns=0,stalled=false,accountingViolations=0,tradeInvariantViolations=0,citiesKnightsInvariantViolations=0;let tradeInvariantError:string|undefined,citiesKnightsInvariantError:string|undefined;
 const diagnostics:Record<AiDiagnostic,number>={invalidAction:0,actionLimit:0,expansionRoad:0,objectiveCompleted:0};
 while(state.phase!=='finished'&&turns<turnLimit){
  const previous=state;state=playAiTurn(state,12,event=>diagnostics[event]++);turns++;
  for(const r of RESOURCE_IDS)if(state.bank[r]+state.players.reduce((n,p)=>n+p.resources[r],0)!==RULESET.economy.resourceCardsPerType)accountingViolations++;
  const tradeFailure=tradeInvariantFailure(state);
  if(tradeFailure){tradeInvariantViolations++;accountingViolations++;tradeInvariantError??=tradeFailure;}
  const citiesFailure=citiesKnightsInvariantFailure(state);
  if(citiesFailure){citiesKnightsInvariantViolations++;accountingViolations++;citiesKnightsInvariantError??=citiesFailure;}
  if(state===previous){stalled=true;break;}
 }
 const events:Record<string,number>={},resources=Object.fromEntries(RESOURCE_IDS.map(r=>[r,0]));
 for(const event of state.events){
  events[event.type]=(events[event.type]??0)+1;
  if(event.type==='ResourcesProduced')for(const r of RESOURCE_IDS)resources[r]!+=event.resources?.[r]??0;
 }
 for(const [key,count] of Object.entries(diagnostics))if(count)events['AI:'+key]=count;
 const winner=state.players.find(p=>p.id===state.winnerId),wonder=winner&&Object.values(state.expansion?.wonders??{}).find(w=>w.ownerId===winner.id);
 const victory=winner?(state.naval?'fortress and points':wonder&&wonder.level>=4?'completed wonder':wonder&&winner.victoryPoints<14?'wonder lead':'victory points'):'none';
 results.push({seed,startingSeat,round:state.round,turns,result:winner?'completed':stalled?'stalled':'timeout',victory,events,resources,points:state.players.map(p=>p.victoryPoints),accountingViolations,tradeInvariantViolations,tradeInvariantError,citiesKnightsInvariantViolations,citiesKnightsInvariantError,
  wonderCompletionRound:(()=>{const counts=new Map<string,number>();for(const e of state.events)if(e.type==='WonderBuilt'&&e.targetId){const count=(counts.get(e.targetId)??0)+1;counts.set(e.targetId,count);if(count===4)return e.round;}return undefined;})(),
  overseasSettlements:Object.values(state.expansion?.awardedIslands??{}).reduce((n,a)=>n+a.length,0),
  cloth:Object.values(state.expansion?.cloth?.holdings??{}).reduce((a,b)=>a+b,0)});
 if(process.env.HEX_BENCH_PROGRESS==='1')console.error(`[${i+1}/${games}] seed ${seed}: ${results[results.length-1]!.result}`);
}
const totals:Record<string,number>={},outcomes:Record<string,number>={},victories:Record<string,number>={};
for(const result of results){
 outcomes[result.result]=(outcomes[result.result]??0)+1;victories[result.victory]=(victories[result.victory]??0)+1;
 for(const [key,value] of Object.entries(result.events))totals[key]=(totals[key]??0)+value;
}
const rounds=results.map(r=>r.round).sort((a,b)=>a-b),medianRound=(rounds[Math.floor((games-1)/2)]!+rounds[Math.floor(games/2)]!)/2;
console.log(JSON.stringify({mode,preset,tradersScenario,clothSetup,newWorldPortSetup,strategy,experiment,games,firstSeed,turnLimit,outcomes,victories,averageRound:results.reduce((sum,r)=>sum+r.round,0)/games,medianRound,eventTotals:totals,
 accountingViolations:results.reduce((n,r)=>n+r.accountingViolations,0),
 tradeInvariantViolations:results.reduce((n,r)=>n+r.tradeInvariantViolations,0),
 citiesKnightsInvariantViolations:results.reduce((n,r)=>n+r.citiesKnightsInvariantViolations,0),
 startingSeats:results.reduce<Record<string,number>>((a,r)=>(a[r.startingSeat]=(a[r.startingSeat]??0)+1,a),{}),
 strategyDistribution:{[strategy]:games*4},
 averageWonderCompletionRound:(()=>{const a=results.flatMap(r=>r.wonderCompletionRound===undefined?[]:[r.wonderCompletionRound]);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null;})(),
 overseasSettlements:results.reduce((n,r)=>n+r.overseasSettlements,0),cloth:results.reduce((n,r)=>n+r.cloth,0),results},null,2));
